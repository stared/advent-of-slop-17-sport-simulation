"""Check difficult passages with a second view of each frame centred on the selected person.

python studies/pose_crops.py DIR VIDEO_DIR POSE.task passages.tsv
Run from the same environment as pose_sections.py. Crop boundaries are missing data.
"""

import csv
from pathlib import Path
import sys
import cv2 as cv
import numpy as np
from pose_sections import sections, mp, V


def isolate(model, source, tr, ii):
    cap = cv.VideoCapture(str(source))
    p = tr["p"][ii]
    tm = tr["t"][ii]
    out = np.full((len(ii), 19, 3), np.nan, "f")
    distance = np.full(len(ii), np.nan)
    cap.set(cv.CAP_PROP_POS_FRAMES, int(tm[0]))
    current = tm[0]
    for j, (frame, body) in enumerate(zip(tm, p)):
        while current < frame:
            cap.grab()
            current += 1
        ok, img = cap.read()
        if not ok:
            raise ValueError(source)
        current += 1
        h, s = [body[k : k + 2, :2].mean(0) for k in (11, 5)]
        d = np.linalg.norm(s - h)
        center = (s + h) / 2
        half = np.array([0.78 * d + abs(s[0] - h[0]) / 2, 1.96 * d])
        x, y = np.maximum(0, np.floor(center - half)).astype(int)
        w, v = np.ceil(center + half).astype(int)
        crop = img[y:v, x:w]
        image = mp.Image(
            image_format=mp.ImageFormat.SRGB, data=cv.cvtColor(crop, cv.COLOR_BGR2RGB)
        )
        result = model.detect(image)
        if not result.pose_landmarks:
            continue
        points = np.array(
            [
                (l.x * crop.shape[1], l.y * crop.shape[0], l.visibility)
                for l in result.pose_landmarks[0]
            ]
        )
        if points[[11, 12, 23, 24], 2].min() < 0.5:
            continue
        err = (
            max(
                np.linalg.norm(points[k : k + 2, :2].mean(0) + [x, y] - q)
                for k, q in [(23, h), (11, s)]
            )
            / d
        )
        distance[j] = err
        if err < 0.21:
            out[j] = sections(
                points, result.segmentation_masks[0].numpy_view().squeeze()
            )
    cap.release()
    return out, distance


if __name__ == "__main__":
    root, video, weights, table = map(Path, sys.argv[1:])
    dest = root / "crops"
    dest.mkdir(exist_ok=True)
    opt = V.PoseLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(weights)),
        running_mode=V.RunningMode.IMAGE,
        num_poses=1,
        output_segmentation_masks=True,
        min_pose_detection_confidence=0.35,
        min_pose_presence_confidence=0.4,
    )
    with V.PoseLandmarker.create_from_options(opt) as model:
        for row in csv.reader(table.read_text().splitlines(), delimiter="\t"):
            if not row or row[0].startswith("#"):
                continue
            prefix, n, b, e = row[:4]
            (path,) = (root / "tracks").glob(prefix + "*.npz")
            file = dest / f"{path.stem}_{n}_{float(b)}.npz"
            if file.exists():
                continue
            tr = np.load(path)
            t = tr["t"] / float(tr["fps"])
            ii = np.where(
                np.isin(tr["ids"], [int(v) for v in n.split("+")])
                & (t >= float(b))
                & (t < float(e))
            )[0]
            if np.any(np.diff(t[ii]) <= 0):
                raise ValueError(n)
            cut, err = isolate(model, video / path.with_suffix(".mp4").name, tr, ii)
            np.savez_compressed(file, index=ii, cuts=cut, distance=err)
            print(file.name, len(ii), np.sum(err < 0.21), flush=True)

"""Measure torso silhouettes throughout local video files. No interpolation across missing detections.

uv run --with opencv-python --with mediapipe python studies/pose_sections.py POSE.task OUTPUT_DIR VIDEO...
"""

from pathlib import Path
import sys
import time

import cv2 as cv
import mediapipe as mp
import numpy as np

V = mp.tasks.vision
cv.setNumThreads(1)


def sections(points, mask):
    """Sample perpendicular to the hip-to-shoulder line. Save edges in torso units."""
    h, s = points[23:25, :2].mean(0), points[11:13, :2].mean(0)
    axis = s - h
    normal = np.array([-axis[1], axis[0]])
    xy = (
        h
        + np.linspace(0.05, 0.95, 19)[:, None, None] * axis
        + np.linspace(-0.8, 0.8, 161)[None, :, None] * normal
    )
    strips = cv.remap(mask, xy.astype("float32"), None, cv.INTER_LINEAR)
    out = np.full((19, 3), np.nan)
    for i, strip in enumerate(strips):
        # Contiguous foreground nearest the trunk axis. Keep uncertainty
        # visible where a full section is missing or extends outside the image.
        fg = np.flatnonzero(strip > 0.5)
        if not len(fg):
            continue
        mid = fg[np.argmin(abs(fg - 80))]
        if abs(mid - 80) > 20:
            continue
        gap = np.flatnonzero(strip <= 0.5)
        lo, hi = gap[gap < mid], gap[gap > mid]
        if not len(lo) or not len(hi):
            continue
        l, r = lo[-1] + 1, hi[0] - 1
        if np.any(xy[i, [l, r]] < 1) or np.any(
            xy[i, [l, r]] >= np.array(mask.shape[::-1]) - 1
        ):
            continue
        out[i] = [(l - 80) / 100, (r - 80) / 100, strip[l : r + 1].mean()]
    return out


def extract(model, directory, source):
    dest = directory / (source.stem + ".npz")
    if dest.exists():
        return
    cap = cv.VideoCapture(str(source))
    fps = cap.get(cv.CAP_PROP_FPS)
    start = time.monotonic()
    print("start", source.name, fps, flush=True)
    opt = V.PoseLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(model)),
        running_mode=V.RunningMode.VIDEO,
        num_poses=2,
        output_segmentation_masks=True,
        min_pose_detection_confidence=0.35,
        min_pose_presence_confidence=0.4,
    )
    indices, points, cuts = [], [], []
    count = 0
    with V.PoseLandmarker.create_from_options(opt) as land:
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            h, w = frame.shape[:2]
            image = mp.Image(
                image_format=mp.ImageFormat.SRGB,
                data=cv.cvtColor(frame, cv.COLOR_BGR2RGB),
            )
            result = land.detect_for_video(image, round(count * 1000 / fps))
            for j, landmarks in enumerate(result.pose_landmarks):
                p = np.array([(l.x * w, l.y * h, l.visibility) for l in landmarks])
                indices.append(count)
                points.append(p)
                cuts.append(
                    sections(p, result.segmentation_masks[j].numpy_view().squeeze())
                )
            count += 1
            if count % 1500 == 0:
                print(
                    "progress",
                    source.stem,
                    count,
                    round(time.monotonic() - start),
                    flush=True,
                )
    if not count:
        raise ValueError(source)
    np.savez_compressed(
        dest,
        fps=fps,
        size=[w, h],
        frames=count,
        index=indices,
        points=np.array(points, "f"),
        cuts=np.array(cuts, "f"),
    )
    print(
        "done",
        source.stem,
        count,
        len(points),
        round(time.monotonic() - start),
        flush=True,
    )


if __name__ == "__main__":
    model, directory, *videos = map(Path, sys.argv[1:])
    directory.mkdir(exist_ok=True, parents=True)
    for video in videos:
        extract(model, directory, video)

"""Independent multi-person observations, without assuming person order in consecutive frames.

uv run --with ultralytics python studies/pose_people.py MODEL.pt OUTPUT_DIR VIDEO...
"""

from pathlib import Path
import sys
import time

import cv2 as cv
import numpy as np
import torch
from ultralytics import YOLO

cv.setNumThreads(1)
torch.set_num_threads(3)


def extract(model, directory, source, device):
    dest = directory / (source.stem + ".npz")
    if dest.exists():
        return
    cap = cv.VideoCapture(str(source))
    fps = cap.get(cv.CAP_PROP_FPS)
    start = time.monotonic()
    count = 0
    data = []
    print("start", source.stem, fps, flush=True)
    while True:
        batch = []
        for _ in range(16):
            ok, frame = cap.read()
            if not ok:
                break
            batch.append(frame)
        if not batch:
            break
        for result in model.predict(
            batch, device=device, imgsz=512, conf=0.18, max_det=8, verbose=False
        ):
            boxes = result.boxes.data.cpu().numpy()
            poses = result.keypoints.data.cpu().numpy()
            for box, p in zip(boxes, poses):
                # Small colour samples used to check identity at crossings.
                s, h, k = [p[[i, i + 1], :2].mean(0) for i in [5, 11, 13]]
                colour = []
                height, width = result.orig_shape
                rad = max(1, int(np.linalg.norm(h - s) * 0.1))
                for x, y in np.round(
                    [0.7 * s + 0.3 * h, 0.25 * s + 0.75 * h, 0.5 * h + 0.5 * k]
                ).astype(int):
                    crop = result.orig_img[
                        max(0, y - rad) : min(height, y + rad + 1),
                        max(0, x - rad) : min(width, x + rad + 1),
                    ]
                    colour.extend(np.median(crop.reshape(-1, 3), 0))
                data.append([count, *box[:5], *p.ravel(), *colour])
            count += 1
        if count % 1600 == 0:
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
        dest, fps=fps, frames=count, rows=np.array(data, "f").reshape(-1, 66)
    )
    print(
        "done",
        source.stem,
        count,
        len(data),
        round(time.monotonic() - start),
        flush=True,
    )


if __name__ == "__main__":
    weights, directory, *videos = map(Path, sys.argv[1:])
    directory.mkdir(exist_ok=True, parents=True)
    model = YOLO(str(weights))
    device = "mps" if torch.backends.mps.is_available() else "cpu"
    for video in videos:
        extract(model, directory, video, device)

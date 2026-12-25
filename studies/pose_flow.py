"""Measure nonrigid image motion inside observed torsos, including frames without a mask.

python studies/pose_flow.py DIR VIDEO_DIR [prefix ...]
Requires numpy and OpenCV. Use original silent source files and pose_tracks.py output.
No long-term feature propagation or filling of missing frames.
"""

from pathlib import Path
import sys
import cv2 as cv
import numpy as np

cv.setNumThreads(1)
levels = np.arange(1, 10) / 10
grid = np.stack(
    np.meshgrid(levels, np.arange(-2, 3) * 0.07, indexing="ij"), axis=-1
).reshape(-1, 2)


def frames(p):
    h = p[:, 11:13, :2].mean(1)
    d = p[:, 5:7, :2].mean(1) - h
    system = np.stack([d, d[:, ::-1] * [-1, 1]], axis=1).astype("f")
    return h, system


def motion(a, b, start, end):
    # Evaluate 45 locations. The moving reference maps both endpoints of
    # the hip-to-shoulder chord into the new frame. A rigid turn or uniform
    # zoom in the image plane therefore contributes zero residual.
    h, A = start
    k, B = end
    initial = (h[:, None] + grid @ A).astype("f").reshape(-1, 2)
    predicted = (k[:, None] + grid @ B).reshape(-1, 2)
    opt = dict(
        winSize=(11, 11), maxLevel=2, criteria=(3, 15, 0.02), minEigThreshold=0.00015
    )
    target, ok, err = cv.calcOpticalFlowPyrLK(a, b, initial, None, **opt)
    back, reverse, _ = cv.calcOpticalFlowPyrLK(b, a, target, None, **opt)
    valid = (
        (ok[:, 0] > 0)
        & (reverse[:, 0] > 0)
        & (err[:, 0] < 18)
        & (np.linalg.norm(back - initial, axis=1) < 0.9)
    )
    for xy in [initial, target]:
        valid &= ((xy >= 5) & (xy < np.array(a.shape[::-1]) - 5)).all(1)
    normal = B[:, 1, :]
    length = np.linalg.norm(normal, axis=1)
    residual = ((target - predicted).reshape(len(h), -1, 2) * normal[:, None]).sum(
        2
    ) / length[:, None] ** 2
    residual[~valid.reshape(len(h), -1)] = np.nan
    return residual.reshape(len(h), 9, 5)


def process(root, source):
    out = root / "flow" / source.name
    if out.exists():
        return
    tr = np.load(root / "tracks" / source.name)
    h, M = frames(tr["p"])
    ids, t = tr["ids"], tr["t"]
    good = np.linalg.norm(M[:, 0], axis=1) >= 45
    cap = cv.VideoCapture(str(source.with_suffix(".mp4")))
    data = np.full((len(ids), 9, 5), np.nan, "f")
    prev = {}
    ranges = np.searchsorted(t, np.arange(int(tr["frames"]) + 1))
    for f, (i, j) in enumerate(zip(ranges, ranges[1:])):
        ok, img = cap.read()
        if not ok:
            raise ValueError((source, f))
        gray = cv.cvtColor(img, cv.COLOR_BGR2GRAY)
        current = {ids[r]: r for r in range(i, j) if good[r]}
        shared = sorted(current.keys() & prev.keys())
        if shared:
            x, y = [np.array([lookup[s] for s in shared]) for lookup in [prev, current]]
            data[y] = motion(last, gray, (h[x], M[x]), (h[y], M[y]))
        prev, last = current, gray
    cap.release()
    np.savez_compressed(out, residual=data)
    print(
        source.stem,
        len(ids),
        (np.isfinite(data).sum(2) >= 3).sum(1).astype(bool).sum(),
        flush=True,
    )


if __name__ == "__main__":
    root, video = map(Path, sys.argv[1:3])
    (root / "flow").mkdir(exist_ok=True)
    for prefix in sys.argv[3:] or [""]:
        for path in sorted((root / "tracks").glob(prefix + "*.npz")):
            process(root, video / path.name)

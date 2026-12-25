"""Build short, unlabelled tracklets and match independent observations on common frames.

Run with the output directory from pose_sections.py and pose_people.py in its people/ subdirectory.
No assignment of performer or dance figure is made here.
"""

from pathlib import Path
import numpy as np
from scipy.optimize import linear_sum_assignment
import sys


def tracks(r, size):
    width, height = size
    p = r[:, 6:57].reshape(-1, 17, 3)
    h = p[:, 11:13, :2].mean(1)
    s = p[:, 5:7, :2].mean(1)
    d = np.linalg.norm(s - h, axis=-1)
    centre = (h + s) / 2
    keep = (
        (r[:, 5] > 0.32)
        & (d > max(12, 0.06 * height))
        & ((r[:, 4] - r[:, 2]) > 0.25 * height)
        & (p[:, [5, 6, 11, 12], 2].min(axis=1) > 0.38)
    )
    r, p, h, s, d, centre = (x[keep] for x in (r, p, h, s, d, centre))
    c = r[:, 57:].reshape(-1, 3, 3)
    t = r[:, 0].astype(int)
    ids = np.full(len(t), -1)
    current = 0
    prev = np.array([], int)
    edges = np.r_[0, np.flatnonzero(np.diff(t)) + 1, len(t)]
    for start, stop in zip(edges, edges[1:]):
        if stop <= start:
            continue
        ii = np.arange(start, stop)
        prev = prev[t[start] - t[prev] <= 3]
        if len(prev):

            def distance(x):
                return np.linalg.norm(x[prev, None] - x[ii], axis=-1)

            scale = (d[prev, None] + d[ii]) / 2
            movement = (distance(h) + distance(s)) / (2 * scale)
            change = np.median(distance(c), axis=-1)
            cost = movement + 0.0013 * change + 0.1 * abs(np.log(d[prev, None] / d[ii]))
            a, b = linear_sum_assignment(cost)
            match = cost[a, b] < 0.38 + 0.11 * (t[start] - t[prev[a]] - 1)
            ids[ii[b[match]]] = ids[prev[a[match]]]
            prev = np.delete(prev, a[match])
        new = ii[ids[ii] < 0]
        ids[new] = np.arange(current, current + len(new))
        current += len(new)
        prev = np.r_[prev, ii]
    return t, ids, p, c


def match(path):
    body = np.load(path)
    other = np.load(path.parent / "people" / path.name)
    if body["frames"] != other["frames"]:
        raise ValueError(path)
    t, ids, p, c = tracks(other["rows"], body["size"])
    idx = body["index"]
    pts = body["points"]
    matched = np.full(len(t), -1)

    # Match the shoulder and hip midpoints independently of left/right flips.
    def trunk(x, j, k):
        return np.stack([x[:, i : i + 2, :2].mean(1) for i in [j, k]], axis=1)

    mp = trunk(pts, 11, 23)
    yp = trunk(p, 5, 11)
    scale = np.linalg.norm(yp[:, 0] - yp[:, 1], axis=1)
    # Each detector can see a different dancer. Reject competing assignments.
    for offset in range(2):
        j = np.searchsorted(idx, t) + offset
        j = np.minimum(j, len(idx) - 1)
        cost = np.linalg.norm(mp[j] - yp, axis=2).max(1) / scale
        ok = (
            (idx[j] == t)
            & (cost < 0.21)
            & (pts[j][:, [11, 12, 23, 24], 2].min(1) > 0.5)
        )
        matched[ok] = np.where(matched[ok] == -1, j[ok], -2)
    dup = np.bincount(matched[matched >= 0], minlength=len(idx))
    matched[(matched >= 0) & (dup[matched.clip(0)] > 1)] = -2
    directory = path.parent / "tracks"
    directory.mkdir(exist_ok=True)
    np.savez_compressed(
        directory / path.name,
        t=t,
        ids=ids,
        p=p,
        c=c,
        matched=matched,
        size=body["size"],
        fps=body["fps"],
        frames=body["frames"],
    )
    return len(np.unique(t[matched >= 0])), len(np.unique(t)), int(body["frames"])


if __name__ == "__main__":
    base = Path(sys.argv[1])
    for path in sorted((base / "people").glob("*.npz")):
        if (base / path.name).exists() and not (base / "tracks" / path.name).exists():
            print(path.stem, *match(base / path.name), flush=True)

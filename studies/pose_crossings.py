"""Sensitivity of a crossing to gaps, camera reference and measurement noise.

python studies/pose_crossings.py DIR/pass.json > DIR/crossings.tsv
The fitted curve is diagnostic only. Never substitute its closure for observed return.
"""

import json
import sys
import numpy as np


def cross(a, b):
    return a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]


def intersect(coeff):
    # For equal positions at m+h and m-h, divide the difference by 2 sin(h).
    # D1(m) + cos(h)*D2(m) = 0, where Dk is the kth harmonic's derivative.
    # m only needs a half-turn. Solve for collinearity then recover h.
    a, b, c, d = coeff[1:]

    def directions(m):
        v = np.asarray(m)[..., None]
        return (
            -np.sin(v) * a + np.cos(v) * b,
            2 * (-np.sin(2 * v) * c + np.cos(2 * v) * d),
        )

    def tangent(t):
        u, v = directions(t)
        return u + v

    grid = np.linspace(0, np.pi, 129)
    f = cross(*directions(grid))
    if max(abs(f)) < 1e-10:
        return []
    starts = np.where((f[:-1] > 0) != (f[1:] > 0))[0]
    hits = []
    for i in starts:
        lo, hi = grid[i : i + 2]
        for _ in range(24):
            mid = (lo + hi) / 2
            if (cross(*directions(mid)) > 0) == (f[i] > 0):
                lo = mid
            else:
                hi = mid
        u, v = directions(mid)
        if v @ v < 1e-12:
            continue
        r = -(u @ v) / (v @ v)
        if abs(r) >= np.cos(0.10 * np.pi):
            continue
        h = np.arccos(r)
        p, q = mid - h, mid + h
        v1, v2 = tangent(p), tangent(q)
        sine = abs(cross(v1, v2)) / max(1e-12, np.linalg.norm(v1) * np.linalg.norm(v2))
        if sine > 0.3:
            hits.append(sorted([p / (2 * np.pi) % 1, q / (2 * np.pi) % 1]))
    return hits


def inspect(t, xy):
    theta = t * 2 * np.pi
    X = np.stack(
        [
            np.ones_like(t),
            np.cos(theta),
            np.sin(theta),
            np.cos(2 * theta),
            np.sin(2 * theta),
        ],
        axis=1,
    )

    def fit(mask):
        return np.linalg.lstsq(X[mask], xy[mask], rcond=None)[0]

    c = fit(np.ones(len(t), bool))
    hits = intersect(c)
    blocks = np.floor(8 * t).astype(int)
    # Require the crossing phases to survive in the same part of the movement.
    stable = 0
    if len(hits) == 1:
        for i in range(8):
            other = intersect(fit(blocks != i))
            if len(other) == 1:

                def distance(pair):
                    dist = abs(np.subtract(hits[0], pair))
                    return max(np.minimum(dist, 1 - dist))

                stable += int(min(distance(other[0]), distance(other[0][::-1])) < 0.10)
    residual = np.sqrt(np.mean((xy - X @ c) ** 2, axis=0))
    width = max(1, int(len(t) * 0.04))
    gap = np.linalg.norm(np.mean(xy[:width], 0) - np.mean(xy[-width:], 0))
    # Compare observed points near both fitted crossing phases with each other.
    miss = None
    if len(hits) == 1:
        p, q = hits[0]
        u, v = [xy[abs(t - x) < 0.035] for x in (p, q)]
        if len(u) and len(v):
            miss = np.linalg.norm(np.median(u, 0) - np.median(v, 0))
    return [
        len(hits),
        stable,
        round(gap, 3),
        round(residual[1], 3),
        round(miss, 3) if miss is not None else "-",
        ",".join(str(round(x, 3)) for h in hits for x in h) or "-",
    ]


if __name__ == "__main__":
    print(
        "name",
        "start",
        "reference",
        "hits",
        "stable",
        "endGap",
        "verticalRMS",
        "miss",
        "phases",
        sep="\t",
    )
    for r in json.load(open(sys.argv[1])):
        data = np.array(r["series"], float)
        t = (data[:, 0] - r["start"]) / (r["end"] - r["start"])
        for key, j in [("camera", None), ("mid", 1), ("left", 11), ("right", 13)]:
            xy = data[:, 5:7].copy()
            if j:
                xy -= data[:, j : j + 2]
            k = np.isfinite(xy).all(1)
            if k.mean() < 0.8:
                continue
            label = r["name"] + (" " + r["note"] if r["group"] == "Model" else "")
            print(label, r["start"], key, *inspect(t[k], xy[k]), sep="\t")

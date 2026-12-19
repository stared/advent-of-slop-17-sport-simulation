# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy==2.5.5", "scipy==1.18.1", "osqp==1.1.3"]
# ///
"""Fit a periodic deep Body roll at each available delay, in degrees and seconds.

Run uv run scripts/fit-body-roll.py from the repo root. Only the resulting
Fourier coefficients ship to the browser. The objective weights are artistic
choices for this dancer. The bounds are checks on the model, not human limits.
"""

import json
from pathlib import Path
import numpy as np
import osqp
import scipy.sparse as sp


def fit(delay):
    t = np.arange(80) * 0.05
    # Same travel fractions as rollPeak in model.ts. Keep the return
    # staggered while letting the knees take the transfer before the wrap.
    nodes = np.interp(np.arange(18), [0.45, 5, 13, 17], [0, 0.39, 0.65, 1])
    top = 0.25 + delay * (1 - nodes)
    bottom = 2.25 + delay * (1 - nodes) * 0.82 + 0.09 * delay

    # Each link has four cosines, four sines and a constant. Evaluate
    # the angle, velocity, acceleration or jerk using phase shifts.
    def basis(t, j=0):
        w = np.arange(1, 5) * np.pi / 2
        a = np.array(t)[..., None] * w + j * np.pi / 2
        return np.concatenate(
            [np.cos(a) * w**j, np.sin(a) * w**j, np.ones_like(a[..., :1]) * (j == 0)],
            axis=-1,
        )

    # Rows of a linear map from all 162 coefficients to a weighted
    # combination of joints, e.g. upper minus lower thoracic pitch.
    def at(v, x=t, j=0):
        return (np.array(v)[..., None] * basis(x, j)[..., None, :]).reshape(-1, 162)

    M = []
    lo = []
    hi = []

    def limit(a, b, c):
        M.extend(a)
        lo.extend(np.broadcast_to(b, len(a)))
        hi.extend(np.broadcast_to(c, len(a)))

    I = np.eye(18)
    Q = []
    r = []

    def target(a, b, w):
        Q.append(a * w)
        r.extend(np.broadcast_to(b, len(a)) * w)

    mid = 0.25 + 0.63 * delay
    f = min(1, delay / 0.94)
    # Set turning times exactly and keep velocity pointing the right
    # way between them. Penalize rapid accelerations and sharp joints.
    for i in range(18):
        limit(at(I[i], [top[i], bottom[i]], 1), 0, 0)
        sign = np.where((t - top[i]) % 4 < bottom[i] - top[i], -1, 1)
        limit(
            at(I[i], t, 1) * sign[:, None],
            6
            * np.abs(
                np.sin((t - top[i]) * np.pi / 2) * np.sin((t - bottom[i]) * np.pi / 2)
            ),
            110,
        )
        limit(at(I[i], top[i], 2), -220, -12)
        limit(at(I[i], bottom[i], 2), 12, 220)
        target(
            at(I[i], t, 1),
            -70 * np.sin((t - (mid + 0.77 * (top[i] - mid))) * np.pi / 2),
            0.34,
        )
        target(at(I[i], t, 2), 0, 0.05)
        target(at(I[i], t, 3), 0, 0.018)
        target(
            at(I[i], t),
            42 + 48 * np.cos((t - (mid + 0.7 * (top[i] - mid))) * np.pi / 2),
            0.4,
        )
        if i:
            a = at(I[i] - I[i - 1])
            cap = 5 if i == 1 else 7.3
            limit(a, -cap * f, cap * f)
            target(a, 0, 1.5)
        if 0 < i < 17:
            target(at(I[i + 1] - 2 * I[i] + I[i - 1]), 0, 7)
    # Limit relative pitch in the lower back, rib cage and neck.
    for j, k, l, h in [(0, 5, -17.65, 33.5), (5, 13, -13.65, 21.5), (13, 17, -26, 26)]:
        rel = at(I[k] - I[j])
        limit(rel, f * l, f * h)
        tgt = (l + h) / 2 - (h - l) / 2 * np.sin(
            (t - (top[j] + top[k]) / 2) * np.pi / 2
        )
        target(rel, tgt * f, 3.2)
    # Use mean link tilt as a linear proxy during the fit. The browser
    # calibrates the actual line from hip to shoulder using the posed rig.
    trunk = np.mean(I[1:13], axis=0)
    limit(at(trunk, mid), 90, 91)
    limit(at(trunk), -17, 91)
    limit(at(trunk, t, 1), -79, 79)
    for i in [7, 9, 11]:
        target(at(I[i] - I[5] * (13 - i) / 8 - I[13] * (i - 5) / 8), 0, 1.8)
    limit(at(trunk, mid + 2), -12, 12)
    target(at(trunk, mid + 2), -8, 18)
    target(at(trunk, [mid - 0.4, mid + 0.4]), 78, 16)
    target(at(I[5] - I[0], 0.25), 33 * f, 16)
    target(at(I[13] - I[5], 0.1), 21 * f, 15)
    limit(at(I[0]), -30, 94)
    limit(at(I[17]), -30, 110)
    target(
        at(trunk),
        32 + 45 * np.cos((t - mid) * np.pi / 2) + 13 * np.cos((t - mid) * np.pi),
        3,
    )
    target(at(I[17], top[17]), 98, 18)
    Q = sp.csc_matrix(np.vstack(Q))
    solver = osqp.OSQP()
    solver.setup(
        P=(Q.T @ Q).tocsc(),
        q=-Q.T @ r,
        A=sp.csc_matrix(M),
        l=np.array(lo),
        u=np.array(hi),
        eps_abs=0.00001,
        eps_rel=0.00003,
        max_iter=70000,
        polishing=True,
        verbose=False,
    )
    res = solver.solve()
    if res.info.status != "solved" or res.info.prim_res > 0.01:
        raise RuntimeError(
            f"Delay {delay} s: {res.info.status}, residual {res.info.prim_res}"
        )
    print(f"Fitted delay {delay:.1f} s", flush=True)
    return res.x.reshape((18, -1)).round(5).tolist()


header = "// Generated by scripts/fit-body-roll.py. Each delay has 18 rows from pelvis to head.\nexport const deepRoll: number[][][] = [\n"


def generate(out):
    blocks = []
    for d, angles in enumerate(out.values()):
        rows = ",\n".join("    " + json.dumps(row) for row in angles)
        blocks.append(f"  [ // {d / 10:.1f} s\n{rows},\n  ],\n")
    return header + "".join(blocks) + "]\n"


if __name__ == "__main__":
    profiles = {i: fit(i / 10) for i in range(19)}
    Path("src/deep-roll.ts").write_text(generate(profiles))

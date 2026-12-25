"""Cross-check silhouette motion against image motion for each passage.

python studies/pose_shape.py DIR/pass.json > DIR/shape.tsv
"""

import sys
import json
import numpy as np


def projection(t, y):
    # Return peak amplitude as a complex vector. A positive argument is a later peak.
    phase = 2 * np.pi * t
    X = np.stack(
        [
            np.ones_like(t),
            np.cos(phase),
            np.sin(phase),
            np.cos(2 * phase),
            np.sin(2 * phase),
        ],
        axis=1,
    )
    k = np.isfinite(y)
    if k.sum() < 16 or np.unique((t[k] * 8).astype(int)).size < 7:
        return None
    c = np.linalg.lstsq(X[k], y[k], rcond=None)[0]
    return c[1] + 1j * c[2]


def compare(row, mode):
    a = np.array(row["series"], float)
    period = row["end"] - row["start"]
    t = (a[:, 0] - row["start"]) / period
    sign = row["facing"] or 1
    # Residual optical flow is a velocity. Convert its fundamental into
    # displacement by dividing by -i omega. Do not accumulate feature drift.
    flow = projection(t - 0.5 / row["fps"] / period, a[:, 19 + mode] * sign)
    if flow is not None:
        flow *= 1j * period * row["fps"] / (2 * np.pi)
    results = []
    for j in [15, 22]:
        left = projection(t, a[:, j + 2 * mode] * sign)
        right = projection(t, a[:, j + 2 * mode + 1] * sign)
        if left is None or right is None:
            results.append((None, None))
        else:
            results.append(((left + right) / 2, (right - left) / 2))
    # Report the full frame and isolated crop separately. A common direction
    # on both edges is stronger evidence than a changing half-width.
    (full, delta), (crop, dc) = results

    def lag(x, y):
        if x is None or y is None:
            return "-"
        return round(np.angle(x * y.conjugate(), deg=True), 1)

    def amp(x):
        return round(100 * abs(x), 2) if x is not None else "-"

    hip = projection(t, a[:, 5])
    return [
        amp(full),
        amp(delta),
        amp(crop),
        amp(dc),
        amp(flow),
        lag(crop, full),
        lag(flow, full),
        lag(full, hip),
        lag(flow, hip),
    ]


if __name__ == "__main__":
    print(
        "name",
        "start",
        "mode",
        "full",
        "width",
        "crop",
        "cropWidth",
        "flow",
        "cropVsFull",
        "flowVsFull",
        "fullVsHip",
        "flowVsHip",
        sep="\t",
    )
    for row in json.load(open(sys.argv[1])):
        if row["group"] == "Model":
            continue
        for mode in [0, 1]:
            print(row["name"], row["start"], mode + 1, *compare(row, mode), sep="\t")

"""Instructor-level sensitivity analysis of the reviewed windows, without pooling frames.

python studies/pose_summary.py DIR/pass.json
"""

import json
import sys
import numpy as np


def difference(a, b):
    return abs((a - b + 180) % 360 - 180)


def report(rows):
    # One demonstrator per class. Separately report the partners from shared lessons.
    classes = ["Mayara", "Tiago", "Helen", "Allan", "Hugo", "Layssa"]
    others = ["Denis", "Lisboa · partner", "Arthur", "Espaço Latino"]
    estimates = []
    for name in classes + others:
        group = [r for r in rows if r["group"] == "Roll" and r["name"] == name]
        if len(group) < 2:
            continue
        shoulder, knee, vertical, loss, sign = [], [], [], [], []
        for r in group:
            q = r["refs"][1]
            if not q:
                continue
            knee.append(q["lag"][0])
            shoulder.append(q["lag"][2])
            vertical.append(q["lag"][-1])
            loss.append((q["loss"][1] - q["loss"][0]) * 100)
            sign.append(sum(ref is not None and ref["lag"][2] < 0 for ref in r["refs"]))
        if len(shoulder) < 2:
            continue
        print(
            name,
            len(group),
            "shoulder",
            np.round(shoulder).astype(int),
            "knee",
            np.round(knee).astype(int),
            "vertical",
            np.round(vertical).astype(int),
            "references",
            sign,
            "median loss difference",
            round(np.median(loss), 2),
        )
        if name in classes:
            estimates.append(
                [
                    np.median(shoulder),
                    np.median(knee),
                    np.median(loss),
                    np.mean(np.array(loss) > 0),
                ]
            )
    if len(estimates) == len(classes):
        estimates = np.array(estimates)
        print("medians and range after omitting one class")
        loo = np.stack(
            [
                np.median(np.delete(estimates, i, axis=0), axis=0)
                for i in range(len(classes))
            ]
        )
        print(
            np.round(
                [
                    np.median(estimates, axis=0),
                    np.min(loo, axis=0),
                    np.max(loo, axis=0),
                ],
                2,
            )
        )
    for group in ["Partner", "Travel", "Ascending", "Roll", "Rau", "Model"]:
        g = [r for r in rows if r["group"] == group]
        print(group, len(g), sum(r["n"] for r in g))
        if group == "Partner":
            for name in ["Ashe", "Pati", "Evelyn"]:
                k = [r for r in g if r["name"] == name]
                print(
                    name,
                    len(k),
                    *(
                        sum(r[q] for r in k)
                        for q in ["n", "sections", "isolated", "flow"]
                    ),
                )
    print(
        "Tilt interval (5th and 95th percentiles), hip excursion in torso lengths and first harmonic delays"
    )
    for r in rows:
        a = np.array(r["series"], float)
        q = r["refs"][1]
        if q is None or r["group"] in ("Travel", "Partner"):
            continue
        tilt = np.degrees(np.arctan2(a[:, 7] - a[:, 5], a[:, 8] - a[:, 6]))
        span = np.ptp(np.nanpercentile(a[:, 5:7] - a[:, 1:3], [5, 95], axis=0), axis=0)
        print(
            r["name"],
            r["start"] or r["note"],
            np.round(np.nanpercentile(tilt, [5, 95]), 1),
            np.round(span, 2),
            np.round(q["lag"], 1),
        )
    # Compare the two detector fits. The second uses matched frames only.
    for r in rows:
        if r["group"] not in ["Rau", "Ascending", "Roll"]:
            continue
        if not r["second"]:
            continue
        print(
            r["name"],
            r["start"],
            "hip height phase difference (degrees)",
            round(difference(r["second"]["lag"][-1], r["refs"][0]["lag"][-1])),
        )


if __name__ == "__main__":
    report(json.load(open(sys.argv[1])))

"""Summarise the time spans of visually sampled follower tracklets, retaining gaps.

python studies/pose_coverage.py DIR OUTPUT.svg
IDs apply only to the same detections, frame order and source editions. Recheck
identity in the footage before reusing on any other run.
"""

from pathlib import Path
import numpy as np
import sys
from pose_waves import outline

# Identity screen using three actual frames per candidate at 10%, 50%, 90%.
# Err toward gaps at overlaps and exclude bystanders and the final bows.
tracks = {
    "mm_": (
        "Evelyn",
        [
            0,
            16,
            33,
            42,
            48,
            61,
            70,
            92,
            99,
            138,
            150,
            160,
            178,
            186,
            195,
            209,
            214,
            226,
            229,
            232,
            233,
            236,
            239,
            250,
            259,
            299,
            303,
            318,
            368,
            441,
            538,
            613,
            628,
        ],
    ),
    "LyWC": (
        "Pati",
        [
            0,
            40,
            115,
            126,
            136,
            148,
            163,
            213,
            297,
            301,
            305,
            310,
            381,
            396,
            397,
            402,
            404,
            409,
            418,
            425,
            484,
            491,
            495,
            524,
            529,
            537,
            544,
            596,
            607,
            624,
            650,
            664,
            679,
            688,
            711,
            732,
            855,
            883,
            891,
            902,
        ],
    ),
    "GrOr": ("Ashe", [1, 2, 11, 24, 31, 33, 36, 40, 48, 57]),
}


def coverage(root, prefix, labels):
    (path,) = (root / "waves").glob(prefix + "*.npz")
    a = dict(np.load(path))
    tr = np.load(root / "tracks" / path.name)
    i = np.isin(a["ids"], labels)
    # A simultaneous duplicate is ambiguous, even if both tracks look plausible.
    k = tr["t"][i]
    unique = np.bincount(k, minlength=int(a["frames"])) == 1
    i &= unique[tr["t"]]
    modes = np.isfinite(np.load(root / "flow" / path.name)["residual"]).sum(2) >= 3
    motion = (modes.sum(1) >= 7) & modes[:, :2].any(1) & modes[:, -2:].any(1)
    focused = np.zeros(len(i), bool)
    for n in labels:
        first = round(a["t"][a["ids"] == n][0] - 0.005, 4)
        crop = np.load(root / "crops" / f"{path.stem}_{n}_{first}.npz")
        focused[crop["index"]] = np.isfinite(outline(crop["cuts"])[:, 0])
    valid = [
        i,
        i & (a["conf"][:, 0] > 0.35),
        i & np.isfinite(a["obs"][:, 0]),
        i & focused,
        i & motion,
    ]
    seq = np.zeros((len(valid), len(unique)), bool)
    for row, ok in zip(seq, valid):
        row[tr["t"][ok]] = True
    return path.stem, float(a["fps"]), seq


def label(x, y, s, size=16):
    return f'<text x="{x}" y="{y}" font-size="{size}">{s}</text>'


def chart(root):
    svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="1150" height="790" viewBox="0 0 1150 790">',
        '<rect width="1150" height="790" fill="#faf9f5"/><g fill="#183641" font-family="system-ui,sans-serif">',
        label(32, 44, "Where the follower stays visible", 30),
        label(
            32,
            74,
            "Each strip spans one full recording. Blank areas have no retained measurement for that row.",
        ),
    ]
    for j, (prefix, (name, labels)) in enumerate(tracks.items()):
        video, fps, seq = coverage(root, prefix, labels)
        n = seq.shape[1]
        print(name, video, n, *seq.sum(1), len(labels))
        y = 116 + j * 215
        svg.append(label(32, y, name + "  ·  " + video, 19))
        for tick in range(5):
            svg.append(label(250 + 202 * tick, y, f"{n / fps * tick / 4:.1f} s", 14))
        for k, (row, title, color) in enumerate(
            zip(
                seq,
                [
                    "Follower track",
                    "Both ankles",
                    "Full outline",
                    "Crop outline",
                    "Torso flow",
                ],
                ["#1c4154", "#a27735", "#007970", "#4387a5", "#7652a3"],
            )
        ):
            y0 = y + 13 + 30 * k
            svg.extend(
                [
                    label(32, y0 + 16, title),
                    label(173, y0 + 16, f"{row.mean():.0%}"),
                    f'<rect x="250" y="{y0}" width="842" height="20" fill="#e9e9e3"/>',
                ]
            )
            edges = np.flatnonzero(np.diff(np.r_[False, row, False]))
            for a, b in edges.reshape(-1, 2):
                svg.append(
                    f'<rect x="{250 + 842 * a / n:.2f}" y="{y0}" width="{842 * (b - a) / n:.2f}" height="20" fill="{color}"/>'
                )
    svg.extend(
        [
            label(
                32,
                765,
                "Identity was checked at sample frames. Outline and flow are image measurements. Neither identifies vertebrae.",
                15,
            ),
            "</g></svg>",
        ]
    )
    return "\n".join(svg)


if __name__ == "__main__":
    root = Path(sys.argv[1])
    if sys.argv[2] == "--labels":
        for prefix, (_, labels) in tracks.items():
            a = dict(np.load(next((root / "waves").glob(prefix + "*.npz"))))
            for n in labels:
                t = a["t"][a["ids"] == n]
                print(
                    prefix, n, round(t[0] - 0.005, 4), round(t[-1] + 0.005, 4), sep="\t"
                )
    else:
        Path(sys.argv[2]).write_text(chart(root))

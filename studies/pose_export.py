"""Write the browser data and tabulate complete-recording coverage for NOTES.md.

python studies/pose_export.py DIR/pass.json studies/passages.js
"""

from pathlib import Path
import json
import sys
import numpy as np


def write_browser(source, dest):
    rows = json.loads(source.read_text())
    for r in rows:
        quality = (
            "isolated" if r.get("isolated", 0) > r.get("sections", 0) else "sections"
        )
        start = 22 if quality == "isolated" else 15
        for key in ["edge", "second", "length", "track", "paired", "flow"]:
            r.pop(key, None)
        for ref in r["refs"]:
            if ref:
                ref["amp"] = [round(a[-1], 4) for a in ref["amp"]]
                ref["knee"] = round(ref["lag"][0], 1)
                ref["lag"] = round(ref["lag"][2], 1)
                ref.pop("loss")
        r["series"] = [
            [
                round(n, 4) if n is not None else None
                for n in a[:15] + a[start : start + 2]
            ]
            for a in r["series"]
        ]
    dest.write_text(
        "const passages = [\n"
        + ",\n".join(
            json.dumps(r, separators=(",", ":"), ensure_ascii=False) for r in rows
        )
        + "\n]\n"
    )


def coverage(root):
    print(
        "video",
        "seconds",
        "frames",
        "track",
        "pair",
        "outline",
        "flow",
        "windows",
        sep="\t",
    )
    for path in sorted((root / "waves").glob("*.npz")):
        a = dict(np.load(path))

        def count(k):
            return len(np.unique(a["t"][k]))

        flow = root / "flow" / path.name
        usable = 0
        if flow.exists():
            valid = np.isfinite(np.load(flow)["residual"]).sum(2) >= 3
            usable = count(
                (valid.sum(1) >= 7) & valid[:, :2].any(1) & valid[:, -2:].any(1)
            )
        windows = sum(
            1 for line in path.with_suffix(".txt").open() if not line.startswith("#")
        )
        print(
            path.stem.removeprefix("extra-"),
            round(float(a["frames"] / a["fps"]), 2),
            int(a["frames"]),
            count(slice(None)),
            count(a["match"]),
            count(np.isfinite(a["obs"][:, 0])),
            usable,
            windows,
            sep="\t",
        )


if __name__ == "__main__":
    source, dest = map(Path, sys.argv[1:])
    write_browser(source, dest)
    coverage(source.parent)

"""Measure manually inspected passages. Run after pose_waves.py and optionally pose_flow.py.

python studies/pose_passages.py DIR passages.tsv OUTPUT.json
TSV has prefix, track number, start, stop, facing (+1 right, -1 left, 0 turning),
group, performer, description. Time in seconds. All metrics are in the image plane.
"""

from pathlib import Path
import csv
import json
import sys
import numpy as np


def oscillations(t, coordinates):
    # No trend removal for a supposed closed cycle. Uniform phase in elapsed time.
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
    c = np.linalg.lstsq(X, coordinates, rcond=None)[0]
    z = c[1::2] + 1j * c[2::2]
    amp = abs(z)
    lag = np.angle(z[0] * z[0, 1].conj()) * 180 / np.pi
    # Compare equal-size models for the vertical coordinate. Hold out blocks.
    y = coordinates[:, -1]
    losses = []
    for cols in [[0, 1, 2], [0, 3, 4], [0, 1, 2, 3, 4]]:
        pred = np.zeros(len(y))
        for test in np.array_split(np.arange(len(y)), 8):
            train = np.ones(len(y), bool)
            train[test] = False
            coef = np.linalg.lstsq(X[train][:, cols], y[train], rcond=None)[0]
            pred[test] = X[test][:, cols] @ coef
        losses.append(np.sqrt(np.mean((pred - y) ** 2)))
    return dict(lag=lag, amp=amp, loss=losses)


def flow_modes(flow):
    # Each row of the grid is a local measurement, of which at least three
    # of five samples must survive. Require coverage of both ends.
    u = np.arange(1, 10) / 10
    X = np.stack(
        [np.ones_like(u), u - 0.5, np.sin(np.pi * u), np.sin(2 * np.pi * u)], axis=1
    )
    r = np.ma.median(np.ma.masked_invalid(flow), axis=2).filled(np.nan)
    valid = np.isfinite(flow).sum(2) >= 3
    keep = (valid.sum(1) >= 7) & valid[:, :2].any(1) & valid[:, -2:].any(1)
    out = np.full((len(r), 3), np.nan)
    if keep.any():
        W = X[None] * valid[keep, :, None]
        y = np.where(valid[keep], r[keep], 0)[:, :, None]
        beta = np.linalg.pinv(W) @ y
        err = np.sqrt(((y - W @ beta) ** 2).sum((1, 2)) / valid[keep].sum(1))
        out[keep] = np.column_stack((beta[:, 2:, 0], err))
    return out


def measure(root, path, track, start, stop, facing, group, name, note):
    a = dict(np.load(path))
    t = a["t"]
    k = (
        np.isin(a["ids"], [int(n) for n in track.split("+")])
        & (t >= start)
        & (t < stop)
    )
    if k.sum() < 10:
        raise ValueError((path, track, start, stop))
    time = t[k]
    if np.any(np.diff(time) <= 0):
        raise ValueError((path, track, "overlap"))
    phase = (time - start) / (stop - start)
    d = np.median(a["L"][k])
    p = a["points"][k] / d
    p[:, :, 0] *= facing or 1
    cf = a["conf"][k]
    o = a["obs"][k]
    flow = root / "flow" / path.name
    modes = (
        flow_modes(np.load(flow)["residual"][k])
        if flow.exists()
        else np.full((len(p), 3), np.nan)
    )
    keep = np.isfinite(o[:, 0])
    crop = root / "crops" / f"{path.stem}_{track}_{start}.npz"
    focused = np.full((len(time), 7), np.nan)
    if crop.exists():
        from pose_waves import outline

        isolated = np.load(crop)
        if not np.array_equal(isolated["index"], np.flatnonzero(k)):
            raise ValueError(f"Crop alignment changed for {crop.name}")
        focused = outline(isolated["cuts"])
    # Motion of opposite edges can disagree when width changes or one edge
    # includes an arm. Report it, even for apparently successful segmentations.
    edge = None
    if keep.sum() >= 10:
        l, r = o[keep, :4:2], o[keep, 1:4:2]
        common, diff = (l + r) / 2, (l - r) / 2
        edge = [np.std(common, 0), np.std(diff, 0)]
    coords = np.column_stack((p[:, 1:5, 0], p[:, 2, 1]))

    def rel(base):
        return coords - np.column_stack([base[:, 0]] * 4 + [base[:, 1]])

    refs = [np.zeros_like(p[:, 0]), p[:, 0], p[:, 5], p[:, 6]]
    projections = []
    for ref, ix in zip(refs, [None, 0, 5, 6]):
        valid = np.ones(len(time), bool) if ix is None else cf[:, ix] > 0.35
        if valid.mean() < 0.8 or valid.sum() < 16:
            projections.append(None)
            continue
        projections.append(oscillations(phase[valid], rel(ref)[valid]))
    # Hold the reference fixed when comparing independent localizations.
    mp = np.load(root / path.name)
    m = np.load(root / "tracks" / path.name)["matched"][k]
    check = None
    if (m >= 0).mean() >= 0.65:
        h = mp["points"][m[m >= 0], 23:25, :2].mean(1) * [facing or 1, -1] / d
        other = coords[m >= 0].copy()
        other[:, [1, 4]] = h
        check = oscillations(phase[m >= 0], other)
    # Only export measured positions. Hide low-confidence landmarks and gaps.
    p[cf < 0.35] = np.nan
    record = np.column_stack(
        (time, p.reshape(len(p), -1), o[:, :4], modes, focused[:, :4], a["breadth"][k])
    )
    return dict(
        video=path.stem.removeprefix("extra-"),
        track=track,
        start=start,
        end=stop,
        facing=facing,
        group=group,
        name=name,
        note=note,
        fps=float(a["fps"]),
        length=d,
        n=len(p),
        paired=(m >= 0).sum(),
        sections=keep.sum(),
        isolated=np.isfinite(focused[:, 0]).sum(),
        edge=edge,
        flow=np.isfinite(modes[:, 0]).sum(),
        refs=projections,
        second=check,
        series=record,
    )


def clean(item):
    if isinstance(item, dict):
        return {k: clean(v) for k, v in item.items()}
    if isinstance(item, (np.ndarray, list)):
        return [clean(v) for v in item]
    if isinstance(item, (float, np.floating)):
        return round(float(item), 5) if np.isfinite(item) else None
    if isinstance(item, np.integer):
        return int(item)
    return item


def simulation(row):
    p = np.array(row["frames"])
    d = np.median(np.linalg.norm(p[:, 2] - p[:, 3], axis=1))
    p /= d
    phase = np.arange(len(p)) / len(p)
    refs = []
    for base in [np.zeros_like(p[:, 0]), p[:, 0], p[:, 5], p[:, 6]]:
        coords = np.column_stack(
            (p[:, 1:5, 0] - base[:, 0, None], p[:, 2, 1] - base[:, 1])
        )
        refs.append(oscillations(phase, coords))
    series = np.column_stack(
        (phase * row["period"], p.reshape(len(p), -1), np.full((len(p), 12), np.nan))
    )
    return dict(
        name=row["name"],
        note=f"{row['bend']}° · {row['hipPath']}",
        group="Model",
        start=0,
        end=row["period"],
        fps=len(p) / row["period"],
        n=len(p),
        facing=1,
        length=d,
        refs=refs,
        series=series,
    )


if __name__ == "__main__":
    root, table, dest = map(Path, sys.argv[1:])
    records = []
    for row in csv.reader(table.read_text().splitlines(), delimiter="\t"):
        if not row or row[0].startswith("#"):
            continue
        prefix, n, b, e, face, *labels = row
        (path,) = (root / "waves").glob(prefix + "*.npz")
        records.append(
            clean(measure(root, path, n, float(b), float(e), int(face), *labels))
        )
    if (root / "model.json").exists():
        records.extend(
            clean(simulation(row))
            for row in json.loads((root / "model.json").read_text())
        )
    dest.write_text(json.dumps(records, separators=(",", ":"), allow_nan=False))

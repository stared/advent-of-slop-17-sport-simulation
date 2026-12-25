"""Screen every tracklet. Output candidates for inspection, never automatic dance labels.

python studies/pose_waves.py DIR [prefix ...]
Requires numpy. Input from pose_tracks.py. Axes are image right and up.
"""

from pathlib import Path
import sys
import numpy as np


def outline(cuts):
    """Project both contours separately. Remove offset and slope simultaneously."""
    u = np.arange(1, 20) / 20
    design = np.array(
        [np.ones_like(u), u - 0.5, np.sin(np.pi * u), np.sin(2 * np.pi * u)]
    ).T
    edges = cuts[:, :, :2]
    width = edges[:, :, 1] - edges[:, :, 0]
    valid = (cuts[:, :, 2] > 0.75) & (width > 0.22) & (width < 1.17)
    ok = (valid.sum(1) >= 16) & valid[:, :3].any(1) & valid[:, -3:].any(1)
    out = np.full((len(cuts), 7), np.nan)
    if ok.any():
        X = design[None] * valid[ok, :, None]
        Y = np.where(valid[ok, :, None], edges[ok], 0)
        beta = np.linalg.pinv(X) @ Y
        resid = np.sqrt(((Y - X @ beta) ** 2).sum((1, 2)) / (valid[ok].sum(1) * 2))
        out[ok] = np.column_stack(
            (
                beta[:, 2:].reshape(-1, 4),
                resid,
                valid[ok].sum(1),
                (Y[:, :, 1] - Y[:, :, 0]).sum(1) / valid[ok].sum(1),
            )
        )
    return out


def series(path):
    body = np.load(path)
    tr = np.load(path.parent / "tracks" / path.name)
    p = tr["p"]
    ids, t, m = tr["ids"], tr["t"] / float(tr["fps"]), tr["matched"]
    section = outline(body["cuts"])
    obs = np.full((len(t), 7), np.nan)
    obs[m >= 0] = section[m[m >= 0]]

    def pair(j):
        return p[:, j : j + 2, :2].mean(1)

    H, S = pair(11), pair(5)
    L = np.linalg.norm(S - H, axis=1)
    breadth = np.linalg.norm(p[:, 5, :2] - p[:, 6, :2], axis=1) / L
    # Nose is tracked separately to identify changes of facing. Ears may be hidden.
    points = np.stack(
        (pair(15), pair(13), H, S, p[:, 0, :2], p[:, 15, :2], p[:, 16, :2]), axis=1
    ) * [1, -1]
    conf = np.stack(
        (
            p[:, 15:17, 2].min(1),
            p[:, 13:15, 2].min(1),
            p[:, 11:13, 2].min(1),
            p[:, 5:7, 2].min(1),
            p[:, 0, 2],
            p[:, 15, 2],
            p[:, 16, 2],
        ),
        axis=1,
    )
    return dict(
        t=t,
        ids=ids,
        L=L,
        breadth=breadth,
        points=points,
        conf=conf,
        obs=obs,
        match=m >= 0,
        fps=float(tr["fps"]),
        frames=int(tr["frames"]),
    )


def basis(t):
    a = 2 * np.pi * t
    return np.column_stack(
        (np.ones_like(a), t - 0.5, np.cos(a), np.sin(a), np.cos(2 * a), np.sin(2 * a))
    )


def scan(data):
    ids, t = data["ids"], data["t"]
    results = []
    order = np.argsort(ids, kind="stable")
    for idx in np.split(order, np.where(np.diff(ids[order]))[0] + 1):
        if len(idx) < 0.95 * data["fps"]:
            continue
        time = t[idx]
        for duration in (1.25, 1.75, 2.4, 3.2, 4.2, 5.6, 7.2):
            starts = np.arange(time[0], time[-1] - duration + 0.06, duration / 8)
            for start, i, j in zip(
                starts, time.searchsorted(starts), time.searchsorted(starts + duration)
            ):
                k = idx[i:j]
                if len(k) < 0.8 * duration * data["fps"]:
                    continue
                q = data["points"][k, :5]
                length = np.median(data["L"][k])
                if length < 20:
                    continue
                x = (q[:, 1:, 0] - q[:, 0:1, 0]) / length
                b = basis((time[i:j] - start) / duration)
                beta = np.linalg.lstsq(b, x, rcond=None)[0]
                z = beta[2] + 1j * beta[3]
                lag = np.angle(z[2] * z[1].conj()) / 2 / np.pi
                amp = abs(z)
                err = np.sqrt(np.mean((x - b[:, :4] @ beta[:4]) ** 2, axis=0))
                valid = (data["conf"][k, 0] > 0.35).mean()
                side = np.mean(data["breadth"][k] < 0.45)
                quality = np.isfinite(data["obs"][k, 0]).mean()
                score = min(amp[1], amp[2], 0.55) * abs(np.sin(2 * np.pi * lag))
                score *= (
                    (0.2 + 0.8 * valid)
                    * (0.25 + 0.75 * side)
                    * (0.6 + 0.4 * quality)
                    / (1 + 6 * err[1:3].mean())
                )
                results.append(
                    [
                        score,
                        start,
                        start + duration,
                        ids[k[0]],
                        lag,
                        valid,
                        side,
                        quality,
                        *amp,
                    ]
                )
    return np.array(results).reshape(-1, 12)


def process(path):
    dest = path.parent / "waves"
    dest.mkdir(exist_ok=True)
    data = series(path)
    np.savez_compressed(dest / path.name, **data)
    rows = scan(data)
    np.savetxt(
        dest / (path.stem + ".txt"),
        rows[rows[:, 0].argsort()[::-1]],
        fmt="%.5f",
        header="score start end track lag feet profile outline knee hip shoulder nose",
    )
    print(
        path.stem,
        data["frames"],
        len(rows),
        int(data["match"].sum()),
        np.isfinite(data["obs"][:, 0]).sum(),
        flush=True,
    )


if __name__ == "__main__":
    root = Path(sys.argv[1])
    for prefix in sys.argv[2:] or [""]:
        for track in sorted((root / "tracks").glob(prefix + "*.npz")):
            if not (root / "waves" / track.name).exists():
                process(root / track.name)

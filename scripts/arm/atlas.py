"""Pack the four UV islands and rasterise surface attributes into texture space."""

import numpy as np

from common import WORK, islands, normals
from shape import ARM, seat

S = 2048
out = {}
# The masks in skin.py use the places of the sculpted hand, so it is not raised here.
for L in (3, 2):
    v = seat(ARM[f"v{L}"], raised=False)
    f = ARM[f"f{L}"]
    uv = ARM[f"uv{L}"].astype(float)
    lab = islands(f, uv)
    cen = {l: (v[f[lab == l]].reshape(-1, 3).mean(0), (lab == l).sum()) for l in np.unique(lab)}
    keys = {}
    nm = normals(v, f)
    for l, (c, n) in cen.items():
        x = c[0]
        if x > 40:
            keys[l] = "back" if nm[f[lab == l]].reshape(-1, 3)[:, 2].mean() > 0 else "palm"
        else:
            keys[l] = "wrist" if x > -90 else "arm"
    if L == 3:
        info = {}
        for l, k in keys.items():
            q = uv[lab == l].reshape(-1, 2)
            lo, hi = q.min(0), q.max(0)
            info.setdefault(k, []).append((lo, hi))
        # px boxes: x,y,w,h (origin bottom left)
        box = {
            "back": (12, 820, 1000, 1216),
            "palm": (1036, 820, 1000, 1216),
            "wrist": (12, 12, 1290, 796),
            "arm": (1316, 12, 720, 796),
        }
        lohi = {k: (np.min([a for a, _ in q], 0), np.max([b for _, b in q], 0)) for k, q in info.items()}
    U = np.empty_like(uv)
    for l, k in keys.items():
        lo, hi = lohi[k]
        x, y, w, h = box[k]
        m = lab == l
        s = min(w / (hi - lo)[0], h / (hi - lo)[1])
        s2 = np.array([s, s])
        if k in ("wrist", "arm"):
            s2 = np.array([w / (hi - lo)[0], h / (hi - lo)[1]])
        U[m] = (uv[m] - lo) * s2 + [x, y]
    out[f"U{L}"] = U
    # splat
    ni = 16 if L == 3 else 32
    t = (np.arange(ni) + 0.5) / ni
    a, b = np.meshgrid(t, t)
    a = a.ravel()
    b = b.ravel()
    w = np.stack([(1 - a) * (1 - b), a * (1 - b), a * b, (1 - a) * b], 0)
    P = np.zeros((S, S, 3), "f4")
    N = np.zeros((S, S, 3), "f4")
    K = np.zeros((S, S), bool)
    for i in range(0, len(f), 20000):
        F = f[i : i + 20000]
        q = np.einsum("fkc,ks->fsc", U[i : i + 20000], w)
        ix = q[..., 0].astype(int)
        iy = q[..., 1].astype(int)
        P[iy, ix] = np.einsum("fkc,ks->fsc", v[F], w)
        N[iy, ix] = np.einsum("fkc,ks->fsc", nm[F], w)
        K[iy, ix] = 1
    N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-6)
    out.update({f"P{L}": P, f"N{L}": N, f"K{L}": K})
np.savez(WORK / "atlas.npz", **out)

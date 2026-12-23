"""Grow the arm hair: four points for each hair, rooted in the skin."""

import numpy as np

from common import WORK, normals, ss
from shape import ARM, seat

rng = np.random.default_rng(11)
v = seat(ARM["v2"])
f = ARM["f2"]
t = np.vstack([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
nm = normals(v, f)
a = v[t]
A = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1) / 2


def strands(n):
    k = rng.choice(len(t), n, p=A / A.sum())
    u, w = rng.random(n), rng.random(n)
    m = u + w > 1
    u[m], w[m] = 1 - u[m], 1 - w[m]
    p = a[k, 0] + u[:, None] * (a[k, 1] - a[k, 0]) + w[:, None] * (a[k, 2] - a[k, 0])
    q = nm[t[k]]
    N = q[:, 0] * (1 - u - w)[:, None] + q[:, 1] * u[:, None] + q[:, 2] * w[:, None]
    N /= np.linalg.norm(N, axis=1, keepdims=True)
    return p, N


p, N = strands(60000)
x, y, z = p.T
up = N[:, 2]
rad = -N[:, 1]
dens = ss(up, -0.25, 0.45) * (1 - ss(x, 10, 34)) + 0.55 * ss(rad, 0.2, 0.8) * (1 - ss(x, -60, -10)) * ss(
    up, -0.6, 0
)
dens += ss(up, 0.3, 0.8) * ss(x, 14, 30) * (1 - ss(x, 62, 96)) * 0.30 * ss(y, -26, 4)
dens += ss(up, 0.75, 0.95) * ss(x, 124, 130) * (1 - ss(x, 146, 152)) * 0.22
dens *= x > -250
k = rng.random(len(p)) < dens * 0.62
p, N, x, y = p[k], N[k], x[k], y[k]
n = len(p)
L = np.where(
    x < 20, np.interp(x, [-250, -90, -30], [13, 11, 7.5]), np.interp(x, [20, 60, 150], [5.5, 4, 2.6])
) * rng.lognormal(0, 0.28, n)
flow = np.stack(
    [
        np.interp(x, [-250, -120, 0, 150], [0.35, 0.5, 0.75, 0.9]),
        np.where(N[:, 2] > -0.2, 0.85, 0.4) * np.interp(x, [-250, 20, 60], [1, 0.9, 0.45]),
        np.zeros(n),
    ],
    1,
)
flow += rng.normal(0, 0.20, (n, 3))
flow -= N * (flow * N).sum(1, keepdims=True)
flow /= np.linalg.norm(flow, axis=1, keepdims=True)
side = np.cross(N, flow)
cv = rng.normal(0, 0.16, n)
# four points: leaves the skin at a low angle, arches, and settles
pts = []
R = np.interp(x, [-200, -40, 150], [44, 30, 22])
for s in (0, 0.34, 0.68, 1):
    d = s * L
    lift = np.sin(np.pi * min(s, 0.92) * 0.8) * L * 0.085 + 0.06
    # follow the round arm so tips stay close to it
    drop = d * d / (2 * R) * abs(flow @ [0, 1, 0])
    pts.append(
        p
        + flow * d[:, None]
        + side * (cv * s * s * L)[:, None]
        + N * (lift - drop * 0.92 + (s > 0) * 0.10)[:, None]
    )
P = np.stack(pts, 1)
o = rng.permutation(n)
P = P[o]
np.savez(WORK / "hair.npz", P=P)

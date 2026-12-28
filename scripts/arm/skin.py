"""Paint skin in texture space from 3D positions, so nothing shows at the UV seams."""

import numpy as np
from PIL import Image
from scipy.interpolate import CubicSpline
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf, map_coordinates
from scipy.spatial import cKDTree

from common import PUBLIC, WORK, ss
from shape import FEMALE, FINGERS, JOINTS, THUMB_BACK

prefix = "skin-female" if FEMALE else "skin"
D = np.load(WORK / "atlas.npz")
S = 2048
K = D["K3"]
rng = np.random.default_rng(5)
idx = edt(~K, return_distances=False, return_indices=True)
near = edt(~K) < 10
fill = lambda a: a[idx[0], idx[1]]
P = fill(D["P3"])
N3 = fill(D["N3"])
N2 = np.where(D["K2"][..., None], D["N2"], 0)
i2 = edt(~D["K2"], return_distances=False, return_indices=True)
N2 = D["N2"][i2[0], i2[1]]
M = near
p = P[M].astype("f4")
n = N3[M]
x, y, z = p.T
# Tip, last joint, middle joint and knuckle of each finger. The thumb has no middle joint, so its base follows.
ORDER = {f: ("tip", "distal", "middle", "knuckle") for f in FINGERS}
ORDER["thumb"] = ("tip", "distal", "knuckle", "base")
J = {f: [np.array(JOINTS[f][k], float) for k in order] for f, order in ORDER.items()}

# value noise in 3D
G = rng.random((64, 64, 64)).astype("f4")


def noise(q, s, o=0):
    c = (q / s + o * 17.3) % 64
    return map_coordinates(G, c.T, order=1, mode="grid-wrap") * 2 - 1


def fbm(q, s, k=4, o=0):
    return sum(noise(q, s / 2**i, o + i) * 0.55**i for i in range(k))


def cells(spacing, seed, stretch=None):
    # surface points with a minimum spacing, by voxel hashing with jitter
    q = p if stretch is None else p * stretch
    r = np.random.default_rng(seed)
    pick = q[r.integers(0, len(q), int(3e6))] + r.normal(0, spacing * 0.12, (int(3e6), 3))
    k = np.floor(pick / spacing).astype("i8")
    _, u = np.unique(k[:, 0] * 4000003 + k[:, 1] * 2003 + k[:, 2], return_index=True)
    d, _ = cKDTree(pick[u]).query(q, k=2, workers=-1)
    return (d[:, 1] - d[:, 0]) / spacing, d[:, 0] / spacing


palm = ss(-n[:, 2] + 0.12 * noise(p, 9), 0.02, 0.42) * ss(x, 18, 46)
# the heel of the hand on the little finger side: the pale skin starts low, where the edge turns under
heel = ss(np.interp(x, [18, 60], [-7, -20]) - z + 1.5 * noise(p, 9), 0, 9)
palm *= 1 - (1 - heel) * ss(y, 2, 16) * (1 - ss(x, 60, 85))
# finger sides are half palm: use each finger's own frame


def dist(pts, q=p):
    pts = np.array(pts, float)
    d, i = cKDTree(pts).query(q, workers=-1)
    return d


fin = {}
for f in J:
    t, d, m, c = J[f]
    best = None
    for a, b in ((t, d), (d, m), (m, c)):
        u = b - a
        s = np.clip(((p - a) @ u) / (u @ u), 0, 1)
        q = np.linalg.norm(p - a - s[:, None] * u, axis=1)
        best = q if best is None else np.minimum(best, q)
    fin[f] = best
near_f = np.stack(list(fin.values()))
who = near_f.argmin(0)
h = np.zeros(len(p), "f4")
crease = np.zeros(len(p), "f4")
blood = 0.10 * fbm(p, 16, 3, 1) + 0.07 * noise(p, 3, 4) + 0.05 * noise(p, 1.2, 5)
mel = 0.05 * fbm(p, 22, 4, 2) + 0.028 * noise(p, 2.2, 8)
# --- skin relief
c1, _ = cells(1.25, 1, np.array([1.25, 0.9, 1], "f4"))
c2, _ = cells(0.62, 2)
c3, pore = cells(1.9, 3)
back = 1 - palm
line1 = np.exp(-((c1 / 0.17) ** 2))
line2 = np.exp(-((c2 / 0.22) ** 2))
h -= back * (0.050 * line1 + 0.022 * line2)
h -= back * 0.05 * np.exp(-((pore / 0.13) ** 2))
h += palm * (0.012 * noise(p, 0.7, 3) - 0.02 * line2)
mel += back * (0.05 * line1 + 0.02 * line2 + 0.05 * np.exp(-((pore / 0.12) ** 2))) - 0.0
# --- joints: folds over the knuckles, flexion lines on the palm side


def fold(centre, axis, side, pos, amp, width, reach, wob=0.8, seed=0):
    global h, crease
    s = (p - centre) @ axis + wob * noise(p, 5, seed) + 0.2 * noise(p, 1.7, seed + 3)
    m = np.exp(-((np.linalg.norm(p - centre, axis=1) / reach) ** 4)) * side
    g = np.zeros(len(p), "f4")
    for k, a in pos:
        g += a * np.exp(-(((s - k) / width) ** 2))
    h -= amp * g * m
    crease += 0.7 * g * m * min(1, amp / 0.3)


wrap = np.zeros(len(p), "f4")
for i, f in enumerate(J):
    t, d, m, c = J[f]
    w = (who == i) * 1.0
    ax = (d - m) / np.linalg.norm(d - m)
    # the finger's dorsal direction: up, across its axis
    up = np.array([0, 0, 1.0]) if f != "thumb" else THUMB_BACK.copy()
    up -= ax * (up @ ax)
    up /= np.linalg.norm(up)
    q = p - m
    q -= np.outer(q @ ax, ax)
    sd = (q @ up) / np.maximum(np.linalg.norm(q, axis=1), 1e-3)
    top = ss(sd, 0.1, 0.65) * w
    bot = ss(-sd, -0.25, 0.35) * w
    if f == "thumb":
        pm = ss(-sd + 0.1 * noise(p, 8), -0.05, 0.45)
        mine = np.clip(w * 4, 0, 1) * ss(x, 58, 66) * ss(-y, -4, 8)
        palm = palm * (1 - mine) + pm * mine
    big = 1.15 if f != "pinky" else 0.95
    if f != "thumb":
        fold(
            m,
            ax,
            top,
            [(-5.2, 0.45), (-3.2, 0.8), (-1.5, 1), (0, 0.9), (1.6, 1), (3.4, 0.7), (5.4, 0.4)],
            0.24,
            0.42,
            10 * big,
            0.6,
            i,
        )
        fold(d, ax, top, [(-2.2, 0.6), (-0.8, 1), (0.7, 0.9), (2.1, 0.6)], 0.16, 0.36, 7.5 * big, 0.4, i + 7)
        fold(m, ax, bot, [(-1.1, 1), (1.3, 0.6)], 0.22, 0.5, 12, 0.7, i + 11)
        fold(d, ax, bot, [(0, 1)], 0.21, 0.5, 10, 0.6, i + 17)
        fold(m + (c - m) * 0.47, ax, bot, [(-0.9, 1), (1.2, 0.5)], 0.22, 0.5, 12, 0.7, i + 23)
    else:
        fold(
            d,
            ax,
            top,
            [(-4.4, 0.35), (-2.5, 0.7), (-1.1, 1), (0.9, 0.9), (2.2, 0.6), (4.3, 0.35)],
            0.17,
            0.38,
            9,
            0.4,
            i,
        )
        fold(d, ax, bot, [(-0.8, 1), (1.3, 0.7)], 0.3, 0.5, 12, 0.7, i + 11)
        fold(m, ax, top, [(-2, 0.6), (0, 0.7), (2, 0.6)], 0.12, 0.5, 10, 1, i + 3)
    # blood: over the joints and in the fingertip
    for cc, r, a in ((m, 8.5, 0.55), (d, 6, 0.38), (c if f != "thumb" else m, 10, 0.34)):
        blood += (
            a
            * np.exp(-((np.linalg.norm(p - cc - up * 6, axis=1) / r) ** 2))
            * (w if cc is not c else 1)
            * np.clip(sd * 2 + 1, 0, 1)
        )
    blood += 0.55 * np.exp(-((np.linalg.norm(p - t, axis=1) / 13) ** 2)) * w
    mel += (
        0.10 * np.exp(-((np.linalg.norm(p - m - up * 7, axis=1) / 6.5) ** 2)) * w
        + 0.06 * np.exp(-((np.linalg.norm(p - d - up * 5, axis=1) / 5) ** 2)) * w
    )
# --- wrist creases on the palm side
wm = ss(-n[:, 2], 0.0, 0.5)
for k, a in ((27, 1), (31.5, 0.75), (22.5, 0.35)):
    s = x - k + 0.004 * (y) ** 2 * 0.5 - 0.02 * y + 1.0 * noise(p, 7, k) + 0.3 * noise(p, 2, k)
    g = (
        np.exp(-((s / (0.7 + 0.25 * noise(p, 5, k + 3))) ** 2))
        * wm
        * np.clip(0.6 + 0.55 * noise(p, 6, k + 5), 0, 1)
    )
    h -= 0.17 * a * g
    crease += 0.34 * a * g
# --- palm lines


def path(pts, w, amp, mask, col=1, rough=1.0):
    global h
    pts = np.array(pts, float)
    t = np.linspace(0, len(pts) - 1, 500)
    c = CubicSpline(range(len(pts)), pts)(t)
    q = np.stack([x + rough * noise(p, 6, 3), y + rough * noise(p, 6, 9)], 1)
    d, i = cKDTree(c).query(q, workers=-1)
    e = np.minimum(1, np.minimum(t[i], t[-1] - t[i]) * 2.5)
    g = (
        np.exp(-((d / (w * (1 + 0.3 * noise(p, 5, 4)))) ** 2))
        * mask
        * e
        * np.clip(0.68 + 0.5 * noise(p, 7, 2), 0, 1)
    )
    h -= amp * g
    return g


pf = ss(-n[:, 2], 0.05, 0.4) * ss(x, 34, 44)
for pts, a in (
    ([[46, -6], [60, -12], [76, -22], [88, -37]], 0.4),
    ([[60, 24], [74, 6], [86, -14], [90, -36]], 0.3),
    ([[96, 30], [92, 12], [98, -6], [108, -18]], 0.34),
):
    crease += 0.32 * path(pts, 0.8, a * 0.62, pf)
# --- veins: blue lines with a soft rise, on the back of the hand and inside the wrist
vein = np.zeros(len(p), "f4")


def veins(lines, mask, w, rise, col):
    global h
    if FEMALE:
        rise *= 0.05
        col *= 0.08
    for pts in lines:
        pts = np.array(pts, float)
        t = np.linspace(0, len(pts) - 1, 600)
        c = CubicSpline(range(len(pts)), pts)(t)
        q = np.stack(
            [
                x + 2.2 * noise(p, 17, 2) + 0.6 * noise(p, 6, 5),
                y + 2.2 * noise(p, 17, 6) + 0.6 * noise(p, 6, 8),
            ],
            1,
        )
        d, i = cKDTree(c).query(q, workers=-1)
        e = ss(np.minimum(t[i], t[-1] - t[i]), 0, 0.45)
        h += rise * np.exp(-((d / w) ** 2)) * mask * e
        vein[:] = np.maximum(vein, col * np.exp(-((d / (w * 1.25)) ** 2)) * mask * e)


dm = ss(n[:, 2], 0.25, 0.65) * (1 - palm)
veins(
    [
        [[-120, 18], [-70, 16], [-30, 12], [10, 10], [40, 8], [62, 9], [84, 5], [98, 6]],
        [[62, 9], [80, 17], [100, 10]],
        [[-150, -10], [-95, -12], [-40, -14], [5, -13], [40, -12], [60, -14], [82, -21], [102, -30]],
        [[60, -14], [78, -9], [99, -12]],
        [[40, 8], [52, -3], [60, -14]],
        [[-95, -12], [-60, 2], [-30, 12]],
    ],
    dm,
    2.1,
    0.24,
    0.42,
)
im = ss(-n[:, 2], 0.2, 0.6) * (1 - ss(x, 30, 44))
veins(
    [
        [[-210, 6], [-150, 2], [-100, 8], [-60, 3], [-20, 7], [14, 4], [36, 8]],
        [[-190, -18], [-130, -20], [-80, -13], [-35, -17], [5, -12], [34, -16]],
        [[-100, 8], [-75, -3], [-35, -17]],
        [[-60, 3], [-30, 14], [0, 16], [24, 20]],
    ],
    im,
    1.9,
    0.07,
    0.6,
)
# tendons at the inner wrist
for y0, a in ((-2, 0.55), (-9.5, 0.45)):
    h += (0.35 if FEMALE else 1) * a * np.exp(-(((y - y0 - 0.04 * x) / 1.9) ** 2)) * im * ss(x, -85, -20) * (1 - ss(x, 8, 26))
# --- spots
if not FEMALE:
    sp = p[rng.integers(0, len(p), 900)]
    sp = sp[sp[:, 0] < 150]
    r = rng.gamma(2.2, 0.22, len(sp)) + 0.15
    st = rng.random(len(sp)) ** 2 * 0.22
    d, i = cKDTree(sp).query(p, workers=-1)
    mel += st[i] * np.exp(-((d / r[i]) ** 2)) * back
crease = np.clip(crease, 0, 1)
mel += 0.16 * crease
blood += 0.2 * crease
# --- nails, drawn on the sculpted plates
nail = np.zeros((S, S), "f4")
edge = np.zeros((S, S), "f4")
lun = np.zeros((S, S), "f4")
yy, xx = np.mgrid[0:S, 0:S]
top_ = S - 1 - yy
ridge = np.zeros((S, S), "f4")
for (cx, cy), (ox, oy), dr, hl, hw in [
    ((38, 373), (200, 243), (-0.7, -0.7), 114, 98),
    ((38, 182), (208, 245), (-0.7, -0.7), 118, 83),
    ((177, 59), (200, 235), (-0.15, -1), 126, 112),
    ((340, 60), (200, 212), (0, -1), 119, 102),
    ((487, 144), (205, 210), (0.3, -0.95), 100, 81),
]:
    dr = np.array(dr) / np.linalg.norm(dr)
    X = xx - (2 * cx - 50 + ox / 4)
    Y = top_ - (2 * cy - 50 + oy / 4)
    a = (X * dr[0] + Y * dr[1]) / (hl / 4)
    b = (X * -dr[1] + Y * dr[0]) / (hw / 4)
    rr = (abs(a) ** 2.9 + abs(b) ** 2.9) ** (1 / 2.9)
    m = 1 - ss(rr, 0.93, 1.06)
    nail = np.maximum(nail, m)
    tip = a - (-0.16 * b * b)
    edge = np.maximum(edge, m * ss(tip, 0.60, 0.74))
    lun = np.maximum(lun, m * (1 - ss(a + 0.75 + 0.55 * b * b * 1.4, 0.0, 0.22)) * 0.9)
    ridge += m * np.sin(b * 38 + 3 * np.sin(b * 9)) * 0.5
H = np.zeros((S, S), "f4")
H[M] = h
H = np.where(nail > 0.02, H * (1 - nail), H)
H += 0.012 * ridge
# --- normal map in level 2 tangent space
px = lambda a, ax: (np.roll(a, -1, ax) - np.roll(a, 1, ax)) / 2
Pu, Pv = px(gf(P, (2, 2, 0)), 1), px(gf(P, (2, 2, 0)), 0)
lu = np.linalg.norm(Pu, axis=2) + 1e-4
lv = np.linalg.norm(Pv, axis=2) + 1e-4
T = Pu - N2 * (Pu * N2).sum(2, keepdims=True)
T /= np.linalg.norm(T, axis=2, keepdims=True) + 1e-6
B = np.cross(N2, T)
sg = np.sign((B * Pv).sum(2, keepdims=True))
B *= sg
inner = edt(K) > 2
Hu = px(H, 1) / lu
Hv = px(H, 0) / lv
Hu[~inner] = 0
Hv[~inner] = 0
n3 = N3 / np.linalg.norm(N3, axis=2, keepdims=True)
nx = (n3 * T).sum(2) - np.clip(Hu, -0.8, 0.8)
ny = (n3 * B).sum(2) - np.clip(Hv, -0.8, 0.8)
nz = np.maximum((n3 * N2).sum(2), 0.2)
nn = np.stack([nx, ny, nz], 2)
nn /= np.linalg.norm(nn, axis=2, keepdims=True)
nn[~near] = [0, 0, 1]
Image.fromarray(((nn * 0.5 + 0.5) * 255 + 0.5).astype("uint8")[::-1]).save(
    PUBLIC / f"{prefix}-normal.webp", quality=90, method=4
)
# cavity from the relief itself
cav = np.clip((gf(H, 3) - H) * 2.2, -0.2, 0.5)


def full(a, bg=0.0):
    o = np.full((S, S), bg, "f4")
    o[M] = a
    return o


A = np.stack(
    [0.5 + 0.5 * np.clip(full(blood), -1, 1), np.clip(0.35 + full(mel) + 0.35 * cav, 0, 1), full(vein)], 2
)
A = np.where(nail[..., None] > 0, A * (1 - nail[..., None]) + np.array([0.5, 0.35, 0]) * nail[..., None], A)
Image.fromarray((A * 255 + 0.5).astype("uint8")[::-1]).save(PUBLIC / f"{prefix}-tint.webp", quality=88, method=4)
# palm, nail (with the pale free edge and lunula above one half), gloss
R = full(0.5 + 0.13 * fbm(p, 5, 3, 6) - 0.10 * np.clip(crease, 0, 1), 0.5)
NL = nail * 0.5 + 0.5 * np.clip(edge + 0.45 * lun, 0, 1) * nail
Bm = np.stack([full(palm), NL, np.clip(R * (1 - nail) + 0.95 * nail, 0, 1)], 2)
Image.fromarray((Bm * 255 + 0.5).astype("uint8")[::-1]).resize((1024, 1024), Image.LANCZOS).save(
    PUBLIC / f"{prefix}-mask.webp", quality=88, method=4
)

"""Finish a draped sleeve: a cuff with a hem, stitches or ribs, and shade. usage: tailor.py name"""

import json
import sys
from math import pi, tau

import bpy  # noqa: F401  mathutils comes with it
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.ndimage import gaussian_filter1d as g1, map_coordinates

from common import WORK, quads, ss
from shape import ARM, shape

# The sweater that goes over the shirt has to clear its cuff.
SHIRT_CUFF = WORK / "shirt-cuff.npy"
TH = {"knit": 2.6, "over": 2.6, "shirt": 1.5}
arm = shape(ARM["v2"])


def gridnormals(P):
    a = np.roll(P[:, :-1], -1, 1) - np.roll(P[:, :-1], 1, 1)
    b = np.gradient(P[:, :-1], axis=0)
    n = np.cross(a, b)
    n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9)
    return np.concatenate([n, n[:, :1]], 1)


def sample(G, r, c):
    # smooth lookup in a closed grid at fractional ring r, side c
    n = G.shape[1]
    pad = np.concatenate([G[:, -3:], G, G[:, :3]], 1)
    return np.stack(
        [map_coordinates(pad[..., k], [r, c % n + 3], order=3, mode="nearest") for k in range(G.shape[2])], -1
    )


def finish(name, out, buttons):
    # --- shade: how much open sky each point sees
    vs = [arm]
    fs = [ARM["f2"]]
    o = len(arm)
    for q in out:
        vs.append(q["P"].reshape(-1, 3))
        fs.append(quads(*q["P"].shape[:2], o))
        o += q["P"].shape[0] * q["P"].shape[1]
    if name == "over":
        q = np.load(SHIRT_CUFF)
        vs.append(q.reshape(-1, 3))
        fs.append(quads(*q.shape[:2], o))
    bvh = BVHTree.FromPolygons(np.concatenate(vs).tolist(), np.concatenate(fs).tolist())
    rg = np.random.default_rng(1)
    ray = rg.normal(size=(26, 3))
    ray /= np.linalg.norm(ray, axis=1, keepdims=True)
    for q in out:
        P = q["P"]
        n_ = gridnormals(P)
        mid = P[:, :-1].mean(1, keepdims=True)
        s = np.sign(np.median((n_ * (P - mid)).sum(2)[len(P) // 3 :]))
        n_ = n_ * s
        q["N"] = n_
        q["flip"] = bool(s > 0)
        ao = np.ones(P.shape[:2])
        for i in range(P.shape[0]):
            if q["D"][i, 0] > 300:
                continue
            for j in range(0, P.shape[1] - 1, 2):
                v, nn = P[i, j], n_[i, j]
                d_ = ray + nn * 1.02
                d_ /= np.linalg.norm(d_, axis=1, keepdims=True)
                o_ = Vector(v + nn * 0.45)
                hit = 0
                for t in d_:
                    h_ = bvh.ray_cast(o_, Vector(t), 38)
                    if h_[0] is not None:
                        hit += 1 - h_[3] / 38 * 0.8
                ao[i, j] = 1 - hit / len(d_)
            ao[i, 1:-1:2] = (ao[i, 0:-2:2] + np.roll(ao[i, 0:-1:2], -1)[: len(ao[i, 1:-1:2])]) / 2
            ao[i, -1] = ao[i, 0]
        ao[:, :-1] = g1(g1(ao[:, :-1], 0.8, axis=1, mode="wrap"), 0.8, axis=0)
        ao[:, -1] = ao[:, 0]
        q["A"] = np.clip(ao * q["mark"], 0, 1)
    if name == "shirt":
        np.save(SHIRT_CUFF, out[0]["P"])
    if buttons:
        (WORK / "buttons.json").write_text(json.dumps(buttons))
    np.save(
        WORK / f"finished-{name}.npy",
        np.array(out, dtype=object),
        allow_pickle=True,
    )


for name in sys.argv[1:]:
    buttons = []
    d = np.load(WORK / f"draped-{name}.npz")
    n, nr = int(d["n"]), int(d["nr"])
    G = d["p"].reshape(nr, n, 3).astype(float)
    D = d["D"].reshape(nr, n)[:, 0]
    X = d["X"].reshape(nr, n)[:, 0]
    XR = d["XR"].reshape(nr, n)[:, 0]
    if name not in TH:
        from outerwear import cut

        pieces, studs = cut(name, G, D, X[0], sample, gridnormals)
        finish(name, pieces, studs)
        continue
    CU = 62 if name == "knit" else 58 if name == "over" else 64
    th = TH[name]
    out = []
    # the simulated cloth crumples at the size of its own mesh: relax that away, keep the folds
    fade = ss(D, CU - 9, CU - 4)[:, None, None]
    k = 1.0
    if name != "shirt":
        seam = ((1 - ss(D, CU + 6, CU + 30)) * ss(D, CU - 30, CU - 16))[:, None, None]
        G = G + (g1(g1(G, 1.6, axis=0, mode="nearest"), 4, axis=1, mode="wrap") - G) * seam
    S_ = g1(g1(G, k, axis=0, mode="nearest"), k, axis=1, mode="wrap")
    S_ = S_ + 0.5 * (S_ - g1(g1(S_, k, axis=0, mode="nearest"), k, axis=1, mode="wrap"))
    S_ = g1(g1(S_, 0.7, axis=0, mode="nearest"), 0.7, axis=1, mode="wrap")
    G = G + (S_ - G) * fade
    # a cuff is an even band around the wrist, a little wider toward the elbow; the sleeve follows it
    px = [-15, -50, -80, -110]
    gap = dict(knit=3.0, over=7.4, shirt=4.2)[name]
    ell = [
        np.interp(G[:, :, 0], px[::-1], q[::-1])
        for q in (
            [0, 1, 2, 3],
            [0, 0, -1.2, -2.4],
            [32.5 + gap, 33.2 + gap, 34.8 + gap, 36.6 + gap],
            [27 + gap, 29.5 + gap, 33.2 + gap, 36 + gap],
        )
    ]
    th_ = np.arctan2(G[..., 2] - ell[1], G[..., 1] - ell[0])
    r_ = ell[2] * ell[3] / np.hypot(ell[3] * np.cos(th_), ell[2] * np.sin(th_))
    even = np.stack([G[..., 0], ell[0] + r_ * np.cos(th_), ell[1] + r_ * np.sin(th_)], -1) - G
    last = np.where(D <= CU)[0][-1]
    G = G + np.where(
        (D <= CU)[:, None, None],
        even,
        g1(even[last], 4, axis=0, mode="wrap")[None] * (1 - ss(D, CU, CU + 50))[:, None, None],
    )
    skin = BVHTree.FromPolygons(arm.tolist(), ARM["f2"].tolist())
    for _ in range(3):
        mv = np.zeros_like(G)
        for i in np.where((D > CU - 1) & (D < 400))[0]:
            for j in range(n):
                h_, nn_, _i, d_ = skin.find_nearest(Vector(G[i, j]))
                sd = (Vector(G[i, j]) - h_).dot(nn_)
                lim = th * 1.05
                if -9 < sd < lim:
                    mv[i, j] = np.array(nn_) * (lim - sd)
        if not mv.any():
            break
        G = G + g1(g1(mv, 1, axis=0, mode="nearest"), 1, axis=1, mode="wrap") * 1.3
    N0 = gridnormals(np.concatenate([G, G[:, :1]], 1))[:, :-1]
    if (N0[5, :, :] * (G[5] - G[5].mean(0))).sum() < 0:
        N0 = -N0
    # --- cuff
    if name == "shirt":
        ds = np.unique(
            np.concatenate(
                [
                    np.arange(0, CU + 2, 2.0),
                    np.arange(4.4, 7.6, 0.4),
                    np.arange(CU - 7.6, CU - 4.4, 0.4),
                    np.arange(0, 1.6, 0.4),
                    [CU + 1.5],
                ]
            )
        )
        m = 288
    else:
        ds = np.arange(0, CU + 0.01, 1.5)
        ds[-1] = CU
        m = 252
    r = np.interp(ds, D, np.arange(nr))
    c = np.arange(m) * n / m
    R, Cc = np.meshgrid(r, c, indexing="ij")
    Q = sample(G, R, Cc)
    NN = sample(N0, R, Cc)
    NN /= np.linalg.norm(NN, axis=2, keepdims=True)
    a = np.arange(m) / m * tau
    mark = np.ones(Q.shape[:2])
    dsg = ds[:, None]
    if name == "shirt":
        ang = ((a - 1.02) % tau) * 31  # mm from the free edge of the overlap
        over = 1.7 * (1 - ss(ang, 16, 70))
        over = np.where(ang > tau * 31 - 1.2, 0, over)
        Q = Q + NN * (over[None, :, None] + 0.4)
        dash = np.arange(m) % 4 < 3
        for s0 in (6.0, CU - 6.0):
            g = np.exp(-(((dsg - s0) / 0.45) ** 2))
            Q -= NN * (0.30 * g)[..., None]
            mark *= 1 - g * np.where(dash, 0.10, 0.34)[None]
            Q += NN * (0.16 * np.exp(-(((abs(dsg - s0) - 1.6) / 0.9) ** 2)))[..., None]
        g = np.exp(-(((ang - 6) / 0.6) ** 2))[None] * (dsg > 5) * (dsg < CU - 5)
        mark *= 1 - 0.2 * g
        Q -= NN * (0.2 * g)[..., None]
        edge = np.exp(-(((ang - tau * 31) / 2.2) ** 2)) + np.exp(-((ang / 0.7) ** 2))
        mark *= 1 - 0.45 * np.exp(-(((ang - tau * 31 + 1.6) / 2.0) ** 2))[None]
        rng = np.random.default_rng(2)
        w = sum(
            rng.normal() * np.sin(k * a + rng.random() * tau + dsg * 0.03 * rng.normal())
            for k in (2, 3, 4, 5, 7)
        )
        Q += NN * (0.22 * w * ss(ds, 8, 30)[:, None])[..., None]
    else:
        ribs = 21
        f = 1 - ss(ds, CU - 16, CU - 1)[:, None]
        wave = np.cos(a * ribs)[None]
        Q += NN * (0.75 * f * np.sign(wave) * abs(wave) ** 0.7)[..., None]
        mark *= 1 - 0.30 * f * np.clip(-wave, 0, 1) ** 0.8
        Q += NN * (0.5 * np.exp(-(((dsg - 2.5) / 3) ** 2)))[..., None]
    if name != "shirt":
        # clear of the skin, and of the shirt cuff where there is one
        vs = [arm]
        fs = [ARM["f2"]]
        if name == "over":
            q = np.load(SHIRT_CUFF)
            vs.append(q.reshape(-1, 3))
            fs.append(quads(*q.shape[:2], len(arm)))
        for it in range(14):
            mv = np.zeros(Q.shape[:2])
            mid = Q.mean(1, keepdims=True)
            for v_, f_ in zip(vs, fs):
                tree = BVHTree.FromPolygons(np.concatenate(vs).tolist(), f_.tolist())
                for i in range(len(Q)):
                    for j in range(m):
                        h_, _n, _i, d_ = tree.find_nearest(Vector(Q[i, j]))
                        out_ = (Q[i, j] - np.array(h_)) @ NN[i, j]
                        if abs(out_) < d_ / 2:
                            # past the end of the shirt cuff, with nothing below to clear
                            continue
                        sd = d_ if out_ > 0 else -d_
                        need = th + (0.9 if v_ is arm else 0.7)
                        if sd < need:
                            mv[i, j] = max(mv[i, j], need - sd)
            if mv.max() < 0.05:
                break
            mv = np.maximum(g1(g1(mv, 5, axis=0, mode="nearest"), 26, axis=1, mode="wrap") * 1.5, mv * 0.35)
            Q = Q + NN * mv[..., None]
    END = g1(Q[-1], 5, axis=0, mode="wrap")
    # hem: round the edge and run back inside
    e = Q[0]
    ne = NN[0]
    ax = e.mean(0) - Q[min(12, len(Q) - 1)].mean(0)
    ax /= np.linalg.norm(ax)
    h = th / 2
    rows = []
    rx = []
    rd = []
    for q in np.linspace(pi / 2, -pi / 2, 8)[1:]:
        rows.append(e - ne * h + ne * h * np.sin(q) + ax * h * 1.15 * np.cos(q))
        rx.append(X[0])
        rd.append(-1 - (pi / 2 - q))
    for back in (3, 8, 15):
        i = np.abs(ds - back).argmin()
        rows.append(Q[i] - NN[i] * th)
        rx.append(X[0] - back)
        rd.append(-5 - back)
    lip = np.array(rows)[::-1]
    Q = np.concatenate([lip, Q], 0)
    rx = np.array(rx[::-1] + list(X[0] - ds))
    dl = np.array(rd[::-1] + list(ds))
    mk = np.concatenate(
        [
            np.where(
                np.array(rd[::-1])[:, None] < -5, 0.35, np.where(np.array(rd[::-1])[:, None] < -2.6, 0.6, 1.0)
            )
            * np.ones((1, m)),
            mark,
        ],
        0,
    )
    if True:
        i = len(Q) - 1
        mk = np.concatenate([mk, mk[-1:] * 0.55], 0)
        Q = np.concatenate([Q, Q[-1:] - NN[-1:] * (1.4 if name == "shirt" else 2.6)], 0)
        rx = np.append(rx, rx[-1])
        dl = np.append(dl, dl[-1] + 0.8)
    Q = np.concatenate([Q, Q[:, :1]], 1)
    mk = np.concatenate([mk, mk[:, :1]], 1)
    k = len(Q)
    if name == "shirt":
        U = np.tile(np.arange(m + 1) / m * 2, (k, 1))
        V = np.tile((-dl / 142)[:, None], (1, m + 1))
    else:
        # ribs in the tile line up with the ribs in the shape: knit columns on the crests
        U = np.tile(np.arange(m + 1) / m * 7 + 1 / 6, (k, 1))
        V = np.tile((-dl / 41.0)[:, None], (1, m + 1))
    out.append(
        dict(
            name=name + "-cuff",
            P=Q,
            X=np.tile(rx[:, None], (1, m + 1)),
            U=U,
            V=V,
            D=np.tile(dl[:, None], (1, m + 1)),
            mark=mk,
        )
    )
    if name == "shirt":
        for bd in (21.0, 45.0):
            i = np.abs(dl - bd).argmin()
            j = int((1.02 + 8.5 / 31) / tau * m)
            p = Q[i, j]
            q = Q[i, j + 6] - Q[i, j - 6]
            w = Q[i + 4, j] - Q[i - 4, j]
            nn = np.cross(q, w)
            nn /= np.linalg.norm(nn)
            nn *= np.sign(nn @ (p - Q[i, :-1].mean(0)))
            buttons.append(dict(at=p.round(3).tolist(), normal=nn.round(4).tolist(), x=float(rx[i])))
    # --- body
    keep = np.where(D >= (CU - 0.01 if name != "shirt" else CU - 7))[0]
    keep = keep[D[keep] < 452]
    P = G[keep].copy()
    # tucked under the end of the cuff, then a little fuller than the cuff so the sleeve runs on in one line
    tuck, puff = (0.7, 3.2) if name == "shirt" else (0, 2.0)
    dc = D[keep] - CU
    P += N0[keep] * (puff * ss(dc, 1, 13) * (1 - ss(dc, 25, 130)) - tuck * (1 - ss(dc, 1, 6)))[:, None, None]
    if name != "shirt":
        # start under the end of the cuff and follow it out
        e_ = np.concatenate([END, END[:3]], 0)
        off = (
            np.stack(
                [np.interp(np.arange(n) * len(END) / n, np.arange(len(e_)), e_[:, k]) for k in range(3)], -1
            )
            - G[keep[0]]
        )
        dk = D[keep] - CU
        P = (
            P
            + off[None] * (1 - ss(dk, 0, 34))[:, None, None]
            - N0[keep] * (1.5 * (1 - ss(dk, 1, 9)))[:, None, None]
        )
    dd, along, length = D[keep], X[keep], XR[keep]
    if name != "shirt":
        # Reach on under the cuff, so the two overlap rather than only touch.
        lead = P[:1] + [4, 0, 0] - 2 * N0[keep[:1]]
        P = np.concatenate([lead, P])
        dd, along, length = (np.insert(a, 0, a[0] + by) for a, by in ((dd, -4), (along, 4), (length, 4)))
    P = np.concatenate([P, P[:, :1]], 1)
    tw, thh, cnt = (41.6, 41.0, 6) if name != "shirt" else (142, 142, 2)
    U = np.tile(np.arange(n + 1) / n * cnt, (len(P), 1))
    V = np.tile((length / thh)[:, None], (1, n + 1))
    out.append(
        dict(
            name=name + "-body",
            P=P,
            X=np.tile(along[:, None], (1, n + 1)),
            U=U,
            V=V,
            D=np.tile(dd[:, None], (1, n + 1)),
            mark=np.ones(P.shape[:2]),
            flat=None,
        )
    )
    # a cuff mostly turns in one piece with the wrist; the sleeve behind it takes up the twist
    e0 = X[0]
    for q in out:
        d_ = e0 - q["X"]
        q["X"] = e0 - np.where(
            d_ < 0, d_, np.interp(d_, [0, CU, CU + 80, CU + 400], [0, CU * 0.4, CU + 80, CU + 400])
        )
    for b in buttons:
        b["x"] = float(e0 - (e0 - b["x"]) * 0.4)
    finish(name, out, buttons)

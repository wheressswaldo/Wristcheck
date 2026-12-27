"""Write the arm, its hair and its skeleton to arm.glb in the work folder."""

import json
import struct

import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation

from common import PUBLIC, WORK
from shape import ARM, FEMALE, THUMB_BACK, bend, seat

R = json.loads((WORK / "rig.json").read_text())
B = np.load(WORK / "rigged.npz")
U = np.load(WORK / "atlas.npz")["U2"] / 2048
FB = 9
fx = np.linspace(-226, -26, FB)


def forew(x, nb):
    q = np.clip(np.interp(x, fx, np.arange(FB)), 0, FB - 1)
    i0 = np.minimum(q.astype(int), FB - 2)
    fr = q - i0
    W = np.zeros((len(x), nb))
    r = np.arange(len(x))
    W[r, i0] += 1 - fr
    W[r, i0 + 1] += fr
    return W


def top4(W):
    i = np.argsort(-W, axis=1)[:, :4]
    w = np.take_along_axis(W, i, 1)
    w /= w.sum(1, keepdims=True)
    q = np.round(w * 255).astype(int)
    q[:, 0] += 255 - q.sum(1)
    i = np.where(q > 0, i, 0)
    return i.astype("u1"), q.astype("u1")


class Buffer:
    def __init__(s):
        s.b = bytearray()
        s.v = []
        s.a = []

    def add(s, arr, typ, ct, norm=False, target=None, mm=False):
        while len(s.b) % 4:
            s.b.append(0)
        o = len(s.b)
        s.b += arr.tobytes()
        s.v.append(
            {"buffer": 0, "byteOffset": o, "byteLength": arr.nbytes, **({"target": target} if target else {})}
        )
        d = {"bufferView": len(s.v) - 1, "componentType": ct, "count": len(arr), "type": typ}
        if norm:
            d["normalized"] = True
        if mm:
            d["min"] = arr.min(0).tolist()
            d["max"] = arr.max(0).tolist()
        s.a.append(d)
        return len(s.a) - 1


def pad4(a):
    return np.hstack([a, np.zeros((len(a), 4 - a.shape[1]), a.dtype)])


def build():
    g = Buffer()
    v, n, W = B["v"], B["n"], B["weights"]
    f = ARM["f2"]
    # split at UV seams
    key = np.hstack([f.reshape(-1, 1), np.round(U.reshape(-1, 2) * 65535)]).astype("i8")
    u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    inv = inv.ravel()
    q = inv.reshape(-1, 4)
    tri = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    vi = u[:, 0]
    pos = v[vi]
    nr = n[vi]
    uv = u[:, 1:]
    J, Wq = top4(W[vi])
    # run the open end of the upper arm on past the edge of any window
    e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 3]], f[:, [3, 0]]])
    es = np.sort(e, 1)
    _, ix, ct = np.unique(es, axis=0, return_index=True, return_counts=True)
    edge = e[ix[ct == 1]]
    lk = {}
    [lk.setdefault(int(a), i) for i, a in enumerate(vi)]
    ring = np.unique(edge)
    far = bend(np.array([[-420.0, 0, 0], [-300.0, 0, 0]]))
    d = far[0] - far[1]
    d /= np.linalg.norm(d)
    m = {int(a): len(pos) + i for i, a in enumerate(ring)}
    pos = np.vstack([pos, v[ring] + d * 320])
    nr = np.vstack([nr, n[ring]])
    uv = np.vstack([uv, uv[[lk[int(a)] for a in ring]]])
    J = np.vstack([J, J[[lk[int(a)] for a in ring]]])
    Wq = np.vstack([Wq, Wq[[lk[int(a)] for a in ring]]])
    ex = []
    [ex.extend([[lk[int(b)], lk[int(a)], m[int(a)]], [lk[int(b)], m[int(a)], m[int(b)]]]) for a, b in edge]
    tri = np.vstack([tri, np.array(ex)])
    assert len(pos) < 65536
    prim = {
        "attributes": {
            "POSITION": g.add(pos.astype("<f4"), "VEC3", 5126, target=34962, mm=True),
            "NORMAL": g.add(pad4(np.round(nr * 127).astype("i1")), "VEC3", 5120, True, 34962),
            "TEXCOORD_0": g.add(uv.astype("<u2"), "VEC2", 5123, True, 34962),
            "JOINTS_0": g.add(J, "VEC4", 5121, target=34962),
            "WEIGHTS_0": g.add(Wq, "VEC4", 5121, True, 34962),
        },
        "indices": g.add(tri.astype("<u2").ravel(), "SCALAR", 5123, target=34963),
    }
    g.v[g.a[prim["attributes"]["NORMAL"]]["bufferView"]]["byteStride"] = 4
    meshes = [{"primitives": [prim]}]
    if not FEMALE:
        # hairs: four points each
        P = np.load(WORK / "hair.npz")["P"]
        flat = P.reshape(-1, 3)
        root = np.repeat(P[:, 0], 4, 0)
        _, ni = cKDTree(seat(ARM["v2"])).query(root)
        J2, W2 = top4(B["weights"][ni])
        # all points of a hair move with its root
        hp = bend(flat)
        hair = {
            "mode": 0,
            "attributes": {
                "POSITION": g.add(hp.astype("<f4"), "VEC3", 5126, target=34962, mm=True),
                "JOINTS_0": g.add(J2, "VEC4", 5121, target=34962),
                "WEIGHTS_0": g.add(W2, "VEC4", 5121, True, 34962),
            },
        }
        meshes.append({"primitives": [hair]})
    # skeleton: X along the bone, Z toward the back of the hand
    names = R["bones"] + list(R["tips"])
    H = {k: np.array(p, float) for k, p in R["heads"].items()}
    H.update({k: np.array(p) for k, p in R["tips"].items()})
    parent = {}
    kids = {}
    for i in range(FB):
        parent[f"forearm-{i}"] = None
    parent["wrist"] = "forearm-8"
    for fn in ("index", "middle", "ring", "pinky"):
        c = [
            f"{fn}-finger-{k}"
            for k in ("metacarpal", "phalanx-proximal", "phalanx-intermediate", "phalanx-distal", "tip")
        ]
        parent[c[0]] = "wrist"
        for a, b in zip(c, c[1:]):
            parent[b] = a
    c = ["thumb-" + k for k in ("metacarpal", "phalanx-proximal", "phalanx-distal", "tip")]
    parent[c[0]] = "wrist"
    for a, b in zip(c, c[1:]):
        parent[b] = a
    for k, p in parent.items():
        kids.setdefault(p, []).append(k)
    world = {}
    for k in names:
        X = np.array([1.0, 0, 0])
        Z = np.array([0, 0, 1.0])
        if "-finger-" in k or "thumb" in k:
            nx = [c for c in kids.get(k, [])]
            a, b = (H[k], H[nx[0]]) if nx else (H[parent[k]], H[k])
            X = (b - a) / np.linalg.norm(b - a)
            if "thumb" in k:
                Z = THUMB_BACK
        Z = Z - X * (Z @ X)
        Z /= np.linalg.norm(Z)
        M = np.eye(4)
        M[:3, :3] = np.stack([X, np.cross(Z, X), Z], 1)
        M[:3, 3] = H[k]
        world[k] = M
    nodes = [{"name": k} for k in names]
    id_ = {k: i for i, k in enumerate(names)}

    def quat(m):
        return Rotation.from_matrix(m).as_quat().tolist()

    for k in names:
        L = world[k] if parent[k] is None else np.linalg.inv(world[parent[k]]) @ world[k]
        nodes[id_[k]].update(translation=L[:3, 3].tolist(), rotation=quat(L[:3, :3]))
        if k in kids:
            nodes[id_[k]]["children"] = [id_[c] for c in kids[k]]
        if k.startswith("forearm"):
            nodes[id_[k]]["extras"] = {"twist": round(R["twist"][int(k[-1])], 4)}
    ib = np.stack([np.linalg.inv(world[k]).T.ravel() for k in R["bones"]]).astype("<f4")
    ibm = g.add(ib, "MAT4", 5126)
    nodes.append({"name": "skin", "mesh": 0, "skin": 0})
    if not FEMALE:
        nodes.append({"name": "hair", "mesh": 1})
    roots = [id_[k] for k in kids[None]] + list(range(len(names), len(nodes)))
    nodes.append({"name": "arm", "children": roots})
    js = {
        "asset": {"version": "2.0", "generator": "scripts/arm"},
        "scene": 0,
        "scenes": [{"nodes": [len(nodes) - 1]}],
        "nodes": nodes,
        "meshes": meshes,
        "skins": [{"joints": [id_[k] for k in R["bones"]], "inverseBindMatrices": ibm}],
        "accessors": g.a,
        "bufferViews": g.v,
        "buffers": [{"byteLength": len(g.b)}],
    }
    return js, g.b


def write(path, js, b):
    while len(b) % 4:
        b.append(0)
    js["buffers"][0]["byteLength"] = len(b)
    j = json.dumps(js, separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    open(path, "wb").write(
        struct.pack("<4sIII4s", b"glTF", 2, 28 + len(j) + len(b), len(j), b"JSON")
        + j
        + struct.pack("<I4s", len(b), b"BIN\0")
        + bytes(b)
    )


path = WORK / "arm.glb"
write(path, *build())
if FEMALE:
    import gzip

    (PUBLIC / "arm-female.bin").write_bytes(gzip.compress(path.read_bytes(), 9, mtime=0))

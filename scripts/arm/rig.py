"""Give the arm its bones, and share the skin out between them."""

import json

import bpy
import numpy as np

from common import WORK, add_mesh, normals, ss
from shape import ARM, FEMALE, FINGERS, JOINTS, THUMB_BACK, seat, shape, twist

v2, f2 = shape(ARM["v2"]), ARM["f2"]
bpy.ops.wm.read_factory_settings(use_empty=True)
seg = {}
for n in FINGERS:
    L = [JOINTS[n][k] for k in ("base", "knuckle", "middle", "distal", "tip")]
    for i, k in enumerate(("metacarpal", "phalanx-proximal", "phalanx-intermediate", "phalanx-distal")):
        seg[f"{n}-finger-{k}"] = (L[i], L[i + 1])
t, d, m, c = (JOINTS["thumb"][k] for k in ("tip", "distal", "knuckle", "base"))
for k, a, b in (("metacarpal", c, m), ("phalanx-proximal", m, d), ("phalanx-distal", d, t)):
    seg["thumb-" + k] = (a, b)
seg["wrist"] = ([20, 0, -4], [40, 0, -6])
seg["fore"] = ([-230, 0, 0], [18, 0, -3])
o = add_mesh(ARM["v2"] / 100, f2, "arm")
armature = bpy.data.armatures.new("A")
ao = bpy.data.objects.new("A", armature)
bpy.context.collection.objects.link(ao)
bpy.context.view_layer.objects.active = ao
bpy.ops.object.mode_set(mode="EDIT")
for k, (a, b) in seg.items():
    e = armature.edit_bones.new(k)
    e.head = np.array(a) / 100
    e.tail = np.array(b) / 100
bpy.ops.object.mode_set(mode="OBJECT")
o.select_set(True)
ao.select_set(True)
bpy.context.view_layer.objects.active = ao
bpy.ops.object.parent_set(type="ARMATURE_AUTO")
names = [g.name for g in o.vertex_groups]
W = np.zeros((len(v2), len(names)))
for i, vv in enumerate(o.data.vertices):
    for g in vv.groups:
        W[i, g.group] = g.weight
W /= np.maximum(W.sum(1, keepdims=True), 1e-6)
x = ARM["v2"][:, 0]
FB = 9
fx = np.linspace(-226, -26, FB)
bones = ["forearm-%d" % i for i in range(FB)] + ["wrist"] + [k for k in seg if k not in ("wrist", "fore")]
B = np.zeros((len(v2), len(bones)))
h = ss(x, 14, 44)
hand = np.zeros_like(B)
for k in seg:
    if k == "fore":
        hand[:, FB] += W[:, names.index(k)]
    else:
        hand[:, bones.index(k)] += W[:, names.index(k)]
empty = hand.sum(1) < 1e-6
hand[empty, FB] = 1
q = np.clip(np.interp(x, fx, np.arange(FB)), 0, FB - 1)
i0 = np.minimum(q.astype(int), FB - 2)
fr = q - i0
fore = np.zeros_like(B)
R = np.arange(len(x))
fore[R, i0] += 1 - fr
fore[R, i0 + 1] += fr
B = fore * (1 - h[:, None]) + hand * h[:, None]
# which finger a point belongs to, smoothed over the surface
e = np.vstack([f2[:, [0, 1]], f2[:, [1, 2]], f2[:, [2, 3]], f2[:, [3, 0]]])
for _ in range(3):
    S = np.zeros_like(B)
    cnt = np.zeros(len(x))
    for a, b in ((0, 1), (1, 0)):
        np.add.at(S, e[:, a], B[e[:, b]])
        np.add.at(cnt, e[:, a], 1)
    B = B * 0.5 + 0.5 * S / cnt[:, None]
# Bones are rigid. Along each finger the skin changes bone within a few millimetres: a tight
# corner over the back of a knuckle, a wider fold on the palm side.
P2 = ARM["v2"]
for f in (*FINGERS, "thumb"):
    th = f == "thumb"
    line = ("base", "knuckle", "distal", "tip") if th else ("base", "knuckle", "middle", "distal", "tip")
    first, *pts = (np.array(JOINTS[f][k], float) for k in line)
    names_ = (
        ["thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal"]
        if th
        else [
            f"{f}-finger-{k}"
            for k in ("metacarpal", "phalanx-proximal", "phalanx-intermediate", "phalanx-distal")
        ]
    )
    col = [bones.index(k) for k in names_]
    share = B[:, col].sum(1)
    past = []
    up = THUMB_BACK if th else np.array([0, 0, 1.0])
    for j in range(len(pts) - 1):
        a = pts[j] - (first if j == 0 else pts[j - 1])
        b = pts[j + 1] - pts[j]
        a /= np.linalg.norm(a)
        b /= np.linalg.norm(b)
        ax = a + b
        ax /= np.linalg.norm(ax)
        u = up - ax * (up @ ax)
        u /= np.linalg.norm(u)
        q = P2 - pts[j]
        sj = q @ ax
        side = q - np.outer(sj, ax)
        dn = (side @ u) / np.maximum(np.linalg.norm(side, axis=1), 1e-6)
        dorsal = dn * 0.5 + 0.5
        knuckle = j == 0
        half = (9 - 4 * dorsal) if knuckle else (6.5 - 3.2 * dorsal)
        off = (1 + 3.5 * dorsal) if knuckle else (0.4 + 0.9 * dorsal)
        past.append(ss(sj, off - half, off + half))
    for i, c in enumerate(col):
        lo = past[i - 1] if i else 1
        hi = past[i] if i < len(past) else 0
        B[:, c] = share * lo * (1 - hi)
B /= B.sum(1, keepdims=True)
heads = {**{f"forearm-{i}": [fx[i], 0, 0] for i in range(FB)}, "wrist": [28, -1, -5]}
for k in seg:
    if k not in ("wrist", "fore"):
        heads[k] = seg[k][0]
tips = {
    "thumb-tip": JOINTS["thumb"]["tip"],
    **{n + "-finger-tip": JOINTS[n]["tip"] for n in FINGERS},
}
# The hand is raised after the bones were placed, so their heads follow it.
kk = [k for k in heads if not k.startswith("fore")]
hh = seat([heads[k] for k in kk])
hh = {k: p.tolist() for k, p in zip(kk, hh)}
heads.update(hh)
if FEMALE:
    # Smooth the ridges on the back of the hand and knuckles, stopping
    # before the nail beds. Average displacements along connected edges.
    from scipy.sparse import csr_matrix

    neighbours = csr_matrix((np.ones(len(e)), e.T), shape=(len(x), len(x)))
    degree = neighbours.sum(axis=1).A1
    w = ss(x, 20, 55) * (1 - ss(x, 109, 146)) * ss(v2[:, 2], -9, 6)
    for _ in range(6):
        v2 += .45 * w[:, None] * ((neighbours @ v2) / degree[:, None] - v2)
    tips = {k: p.tolist() for k, p in zip(tips, seat(list(tips.values())))}
np.savez(WORK / "rigged.npz", v=v2, weights=B, n=normals(v2, f2))
json.dump(
    dict(
        bones=bones,
        heads=heads,
        tips=tips,
        twist=[float(0.12 + 0.88 * twist(a)) if i < FB - 1 else 1 for i, a in enumerate(fx)],
    ),
    open(WORK / "rig.json", "w"),
)

"""Drape one sleeve over the sculpted arm. usage: drape.py knit|over|shirt"""

import sys
from math import tau

import bpy
import numpy as np
from scipy.ndimage import gaussian_filter1d

from common import WORK, add_mesh, ss
from shape import ARM, bend, seat, shape

name = sys.argv[1]
SP = dict(
    knit=dict(
        edge=-28,
        cuff=62,
        gap=2.0,
        ease=(6.5, 11),
        blouse=3,
        extra=(0.15, 0.06),
        sides=132,
        step=3.0,
        thick=2.4,
        bendk=6,
        tens=12,
        mass=0.45,
        comp=4,
        frames=36,
    ),
    over=dict(
        edge=-45,
        cuff=58,
        gap=5.6,
        ease=(8.5, 11),
        blouse=2,
        extra=(0.15, 0.06),
        sides=132,
        step=3.0,
        thick=2.4,
        bendk=6,
        tens=12,
        mass=0.45,
        comp=4,
        frames=36,
    ),
    shirt=dict(
        edge=-25,
        cuff=64,
        gap=3.0,
        ease=(8, 13),
        blouse=3,
        extra=(0.10, 0.05),
        sides=150,
        step=2.7,
        thick=1.2,
        bendk=0.4,
        tens=25,
        mass=0.18,
        comp=12,
        frames=42,
    ),
)[name]
S = 0.01
v = seat(ARM["v2"])
xs = np.arange(-385, -14, 5.0)
sec = []
for x in xs:
    s = v[abs(v[:, 0] - x) < 4]
    sec.append(
        [
            (s[:, 1].min() + s[:, 1].max()) / 2,
            (s[:, 2].min() + s[:, 2].max()) / 2,
            np.ptp(s[:, 1]) / 2,
            np.ptp(s[:, 2]) / 2,
        ]
    )
sec = gaussian_filter1d(np.array(sec), 1.2, axis=0, mode="nearest")
at = lambda x: [np.interp(x, xs, sec[:, k]) for k in range(4)]
E, CU = SP["edge"], SP["cuff"]
# rings from the cuff edge back past the elbow, finer at the cuff
fine = np.arange(0, CU, 1.3 if name == "shirt" else 2.0)
body = np.arange(CU, 470, SP["step"])
d = np.concatenate([fine, body])
x = E - d
n = SP["sides"]
t = np.arange(n) * tau / n
X, Tt = np.meshgrid(x, t, indexing="ij")
D = E - X
cy, cz, ry, rz = at(X)
ease = (
    SP["gap"]
    + (SP["ease"][0] - SP["gap"]) * ss(D, CU - 2, CU + 45)
    + (SP["ease"][1] - SP["ease"][0]) * ss(D, CU + 60, CU + 220)
    + SP["blouse"] * np.exp(-(((D - CU - 14) / 14) ** 2)) * (D > CU - 6)
)
# a cuff is a cylinder of cloth: it keeps the girth of its narrow end
k = ss(D, CU - 4, CU + 8)
if name != "knit":
    a0 = np.interp(E - 20, xs, sec[:, 2])
    b0 = np.interp(E - 20, xs, sec[:, 3])
    ry = np.where(D < CU + 8, (np.maximum(ry, a0)) * 1, ry)
    rz = np.maximum(rz, b0)
Y = cy + (ry + ease) * np.cos(Tt)
Z = cz + (rz + ease) * np.sin(Tt)
rng = np.random.default_rng(3)
start = np.stack([X, Y, Z], -1).reshape(-1, 3)
# rest shape: straight, with more length than the arm so it gathers
ex = (
    1
    + SP["extra"][0] * ss(D, CU, CU + 12) * (1 - ss(D, CU + 95, CU + 150))
    + SP["extra"][1] * ss(D, CU + 90, CU + 130)
)
if name == "shirt":
    ex = (
        1
        + SP["extra"][0] * ss(D, CU + 4, CU + 30) * (1 - ss(D, CU + 120, CU + 190))
        + SP["extra"][1] * ss(D, CU + 90, CU + 130)
    )
dx = np.diff(X, axis=0, prepend=X[:1])
XR = E + np.cumsum(dx * ex, axis=0)
rest = np.stack([XR, Y, Z], -1).reshape(-1, 3)
p0 = bend(start)
nr = len(x)
i = np.arange(nr - 1)[:, None] * n + np.arange(n)[None]
j = np.arange(nr - 1)[:, None] * n + (np.arange(n)[None] + 1) % n
F = np.stack([i, i + n, j + n, j], -1).reshape(-1, 4)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
arm = add_mesh(shape(ARM["v2"]) * S, ARM["f2"], name="arm")
arm.modifiers.new("c", "COLLISION")
arm.collision.thickness_outer = SP["thick"] * S * 0.8
arm.collision.cloth_friction = 8
p0 = p0 + rng.normal(0, 0.25, p0.shape) * (D.reshape(-1, 1) > CU + 3)
cl = add_mesh(p0 * S, F, name="cloth")
cl.shape_key_add(name="Basis")
kb = cl.shape_key_add(name="rest")
kb.data.foreach_set("co", (rest * S).astype("f").ravel())
kb.value = 0
pin = np.maximum(1 - ss(D, CU - 2, CU + 7), ss(D, 425, 455)).ravel()
g = cl.vertex_groups.new(name="pin")
for a in np.unique(np.round(pin, 2)):
    if a > 0:
        g.add(np.where(np.round(pin, 2) == a)[0].tolist(), float(a), "REPLACE")
m = cl.modifiers.new("cloth", "CLOTH")
s = m.settings
s.vertex_group_mass = "pin"
s.rest_shape_key = kb
s.quality = 7
s.mass = SP["mass"]
s.tension_stiffness = SP["tens"]
s.compression_stiffness = SP["comp"]
s.shear_stiffness = SP["tens"] * 0.4
s.bending_stiffness = SP["bendk"]
s.air_damping = 2
s.tension_damping = 8
s.compression_damping = 8
s.pin_stiffness = 5
m.collision_settings.collision_quality = 3
m.collision_settings.distance_min = SP["thick"] * S * 0.8
m.collision_settings.use_self_collision = True
m.collision_settings.self_distance_min = SP["thick"] * S * 0.9
m.collision_settings.self_friction = 6
sc.gravity = (0, -9.8 * 0.35, -9.8 * 2.2)
sc.frame_start = 1
sc.frame_end = SP["frames"]
m.point_cache.frame_end = SP["frames"]
for f in range(1, SP["frames"] + 1):
    sc.frame_set(f)
dg = bpy.context.evaluated_depsgraph_get()
me = cl.evaluated_get(dg).data
out = np.empty(len(p0) * 3, "f")
me.vertices.foreach_get("co", out)
out = out.reshape(-1, 3) / S
np.savez(WORK / f"draped-{name}.npz", p=out, X=X.ravel(), D=D.ravel(), XR=XR.ravel(), n=n, nr=nr)

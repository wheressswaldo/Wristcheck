"""Cut the left arm out of Blender Studio's realistic bodies and lay it along X, in millimetres.

usage: extract.py human_base_meshes_bundle.blend [--female]
"""

import sys

import bpy
import numpy as np

from common import WORK, islands, pieces

bpy.ops.wm.open_mainfile(filepath=sys.argv[1], load_ui=False, use_scripts=False)
female = "--female" in sys.argv
male = bpy.data.objects["GEO-body_male_realistic"]
body = bpy.data.objects["GEO-body_female_realistic"] if female else male
if female:
    # The sculpts share a cage, but some faces start at a different corner.
    # Transfer only the texture coordinates so the nail and palm masks still fit.
    src, dst = male.data, body.data
    for a, b in zip(src.polygons, dst.polygons):
        corners = dict(zip(a.vertices, a.loop_indices))
        for vertex, loop in zip(b.vertices, b.loop_indices):
            dst.uv_layers[0].data[loop].uv = src.uv_layers[0].data[corners[vertex]].uv
if body.name not in bpy.context.scene.objects:
    bpy.context.scene.collection.objects.link(body)
body.hide_viewport = False

# Joints of the body as it stands, in metres.
SHOULDER, ELBOW, WRIST = (
    np.array([0.215, 1.40, 0]),
    np.array([0.279, 1.114, 0]),
    np.array([0.3692, 0.9075, 0.0555]),
)
if female:
    SHOULDER = np.array([0.16, 1.33, -0.02])
    ELBOW = np.array([0.212, 1.088, -0.033])
    WRIST = np.array([0.321, 0.900, 0.013])
# X runs from the elbow to the fingers, Z out of the back of the wrist.
X = (WRIST - ELBOW) / np.linalg.norm(WRIST - ELBOW)
Z = np.array([0.90, 0.38, 0])
if female:
    Z = np.array([0.87, 0.50, 0])
Z -= X * (Z @ X)
Z /= np.linalg.norm(Z)
AXES = np.stack([X, np.cross(Z, X), Z])


def read(items, name, kind, count, width):
    out = np.empty(count * width, kind)
    items.foreach_get(name, out)
    return out


result = {}
# The app gets subdivision level 2. Level 3 supplies the detail for its normal map.
for level in (2, 3):
    body.modifiers[0].levels = level
    graph = bpy.context.evaluated_depsgraph_get()
    graph.update()
    mesh = body.evaluated_get(graph).to_mesh()
    v = read(mesh.vertices, "co", "f", len(mesh.vertices), 3).reshape(-1, 3)
    # Newer bundles use Blender's Z-up convention.
    if v[:, 2].max() > 1:
        v = v[:, [0, 2, 1]] * [1, 1, -1]
    f = read(mesh.loops, "vertex_index", "i", len(mesh.loops), 1).reshape(-1, 4)
    uv = read(mesh.uv_layers[0].data, "uv", "f", len(mesh.loops), 2).reshape(-1, 4, 2)
    # Keep what is close to the limb, from the middle of the upper arm down.
    at = ELBOW if female else np.array([0.272, 1.12, 0])
    limb = (SHOULDER - at) / np.linalg.norm(SHOULDER - at)
    c = v[f].mean(1)
    along = (c - at) @ limb
    away = np.linalg.norm((c - at) - along[:, None] * limb, axis=1)
    keep = (c[:, 0] > 0.12) & (along < 0.19) & ((away < 0.075) | (along < 0)) & (c[:, 1] > 0.6)
    keep &= ~((along < 0) & (c[:, 0] < (0.15 if female else 0.2)))
    f, uv = f[keep], uv[keep]
    piece = pieces(f, len(v))
    keep = piece == np.bincount(piece).argmax()
    f, uv = f[keep], uv[keep]
    # The cut leaves scraps of the shoulder, which has its own part of the texture.
    island = islands(f, uv)
    keep = np.bincount(island)[island] > len(f) / 50
    f, uv = f[keep], uv[keep]
    used, f = np.unique(f, return_inverse=True)
    points = (v[used] - WRIST) @ AXES.T * 1000
    if female:
        # Seat the band 17 mm down the limb axis and level the knuckles.
        # Keep the elbow at the shared sleeve pivot. Scale the hand to 197 mm
        # from watch centre to middle fingertip (a fit estimate).
        x, y, z = points.T
        x = x - 17
        scale = 0.9 + 0.1 * np.clip(-x / 95, 0, 1)
        points = np.stack([x * scale, (0.988 * y - 0.155 * z) * scale,
                           (0.155 * y + 0.988 * z) * scale], 1)
        result["female"] = True
    result.update(
        {f"v{level}": points, f"f{level}": f.reshape(-1, 4), f"uv{level}": uv}
    )
np.savez(WORK / "arm.npz", **result)

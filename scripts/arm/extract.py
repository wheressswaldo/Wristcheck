"""Cut the left arm out of Blender Studio's male body and lay it along X, in millimetres.

usage: extract.py human_base_meshes_bundle.blend
"""

import sys

import bpy
import numpy as np

from common import WORK, islands, pieces

bpy.ops.wm.open_mainfile(filepath=sys.argv[1], load_ui=False, use_scripts=False)
body = bpy.data.objects["GEO-body_male_realistic"]
if body.name not in bpy.context.scene.objects:
    bpy.context.scene.collection.objects.link(body)
body.hide_viewport = False

# Joints of the body as it stands, in metres.
SHOULDER, ELBOW, WRIST = (
    np.array([0.215, 1.40, 0]),
    np.array([0.279, 1.114, 0]),
    np.array([0.3692, 0.9075, 0.0555]),
)
# X runs from the elbow to the fingers, Z out of the back of the wrist.
X = (WRIST - ELBOW) / np.linalg.norm(WRIST - ELBOW)
Z = np.array([0.90, 0.38, 0])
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
    f = read(mesh.loops, "vertex_index", "i", len(mesh.loops), 1).reshape(-1, 4)
    uv = read(mesh.uv_layers[0].data, "uv", "f", len(mesh.loops), 2).reshape(-1, 4, 2)
    # Keep what is close to the limb, from the middle of the upper arm down.
    at = np.array([0.272, 1.12, 0])
    limb = (SHOULDER - at) / np.linalg.norm(SHOULDER - at)
    c = v[f].mean(1)
    along = (c - at) @ limb
    away = np.linalg.norm((c - at) - along[:, None] * limb, axis=1)
    keep = (c[:, 0] > 0.12) & (along < 0.19) & ((away < 0.075) | (along < 0)) & (c[:, 1] > 0.6)
    keep &= ~((along < 0) & (c[:, 0] < 0.2))
    f, uv = f[keep], uv[keep]
    piece = pieces(f, len(v))
    keep = piece == np.bincount(piece).argmax()
    f, uv = f[keep], uv[keep]
    # The cut leaves scraps of the shoulder, which has its own part of the texture.
    island = islands(f, uv)
    keep = np.bincount(island)[island] > len(f) / 100
    f, uv = f[keep], uv[keep]
    used, f = np.unique(f, return_inverse=True)
    result.update(
        {f"v{level}": (v[used] - WRIST) @ AXES.T * 1000, f"f{level}": f.reshape(-1, 4), f"uv{level}": uv}
    )
np.savez(WORK / "arm.npz", **result)

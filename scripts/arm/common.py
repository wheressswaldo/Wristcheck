"""Paths and small helpers shared by the arm scripts."""

import os
from pathlib import Path

import bpy
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = Path(os.environ.get("ARM_PUBLIC", ROOT / "public"))
# Everything between the steps goes here. It can be deleted at any time.
WORK = Path(os.environ.get("ARM_WORK", ROOT / "scripts/arm/work"))
WORK.mkdir(parents=True, exist_ok=True)


def ss(x, a, b):
    """Smoothstep from a to b."""
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def normals(v, f):
    """Vertex normals of a mesh of quads."""
    a = v[f]
    face = np.cross(a[:, 2] - a[:, 0], a[:, 3] - a[:, 1])
    n = np.zeros_like(v)
    for k in range(4):
        np.add.at(n, f[:, k], face)
    return n / np.linalg.norm(n, axis=1, keepdims=True)


def quads(rows, columns, first=0):
    """Faces of a grid of points."""
    i = np.arange(rows - 1)[:, None] * columns + np.arange(columns - 1)[None] + first
    return np.stack([i, i + columns, i + columns + 1, i + 1], -1).reshape(-1, 4)


def pieces(f, count):
    """Label each face by the connected piece it belongs to."""
    e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 3]]])
    links = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(count, count))
    return connected_components(links)[1][f[:, 0]]


def islands(f, uv):
    """Label each face by its island in the texture."""
    k = np.round(uv.reshape(-1, 2) * 1e5).astype("i8")
    _, corner = np.unique(k[:, 0] * 10**7 + k[:, 1], return_inverse=True)
    return pieces(corner.reshape(-1, 4), corner.max() + 1)


def add_mesh(v, f, name):
    """Put a smooth mesh of quads in the Blender scene."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(np.asarray(v, float).tolist(), [], f.tolist())
    mesh.polygons.foreach_set("use_smooth", np.ones(len(f), bool))
    mesh.update()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    return o

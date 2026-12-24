"""Straighten an oblique photo of a round watch, for watches without a straight-on picture.

  python3 scripts/straighten.py job.json out.png

job.json lists planes, from the outside in. Each has marks that lie on one circle in that plane,
with their angle clockwise from 12 in degrees and their radius in mm. A plane reaches from the
radius `from` to `upTo`, and between two planes the output slides from one to the other, as a
sloped chapter ring does:

  {"photo": "oblique.png", "scale": 30, "span": [50, 56], "planes": [
    {"from": 15.7, "marks": [[x, y, angle, radius], ...]},
    {"upTo": 13, "marks": [...]}]}

At least four marks per plane, best at 30 degree steps. Two planes (bezel and dial) cancel the
shift between them. The pinion ends up in the middle. It prints how far each mark is off, in mm.
"""
import json, sys
import numpy as np
from PIL import Image

job = json.load(open(sys.argv[1]))
photo = np.asarray(Image.open(job['photo']).convert('RGB'))
scale, (width, height) = job['scale'], job['span']
W, H = round(width * scale), round(height * scale)
gx, gy = np.meshgrid((np.arange(W) - W / 2) / scale, (np.arange(H) - H / 2) / scale)
radius = np.hypot(gx, gy)
maps = []
for plane in job['planes']:
    m = np.array(plane['marks'], float)
    a = np.radians(m[:, 2])
    x, y = m[:, 3] * np.sin(a), -m[:, 3] * np.cos(a)
    px, py = m[:, 0], m[:, 1]
    # Millimetres to photo pixels, scaled for a stable solution.
    k = max(photo.shape)
    rows = []
    for X, Y, u, v in zip(x / 20, y / 20, px / k, py / k):
        rows += [[X, Y, 1, 0, 0, 0, -u * X, -u * Y, -u], [0, 0, 0, X, Y, 1, -v * X, -v * Y, -v]]
    h = np.linalg.svd(np.array(rows))[2][-1].reshape(3, 3)
    h = np.diag([k, k, 1]) @ h @ np.diag([1 / 20, 1 / 20, 1])
    back = np.linalg.inv(h) @ np.stack([px, py, np.ones_like(px)])
    off = np.hypot(back[0] / back[2] - x, back[1] / back[2] - y)
    print('off by mm:', np.round(off, 2).tolist())
    q = h @ np.stack([gx.ravel(), gy.ravel(), np.ones(gx.size)])
    maps.append((plane, q[0] / q[2], q[1] / q[2]))

(outer, u, v), r = maps[0], radius.ravel()
for inner, iu, iv in maps[1:]:
    t = np.clip((r - inner['upTo']) / (outer['from'] - inner['upTo']), 0, 1)
    u, v, outer = iu + (u - iu) * t, iv + (v - iv) * t, inner
inside = (u > 0) & (v > 0) & (u < photo.shape[1] - 2) & (v < photo.shape[0] - 2)
u, v = np.where(inside, u, 0), np.where(inside, v, 0)
i, j = u.astype(int), v.astype(int)
f, g = (u - i)[:, None], (v - j)[:, None]
p = photo[j, i] * (1 - f) * (1 - g) + photo[j, i + 1] * f * (1 - g) + photo[j + 1, i] * (1 - f) * g + photo[j + 1, i + 1] * f * g
p[~inside] = 0
Image.fromarray(p.reshape(H, W, 3).astype(np.uint8)).save(sys.argv[2])

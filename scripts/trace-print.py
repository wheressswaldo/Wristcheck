#!/usr/bin/env python3
"""Trace dial print or 3D numeral outlines from a straight, sharp photo into mm paths (pure numpy + PIL).

Auto-loads reviews.local/py so no scipy/skimage installation is needed.

  python scripts/trace-print.py front.png x=945.8 y=927.0 scale=23.715 [turn=0] [mode=auto|dark|bright] [eps=0.015] [preview=out.jpg] NAME=-6.2:6.1:5.2:6.5 ...
  python scripts/trace-print.py front.png x=945.8 y=927.0 scale=23.715 --3d HOURS=-14:14:-14:14

Coordinate convention (unchanged from original trace-print.py):
  - x, y are the dial centre in photo pixels (in the rotated image if turn != 0), scale is px/mm.
  - Each box is left:right:bottom:top in mm with Y UP (toward 12 o'clock).
  - Default SVG output uses canvas coords (Y DOWN) for `c.fill(new Path2D(NAME), 'evenodd')`.
  - With `--3d` (or `3d:NAME=...`), outputs `{outer: Pair[]; holes: Pair[][]}[]` in 3D dial coords (Y UP)
    with CCW outers and CW holes ready for `THREE.Shape` / `ExtrudeGeometry`.
  - `mode=auto` (default) detects dark ink on light dial vs light ink on dark dial per box.
"""
import os
import sys

_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_LOCAL_PY = os.path.join(_ROOT, 'reviews.local', 'py')
if os.path.isdir(_LOCAL_PY) and _LOCAL_PY not in sys.path:
    sys.path.insert(0, _LOCAL_PY)

import numpy as np
from PIL import Image


def smooth_3x3(img):
    k = np.array([1.0, 2.0, 1.0], dtype=np.float32) / 4.0
    out = np.apply_along_axis(lambda r: np.convolve(r, k, mode='same'), 1, img)
    return np.apply_along_axis(lambda c: np.convolve(c, k, mode='same'), 0, out)


def marching_squares(field, level):
    f = np.pad(field, 1, mode='constant', constant_values=0.0)
    H, W = f.shape
    segs = {}

    def interp(v0, v1):
        d = v1 - v0
        return 0.5 if abs(d) < 1e-6 else (level - v0) / d

    def add_seg(p0, p1):
        k0 = (round(p0[0] * 10000), round(p0[1] * 10000))
        k1 = (round(p1[0] * 10000), round(p1[1] * 10000))
        if k0 == k1:
            return
        segs.setdefault(k0, []).append((p0, k1, p1))
        segs.setdefault(k1, []).append((p1, k0, p0))

    table = {
        1: lambda l, t, r, b: [(l, t)],
        2: lambda l, t, r, b: [(t, r)],
        3: lambda l, t, r, b: [(l, r)],
        4: lambda l, t, r, b: [(r, b)],
        6: lambda l, t, r, b: [(t, b)],
        7: lambda l, t, r, b: [(l, b)],
        8: lambda l, t, r, b: [(b, l)],
        9: lambda l, t, r, b: [(t, b)],
        11: lambda l, t, r, b: [(r, b)],
        12: lambda l, t, r, b: [(r, l)],
        13: lambda l, t, r, b: [(t, r)],
        14: lambda l, t, r, b: [(l, t)],
    }

    for y in range(H - 1):
        r0, r1 = f[y], f[y + 1]
        for x in range(W - 1):
            tl, tr, br, bl = r0[x], r0[x + 1], r1[x + 1], r1[x]
            code = (1 if tl >= level else 0) | (2 if tr >= level else 0) | (4 if br >= level else 0) | (8 if bl >= level else 0)
            if code == 0 or code == 15:
                continue
            top = (x + interp(tl, tr) - 1, y - 1)
            right = (x, y + interp(tr, br) - 1)
            bot = (x + interp(bl, br) - 1, y)
            left = (x - 1, y + interp(tl, bl) - 1)
            if code == 5:
                mid = 0.25 * (tl + tr + br + bl)
                pairs = [(left, bot), (top, right)] if mid >= level else [(left, top), (right, bot)]
            elif code == 10:
                mid = 0.25 * (tl + tr + br + bl)
                pairs = [(left, top), (right, bot)] if mid >= level else [(top, right), (bot, left)]
            else:
                pairs = table[code](left, top, right, bot)
            for p0, p1 in pairs:
                add_seg(p0, p1)

    visited, loops = set(), []
    for k0 in list(segs.keys()):
        for p0, k1, p1 in segs[k0]:
            edge = (min(k0, k1), max(k0, k1))
            if edge in visited:
                continue
            loop = [p0]
            visited.add(edge)
            cur_k, cur_p = k1, p1
            while cur_k != k0:
                loop.append(cur_p)
                nxt = None
                for _, nk, np_ in segs[cur_k]:
                    e = (min(cur_k, nk), max(cur_k, nk))
                    if e not in visited:
                        visited.add(e)
                        nxt = (nk, np_)
                        break
                if nxt is None:
                    break
                cur_k, cur_p = nxt
            if len(loop) >= 4:
                loops.append(loop)
    return loops


def rdp(pts, eps):
    if len(pts) <= 3:
        return pts
    p0, p1 = pts[0], pts[-1]
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    denom = max(1e-9, float(np.hypot(dx, dy)))
    max_d, idx = -1.0, 0
    for i in range(1, len(pts) - 1):
        d = abs(dy * pts[i][0] - dx * pts[i][1] + p1[0] * p0[1] - p1[1] * p0[0]) / denom
        if d > max_d:
            max_d, idx = d, i
    if max_d > eps:
        return rdp(pts[:idx + 1], eps)[:-1] + rdp(pts[idx:], eps)
    return [p0, p1]


def simplify_loop(loop, eps):
    half = len(loop) // 2
    a = rdp(loop[:half + 1], eps)
    b = rdp(loop[half:] + [loop[0]], eps)
    return a[:-1] + b[:-1]


def poly_area_signed(lp):
    xs = np.array([p[0] for p in lp])
    ys = np.array([p[1] for p in lp])
    return float(0.5 * (np.dot(xs, np.roll(ys, -1)) - np.dot(ys, np.roll(xs, -1))))


def pt_in_poly(pt, poly):
    x, y = pt
    inside = False
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % n]
        if ((y1 > y) != (y2 > y)) and (x < (x2 - x1) * (y - y1) / (y2 - y1 + 1e-12) + x1):
            inside = not inside
    return inside


def group_3d(loops_y_down):
    lps3 = [[(x, -y) for x, y in lp] for lp in loops_y_down]
    lps3.sort(key=lambda lp: abs(poly_area_signed(lp)), reverse=True)
    outers = []
    for lp in lps3:
        parent = next((o for o in outers if pt_in_poly(lp[0], o['outer'])), None)
        if parent is not None:
            if poly_area_signed(lp) > 0:
                lp = list(reversed(lp))
            parent['holes'].append(lp)
        else:
            if poly_area_signed(lp) < 0:
                lp = list(reversed(lp))
            outers.append({'outer': lp, 'holes': []})
    return outers


def raster_evenodd(loops, size=700, span=17.0):
    img = np.zeros((size, size), dtype=np.uint8)
    sc = size / (2.0 * span)
    ox = oy = size / 2.0
    edges = []
    for lp in loops:
        n = len(lp)
        for i in range(n):
            x0, y0 = lp[i][0] * sc + ox, lp[i][1] * sc + oy
            x1, y1 = lp[(i + 1) % n][0] * sc + ox, lp[(i + 1) % n][1] * sc + oy
            if abs(y1 - y0) < 1e-6:
                continue
            if y0 > y1:
                x0, y0, x1, y1 = x1, y1, x0, y0
            edges.append((y0, y1, x0, (x1 - x0) / (y1 - y0)))
    for y in range(size):
        yf = y + 0.5
        xs = sorted(x0 + (yf - y0) * inv for y0, y1, x0, inv in edges if y0 <= yf < y1)
        for k in range(0, len(xs) - 1, 2):
            img[y, max(0, int(np.ceil(xs[k]))):min(size, int(np.ceil(xs[k + 1])))] = 255
    return img


def main():
    raw_args = sys.argv[1:]
    if not raw_args:
        sys.exit(__doc__)
    photo = raw_args[0]
    flags_3d = False
    kv = {}
    boxes = []
    for tok in raw_args[1:]:
        if tok == '--3d':
            flags_3d = True
        elif '=' in tok:
            k, v = tok.split('=', 1)
            if k in ('x', 'y', 'scale', 'turn', 'mode', 'eps', 'level', 'min_area', 'preview'):
                kv[k] = v
            else:
                boxes.append((k, v))

    x0 = float(kv.get('x', 0))
    y0 = float(kv.get('y', 0))
    scale = float(kv.get('scale', 1))
    turn = float(kv.get('turn', 0))
    mode = kv.get('mode', 'auto')
    eps = float(kv.get('eps', 0.014))
    level_override = float(kv['level']) if 'level' in kv else None
    min_area = float(kv.get('min_area', 0.012))
    preview_path = kv.get('preview', '')

    image = Image.open(photo).convert('RGBA')
    ground = Image.new('RGBA', image.size, 'white')
    ground.alpha_composite(image)
    if abs(turn) > 1e-4:
        ground = ground.rotate(turn, Image.BICUBIC, fillcolor=(255, 255, 255, 255))
    lum = smooth_3x3(np.asarray(ground.convert('L'), np.float32))

    all_preview_loops = []
    for raw_name, box in boxes:
        as_3d = flags_3d or raw_name.startswith('3d:')
        name = raw_name[3:] if raw_name.startswith('3d:') else raw_name
        left, right, bottom, top = map(float, box.split(':'))
        ax, bx = round(x0 + left * scale), round(x0 + right * scale)
        ay, by = round(y0 - top * scale), round(y0 - bottom * scale)
        part_raw = lum[ay:by, ax:bx]

        # Decide polarity: dark ink on light dial vs bright ink on dark dial
        if mode == 'bright' or (mode == 'auto' and np.median(part_raw) < 120):
            signal = part_raw
        else:
            signal = 255.0 - part_raw

        level = level_override if level_override is not None else float((np.percentile(signal, 30) + np.percentile(signal, 99)) / 2.0)
        # Drop contours touching the box border (same safety rule as original trace-print.py)
        H2, W2 = signal.shape
        raw_loops = marching_squares(signal, level)
        kept = []
        for lp in raw_loops:
            touches_edge = any(p[0] <= 0.6 or p[0] >= W2 - 1.6 or p[1] <= 0.6 or p[1] >= H2 - 1.6 for p in lp)
            if touches_edge:
                continue
            pts_mm = [((p[0] + ax - x0) / scale, (p[1] + ay - y0) / scale) for p in lp]
            if abs(poly_area_signed(pts_mm)) < min_area:
                continue
            simp = simplify_loop(pts_mm, eps)
            if len(simp) >= 3:
                kept.append(simp)

        all_preview_loops.extend(kept)
        if as_3d:
            shapes = group_3d(kept)
            fmt = lambda pts: '[' + ','.join(f'[{x:.3f},{y:.3f}]' for x, y in pts) + ']'
            body = ',\n'.join(f" {{outer:{fmt(s['outer'])},holes:[{','.join(fmt(h) for h in s['holes'])}]}}" for s in shapes)
            print(f'export const {name}:{{outer:Pair[];holes:Pair[][]}}[]=[\n{body}\n]')
        else:
            path = ''.join('M' + 'L'.join(f'{x:.3f} {y:.3f}' for x, y in lp) + 'Z' for lp in kept)
            print(f"export const {name}='{path}'")

    if preview_path and all_preview_loops:
        span = max(16.5, max(max(abs(x), abs(y)) for lp in all_preview_loops for x, y in lp) + 1.5)
        mask = raster_evenodd(all_preview_loops, 700, span)
        vec = np.full((700, 700, 3), [14, 15, 18], dtype=np.uint8)
        vec[mask > 0] = [235, 224, 198]
        crop = ground.convert('RGB').crop((round(x0 - span * scale), round(y0 - span * scale), round(x0 + span * scale), round(y0 + span * scale))).resize((700, 700), Image.LANCZOS)
        out = Image.new('RGB', (1400, 700))
        out.paste(crop, (0, 0))
        out.paste(Image.fromarray(vec), (700, 0))
        out.save(preview_path, quality=92)
        print(f'// Preview saved to {preview_path}', file=sys.stderr)


if __name__ == '__main__':
    main()

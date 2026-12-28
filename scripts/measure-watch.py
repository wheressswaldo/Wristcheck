#!/usr/bin/env python3
"""One-shot measurement & diagnostic sheet generator for a straight-on watch front photo.

Uses pure numpy + PIL (auto-loads reviews.local/py). In a single run it measures:
  - Case outer circle (cx, cy, R -> scale px/mm) and fit residual
  - Dial/rehaut inner circle (dcx, dcy, R_dial, V/H aspect ratio, tilt delta from case)
  - Bezel/case radial transitions along 9h, 12h, 6h, 10:30, 7:30
  - Lug outer contour edge(y), total lug-to-lug length, and inner lug opening check
  - Crown diameter, projection past case, and vertical offset
  - Minute track tick spacing (60/180/240/300), regular & minute tick radii, dial roll offset
  - Central hand angles (CW from 12h and handAt CCW deg), tip & counterweight reach
  - Dial background, bright marker/numeral, and hand median RGB hex swatches
  - One combined diagnostic sheet (measure-sheet.jpg): 2/10 mm grid + circles + 6 zoomed 4x crops

Usage:
  python scripts/measure-watch.py <front_photo> --width <mm> [--expected-lug <mm>] [--out <dir>] [--turn <deg>]
"""
import argparse
import os
import sys

_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_LOCAL_PY = os.path.join(_ROOT, 'reviews.local', 'py')
if os.path.isdir(_LOCAL_PY) and _LOCAL_PY not in sys.path:
    sys.path.insert(0, _LOCAL_PY)

import numpy as np
from PIL import Image, ImageDraw


def fit_circle(pts):
    pts = np.asarray(pts, dtype=float)
    A = np.column_stack([2 * pts[:, 0], 2 * pts[:, 1], np.ones(len(pts))])
    b = pts[:, 0] ** 2 + pts[:, 1] ** 2
    sol, *_ = np.linalg.lstsq(A, b, rcond=None)
    cx, cy = sol[0], sol[1]
    R = float(np.sqrt(max(0.0, sol[2] + cx * cx + cy * cy)))
    res = np.abs(np.hypot(pts[:, 0] - cx, pts[:, 1] - cy) - R)
    return float(cx), float(cy), R, float(res.mean()), float(res.max())


def foreground_mask(im_rgba):
    arr = np.asarray(im_rgba)
    alpha = arr[:, :, 3]
    rgb = arr[:, :, :3].astype(np.float32)
    gray = rgb.mean(axis=2)
    # Use alpha channel when photo is a transparent cutout
    if (alpha < 200).mean() > 0.08:
        return alpha > 128, gray, rgb
    # Detect bright vs dark studio background from border pixels
    border = np.concatenate([gray[0, :], gray[-1, :], gray[:, 0], gray[:, -1]])
    bg = float(np.median(border))
    if bg > 200:
        return gray < (bg - 15), gray, rgb
    return np.abs(gray - bg) > 18, gray, rgb


def main():
    ap = argparse.ArgumentParser(description='Measure a straight-on watch front photo in one pass.')
    ap.add_argument('photo', help='Path to straight-on front photo')
    ap.add_argument('--width', type=float, required=True, help='Published case width in mm (excluding crown)')
    ap.add_argument('--expected-lug', type=float, default=0.0, help='Optional published lug width in mm for scale cross-check')
    ap.add_argument('--turn', type=float, default=0.0, help='Optional CCW rotation in degrees before measuring')
    ap.add_argument('--out', default='', help='Output directory for measure-sheet.jpg (defaults to photo folder)')
    args = ap.parse_args()

    im = Image.open(args.photo).convert('RGBA')
    if abs(args.turn) > 1e-4:
        im = im.rotate(args.turn, Image.BICUBIC, fillcolor=(255, 255, 255, 0))
    mask, gray, rgb = foreground_mask(im)
    H, W = gray.shape
    ys_all, xs_all = np.where(mask)
    if len(xs_all) < 100:
        sys.exit('Could not isolate watch foreground mask.')

    # 1. Row-wise silhouette edges & rough 9 o'clock center
    row_l, row_r = {}, {}
    for y in range(int(ys_all.min()), int(ys_all.max()) + 1):
        xs = np.where(mask[y])[0]
        if len(xs) > 10:
            row_l[y] = int(xs[0])
            row_r[y] = int(xs[-1])

    min_l = min(row_l.values())
    cy_est = float(np.mean([y for y, lx in row_l.items() if lx <= min_l + 2]))
    span_x = max(row_r.values()) - min_l
    r_est = span_x * 0.45  # rough radius in px (allows ~10% crown on right)

    # Fit outer round case circle on left flank + right flank outside crown zone
    case_pts = []
    for y in range(int(cy_est - 0.55 * r_est), int(cy_est + 0.55 * r_est)):
        if y in row_l:
            case_pts.append((row_l[y], y))
    for y in list(range(int(cy_est - 0.52 * r_est), int(cy_est - 0.28 * r_est))) + \
             list(range(int(cy_est + 0.28 * r_est), int(cy_est + 0.52 * r_est))):
        if y in row_r:
            case_pts.append((row_r[y], y))

    cx_c, cy_c, R_c, res_mean, res_max = fit_circle(case_pts)
    S = (2.0 * R_c) / args.width
    half_w = args.width / 2.0
    print(f'Image: {W}x{H}  |  Published width: {args.width:.2f} mm')
    print(f'Case circle : cx={cx_c:.2f}, cy={cy_c:.2f}, R={R_c:.2f} px -> scale={S:.4f} px/mm (fit mean={res_mean:.2f} px, max={res_max:.2f} px)')

    # 2. Inner dial/rehaut circle (radial edge transition from dial color outward)
    c_patch = gray[int(cy_c - 2.5 * S):int(cy_c + 2.5 * S), int(cx_c - 2.5 * S):int(cx_c + 2.5 * S)]
    dial_bg = float(np.percentile(c_patch, 35))
    dark_dial = dial_bg < 110
    rehaut_pts = []
    for deg in range(0, 360, 2):
        rad = np.deg2rad(deg)
        rs = np.arange(half_w * 0.62 * S, half_w * 0.90 * S, 0.5)
        xs = np.clip(np.round(cx_c + rs * np.cos(rad)).astype(int), 0, W - 1)
        ys = np.clip(np.round(cy_c + rs * np.sin(rad)).astype(int), 0, H - 1)
        vals = gray[ys, xs]
        if dark_dial:
            # Find strong rise from black dial into bright rehaut/bezel (skip single thin ticks by requiring 3px sustained)
            above = vals > max(65.0, dial_bg + 45.0)
            hit = None
            for i in range(len(above) - 4):
                if above[i:i + 5].all():
                    hit = rs[i]
                    break
        else:
            grad = np.abs(np.diff(vals))
            hit = rs[int(np.argmax(grad))] if len(grad) else None
        if hit is not None:
            rehaut_pts.append((cx_c + hit * np.cos(rad), cy_c + hit * np.sin(rad), hit / S))

    dcx, dcy, dR = cx_c, cy_c, half_w * 0.78 * S
    if len(rehaut_pts) >= 20:
        rp = np.array(rehaut_pts)
        med_r = np.median(rp[:, 2])
        good = rp[np.abs(rp[:, 2] - med_r) < 0.45]
        if len(good) >= 12:
            dcx, dcy, dR, _, _ = fit_circle(good[:, :2])
            rh = [np.hypot(x - dcx, y - dcy) / S for x, y, _ in good if abs(y - dcy) < 0.25 * R_c]
            rv = [np.hypot(x - dcx, y - dcy) / S for x, y, _ in good if abs(x - dcx) < 0.25 * R_c]
            vh = (np.median(rv) / np.median(rh)) if (rh and rv) else 1.0
            print(f'Dial opening: cx={dcx:.2f} (dx={(dcx-cx_c)/S:+.2f} mm), cy={dcy:.2f} (dy={(dcy-cy_c)/S:+.2f} mm), R={dR/S:.2f} mm (D={2*dR/S:.2f} mm), V/H={vh:.4f}')
            if abs(dcx - cx_c) / S > 0.25 or abs(dcy - cy_c) / S > 0.35:
                print('  [NOTE] Dial center offset from case circle -> photo has slight camera elevation/side angle; measure dial from (dcx, dcy) and average 12h/6h lugs.')
            if abs(vh - 1.0) > 0.015:
                print(f'  [WARN] V/H={vh:.4f} deviates from 1.0 -> check if photo is oblique (may need scripts/straighten.py).')

    cx, cy = dcx, dcy

    # 3. Bezel radial transitions (strongest gradient edges from dial opening to outer case)
    print('\nBezel / case radial transitions (mm from dial center):')
    for lbl, degs in [
        ('9h (-x) ', np.linspace(172, 188, 17)),
        ('10:30   ', np.linspace(130, 140, 11)),
        ('7:30    ', np.linspace(220, 230, 11)),
        ('12h (-y)', np.linspace(265, 275, 11)),
        ('6h (+y) ', np.linspace(85, 95, 11)),
    ]:
        rs = np.arange(max(1.0, dR / S - 0.5), half_w + 0.6, 0.1)
        prof = np.array([
            np.median([
                gray[
                    np.clip(int(round(cy + r * S * np.sin(np.deg2rad(d)))), 0, H - 1),
                    np.clip(int(round(cx + r * S * np.cos(np.deg2rad(d)))), 0, W - 1),
                ]
                for d in degs
            ])
            for r in rs
        ])
        grad = np.abs(np.diff(prof))
        top_i = sorted(np.argsort(grad)[-5:])
        edges = ', '.join(f'{rs[i]+0.05:.2f}({int(prof[i])}->{int(prof[i+1])})' for i in top_i)
        print(f'  {lbl}: {edges}')

    # 4. Lug contour & lug-to-lug length (outside strap zone using expected lug or half_w*0.56)
    lug_half = (args.expected_lug / 2.0) if args.expected_lug > 0 else (half_w * 0.53)
    x_l0, x_l1 = max(0, int(cx - (lug_half + 3.5) * S)), max(1, int(cx - (lug_half + 0.35) * S))
    x_r0, x_r1 = min(W - 1, int(cx + (lug_half + 0.35) * S)), min(W, int(cx + (lug_half + 3.5) * S))
    yl = np.where(mask[:, x_l0:x_l1].any(axis=1))[0]
    yr = np.where(mask[:, x_r0:x_r1].any(axis=1))[0]
    if len(yl) and len(yr):
        y_top = 0.5 * (yl.min() + yr.min())
        y_bot = 0.5 * (yl.max() + yr.max())
        cy_lug = 0.5 * (y_top + y_bot)
        l2l = (y_bot - y_top) / S
        print(f'\nLug-to-lug: {l2l:.2f} mm (top={(cy - y_top)/S:.2f} mm, bot={(y_bot - cy)/S:.2f} mm, lug mid_y={cy_lug:.1f})')
        print('Lug outer edge x(y) (averaged 12h & 6h around lug midpoint):')
        pts_y = list(range(0, int(l2l / 2) + 1, 2))
        if l2l / 2 - pts_y[-1] > 0.4:
            pts_y.append(round(l2l / 2, 2))
        pairs = []
        for ym in pts_y:
            vals = []
            for sign in (-1, 1):
                y = int(round(cy_lug + sign * ym * S))
                if y in row_l:
                    vals.append((cx - row_l[y]) / S)
                    if ym > 4.5:  # exclude crown on right near 3h
                        vals.append((row_r[y] - cx) / S)
            if vals:
                pairs.append(f'[{ym:g},{np.mean(vals):.2f}]')
        print('  traced([' + ','.join(pairs) + '])')

    # Cross-check inner lug opening at y = R + 1.5 mm if dark strap / gap contrasts with metal lugs
    if args.expected_lug > 0:
        gaps = []
        for sign in (-1, 1):
            y = int(round(cy_lug + sign * (half_w + 1.2) * S))
            if 0 <= y < H:
                row = gray[y]
                c_i = int(round(cx))
                # scan outward from inside lug_half*0.7 for bright lug wall (>95)
                il = next((dx for dx in range(int(lug_half * 0.75 * S), int((lug_half + 2.0) * S)) if row[c_i - dx] > 95), None)
                ir = next((dx for dx in range(int(lug_half * 0.75 * S), int((lug_half + 2.0) * S)) if row[c_i + dx] > 95), None)
                if il and ir:
                    gaps.append((il + ir) / S)
        if gaps:
            print(f'Inner lug opening check: {np.mean(gaps):.2f} mm (expected {args.expected_lug:.2f} mm)')

    # 5. Crown measurement around 3 o'clock
    c_ys = [y for y in range(int(cy_c - 0.35 * R_c), int(cy_c + 0.35 * R_c)) if y in row_r and row_r[y] > cx_c + R_c + 0.6 * S]
    if c_ys:
        c_max = max(row_r[y] for y in c_ys)
        c_proj = (c_max - cx_c) / S
        c_diam = (max(c_ys) - min(c_ys)) / S
        c_yoff = (0.5 * (max(c_ys) + min(c_ys)) - cy_c) / S
        print(f'\nCrown: tip x={c_proj:.2f} mm (extends {c_proj - half_w:.2f} mm past {half_w:.2f} mm case), diameter={c_diam:.2f} mm, y_off={c_yoff:+.2f} mm')

    # 6. Minute track tick spacing & radii (near outer dial r = 0.85..0.98 * dR)
    r_tr = (dR / S) * 0.945
    ds = np.arange(0, 90, 0.05)  # 12h..3h quadrant
    rads = np.deg2rad(ds - 90)
    sig = gray[
        np.clip(np.round(cy + r_tr * S * np.sin(rads)).astype(int), 0, H - 1),
        np.clip(np.round(cx + r_tr * S * np.cos(rads)).astype(int), 0, W - 1),
    ]
    # Invert if light dial with dark ticks
    if not dark_dial:
        sig = 255.0 - sig
    thr = float(np.percentile(sig, 55) + 0.42 * (np.percentile(sig, 98) - np.percentile(sig, 55)))
    blobs = []
    i = 0
    while i < len(sig):
        if sig[i] > thr:
            j = i
            while j < len(sig) and sig[j] > thr:
                j += 1
            blobs.append(0.5 * (ds[i] + ds[j - 1]))
            i = j
        else:
            i += 1
    if len(blobs) >= 6:
        diffs = np.diff(blobs)
        good_d = diffs[(diffs > 0.8) & (diffs < 7.0)]
        if len(good_d):
            med_d = float(np.median(good_d))
            est_n = round(360.0 / med_d)
            print(f'\nMinute track (at r={r_tr:.2f} mm): median tick step={med_d:.2f} deg -> ~{est_n} ticks/circle')

    # 7. Rough hand angles (scan 10:10-ish sectors + full 360 for seconds)
    print('\nHand angle & reach scan (CW from 12h; handAt CCW = -CW):')
    for hname, d0, d1, r0, r1 in [
        ('Hour (9-11h) ', 275, 325, 2.5, dR / S * 0.58),
        ('Min  (1-3h)  ', 30, 80, 2.5, dR / S * 0.85),
        ('Sec  (4-9h)  ', 135, 265, 2.5, dR / S * 0.88),
    ]:
        rs_s = np.linspace(r0, r1, 35)
        best_d, best_v = None, -1e9
        for d in np.linspace(d0, d1, 250):
            rad = np.deg2rad(d - 90)
            xs = np.clip(np.round(cx + rs_s * S * np.cos(rad)).astype(int), 0, W - 1)
            ys = np.clip(np.round(cy + rs_s * S * np.sin(rad)).astype(int), 0, H - 1)
            vals = gray[ys, xs]
            score = float(np.mean(vals if dark_dial else (255.0 - vals)))
            if score > best_v:
                best_v, best_d = score, d
        if best_d is not None:
            rad = np.deg2rad(best_d - 90)
            rs_t = np.arange(1.5, dR / S, 0.05)
            vals = gray[
                np.clip(np.round(cy + rs_t * S * np.sin(rad)).astype(int), 0, H - 1),
                np.clip(np.round(cx + rs_t * S * np.cos(rad)).astype(int), 0, W - 1),
            ]
            fg = (vals > dial_bg + 35) if dark_dial else (vals < dial_bg - 35)
            # Walk outward from hub and stop after 0.55 mm (11 steps) of continuous dial background
            tip, gap = 0.0, 0
            for r_cur, on in zip(rs_t, fg):
                if on:
                    tip, gap = float(r_cur), 0
                elif r_cur > 2.5:
                    gap += 1
                    if gap >= 11:
                        break
            ccw = -(best_d if best_d <= 180 else best_d - 360)
            print(f'  {hname}: CW={best_d:6.2f} deg (handAt {ccw:+6.2f} deg), approx tip={tip:.2f} mm')

    # 8. Dial color swatches
    c_rgb = rgb[int(cy - 3.5 * S):int(cy + 3.5 * S), int(cx - 3.5 * S):int(cx + 3.5 * S)]
    c_g = c_rgb.mean(axis=2)
    bg_m = (c_g < np.percentile(c_g, 45)) if dark_dial else (c_g > np.percentile(c_g, 55))
    bg_col = np.median(c_rgb[bg_m], axis=0).astype(int)
    ring_rgb = rgb[int(cy - dR * 0.85):int(cy + dR * 0.85), int(cx - dR * 0.85):int(cx + dR * 0.85)]
    ring_g = ring_rgb.mean(axis=2)
    mk_m = (ring_g > np.percentile(ring_g, 92)) if dark_dial else (ring_g < np.percentile(ring_g, 8))
    mk_col = np.median(ring_rgb[mk_m], axis=0).astype(int)
    print(f'\nColors: dial=#{bg_col[0]:02x}{bg_col[1]:02x}{bg_col[2]:02x}  markers/print=#{mk_col[0]:02x}{mk_col[1]:02x}{mk_col[2]:02x}')

    # 9. Build ONE combined diagnostic image (grid on left + 6 zoomed 4x detail crops on right)
    out_dir = args.out or os.path.dirname(os.path.abspath(args.photo))
    os.makedirs(out_dir, exist_ok=True)
    sheet_path = os.path.join(out_dir, 'measure-sheet.jpg')

    bg_im = Image.new('RGBA', im.size, (255, 255, 255, 255))
    bg_im.alpha_composite(im)
    ov = bg_im.convert('RGB')
    draw = ImageDraw.Draw(ov)
    for mm in range(-int(half_w + 8), int(half_w + 9), 2):
        col = (255, 50, 50) if mm == 0 else ((255, 175, 0) if mm % 10 == 0 else (0, 210, 255))
        w = 2 if mm % 10 == 0 else 1
        x, y = cx + mm * S, cy + mm * S
        draw.line([(x, cy - (half_w + 8) * S), (x, cy + (half_w + 8) * S)], fill=col, width=w)
        draw.line([(cx - (half_w + 6) * S, y), (cx + (half_w + 8) * S, y)], fill=col, width=w)
    for r_px, col in [(dR, (0, 255, 0)), (R_c, (255, 0, 0))]:
        draw.ellipse([cx - r_px, cy - r_px, cx + r_px, cy + r_px], outline=col, width=2)

    pad_x = int((half_w + 6.5) * S)
    pad_y = int((half_w + 8.5) * S)
    left = ov.crop((max(0, int(cx - pad_x)), max(0, int(cy - pad_y)), min(W, int(cx + pad_x)), min(H, int(cy + pad_y))))
    left = left.resize((820, 900), Image.LANCZOS)

    # 6 zoomed crops on right (2 cols x 3 rows, 300x300 each = 600x900)
    raw_rgb = bg_im.convert('RGB')
    z = dR / S
    crop_defs = [
        ('12h', (cx - 0.35 * dR, cy - 1.10 * dR, cx + 0.35 * dR, cy - 0.40 * dR)),
        ('6h', (cx - 0.35 * dR, cy + 0.40 * dR, cx + 0.35 * dR, cy + 1.10 * dR)),
        ('3h', (cx + 0.40 * dR, cy - 0.35 * dR, cx + 1.10 * dR, cy + 0.35 * dR)),
        ('9h', (cx - 1.10 * dR, cy - 0.35 * dR, cx - 0.40 * dR, cy + 0.35 * dR)),
        ('upper+hands', (cx - 0.55 * dR, cy - 0.60 * dR, cx + 0.55 * dR, cy + 0.10 * dR)),
        ('lower+center', (cx - 0.55 * dR, cy - 0.10 * dR, cx + 0.55 * dR, cy + 0.60 * dR)),
    ]
    sheet = Image.new('RGB', (820 + 600, 900), (20, 20, 22))
    sheet.paste(left, (0, 0))
    for idx, (lbl, box) in enumerate(crop_defs):
        b = (max(0, int(box[0])), max(0, int(box[1])), min(W, int(box[2])), min(H, int(box[3])))
        tile = raw_rgb.crop(b).resize((300, 300), Image.LANCZOS)
        ImageDraw.Draw(tile).text((8, 6), lbl, fill=(255, 255, 0))
        sheet.paste(tile, (820 + (idx % 2) * 300, (idx // 2) * 300))
    sheet.save(sheet_path, quality=90)
    print(f'\nSaved diagnostic sheet: {sheet_path}')
    print(f'Suggested facts front: "x": {cx:.1f}, "y": {cy:.1f}, "scale": {S:.3f}, "face": {dR/S - 0.3:.1f}')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Trace the print of a dial from a straight, sharp photo, as SVG paths in mm from the pinion with Y down.

  pip install numpy pillow scikit-image scipy
  python3 scripts/trace-print.py front.png x=929 y=1350 scale=45.9 [turn=1.45] NAME=-3.1:3.3:4.9:6.3 …

x and y are the middle of the print in photo pixels and scale is pixels per mm. turn rotates the photo
to the left about its middle first, like `turn` in the facts, and x and y count in the turned photo.
Each word is a box of left:right:bottom:top in mm, with Y toward 12 o'clock. Letters that touch the edge
of a box are left out, so keep it clear of tracks and markers. The output goes into a .ts file, and
`c.fill(new Path2D(NAME),'evenodd')` paints it. Compare the result with the photo.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
from skimage import measure

photo, *rest = sys.argv[1:]
args = dict(a.split('=', 1) for a in rest)
x0, y0, scale, turn = (float(args.pop(k, d)) for k, d in (('x', 0), ('y', 0), ('scale', 1), ('turn', 0)))
image = Image.open(photo).convert('RGBA')
ground = Image.new('RGBA', image.size, 'white')
ground.alpha_composite(image)
ink = 255 - np.asarray(ground.convert('L').rotate(turn, Image.BICUBIC, fillcolor=255), np.float32)
ink = ndimage.gaussian_filter(ink, .018 * scale)

for name, box in args.items():
    left, right, bottom, top = map(float, box.split(':'))
    a, c = round(x0 + left * scale), round(y0 - top * scale)
    part = ink[c:round(y0 - bottom * scale), a:round(x0 + right * scale)]
    # Halfway between the dial and the darkest ink.
    level = (np.percentile(part, 30) + np.percentile(part, 99)) / 2
    labels, count = ndimage.label(part > level)
    path = ''
    for k in range(1, count + 1):
        letter = labels == k
        if letter.sum() < .0015 * scale ** 2 or letter[[0, -1]].any() or letter[:, [0, -1]].any():
            continue
        alone = np.where(ndimage.binary_dilation(letter, iterations=3), part, 0)
        for line in measure.find_contours(alone, level):
            line = measure.approximate_polygon(line, .006 * scale)[:-1]
            if len(line) > 2:
                path += 'M' + 'L'.join(f'{(px + a - x0) / scale:.3f} {(py + c - y0) / scale:.3f}' for py, px in line) + 'Z'
    print(f"export const {name}='{path}'")

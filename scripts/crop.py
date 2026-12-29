#!/usr/bin/env python3
"""Put crops of one or more photos on a single sheet, so that one look replaces many.

  # places around the pinion in mm (Y up), with a 1 mm grid: NAME=left:right:bottom:top
  python scripts/crop.py front.png x=945 y=927 scale=23.7 dial=-17:17:-17:17 lug=-14:14:14:24
  # whole photos or pixel boxes (left,top,right,bottom) side by side
  python scripts/crop.py clasp.jpg back.jpg side.jpg@100,200,900,700

tile= is the longer side of one picture in pixels, out= the file. A sheet is at most 1500 px wide.
"""
import math
import sys
from PIL import Image, ImageDraw


def main(args):
    opts, boxes, photos = {}, [], []
    for a in args:
        key, _, value = a.partition('=')
        if value and key in ('x', 'y', 'scale', 'tile', 'out'):
            opts[key] = value
        elif value and value.count(':') == 3:
            boxes.append((key, [float(v) for v in value.split(':')]))
        else:
            photos.append(a)
    if not photos or (boxes and not {'x', 'y', 'scale'} <= opts.keys()):
        sys.exit(__doc__)

    def load(path):
        im = Image.open(path).convert('RGBA')
        return Image.alpha_composite(Image.new('RGBA', im.size, (110, 106, 104, 255)), im).convert('RGB')

    parts = []  # (label, picture, mm box or None)
    if boxes:
        im = load(photos[0])
        x, y, s = (float(opts[k]) for k in ('x', 'y', 'scale'))
        for name, (l, r, b, t) in boxes:
            parts.append((name, im.crop((round(x + l * s), round(y - t * s), round(x + r * s), round(y - b * s))), (l, r, b, t)))
    else:
        for p in photos:
            path, _, box = p.partition('@')
            im = load(path)
            if box:
                im = im.crop(tuple(int(v) for v in box.split(',')))
            parts.append((p.split('/')[-1], im, None))

    columns = min(len(parts), 3)
    tile = min(int(opts.get('tile', 1000 if len(parts) == 1 else 700)), 1500 // columns)
    tiles = []
    for name, im, mm in parts:
        k = tile / max(im.size)
        if not mm:
            k = min(k, 1)
        im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
        d = ImageDraw.Draw(im)
        if mm:
            l, r, b, t = mm
            px = im.width / (r - l)
            step = max(1, math.ceil(28 / px))
            for v in range(math.ceil(l / step) * step, math.floor(r) + 1, step):
                d.line([((v - l) * px, 0), ((v - l) * px, 8)], fill=(255, 220, 0), width=2)
                d.text(((v - l) * px + 2, 9), str(v), fill=(255, 220, 0))
            for v in range(math.ceil(b / step) * step, math.floor(t) + 1, step):
                d.line([(0, (t - v) * px), (8, (t - v) * px)], fill=(255, 220, 0), width=2)
                d.text((10, (t - v) * px - 5), str(v), fill=(255, 220, 0))
        tiles.append((name, im))

    rows = [tiles[i:i + columns] for i in range(0, len(tiles), columns)]
    heights = [max(im.height for _, im in row) + 16 for row in rows]
    width = max(sum(im.width + 4 for _, im in row) for row in rows)
    sheet = Image.new('RGB', (width, sum(heights)), (40, 40, 42))
    d = ImageDraw.Draw(sheet)
    top = 0
    for row, h in zip(rows, heights):
        left = 0
        for name, im in row:
            d.text((left + 4, top + 2), name, fill=(255, 255, 255))
            sheet.paste(im, (left, top + 16))
            left += im.width + 4
        top += h
    out = opts.get('out', 'reviews.local/crop.jpg')
    import os
    os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
    sheet.save(out, quality=90)
    print(out, f'{sheet.width}x{sheet.height}')


if __name__ == '__main__':
    main(sys.argv[1:])

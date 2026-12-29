#!/usr/bin/env python3
"""Fetch reference photos and US retail prices for a watch, then pack one labeled contact sheet.

Fast multi-tier lookup with explicit fallbacks so agents get complete angles (front, profile,
crown, lug/strap end, clasp closed & open, caseback, night lume) in one call instead of many:

  # Tier 1 + 2: search authorized & pre-owned Shopify dealers in parallel
  python scripts/fetch-refs.py <id> "<brand model reference>" [--max 18]

  # Tier 2b / Manual fallback: scrape gallery images from any product page or direct image URLs
  python scripts/fetch-refs.py <id> --url https://example.com/product-page https://.../img.jpg

  # Rebuild contact sheet after manually saving extra photos into reviews.local/<id>-refs/
  python scripts/fetch-refs.py <id> --sheet-only

Saves photos and refs-sheet.jpg in reviews.local/<id>-refs/ (gitignored).
"""
import argparse
import concurrent.futures
import hashlib
import html
import json
import os
import re
import sys
import urllib.parse
import urllib.request

# Support local numpy/PIL bundle if installed in reviews.local/py
_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_LOCAL_PY = os.path.join(_ROOT, 'reviews.local', 'py')
if os.path.isdir(_LOCAL_PY) and _LOCAL_PY not in sys.path:
    sys.path.insert(0, _LOCAL_PY)

try:
    from PIL import Image, ImageDraw
except ImportError:
    Image = None

UA = (
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) '
    'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
)

# Tier 1: US authorized dealers with fast Shopify JSON APIs & official US MSRP.
# Tier 2: Pre-owned / luxury Shopify dealers (covers Rolex, Patek, AP, Cartier, Omega, vintage).
SHOPIFY_STORES = [
    ('teddy', 'https://teddybaldassarre.com', 'AD-US'),
    ('topper', 'https://topperjewelers.com', 'AD-US'),
    ('exq', 'https://www.exquisitetimepieces.com', 'AD-US'),
    ('gnomon', 'https://www.gnomonwatches.com', 'AD'),
    ('wn', 'https://www.watchnation.com', 'AD-UK'),
    ('chp', 'https://chpremier.com', 'AD-US'),
    ('liw', 'https://longislandwatch.com', 'AD-US'),
    ('elem', 'https://elementintime.com', 'Luxury'),
    ('ewc', 'https://www.europeanwatch.com', 'Luxury'),
]


def http_get(url, timeout=10):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': '*/*'})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read(), r.headers.get('Content-Type', '')


def sku_tokens(query):
    """Return likely model/reference codes in query (tokens with digits, len >= 4, excluding plain sizes like 42mm)."""
    out = []
    for t in re.findall(r'[A-Za-z0-9][A-Za-z0-9.\-/]{3,}', query):
        tl = t.lower()
        if re.fullmatch(r'\d{2,3}mm', tl):
            continue
        if any(c.isdigit() for c in tl) and (any(c.isalpha() for c in tl) or len(re.sub(r'\D', '', tl)) >= 5):
            out.append(re.sub(r'[^a-z0-9]', '', tl))
    return out


def search_shopify(tag, base, tier, query):
    skus = sku_tokens(query)
    prods = []
    # Try exact SKU lookup first when a reference code is present (prevents fuzzy sibling hits like 38mm vs 42mm).
    for attempt in ([skus[0], query] if skus else [query]):
        q = urllib.parse.quote(attempt)
        url = f'{base}/search/suggest.json?q={q}&resources[type]=product&resources[limit]=6'
        try:
            raw, _ = http_get(url, timeout=8)
            prods = json.loads(raw.decode('utf-8', 'ignore')).get('resources', {}).get('results', {}).get('products', [])
        except Exception:
            prods = []
        if prods:
            break
    if not prods:
        return None
    q_tokens = [t.lower() for t in re.split(r'\W+', query) if len(t) >= 2]
    want_accessory = any(w in query.lower() for w in ('strap', 'bracelet', 'buckle', 'clasp'))
    best, best_score, best_exact = None, -1, False
    for p in prods:
        title = p.get('title', '')
        clean_url = p.get('url', '').split('?')[0]
        hay = (title + ' ' + p.get('handle', '') + ' ' + clean_url).lower()
        if not want_accessory and any(k in title.lower() for k in ('bracelet for', 'strap for', 'band for', 'buckle for')):
            continue
        hay_flat = re.sub(r'[^a-z0-9]', '', hay)
        exact = bool(skus) and any(s in hay_flat for s in skus)
        score = sum(2 if t in hay else 0 for t in q_tokens) + (25 if exact else 0)
        if score > best_score:
            best_score, best, best_exact = score, p, exact
    if not best or best_score <= 0:
        return None
    handle = best.get('handle') or best.get('url', '').split('/products/')[-1].split('?')[0]
    if not handle:
        return None
    try:
        praw, _ = http_get(f'{base}/products/{handle}.json', timeout=8)
        prod = json.loads(praw.decode('utf-8', 'ignore')).get('product', {})
    except Exception:
        return None
    variants = prod.get('variants') or []
    price = variants[0].get('price') if variants else best.get('price')
    sku_val = variants[0].get('sku', '') if variants else ''
    if skus and sku_val and any(s in re.sub(r'[^a-z0-9]', '', sku_val.lower()) for s in skus):
        best_exact = True
        best_score = max(best_score, 25)
    imgs = []
    for im in prod.get('images') or []:
        src = im.get('src', '')
        if src:
            imgs.append({
                'url': src,
                'w': im.get('width') or 0,
                'h': im.get('height') or 0,
            })
    return {
        'tag': tag,
        'tier': tier,
        'title': prod.get('title', best.get('title', '')),
        'price': price,
        'sku': sku_val,
        'page': f'{base}/products/{handle}',
        'images': imgs,
        'score': best_score,
        'exact': best_exact,
    }


def extract_from_url(url):
    """Extract high-res image URLs from a direct image URL, Shopify product page, or generic HTML page."""
    # Direct image URL?
    path_low = urllib.parse.urlparse(url).path.lower()
    if any(path_low.endswith(ext) for ext in ('.jpg', '.jpeg', '.png', '.webp')):
        return {'tag': 'url', 'tier': 'Manual', 'title': os.path.basename(path_low), 'price': None, 'page': url, 'images': [{'url': url, 'w': 0, 'h': 0}]}

    # Try Shopify .json shortcut if /products/ is in path
    if '/products/' in url:
        clean = url.split('?')[0].rstrip('/')
        try:
            praw, _ = http_get(clean + '.json', timeout=10)
            prod = json.loads(praw.decode('utf-8', 'ignore')).get('product')
            if prod and prod.get('images'):
                variants = prod.get('variants') or []
                return {
                    'tag': urllib.parse.urlparse(url).netloc.split('.')[-2][:8],
                    'tier': 'URL',
                    'title': prod.get('title', ''),
                    'price': variants[0].get('price') if variants else None,
                    'page': url,
                    'images': [{'url': im['src'], 'w': im.get('width', 0), 'h': im.get('height', 0)} for im in prod['images'] if im.get('src')],
                }
        except Exception:
            pass

    # Generic HTML scrape: JSON-LD images, og:image, high-res img/srcset
    try:
        raw, ctype = http_get(url, timeout=12)
        if 'image/' in ctype.lower():
            return {'tag': 'url', 'tier': 'Manual', 'title': 'image', 'price': None, 'page': url, 'images': [{'url': url, 'w': 0, 'h': 0}]}
        text = raw.decode('utf-8', 'ignore')
    except Exception as e:
        print(f'  [WARN] Could not fetch {url}: {e}')
        return None

    found = []
    # 1. JSON-LD blocks
    for block in re.findall(r'<script[^>]+ld\+json[^>]*>(.*?)</script>', text, re.S | re.I):
        try:
            obj = json.loads(html.unescape(block))
        except Exception:
            continue
        stack = obj if isinstance(obj, list) else [obj]
        while stack:
            cur = stack.pop()
            if isinstance(cur, dict):
                im = cur.get('image')
                if isinstance(im, str):
                    found.append(im)
                elif isinstance(im, list):
                    for item in im:
                        if isinstance(item, str):
                            found.append(item)
                        elif isinstance(item, dict) and item.get('url'):
                            found.append(item['url'])
                elif isinstance(im, dict) and im.get('url'):
                    found.append(im['url'])
                for v in cur.values():
                    if isinstance(v, (dict, list)):
                        stack.append(v)
            elif isinstance(cur, list):
                stack.extend(cur)

    # 2. og:image and high-res <img> / srcset
    for m in re.findall(r'property=["\']og:image["\'][^>]+content=["\']([^"\']+)', text, re.I):
        found.append(html.unescape(m))
    for m in re.findall(r'(?:src|data-src|data-zoom-image)=["\']([^"\']+\.(?:jpg|jpeg|png|webp)[^"\']*)', text, re.I):
        u = html.unescape(m)
        if not any(bad in u.lower() for bad in ('logo', 'icon', 'avatar', 'sprite', 'badge', 'payment', 'banner', '100x', '150x')):
            found.append(u)

    # Normalize & dedupe
    uniq, seen = [], set()
    for u in found:
        if u.startswith('//'):
            u = 'https:' + u
        elif u.startswith('/'):
            u = urllib.parse.urljoin(url, u)
        if not u.startswith('http'):
            continue
        # Remove Casio .transform/ limits or Shopify small width caps
        u = re.sub(r'\.transform/[^/]+/', '/', u)
        key = u.split('?')[0]
        if key not in seen:
            seen.add(key)
            uniq.append({'url': u, 'w': 0, 'h': 0})

    tag = re.sub(r'\W+', '', urllib.parse.urlparse(url).netloc.split('.')[-2])[:8] or 'url'
    return {'tag': tag, 'tier': 'URL', 'title': url, 'price': None, 'page': url, 'images': uniq[:16]}


def download_image(item, out_dir, idx):
    url = item['url']
    tag = item['tag']
    try:
        raw, ctype = http_get(url, timeout=12)
        if len(raw) < 4000:
            return None
        ext = '.png' if 'png' in ctype.lower() or url.split('?')[0].lower().endswith('.png') else (
            '.webp' if 'webp' in ctype.lower() or url.split('?')[0].lower().endswith('.webp') else '.jpg'
        )
        fn = f'{idx:02d}_{tag}{ext}'
        path = os.path.join(out_dir, fn)
        with open(path, 'wb') as f:
            f.write(raw)
        w, h, phash = 0, 0, hashlib.md5(raw).hexdigest()[:12]
        if Image is not None:
            try:
                with Image.open(path) as im:
                    w, h = im.size
                    if min(w, h) < 280:
                        os.remove(path)
                        return None
                    # 8x8 perceptual fingerprint to drop duplicate studio shots across dealers
                    sm = im.convert('L').resize((8, 8))
                    px = list(sm.get_flattened_data() if hasattr(sm, 'get_flattened_data') else sm.getdata())
                    avg = sum(px) / len(px)
                    phash = ''.join('1' if p > avg else '0' for p in px)
            except Exception:
                os.remove(path)
                return None
        return {'file': fn, 'path': path, 'w': w, 'h': h, 'url': url, 'tag': tag, 'phash': phash}
    except Exception:
        return None


def hamming(a, b):
    if len(a) != len(b):
        return 64
    return sum(c1 != c2 for c1, c2 in zip(a, b))


def build_contact_sheet(out_dir, entries, sheet_path):
    if Image is None or not entries:
        return
    cols = 4
    tile_w, tile_h = 380, 380
    rows = (len(entries) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * tile_w, rows * (tile_h + 26)), (28, 28, 30))
    draw = ImageDraw.Draw(sheet)
    for i, e in enumerate(entries):
        try:
            im = Image.open(e['path']).convert('RGBA')
        except Exception:
            continue
        bg = Image.new('RGBA', im.size, (240, 240, 240, 255))
        bg.alpha_composite(im)
        rgb = bg.convert('RGB')
        rgb.thumbnail((tile_w - 8, tile_h - 8), Image.LANCZOS)
        cx = (i % cols) * tile_w + (tile_w - rgb.width) // 2
        cy = (i // cols) * (tile_h + 26) + (tile_h - rgb.height) // 2
        sheet.paste(rgb, (cx, cy))
        label = f"{e['file']} ({e['w']}x{e['h']})"
        draw.text(((i % cols) * tile_w + 6, (i // cols) * (tile_h + 26) + tile_h + 4), label, fill=(245, 245, 245))
    sheet.save(sheet_path, quality=88)


def main():
    ap = argparse.ArgumentParser(description='Fetch watch reference photos + MSRP and build one contact sheet.')
    ap.add_argument('id', help='Catalogue ID (e.g. hamilton-khaki-field-murph-42)')
    ap.add_argument('query', nargs='?', default='', help='Search query (e.g. "Hamilton Khaki Field Murph H70605731")')
    ap.add_argument('--url', nargs='+', default=[], help='Explicit product page or image URLs (fallback/supplement)')
    ap.add_argument('--max', type=int, default=16, help='Max unique images to keep (default 16)')
    ap.add_argument('--sheet-only', action='store_true', help='Rebuild contact sheet from existing files in folder')
    args = ap.parse_args()

    out_dir = os.path.join(_ROOT, 'reviews.local', f'{args.id}-refs')
    os.makedirs(out_dir, exist_ok=True)
    sheet_path = os.path.join(out_dir, 'refs-sheet.jpg')
    index_path = os.path.join(out_dir, 'index.json')

    if args.sheet_only:
        files = sorted(
            f for f in os.listdir(out_dir)
            if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')) and f != 'refs-sheet.jpg'
        )
        entries = []
        for f in files:
            p = os.path.join(out_dir, f)
            w, h = (0, 0)
            if Image is not None:
                with Image.open(p) as im:
                    w, h = im.size
            entries.append({'file': f, 'path': p, 'w': w, 'h': h, 'url': ''})
        build_contact_sheet(out_dir, entries, sheet_path)
        print(f'Rebuilt {sheet_path} ({len(entries)} images)')
        return

    hits = []
    if args.query:
        with concurrent.futures.ThreadPoolExecutor(max_workers=len(SHOPIFY_STORES)) as ex:
            futs = [ex.submit(search_shopify, tag, base, tier, args.query) for tag, base, tier in SHOPIFY_STORES]
            for f in concurrent.futures.as_completed(futs):
                res = f.result()
                if res:
                    hits.append(res)
        hits.sort(key=lambda h: (-h['score'], h['tier'] != 'AD-US'))

    for u in args.url:
        res = extract_from_url(u)
        if res:
            hits.append(res)

    print(f'=== Sources matched ({len(hits)}) ===')
    # Every line here is read by an agent, so list only the best sources. index.json keeps every photo's address.
    for h in sorted(hits, key=lambda h: not h.get('exact'))[:8]:
        pstr = f"${h['price']}" if h.get('price') else 'n/a'
        ex_tag = '*' if h.get('exact') else ' '
        print(f"  {ex_tag}[{h['tier']:6s}] {h['tag']:7s} | {pstr:10s} | {len(h['images']):2d} imgs | {h['title'][:60]} | {h['page']}")

    # If any store matched the exact SKU, download ONLY from exact-SKU (and manual --url) sources
    # so wrong-size/wrong-color siblings never pollute refs-sheet.jpg!
    exact_hits = [h for h in hits if h.get('exact') or h.get('tier') in ('URL', 'Manual')]
    photo_hits = exact_hits if exact_hits else hits

    # Collect candidate image URLs (round-robin across sources so we get diverse angles & macros!)
    candidates = []
    max_len = max((len(h['images']) for h in photo_hits), default=0)
    for k in range(max_len):
        for h in photo_hits:
            if k < len(h['images']):
                im = h['images'][k]
                candidates.append({'url': im['url'], 'tag': h['tag'], 'w': im.get('w', 0)})

    # Preserve existing files when supplementing with --url
    existing = []
    if os.path.isfile(index_path):
        try:
            existing = json.load(open(index_path, encoding='utf-8'))
            existing = [e for e in existing if os.path.isfile(e.get('path', ''))]
        except Exception:
            existing = []

    start_idx = len(existing) + 1
    downloaded = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        futs = [ex.submit(download_image, c, out_dir, start_idx + i) for i, c in enumerate(candidates[:args.max * 2])]
        for f in futs:
            r = f.result()
            if r:
                downloaded.append(r)

    # Deduplicate visually identical studio shots (keep highest resolution!)
    kept = list(existing)
    for d in sorted(downloaded, key=lambda x: -(x['w'] * x['h'])):
        dup = next((k for k in kept if hamming(d['phash'], k.get('phash', '')) <= 5), None)
        if dup:
            try:
                os.remove(d['path'])
            except OSError:
                pass
            continue
        if len(kept) >= args.max:
            try:
                os.remove(d['path'])
            except OSError:
                pass
            continue
        kept.append(d)

    # Re-sort kept nicely by filename and build 1 labeled contact sheet
    kept.sort(key=lambda e: e['file'])
    with open(index_path, 'w', encoding='utf-8') as f:
        json.dump(kept, f, indent=1)
    build_contact_sheet(out_dir, kept, sheet_path)

    print(f'\nKept {len(kept)} unique images in {out_dir}')
    for e in kept:
        print(f"  {e['file']:16s} {e['w']:4d}x{e['h']:<4d}")
    if Image is not None and kept:
        print(f'\nContact sheet: {sheet_path}  (open ONCE at medium resolution to inspect all angles)')
    print(
        '\nCoverage checklist (verify every angle on refs-sheet.jpg before modelling):\n'
        '  [ ] Straight-on front (>=1200 px, exact SKU)   [ ] Side profile (9h & crown)\n'
        '  [ ] First links / strap ends at lugs           [ ] Clasp closed & open\n'
        '  [ ] Caseback & engraving                       [ ] Night lume / wrist shot\n'
        'Missing any angle or no exact SKU hit? Search with search_web (Hodinkee, Fratello,\n'
        'Worn & Wound, Chrono24, The 1916 Company, brand site) and supplement via:\n'
        f'  python scripts/fetch-refs.py {args.id} --url <page_or_image_url ...>\n'
        'or save manually into that folder and run --sheet-only.'
    )


if __name__ == '__main__':
    main()

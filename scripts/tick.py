#!/usr/bin/env python3
"""Tick a watch in docs/Wristchecker modeling plan.xlsx, without losing its checkboxes.

  python scripts/tick.py "HydroConquest 41" [brand=Longines] [ref=L3.781.4.96.6]
  ... push trailer="Co-Authored-By: ..."   commit it and push to main, starting over if main moved

The name is the text in the Watch column. ref= corrects a wrong reference.
"""
import html
import re
import subprocess
import sys
import zipfile
from pathlib import Path

PLAN = 'docs/Wristchecker modeling plan.xlsx'
SHEET, STRINGS = 'xl/worksheets/sheet1.xml', 'xl/sharedStrings.xml'


def tick(name, brand, ref):
    with zipfile.ZipFile(PLAN) as z:
        infos = z.infolist()
        data = {i.filename: z.read(i.filename) for i in infos}
    sheet = data[SHEET].decode('utf-8')
    strings = [html.unescape(''.join(re.findall(r'<t(?: [^>]*)?>([^<]*)</t>', s)))
               for s in re.findall(r'<si>(.*?)</si>', data[STRINGS].decode('utf-8'), re.S)]

    def cells(row):
        out = {}
        for m in re.finditer(r'<c r="([A-Z]+)\d+"([^>]*?)(?:/>|>(.*?)</c>)', row, re.S):
            column, attrs, body = m[1], m[2], m[3] or ''
            value = re.search(r'<v>(.*?)</v>', body, re.S)
            if 't="s"' in attrs and value:
                out[column] = strings[int(value[1])]
            elif 't="inlineStr"' in attrs:
                out[column] = html.unescape(''.join(re.findall(r'<t(?: [^>]*)?>([^<]*)</t>', body)))
            else:
                out[column] = value[1] if value else ''
        return out

    rows = [(m[0], cells(m[0])) for m in re.finditer(r'<row [^>]*?[^/]>.*?</row>', sheet, re.S)]
    hits = [(r, c) for r, c in rows if c.get('D') == name and (not brand or c.get('C') == brand)]
    if len(hits) != 1:
        near = [f"{c.get('C')} | {c.get('D')} | {c.get('E')}" for _, c in rows if name.lower() in c.get('D', '').lower()]
        sys.exit(f'{len(hits)} rows are named "{name}". Add brand=, or use one of:\n' + '\n'.join(near[:10]))
    row, found = hits[0]
    number = re.search(r' r="(\d+)"', row)[1]
    if found.get('A') == '1' and (not ref or found.get('E') == ref):
        print(f'row {number} is ticked already')
        return None
    new = re.sub(rf'(<c r="A{number}"[^>]*><v>)0(</v>)', r'\g<1>1\2', row)
    if ref and found.get('E') != ref:
        cell = re.search(rf'<c r="E{number}"([^>]*?)(?:/>|>.*?</c>)', new, re.S)
        style = re.search(r' s="\d+"', cell[1])
        new = new.replace(cell[0], f'<c r="E{number}"{style[0] if style else ""} t="inlineStr"><is><t>{html.escape(ref)}</t></is></c>')
    sheet = sheet.replace(row, new)
    total = len(re.findall(r'<c r="A(?![123]")\d+"[^>]*t="b"[^>]*><v>1</v>', sheet))
    sheet, count = re.subn(r'<v>\d+( of [\d,]+ modeled)</v>', rf'<v>{total}\1</v>', sheet)
    assert count == 1, 'A1 does not hold the count'
    data[SHEET] = sheet.encode('utf-8')
    with zipfile.ZipFile(PLAN, 'w', zipfile.ZIP_DEFLATED) as z:
        for i in infos:
            z.writestr(i, data[i.filename])
    print(f"ticked row {number}: {found.get('C')} {name} ({ref or found.get('E')}), {total} modeled")
    return f"{found.get('C')} {name}"


def git(*args, check=True):
    r = subprocess.run(['git', *args], capture_output=True, text=True)
    if check and r.returncode:
        sys.exit(f'git {" ".join(args)} failed: {r.stderr.strip()}')
    return r


def main(argv):
    opts, trailers, rest = {}, [], []
    for a in argv:
        key, eq, value = a.partition('=')
        if eq and key in ('brand', 'ref'):
            opts[key] = value
        elif eq and key == 'trailer':
            trailers.append(value)
        else:
            rest.append(a)
    push = 'push' in rest
    names = [a for a in rest if a != 'push']
    if len(names) != 1:
        sys.exit(__doc__)
    name, brand, ref = names[0], opts.get('brand'), opts.get('ref')
    if not push:
        tick(name, brand, ref)
        return
    for _ in range(3):
        git('fetch', '-q', 'origin', 'main')
        if git('status', '--porcelain', '--untracked-files=no').stdout.strip():
            sys.exit('Commit or set aside your changes first.')
        git('merge', '-q', '--ff-only', 'origin/main')
        watch = tick(name, brand, ref)
        if not watch:
            return
        git('commit', '-q', '-m', f'Tick {watch} in the modeling plan',
            *[x for t in trailers for x in ('--trailer', t)], '--', PLAN)
        if not git('push', '-q', 'origin', 'HEAD:main', check=False).returncode:
            print('pushed', git('rev-parse', '--short', 'HEAD').stdout.strip())
            return
        # Someone pushed first. The file cannot be merged, so take theirs and tick again.
        git('reset', '-q', '--keep', 'HEAD~1')
    sys.exit('main moved three times. Run it again.')


if __name__ == '__main__':
    import os
    os.chdir(Path(__file__).resolve().parent.parent)
    main(sys.argv[1:])

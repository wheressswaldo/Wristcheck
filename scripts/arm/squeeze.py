"""Split the arm and the sleeves into parts that load when they are worn, and compress them without loss.

Reads arm.glb and sleeves.bin from the work folder. Writes arm.bin and hair.bin, which are
gzipped glTF, and one sleeve-<piece>.bin for each piece. src/arm/parts.ts reads them.
"""

import gzip
import json
import os
import struct
import sys
from pathlib import Path

import numpy as np

# Not from common.py, so this step also runs without Blender.
ROOT = Path(__file__).resolve().parents[2]
PUBLIC = Path(os.environ.get("ARM_PUBLIC", ROOT / "public"))
WORK = Path(os.environ.get("ARM_WORK", ROOT / "scripts/arm/work"))


def save(name, data):
    path = PUBLIC / (name + ".bin")
    path.write_bytes(gzip.compress(data, 9, mtime=0))
    print(path.name, path.stat().st_size)


def only(js, blob, name):
    """The file with one of its meshes, and the skeleton if that mesh is on one."""
    js = json.loads(json.dumps(js))
    drop = next(i for i, n in enumerate(js["nodes"]) if "mesh" in n and n["name"] != name)
    keep = next(i for i, n in enumerate(js["nodes"]) if n["name"] == name)
    if "skin" in js["nodes"][keep]:
        js["scenes"][0]["nodes"] = [
            i for n in js["scenes"][0]["nodes"] for i in js["nodes"][n]["children"] if i != drop
        ]
        accessors = [js["skins"][0]["inverseBindMatrices"]]
    else:
        js["nodes"] = [js["nodes"][keep]]
        js["scenes"][0]["nodes"] = [0]
        del js["skins"]
        keep = 0
        accessors = []
    mesh = js["meshes"][js["nodes"][keep]["mesh"]]
    js["meshes"] = [mesh]
    js["nodes"][keep]["mesh"] = 0
    if "skins" in js:
        # Nodes keep their numbers, because the bones are listed by them.
        js["nodes"][drop] = {"name": "unused"}
    prim = mesh["primitives"][0]
    accessors += [*prim["attributes"].values(), *([prim["indices"]] if "indices" in prim else [])]
    number = {a: i for i, a in enumerate(accessors)}
    data, views = b"", []
    for a in accessors:
        view = js["bufferViews"][js["accessors"][a]["bufferView"]]
        views.append({**view, "byteOffset": len(data)})
        data += blob[view["byteOffset"] : view["byteOffset"] + view["byteLength"]]
        data += b"\0" * (-len(data) % 4)
    js["accessors"] = [{**js["accessors"][a], "bufferView": i} for a, i in number.items()]
    js["bufferViews"] = views
    js["buffers"] = [{"byteLength": len(data)}]
    prim["attributes"] = {k: number[a] for k, a in prim["attributes"].items()}
    if "indices" in prim:
        prim["indices"] = number[prim["indices"]]
    if "skins" in js:
        js["skins"][0]["inverseBindMatrices"] = 0
    head = json.dumps(js, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    return (
        struct.pack("<4sIII4s", b"glTF", 2, 28 + len(head) + len(data), len(head), b"JSON")
        + head
        + struct.pack("<I4s", len(data), b"BIN\0")
        + data
    )


if "--female" not in sys.argv and "--outerwear" not in sys.argv:
    glb = (WORK / "arm.glb").read_bytes()
    size = struct.unpack_from("<I", glb, 12)[0]
    for mesh, name in (("skin", "arm"), ("hair", "hair")):
        save(name, only(json.loads(glb[20 : 20 + size]), glb[28 + size :], mesh))

sleeves = (WORK / "sleeves.bin").read_bytes()
size = struct.unpack_from("<I", sleeves)[0]
head = json.loads(sleeves[4 : 4 + size])
points = np.frombuffer(sleeves, "u1", offset=4 + size).reshape(-1, 16)
for piece in head["pieces"]:
    shape = piece["rings"], piece["sides"]
    # 16 bytes a point: six numbers of two bytes, then four of one.
    p = points[piece["offset"] :][: shape[0] * shape[1]]
    planes = b""
    for column in [p[:, i : i + 2].copy().view("<u2") for i in range(0, 12, 2)] + [p[:, i] for i in range(12, 16)]:
        # Neighbours on the cloth are alike, so only what changes along both directions is kept.
        grid = column.reshape(shape).copy()
        grid[1:] -= grid[:-1].copy()
        grid[:, 1:] -= grid[:, :-1].copy()
        raw = grid.tobytes()
        planes += b"".join(raw[k :: grid.itemsize] for k in range(grid.itemsize))
    info = {k: piece[k] for k in ("rings", "sides", "flip")}
    if piece["name"] in ("shirt-body", "jacket"):
        info["buttons"] = head["buttons"]
    if "buttons" in piece:
        info["buttons"] = piece["buttons"]
    text = json.dumps(info, separators=(",", ":")).encode()
    save("sleeve-" + piece["name"], struct.pack("<I", len(text)) + text + planes)

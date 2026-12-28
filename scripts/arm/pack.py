"""Write the finished sleeves to one compact file, sleeves.bin in the work folder."""

import json
import struct
import sys

import numpy as np

from common import WORK

pieces = []
blob = []
count = 0
names = ("rib", "blouse", "jacket", "lace", "coat", "flare", "cardigan") if "--female" in sys.argv else ("knit", "over", "shirt")
if "--outerwear" in sys.argv:
    names = ("leather", "trench", "sweatshirt", "denim")
for name in names:
    for q in np.load(WORK / f"finished-{name}.npy", allow_pickle=True):
        P = q["P"]
        r, s = P.shape[:2]
        U = q["U"] - np.floor(q["U"].min())
        V = q["V"]
        V = V - np.round(V.mean())
        rec = np.zeros(
            r * s,
            dtype=[("p", "<i2", 3), ("x", "<i2"), ("u", "<u2"), ("v", "<i2"), ("n", "i1", 3), ("a", "u1")],
        )
        assert abs(P).max() * 40 < 32767 and U.max() * 8000 < 65535 and abs(V).max() * 1600 < 32767, (
            q["name"],
            abs(P).max(),
            U.max(),
            abs(V).max(),
        )
        rec["p"] = np.round(P.reshape(-1, 3) * 40)
        rec["x"] = np.round(np.clip(q["X"], -800, 800).ravel() * 40)
        rec["u"] = np.round(U.ravel() * 8000)
        rec["v"] = np.round(V.ravel() * 1600)
        rec["n"] = np.round(q["N"].reshape(-1, 3) * 127)
        rec["a"] = np.round(q["A"].ravel() * 255)
        assert rec.dtype.itemsize == 16
        pieces.append(dict(name=q["name"], rings=r, sides=s, offset=count, flip=q["flip"], **q.get("details", {})))
        count += r * s
        blob.append(rec.tobytes())
buttons = [] if "--outerwear" in sys.argv else json.loads((WORK / "buttons.json").read_text())
head = json.dumps(dict(pieces=pieces, buttons=buttons), separators=(",", ":")).encode()
(WORK / "sleeves.bin").write_bytes(struct.pack("<I", len(head)) + head + b"".join(blob))

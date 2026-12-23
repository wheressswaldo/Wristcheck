"""Seamless knit tiles from loops of plied yarn: stockinette for the body, 2x2 rib for the cuff."""

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf

from common import PUBLIC

rng = np.random.default_rng(4)


def tile(cols, rows, w, h, px, name, size, purl=None):
    """cols x rows stitches of w x h mm at px per mm, saved at `size` pixels. purl: columns seen from the back."""
    W, H = round(cols * w * px), round(rows * h * px)
    Z = np.full((H, W), -1.2)
    A = np.zeros((H, W))
    yy, xx = np.mgrid[0:H, 0:W] / px
    s = np.linspace(0, 1, 34)
    for c in range(cols):
        back = purl is not None and purl[c]
        for r in range(rows):
            j = rng.normal(0, 0.035, 4)
            tone = rng.normal(0, 1)
            for sd in (-1, 1):
                if not back:
                    # one leg of the V: narrow at the foot, wide at the shoulder, foot tucked under the stitch below
                    lx = (
                        sd
                        * w
                        * (
                            0.10
                            + 0.27 * np.sin(s * np.pi * 0.5) ** 1.1
                            + 0.05 * np.sin(s * np.pi)
                            + j[0] * 0.5
                        )
                    )
                    ly = h * (-0.62 + 1.62 * s + j[1])
                    lz = (
                        0.50 * np.sin(np.clip(s * 1.12 + 0.02, 0, 1) * np.pi) ** 0.7
                        - 0.42 * (s > 0.86) * (s - 0.86) / 0.14
                    )
                    rad = w * 0.235 * (1 + j[2])
                else:
                    # purl bump: a low arc across the column
                    a = np.pi * s * 0.5
                    lx = sd * w * 0.56 * np.sin(a)
                    ly = h * (0.5 - 0.42 * (1 - np.cos(a)) + j[1])
                    lz = -0.55 + 0.22 * np.cos(a)
                    rad = w * 0.21
                cx = (c + 0.5) * w
                cy = r * h
                X = (xx - cx + cols * w / 2) % (cols * w) - cols * w / 2
                Y = (yy - cy - h * 0.2 + rows * h / 2) % (rows * h) - rows * h / 2
                m = (abs(X) < w * 1.1) & (abs(Y) < h * 1.6)
                q = np.stack([X[m], Y[m]], 1)
                L = np.stack([lx, ly], 1)
                d = np.linalg.norm(q[:, None] - L[None], axis=2)
                i = d.argmin(1)
                dm = d[np.arange(len(i)), i]
                tx = np.gradient(L, axis=0)
                tx /= np.linalg.norm(tx, axis=1, keepdims=True)
                side = (q - L[i])[:, 0] * -tx[i, 1] + (q - L[i])[:, 1] * tx[i, 0]
                prof = np.sqrt(np.clip(1 - (dm / rad) ** 2, 0, 1))
                along = s[i] * np.hypot(w * 0.4, h * 1.6)
                ply = np.sin((along * 1.0 + side * sd * 1.5) * 2 * np.pi / (w * 0.42))
                z = lz[i] * w * 0.55 + rad * prof * (1 + 0.10 * ply) + 0.0
                z = np.where(dm < rad, z, -1.2)
                zz = Z[m]
                k = z > zz
                zz[k] = z[k]
                Z[m] = zz
                aa = A[m]
                aa[k] = (0.10 * ply * prof + 0.05 * tone)[k]
                A[m] = aa
    floor = np.percentile(Z[Z > -1.1], 3) - 0.12
    Z = np.maximum(Z, floor)
    n = gf(rng.normal(0, 1, (H, W)), (0.6, 2.0), mode="wrap")
    n /= n.std()
    n2 = gf(rng.normal(0, 1, (H, W)), (2.0, 0.6), mode="wrap")
    n2 /= n2.std()
    Z = gf(Z, 0.7, mode="wrap") + 0.012 * (n + n2)
    gx = (np.roll(Z, -1, 1) - np.roll(Z, 1, 1)) * px / 2
    gy = (np.roll(Z, -1, 0) - np.roll(Z, 1, 0)) * px / 2
    N = np.stack([-gx * 0.8, -gy * 0.8, np.ones_like(Z)], 2)
    N /= np.linalg.norm(N, axis=2, keepdims=True)
    ao = np.clip(1 - (gf(Z, w * px * 0.35, mode="wrap") - Z) * 1.15 / w * 2.2, 0.22, 1.12)
    ao *= np.clip(1 - (gf(Z, w * px * 0.10, mode="wrap") - Z) * 1.3, 0.6, 1.08)
    al = np.clip(ao * (1 + A * 0.7 + 0.035 * (n + n2)), 0.12, 1.15) / 1.15
    # image row 0 is the top: V increases upward
    for part, values, quality in (("normal", N * 0.5 + 0.5, 90), ("shade", al, 88)):
        image = Image.fromarray((values * 255).astype("uint8")[::-1]).resize(size, Image.LANCZOS)
        image.save(PUBLIC / f"cloth-{name}-{part}.webp", quality=quality, method=4)


tile(16, 20, 2.6, 2.05, 12.3, "knit", (512, 512))
tile(12, 20, 2.3, 2.05, 18.55, "rib", (512, 768), purl=[0, 0, 1, 1] * 3)

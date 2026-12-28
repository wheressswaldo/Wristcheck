"""The arm as the app wants it: an exact ellipse under the bracelet, an even forearm and a bent elbow."""

import json
from math import radians
from pathlib import Path

import numpy as np
from scipy.interpolate import PchipInterpolator

from common import WORK, ss

ARM = dict(np.load(WORK / "arm.npz"))
FEMALE = bool(ARM.get("female", False))
JOINTS = json.loads(Path(__file__).with_name("joints-female.json" if FEMALE else "joints.json").read_text())
FINGERS = ("index", "middle", "ring", "pinky")
# The wrist at the bracelet, as in MODEL_WRIST and fit.ts: half width, and depth against width.
HALF_WIDTH, RATIO = 29.5, 0.72
THUMB_BACK = np.array([0.35, -0.80, 0.48])


def centre(v, xs):
    out = []
    for x in xs:
        s = v[abs(v[:, 0] - x) < 2.5]
        out.append([(s[:, 1].min() + s[:, 1].max()) / 2, (s[:, 2].min() + s[:, 2].max()) / 2])
    return np.array(out)


# The sculpted arm wanders around X. These are its middles.
xs = np.arange(-130, 46, 5.0)
cs = centre(ARM["v3"], xs)
# How far to raise the hand at places along the arm.
RX = [-300, 12, 20, 30, 36, 42, 48, 54, 60, 72, 300]
RAISE = [0, 0, -0.3, -0.6, 0.0, 1.9, 4.7, 7.6, 8.5, 8.7, 8.7]


def seat(p, raised=True):
    """Fit points of the sculpted arm around the bracelet."""
    p = np.array(p, float)
    x = p[:, 0]
    g = 1 - ss(abs(x), 12, np.where(x < 0, 130, 58))
    cy, cz = np.interp(x, xs, cs[:, 0]), np.interp(x, xs, cs[:, 1])
    y, z = p[:, 1] - cy * g, p[:, 2] - cz * g
    r = np.hypot(y, z)
    th = np.arctan2(z, y)
    xx = np.clip(x, -60, 40)
    kx = [-60, -40, -20, -9, 9, 20, 40]
    a = PchipInterpolator(kx, [37.3, 34, 30.8, HALF_WIDTH, HALF_WIDTH, 29.3, 30.5])(xx)
    b = PchipInterpolator(kx, [34, 27.6, 22.5, HALF_WIDTH * RATIO, HALF_WIDTH * RATIO, 21.8, 22.8])(xx)
    if FEMALE:
        # Ease into the narrower palm over the whole wrist, without a ledge at the band edge.
        a = PchipInterpolator(kx, [31, 30, 29.6, HALF_WIDTH, HALF_WIDTH, 29.1, 27.6])(xx)
        b = PchipInterpolator(kx, [30, 25, 22, HALF_WIDTH * RATIO, HALF_WIDTH * RATIO, 21.05, 19.4])(xx)
    re = a * b / np.hypot(b * np.cos(th), a * np.sin(th))
    k = 1 - ss(abs(x), 10, 54)
    rn = r * (1 - k) + re * k
    f = np.where(r > 1e-6, rn / np.maximum(r, 1e-6), 1)
    z = z * f
    if raised:
        # The sculpture drops the hand well below the wrist. Seen from the side that is a step, so
        # raise the hand until its back carries on the line of the forearm.
        z = z + PchipInterpolator(RX, RAISE)(np.clip(x, RX[0], RX[-1]))
    y *= f
    if raised and FEMALE:
        # Carry the wrist edges into the palm. The thumb flares sooner than
        # the little-finger edge, so ease the two sides out independently.
        y *= PchipInterpolator([12, 32, 48, 94, 150], [1, .98, .91, .88, .93])(np.clip(x, 12, 150))
        side = ss(y, -24, 20)
        outer = 5.2 * ss(x, 12, 55) * (1 - ss(x, 55, 106))
        thumb = 2.7 * ss(x, 12, 33) * (1 - ss(x, 33, 60))
        y += side * outer - (1 - side) * thumb
        z *= 1 - .15 * ss(x, 34, 76) + .05 * ss(x, 105, 155)
        # Keep finger length in proportion to the narrower palm.
        x = x - .055 * np.maximum(x - 105, 0)
    return np.stack([x, y, z], 1)


ELBOW = -236
ELBOW_BEND = radians(98)
# The sculpture holds its palm inward. The watch-up pose needs this much twist, all of it at the elbow.
ELBOW_TWIST = radians(-56)


def twist(x):
    """How much of a turn of the wrist reaches this place on the forearm."""
    return ss(x, -232, -26) * 0.55 + 0.45 * np.clip((np.asarray(x, float) + 232) / 206, 0, 1)


# Places along the forearm. At each: sculpted middle and half width, wanted middle and half width, then the
# same four for depth.
FX = np.array([-230, -200, -170, -140, -110, -80, -50, -20.0])
FOREARM = np.array(
    [
        [2, 39, 3, 42, -9, 41, -7, 44],
        [12, 38, 5, 43, -7, 49, -6, 46],
        [13, 39, 5, 42, -6, 51, -5, 45],
        [10, 41, 4, 40, -6, 50, -4, 42.5],
        [9.5, 41.5, 3, 37.5, -4, 46, -3, 39],
        [7, 39, 2, 35, -1.5, 40.5, -1.5, 35],
        [2.5, 35.5, 1, 32.5, 0, 34, 0, 30],
        [0, 31, 0, 31, 0, 24, 0, 24],
    ]
)


def bend(p):
    """Bend the elbow and turn the forearm to the watch-up pose."""
    p = np.array(p, float)
    x = p[:, 0]
    w = 1 - ss(x, ELBOW - 46, ELBOW + 46)
    a = ELBOW_BEND * w
    q = p - [ELBOW, 0, 0]
    # flexion carries the upper arm from -X toward the thumb side, -Y
    c, s = np.cos(a), np.sin(a)
    X, Y = q[:, 0] * c - q[:, 1] * s, q[:, 0] * s + q[:, 1] * c
    p = np.stack([X + ELBOW, Y, q[:, 2]], 1)
    if FEMALE:
        # Follow an arc through the elbow. Rotating each ring around a
        # single pivot folded the inner surface back on itself.
        start, span, turn = -174, 124, radians(56)
        run = np.clip(start - x, 0, span)
        angle = turn * run / span
        radius = span / turn
        tail = np.minimum(x - start + span, 0)
        y = q[:, 1] - np.interp(x, [-400, -300, -240, -205, -174], [-58, -26, -7, 0, 0])
        curved = np.stack([
            start - (radius + y) * np.sin(angle) + tail * np.cos(angle),
            (radius + y) * np.cos(angle) - radius + tail * np.sin(angle),
            q[:, 2] - np.interp(x, [-400, -300, -240, -174], [38, 18, 6, 0])
        ], 1)
        p = np.where((x < start)[:, None], curved, np.asarray(p))
    t = ELBOW_TWIST * (1 - twist(np.where(x < ELBOW, ELBOW, x)))
    c, s = np.cos(t), np.sin(t)
    p = np.stack([p[:, 0], p[:, 1] * c - p[:, 2] * s, p[:, 1] * s + p[:, 2] * c], 1)
    if FEMALE:
        # Ease the transition from the bracelet to the narrower sculpt.
        # Keep the elbow in the cuff and preserve the sculpted cross sections.
        w = ss(x, -230, -175) * (1 - ss(x, -45, -12))
        p[:, 1] -= w * np.interp(x, FX, [-7, -1, 4, 5, 5, 3, 1, 0])
        p[:, 2] -= w * np.interp(x, FX, [13, 10, 8, 6, 3, 2, 1, 0])
        p[:, 1] *= PchipInterpolator(
            [-110, -75, -55, -45, -35, -25, -12], [1, 1.035, 1.083, 1.09, 1.062, 1.023, 1]
        )(np.clip(x, -110, -12))
        p[:, 1:] *= (1 - .075 * ss(-x, 15, 100))[:, None]
        return p
    # The sculpture swells right behind the wrist, which reads as a bent arm under a sleeve.
    # Taper the forearm evenly from the elbow to the wrist instead.
    w = ss(x, -232, -180) * (1 - ss(x, -26, -10))
    table = [np.interp(x, FX, column) for column in FOREARM.T]
    for ax, k in ((1, 0), (2, 4)):
        middle, half, new_middle, new_half = table[k : k + 4]
        v = new_middle + (p[:, ax] - middle) * new_half / half
        p[:, ax] += (v - p[:, ax]) * w
    return p


def shape(p):
    return bend(seat(p))

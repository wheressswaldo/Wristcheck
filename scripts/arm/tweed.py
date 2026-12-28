"""Tileable fabrics for the tailored sleeves. Heights in mm, shades in linear light."""
from math import pi, tau

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

from scipy.spatial import cKDTree

from common import PUBLIC

rng = np.random.default_rng(67)


def save(name, h, shade, width, height):
    def slope(k):
        return (np.roll(h, -1, k) - np.roll(h, 1, k)) * h.shape[k] / (2 * (width if k else height))

    n = np.stack([-slope(1), slope(0), np.ones_like(h)], axis=2)
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    for layer, values in (("normal", .5 + .5*n), ("shade", shade)):
        Image.fromarray(np.uint8(np.clip(values, 0, 1)*255 + .5)).save(
            PUBLIC / f"cloth-{name}-{layer}.webp", quality=91
        )


def noise(scale):
    a = gaussian_filter(rng.standard_normal(x.shape), scale, mode="wrap")
    return a / a.std()


# Alternating plied yarns of varying thickness, with a slub on every fifth pair.
y, x = np.mgrid[:512, :512]/512
u = 30*x + .10*noise((10, 6)) + .035*noise(2)
v = 30*y + .10*noise((6, 10)) + .035*noise(2)
h = np.zeros_like(x)
shade = np.full_like(x, .28)
for a, b, sign in ((u, v, 1), (v, u, -1)):
    yarn = np.round(a)
    wide = yarn % 5 < 2
    across = (a - yarn) / np.where(wide, .58, .45)
    over = .5 + .5*sign*np.cos(pi*(b+yarn))
    twist = np.cos(tau*(a*3 + b*1.5))
    bump = np.sqrt(np.maximum(0, 1 - across**2)) * (.4 + .6*over)
    height = bump * (.42 + .10*wide + .035*twist)
    shade = np.where(height > h, .43 + .24*wide + .32*bump + .07*twist, shade)
    h = np.maximum(h, height)

# Raised, irregular loops bridge the woven ground.
tuft = np.maximum(0, 1 - np.abs(noise(3.2))*2.5) * np.clip(.45 + .6*noise(9), 0, 1)
h += .19*tuft + .036*noise(.68)
shade = shade*1.27 - .25 + .46*tuft + .08*noise(.8) + .09*noise(3)
save("tweed", h, shade, 41, 41)

# Narrow pairs of raised threads in a finely puckered cotton ground.
warp = noise((8, 1.1))
weft = noise((.9, 4))
crinkle = noise((13, 2.6))
pair = np.abs((x*6 + .005*crinkle + .5)%1 - .5)
stripe = np.exp(-((pair-.072)/.034)**2)
cloth = .019*warp + .014*weft + .065*crinkle + .105*stripe
save("dobby", cloth, .87 + .04*warp + .032*weft + .048*crinkle + .12*stripe, 46, 46)

# Three interlaced strands, bounded by a twisted cord at each edge.
y, x = np.mgrid[:96, :512] / np.array([96, 512])[:, None, None]
h = np.zeros_like(x)
shade = np.full_like(x, .14)
for i in range(3):
    phase = tau*(x*7 + i/3)
    cross = (y - .5 - .206*np.sin(phase)) / .126
    ply = np.cos(tau*(42*x + 1.65*cross))
    strand = np.sqrt(np.maximum(0, 1 - cross**2)) * (.57 + .28*np.cos(phase) + .06*ply)
    shade = np.where(strand > h, .35 + .54*strand + .10*ply, shade)
    h = np.maximum(h, strand)
cord = np.maximum(0, 1 - ((abs(y-.5)-.414)/.082)**2) * (.44 + .1*np.cos(tau*(x*34+4*y)))
save("braid", np.maximum(h, cord) + .02*noise(.7), np.maximum(shade, 1.75*cord), 37, 7)

# Pebbled hide. Neighbouring cells meet along fine leather creases.
y, x = np.mgrid[:384, :384]/384
grain = np.stack([x + .002*noise(2.3), y + .002*noise(2.3)], -1)
cells = cKDTree(rng.random((1900, 2)), boxsize=1)
dist, _ = cells.query(grain, k=2)
grooves = np.exp(-((dist[:,:,1]-dist[:,:,0])/.004)**2)
save("leather", .012*noise(.7) + .033*noise(5) - .052*grooves,
     .91 - .22*grooves + .04*noise(3), 48, 48)

# Diagonal cotton gabardine and the flecked face of loopback jersey.
twill = np.sin(tau*(82*x + 61*y + .023*noise(4)))
save("twill", .029*twill + .012*noise(.8), .93 + .05*twill + .042*noise(1), 48, 48)
flecks = noise((.87, 3.3))
loop = np.cos(tau*(79*x + .17*np.cos(tau*74*y)))
save("jersey", .027*loop + .019*noise(.65), .85 + .055*loop + .09*flecks + .04*noise(2), 48, 48)

# A brushed wool nap and a finer crepe with tightly twisted yarns.
nap = .54*noise((1, 3)) + .3*noise(3.2) + .4*noise(.7)
save("wool", .065*nap, .86 + .092*nap + .041*noise(6), 50, 50)
grain = .6*noise(.83) + .32*noise(2)
save("crepe", .026*grain, .91 + .044*grain, 42, 42)

# Corded floral lace over a tonal lining. A lattice joins offset sprays of
# petals, with a raised outline and satin stitches inside every petal.
y, x = np.mgrid[:512, :512]/512
mesh = np.maximum(np.cos(tau*15*(x-y)), np.cos(tau*15*(x+y)))
thread = np.clip(3*(mesh-.68), 0, 1)
h = .09*thread
shade = .46 + .26*thread
for centre in (0, .5):
    u = (x-centre+.5)%1-.5
    v = (y-centre+.5)%1-.5
    radius = np.hypot(u, v)
    a = np.arctan2(v, u) + .31*centre
    angle = (a+pi/6)%(pi/3)-pi/6
    along = radius*np.cos(angle)
    across = radius*np.sin(angle)
    petal = np.hypot((along-.174)/.131, across/(.063+.015*np.cos(6*a)))
    leaf = np.hypot((np.abs(u)-.355)/.096, v/.045)
    outline = np.minimum(leaf, petal)
    stitch = .5 + .5*np.cos(tau*72*(along+.21*across))
    fill = np.maximum(0, 1-outline**2)
    cord = np.maximum.reduce([np.exp(-((outline-1)/.16)**2), np.exp(-((radius-.061)/.014)**2),
                              np.exp(-((radius-.024)/.012)**2)])
    h = np.maximum(h, .18*fill + .26*cord + .046*stitch*(fill > 0))
    shade = np.maximum(shade, .91*cord + (.71 + .26*stitch)*(fill > 0))
save("lace", h + .016*noise(1), shade + .04*noise(.83), 26, 26)

# Indigo warp floats across three lighter weft threads.
y, x = np.mgrid[:512, :512]/512
warp = x*104 + .041*noise((18, 2))
weft = y*88 + .024*noise((2, 14))
twill = np.cos(.5*pi*(np.round(warp)-np.round(weft)))
over = np.clip(.88+twill, 0, 1)
slub = noise((13, .9))
grain = over*np.cos(tau*warp)+(1-over)*np.cos(tau*weft)
save("denim", .042*grain + .024*over + .016*slub,
     .94 - .24*over + .1*grain + .089*slub + .06*noise(2), 47, 47)

# Two crossing cables above a moss stitch ground, bordered by straight ribs.
u, v = x-.5, y
moss = np.sin(tau*9*x)*np.cos(tau*12*y)
h = .11*moss
shade = .54 + .19*moss
for phase in (0, pi):
    t = tau*v + phase
    lane = (u-.153*np.sin(t))/.163
    loop = np.cos(tau*(v*20 + .48*np.abs(np.sin(2*pi*lane))))
    bump = np.sqrt(np.maximum(0, 1-lane**2))
    top = bump*(1.42 + .62*np.cos(t) + .115*loop)
    shade = np.where(top > h, .52 + .41*bump + .118*loop + .12*np.cos(t), shade)
    h = np.maximum(h, top)
ridge = np.exp(-((abs(u)-.40)/.046)**2)
loop = np.cos(tau*(20*y+.54*np.abs(np.sin(5*tau*x))))
save("cable", h + ridge*(.79 + .11*loop) + .033*noise(.9),
     shade + ridge*(.31+.18*loop) + .05*noise(.85), 34, 38)

"""Fit cuffs, seams and fasteners to draped sleeves."""
from math import pi, tau

import numpy as np
from scipy.ndimage import gaussian_filter1d

from common import ss


def close(rings):
    return np.concatenate([rings, rings[:, :1]], 1)


def centre_drape(body, distance):
    # Blender lets the loose sleeve sag off axis. Carry the folds on the
    # straight forearm, following the same elbow arc as shape.bend beyond it.
    turn = np.deg2rad(56)
    radius = 124 / turn
    angle = np.clip((distance-174)/radius, 0, turn)
    drop = radius*(1-np.cos(angle)) + np.maximum(distance-298, 0)*np.sin(turn)
    axis = np.stack([-.559*drop, .829*drop], -1)
    body[..., 1:] += axis - body[..., 1:].mean(1, keepdims=True)


def cut(name, drape, distances, edge, sample, gridnormals):
    blouse = name == "blouse"
    m = 192 if name in ("blouse", "leather", "lace", "rib", "denim", "cardigan") else 144
    # Extra rings keep the stitching and the turned hem round in a close-up.
    fine = dict(blouse=39, jacket=12, leather=8, trench=48, sweatshirt=63,
                rib=55, coat=59, lace=32, flare=72, denim=58, cardigan=66)[name]
    ds = np.r_[np.arange(0, fine, .5), np.arange(fine, 84, 1.5), np.arange(84, 445, 3.5)]
    a = tau * np.arange(m)[None] / m
    d = ds[:, None]
    drape = gaussian_filter1d(drape, 1 if blouse else 2, axis=1, mode="wrap")
    drape = gaussian_filter1d(drape, .9, axis=0, mode="nearest")
    rows, cols = np.meshgrid(np.interp(ds, distances, np.arange(len(drape))),
                             np.arange(m) * drape.shape[1] / m, indexing="ij")
    # Match the grain of the simulated sleeve to the cuff before blending.
    # The drape has already twisted part way around the arm at the elbow.
    turn = np.angle(np.mean((drape[:,:,1]+1j*drape[:,:,2]) *
                            np.exp(-1j*tau*np.arange(drape.shape[1])/drape.shape[1]), axis=1))
    phase = np.interp(ds, distances, np.unwrap(turn))
    body = sample(drape, rows, cols - phase[:, None]*drape.shape[1]/tau)
    centre_drape(body, d-edge)
    mark = np.ones(rows.shape)
    if name == "denim":
        # A stiff cuff with a lapped placket and two rows of topstitching.
        placket = (a-1.51+pi) % tau-pi
        overlap = np.exp(-((placket+.065)/.077)**2) - .73*np.exp(-(placket/.055)**2)
        seam = sum(np.exp(-((d-k)/.57)**2) for k in (3, 7, 44, 48))
        cuff = 1-ss(d, 49, 52)
        tuck = np.exp(-((d-52)/1.26)**2)
        grain = .48*np.sin(5*a+.038*d) + .31*np.sin(7*a-.019*d)
        fold = ss(d, 49, 74)*(1-ss(d, 78, 120))
        r = grain + 1.06*overlap + cuff*1.26 - .38*seam - .63*tuck
        r += fold*(1.33*np.sin(9*a+.013*d) + 1.14)
        x = edge - d + .57*np.sin(2*a+.3) + .63*overlap
        y = (37.3 + .068*d + r)*np.cos(a)
        z = (31.6 + .127*d + r)*np.sin(a)
        mark -= .44*tuck + .47*np.exp(-(placket/.039)**2) + seam*np.where(np.arange(m)%3, .13, .51)
        blend = ss(d, 62, 117)
        thickness, repeats, period = 2.2, 5, 47
    elif name == "cardigan":
        # Narrow rib band followed by a folded welt and a relaxed cable knit.
        cuff = 1-ss(d, 54, 66)
        welt = np.exp(-((d-58)/2.5)**2) + .69*np.exp(-((d-2)/1.7)**2)
        seam = np.exp(-((d-61)/1.12)**2)
        cable = 1.34*np.cos(7*a) + .7*np.sin(4*a+.017*d)
        r = .83*np.cos(24*a)*cuff + 1.56*welt - .72*seam + (4.2+cable)*(1-cuff)
        x = edge - d + 1.08*np.cos(3*a) + .51*np.sin(6*a)
        y = (32.8 + .052*d + r)*np.cos(a)
        z = (27 + .124*d + r)*np.sin(a)
        mark -= .35*seam + .10*(1-np.cos(24*a))*cuff
        blend = ss(d, 76, 134)
        thickness, repeats, period = 3.1, 7, 38
    elif name == "rib":
        # Deep vertical ribs relax as they leave the fitted, double-knit cuff.
        cuff = 1 - ss(d, 47, 64)
        ridge = np.cos(24*a)
        welt = np.exp(-((d-2.2)/1.4)**2)
        seam = np.exp(-((d-49)/1.25)**2)
        r = (.51 + .39*cuff)*ridge + .8*welt - .85*seam + .38*np.sin(6*a+.04*d)
        x = edge - d + .67*np.cos(4*a) + .24*ridge*cuff
        y = (32.6 + .073*d + r)*np.cos(a)
        z = (26.9 + .124*d + r)*np.sin(a)
        mark -= .21*seam + .08*(1-ridge)*cuff
        blend = ss(d, 65, 135)
        thickness, repeats, period = 2.4, 8, 41
    elif name == "lace":
        # The lace gathers slightly into a straight cotton band with a buttoned overlap.
        lap = (a-1.55+pi) % tau-pi
        edge_fold = np.exp(-((lap+.064)/.07)**2) - .48*np.exp(-(lap/.043)**2)
        stitches = np.exp(-((d-2)/.47)**2) + np.exp(-((d-22)/.47)**2)
        join = np.exp(-((d-24.5)/.74)**2)
        gather = ss(d, 24, 34)*(1-ss(d, 38, 70))
        r = .25*np.sin(5*a+.016*d) + .78*edge_fold*(1-ss(d, 24, 52))
        r += gather*(.95 + .76*np.sin(11*a+.012*d) + .36*np.cos(7*a))
        r -= .28*stitches + .62*join
        x = edge - d + .53*np.cos(2*a+.6)
        y = (32.8 + .065*d + r)*np.cos(a)
        z = (26.9 + .118*d + r)*np.sin(a)
        mark -= .32*join + stitches*np.where(np.arange(m)%3, .13, .38)
        mark -= .38*np.exp(-(lap/.038)**2)*(1-ss(d, 24, 52))
        blend = ss(d, 52, 104)
        thickness, repeats, period = 1.05, 8, 26
    elif name == "coat":
        # A turned-back wool cuff. The overlap sweeps up towards a single button.
        line = (a - .79 + pi) % tau - pi
        top = 48 + 5*np.cos(a-1.25) + 2.3*np.cos(2*a)
        fold = d - top
        overlap = np.exp(-((line-.045)/.069)**2) - .58*np.exp(-((line+.055)/.048)**2)
        cuff = 1-ss(fold, -1.8, 2.6)
        seam = np.exp(-((fold+4)/.64)**2) + np.exp(-((d-5)/.64)**2)
        r = (4 + 1.4*overlap)*cuff + .52*np.sin(4*a-.029*d) - .34*seam
        x = edge - d + 1.3*np.sin(a+.38)
        y = (37.5 + .063*d + r)*np.cos(a)
        z = (33.4 + .108*d + r)*np.sin(a)
        mark -= .32*seam*np.where(np.arange(m)%3 == 0, 1., .4)
        mark -= .43*np.exp(-((fold-1.9)/1.15)**2) + .37*cuff*np.exp(-((line+.052)/.055)**2)
        blend = ss(d, 64, 118)
        thickness, repeats, period = 4.4, 5, 50
    elif name == "flare":
        # Eight soft flutes fan out below the fitted sleeve. A double rolled hem
        # follows each wave and the fabric falls slightly on the palm side.
        fan = 1-ss(d, -16, 69)
        wave = 8*a + .54*np.sin(3*a) + .74*np.cos(2*a) + .007*d
        flute = 4.1*np.sin(wave) + 1.3*np.cos(2*wave+.7)
        stripe = np.exp(-((d-4)/.82)**2) + np.exp(-((d-7.4)/.55)**2)
        join = np.exp(-((d-66)/.82)**2)
        r = (13 + flute)*fan + .55*np.sin(5*a-.045*d) - .57*join + .28*stripe
        x = edge - d + fan*(2.9*np.sin(3*a+.7) + .48*flute) + .49*np.cos(2*a)
        y = (32.1 + .076*d + r)*np.cos(a)
        z = (27.1 + .121*d + r)*np.sin(a) - 3.7*fan
        mark -= .47*stripe + .22*join
        blend = ss(d, 70, 117)
        thickness, repeats, period = 1.12, 5, 42
    elif blouse:
        # The same gathers fan out into the frill and the full sleeve on either side of the shirring.
        frill = 1 - ss(d, 0, 16)
        wave = a + .032*np.sin(5*a + .011*d) + .025*np.cos(3*a - .016*d)
        folds = .72*np.cos(15*wave) + .29*np.sin(9*wave + 1) + .17*np.sin(24*wave)
        ripple = .57*np.sin(3*a) + .4*np.cos(7*a)
        seam = sum(np.exp(-((d - centre - .55*ripple - .24*np.sin(19*wave+centre)) / .58)**2)
                   for centre in (16, 22, 28, 34))
        thread = np.exp(-((d - 2.5)/.55)**2)
        marks = seam + .66*thread
        gather = (1 + 1.5*frill + 1.28*ss(d, 34, 54))*folds
        gather += .65*np.cos(31*wave + .085*d) * (1-ss(d, 42, 80))
        gather += .36*np.sin(48*a + 2*folds + .28*d) * (1-ss(d, 35, 54))
        gather *= 1 - .66*seam
        r = 3.6*frill + gather - .88*seam - .38*thread
        # Draw the cuff a little higher than the drape pins so the frill clears a wide bracelet.
        x = edge - 4 - d + 1.7*frill*(ripple + .5*folds) + .65*ripple
        y = (33.2 + r + .083*d)*np.cos(a)
        z = (28.5 + r + .129*d)*np.sin(a)
        mark -= marks*np.where(np.arange(m)%3 == 0, .36, .13)
        blend = ss(d, 84, 159)
        thickness, repeats, period = 1.05, 5, 46
    elif name == "jacket":
        # A two-piece sleeve with a pressed vent and a piped edge alongside the buttons.
        vent = (a - 1.02 + pi) % tau - pi
        ridge = np.exp(-((vent + .067)/.062)**2) - .52*np.exp(-(vent/.053)**2)
        piping = np.exp(-((d - 2)/1.1)**2)
        r = 1.18*ridge + .65*piping + .32*np.cos(4*a + d*.045)
        x = edge - d + 1.35*np.sin(a + .6) + .46*np.sin(3*a) + .25*ridge
        y = (37.4 + r + .035*d)*np.cos(a)
        z = (33.5 + r + .106*d)*np.sin(a)
        mark -= .48*np.exp(-(vent/.043)**2)*(1 - ss(d, 57, 82))
        blend = ss(d, 54, 108)
        thickness, repeats, period = 2.8, 6, 41
    else:
        # Match lengths along the grain where the belt or zip holds the cloth.
        x = edge - d + .58*np.sin(2*a+.2) + .4*np.sin(a)
        line = (a - 1.24 + pi) % tau - pi
        pleat = .78*np.sin(5*a+.032*d) + .35*np.sin(9*a-.048*d)
        stitch = np.where(np.arange(m)%3 == 0, .35, .12)
        if name == "leather":
            # Zipper tape sits in a recessed placket between two rolled edges.
            reach = 1-ss(d, 68, 76)
            tape = (1-ss(abs(line), .094, .145))*reach
            ridge = np.exp(-((abs(line)-.165)/.051)**2)*reach
            seam = np.exp(-((abs(line)-.245)/.026)**2)*reach
            r = .6*pleat + 1.1*ridge - .85*tape - .32*seam
            r += (1-tape)*(.55*np.exp(-((d-1.3)/1.4)**2) - .28*np.exp(-((d-4)/.5)**2))
            mark -= .72*tape + .38*seam + stitch*np.exp(-((d-4)/.5)**2)
            y = (38.6 + .062*d + r)*np.cos(a)
            z = (32.8 + .128*d + r)*np.sin(a)
            thickness, repeats, period = 2, 5, 48
            blend = ss(d, 79, 130)
        elif name == "trench":
            # The belt pulls in the twill. Two parallel rows of topstitching
            # and raised edges separate the belt from the sleeve beneath.
            belt = ss(d, 14, 15.5)*(1-ss(d, 37, 38.5))
            hems = sum(np.exp(-((d-k)/.57)**2) for k in (4, 18, 34))
            lip = sum(np.exp(-((d-k)/.8)**2) for k in (16, 36.5))
            keeper = np.exp(-((line+.64)/.125)**6)*ss(d, 9, 13)*(1-ss(d, 39, 43))
            r = pleat*(1-.7*belt) + 2.3*belt + .6*lip - .36*hems + 1.8*keeper
            mark -= hems*stitch + .32*(np.exp(-((d-14)/1.1)**2)+np.exp(-((d-39)/1.1)**2))
            y = (41.8 + .055*d + r)*np.cos(a)
            z = (36.8 + .097*d + r)*np.sin(a)
            thickness, repeats, period = 2, 5, 48
            blend = ss(d, 54, 124)
        else:
            # Ribbed cotton wristband with twin cover stitches at the join.
            rib = .5 + .5*np.cos(36*a)
            join = sum(np.exp(-((d-k)/.64)**2) for k in (54, 57.5, 61))
            gather = ss(d, 55, 79)
            r = (.92*rib + .26*pleat)*(1-gather) + (4 + 1.85*pleat)*gather - .65*join
            r += .77*np.exp(-((d-1.8)/1.7)**2)
            mark -= .22*(1-rib)*(1-gather) + join*stitch
            y = (36.2 + .059*d + r)*np.cos(a)
            z = (30.8 + .111*d + r)*np.sin(a)
            thickness, repeats, period = 2.7, 5, 48
            blend = ss(d, 69, 129)
    fitted = np.stack([x, y, z], 2)
    surface = fitted + (body - fitted)*blend[..., None]
    # Keep the button row and cuff together while letting the elbow take up the twist.
    along = edge - ds*(.4 + .6*ss(ds, 35, 95))
    normal = -gridnormals(close(surface))[:, :-1]
    hem = surface[0]
    back = np.searchsorted(ds, [12, 8, 4, 2])
    lining = surface[back] - thickness*normal[back]
    radius = thickness/2
    roll = [hem + radius*((np.cos(t)-1)*normal[0] + [np.sin(t), 0, 0])
            for t in np.linspace(pi, 0, 9)[:-1]]
    points = close(np.concatenate([lining, roll, surface]))
    shade = close(np.concatenate([mark[back]*.62, np.ones((len(roll), m)), mark]))
    places = np.r_[along[back], np.full(len(roll), edge), along]
    length = np.r_[-ds[back]-pi*radius, np.linspace(-pi*radius, 0, 9)[:-1], ds]

    def piece(label, p, stations, v, shading):
        uv = p.shape[:2]
        return dict(name=label, P=p, X=np.broadcast_to(stations[:, None], uv),
                    D=np.broadcast_to((edge-stations)[:, None], uv),
                    U=np.broadcast_to(np.linspace(0, repeats, m+1), uv),
                    V=np.broadcast_to(v[:, None], uv), mark=shading)

    pieces = [piece(name, points, places, -length/period, shade)]
    buttons = []
    def anchor(dist, angle):
        i = np.abs(ds-dist).argmin()
        j = round(angle*m/tau)
        return dict(at=surface[i,j].round(3).tolist(), normal=normal[i,j].round(4).tolist(),
                    x=round(float(along[i]), 3))

    if name == "denim":
        pieces[0]["details"] = dict(buttons=[anchor(25, 1.18)])
    elif name in ("cardigan", "lace"):
        depth, tile, count = (24.5, 142, 2) if name == "lace" else (61, 41, 8)
        join = len(back) + len(roll) + np.searchsorted(ds, depth)
        cuff = piece(name+"-cuff", points[:join+1], places[:join+1], -length[:join+1]/tile, shade[:join+1])
        cuff["U"] = cuff["U"] * count/repeats
        if name == "lace":
            cuff["details"] = dict(buttons=[anchor(12, 1.23)])
        pieces = [cuff, piece(name, points[join:], places[join:], -length[join:]/period, shade[join:])]
    elif name == "jacket":
        # Raised braid laid over the hem, with both edges turned back into the cloth.
        rows = np.where((ds >= 3) & (ds <= 10))[0]
        v = (ds[rows]-3)/7
        rise = 1.24*np.sin(pi*v)**.38 + .2*np.cos(6*pi*v) - .28
        band = close(surface[rows] + normal[rows]*rise[:, None, None])
        pieces.append(piece("braid", band, along[rows], -v, np.ones(band.shape[:2])))
        buttons = [anchor(dist, 1.30) for dist in (18, 34, 50)]
    elif name == "coat":
        pieces[0]["details"] = dict(buttons=[anchor(25, 1.22)])
    elif name == "trench":
        pieces[0]["details"] = dict(buttons=[anchor(26, angle) for angle in (1.24, 1.79, 2.07, 2.35)])
    elif name == "leather":
        pieces[0]["details"] = dict(buttons=[anchor(dist, 1.24) for dist in np.arange(2, 69, 1.5)])
    return pieces, buttons

"""Tess, Captain Brine, Odette, Quill and Mrs Pottle, with the tailoring that everyone shares. The rest are in people2.py."""
from wardrobe import *
BRASS = lambda: metal('brass'); OCHRE, PETROL, OX, MID, WAL, PARCH, STORM, ANT = [lin(c) for c in ('#C69B38', '#28535C', '#692F3A', '#192B36', '#49372C', '#E7D7B5', '#698C9C', '#BE995B')]
def start(tall, **k): p = Puppet(tall, **k); p.clay = clay(); p.glassy, n, l, q, c, _ = base('eye', rough=.07, spec=.7, attr=True); q.inputs['Coat Weight'].default_value = .6; q.inputs['Coat Roughness'].default_value = .03; return p
def torso(p, name, rows, mat, pw=2.2, fold=.04, pleat=None, hem=None, h=.04, extra=None):
    F0 = stack(rows, pw=pw); top = rows[0][0]
    def F(q):
        d = F0(q) + fold * wob(q, 3.2, 5) + fold * .4 * wob(q, 9, 8)
        if pleat: y0, y1, am, n = pleat; a = np.arctan2(q[..., 0], q[..., 2]); d = d - am * np.clip((y0 - q[..., 1]) / (y0 - y1), 0, 1) * np.sin(a * n + .8 * np.sin(q[..., 1] * .8))
        return d
    G = extra(F) if extra else F; R = np.array(rows); w = R[:, 1].max() + .6; d = (R[:, 2] + np.abs(R[:, 3])).max() + .6; p.make(name, G, ((-w, R[:, 0].min() - .15, -d), (w, R[:, 0].max() + .3, d)), mat, h); return G
def legs(p, hip, mat, x=.48, r=(.50, .40, .34), foot=.55, z=0, spread=.1, bow=0):
    for s in (1, -1): P = [(s * x, hip, z), (s * (x + bow + spread * .5), (hip + foot) / 2, z + .06), (s * (x + spread), foot, z - .03)]; F = path(line(P, 7), np.interp(np.linspace(0, 1, 7), [0, .5, 1], r), .1); G = grow(F, lambda q: .04 * wob(q, 5, 2) + .03 * wob(q * V(.4, 3, .4).astype(np.float32), 3, 4)); G = keep(G, (0, 1, 0), (0, foot, 0), .05); p.make('leg', G, ((min(s * (x - .8), s * (x + 1.0)), foot - .2, -.95), (max(s * (x - .8), s * (x + 1.0)), hip + .5, 1)), mat, .036)
def shoes(p, mat, sole, x=.58, L=.50, w=.31, h=.55, z=.16, boot=0, toe=.24, turnout=14, heel=.1, lace=None, at=None):
    """at: where each foot stands, (x, z, turnout) for its left, then its right."""
    for s in (1, -1):
        x, oz, turnout = at[s < 0] if at else (x, 0, turnout); R = turn((0, 1, 0), s * turnout); c = V(s * x, 0, oz); g = lambda P: np.asarray(P) @ R.T + c
        up = blend(ell(g((0, .24, z + .30)), (w, toe, L * .72), R), ell(g((0, .28, -.05)), (w * .86, .30, .34), R), cone(g((0, .3, -.04)), g((0, h + boot, -.03)), w * .86, w * .95), k=.18); up = keep(keep(up, (0, 1, 0), (0, .10, 0), .03), (0, -1, 0), (0, h + boot, 0), .05); bx = ((s * x - .85, -.05, oz - .7), (s * x + .85, h + boot + .2, oz + 1.2)); p.make('shoe', up, bx, mat, .028)
        so = lambda p_: np.maximum(np.minimum(ell(g((0, .1, z + .30)), (w * 1.10, .6, L * .80), R)(p_), ell(g((0, .1, -.06)), (w * 1.0, .6, .38), R)(p_)), np.abs(p_[..., 1] - .055) - .055); p.make('sole', so, bx, sole, .024)
        if lace is not None:
            T = []
            for i in range(3): y = h + boot - .12 - i * .2; a, n = onto(up, [g((-.12, y, 1.5)), g((.12, y - .07, 1.5)), g((0, y, 1.5))], -R[:, 2]), None; T += [tube(line([a[0], a[2] + R[:, 2] * .05, a[1]], 7), .028, 6)]
            raw_mesh('lace', T, lace)
def lapel(p, on, k, n, wide, low, mat, w=.0, t=.07, notch=True, thread=None):
    P = [[k * .06, n - low], [k * .20, n - low * .6], [k * .34, n - .1], [k * .62, n + .05], [k * (wide + .05), n - .42], [k * (wide - .10), n - .55], [k * (wide + .10), n - .72], [k * wide * .72, n - low * .62]]; P = P if k > 0 else P[::-1]; p.patch(on, P, mat, t)
    if thread is not None: p.stitch(on, [[k * .13, n - low + .15], [k * wide * .66, n - low * .62], [k * (wide + .0), n - .76]], thread, .15, .014, t + .005)
def collar(p, at, r, h, mat, tilt=8, ry=.92):
    F = stack([(at[1] - h / 2, r * 1.06, r * ry * 1.06, 0), (at[1] + h / 2, r * .94, r * ry * .94, -.02)], (at[0], at[2])); p.make('collar', carve(F, stack([(at[1] - h, r * .86, r * ry * .86, 0), (at[1] + h, r * .8, r * ry * .8, 0)], (at[0], at[2])), .05), (V(*at) - (r + .3, h, r + .3), V(*at) + (r + .3, h, r + .3)), mat, .028)
def scarf(p, at, r, mat, thick=.2, tail=None, on=None):
    T = np.linspace(0, 2 * math.pi, 26); P = np.c_[at[0] + r * np.sin(T), at[1] + .10 * np.sin(T * 2 + 1) - .10 * np.cos(T), at[2] + r * .95 * np.cos(T)]; F = path(P, thick * (1 + .12 * np.sin(T * 5)), .1); F = blend(F, path(P + V(0, .2, 0) * thick * 4 * .2 + V(0, .1, 0), thick * .85, .1), ell((at[0] + .12, at[1] - .14, at[2] + r * .98), (.24, .22, .2)), k=.12); p.make('scarf', grow(F, lambda q: .035 * wob(q, 7, 4)), (V(*at) - (r + .5, .6, r + .5), V(*at) + (r + .5, .7, r + .5)), mat, .034)
def belt(p, on, y, h, mat, t=.06, buckle=None, bx=0):
    F = p.S[on]; G = lambda q: np.maximum(np.abs(F(q) - t * .5) - t * .5, np.abs(q[..., 1] - y - .02 * np.sin(q[..., 0] * 3)) - h); p.make('belt', grow(G, .012), ((-3, y - .4, -3), (3, y + .4, 3)), mat, .034)
    if buckle: w, n = p.onto(on, [[bx, y]], t + .03); c = w[0]; q = h * 1.35; raw_mesh('buckle', [tube(line([c + V(-q, -q, 0), c + V(q, -q, 0)], 6), .04, 8), tube(line([c + V(-q, q, 0), c + V(q, q, 0)], 6), .04, 8), tube(line([c + V(-q, -q, 0), c + V(-q, q, 0)], 6), .04, 8), tube(line([c + V(q, -q, 0), c + V(q, q, 0)], 6), .04, 8), tube(line([c + V(0, 0, .02), c + V(q, 0, .05)], 4), .025, 6)], buckle)
def rod(name, A, d, prof, mat): raw_mesh(name, [spun(prof, A, d)], mat)
def slab(c, a, b, n, h, r=.02): R = np.stack([unit(a), unit(b), unit(n)], 1); return boxy(c, h, r, R)

def tess():
    """Curious, clever, off on an adventure: pencil up, notebook in hand, satchel packed."""
    p = start(11, skin='#EDBC96'); c = cloth('coat', OCHRE * 1.08, 'wool', OCHRE * .66); th = plain('th', PARCH * .8, .8); lea = cloth('strap', WAL * 1.25, 'leather'); br = BRASS(); hc = p.H = V(.02, 9.32, .20); teal = PETROL * 1.75 + V(0, .012, .012)
    legs(p, 4.2, cloth('st', MID * .8, 'knit', MID * .5), .44, (.34, .28, .23), .6, spread=.18); shoes(p, cloth('boot', WAL * 1.15, 'leather'), plain('sole', (.02, .012, .008), .6), .62, boot=.72, lace=th, turnout=20)
    for x in (1, -1): p.make('sock', path([(x * .615, 1.24, -.03), (x * .60, 1.40, -.03)], .345, .05), ((x * .6 - .5, .8, -.6), (x * .6 + .5, 1.9, .6)), cloth('sock', PARCH * .7, 'knit'), .028)
    torso(p, 'coat', [(7.75, .42, .40, -.05), (7.35, 1.05, .68, -.04), (6.6, 1.06, .80, .02), (5.75, .92, .74, 0), (4.7, 1.34, 1.06, 0), (3.25, 1.92, 1.50, 0)], c, pleat=(5.5, 3.2, .10, 6)); belt(p, 'coat', 5.74, .16, lea, .07, br)
    for k in (1, -1):
        lapel(p, 'coat', k, 7.65, 1.0, 1.5, c, thread=th, t=.085); bt = plain('btn', OX * .9, .25); [p.button('coat', (k * .30, y), bt, .135, th) for y in (6.35, 5.12, 4.42)]
    p.patch('coat', [[.68, 4.95], [1.24, 5.0], [1.27, 4.72], [.68, 4.67]], c, .07); p.stitch('coat', [[.72, 4.72], [1.22, 4.77]], th, .13, .014, .075)
    p.stitch('coat', [[.02, 6.1], [0, 4.8], [.03, 3.45]], th); p.stitch('coat', [[-1.6, 3.50], [0, 3.45], [1.6, 3.50]], th, .19)
    # the satchel, slung from her left shoulder to her right hip
    strap(p, 'coat', (.80, -.60, .06), (0, 6.35, 0), .105, lea, .085, y=(4.75, 7.55)); R = turn((0, 1, 0), -24) @ turn((0, 0, 1), 5); b = V(-1.42, 4.42, .98); q = lambda *a: b + R @ V(*a); p.make('bag', boxy(b, (.60, .46, .24), .12, R), (b - 1, b + 1), lea, .024); p.make('flap', carve(boxy(q(0, .12, .07), (.63, .38, .245), .10, R), boxy(q(0, -.4, -.3), (2, 2, .3), .01, R), .02), (b - 1.1, b + 1.1), cloth('flap', WAL * 1.7, 'leather'), .022)
    raw_mesh('clasp', [tube(line([q(-.10, -.18, .33), q(.10, -.18, .33)], 4), .055, 8), tube(line([q(0, -.05, .33), q(0, -.32, .33)], 4), .035, 8)], br); raw_mesh('bagst', [tube(line([q(x + .06, -.21 if abs(x) < 2 else 0, .315), q(x + .13, -.21, .315)], 3), .014, 5) for x in np.arange(-.56, .44, .13) if abs(x + .1) > .14], th)
    p.arm('L', (.98, 7.26, -.02), (.52, 6.42, 1.30), c, 1.25, 1.22, (.9, -1, -.2), (.42, .36, .28), cuff=(c, .38, .36)); p.arm('R', (-.98, 7.26, -.02), (-1.62, 7.22, 1.02), c, 1.12, 1.10, (-.55, -1, .1), (.42, .36, .28), cuff=(c, .38, .36))
    bk = V(.10, 6.88, 1.50); a, b_ = unit((-.30, 1, .05)), unit((1, .30, -.12)); p.hand('L', d=(-.62, .62, .22), n=(-.12, .05, -1), curl=(8, 16, 10), size=1.06); n = unit(np.cross(b_, a)); bk = p.grips['L'][0] + V(-.16, .18, -.12); ox = cloth('bk', OX * 1.35, 'leather'); p.make('book', slab(bk, b_, a, n, (.50, .66, .13), .03), (bk - 1, bk + 1), ox, .022); p.make('pages', slab(bk + b_ * .03, b_, a, n, (.49, .625, .10), .01), (bk - 1, bk + 1), plain('pg', PARCH * .9, .8), .022)
    raw_mesh('corner', [tube(line([bk + b_ * .5 * x + a * (.66 - .2) * y + n * .135, bk + b_ * (.5 - .2) * x + a * .66 * y + n * .135], 4), .03, 6) for x, y in ((-1, 1), (1, 1))], br); raw_mesh('ribbon', [tube(line([bk + a * .62 + n * .02, bk + a * .80 + n * .10 + b_ * .05, bk + a * .70 + n * .22 + b_ * .12], 7), .028, 6)], plain('rib', teal, .7))
    g, u = p.hand('R', d=(.10, 1, .10), n=(.72, .05, .55), size=1.06, curl=(38, 62, 40), thumb=.25); d = unit(V(.26, 1, .10)); A = g + V(.02, -.10, .05) - d * .42; pc = plain('pcl', lin('#A8433C'), .35); rod('pc', A, d, [(0, 0), (.06, .01), (.065, .12)], plain('rub', lin('#C98C80'), .8), ); rod('pf', A, d, [(.075, .12), (.08, .13), (.08, .24), (.072, .25)], br); rod('pb', A, d, [(.070, .25), (.070, 1.28)], pc); rod('pw', A, d, [(.070, 1.28), (.028, 1.48)], plain('wd', PARCH * .75, .8)); rod('pl', A, d, [(.028, 1.48), (0, 1.56)], plain('ld', (.02, .02, .022), .4))
    p.head(hc, 9, 2, -6, w=1.0, jaw=.93, cheek=1.14, nose=(.74, .66, .45), nosew=.74, eye=.30, ex=.43, ey=.02, lid=.17, low=.085, brow=0, mouth=.30, smile=.16, smirk=.035, lip=.60, chin=.85, ear=.95, blush=.62, iris='#2F7F86', gaze=(-13, 5), freckle=46, lipc='#BC5A4E', neck=.36, ring=.12)
    y = yarn('hair', lin('#7A4524')); p.brows(y, .07, -.02, .052, cock=.055); p.yarnhair(y, -.84, .25, 60, wave=.045, curl=.05, out=1.16, n=48, back=-.92, r=.070)
    f = cloth('beret', teal, 'felt'); q = V(.16, 1.10, -.12); R = turn((0, 0, 1), -17) @ turn((1, 0, 0), -10); p.hthing('beret', grow(blend(ell(q + V(.16, .20, -.05), (1.60, .40, 1.50), R), ell(q + V(0, -.05, 0), (1.12, .25, 1.10), R), k=.2), lambda w: .035 * wob(w, 4, 9)), ((-1.9, .3, -2.0), (2.3, 2.2, 1.8)), f, .034); p.htubes('nub', [tube(line([q + V(.27, .54, -.05), q + V(.31, .74, -.07), q + V(.45, .86, -.05)], 6), .055, 8)], f, 0)
    pn = q + V(-.78, .10, 1.14); p.htubes('pin', [spun([(0, .05), (.10, .045), (.13, .01), (.12, -.02)], pn, (-.35, .1, 1)), ringt(pn, .13, (-.35, .1, 1), .02, 20)], br, 0)
    k_ = cloth('sc', teal * 1.05, 'knit', teal * .55); scarf(p, (0, 7.92, .02), .58, k_, .21); T = path(line([(.42, 7.72, .62), (.86, 7.25, .92), (1.06, 6.72, .98), (1.18, 6.22, 1.0)], 8), np.linspace(.15, .21, 8), .08); p.make('tail', grow(T, lambda w: .03 * wob(w, 7, 2)), ((.0, 5.8, .2), (1.7, 8.1, 1.5)), k_, .032); raw_mesh('fringe', [tube(line([(1.18 + x, 6.10, 1.0), (1.20 + x * 1.3, 5.92, 1.04), (1.19 + x * 1.5, 5.76, 1.02)], 5), .028, 6) for x in np.linspace(-.15, .15, 6)], k_); return p
def brine():
    """Forty years of weather: a chest like a door, a beard like a breaking wave."""
    p = start(12, skin='#CF8C66'); navy = MID * 1.05 + V(0, .003, .016); c = cloth('coat', navy, 'wool', navy * .5); th = plain('th', STORM * .8, .8); br = BRASS(); tr = cloth('tr', WAL * .75, 'tweed', WAL * .4); rub = cloth('boot', (.022, .020, .018), 'leather')
    legs(p, 4.0, tr, .62, (.60, .52, .48), 1.5, spread=.14); shoes(p, rub, plain('sole', (.05, .035, .022), .6), .76, L=.60, w=.40, boot=1.35, turnout=18)
    for x in (1, -1): R = turn((0, 1, 0), x * 18); at = V(x * .76, 1.80, -.03); raw_mesh('cuffb', [ringt(at + V(0, .06 * i, 0), .405 + .012 * i, (0, 1, 0), .045, 40) for i in (0, 1)], plain('rim', (.10, .075, .05), .55))
    torso(p, 'coat', [(8.75, .62, .60, -.05), (8.40, 1.55, .95, -.06), (7.95, 1.95, 1.15, 0), (7.3, 1.94, 1.30, .05), (6.3, 1.72, 1.34, .08), (5.0, 1.58, 1.22, .04), (3.75, 1.74, 1.32, .02)], c, 2.5, .045)
    for k in (1, -1):
        lapel(p, 'coat', k, 8.45, 1.30, 1.75, c, thread=th, t=.10); [p.button('coat', (k * .58, y), br, .175, dome=True) for y in (6.45, 5.62, 4.80)]; p.patch('coat', [[k * .78, 4.55], [k * 1.36, 4.62], [k * 1.38, 4.32], [k * .78, 4.22]][::k], c, .08); p.stitch('coat', [[k * .81, 4.28], [k * 1.34, 4.38]], th, .15, .015, .085)
    p.stitch('coat', [[.05, 6.6], [.05, 5], [.04, 3.9]], th, .2); p.stitch('coat', [[-1.4, 3.98], [0, 3.94], [1.4, 3.98]], th, .2); p.make('jumper', path([(0, 8.75, .28), (0, 9.05, .30)], .78, .1), ((-1.3, 7.8, -.8), (1.3, 10, 1.4)), cloth('jump', PARCH * .72, 'knit', PARCH * .5), .034)
    p.arm('L', (1.55, 7.86, 0), (1.00, 7.02, 1.85), c, 1.45, 1.40, (1, -1, -.3), (.56, .54, .42), cuff=(c, .52, .52)); p.arm('R', (-1.55, 7.86, 0), (-2.0, 5.25, .42), c, 1.40, 1.36, (-.5, 0, -1), (.56, .54, .42), cuff=(c, .52, .52))
    for s in 'LR':
        A = p.arms[s]; [raw_mesh('ring', [ringt(A['W'] - A['d'] * (.12 + .13 * i), .555 + .008 * i, A['d'], .030)], br) for i in range(3)]
    g, b = p.hand('L', d=(-.75, .42, .35), n=(-.25, .1, -1), size=1.36, fist=True); d = unit(V(.12, 1, .12)); A = g - d * .66; k = 1.12; P = lambda q: [(a * k, b_ * k) for a, b_ in q]; rod('sp1', A, d, P([(0, 0), (.10, 0), (.12, .03), (.12, .10), (.09, .13), (.10, .62)]), br); rod('sp2', A, d, P([(.13, .6), (.15, .62), (.15, 1.15), (.13, 1.17)]), cloth('grip', OX * .8, 'leather')); rod('sp3', A, d, P([(.17, 1.15), (.185, 1.17), (.185, 1.26), (.165, 1.28), (.17, 1.55), (.20, 1.57), (.20, 1.67), (.17, 1.68), (.16, 1.61), (0, 1.61)]), br)
    p.hand('R', d=(-.03, -1, .22), n=(.8, 0, -.5), size=1.36, curl=(26, 34, 22))
    p.head((0, 10.25, .32), -7, -5, 2, w=1.12, jaw=1.06, cheek=1.18, nose=(.95, 1.30, -.10), nosew=1.55, eye=.265, ex=.43, lid=.29, low=.20, slant=.20, brow=.40, mouth=.36, smile=.12, age=1.0, crow=1., blush=.95, nosec=.95, ear=1.25, iris='#3F7FA6', gaze=(-9, 1), neck=.55, my=-.72, ring=.30)
    y = yarn('beard', lin('#DAD4C6')); y2 = yarn('beard2', lin('#A9A79F')); p.brows(y, .06, -.10, .105, .92, bushy=9); r = np.random.RandomState(3); core = blend(ell((0, -1.05, .72), (.86, .62, .58)), ell((-.10, -1.75, .92), (.52, .62, .42)), k=.3); p.hthing('beardcore', core, ((-1.4, -2.7, -.2), (1.4, -.1, 1.8)), y2, .034, fz=.5); T, T2 = [], []
    # three tiers of locks, all swept to one side as if the wind had carved them
    for j, (m, L, z, w) in enumerate(((11, 1.75, .60, .20), (10, 1.45, .86, .20), (8, 1.05, 1.06, .185))):
        for i in range(m):
            f = 2 * (i + .5) / m - 1; a = f * (1.66 - .28 * j); y0 = -.52 - .22 * j - .28 * (1 - abs(f)) + (.30 if j == 0 else .08) * abs(f); A = V(math.sin(a) * (1.02 - .13 * j), y0, math.cos(a) * .80 + .18 + .10 * j); l = L * (1 - .42 * abs(f) ** 1.6) * r.uniform(.94, 1.06); sw = -.34 - .10 * j; o = V(math.sin(a) * .26, 0, .20 * math.cos(a) + .05)
            Q = [A * V(.93, 1, .93), A + o * .8 + V(0, -.26 * l, 0), A + o * .9 + V(-A[0] * .28 + sw * .35, -.62 * l, .06), A + o * .5 + V(-A[0] * .55 + sw * .95, -.95 * l, .10), A + o * .5 + V(-A[0] * .52 + sw * 1.55, -1.02 * l, .20)]; (T if (i + j) % 3 else T2).extend(lock(Q, w * r.uniform(.92, 1.1), seed=i))
    up, sm = .045 * p.K['open'], 1.25 * (p.K['smile'] - .12)     # you can't see his mouth, so the moustache does the talking
    for x in (1, -1):
        for i in range(3): T += lock([(x * .03, -.47 - .05 * i + up, 1.32 - .02 * i), (x * .34, -.50 - .07 * i + up + sm * .1, 1.36 - .02 * i), (x * .72, -.74 - .08 * i + up + sm * .8, 1.16), (x * 1.02, -.80 - .10 * i + sm * 1.2, .96), (x * (1.20 - .05 * i), -.60 - .12 * i + sm * 1.6, .92)], .135 - .015 * i, seed=i)
        for i in range(9): a = math.radians(70 + 108 * i / 8); q = V(math.sin(a) * 1.16 * x, .52, math.cos(a) * 1.10 - .1); T2 += lock([q * V(.92, 1.2, .92), q + V(.05 * x, -.26, 0), q * V(1.05, 1, 1.05) + V(0, -.70, 0), q * V(1.13, 1, 1.10) + V(.06 * x, -1.0 - .2 * r.rand(), 0)], .15, seed=i)
    p.htubes('beard', T, y, 1.); p.htubes('beard2', T2, y2, .6)
    f = cloth('cap', navy * 1.25, 'wool', navy * .6); R = turn((1, 0, 0), -15) @ turn((0, 0, 1), 4); q = V(0, .90, -.16); g_ = lambda *a: q + R @ V(*a); p.hthing('cap', grow(blend(ell(g_(0, .66, .06), (1.66, .25, 1.50), R), ell(g_(0, .50, .04), (1.36, .28, 1.30), R), keep(keep(cone(g_(0, -.05, 0), g_(0, .44, 0), 1.17, 1.20), R @ V(0, 1, 0), g_(0, 0, 0), .03), R @ V(0, -1, 0), g_(0, .60, 0), .05), k=.10), lambda w: .022 * wob(w, 5, 2)), ((-2.1, .2, -2.1), (2.1, 2.7, 2.2)), f, .034)
    p.htubes('piping', [tube([g_(1.65 * math.cos(t), .66, .06 + 1.49 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 80)], .035, 8)], cloth('pipe', navy * 2.2, 'felt'), 0); band = lambda w: np.maximum(np.abs(np.hypot(*(((w - q.astype(np.float32)) @ R.astype(np.float32))[..., [0, 2]]).transpose(3, 0, 1, 2)) - 1.225) - .03, np.abs(((w - q.astype(np.float32)) @ R.astype(np.float32))[..., 1] - .22) - .17) if w.ndim == 4 else np.maximum(np.abs(np.hypot(((w - q.astype(np.float32)) @ R.astype(np.float32))[..., 0], ((w - q.astype(np.float32)) @ R.astype(np.float32))[..., 2]) - 1.225) - .03, np.abs(((w - q.astype(np.float32)) @ R.astype(np.float32))[..., 1] - .22) - .17); p.hthing('band', band, ((-1.6, .2, -1.6), (1.6, 1.6, 1.7)), cloth('bandm', (.012, .012, .016), 'felt'), .026, fz=.3)
    k_ = cloth('peak', (.010, .010, .012), 'leather'); k_.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .22; D = ell(q + V(0, -.26, .50), (1.15, .95, 1.28), turn((1, 0, 0), 12)); p.hthing('peak', keep(keep(shell(D, .045), (0, 1, .55), q + V(0, .06, 1.0), .03), (0, -.10, 1), q + V(0, 0, .84), .03), ((-1.5, .0, .4), (1.5, 1.5, 2.3)), k_, .028); p.htubes('braid', rope([g_(1.27 * math.sin(t), .10, 1.27 * math.cos(t)) for t in np.linspace(-1.25, 1.25, 12)], .055, 90, 16), br, 0); [p.htubes('bb', [spun([(0, .05), (.07, .04), (.09, 0)], g_(1.26 * math.sin(t), .10, 1.26 * math.cos(t)), R @ V(math.sin(t), 0, math.cos(t)))], br, 0) for t in (-1.25, 1.25)]
    A = g_(0, .33, 1.33); k = 1.05; W = lambda x, y_, z=0: A + V(x, y_, z) * k; p.htubes('anchor', [tube(line([W(0, .16), W(0, -.17, .02)], 5), .045, 8), tube(line([W(-.10, .09), W(.10, .09)], 4), .038, 8), tube(line([W(-.17, -.03, -.03), W(-.11, -.16), W(0, -.19, .02), W(.11, -.16), W(.17, -.03, -.03)], 12), .045, 8), ringt(W(0, .21), .065, (0, 0, 1), .028, 14)], br, 0); return p
def odette():
    """Every doorway is a stage: hip out, arm flung wide, fur slipping off both elbows."""
    p = start(11, skin='#F2C9AA'); g = lin('#1C6A56'); c = cloth('gown', g, 'silk', g * .6); gl = cloth('glove', lin('#175243'), 'silk'); br = BRASS(); pr = plain('pearl', PARCH * .95, .16, spec=.8); old = built(); jade = plain('jade', lin('#1F8F6A'), .1, spec=.9)
    # the gown: cut on the bias, gathered at one hip, and running out into a train
    hip = V(.62, 5.12)
    def drape(F):
        def f(q):
            d = blend(F, ell((-1.25, .10, -.35), (1.22, .40, 1.25)), k=1.0)(q); u, v = q[..., 0] - hip[0], q[..., 1] - hip[1]; m = np.hypot(u, v); a = np.arctan2(v, u); return d - .060 * np.sin(a * 13 + .5 * np.sin(m * 1.4)) * np.exp(-m / 2.0) * np.clip(m / .5, 0, 1) * (q[..., 2] > -.2) * np.clip((5.6 - q[..., 1]) / .4, 0, 1)
        return f
    torso(p, 'gown', [(7.35, .92, .62, .04), (6.80, .99, .86, .17), (6.05, .72, .60, .03), (5.2, .95, .80, 0), (4.4, 1.02, .88, 0), (2.9, .82, .80, 0), (1.5, 1.10, .98, 0), (.10, 2.0, 1.52, -.04)], c, 2., .015, (2.9, .1, .15, 10), extra=drape)
    p.make('chest', blend(stack([(7.95, .46, .40, -.05), (7.62, .92, .54, -.02), (7.2, .92, .66, .03), (6.9, .8, .6, .08)]), ell((.96, 7.30, -.02), (.30, .34, .30)), ell((-.96, 7.30, -.02), (.30, .34, .30)), k=.2), ((-1.6, 6.7, -1.2), (1.6, 8.2, 1.2)), p.clay, .035, col=lambda q: np.broadcast_to(p.skin, (len(q), 3)))
    # beadwork: a rising sun on the bodice, scallops along the top, a jewel where the folds meet
    T = [p.onto('gown', [[x, 7.33 - .28 * abs(math.sin(3.1 * x / .92))]], .03)[0][0] for x in np.linspace(-.88, .88, 44)]; raw_mesh('bead', [tube(T, .030, 8)] + [ball(t, .045, 8) for t in T[::2]], br); base_ = V(0, 5.72)
    for i, a in enumerate(np.radians(np.linspace(-46, 46, 11))): L = 1.28 if i % 2 == 0 else .92; Q = [base_ + V(math.sin(a), math.cos(a)) * k for k in np.linspace(.26, L, 8)]; w = p.onto('gown', Q, .014)[0]; raw_mesh('ray', [tube(w, np.linspace(.012, .030, 8), 6), ball(w[-1], .055, 10)], br)
    raw_mesh('sun', [tube(p.onto('gown', [base_ + V(math.sin(a), math.cos(a)) * k for a in np.radians(np.linspace(-58, 58, 20))], .014)[0], .022, 6) for k in (.20, .27)], br)
    w, n = p.onto('gown', [hip], .05); w, n = w[0], n[0]; raw_mesh('clip', [spun([(0, .10), (.12, .09), (.19, .04), (.21, 0)], w, n, 24)], br); raw_mesh('clipj', [spun([(0, .17), (.07, .145), (.115, .08)], w, n, 20)], jade); raw_mesh('clipr', [tube([w + (turn(n, a) @ unit(np.cross(n, (0, 0, 1)) + 1e-3)) * k for k in (.20, .34)], [.030, .008], 6) for a in range(0, 360, 30)], br)
    for y, k in ((1.05, .0), (.72, .25)):
        q = [p.onto('gown', [[x, y - .10 * abs(math.sin((x + k) * 6.28 / .5))]], .015)[0][0] for x in np.linspace(-1.5, 1.55, 72)]; raw_mesh('hem', [tube(q, .020, 6)] + [ball(q[i], .036, 8) for i in range(0, 72, 3)], br)
    # arms bare to the elbow, then green satin gloves
    p.arm('L', (.98, 7.2, 0), (.46, 7.10, 1.32), gl, 1.20, 1.14, (1, -1.1, -.1), (.27, .24, .175), fold=.018, join=.015); p.arm('R', (-.98, 7.2, 0), (-1.86, 7.10, 1.02), gl, 1.02, 1.0, (-.35, -1, -.2), (.27, .24, .175), fold=.018, join=.015)
    for s in 'LR':
        A = p.arms[s]; u = unit(A['E'] - A['S']); a = A['S']; m = a + (A['E'] - a) * .52; F = keep(path([a, m, m + u * .15], (.29, .285, .28), .1), -u, m, .02); p.make('upper', F, (np.minimum(a, m) - .6, np.maximum(a, m) + .6), p.clay, .028, col=lambda q: np.broadcast_to(p.skin, (len(q), 3))); raw_mesh('gtop', [ringt(m + u * .02, .285, u, .032, 40)], gl); raw_mesh('cufflink', [ringt(A['W'] - A['d'] * .16, .215, A['d'], .034, 36), ringt(A['W'] - A['d'] * .27, .222, A['d'], .022, 36)], pr if s == 'L' else br)
    p.hand('L', d=(-.80, .42, .22), n=(-.05, .1, -1), curl=(6, 12, 8), glove=gl, spread=7); p.hand('R', d=(-.50, .80, .32), n=(.35, -.10, .93), curl=(4, 14, 20), glove=gl, spread=11, thumb=.2)
    # the stole
    P = line([(1.85, 3.35, .70), (1.88, 4.9, .62), (1.80, 6.0, .34), (1.15, 6.55, -.62), (0, 6.7, -.98), (-1.05, 6.62, -.72), (-1.68, 6.15, .05), (-1.92, 5.0, .34), (-1.86, 3.7, .42)], 30); t = np.linspace(0, 1, 30); F = path(P, .30 * (.55 + .45 * np.sin(np.clip(t * 1.0, .0, 1) * math.pi) ** .5) + .03, .1); fc = lin('#7A5230'); fur(p, 'stole', grow(F, lambda q: .05 * wob(q, 6, 3)), ((-2.7, 2.8, -1.7), (2.7, 7.4, 1.4)), (fc * .55, fc * 1.0, lin('#B98A55')), .30, 380000)
    # the face
    p.head((0, 9.22, .12), 10, -8, -7, w=.95, jaw=.88, long=1.0, cheek=1.10, nose=(.92, .78, .16), nosew=.72, eye=.31, ex=.43, lid=.42, low=.10, slant=.14, brow=0, mouth=.32, smile=.13, smirk=.02, lip=1.15, lipc='#9A1628', blush=.85, lidc='#4F8A80', iris='#3E7A4C', gaze=(4, 4), neck=.33, chin=.9, ring=.16)
    red = yarn('hair', lin('#A8351A')); red2 = yarn('hair2', lin('#C4552A')); p.brows(yarn('brow', lin('#7A2A14')), .13, .02, .030, 1.1); lashes(p, plain('lash', (.012, .008, .008), .5), .17); spot(p, (.40, -.70, 3), plain('mole', (.05, .02, .015), .5), .032)
    lockhair(p, (red, red2, red), -.72, .32, 50, 30, .135, wave=.125, wl=.60, curl=.26, out=1.10, back=-.80, side=.085)
    rib = [(lambda t_: ((t_[0] - V(0, 0, -.06)) * V(.985, 1, 1.02) + V(0, 0, -.06), t_[1]))(ringt(V(0, .52 + y_, -.06), 1.245 - .022 * j, (0, 1, .13), .06, 60)) for j, y_ in enumerate((0, .085, .17))]; p.htubes('band', rib, cloth('bandm', ANT, 'velvet'), .1); p.htubes('bandb', [ball(V(1.24 * math.sin(a) * .985, .605 - .13 * math.cos(a) * 1.24, 1.265 * math.cos(a) - .06), .045, 8) for a in np.radians(np.arange(-70, 60, 9))], pr, 0)
    q = V(1.0, .64, .76); p.htubes('gem', [spun([(0, .10), (.14, .08), (.22, 0), (.14, -.04)], q, (.75, .1, .65))] + [tube([q + V(.75, .1, .65) * .04 + (turn((.75, .1, .65), a) @ unit((.65, 0, -.75))) * k for k in (.2, .33)], [.030, .008], 6) for a in range(0, 360, 36)], br, 0); p.htubes('gem2', [spun([(0, .16), (.08, .13), (.12, .05)], q, (.75, .1, .65))], jade, 0)
    fe = yarn('fe', PARCH * .95); r = np.random.RandomState(2)
    for tip, bend, L0 in ((V(.30, 2.25, -.75), V(.42, 1.35, -.30), .44), (V(.95, 1.85, -.95), V(.55, 1.15, -.40), .36)):
        S = line([q, q + V(.14, .6, -.1), q + bend, q + tip], 44); T = [tube(S, np.linspace(.035, .012, 44), 6)]
        for i in range(3, 44):
            for x in (1, -1):
                for k in range(3): L = L0 * math.sin(math.pi * min(1, (i + 3) / 46)) ** .6 + .05; d = unit(V(x * .85, .62, r.uniform(-.25, .25))); T.append(tube(line([S[i], S[i] + d * L * .6, S[i] + d * L + V(x * .05, -.26 * L, 0)], 5), [.015, .013, .011, .008, .004], 4))
        p.htubes('feather', T, fe, .06)
    drops(p, pr, .10); N = p.onto('chest', [[.62 * math.sin(t), 7.72 - .52 * (math.cos(t * .5)) ** 2 * 1.4 + .3] for t in np.linspace(-2.2, 2.2, 30)], .05)[0]; raw_mesh('pearls', [ball(t, .062) for t in N], pr)
    pose(p, old, x=[(0, 0), (.3, 0), (3, .10), (5, .30), (6.4, .10), (7.6, -.06), (9.2, -.20), (12, -.34)], roll=[(0, 0), (1.5, 0), (5, -4), (6.4, 1), (7.4, 5), (8.4, 2), (12, 2)], twist=[(0, 0), (3, 0), (5, -8), (7.2, 9), (8.5, 5), (12, 5)], z=[(0, 0), (5, .06), (7.4, -.10), (9.4, .02), (12, .02)]); return p
def ball(c, r, n=12): return spun([(r * math.sin(a), r * math.cos(a)) for a in np.linspace(.05, math.pi - .05, 8)], c, n=n)
def drops(p, mat, L=.0):
    T = []
    for x in (1, -1): e = V(x * 1.06 * p.K['w'], -.52 + p.K['eary'], -.02); T += [ball(e, .07), ball(e - V(0, .17 + L, 0), .10)] + ([tube([e, e - V(0, .17 + L, 0)], .016, 6)] if L else [])
    p.htubes('ear', T, mat, 0)
def quill():
    """Six feet of tweed bent over a specimen box, with a moth in his hair that he hasn't noticed."""
    p = start(13, skin='#8E5B3C'); t = lin('#75512A'); c = cloth('suit', t, 'tweed', t * .40, .8); th = plain('th', ANT * .8, .8); br = BRASS(); v = cloth('vest', lin('#5C6B35'), 'knit', lin('#3A4522')); must = cloth('sock', OCHRE * .95, 'knit', OCHRE * .5); s = cloth('shirt', PARCH * .9, 'linen', size=.6); el = cloth('elbow', WAL * 1.5, 'leather'); old = built()
    wa, wb, wc, wd = plain('w1', lin('#CDB88A'), .85, spec=.1), plain('w2', lin('#B06A3A'), .85, spec=.1), plain('wbody', lin('#5A3F28'), .9, spec=.1), plain('w4', lin('#2C1A1A'), .8, spec=.1); luna = plain('luna', lin('#A9C79A'), .8, spec=.15)
    # trousers that stopped growing before he did
    trousers(p, 5.3, c, ((.62, .10), (.52, .34)), .42, ((0, .45), (.5, .335), (1, .285)), 1.25, .055, .045, .16, turnup=c); shoes(p, cloth('shoe', WAL * 1.05, 'leather'), plain('sole', (.015, .01, .008), .6), L=.62, w=.30, lace=th, at=((.62, .10, 4), (.52, .34, 0)))
    for x, z in ((.62, .10), (-.52, .34)): p.make('sock', grow(path([(x, .48, z - .03), (x, 1.45, z - .03)], (.215, .225), .05), lambda q: .02 * wob(q * V(1, 3, 1).astype(np.float32), 4, 2)), ((x - .5, .3, z - .6), (x + .5, 1.7, z + .6)), must, .026)
    torso(p, 'jacket', [(9.05, .42, .42, -.05), (8.62, 1.02, .68, -.04), (7.6, .98, .76, .02), (6.5, .88, .72, .02), (5.4, 1.06, .84, 0), (4.35, 1.20, .94, 0)], c, 2.35, .028)
    p.patch('jacket', [[-.34, 9.0], [.34, 9.0], [.50, 7.6], [0, 6.6], [-.50, 7.6]], s, .02); p.patch('jacket', [[-.46, 7.85], [0, 7.12], [.46, 7.85], [.40, 6.9], [.05, 6.05], [-.05, 6.05], [-.40, 6.9]], v, .045); [p.button('jacket', (0, y), br, .062, dome=True, off=.05) for y in (6.95, 6.68, 6.42)]
    for k in (1, -1):
        lapel(p, 'jacket', k, 8.75, .84, 2.60, c, thread=th, t=.085); p.patch('jacket', [[k * .42, 5.50], [k * 1.0, 5.58], [k * 1.02, 5.28], [k * .42, 5.20]][::k], c, .075); p.stitch('jacket', [[k * .46, 5.26], [k * .98, 5.34]], th, .13, .013, .08); p.patch('jacket', [[k * .44, 5.18], [k * .99, 5.26], [k * .98, 4.60], [k * .50, 4.52]][::k], c, .045)
    p.button('jacket', (0, 5.92), plain('b', WAL * .7, .3), .13, th); p.stitch('jacket', [[.02, 5.72], [.10, 5.1], [.30, 4.45]], th); p.stitch('jacket', [[-1.0, 4.52], [0, 4.44], [1.0, 4.52]], th, .19)
    p.patch('jacket', [[.50, 7.52], [.80, 7.60], [.80, 7.42], [.50, 7.34]], c, .07); q0 = p.onto('jacket', [[.56, 7.45], [.65, 7.50], [.74, 7.53]], .09)[0]; raw_mesh('pens', [tube([q, q + V(.02, .36, -.02)], .034, 8) for q in q0[:2]], plain('pen', OX * 1.2, .25)); raw_mesh('nibs', [ball(q + V(.02, .37, -.02), .036, 8) for q in q0[:2]] + [tube([q0[2], q0[2] + V(.02, .30, -.02)], .022, 7)], br)
    p.patch('jacket', [[.42, 5.95], [.62, 5.70], [.35, 5.62]], c, .03)
    # the bow tie is a moth too, if you look twice
    w = V(0, 9.0, .54); bw = cloth('bow', OX * 1.7, 'silk', OX); G = [ell(w + V(x * .33, .06, 0), (.33, .19, .085), turn((0, 0, 1), x * 20)) for x in (1, -1)] + [ell(w + V(x * .24, -.14, -.01), (.20, .15, .08), turn((0, 0, 1), -x * 28)) for x in (1, -1)]; p.make('bow', blend(*G, ell(w + V(0, 0, .05), (.09, .13, .10)), k=.06), (w - 1, w + 1), bw, .02); raw_mesh('bowspot', [spun([(0, .012), (.055, .008), (.062, -.02)], w + V(x * .40, .10, .085), (x * .1, .1, 1), 16) for x in (1, -1)], plain('bs', PARCH * .9, .8))
    p.make('neck', stack([(8.75, .42, .40, -.02), (9.35, .40, .38, -.02)]), ((-.8, 8.5, -.8), (.8, 9.6, .8)), s, .03)
    p.arm('L', (.98, 8.5, 0), (.86, 6.62, 1.50), c, 1.36, 1.32, (1, -.8, -.5), (.35, .31, .25), cuff=(s, .265, .22), fold=.025, join=.015); p.arm('R', (-.98, 8.5, 0), (-1.42, 6.72, 1.30), c, 1.36, 1.32, (-1, -.7, -.5), (.35, .31, .25), cuff=(s, .265, .22), fold=.025, join=.015)
    for k in 'LR': A = p.arms[k]; F = p.S['sleeve' + k]; o = unit(A['E'] - (A['S'] + A['W']) / 2); e = A['E'] + o * .24; p.make('patch', lambda q, F=F, e=e: np.maximum(F(q) - .035, ell(e, (.30, .34, .30))(q)), (e - .6, e + .6), el, .024)
    # the specimen box
    p.hand('L', d=(-.66, .52, .10), n=(-.05, .10, -1), curl=(10, 22, 18), size=1.08); a, b, n = unit((-.06, 1, -.22)), unit((1, .06, 0)), None; n = unit(np.cross(b, a)); bx = p.grips['L'][0] + V(-.52, .52, -.14); wd_ = wood('case', (.13, .05, .018)); p.make('case', carve(slab(bx, b, a, n, (.84, .62, .15), .03), slab(bx + n * .10, b, a, n, (.75, .53, .10), .01), .01), (bx - 1.3, bx + 1.3), wd_, .020); p.make('cork', slab(bx + n * .01, b, a, n, (.76, .54, .03), .005), (bx - 1.2, bx + 1.2), plain('cork', PARCH * .80, .9), .022)
    for i, (x, y, z, m) in enumerate(((-.38, .13, .36, (wa, wb)), (.36, .15, .34, (luna, luna)), (-.44, -.34, .20, (wb, wa)))): moth(bx + b * x + a * y + n * .05, n, a, z, *m, wc, wd)
    raw_mesh('hinge', [spun([(0, .05), (.05, .04), (.06, 0)], bx + a * .62 + b * x + n * .02, a, 12) for x in (-.5, .5)], br)
    # and the glass
    g, bb = p.hand('R', d=(.18, .72, .50), n=(.62, .1, -.62), size=1.08, fist=True); d = unit(V(-.30, 1, .10)); A = g - d * .50; rod('h', A, d, [(0, 0), (.08, .02), (.10, .1), (.075, .35), (.095, .72), (.06, .78)], wood('hw')); rod('h2', A, d, [(.06, .76), (.07, .8), (.045, .84), (.045, 1.02)], br); C = A + d * 1.56; f_ = (-.12, -.05, 1); raw_mesh('rim', [ringt(C, .55, f_, .055, 48), ringt(C + V(0, 0, .04), .50, f_, .022, 48)], br); raw_mesh('lens', [spun([(0, .05), (.3, .035), (.52, 0)], C, f_, 40)], plain('glass', (.55, .75, .78), .04, spec=1, alpha=.20))
    p.head((0, 10.78, .26), 7, 6, 5, w=.93, jaw=.82, long=1.10, cheek=.98, nose=(1.15, 1.05, -.05), nosew=1.0, eye=.31, ex=.42, lid=.24, low=.14, brow=.35, mouth=.33, smile=.10, lip=.8, lipc='#8E4C40', blush=.30, blushc=(1.1, .60, .50), iris='#7A4E24', gaze=(3, -2), neck=.33, age=.3, ear=1.15, ring=.18, hairc='#0D0806', hairline=lambda q: np.minimum(np.where(q[:, 2] > .15, q[:, 1] - .74, np.where(np.abs(q[:, 0]) > .72, q[:, 1] - .28 - .4 * q[:, 2], q[:, 1] + .7)), 1.35 + q[:, 1]))
    p.brows(yarn('br', lin('#120B08')), .16, .06, .060, 1.0, cock=.03, bushy=5); r = np.random.RandomState(5); T, T2 = [], []; k = 0
    D = r.normal(size=(1700, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; D = D[D[:, 1] > -.42]; Q_ = [onto(p.F, [d * 2.2 + V(0, .2, -.1)], -d)[0] for d in D[:900]]; N_ = grad(p.F, np.array(Q_))
    for q, n in zip(Q_, N_):      # springs, standing highest where he runs his hands through them
        if k >= 330: break
        y0 = .84 if q[2] > .25 else (.10 if abs(q[0]) > .62 and q[2] > -.25 else -.75)
        if q[1] < y0 or (abs(q[0]) > .8 and q[1] < .38 and -.45 < q[2] < .2): continue
        u = unit(np.cross(n, r.normal(size=3))); vv = np.cross(n, u); R0 = r.uniform(.080, .135); up_ = max(0, n[1]); a = np.linspace(0, 2 * math.pi * 2.1, 22); H = .20 + .46 * up_ * r.uniform(.5, 1.1); (T if k % 4 else T2).append(tube(np.array([q + n * (.04 + H * i / 21) + V(.10, .0, -.04) * up_ * i / 21 + R0 * (1 - .3 * i / 21) * (u * math.cos(w_) + vv * math.sin(w_)) for i, w_ in enumerate(a)]), np.linspace(.050, .036, 22), 6)); k += 1
    p.htubes('curls', T, yarn('hair', lin('#1A110C')), .5); p.htubes('curls2', T2, yarn('hair2', lin('#33211A')), .2); specs(p, br, .40, .042)
    moth(V(-.62, 1.50, .72), (-.25, .55, 1), (-.3, 1, -.3), .40, luna, luna, plain('mb', PARCH * .7, .9), wd, p.place, .30); q, n = p.onto('jacket', [[-.56, 7.72]], .14); moth(q[0], n[0], (.15, 1, 0), .26, wb, wa, wc, wd)
    pose(p, old, x=[(0, 0), (.4, 0), (5, -.10), (7, -.04), (9, .08), (14, .12)], z=[(0, 0), (4.5, -.06), (7, .02), (8.8, .22), (10.8, .42), (14, .60)], roll=[(0, 0), (4, 0), (5.3, 2), (8.5, -3), (14, -2)], twist=[(0, 0), (4, 0), (8.5, 6), (14, 6)]); return p
def specs(p, mat, r, k=.04, dy=0):
    ex, ey, ez = p.eye; z = p.fz + .20; T = [ringt(V(x * (ex + .02), ey + dy, z), r, (x * .10, 0, 1), k, 44) for x in (1, -1)]; T.append(tube(line([(-ex + r - .02, ey + dy + .08, z + .02), (0, ey + dy + .15, z + .09), (ex - r + .02, ey + dy + .08, z + .02)], 9), k * .9, 8)); T += [tube(line([(x * (ex + r), ey + dy + .05, z - .02), (x * 1.0 * p.K['w'], ey + dy + .07, .35), (x * 1.04 * p.K['w'], ey + dy + .05, -.1)], 9), k * .8, 8) for x in (1, -1)]; p.htubes('specs', T, mat, 0)
    g = plain('lens', (.02, .03, .03), .03, spec=1, alpha=.05); p.htubes('lens', [spun([(0, .04), (r * .6, .028), (r, 0)], V(x * (ex + .02), ey + dy, z), (x * .1, 0, 1), 36) for x in (1, -1)], g, 0)
def clasp(p, y, z, x=.42, skin=None, size=1., glove=None):
    """Hands folded one over the other in front."""
    p.hand('R', d=(1, -.12, .10), n=(0, -.10, -1), curl=(14, 26, 16), size=size, glove=glove); p.hand('L', d=(-1, -.16, .12), n=(0, -.05, -1), curl=(18, 34, 20), size=size, glove=glove)
def pottle():
    """Fists on hips and sleeves rolled: supper is at eight, and nobody is late twice."""
    p = start(10, skin='#EBB48E'); bl = lin('#4A7290'); c = cloth('dress', bl, 'linen', bl * .55, .7); ap = cloth('apron', PARCH * .95, 'linen', PARCH * .74, .7); th = plain('th', lin('#9A4B4B'), .8); wh = plain('btn', PARCH, .35); br = BRASS(); st = cloth('stock', WAL * .9, 'knit', WAL * .5); red = plain('stripe', lin('#A4443C'), .85, spec=.1); old = built(); wo = wood('spoon', (.30, .13, .045))
    at = ((.80, .10, 22), (.74, .02, 20)); shoes(p, cloth('boot', (.030, .020, .015), 'leather'), plain('sole', (.012, .010, .009), .6), h=.6, w=.35, boot=.5, lace=plain('lc', WAL * .8, .7), at=at)
    for s, (x, z, _) in zip((1, -1), at): p.make('stock', path([(s * x, .9, z - .03), (s * (x - .05), 2.0, z - .03)], .34, .05), ((s * x - .6, .7, -.7), (s * x + .6, 2.2, .8)), st, .032)
    torso(p, 'dress', [(7.0, .50, .48, -.05), (6.6, 1.36, .94, -.03), (5.85, 1.56, 1.34, .16), (4.95, 1.40, 1.22, .08), (3.9, 1.86, 1.62, .04), (2.6, 2.08, 1.86, 0), (1.35, 2.22, 2.02, 0)], c, 2.05, .025, (4.7, 1.35, .10, 14)); p.stitch('dress', [[-1.8, 1.62], [0, 1.52], [1.8, 1.62]], th, .2, .016)
    # the apron: bib, band, two pockets, and a frill of tucks at the hem
    p.patch('dress', [[-.76, 6.38], [.76, 6.38], [.84, 5.1], [1.30, 4.80], [1.70, 2.05], [1.42, 1.82], [-1.42, 1.82], [-1.70, 2.05], [-1.30, 4.80], [-.84, 5.1]], ap, .06, r=.02); belt(p, 'dress', 4.95, .15, ap, .10); [p.stitch('dress', [[-1.55, y], [0, y - .10], [1.55, y]], th, .19, .016, .06) for y in (2.22, 2.40)]; p.stitch('dress', [[-.66, 6.26], [.66, 6.26]], th, .15, .016, .06)
    for k in (1, -1): p.patch('dress', [[k * .52, 6.95], [k * .84, 6.80], [k * .74, 6.30], [k * .46, 6.30]][::k], ap, .075); p.button('dress', (k * .60, 6.18), wh, .10, th, off=.07); p.patch('dress', [[k * .06, 6.98], [k * .46, 7.04], [k * .62, 6.74], [k * .42, 6.52], [k * .08, 6.74]][::k], ap, .10); p.patch('dress', [[k * .50, 4.05], [k * 1.24, 4.0], [k * 1.24, 3.05], [k * 1.10, 2.95], [k * .66, 2.98], [k * .52, 3.10]][::k], ap, .11); p.stitch('dress', [[k * .56, 3.90], [k * 1.18, 3.86]], th, .13, .015, .11)
    [p.button('dress', (0, y), wh, .075, off=.02) for y in (6.68, 6.50)]
    # a wooden spoon and a whisk stand ready in one pocket; a tea towel over the shoulder
    a = p.onto('dress', [[-.98, 3.95]], .12)[0][0]; d = unit(V(-.16, 1, .02)); rod('spoon', a - d * .3, d, [(.045, 0), (.042, .95), (.06, 1.1)], wo); p.make('bowl', ell(a + d * 1.06, (.20, .30, .09), turn((0, 0, 1), 9)), (a + d * 1.06 - .5, a + d * 1.06 + .5), wo, .022); a = p.onto('dress', [[-.74, 3.95]], .13)[0][0]; d = unit(V(.05, 1, .04)); rod('wh', a - d * .3, d, [(.05, 0), (.05, .62), (.03, .66)], wo); raw_mesh('wires', [tube(line([a + d * .34, a + d * .62 + (turn(d, q) @ V(1, 0, 0)) * .17, a + d * .98, a + d * .62 - (turn(d, q) @ V(1, 0, 0)) * .17, a + d * .34], 18), .012, 5) for q in (0, 45, 90, 135)], metal('steel', (.45, .46, .46), .3))
    p.patch('dress', [[.62, 6.98], [1.16, 6.86], [1.30, 6.2], [1.32, 5.35], [.70, 5.28], [.64, 6.2]], ap, .14, r=.03); [p.patch('dress', [[.665, y], [1.315, y + .02], [1.315, y - .09], [.665, y - .11]], red, .152, r=.008) for y in (5.82, 5.62)]
    keycord(p, 'dress', (.42, 4.98), (1.02, 4.98), (.80, 4.52), br)
    for s, k in (('L', 1), ('R', -1)): barearm(p, s, (k * 1.30, 6.32, 0), (k * 1.44, 4.92, .72), c, 1.22, 1.18, (k * 1.5, .15, -.45), (.52, .47, .30, .27, .22), .24, ap, .045)
    p.hand('L', d=(-.62, -.48, .42), n=(-.55, .10, -1), size=1.12, fist=True); p.hand('R', d=(.62, -.48, .42), n=(.55, .10, -1), size=1.12, fist=True)
    p.head((0, 8.18, .24), -7, -6, 5, w=1.10, jaw=1.16, long=.92, cheek=1.44, nose=(.75, .90, .22), nosew=1.15, eye=.27, ex=.42, ey=.08, lid=.26, low=.26, brow=.35, mouth=.42, smile=.17, smirk=.03, lip=.7, chin=1.05, blush=1.0, nosec=.7, iris='#4A7896', gaze=(8, 3), age=.75, crow=.8, neck=.48, lipc='#B25A52', ring=.14)
    y, y2 = yarn('hair', lin('#A09C96')), yarn('hair2', lin('#7F7C79')); p.brows(y2, .07, -.05, .060, .95, bushy=4); p.updo(y, lambda a: np.interp(a, [0, 40, 75, 100, 180], [.76, .66, .30, -.05, -.65]), (.05, 1.52, -.34), kr=.52, puff=.12); r = np.random.RandomState(4); T = []
    for x in (1, -1):      # wisps the steam has pulled loose
        for i in range(4): q = V(x * (1.02 - .06 * i), .30 - .06 * i, .34 + .10 * i); T += lock([q, q + V(x * .16, -.14, .08), q + V(x * .10, -.42, .10), q + V(x * (.24 + .04 * i), -.58 - .08 * r.rand(), .16)], .045, 3, .8, 14, i)
    p.htubes('wisps', T, y, .15)
    pose(p, old, x=[(0, 0), (.4, 0), (4.9, .12), (6.6, -.02), (8.2, -.06), (11, -.06)], roll=[(0, 0), (2, 0), (4.9, -2), (6.5, 3), (8, 1), (11, 1)], z=[(0, 0), (4.9, .04), (6.6, -.10), (8.2, -.06), (11, -.10)], twist=[(0, 0), (3, 0), (6.5, -5), (11, -4)]); return p

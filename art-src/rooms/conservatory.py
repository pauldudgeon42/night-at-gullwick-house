"""The conservatory, second dressing. A domed bay swells out into the storm behind the fountain, and the garden has long since moved indoors.
   Moonlight through wet glass, limestone and green bronze, terracotta furred with moss, and leaves of every shape between us and the windows."""
from things import *
from dress import *
import cv2
TERRA = (.40, .165, .080)
def terra(x, y, z=0, r=.16, h=.24, seed=0, c=TERRA, tilt=0):
    """A thrown pot, never quite round, with a thick rim, a bloom of lime and moss creeping up from the wet."""
    R = np.random.RandomState(seed); m = plaster(tuple(np.array(c) * R.uniform(.78, 1.12)), .88, .5, 7, .3); s = R.uniform(.95, 1.05); turn(x, y, z, [(0, 0), (r * .66, 0), (r * .70, .01), (r * .93, h * .76), (r * 1.10, h * .76), (r * 1.13, h * .80), (r * 1.12, h * .97), (r * 1.06, h), (r * .95, h), (r * .90, h * .86), (0, h * .86)], m, 34, s, tilt=(tilt, 0)); return z + h * .86
def fern(x, y, z, L=.55, n=14, seed=0, c=(.045, .16, .04), up=.55):
    """Fronds with proper leaflets, uncurling at the tips."""
    R = np.random.RandomState(seed); m = leaf(c); co, fv = [], []
    for i in range(n):
        a = 6.283 * i / n + R.uniform(-.25, .25); l = L * R.uniform(.75, 1.1); u = up * R.uniform(.7, 1.25); d = np.array([math.cos(a), math.sin(a), 0]); s = np.array([-d[1], d[0], 0]); P = [np.array([x, y, z]) + d * l * t + np.array([0, 0, l * (u * 1.9 * t - (u + .55) * 1.35 * t * t)]) for t in np.linspace(0, 1, 18)]; rod(P[::3] + [P[-1]], [.005, .0015], m, 5, 12)
        for k in range(2, 18):
            t = k / 17; w = l * .24 * math.sin(math.pi * min(1, .12 + t * .92)) + .004; T_ = P[k] - P[k - 1]; T_ /= np.linalg.norm(T_)
            for e in (-1, 1): j = len(co); o = s * e; co += [P[k] - T_ * .012, P[k] + o * w * .55 + T_ * w * .10 - T_ * .010 + (0, 0, .012), P[k] + o * w + T_ * w * .42 - (0, 0, w * .25), P[k] + o * w * .5 + T_ * (w * .22 + .010)]; fv.append([j, j + 1, j + 2, j + 3])
    mesh(co, fv, m, sharp=180)
def monstera(x, y, z, h=1.1, n=8, seed=0, c=(.022, .105, .045), k=1.0, face=-1):
    """Great split leaves on long stalks."""
    R = np.random.RandomState(seed); m = leaf(c); half = [(0, 0), (.20, -.13), (.42, -.06), (.50, .10), (.26, .14), (.55, .24), (.54, .42), (.27, .33), (.50, .56), (.42, .70), (.22, .50), (.32, .82), (.18, .95), (0, 1.12)]
    for i in range(n):
        a = -math.pi / 2 + (i / max(1, n - 1) - .5) * 3.6 + R.uniform(-.2, .2); q = h * R.uniform(.22, .55); top = np.array([x + math.cos(a) * q, y + math.sin(a) * q * .8, z + h * R.uniform(.50, 1.05)]); rod([(x + R.uniform(-.03, .03), y, z), (x + math.cos(a) * q * .35, y + math.sin(a) * q * .3, z + (top[2] - z) * .7), tuple(top)], [.011, .006], m, 7, 14); s = R.uniform(.26, .40) * k; roll = R.uniform(-.5, .5) + (math.cos(a) * .7)
        U = np.array([math.sin(roll), -.45, -math.cos(roll) * .8]); U /= np.linalg.norm(U); N = np.array([.15 * R.uniform(-1, 1), -1, .45]); V_ = np.cross(U, N); V_ /= np.linalg.norm(V_); N = np.cross(V_, U)
        for e in (-1, 1): co = [top + s * (V_ * e * p + U * (q_ - .06) + N * (.16 * p * p * 2 - .10 * q_ * q_)) for p, q_ in half]; mid = [top + s * (U * (t - .06) - N * .10 * t * t) for t in (.18, .5, .85)]; pts = co + mid; f = [[0, 1, 14], [1, 2, 14], [2, 3, 4], [2, 4, 14], [14, 4, 7], [4, 5, 6], [4, 6, 7], [14, 7, 15], [7, 8, 9], [7, 9, 10], [7, 10, 15], [15, 10, 16], [10, 11, 12], [10, 12, 16], [16, 12, 13]]; mesh(pts, f if e < 0 else [q[::-1] for q in f], m, sharp=180, solid=.002)
def banana(x, y, z, h=2.4, n=6, seed=0, c=(.045, .15, .045), skip=()):
    """Tall torn paddles that go right up into the dome. `skip` leaves some out, so none hangs in front of the orchids."""
    R = np.random.RandomState(seed); m = leaf(c); st = plaster((.12, .16, .06), .7, .5, 6); rod([(x, y, z), (x + .02, y, z + h * .38)], [.075, .045], st, 12)
    for i in range(n):
        a = 6.283 * i / n + R.uniform(-.3, .3); l = h * R.uniform(.5, .72); d = np.array([math.cos(a), math.sin(a) * .7, 0]); s = np.array([-d[1], d[0], 0]) / np.linalg.norm(d); P = [np.array([x, y, z + h * .34]) + d * l * (.10 * t + .75 * t ** 1.7) + np.array([0, 0, l * (1.25 * t - .62 * t ** 2.6)]) for t in np.linspace(0, 1, 26)]; i in skip or rod([tuple(p) for p in P[::3]], [.022, .004], m, 7, 18); co, fv = [], []
        for e in (-1, 1):
            k = 6
            while k < 25:
                g = min(25, k + R.randint(1, 5)); w = lambda q: .20 * h / 2.4 * math.sin(math.pi * min(1, (q - 5) / 20.5)) ** .55; dr = R.uniform(.05, .4); j = len(co); co += [P[k], P[k] + s * e * w(k) - (0, 0, w(k) * dr), P[g] + s * e * w(g - .3) - (0, 0, w(g) * dr), P[g]]; fv.append([j, j + 1, j + 2, j + 3]); k = g
        if i not in skip: mesh(co, fv, m, sharp=180)
def swords(x, y, z, h=.6, n=11, seed=0, c=(.06, .14, .055), spread=.25, w=.030):
    """Stiff upright blades: mother-in-law's tongue, or an agave when spread wide."""
    R = np.random.RandomState(seed); m = leaf(c); e_ = leaf((.30, .30, .10))
    for i in range(n): a = R.uniform(0, 6.283); l = h * R.uniform(.6, 1.05); d = np.array([math.cos(a), math.sin(a), 0]); s = np.array([-d[1], d[0], 0]); b = np.array([x, y, z]) + d * .03; g = [[b + d * l * spread * t * (1.4 if spread > .5 else t) + np.array([0, 0, l * t * (1 - spread * .35 * t)]) + s * q * w * (1.15 - t ** 2.5) + d * .010 * q * q for q in (-1, 0, 1)] for t in np.linspace(0, 1, 7)]; sheet(g, m, .004, 1)
def trail(x, y, z, L=.7, n=7, seed=0, c=(.055, .15, .06), r=.16, lf=.030):
    """Ivy spilling over the edge of a pot or a basket."""
    R = np.random.RandomState(seed); m = leaf(c); co, fv = [], []
    for i in range(n):
        a = 6.283 * i / n + R.uniform(-.3, .3); l = L * R.uniform(.4, 1.1); d = np.array([math.cos(a), math.sin(a), 0]); P = smoothline([(x, y, z), tuple(np.array([x, y, z + .03]) + d * r), tuple(np.array([x, y, z - l * .5]) + d * r * 1.25), tuple(np.array([x + R.uniform(-.05, .05), y, z - l]) + d * r * 1.1)], 24); rod(P, .003, m, 5)
        for k in range(3, 24): b = R.uniform(0, 6.283); f = lf * R.uniform(.7, 1.3); u = np.array([math.cos(b), -.5, -.55]); u /= np.linalg.norm(u); v = np.cross(u, (0, 1, .2)); v /= np.linalg.norm(v); j = len(co); p = np.array(P[k]); co += [p, p + u * f * .3 + v * f * .75, p + u * f * .7 + v * f * .4, p + u * f * 1.4, p + u * f * .7 - v * f * .4, p + u * f * .3 - v * f * .75]; fv.append([j, j + 1, j + 2, j + 3, j + 4, j + 5])
    mesh(co, fv, m, sharp=180)
def hanging(x, y, z, seed=0, drop=1.2, k=1.0, kind='trail'):
    i = iron((.08, .10, .085), .6); terra(x, y, z, .15 * k, .17 * k, seed); [rod([(x + .15 * k * math.cos(a), y + .15 * k * math.sin(a), z + .17 * k), (x, y, z + .62 * k)], .004, i, 5) for a in (.6, 2.7, 4.8)]; rod([(x, y, z + .62 * k), (x, y, z + 2.5)], .005, i, 5); (trail(x, y, z + .17 * k, drop, 10, seed, r=.17 * k), fern(x, y, z + .16 * k, .34 * k, 10, seed, up=.5)) if kind == 'trail' else fern(x, y, z + .16 * k, .52 * k, 16, seed, (.06, .18, .05), .35)
def wetglass(name='wetglass', w=900, h=1300, seed=8):
    """Condensation: a bloom of breath at the bottom of each pane, and the tracks where it has run."""
    r = np.random.RandomState(seed); a = np.zeros((h, w), np.float32); a += np.linspace(.0, .42, h)[:, None] * (.5 + T.noise(h, w, 170, seed, 5)); 
    for _ in range(230): x, y, L = r.randint(4, w - 4), r.randint(0, h - 60), r.randint(60, 420); xs = x + np.cumsum(r.normal(0, .35, L)); [a.__setitem__((slice(min(h - 1, y + k), min(h, y + k + 1)), slice(max(0, int(xs[k]) - 1), int(xs[k]) + 2)), .06) for k in range(L) if y + k < h]; cv2.circle(a, (int(xs[-1]), min(h - 1, y + L)), r.randint(2, 5), .75, -1)
    for _ in range(1500): cv2.circle(a, (r.randint(w), r.randint(h)), r.randint(1, 3), float(r.uniform(.3, .7)), -1)
    p = T.path(name); Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(p); return p
def misted():
    m = clean(material('misted', (.60, .74, .76), .35, spec=.6)); n, l, p = kit._nodes(m); i = n.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(wetglass(), check_existing=True); i.image.colorspace_settings.name = 'Non-Color'; q = n.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; q.inputs[1].default_value = .34; l.new(i.outputs['Color'], q.inputs[0]); l.new(q.outputs[0], p.inputs['Alpha']); return m
def soft(o): o.data.spread = SPREAD[0]; o.visible_camera = False      # hung close to the ironwork: a full spread would end in a hard line across it
SPREAD = [1.7]
def conservatory(v):
    world((.05, .10, .12), .56); b = brass(.36); st = v['state']; ir = worn('verdigris2', (.21, .33, .28), .55, .5, (.11, .062, .030)); br = plaster((.17, .165, .135), .85, .55, 5, .4); lime = plaster((.40, .385, .31), .62, .5, 5, .3); k = 4.0
    fl = chequer((.255, .245, .195), (.175, .185, .150), .46, .34, .75, 'flagstones', 8); mesh([[-k, -9.4, 0], [k, -9.4, 0], [k, 1.7, 0], [-k, 1.7, 0]], [[0, 1, 2, 3]], fl, uv=[(0, 0), (8, 0), (8, 11.1), (0, 11.1)])
    # ---- the storm garden, well back from the glass, so the panes slide across it
    g = T.garden('garden2', panes=False, moon=(.505, .335), msize=.046); GY = 3.4; W, z0, z1 = 6.4, -.25, 5.45; mesh([[-W, GY, z0], [W, GY, z0], [W, GY, z1], [-W, GY, z1]], [[0, 1, 2, 3]], clean(paper(g, .5, emit=1.0)), uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); side = clean(paper(g, .5, emit=.42)); [mesh([[s * k, -9.4, .72], [s * k, .02, .72], [s * k, .02, 4.6], [s * k, -9.4, 4.6]], [[0, 1, 2, 3]], side, uv=[(0, 0), (1.1, 0), (1.1, 1), (0, 1)]) for s in (-1, 1)]
    for x_, h_, s_ in ((-3.0, 1.6, 3), (-2.1, 1.1, 5), (2.3, 1.4, 6), (3.3, 1.8, 7), (.9, .8, 9), (-.9, .9, 10)): broad(x_, 2.5, .2, h_, 9, s_, (.012, .045, .028), .30)
    # ---- dwarf walls and the bay
    BX, BR = -.05, 1.62; A = np.radians([180, 144, 108, 72, 36, 0]); Q = [(BX + BR * math.cos(a), .95 * BR * math.sin(a)) for a in A]; cap = lime; mo = paper(T.mosaic('mosaic'), .45)
    for a, c in ((-k, Q[0][0]), (Q[-1][0], k)): box((a + c) / 2, -.07, 0, c - a, .16, .70, br, .01); box((a + c) / 2, -.10, .70, c - a, .24, .05, cap, .012); mesh([[a, -.155, .42], [c, -.155, .42], [c, -.155, .62], [a, -.155, .62]], [[0, 1, 2, 3]], mo, uv=[(a * .75, 0), (c * .75, 0), (c * .75, 1), (a * .75, 1)])
    for p, q in zip(Q[:-1], Q[1:]):
        L = math.dist(p, q); a = math.degrees(math.atan2(q[1] - p[1], q[0] - p[0]))
        with group(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0), a): box(0, 0, 0, L + .06, .16, .70, br, .01); box(0, -.02, .70, L + .10, .24, .05, cap, .012); [rod([(L * (u - .5), 0, .74), (L * (u - .5), 0, 2.42)], .012, ir, 6) for u in (.25, .5, .75)]; [box(0, 0, z, L, .04, .024, ir, .004) for z in (1.28, 1.84)]; box(0, 0, 2.40, L + .04, .09, .09, ir, .010)
    [box(s * (k - .06), -4.7, 0, .14, 9.4, .74, br, 0) for s in (-1, 1)]
    for x_, y_ in Q: rod([(x_, y_, .74), (x_, y_, 2.45)], .034, ir, 10); rod([(BX + (x_ - BX) * math.cos(t), y_ * math.cos(t), 2.45 + 1.22 * math.sin(t)) for t in np.linspace(0, math.pi / 2, 18)], .024, ir, 8)
    for t in np.radians((26, 52)): c = math.cos(t); P = [(BX + BR * c * math.cos(a), .95 * BR * c * math.sin(a), 2.45 + 1.22 * math.sin(t)) for a in np.linspace(0, math.pi, 26)]; rod(P, .013, ir, 6)
    ball(BX, 0, 3.69, .06, b, n=16); rod([(BX, 0, 3.7), (BX, 0, 4.0)], [.02, .004], b, 8)
    # ---- the great arch the bay opens from, and the glazed walls either side
    rod([(BX + BR * math.cos(a), -.06, 2.45 + 1.30 * math.sin(a)) for a in np.linspace(0, math.pi, 46)], .060, ir, 10); rod([(BX + BR * 1.07 * math.cos(a), -.08, 2.45 + 1.40 * math.sin(a)) for a in np.linspace(0, math.pi, 46)], .016, b, 8); [(box(BX + s * BR, -.07, 0, .15, .15, 2.45, ir, .014), turn(BX + s * BR, -.07, 2.42, [(0, 0), (.09, 0), (.13, .06), (.13, .10), (0, .10)], b, 16)) for s in (-1, 1)]
    [box(x_, -.03, .74, .030 if i % 3 else .07, .07, 3.9, ir, .006) for i, x_ in enumerate(list(np.linspace(-4, BX - BR, 6)[:-1]) + list(np.linspace(4, BX + BR, 6)[:-1]))]
    for z in (1.42, 2.10, 2.78, 3.46): [box((a + c) / 2, -.03, z, c - a, .06, .026, ir, .005) for a, c in ((-k, BX - BR), (BX + BR, k))]
    mi = misted(); [mesh([[a, .03, .75], [c, .03, .75], [c, .03, 3.9], [a, .03, 3.9]], [[0, 1, 2, 3]], mi, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]) for a, c in ((-k, BX - BR), (BX + BR, k))]; [mesh([[p[0], p[1] - .02, .75], [q[0], q[1] - .02, .75], [q[0], q[1] - .02, 2.4], [p[0], p[1] - .02, 2.4]], [[0, 1, 2, 3]], mi, uv=[(.2 * i, .1), (.2 * i + .2, .1), (.2 * i + .2, .7), (.2 * i, .7)]) for i, (p, q) in enumerate(zip(Q[:-1], Q[1:]))]
    [rod([(4.0 * math.cos(a), y, 1.55 + 3.0 * math.sin(a)) for a in np.linspace(0, math.pi, 50)], .055, ir, 8) for y in (-1.7, -3.4)]; rod([(3.97 * math.cos(a), -.12, 1.55 + 3.0 * math.sin(a)) for a in np.linspace(0, math.pi, 50)], .045, ir, 8).visible_shadow = False; [rod([(4.0 * math.cos(a), -.12, 1.55 + 3.0 * math.sin(a)), (4.0 * math.cos(a), -9, 1.55 + 3.0 * math.sin(a))], .026, ir, 8) for a in np.radians((18, 36, 54, 126, 144, 162))]; [rod([(s * 3.9, y, 0), (s * 3.9, y, 1.6)], .06, ir, 8) for s in (-1, 1) for y in (-.12, -1.7, -3.4)]
    moonlight((-1.6, 1.5, .9, 3.6), 128, (.38, .70, .86), (-.2, -3.2, 0), shaft=0, bolt_=8); soft(light('AREA', (-3.0, -.3, 3.2), (-2.4, -2.6, 0), 34, (.38, .70, .84), 1.2)); soft(light('AREA', (3.0, -.3, 3.2), (2.4, -2.6, 0), 34, (.38, .70, .84), 1.2)); o = light('SPOT', (.7, -.5, 4.3), (-.05, -1.4, .7), 340, (.55, .80, .95), .10, 40, blend=.5); o.visible_camera = o.visible_glossy = False
    shaft([(-.8, 0, 3.4), (.4, 0, 3.4), (.9, -2.4, 0), (-1.2, -2.0, 0)], (.46, .74, .86), .26); SKIES.append([(-4, 0, .8), (4, 0, .8), (4, 0, 4), (-4, 0, 4)])
    with spot('fountain'): fountain(-.05, -1.25)
    # ---- potting bench on the left, orchids on their shelf over it
    w = wood((.21, .135, .078), 'x', .8, dark=.45); wz = wood((.18, .115, .066), 'z', .8, dark=.45); bx, by = -2.86, -.55; box(bx, by, .74, 1.72, .56, .05, w, .010); [box(bx + s * .78, by + q, 0, .07, .07, .74, wz, .006) for s in (-1, 1) for q in (-.22, .22)]; box(bx, by, .22, 1.6, .5, .035, w, .006); [box(bx + s * .82, by + .20, .78, .05, .05, .62, wz, .004) for s in (-1, 1)]; box(bx, by + .14, 1.36, 1.78, .26, .035, w, .006)
    with spot('count'): [orchid(bx - .735 + .245 * i, by + .10, 1.396, .98, i, ((.62, .08, .34), (.60, .20, .46), (.48, .05, .26))[i % 3]) for i in range(v['n'])]
    pane(bx + .70, by - .0, 1.275, .22, .085, paper(T.label('sing', 'Do not sing', (206, 196, 160), (40, 60, 40), 'to them', 340, 130), .8))
    with spot('potting'): [flowerpot(bx - .62 + q, by + p, .79, r, h, n=n) for q, p, r, h, n in ((0, -.08, .075, .14, 4), (.20, .04, .085, .15, 2), (.38, -.10, .06, .11, 5), (.58, .05, .08, .15, 1))]; flowerpot(bx + .02, by - .20, .79, .055, .10, tip=70)
    ball(bx + .42, by - .02, .80, .13, plaster((.05, .032, .02), .95, .5, 12, .5), (1.4, 1, .45), 20); rod([(bx + .34, by - .10, .86), (bx + .50, by - .16, .86)], .011, wood((.3, .12, .05), 'x'), 8); slab([(bx + .50, .845), (bx + .60, .84), (bx + .64, .858), (bx + .60, .874), (bx + .50, .872)], by - .165, .006, steel(), .001); [terra(bx - .55 + .28 * i, by - .05, .255, .10, .17 + .02 * (i % 3), i) for i in range(5)]; turn(bx + .66, by, .79, [(0, 0), (.07, 0), (.075, .16), (.07, .2), (0, .19)], cloth((.24, .19, .12), 'linen'), 20); swords(bx + .27, by - .05, .43, .22, 8, 4, (.09, .16, .07)); fern(bx - .27, by - .10, .42, .20, 9, 6)
    [rod([(bx - .70 + .1 * i, by + .24, 1.33), (bx - .70 + .1 * i, by + .22, 1.10)], [.006, .010], m, 8) for i, m in enumerate((wood((.3, .15, .06), 'z'), steel(), wood((.22, .05, .04), 'z')))]
    # ---- the bench, the lilies and the can
    with spot('bench'): ironbench(2.62, -1.02, st)
    if st == 'passed':
        with spot('bench2'): prints([(1.0, -3.4), (1.7, -2.6), (2.1, -1.9)], c=(.62, .44, .05), a=.7, z=.008); prints([(2.3, -1.9), (2.1, -2.7), (1.5, -3.6)], c=(.62, .44, .05), a=.7, z=.008)
    terra(3.62, -.60, 0, .27, .34, 3); nightlily(3.60, -.60, .30, 1.42, 7, 3, -1.05); nightlily(3.66, -.52, .30, 1.0, 3, 6, .22)
    with spot('door'): wateringcan(1.36, -1.42, 0, .95, 14)
    # ---- the garden indoors: tall at the back, broad in the middle, trailing overhead
    z = terra(-1.98, -.26, 0, .24, .32, 11); banana(-1.98, -.26, z, 2.5, 7, 4, skip=(3, 4, 5)); z = terra(1.86, -.24, 0, .22, .30, 12); monstera(1.86, -.24, z, 1.35, 9, 5, k=1.15); z = terra(1.62, -1.02, 0, .17, .22, 13); fern(1.62, -1.02, z, .42, 15, 3)
    z = terra(-1.56, -.62, 0, .16, .22, 14); swords(-1.56, -.62, z, .62, 13, 3); z = terra(-1.24, -.34, 0, .13, .17, 15); fern(-1.24, -.34, z, .34, 13, 8, (.07, .19, .045)); z = terra(1.22, -.40, 0, .13, .19, 16); swords(1.22, -.40, z, .40, 16, 9, (.10, .19, .12), 1.0, .040)
    [(terra(BX + q, .62, .0, .20, .60, 20 + i), (fern, monstera, fern)[i](BX + q, .62, .50, (.55, .9, .55)[i], (15, 7, 15)[i], 30 + i)) for i, q in enumerate((-.86, .02, .90))]; [trail(BX + q, .92, .80, .5, 6, 40 + i, r=.12) for i, q in enumerate((-.6, .55))]
    with spot('gerald'): snail(-1.72, -1.05)
    with spot('gnome'): gnome(-2.42, -1.72)
    with spot('fern'): palm(-3.78, -2.55, 0, 1.5, 13, 9, pot=plaster(TERRA, .85, .5, 6), c=(.03, .115, .045))
    z = terra(-3.20, -2.35, 0, .14, .18, 18); trail(-3.20, -2.35, z + .03, .16, 8, 5, r=.16); fern(-3.20, -2.35, z, .26, 11, 18); z = terra(3.86, -2.55, 0, .24, .34, 17); monstera(3.80, -2.55, z, 1.25, 9, 12, (.03, .115, .045), 1.05); z = terra(3.30, -2.30, 0, .13, .17, 19); swords(3.30, -2.30, z, .36, 14, 12, (.09, .17, .10), 1.0, .036)
    hanging(-1.02, -2.30, 2.72, 3, .7, .9); hanging(1.35, -2.2, 2.66, 5, .5, .95, 'fern'); hanging(.45, -.3, 2.80, 7, .5, .7) if False else None
    vine([(-3.4, -.2, 3.5), (-2.9, -.25, 3.0), (-2.6, -.2, 2.5), (-2.7, -.2, 2.0)], 44, 1); vine([(-4.0, -.3, 2.6), (-3.6, -.2, 3.2), (-2.4, -.15, 3.6), (-1.5, -.15, 3.7)], 90, 2, 1.1); vine([(4.0, -.3, 2.4), (3.5, -.2, 3.1), (2.6, -.15, 3.5), (1.4, -.15, 3.75)], 90, 3, 1.1); vine([(1.60, -.18, 3.2), (1.64, -.2, 2.6), (1.54, -.2, 2.0), (1.62, -.2, 1.5)], 50, 4); vine([(-1.70, -.2, .7), (-1.64, -.2, 1.4), (-1.74, -.2, 2.0), (-1.60, -.2, 2.9)], 56, 5)
    with spot('lanternl'): decolantern(-2.45, -1.55, 2.32, 78, 1.05, circuit='lamp')
    with spot('lanternr'): decolantern(2.72, -1.55, 2.42, 74, 1.05, circuit='buzz')
    # ---- close to us: a cane chair somebody has made a nest in, and leaves right against the lens
    cn = plaster((.34, .23, .12), .7, .35, 14); cx, cy = 2.28, -4.75; [rod([(cx + .36 * math.cos(a), cy + .33 * math.sin(a), 0), (cx + .30 * math.cos(a), cy + .28 * math.sin(a), .40)], .020, cn, 8) for a in (.8, 2.35, 3.9, 5.5)]; turn(cx, cy, .38, [(0, 0), (.36, 0), (.37, .02), (.36, .04), (0, .04)], cn, 30); B = [(cx + .42 * math.cos(a), cy + .38 * math.sin(a), .42) for a in np.radians(np.linspace(150, 395, 26))]; hB = [.30 + .46 * math.sin(math.pi * i / 25) ** .8 for i in range(26)]
    [rod([p, (p[0] + (p[0] - cx) * .14, p[1] + (p[1] - cy) * .14, p[2] + h)], .008, cn, 6) for p, h in zip(B, hB)]; rod([(p[0] + (p[0] - cx) * .14, p[1] + (p[1] - cy) * .14, p[2] + h) for p, h in zip(B, hB)], .024, cn, 9); [rod([(p[0] + (p[0] - cx) * .14 * t, p[1] + (p[1] - cy) * .14 * t, p[2] + h * t) for p, h in zip(B, hB)], .007, cn, 6) for t in (.3, .55, .78)]; cushion(cx, cy + .02, .42, .56, .52, .14, cloth((.42, .17, .16), 'velvet'), 10)
    z = terra(-2.02, -4.98, 0, .20, .28, 21); fern(-2.02, -4.98, z, .62, 16, 21, (.030, .10, .035), .6)
    puddle(.95, -2.4, .7, .24, 2); puddle(-1.6, -2.7, .55, .18, 7); puddle(.1, -2.45, .6, .16, 9); leaves(-.9, -2.5, 1.2, 22, 3); CLOSE[0] or leaves(2.0, -2.8, 1.1, 18, 5); fills(84, 74); cobweb(-3.82, -.2, 1.33, .28, seed=2); wear(.45); weather(.24, .66, .55, (.10, .13, .07))

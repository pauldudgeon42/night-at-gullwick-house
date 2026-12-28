"""The boathouse, second dressing. Silvered boards, tarred rope and wet stone, with the harbour itself built beyond the doors:
   a carved sea, rocks, a pier with its lamps swinging, and the lighthouse standing on real ground at the end of it."""
from things import *
from dress import *
SEA = -.42
def swell(x, y, t=0):
    """The height of the sea: long rollers further out, a slop of ripples indoors."""
    far = np.clip((y - .2) / 5, 0, 1); a = .05 + .30 * far + .012 * np.maximum(0, y - 8); u = y * .92 + x * .20 + .9 * np.sin(x * .32) + .35 * np.sin(x * 1.1 + y * .3); s = np.sin(u); v = np.sin(x * 1.7 - y * .8 + 1.3 * np.sin(y * .7)); f = np.sin(x * 5.1 + y * 3.3 + 2 * np.sin(x * 1.3)); return SEA + a * (.62 * (1 - 2 * np.abs(np.sin(u * .5 + .4)) ** .75) + .22 * v + .10 * f)
def seamat():
    """Carved and painted: near black in the troughs, bottle green up the face, chalk rubbed along the crests."""
    m = clean(material('carvedsea', (.02, .06, .07), .16, spec=.8)); n, l, p = kit._nodes(m); at = n.new('ShaderNodeVertexColor'); at.layer_name = 'crest'; ns = n.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 6; ns.inputs['Detail'].default_value = 6; tc = n.new('ShaderNodeTexCoord'); l.new(tc.outputs['Object'], ns.inputs['Vector']); mx = n.new('ShaderNodeMath'); mx.operation = 'MULTIPLY_ADD'; mx.inputs[1].default_value = .34; l.new(ns.outputs['Fac'], mx.inputs[0]); l.new(at.outputs['Color'], mx.inputs[2]); r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[0].color = .22, (.006, .022, .030, 1); e[1].position, e[1].color = 1.0, (.62, .72, .70, 1)
    for q, c in ((.55, (.018, .085, .095, 1)), (.82, (.05, .19, .19, 1)), (.93, (.16, .33, .32, 1))): z = e.new(q); z.color = c
    l.new(mx.outputs[0], r.inputs[0]); l.new(r.outputs[0], p.inputs['Base Color']); return m
def sea():
    ys = np.concatenate([np.linspace(-2.2, 1, 40)[:-1], np.geomspace(1, 58, 190)]); g = []
    for y in ys: w = 2.7 if y < 0 else 2.7 + y * .56; g.append([(w * q, y, float(swell(w * q, y))) for q in np.linspace(-1, 1, 200)])
    o = sheet(g, seamat(), 0, 0); me = o.data; P = np.array(g).reshape(-1, 3); a = .05 + .30 * np.clip((P[:, 1] - .2) / 5, 0, 1) + .012 * np.maximum(0, P[:, 1] - 8); c = np.clip(.42 + (P[:, 2] - SEA) / a * .55, 0, 1) * np.where(P[:, 1] < .3, .62, 1); q = me.color_attributes.new('crest', 'FLOAT_COLOR', 'POINT'); q.data.foreach_set('color', np.repeat(c[:, None], 4, 1).astype(np.float32).ravel()); return o
def rock(x, y, z, r, seed=0, s=(1, 1, .7), c=(.075, .080, .078), foam=True):
    R = np.random.RandomState(seed); m = plaster(c, .80, .6, 3.2 / r * .4, .8); d = R.normal(size=(9, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; k = R.uniform(.60, .95, 9); n, M = 34, 20; co = []
    for i in range(M + 1):
        for j in range(n): t, f = math.pi * i / M, 6.283 * j / n; u = np.array([math.sin(t) * math.cos(f), math.sin(t) * math.sin(f), math.cos(t)]); q = min([1.0] + [kk / max(1e-3, float(u @ dd)) for dd, kk in zip(d, k) if u @ dd > .05]); q *= 1 + .05 * math.sin(9 * u[0] + 7 * u[2] + seed) + .04 * math.sin(17 * u[1] + 13 * u[2]); co.append((x + u[0] * q * r * s[0], y + u[1] * q * r * s[1], z + u[2] * q * r * s[2]))
    mesh(co, [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(M) for j in range(n)], m, sharp=28)
    if foam: w = clean(material('foam', (.52, .60, .58), .9)); [ball(x + r * s[0] * 1.0 * math.cos(a) + R.normal() * .05 * r, y - r * s[1] * .75 * abs(math.sin(a)), float(swell(x, y)) + .05 * r + R.uniform(0, .10) * r, R.uniform(.05, .13) * r, w, (1.7, 1, .55), 8) for a in np.linspace(.1, 3.04, 24)]
def lighthouse(x, y, z, H=2.1):
    """White paint on dressed stone, two red bands, an iron gallery and the lamp itself."""
    wh = plaster((.50, .51, .46), .72, .35, 3, .3); rd = plaster((.27, .050, .040), .65, .35, 3, .3); i = iron((.05, .06, .065), .5); r = lambda t: .30 - .12 * t
    B = [(0, .26, wh), (.26, .44, rd), (.44, .66, wh), (.66, .82, rd), (.82, 1, wh)]; [turn(x, y, z + H * a, [(r(a), 0), (r((a + b_) / 2), H * (b_ - a) / 2), (r(b_), H * (b_ - a))], m, 40) for a, b_, m in B]; turn(x, y, z + H, [(0, 0), (.28, 0), (.30, .04), (.28, .07), (0, .07)], i, 32); [rod([(x + .28 * math.cos(a), y + .28 * math.sin(a), z + H + .06), (x + .28 * math.cos(a), y + .28 * math.sin(a), z + H + .22)], .006, i, 5) for a in np.linspace(0, 6.283, 17)[:-1]]; [rod([(x + .28 * math.cos(a), y + .28 * math.sin(a), z + H + q) for a in np.linspace(0, 6.283, 34)], .006, i, 5) for q in (.14, .22)]
    with lit('beam'): turn(x, y, z + H + .08, [(0, 0), (.10, 0), (.12, .12), (.10, .26), (0, .26)], glow((1, .88, .58), 14), 24)
    turn(x, y, z + H + .06, [(.13, 0), (.13, .02), (0, .02)], glow((1, .72, .36), 1.2), 24); [rod([(x + .155 * math.cos(a), y + .155 * math.sin(a), z + H + .07), (x + .155 * math.cos(a), y + .155 * math.sin(a), z + H + .36)], .008, i, 5) for a in np.linspace(0, 6.283, 9)[:-1]]; turn(x, y, z + H + .35, [(0, 0), (.21, 0), (.17, .07), (.07, .17), (.02, .20), (.02, .27), (0, .28)], rd, 28)
    [box(x - .02, y - r(t) - .0, z + H * t, .055, .05, .10, glow((1, .60, .24), 2.2), .004) for t in (.17, .53)]; box(x - .06, y - r(0) - .01, z, .13, .06, .24, paint((.05, .10, .10), .6), .006); return z + H + .21
def cottage(x, y, z, k=1.0):
    s = plaster((.42, .42, .37), .8, .4, 4, .4); r = plaster((.10, .115, .12), .8, .5, 9, .6); box(x, y, z, .62 * k, .42 * k, .30 * k, s, .01); slab([(-.26 * k, z + .30 * k), (.26 * k, z + .30 * k), (0, z + .54 * k)], x, .70 * k, r, .006, 'yz'); [mesh([(x - .35 * k, y - .26 * k, z + .30 * k), (x + .35 * k, y - .26 * k, z + .30 * k), (x + .35 * k, y, z + .55 * k), (x - .35 * k, y, z + .55 * k)], [[0, 1, 2, 3]], r)]; box(x + .20 * k, y, z + .44 * k, .10 * k, .10 * k, .22 * k, s, .004); [box(x + q * k, y - .215 * k, z + .11 * k, .09 * k, .012, .10 * k, glow((1, .60, .24), 5), 0) for q in (-.17, .15)]; box(x, y - .212 * k, z, .09 * k, .012, .19 * k, paint((.06, .13, .14), .6), 0)
def rowboat(x, y, z, L=1.3, rot=0, c=(.10, .17, .17), roll=5):
    """A clinker dinghy, riding low."""
    m = worn('dinghy', c, .6, .7, (.16, .11, .07)); w = wood((.20, .13, .075), 'x', .7)
    with group((x, y, z), rot) as e:
        e.rotation_euler = (math.radians(roll), math.radians(-3), math.radians(rot)); n = 22; W = lambda t: .27 * (math.sin(math.pi * min(1, .12 + .88 * (1 - abs(2 * t - .85) ** 2.2))) if False else (1 - abs(2 * t - .9) ** 2.6) ** .6 if abs(2 * t - .9) < 1 else 0); g = []
        for i in range(n + 1): t = i / n; ww = max(.012, W(t)); sh = .30 + .16 * (2 * t - 1) ** 2 + .06 * t; g.append([(L * (t - .5), ww * math.sin(a), sh - (sh - .02 - .10 * (2 * t - 1) ** 4) * math.cos(a) ** .8) for a in np.linspace(-math.pi / 2, math.pi / 2, 17)])
        sheet(g, m, .018, 0); [rod([(L * (i / n - .5), s * max(.012, W(i / n)), .30 + .16 * (2 * i / n - 1) ** 2 + .06 * i / n + .005) for i in range(n + 1)], .014, w, 7) for s in (-1, 1)]; [box(L * q, 0, .22, .11, .46, .020, w, .003) for q in (-.18, .12)]; [rod([(-.40, .10 * s, .30), (.42, .16 * s, .34)], .010, w, 6) for s in (-1, 1)]
def pier(x0, x1, y, z, n=6, w=.7, seed=0):
    """Planks on tarred legs, and a line of lamps the wind will not leave alone."""
    t = wood((.12, .10, .085), 'x', .85, dark=.5); p_ = wood((.075, .062, .052), 'z', .85, dark=.5); R = np.random.RandomState(seed); L = x1 - x0; N = int(abs(L) / .17); [box(x0 + L * (i + .5) / N, y, z + R.uniform(-.008, .008), abs(L) / N * .86, w, .035, wood((.12, .10, .085), 'y', .85, dark=.5), .004, R.uniform(-1.5, 1.5)) for i in range(N)]; [box((x0 + x1) / 2, y + s * w * .4, z - .08, abs(L), .06, .08, t, .005) for s in (-1, 1)]
    X = np.linspace(x0, x1, n); [rod([(q, y + s * w * .46, SEA - .6), (q + R.uniform(-.03, .03), y + s * w * .46, z + (.95 if s > 0 else .16))], [.050, .042], p_, 10) for q in X for s in (-1, 1)]; [rod([(X[i] + (X[i + 1] - X[i]) * u, y + w * .46, z + .92 - .20 * 4 * u * (1 - u)) for u in np.linspace(0, 1, 12)], .006, paint((.02, .02, .02), .8), 5) for i in range(n - 1)]
    for i in range(n - 1):
        for u in (.2, .5, .8): ball(X[i] + (X[i + 1] - X[i]) * u, y + w * .46, z + .885 - .20 * 4 * u * (1 - u), .026, glow((1, .60, .24), 9), (1, 1, 1.25), 10)
    [rod([(q, y - w * .46, z + .13), ((q + X[i + 1]) / 2, y - w * .47, z - .02), (X[i + 1], y - w * .46, z + .13)], .016, cloth((.30, .23, .13), 'tweed'), 7, 10) for i, q in enumerate(X[:-1])]
def net(P, rows=12, cols=18, sag=.12, r=.0035, seed=0, c=(.20, .17, .11)):
    """Fishing net slung between four corners (top left, top right, bottom right, bottom left)."""
    P = np.array(P, float); R = np.random.RandomState(seed); m = cloth(c, 'tweed'); ph = R.uniform(0, 6, 4); f = lambda u, v: tuple((P[0] * (1 - u) + P[1] * u) * (1 - v) + (P[3] * (1 - u) + P[2] * u) * v + np.array([.03 * math.sin(7 * v + ph[0]), .05 * math.sin(6 * u + 4 * v + ph[1]), -sag * 4 * u * (1 - u) * (.4 + .6 * v) + .02 * math.sin(9 * u + ph[2])]))
    n = cols + rows
    for s in (0, 1):
        for i in range(-rows, cols + 1, 1):
            Q = [((i + j) / cols, j / rows) for j in range(rows + 1) if 0 <= (i + j) / cols <= 1]; len(Q) > 1 and rod([f(u if s == 0 else 1 - u, v) for u, v in Q], r, m, 4)
    rod([f(u, 0) for u in np.linspace(0, 1, 24)], .012, cloth((.32, .25, .14), 'tweed'), 7); rod([f(u, 1) for u in np.linspace(0, 1, 24)], .010, cloth((.32, .25, .14), 'tweed'), 7)
def buoy(x, y, z, h=.34, c=(.34, .06, .035), seed=0):
    """A painted float with a bleached band."""
    w = wood((.18, .12, .07), 'z', .7); m = worn('buoy%d' % seed, c, .55, .7, (.26, .19, .12)); b = worn('buoyb%d' % seed, (.46, .43, .34), .6, .6, (.26, .19, .12)); r = h * .22; turn(x, y, z, [(0, 0), (r * .5, .01), (r, h * .18), (r, h * .38)], m, 22); turn(x, y, z + h * .38, [(r * 1.004, 0), (r * 1.004, h * .20)], b, 22); turn(x, y, z + h * .58, [(r, 0), (r * .92, h * .08), (r * .35, h * .22), (0, h * .23)], m, 22); rod([(x, y, z - .10), (x, y, z + h * 1.05)], .010, w, 8); rod([(x, y, z + h * 1.02), (x + .01, y + .02, z + h * 1.4)], .006, cloth((.34, .27, .15), 'tweed'), 5)
def boathouse(v):
    world((.05, .08, .11), .50); b = brass(.36); st = v['state']; ow = 2.05; pl = T.planks('boatwall2', (92, 100, 96), 8, 4.6, .21, 15, damp=((-2.6, .7, 1.8), (3.8, .7, 2.0)), paintc=(62, 98, 106)); wl = oldwall(pl, rough=.86, spec=.18, bump=.9); tb = wood((.205, .175, .140), 'x', .85, dark=.55); tz = wood((.205, .175, .140), 'z', .85, dark=.55); rp = cloth((.36, .27, .14), 'tweed')
    # ---- the wall, with the sea door cut out of it
    O = [(-ow, -.8), (-ow, 2.36), (-1.55, 2.36), (-1.55, 2.72), (-1.0, 2.72), (-1.0, 3.0), (1.0, 3.0), (1.0, 2.72), (1.55, 2.72), (1.55, 2.36), (ow, 2.36), (ow, -.8)]; co, fv, uv = [], [], []
    for a, c, e, f in ((-4, -ow, -.8, 4.6), (ow, 4, -.8, 4.6), (-ow, -1.55, 2.36, 4.6), (1.55, ow, 2.36, 4.6), (-1.55, -1.0, 2.72, 4.6), (1.0, 1.55, 2.72, 4.6), (-1.0, 1.0, 3.0, 4.6)): j = len(co); co += [(a, 0, e), (c, 0, e), (c, 0, f), (a, 0, f)]; uv += [((x_ + 4), max(0, z_)) for x_, z_ in ((a, e), (c, e), (c, f), (a, f))]; fv.append([j, j + 1, j + 2, j + 3])
    mesh(co, fv, wl, uv=uv); [mesh([[s * 4, -9.4, -.8], [s * 4, 0, -.8], [s * 4, 0, 4.6], [s * 4, -9.4, 4.6]], [[0, 1, 2, 3]], paper(pl, .85, rep=(1 / 8, 1 / 4.6), tint=(.66, .66, .64), spec=.15), uv=[(0, 0), (9.4, 0), (9.4, 4.6), (0, 4.6)]) for s in (-1, 1)]
    for p, q in zip(O[:-1], O[1:]): h = abs(p[1] - q[1]) > .01; box((p[0] + q[0]) / 2, -.03, min(p[1], q[1]) - (0 if h else .06), .15 if h else abs(p[0] - q[0]) + .15, .30, abs(p[1] - q[1]) + .06 if h else .15, tz if h else tb, .016)
    sunburst(0, 3.05, .46, b, -.10, 13, 8, 172, .24)
    # ---- the harbour
    sky_ = T.sky('harboursky', 2000, 1200, seed=77, moon=(.36, .24)); D = 60; W = 21; mesh([[-W, D, -.6], [W, D, -.6], [W, D, 19.5], [-W, D, 19.5]], [[0, 1, 2, 3]], clean(paper(sky_, .5, emit=1.15)), uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); SKIES.append([(-ow, 0, -.1), (ow, 0, -.1), (ow, 0, 2.36), (1, 0, 3.0), (-1, 0, 3.0), (-ow, 0, 2.36)])
    sea(); LX, LY = 3.15, 9.2; [rock(LX + a, LY + c, SEA + e, r, s, q) for s, (a, c, e, r, q) in enumerate(((0, .4, .15, 1.45, (1.25, 1, .62)), (1.5, .9, .35, 1.5, (1.3, 1, .8)), (-1.25, -.3, -.02, .62, (1.2, 1, .7)), (.7, -1.0, -.05, .55, (1.3, 1, .6)), (-2.0, .5, -.12, .34, (1.2, 1, .7)), (3.2, 1.5, .5, 1.9, (1.4, 1, .9))))]; lz = lighthouse(LX, LY + .3, SEA + .92, 1.72); cottage(LX + 1.35, LY + .35, SEA + 1.30, 1.15)
    [rock(q, y_, SEA + e, r, 20 + i, s, (.045, .060, .066), False) for i, (q, y_, e, r, s) in enumerate(((-10, 40, .2, 4.2, (2.2, 1, .55)), (-15, 42, .6, 5.0, (1.8, 1, .75)), (-4.6, 38, 0, 1.6, (1.8, 1, .5))))]
    pier(-3.6, -1.62, 3.3, .10, 4, .8, 3); rowboat(-.95, 2.9, float(swell(-.95, 2.9)) - .02, 1.35, -14); rod([(-1.62, 2.95, .20), (-1.6, 2.9, -.05), (-1.48, 2.86, float(swell(-.95, 2.9)) + .40)], .010, rp, 6, 10)
    for i, (q, y_, c) in enumerate(((.9, 5.2, (.36, .06, .035)), (1.7, 4.0, (.42, .30, .05)))): turn(q, y_, float(swell(q, y_)) - .05, [(0, 0), (.13, .02), (.15, .10), (.10, .24), (.03, .30), (.03, .36), (0, .36)], worn('sb%d' % i, c, .5, .6, (.2, .14, .1)), 22, tilt=(9, -7))
    o = light('AREA', (-4.5, 15, 9), (0, 5, -.4), 2600, (.46, .70, .92), 6); o.visible_camera = o.visible_glossy = False; o = light('AREA', (-3.4, 1.6, 4.2), (2.4, 9, .8), 420, (.52, .74, .95), 2); o.visible_camera = o.visible_glossy = False
    with lit('bolt'): o = light('AREA', (3, 6, 9), (0, 6, 0), 9000, (.75, .88, 1), 5); o.visible_camera = o.visible_glossy = False
    # ---- the floor and the slip
    fl = rot90(floorboards((.150, .132, .110), .24, .42, 13, 'boatfloor2', .55)); E = -1.96; [mesh([[a, c, 0], [e, c, 0], [e, d, 0], [a, d, 0]], [[0, 1, 2, 3]], fl, uv=[(a + 4, c + 9.4), (e + 4, c + 9.4), (e + 4, d + 9.4), (a + 4, d + 9.4)]) for a, e, c, d in ((-4, 4, -9.4, E), (-4, -2.22, E, 0), (2.22, 4, E, 0))]
    box(0, E, -.16, 4.44, .13, .175, tb, .016); [box(s * 2.22, E / 2, -.16, .13, -E, .175, wood((.205, .175, .140), 'y', .85, dark=.55), .016) for s in (-1, 1)]; [mesh([[s * 2.24, E, -.8], [s * 2.24, 0, -.8], [s * 2.24, 0, 0], [s * 2.24, E, 0]], [[0, 1, 2, 3]], paint((.02, .03, .03), .6)) for s in (-1, 1)]; mesh([[-2.24, E, -.8], [2.24, E, -.8], [2.24, E, 0], [-2.24, E, 0]], [[3, 2, 1, 0]], paint((.02, .03, .03), .6)); [turn(q, E - .14, 0, [(0, 0), (.075, 0), (.06, .04), (.05, .15), (.085, .19), (.085, .22), (0, .24)], iron((.06, .065, .07), .55), 18) for q in (-1.55, 1.02)]
    X_, hf, tp = runabout(.12, -1.02, -.30)
    with spot('engine'): enginebox(X_(.415), -1.02, -.30 + .47, .72, .74, .34)
    rod([(-1.55, E - .14, .16), (-1.5, -1.75, .06), (-1.42, -1.45, .20)], .014, rp, 8, 14); rod([(1.02, E - .14, .16), (1.1, -1.75, .02), (1.42, -1.35, .28)], .014, rp, 8, 14); [rod([(q + .060 * math.cos(t), E - .14 + .060 * math.sin(t), .07 + .012 * t / 3) for t in np.linspace(0, 12.5, 40)], .013, rp, 7) for q in (-1.55, 1.02)]; [(ball(q, -1.62, -.02, .085, cloth((.40, .36, .26), 'linen'), (1, 1, 1.5), 16), rod([(q, -1.62, .1), (q, -1.58, .22)], .008, rp, 6)) for q in (-.9, .62)]
    # ---- left: tackle, floats, the anchor
    tacklerack(-3.18, v['gone'])
    with spot('floats'): [(ball(-2.42 + .10 * i, -.14, 2.40 - .16 * i, .085, clean(material('float', c, .10, spec=.9)), n=20), rod([(-2.42 + .10 * i, -.14, 2.48 - .16 * i), (-2.38, -.05, 2.95)], .004, rp, 5)) for i, c in enumerate(((.03, .16, .11), (.16, .07, .02), (.03, .10, .14)))]
    with spot('anchor'): anchor(-3.60, -.95, 0, 1.0, 14)
    with spot('rope'): coil(-2.35, -2.75, .25, 6)
    coil(-3.42, -1.75, .20, 4, (.22, .24, .22)); crate(-3.30, -2.45, 0, .62, .46, .36, (.19, .145, .10), -8); bucket(-3.36, -2.45, .375, .11, .19, water=False); [buoy(-3.80 + .17 * i, -.62 - .10 * i, 2.05 - .16 * i, .34, c, i) for i, c in enumerate(((.34, .06, .035), (.06, .17, .18), (.42, .28, .05)))] if False else None
    # ---- the crate, its lantern, the tide post
    cx, cy = 1.38, -2.32; crate(cx, cy, 0, .50, .42, .46, (.21, .15, .09), 4)
    with spot('crate'):
        if st != 'empty': stormlantern(cx - .10, cy - .02, .475, .95, False, meter=True)
        if st == 'pair': stormlantern(cx + .13, cy + .07, .475, .95, False, meter=True)
        gx, gy = 1.78, -1.93; box(gx, gy, 0, .15, .12, 1.52, tz, .010); pane(gx, gy - .063, .06, .12, 1.38, paper(T.gauge(), .75)); box(gx, gy, 1.52, .19, .16, .04, tb, .008)
        if st == 'empty': [rod([(gx + .078 * s + .01 * i, gy - .064, .26 - .01 * i), (gx + .078 * s + .015, gy - .07, .16 - .02 * i), (gx + .078 * s + .005 * i, gy - .066, .05)], .007, leaf((.03, .075, .03)), 6, 10) for s in (-1, 1) for i in range(3)]; rod([(gx - .08, gy - .066, .285), (gx + .08, gy - .066, .285)], .006, paint((.5, .52, .44), .8), 6)
    bottle(cx + .19, cy - .13, .475, .19, .028, (.03, .09, .05))
    if st == 'empty': puddle(.4, -2.75, 1.5, .42, 9); puddle(-1.2, -2.5, .9, .3, 8); [rod([(q, w_, .008), (q + .12, w_ - .05, .012), (q + .22, w_ + .03, .008)], .010, leaf((.03, .075, .03)), 6, 12) for q, w_ in ((-.5, -2.6), (.8, -2.85), (1.3, -2.55), (-1.4, -2.9))]
    if st == 'empty':      # the crate stood in it too: dark wet wood up to a foot, a line of salt and scum, and weed left hanging
        wet = clean(material('wet', (.012, .018, .018), .12, spec=.8)); wet.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .58; R = np.random.RandomState(5)
        with group((cx, cy, 0), 4):
            top = [(u, .288 + .010 * math.sin(u * 23) + R.uniform(-.004, .004)) for u in np.linspace(-.256, .256, 26)]; F_ = -.42 / 2 - .036; S_ = -.286
            mesh([(u, F_, z) for u, z in top] + [(u, F_, .004) for u, _ in top[::-1]], [list(range(52))], wet, name='wet'); mesh([(S_, u * .84 + .004, z) for u, z in top] + [(S_, u * .84 + .004, .004) for u, _ in top[::-1]], [list(range(52))], wet, name='wet')
            rod([(u, F_ - .002, z) for u, z in top], .0032, paint((.52, .54, .46), .85), 6); rod([(S_ - .002, u * .84 + .004, z) for u, z in top], .0032, paint((.52, .54, .46), .85), 6)
            for u in (-.19, -.165, -.02, .11, .135, .16): L = R.uniform(.08, .19); rod([(u, F_ - .006, .292), (u + R.uniform(-.012, .012), F_ - .014, .292 - L * .5), (u + R.uniform(-.02, .02), F_ - .008, .292 - L)], [.005, .008, .003], leaf((.035, .085, .03)), 6, 12)
    if st == 'passed': prints([(.2, -4.2), (.75, -3.4), (1.15, -2.85)], c=(.02, .026, .03), a=.75, z=.006)
    # ---- right: the bench, the fuse panel, the pots
    with spot('bench'): workbench(3.10, -.40)
    wx, wz_ = 3.10, .885; duck(3.18, -.52, wz_, 1.1); [turn(3.46 + .13 * i, -.36, wz_, [(0, 0), (.05, 0), (.05, .12), (.054, .125), (.054, .14), (0, .14)], worn('vtin' + str(i), c, .5, .7), 22) for i, c in enumerate(((.32, .17, .05), (.06, .16, .17), (.26, .05, .04)))]; box(3.44, -.60, wz_, .15, .08, .04, paint((.36, .20, .10), .95), .003, 12); rod([(3.55, -.36, wz_ + .14), (3.60, -.34, wz_ + .30)], .007, wood((.3, .06, .04), 'z'), 8); box(2.96, -.62, wz_, .26, .05, .012, steel(), .002, 20); [crate(2.86, -.44, .235, .40, .34, .26, (.18, .125, .08)), turn(3.36, -.46, .235, [(0, 0), (.10, 0), (.10, .22), (.105, .23), (0, .24)], worn('oil', (.18, .035, .025), .5, .7), 24)]
    with spot('fuse'): fusepanel(3.16, 1.50, v['open'] == 'fuse')
    with spot('bulb'): barebulb(2.62, -.95, 2.36, 66)
    with spot('count'): lobsterpots(2.11, -3.42, v['n'])
    with spot('lantern'): decolantern(-2.62, -1.70, 2.34, 84, 1.0)
    # ---- overhead and close to us: oars on the beams, net, floats, and the post we are tied to
    [box(0, y, 3.55, 8, .18, .22, tb, .018) for y in (-.6, -2.2)]; [slab([(-1.7, 3.44 + .10 * i), (1.75, 3.42 + .10 * i), (1.75, 3.45 + .10 * i), (-1.7, 3.47 + .10 * i)], -1.3 - .2 * i, .07, wood((.24, .15, .08), 'x', .6), .01) for i in range(2)]
    net([(-3.3, -3.0, 3.10), (-1.35, -3.0, 3.12), (-1.55, -2.9, 2.74), (-3.2, -2.9, 2.55)], 7, 26, .10, .0035, 2); [buoy(q, -3.05, z, h, c, 10 + i) for i, (q, z, h, c) in enumerate(((2.28, 2.52, .34, (.34, .06, .035)), (2.52, 2.40, .30, (.06, .17, .18)), (2.74, 2.55, .32, (.42, .28, .05))))]; [rod([(q, -3.05, z), (q, -3.05, 3.3)], .006, rp, 5) for q, z in ((2.28, 2.98), (2.52, 2.81), (2.74, 2.99))]
    px_, py_ = -1.98, -5.05; rod([(px_, py_, -.1), (px_ + .01, py_, 1.02)], [.125, .112], wood((.155, .130, .105), 'z', .9, dark=.6), 18); turn(px_ + .01, py_, 1.01, [(.118, 0), (.118, .05), (0, .07)], iron((.08, .078, .07), .6), 20); rod([(px_ + .137 * math.cos(t), py_ + .137 * math.sin(t), .56 + .0072 * t) for t in np.linspace(0, 25.2, 90)], .021, rp, 8); rod([(px_ + .137, py_, .74), (px_ + .30, py_ - .05, .40), (px_ + .42, py_ - .1, .03), (px_ + .62, py_ + .0, .022)], .021, rp, 8, 24)
    with spot('gull'): stuffedgull(1.78, -1.93, 1.56)
    moonlight((-ow, ow, .1, 2.6), 105, (.40, .68, .88), (-.4, -4.2, 0), y=-.05, shaft=.20, land=[(-2.4, -3.0, 0), (1.0, -4.2, 0)], bolt_=10)
    with lit('beam'): light('SPOT', (1.75, 3.0, 2.05), (-.9, -4.6, .6), 5200, (1, .90, .66), .12, 58, blend=.6); shaft([(LX, LY, lz + .05), (LX + .05, LY, lz - .05), (-1.2, -4.6, .1), (-3.4, -4.4, 1.3)], (1, .90, .64), .34); GLOW.append(((LX, LY, lz), (1, .93, .72), 1.6, .75, 'beam'))
    with lit('lamp'): o = light('AREA', (3.0, -2.8, 3.3), (2.8, -.5, 1.0), 24, (1, .66, .34), .9); o.visible_camera = False
    puddle(-.7, -3.6, .8, .24, 3); puddle(1.0, -3.7, .5, .2, 5); puddle(-2.6, -3.4, .4, .16, 6); fills(66, 70); cobweb(3.98, -.02, 3.7, .6, True, seed=2); cobweb(2.72, -.18, .80, .22, seed=4); wear(.75); weather(.42, .50, .45, (.19, .195, .175))

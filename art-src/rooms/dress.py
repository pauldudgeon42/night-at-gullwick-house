"""Parts for the second dressing of the house: worn edges, stuffed leather, untidy books, real-looking flames, old lacquer, and things people have put down."""
from furn import *
from age import *
import kit, stage
from PIL import Image, ImageDraw

# ---------- surfaces ----------
def wear(amount=.6, r=.009, kinds=('wood', 'paint', 'cloth', 'lacquer', 'ebony'), light=2.6):
    """Rub the finish off the corners, where hands and brooms have been. Call it before weather()."""
    for m in bpy.data.materials:
        if not m.use_nodes or m.get('worn') or not m.name.startswith(kinds): continue
        n, l = m.node_tree.nodes, m.node_tree.links; p = n.get('Principled BSDF')
        if p is None: continue
        m['worn'] = 1; B = p.inputs['Base Color']; g = n.new('ShaderNodeNewGeometry'); v = n.new('ShaderNodeBevel'); v.samples = 4; v.inputs['Radius'].default_value = r
        d = n.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; l.new(g.outputs['Normal'], d.inputs[0]); l.new(v.outputs[0], d.inputs[1]); a = n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = 14; a.inputs['Detail'].default_value = 5; l.new(g.outputs['Position'], a.inputs['Vector'])
        def rng(src, a0, a1, b0, b1): q = n.new('ShaderNodeMapRange'); [setattr(q.inputs[k], 'default_value', w) for k, w in (('From Min', a0), ('From Max', a1), ('To Min', b0), ('To Max', b1))]; l.new(src, q.inputs[0]); return q.outputs[0]
        e = n.new('ShaderNodeMath'); e.operation = 'MULTIPLY'; l.new(rng(d.outputs['Value'], .99, .86, 0, 1), e.inputs[0]); l.new(rng(a.outputs['Fac'], .42, .60, 0, amount), e.inputs[1])
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; l.new(e.outputs[0], x.inputs[0]); src = B.links[0].from_socket if B.links else None; c = np.array(m.get('rub') or np.clip(np.array(B.default_value[:3]) * light + .03, 0, .8)[:3]); x.inputs[7].default_value = (*c, 1)
        if src: l.new(src, x.inputs[6])
        else: x.inputs[6].default_value = B.default_value
        l.new(x.outputs[2], B)
@once
def lacquer(c=(.46, .42, .32), rough=.55, blot=.16):
    """Old cream paint: yellowed, uneven, brushed on by hand."""
    m = material('lacquer', c, rough, spec=.35); n, l, p = kit._nodes(m); tc = n.new('ShaderNodeTexCoord'); a = n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = 1.1; a.inputs['Detail'].default_value = 8; a.inputs['Roughness'].default_value = .62; l.new(tc.outputs['Object'], a.inputs[0]); r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .34, .60; q = np.array(c); r.color_ramp.elements[0].color = (*(q * (1 - blot) * (1, .95, .82)), 1); r.color_ramp.elements[1].color = (*q, 1); l.new(a.outputs['Fac'], r.inputs[0]); l.new(r.outputs[0], p.inputs['Base Color'])
    k = n.new('ShaderNodeMapping'); k.inputs['Scale'].default_value = (60, 60, 3); l.new(tc.outputs['Object'], k.inputs[0]); s = n.new('ShaderNodeTexNoise'); s.inputs['Scale'].default_value = 2; s.inputs['Detail'].default_value = 3; l.new(k.outputs[0], s.inputs[0]); b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .18; b.inputs['Distance'].default_value = .002; l.new(s.outputs['Fac'], b.inputs['Height']); l.new(b.outputs[0], p.inputs['Normal']); m['rub'] = (.20, .12, .06); return m
@once
def ebony(axis='z', c=(.022, .017, .014), rough=.42): m = wood(c, axis, rough, 1, .5, .4, .3); m.name = 'ebony'; m['rub'] = (.20, .10, .045); return m
def herring(name, cols, w=.09, L=.45, S=2048, span=3.6, seed=0, worn_=.35):
    """Herringbone blocks, each a little different from the next. Covers span x span metres and repeats."""
    p = T.path(name); r = np.random.RandomState(seed); k = S / span; im = np.zeros((S, S, 3), np.float32); yy, xx = np.mgrid[0:S, 0:S].astype(np.float32); n = round(L / w); w = span / round(span / (w * math.sqrt(2))) / math.sqrt(2)
    u, v = (xx + yy) / k / math.sqrt(2) / w, (yy - xx) / k / math.sqrt(2) / w; iu, iv = np.floor(u).astype(int), np.floor(v).astype(int); q = (iu - iv) % (2 * n); flat = q < n
    a = np.where(flat, u - iu + q, v - iv + (2 * n - 1 - q)); b = np.where(flat, v - iv, u - iu); id1 = np.where(flat, iu - q, iu); id2 = np.where(flat, iv, iv - (2 * n - 1 - q)); h = np.abs(np.sin(id1 * 12.9898 + id2 * 78.233 + flat * 37.7 + seed) * 43758.5453) % 1
    g = T.noise(S, S, 7, seed, 4, 9); g2 = T.noise(S, S, 7, seed + 1, 4, 1); c = np.array(cols, np.float32); i = np.minimum((h * len(c)).astype(int), len(c) - 1); im = c[i] * ((.70 + .6 * ((h * 97) % 1))[..., None]) * (.72 + .56 * np.where(flat, g, g2))[..., None]
    edge = np.minimum(np.minimum(b, 1 - b), np.minimum(a, n - a)); im *= (.30 + .70 * np.clip(edge / .055, 0, 1))[..., None]; m = T.noise(S, S, 420, seed + 5, 5); im *= (1 - worn_ + 2 * worn_ * m)[..., None]
    v = np.where(im <= .0031308, im * 12.92, 1.055 * np.power(np.clip(im, 1e-6, 1), 1 / 2.4) - .055); Image.fromarray((np.clip(v, 0, 1) * 255).astype(np.uint8)).save(p); return p
def wornrug(name, src, seed=0, k=.55):
    """The same rug after forty years of shoes."""
    im = np.array(Image.open(src).convert('RGB')).astype(np.float32); H, W = im.shape[:2]; n = T.noise(H, W, 260, seed, 6); f = T.noise(H, W, 5, seed + 3, 3); q = np.clip((n - .48) * 4, 0, 1) * k; yarn = 1 + .16 * np.sin(np.arange(H) * 1.6)[:, None] * (f - .2); grey = im.mean(-1, keepdims=True) * .55 + np.array((58, 48, 36)) * .7
    im = (im * (1 - q[..., None]) + grey * q[..., None]) * (.78 + .44 * f)[..., None] * yarn[..., None]; p = T.path(name); Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(p); return p

# ---------- soft things ----------
def cushion(x, y, z, w, d, h, mat, sharp=.42, seed=0, lump=.05, rot=0, tilt=0, lean=0, n=44):
    """A stuffed block: rounded, a bit saggy, never quite even. z: its foot."""
    r = np.random.RandomState(seed); s = lambda a, e: np.sign(a) * np.abs(a) ** e; V, U = np.meshgrid(np.linspace(-math.pi / 2, math.pi / 2, n // 2), np.linspace(-math.pi, math.pi, n, endpoint=False), indexing='ij'); P = np.stack([s(np.cos(V), sharp) * s(np.cos(U), sharp), s(np.cos(V), sharp) * s(np.sin(U), sharp), s(np.sin(V), sharp)], -1); ph = r.uniform(0, 6, 6); f = 1 + lump * (np.sin(P[..., 0] * 3 + ph[0]) * np.cos(P[..., 1] * 2.6 + ph[1]) + .6 * np.sin(P[..., 2] * 4 + P[..., 0] * 2 + ph[2])); P = P * f[..., None] * np.array([w / 2, d / 2, h / 2]); m, k = P.shape[:2]
    with group((x, y, z), rot, tilt):
        co = P.reshape(-1, 3) + [0, 0, h / 2]
        if lean: a = math.radians(lean); co = np.stack([co[:, 0] * math.cos(a) + co[:, 2] * math.sin(a), co[:, 1], co[:, 2] * math.cos(a) - co[:, 0] * math.sin(a)], 1)
        return mesh(co, [[i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j] for i in range(m - 1) for j in range(k)], mat, sharp=180)
def armchair(x, y, rot=0, c=(.17, .050, .020), wing=True, h=1.12, w=.86, seed=0, legs=None):
    """A deep leather chair that has been sat in for thirty years. It faces us when rot is 0."""
    l = cloth(c, 'leather'); wd = legs or wood((.05, .02, .01), 'z', .4); b = brass(.4); D = .84
    with group((x, y, 0), rot):
        for sx in (-1, 1): [turn(sx * (w / 2 - .08), q, 0, [(0, 0), (.020, 0), (.022, .02), (.032, .13), (0, .13)], wd, 14) for q in (-D / 2 + .08, D / 2 - .08)]
        box(0, 0, .12, w - .06, D - .06, .20, l, .045); cushion(0, -.07, .29, w - .30, D - .22, .19, l, .36, seed, .035); cushion(0, .25, .30, w - .22, .24, h - .36, l, .42, seed + 1, .03, tilt=-9)
        for sx in (-1, 1):
            box(sx * (w / 2 - .10), -.02, .26, .17, D - .10, .26, l, .06); cushion(sx * (w / 2 - .10), -.05, .44, .21, D - .06, .20, l, .55, seed + 2, .025); turn(sx * (w / 2 - .10), -D / 2 + .055, .54, [(0, -.012), (.075, -.012), (.080, 0), (.070, .02), (0, .02)], l, 24, axis='y'); [ball(sx * (w / 2 - .10) + .064 * math.cos(a), -D / 2 + .040, .54 + .064 * math.sin(a), .006, b, n=6) for a in np.linspace(0, 6.28, 13)[:-1]]
            if wing: slab([(.36, .56), (.02, .60), (-.04, .72), (.03, .92), (.14, h - .03), (.42, h), (.44, .7)], sx * (w / 2 - .09), .085, l, .035, 'yz')
        for i in range(3):
            for j in range(3 if wing else 2): q = .62 + .14 * j; ball(-.15 + .15 * i, .125 + (q - .30) * .158, q, .013, l, (1, .6, 1), 10)
        [ball(-w / 2 + .07 + (w - .14) * i / 17, -D / 2 + .024, .15, .0065, b, n=6) for i in range(18)]
def blanket(P, y0, y1, mat, n=26, seed=0, amp=.012):
    """A throw left over something. P: the path it hangs along, seen from the front, as (x, z)."""
    L = smoothline([(a, 0, b) for a, b in P], 30); r = np.random.RandomState(seed); ph = r.uniform(0, 6, 3); g = []
    for i, p in enumerate(L):
        t = i / 29; g.append([[p[0] + amp * math.sin(j * .9 + ph[0] + t * 2), y0 + (y1 - y0) * j / (n - 1) + .02 * math.sin(t * 5 + ph[1]), p[2] + amp * .8 * math.sin(j * .7 + ph[2] + t * 4) + (.02 * math.sin(j * 1.3) if i in (0, 29) else 0)] for j in range(n)])
    return sheet(g, mat, .010, 1)
def fringe(x, y0, y1, z, mat, L=.06, n=30): [rod([(x, y0 + (y1 - y0) * i / (n - 1), z), (x + .004 * math.sin(i * 2), y0 + (y1 - y0) * i / (n - 1) + .003 * math.cos(i * 3), z - L)], .0035, mat, 5) for i in range(n)]

# ---------- books ----------
OLD = [(.20, .045, .030), (.06, .085, .060), (.055, .065, .085), (.24, .15, .065), (.12, .065, .035), (.27, .20, .11), (.26, .12, .035), (.045, .040, .038), (.34, .28, .18), (.10, .020, .030), (.035, .095, .085), (.16, .10, .055), (.030, .050, .11)]
def oldbooks(x0, x1, y, z, h, seed=0, d=.2, colors=None, stack=.055, gap=.08, sets=.15, page=(.34, .27, .17)):
    """A shelf as people really leave it: rows, matching sets, a few leaning, some lying flat, some pulled forward."""
    r = np.random.RandomState(seed); C = colors or OLD; nC = len(C); mt = [paint(tuple(np.round(np.array(c) * q, 3)), .62) for c in C for q in (.7, 1.15)] + [brass(.42), paint(page, .9)]; co = []; fv = []; mi = []; F_ = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
    def bx(cx, cy, cz, w, dd, hh, m, t=0, rz=0):
        j = len(co); P = np.array([[a * w / 2, b * dd / 2, c * hh] for a in (-1, 1) for b in (-1, 1) for c in (0, 1)]); q = math.radians(t); s = math.radians(rz); P = np.stack([P[:, 0] * math.cos(q) + P[:, 2] * math.sin(q), P[:, 1], P[:, 2] * math.cos(q) - P[:, 0] * math.sin(q)], 1); P = np.stack([P[:, 0] * math.cos(s) - P[:, 1] * math.sin(s), P[:, 0] * math.sin(s) + P[:, 1] * math.cos(s), P[:, 2]], 1); co.extend((P + [cx, cy, cz]).tolist()); fv.extend([[j + i for i in f] for f in F_]); mi.extend([m] * 6)
    def one(cx, w, k, m, dd, cy, t=0, bands=None):
        bx(cx, cy, z, w - .003, dd, k, m, t); bx(cx, cy - .004, z + k - .004, w - .011, dd - .016, .0052, 2 * nC + 1, t) if not t else None
        if not t: [bx(cx, cy - .0012, z + k * q, w - .0015, dd + .001, k * .014, 2 * nC) for q in (bands or ())]
    x = x0 + .008
    while x < x1 - .03:
        u = r.uniform(); room = x1 - x
        if u < gap and room > .16:
            g = r.uniform(.05, .12)
            if r.uniform() < .7: k = r.uniform(.72, .9) * h; t = r.uniform(9, 17); w = r.uniform(.022, .034); one(x + w * .6, w, k, r.randint(2 * nC), d * .9, y, t); x += math.sin(math.radians(t)) * k + w + .006
            else: x += g
        elif u < gap + stack and room > .24:
            w = r.uniform(.19, .235); q = z; top = z + h * r.uniform(.35, .8); m0 = r.randint(2 * nC)
            while q < top: t = r.uniform(.024, .046); a = r.uniform(-5, 5); s = r.uniform(.86, 1); m = r.randint(2 * nC); bx(x + w / 2, y - .01, q, w * s, d * .85, t, m, 0, a); bx(x + w / 2 + .004, y - .013, q + .005, w * s * .99, d * .85, t - .010, 2 * nC + 1, 0, a); q += t
            x += w + .012
        elif u < gap + stack + sets and room > .22:   # a matching set
            n_ = r.randint(4, 9); w = r.uniform(.028, .044); k = r.uniform(.74, .92) * h; m = r.randint(2 * nC); bd = [(.14, .82), (.10, .16, .80), (.5, .86)][r.randint(3)]
            for i in range(n_):
                if x + w > x1 - .01: break
                one(x + w / 2, w, k * (1 + r.uniform(-.006, .006)), m, d * .92, y + (r.uniform(.02, .05) * -1 if r.uniform() < .10 else 0), 0, bd); x += w
        else:
            w = r.uniform(.020, .056); k = r.uniform(.60, .95) * h
            if x + w > x1: break
            one(x + w / 2, w, k, r.randint(2 * nC), d * r.uniform(.78, 1), y + r.uniform(-.012, .012), 0, ([.12, .84] if r.uniform() < .35 else [.6] if r.uniform() < .25 else None)); x += w
    if not co: return
    o = mesh(co, fv, None, bevel=.003, seg=1); [o.data.materials.append(m) for m in mt]; o.data.polygons.foreach_set('material_index', np.array(mi, np.int32)); o.data.update(); return o
def openbook(x, y, z, w=.34, d=.24, rot=0, tilt=0, c=(.12, .03, .03), seed=0):
    """Lying open, pages lifting a little in the middle."""
    pg = paper(printed(f'pages{seed}', seed), .85, spec=.15)
    with group((x, y, z), rot, tilt):
        box(0, 0, 0, w + .02, d + .02, .008, paint(c, .6), .003)
        for s in (-1, 1):
            u = np.linspace(0, 1, 14); g = [[(s * w / 2 * a, -d / 2 + d * b, .010 + .034 * math.sin(math.pi * min(1, a * 1.15 + .12)) * (1 - a * .35)) for a in (u if s > 0 else u[::-1])] for b in np.linspace(0, 1, 5)]; o = sheet(g, pg, 0, 0)
def printed(name, seed=0, w=360, h=500):
    p = T.path(name); r = np.random.RandomState(seed); im = Image.new('RGB', (w, h), (214, 198, 160)); d = ImageDraw.Draw(im); d.line([(120, 46), (240, 46)], (70, 56, 40), 4)
    for y in range(76, h - 40, 13): d.line([(36, y), (w - 36 - (r.randint(30, 170) if r.uniform() < .16 else r.randint(0, 6)), y)], (118, 100, 76), 3)
    if seed % 2: d.rectangle([70, 200, w - 70, 350], (196, 178, 138), (90, 72, 50), 3); [d.arc([90 + i * 14, 220 + i * 9, w - 90 - i * 14, 340 - i * 6], 180, 360, (90, 72, 50), 2) for i in range(6)]
    im.save(p); return p

# ---------- fire ----------
def flamestuff(k=16):
    m = bpy.data.materials.new('flame'); m.use_nodes = True; m['clean'] = 1; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); o = n.new('ShaderNodeOutputMaterial'); mix = n.new('ShaderNodeMixShader'); tr = n.new('ShaderNodeBsdfTransparent'); e = n.new('ShaderNodeEmission'); uv = n.new('ShaderNodeUVMap'); s = n.new('ShaderNodeSeparateXYZ'); l.new(uv.outputs[0], s.inputs[0]); r = n.new('ShaderNodeValToRGB'); q = r.color_ramp.elements; q[0].position, q[0].color = 0, (1, .50, .12, 1); q[1].position, q[1].color = 1, (.75, .08, .012, 1); z = q.new(.45); z.color = (1, .32, .055, 1); l.new(s.outputs[1], r.inputs[0]); l.new(r.outputs[0], e.inputs[0]); e.inputs[1].default_value = k
    lw = n.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .35; a = n.new('ShaderNodeMath'); a.operation = 'SUBTRACT'; a.inputs[0].default_value = 1; l.new(lw.outputs['Facing'], a.inputs[1]); b = n.new('ShaderNodeMath'); b.operation = 'SUBTRACT'; b.inputs[0].default_value = 1.08; l.new(s.outputs[1], b.inputs[1]); c = n.new('ShaderNodeMath'); c.operation = 'MULTIPLY'; c.use_clamp = True; l.new(a.outputs[0], c.inputs[0]); l.new(b.outputs[0], c.inputs[1]); l.new(c.outputs[0], mix.inputs[0]); l.new(tr.outputs[0], mix.inputs[1]); l.new(e.outputs[0], mix.inputs[2]); l.new(mix.outputs[0], o.inputs[0]); return m
def flames(x, y, z, w=.56, h=.40, n=15, seed=0, k=16):
    """Tongues of flame: twisted teardrops you can partly see through."""
    m = flamestuff(k); r = np.random.RandomState(seed)
    for i in range(n):
        u = -1 + 2 * (i + .5) / n + r.uniform(-.08, .08); L = h * (1.05 - .62 * u * u) * r.uniform(.55, 1.05); R0 = r.uniform(.030, .052) * (w / .56); a, b = r.uniform(0, 6, 2); co = []; uv = []; N, M = 18, 14
        for j in range(N):
            t = j / (N - 1); q = R0 * (math.sin(math.pi * min(1, t * 1.02) ** .62)) ** 1.0 * (1 - t * .55) + .0006; cx = x + u * w / 2 * (1 - .28 * t) + .035 * t * math.sin(t * 5 + a); cy = y + r.uniform(-.001, .001) + .05 * math.sin(b) + .02 * t * math.cos(t * 4 + b); co += [(cx + q * math.cos(s), cy + q * .7 * math.sin(s), z + L * t) for s in np.linspace(0, 2 * math.pi, M, endpoint=False)]; uv += [(0, t)] * M
        mesh(co, [[j * M + q, j * M + (q + 1) % M, (j + 1) * M + (q + 1) % M, (j + 1) * M + q] for j in range(N - 1) for q in range(M)], m, uv=uv, sharp=180)
def shelllamp(x, y, z, power=14, k=1.0, circuit='lamp'):
    """A pleated glass shell on a brass foot."""
    b = brass(.36)
    with lit(circuit):
        turn(x, y, z, [(0, 0), (.075 * k, 0), (.075 * k, .012 * k), (.040 * k, .03 * k), (.018 * k, .06 * k), (.030 * k, .09 * k), (.016 * k, .12 * k), (.030 * k, .15 * k), (0, .15 * k)], b, 28); n = 26; g = glow((1, .60, .26), 3.4); th = np.linspace(0, 2 * math.pi, n * 4, endpoint=False); co = [((R + .010 * k * (1 if i % 4 < 2 else -1)) * math.cos(t) + x, (R + .010 * k * (1 if i % 4 < 2 else -1)) * math.sin(t) + y, z + q) for R, q in ((.055 * k, .15 * k), (.125 * k, .24 * k), (.150 * k, .36 * k)) for i, t in enumerate(th)]; N = len(th); mesh(co, [[j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i] for j in range(2) for i in range(N)], g, sharp=20); turn(x, y, z + .36 * k, [(0, .012), (.03 * k, .010), (.022 * k, .035 * k), (.008 * k, .06 * k), (0, .06 * k)], b, 18); lamp((x, y - .22, z + .30 * k), power, (1, .58, .26), .07, .35, .55)
def sideframe(s, y0, y1, z0, z1, mat, steps_=2, m=.05, w=.018, x=4.0):
    """Stepped lines on a side wall. s: -1 left, 1 right."""
    for i in range(steps_):
        a, b, c, d = y0 + m * i, y1 - m * i, z0 + m * i, z1 - m * i; X = s * (x - .008); [box(X, (a + b) / 2, q, .014, b - a, w, mat, .002) for q in (c, d - w)]; [box(X, q, c, .014, w, d - c, mat, .002) for q in (a, b)]
def fret(x, z, w, h, mat, y=-.012, corner=.16, t=.014, gap=.045):
    """Black deco lines on a panel: a double frame with stepped corners. z: its foot."""
    for k in (0, 1):
        q = gap * k; a, b, c, d = x - w / 2 + q, x + w / 2 - q, z + q, z + h - q; e = corner - q * .6; P = [(a + e, c), (b - e, c), (b - e, c + e * .5), (b - e * .5, c + e * .5), (b - e * .5, c + e), (b, c + e), (b, d - e), (b - e * .5, d - e), (b - e * .5, d - e * .5), (b - e, d - e * .5), (b - e, d), (a + e, d), (a + e, d - e * .5), (a + e * .5, d - e * .5), (a + e * .5, d - e), (a, d - e), (a, c + e), (a + e * .5, c + e), (a + e * .5, c + e * .5), (a + e, c + e * .5)]
        for (u, v), (u2, v2) in zip(P, P[1:] + P[:1]): box((u + u2) / 2, y, min(v, v2) - (t / 2 if v != v2 else t / 2), abs(u2 - u) + t, .014, abs(v2 - v) + t, mat, .002)
def armillary(x, y, z, k=1.0, tilt=23):
    """A sphere of brass rings, for knowing where the stars ought to be."""
    b = brass(.34); turn(x, y, z, [(0, 0), (.11 * k, 0), (.11 * k, .015), (.05 * k, .04 * k), (.018 * k, .08 * k), (.03 * k, .13 * k), (.014 * k, .17 * k), (0, .17 * k)], wood((.05, .02, .01), 'z', .4), 28); c = np.array([x, y, z + .40 * k]); R = .23 * k
    def ring(rr, ax, w=.006): a = np.linspace(0, 2 * math.pi, 56); u, v = np.array(ax[0], float), np.array(ax[1], float); rod([tuple(c + rr * (u * math.cos(t) + v * math.sin(t))) for t in a], w * k, b, 7)
    t = math.radians(tilt); n = np.array([math.sin(t), 0, math.cos(t)]); e = np.array([math.cos(t), 0, -math.sin(t)]); f = np.array([0, 1, 0]); ring(R, (e, n)); ring(R * .97, (f, n)); ring(R * .98, (e, f), .008); ring(R * .82, (e * .92 + n * .39, f), .009); ring(R * 1.06, ((1, 0, 0), (0, 1, 0)), .010); rod([tuple(c - n * R * 1.1), tuple(c + n * R * 1.1)], .004 * k, b, 7); ball(*c, .038 * k, paint((.05, .11, .12), .35), n=18)
def chesstable(x, y, rot=0, h=.52):
    """A game stopped in the middle."""
    p = T.path('chess'); im = Image.new('RGB', (512, 512), (40, 24, 14)); d = ImageDraw.Draw(im); [d.rectangle([32 + 56 * i, 32 + 56 * j, 87 + 56 * i, 87 + 56 * j], (176, 142, 92) if (i + j) % 2 else (46, 26, 16)) for i in range(8) for j in range(8)]; d.rectangle([28, 28, 484, 484], None, (170, 126, 62), 4); im.save(p); m = wood((.09, .038, .016), 'z', .4); L, D = paint((.56, .46, .30), .35), paint((.035, .022, .018), .3); s = .52
    with group((x, y, 0), rot):
        turn(0, 0, 0, [(0, 0), (.19, 0), (.19, .025), (.10, .05), (.035, .08), (.030, .30), (.05, .36), (.034, .40), (.10, h - .035), (0, h - .035)], m, 8, sharp=20); box(0, 0, h - .035, s + .10, s + .10, .035, wood((.07, .03, .013), 'x', .36), .008); pane(0, -s / 2, h + .0012, s, s, paper(p, .32, spec=.5), 0, 90); q = s * 56 / 512; C = lambda i, j: (-s / 2 + s * (60 + 56 * i) / 512, -s / 2 + s * (60 + 56 * j) / 512)
        def man(i, j, m, t): a, b = C(i, j); H = dict(p=.034, r=.044, b=.056, q=.066, k=.074)[t]; turn(a, b, h + .001, [(0, 0), (.0155, 0), (.0155, .005), (.008, .012), (.0055, H * .62), (.011, H * .68), (.006, H * .74), (.010 if t != 'r' else .013, H * .88), (.004 if t != 'r' else .013, H), (0, H)], m, 14); box(a, b, h + H, .004, .004, .012, m, 0) if t == 'k' else None
        for i, j, t in ((0, 0, 'r'), (4, 0, 'k'), (5, 0, 'r'), (0, 1, 'p'), (1, 1, 'p'), (5, 1, 'p'), (6, 1, 'p'), (3, 3, 'p'), (4, 2, 'q'), (2, 3, 'b')): man(i, j, L, t)
        for i, j, t in ((0, 7, 'r'), (6, 7, 'k'), (0, 6, 'p'), (2, 5, 'p'), (5, 6, 'p'), (6, 6, 'p'), (7, 5, 'p'), (4, 4, 'p'), (3, 6, 'q'), (5, 4, 'b')): man(i, j, D, t)
        [turn(-s / 2 - .015 + .03 * i, s / 2 + .022, h, [(0, 0), (.012, 0), (.006, .012), (.008, .026), (0, .032)], m, 12) for i, m in ((0, L), (1, L), (2, D), (3, L))]
def yacht(x, y, z, k=1.0, rot=0):
    """A model boat on a stand."""
    hull = paint((.24, .05, .035), .4); w = wood((.20, .11, .05), 'x', .4); s = cloth((.52, .46, .33), 'linen')
    with group((x, y, z), rot, 0, k):
        box(0, 0, 0, .26, .10, .02, wood((.05, .02, .01), 'x', .4), .004); [box(q, 0, .02, .014, .07, .06, brass(.36), .003) for q in (-.08, .08)]; g = []
        for i in range(17): t = i / 16; b = .052 * math.sin(math.pi * min(1, t * .92 + .10)) ** .7; g.append([[-.24 + .50 * t, b * math.sin(a), .10 + .012 * (2 * t - 1) ** 2 * 3 - .062 * math.cos(a) ** 1 * (1 - .6 * abs(2 * t - 1) ** 3)] for a in np.linspace(-math.pi / 2, math.pi / 2, 11)])
        sheet(g, hull, .004, 1); box(0, 0, .098, .40, .07, .006, w, .002); rod([(-.01, 0, .10), (-.012, 0, .60)], [.006, .003], w, 8); rod([(-.01, 0, .15), (-.24, -.01, .155)], .004, w, 6); rod([(.24, 0, .115), (.34, 0, .125)], .004, w, 6)
        slab([(-.02, .16), (-.23, .165), (-.03, .56)], 0, .003, s, .001); slab([(.01, .15), (.31, .13), (.0, .53)], 0, .003, s, .001); [rod([(a, 0, .11), (-.012, 0, .59)], .0012, w, 4) for a in (-.23, .33)]

# ---------- joinery ----------
def wallhole(x0, x1, h, hole, mat, y=0, uvm=True):
    """A back wall with an opening cut in it. hole: an outline that starts bottom left, then bottom right, then goes up and over."""
    P = [np.array(p, float) for p in hole]; cx = (min(p[0] for p in P) + max(p[0] for p in P)) / 2; a, b = P[0][0], P[1][0]
    def q(xa, xb, za, zb): mesh([[xa, y, za], [xb, y, za], [xb, y, zb], [xa, y, zb]], [[0, 1, 2, 3]], mat, uv=[(xa - x0, za), (xb - x0, za), (xb - x0, zb), (xa - x0, zb)])
    q(x0, a, 0, h); q(b, x1, 0, h); T_ = sorted(P[2:], key=lambda p: p[0]); n = len(T_); co = [[p[0], y, p[1]] for p in T_] + [[p[0], y, h] for p in T_]; mesh(co, [[i, i + 1, n + i + 1, n + i] for i in range(n - 1)], mat, uv=[(c[0] - x0, c[2]) for c in co])
def panelling(x0, x1, z0, z1, nx, nz, mat, y=0, skip=(), s=.075, d=.030, mould=None):
    """Oak stiles and rails with a bead round every panel. skip: (xa, xb, za, zb) left clear."""
    pw, ph = (x1 - x0) / nx, (z1 - z0) / nz; out = lambda a, b, c, e: any(a < q[1] - .01 and b > q[0] + .01 and c < q[3] - .01 and e > q[2] + .01 for q in skip)
    for i in range(nx):
        for j in range(nz):
            a, c = x0 + pw * i, z0 + ph * j
            if out(a, a + pw, c, c + ph): continue
            hollow(rect(a + pw / 2, c, pw, ph), rect(a + pw / 2, c + s / 2, pw - s, ph - s), y - d / 2, d, mat, .007); k = .020; hollow(rect(a + pw / 2, c + s / 2, pw - s, ph - s), rect(a + pw / 2, c + s / 2 + k, pw - s - 2 * k, ph - s - 2 * k), y - d * .32, d * .5, mould or mat, .006)
def baluster(x, y, z, h, mat, k=1.0, n=14):
    P = [(0, 0), (.026, 0), (.026, .05), (.014, .065), (.020, .085), (.013, .10), (.030, .20), (.031, .26), (.017, .42), (.012, .50), (.018, .515), (.012, .53), (.013, .72), (.022, .74), (.014, .76), (.022, .80), (.024, .84), (.024, 1), (0, 1)]; turn(x, y, z, [(r * k, q * h) for r, q in P], mat, n)
def shield(d, cx, cy, s, bg, line, what):
    P = [(cx - s, cy - s * 1.1), (cx + s, cy - s * 1.1), (cx + s, cy + s * .2), (cx + s * .6, cy + s * .9), (cx, cy + s * 1.4), (cx - s * .6, cy + s * .9), (cx - s, cy + s * .2)]; d.polygon(P, bg, line, 5); k = s / 60
    if what == 'anchor': d.line([(cx, cy - 40 * k), (cx, cy + 45 * k)], line, int(9 * k)); d.ellipse([cx - 13 * k, cy - 62 * k, cx + 13 * k, cy - 36 * k], None, line, int(7 * k)); d.arc([cx - 36 * k, cy - 14 * k, cx + 36 * k, cy + 50 * k], 10, 170, line, int(9 * k)); d.line([(cx - 24 * k, cy - 22 * k), (cx + 24 * k, cy - 22 * k)], line, int(8 * k))
    if what == 'gull': d.arc([cx - 48 * k, cy - 20 * k, cx, cy + 34 * k], 190, 340, line, int(10 * k)); d.arc([cx, cy - 20 * k, cx + 48 * k, cy + 34 * k], 200, 350, line, int(10 * k))
    if what == 'light': d.polygon([(cx - 18 * k, cy + 50 * k), (cx + 18 * k, cy + 50 * k), (cx + 9 * k, cy - 26 * k), (cx - 9 * k, cy - 26 * k)], line); d.rectangle([cx - 13 * k, cy - 44 * k, cx + 13 * k, cy - 28 * k], (250, 214, 120)); [d.line([(cx + s_ * 16 * k, cy - 36 * k), (cx + s_ * 46 * k, cy - (36 + q) * k)], (250, 214, 120), int(5 * k)) for s_ in (-1, 1) for q in (-12, 12)]
def leaded(name, w=420, h=1400, what='anchor', seed=0, tints=((190, 196, 150), (150, 186, 180), (206, 178, 104), (120, 168, 170))):
    """An old lancet: pale diamond panes in lead, a coloured border and a shield."""
    r = np.random.RandomState(seed); im = Image.new('RGB', (w, h), (150, 180, 180)); d = ImageDraw.Draw(im); a, b = w / 4, w / 4 * 1.35
    for i in range(-2, 8):
        for j in range(-2, int(h / b * 2) + 3):
            cx, cy = i * a + (a / 2 if j % 2 else 0), j * b / 2; c = tuple(int(q * r.uniform(.72, 1.05)) for q in tints[r.randint(len(tints))]); d.polygon([(cx, cy - b / 2), (cx + a / 2, cy), (cx, cy + b / 2), (cx - a / 2, cy)], c, (18, 20, 22), 4)
    m = 34
    for j in range(int(h / 70) + 1):
        for x in (0, w - m): d.rectangle([x, j * 70, x + m, j * 70 + 70], [(150, 40, 36), (196, 150, 52), (34, 92, 96)][j % 3], (18, 20, 22), 4)
    for k, (cy, bg, t) in enumerate(((h * .40, (34, 78, 110), what), (h * .74, (142, 34, 32), 'gull' if what != 'gull' else 'light'))): d.ellipse([w / 2 - 168, cy - 184, w / 2 + 168, cy + 190], (206, 160, 62), (18, 20, 22), 6); d.ellipse([w / 2 - 146, cy - 162, w / 2 + 146, cy + 168], (52, 104, 92), (18, 20, 22), 5); shield(d, w / 2, cy - 6, 88, bg, (232, 206, 140), t)
    a = np.array(im).astype(np.float32) * (.62 + .55 * T.noise(h, w, 120, seed + 3, 5))[..., None]; return T.keep(name, Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)))
def lancet(x, z, w, h, n=20):
    """A pointed arch outline."""
    r = w * 1.05; sp = z + h - math.sqrt(max(0, r * r - (r - w / 2) ** 2)); t1 = math.acos((r - w / 2) / r); R = [(x + w / 2 - r + r * math.cos(t), sp + r * math.sin(t)) for t in np.linspace(0, t1, n // 2)]; return [(x - w / 2, z), (x + w / 2, z)] + R + [(2 * x - a, b) for a, b in R[::-1][1:]]

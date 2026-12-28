"""The interface, built as real things: frames, plaques, a pocket watch, Tess's map, notebook, bell and desk. things.py NAMES..."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from people import *; from stage import *; import shoot as SH; import cv2; from PIL import Image, ImageDraw, ImageFont
UI = os.path.join(SH.OUT, '..', 'ui'); os.makedirs(UI, exist_ok=True); T_ = {}
def thing(w, h, cy=0, k=200, smp=48, persp=False, warm=1.):
    def d(f): T_[f.__name__] = (f, w, h, cy, k, smp, persp, warm); return f
    return d
def board(name, color, axis='x', rough=.42):
    s = (.10, 1, 1) if axis == 'x' else (1, 1, .10); m, n, l, p, co, _ = base(name, color, rough, spec=.45); a = mottle(n, l, rgb(n, color), noise(n, l, co, 70, 6, s), .42, 1.55); l.new(mottle(n, l, a, noise(n, l, co, 14, 3, s), .7, 1.25), p.inputs['Base Color']); bump(n, l, p, [(noise(n, l, co, 110, 4, s), .35, .0014), (noise(n, l, co, 25, 3), .2, .003)]); return m
def put(name, F, box, mat, h=.02): co, f = solid(F, *box, h); return mesh(name, co, f, mat)
def slab_(name, c, half, mat, r=.03, h=.022, R=None, wear=.0):
    c = V(*c); F = boxy(c, half, r, R); G = grow(F, lambda q: wear * wob(q, 4, 3)) if wear else F; m = np.abs(V(*half)).max() if R is not None else None; e = V(m, m, m) if m else V(*half); return put(name, G, (c - e - .1, c + e + .1), mat, h)
def screw(x, y, z, mat, r=.07, a=40): raw_mesh('scr', [spun([(0, .045), (r * .6, .04), (r, .01), (r * 1.1, 0)], (x, y, z), (0, 0, 1), 20)], mat); t = math.radians(a); d = V(math.cos(t), math.sin(t), 0) * r * .8; raw_mesh('slot', [tube([V(x, y, z + .045) - d, V(x, y, z + .045) + d], .012, 6)], plain('dk', (.03, .015, .005), .8))
@thing(6, 6)
def frame():
    """The shadow-box: walnut boards, mitred, with a brass bead inside and brass corners."""
    W, br = .46, BRASS()
    for s in (1, -1):
        for ax in 'xy':
            m = board('b' + ax, WAL * .85, ax if ax == 'x' else 'z'); c = V(0, s * (3 - W / 2), 0) if ax == 'x' else V(s * (3 - W / 2), 0, 0); H = V(3, W / 2, .22) if ax == 'x' else V(W / 2, 3, .22); F = boxy(c, H - .0, .07); n = V(1, 0, 0) if ax == 'x' else V(0, 1, 0)
            def G(q, F=F, ax=ax, s=s):
                a = q[..., 0] if ax == 'x' else q[..., 1]; b = (q[..., 1] if ax == 'x' else q[..., 0]) * s; groove = .035 * np.exp(-((b - 2.70) / .035) ** 2); cut = np.abs(a) - b + .008; return np.maximum(F(q) + groove + .010 * wob(q, 3, 2), cut * .7)
            put('bd', G, (c - H - .1, c + H + .1), m, .024); e = 3 - W - .02; raw_mesh('bead', [tube([V(-e, s * e, .10), V(e, s * e, .10)] if ax == 'x' else [V(s * e, -e, .10), V(s * e, e, .10)], .05, 10)], br)
    for x in (1, -1):
        for y in (1, -1): slab_('cn', (x * 2.64, y * 2.955, .20), (.36, .05, .05), br, .02) if 0 else None; put('c1', lambda q, x=x, y=y: np.maximum(np.minimum(boxy((x * 2.62, y * 2.80, .235), (.34, .13, .02), .015)(q), boxy((x * 2.80, y * 2.62, .235), (.13, .34, .02), .015)(q)), -1e3), ((x * 2.62 - .5, y * 2.62 - .5, .1), (x * 2.62 + .5, y * 2.62 + .5, .4)), br, .02); screw(x * 2.80, y * 2.80, .25, br, .06, 40); screw(x * 2.40, y * 2.80, .25, br, .045, 10); screw(x * 2.80, y * 2.40, .25, br, .045, 75)
@thing(12, 1.2)
def rail(): slab_('r', (0, 0, 0), (6.4, .62, .2), board('b', WAL * .8), .05, .04, wear=.01); raw_mesh('ln', [tube([V(-7, y, .2), V(7, y, .2)], .022, 8) for y in (-.50, .50)], BRASS())
def plate(w, h, fill, rim=.07, r=.06, cut=.20, scr=True, z=.0):
    br = BRASS(); O = lambda q, w=w, h=h, cut=cut: np.maximum(np.maximum(np.abs(q[..., 0]) - w, np.abs(q[..., 1]) - h), (np.abs(q[..., 0]) + np.abs(q[..., 1]) - (w + h - cut)) * .7071)
    def S(o, z0, z1, rd): return lambda q: (lambda a, b: np.maximum(np.maximum(a, b), (a + b) * .7071 + rd * .7))(o(q), np.abs(q[..., 2] - (z0 + z1) / 2) - (z1 - z0) / 2)
    I = lambda q: O(q, w - rim, h - rim, cut); put('rim', carve(S(O, 0, .16, .03), S(I, .08, .4, .0), .015), ((-w - .1, -h - .1, -.05), (w + .1, h + .1, .3)), br, .018); put('fill', S(lambda q: O(q, w - rim * .7, h - rim * .7, cut), .02, .11, .0), ((-w, -h, 0), (w, h, .2)), fill, .022)
    if scr: [screw(x * (w - .19), 0, .11, br, .055, 30 + 50 * x) for x in (1, -1)]
@thing(5, 1.7)
def plaque(): plate(2.45, .80, metal('old', (.62, .40, .15), .42), .08)
def enam(c): m = plain('en', c, .16, spec=.7); p = m.node_tree.nodes['Principled BSDF']; p.inputs['Coat Weight'].default_value = .6; p.inputs['Coat Roughness'].default_value = .08; return m
@thing(3.4, 1.2)
def red(): plate(1.65, .55, enam(OX * 1.15), .06, cut=.16, scr=False)
@thing(3.4, 1.2)
def blue(): plate(1.65, .55, enam(PETROL * .95), .06, cut=.16, scr=False)
@thing(6, 6)
def cover():
    """Tess's notebook binding: oxblood leather, stitched round, brass corners."""
    lea = cloth('lea', OX * .8, 'leather'); W = .34; F = lambda q: np.maximum(boxy((0, 0, 0), (2.97, 2.97, .12), .10)(q), -(boxy((0, 0, 0), (3 - W, 3 - W, 2), .1)(q))); put('cv', grow(F, lambda q: .012 * wob(q, 6, 3)), ((-3.1, -3.1, -.3), (3.1, 3.1, .3)), lea, .028); th = plain('th', ANT * .9, .8); T = []; e = 2.80; n = 30
    for i in range(n):
        a, b = -e + 2 * e * (i + .2) / n, -e + 2 * e * (i + .8) / n
        for s in (1, -1): T += [tube([V(a, s * e, .10), V((a + b) / 2, s * e, .135), V(b, s * e, .10)], .018, 6), tube([V(s * e, a, .10), V(s * e, (a + b) / 2, .135), V(s * e, b, .10)], .018, 6)]
    raw_mesh('st', T, th); br = BRASS()
    for x in (1, -1):
        for y in (1, -1): put('cr', lambda q, x=x, y=y: np.maximum(boxy((x * 2.74, y * 2.74, .02), (.27, .27, .16), .05)(q), -(q[..., 0] * x + q[..., 1] * y - 5.18) * .7071), ((x * 2.74 - .4, y * 2.74 - .4, -.3), (x * 2.74 + .4, y * 2.74 + .4, .3)), br, .018); screw(x * 2.84, y * 2.84, .175, br, .04)
@thing(2.6, 3.0, .15, 160)
def watch():
    br = BRASS(); face = plain('face', PARCH, .5); up = V(0, 0, 1); raw_mesh('case', [spun([(1.18, -.2), (1.22, .02), (1.20, .14), (1.10, .20), (1.02, .16), (1.0, .06)], (0, 0, 0), up, 80)], br); raw_mesh('f', [spun([(0, .05), (1.02, .05)], (0, 0, 0), up, 60)], face); raw_mesh('cr', [spun([(.10, 0), (.10, .14), (.17, .15), (.18, .32), (.12, .36), (0, .37)], (0, 1.16, 0), (0, 1, 0), 24), ringt(V(0, 1.55, 0), .20, (0, .1, 1), .045, 40)], br); ink = plain('ink', MID * .4, .8)
    raw_mesh('tk', [tube([V(math.sin(a), math.cos(a), 0) * (.86 if i % 3 else .76) + V(0, 0, .055), V(math.sin(a), math.cos(a), 0) * .95 + V(0, 0, .055)], .018 if i % 3 else .032, 6) for i, a in enumerate(np.linspace(0, 2 * math.pi, 13)[:-1])], ink)
def tilt(P, rx=0, ry=0, rz=0): R = turn((0, 0, 1), rz) @ turn((0, 1, 0), ry) @ turn((1, 0, 0), rx); return R
@thing(3, 3, 0, 110)
def lens():
    br = BRASS(); c = V(-.35, .35, 0); up = unit((.12, .18, 1)); d = unit((.72, -.72, -.05)); raw_mesh('r', [ringt(c, .86, up, .10, 70), ringt(c, .80, up, .05, 70)], br); raw_mesh('g', [spun([(0, .10), (.4, .08), (.82, 0)], c, up, 50)], plain('gl', (.45, .65, .70), .04, spec=1, alpha=.28)); rod('h1', c + d * .92, d, [(.09, 0), (.12, .05), (.09, .12), (.09, .25)], br); rod('h2', c + d * 1.14, d, [(.10, 0), (.15, .1), (.13, .45), (.17, .85), (.10, .98), (0, 1.0)], wood('w', OX * .7))
def rod(name, A, d, prof, mat): raw_mesh(name, [spun(prof, A, d)], mat)
def picture(name, im, w, h, at=(0, 0, 0), R=np.eye(3), bend=None, nx=40, rough=.8):
    """A sheet of paper with something drawn on it."""
    X, Y = np.meshgrid(np.linspace(-w / 2, w / 2, nx), np.linspace(-h / 2, h / 2, nx)); Z = bend(X, Y) if bend else X * 0; co = np.stack([X, Y, Z], -1).reshape(-1, 3) @ R.T + V(*at); f = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(nx - 1) for i in range(nx - 1)]; o = raw_mesh(name, [(co, f)], None, False); me = o.data; uv = me.uv_layers.new(name='UV'); U = np.stack([X / w + .5, Y / h + .5], -1).reshape(-1, 2)
    for l in me.loops: uv.data[l.index].uv = U[l.vertex_index]
    p_ = f'{UI}/_{name}.png'; im.save(p_); m, n, l, p, co_, _ = base(name, (1, 1, 1), rough, spec=.2); t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(p_); l.new(t.outputs['Color'], p.inputs['Base Color']); l.new(t.outputs['Alpha'], p.inputs['Alpha']); me.materials.clear(); me.materials.append(m); x = o.modifiers.new('t', 'SOLIDIFY'); x.thickness = .0012; return o
FONT = lambda s, f='fell': ImageFont.truetype(f'{TTF}/{f}.ttf', s)
TTF = os.path.join(SH.OUT, '..', '..', 'pup', 'ttf')
def paperimg(w, h, rag=6, seed=1, tone=(231, 215, 181)):
    r = np.random.RandomState(seed); n = lambda s: (lambda a: a / a.std())(cv2.GaussianBlur(r.normal(size=(h, w)).astype(np.float32), (0, 0), s)); a = np.ones((h, w, 3), np.float32) * tone; a += (n(60) * 5 + n(12) * 2.4 + n(1) * 1.8)[..., None] * (1, 1.05, 1.3); yy, xx = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) - rag - n(9) * rag * .30 - n(3) * rag * .12; a -= (np.exp(-np.maximum(e, 0) / 26) * 46)[..., None] * (.6, .85, 1.1); return Image.fromarray(np.dstack([np.clip(a, 0, 255), np.clip(e, 0, 1) * 255]).astype(np.uint8))
@thing(3, 3, 0, 110)
def map():
    """The architect's drawing of the house, folded in four. The shapes match the big one in ../rooms/house.py."""
    im = paperimg(900, 640, 4); d = ImageDraw.Draw(im); k = (40, 58, 70); roof = (62, 110, 122); W = 11; L = lambda *p, w=W: d.line(p, fill=k, width=w, joint='curve')
    d.rectangle([28, 28, 871, 611], outline=(120, 96, 66), width=5)
    d.polygon([(205, 262), (262, 190), (330, 190), (352, 110), (548, 110), (570, 190), (638, 190), (695, 262)], fill=roof, outline=k); L((205, 262), (262, 190), (330, 190), (352, 110), (548, 110), (570, 190), (638, 190), (695, 262), (205, 262))
    d.rectangle([385, 150, 515, 236], fill=(238, 224, 190), outline=k, width=9); L((400, 110), (400, 86), (500, 86), (500, 110)); L((450, 86), (450, 58))
    for x in (270, 610): d.rectangle([x, 100, x + 26, 200], fill=(238, 224, 190), outline=k, width=8)
    d.rectangle([222, 262, 678, 500], outline=k, width=W); L((222, 381), (678, 381)); L((412, 262), (412, 381)); L((488, 262), (488, 381)); L((374, 381), (374, 500)); L((526, 381), (526, 500)); d.rectangle([416, 268, 484, 376], fill=(214, 160, 70)); d.pieslice([688, 330, 852, 494], 180, 360, fill=roof, outline=k, width=9); d.rectangle([688, 412, 852, 500], outline=k, width=W); L((770, 334), (770, 412), w=6)
    d.polygon([(52, 470), (128, 404), (204, 470)], fill=(150, 92, 62), outline=k); L((52, 470), (128, 404), (204, 470)); d.rectangle([64, 470, 192, 560], outline=k, width=W); L((40, 584), (860, 584), w=6); L((222, 500), (200, 560), w=6)
    a = np.array(im).astype(float); a[:, 225:450, :3] *= .86; a[:, 675:, :3] *= .86
    for x in (225, 450, 675): a[:, x - 3:x + 3, :3] *= .72
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8), im.mode)
    picture('map', im, 2.8, 2.0, (0, 0, 0), tilt(0, -8, 0, 10), lambda X, Y: .20 * np.abs(((X / 2.8 + .5) * 4 + 0) % 2 - 1) + .03 * Y * Y, 41)
@thing(3, 3, 0, 110)
def notebook():
    R = tilt(0, -10, 18, -12); g = lambda *p: R @ V(*p); lea = cloth('lea', OX * 1.2, 'leather'); br = BRASS(); put('b', boxy(g(0, 0, 0), (.82, 1.10, .16), .05, R), ((-1.6, -1.6, -1), (1.6, 1.6, 1)), lea, .024); put('pg', boxy(g(.04, 0, 0), (.82, 1.05, .11), .01, R), ((-1.6, -1.6, -1), (1.6, 1.6, 1)), plain('pp', PARCH * .9, .8), .022); raw_mesh('el', [tube([g(.52, -1.11, -.1), g(.52, -1.11, .165), g(.52, 1.11, .165), g(.52, 1.11, -.1)], .03, 8)], cloth('e', OCHRE, 'knit')); d = g(0, 1, 0); A = g(.98, -.95, .06); rod('pc', A, d, [(0, -.0), (.02, .05), (.085, .25), (.085, 1.75), (.09, 1.76), (.09, 1.9), (.07, 1.91), (.075, 2.04), (0, 2.06)], plain('pcl', OCHRE, .4)); rod('pt', A, d, [(0, 0), (.02, .04), (.07, .22), (.086, .25)], plain('tip', PARCH * .7, .7)); rod('pf', A, d, [(.093, 1.74), (.095, 1.9)], br)
    im = Image.new('RGBA', (300, 200), (231, 215, 181, 255)); q = ImageDraw.Draw(im); q.rectangle([10, 10, 289, 189], outline=(105, 47, 58), width=6); q.text((150, 100), 'T.A.', font=FONT(110), fill=(40, 30, 36), anchor='mm'); picture('lab', im, .85, .56, g(-.12, .42, .172), R)
@thing(3, 3, 0, 110)
def seal():
    R = tilt(0, -8, -6, -9); g = lambda *p: R @ V(*p); im = paperimg(900, 600, 5, 4); q = ImageDraw.Draw(im); q.line([(12, 20), (450, 340), (888, 20)], fill=(120, 96, 66), width=6); q.line([(12, 585), (330, 262)], fill=(168, 142, 104), width=4); q.line([(888, 585), (570, 262)], fill=(168, 142, 104), width=4); picture('env', im, 2.75, 1.85, (0, 0, 0), R, lambda X, Y: .05 * np.cos(X * 1.2)); wx = enam(lin('#8E1F2A') * 1.1); c = g(0, -.10, .10); F = blend(*[ell(c + R @ V(.36 * math.cos(a), .36 * math.sin(a), 0), (.17 + .05 * math.sin(a * 3 + 1), .17, .10)) for a in np.linspace(0, 2 * math.pi, 10)[:-1]], ell(c, (.40, .40, .12)), k=.10); up = R @ V(0, 0, 1); F = carve(F, lambda q_: np.maximum(np.abs(np.linalg.norm((q_ - c) - ((q_ - c) @ up.astype(np.float32))[..., None] * up.astype(np.float32), axis=-1) - .30) - .02, -((q_ - c) @ up.astype(np.float32)) + .08), .02); put('wax', F, (c - .75, c + .75), wx, .016)
    raw_mesh('ey', [tube([c + R @ V(x, y * s, .13) for x, y in zip(np.linspace(-.2, .2, 12), .11 * np.sin(np.linspace(0, math.pi, 12)))], .018, 6) for s in (1, -1)] + [spun([(0, .05), (.05, 0), (0, -.05)], c + up * .12, n=12)], wx)
def desklight(): world((.10, .15, .20), .45); light('AREA', (-.62, -.75, .62), (-.15, 0, 0), 15, (1, .68, .36), .16); light('AREA', (1.0, -.9, .8), (.2, 0, 0), 9, (.38, .62, 1), .5); camera((0, -1.62, 0), (0, 0, 0), 50, ortho=1.62)
@thing(16, 9, 0, 100, 40, desklight)
def desk():
    """Tess's desk from above: everything else in the game is laid on it."""
    br = BRASS(); r = np.random.RandomState(4)
    for i in range(6): slab_('pl', (r.uniform(-.2, .2), -3.75 + i * 1.5, -.3), (9, .742, .2), board('w%d' % i, WAL * r.uniform(.62, .92)), .03, .06, wear=.012)
    slab_('blot', (0, 0, -.08), (6.1, 3.65, .04), cloth('bl', PETROL * .42, 'felt'), .03, .05); [put('bc', lambda q, x=x, y=y: np.maximum(boxy((x * 5.65, y * 3.2, -.03), (.62, .62, .05), .02)(q), -(q[..., 0] * x + q[..., 1] * y - 8.95) * .7071), ((x * 5.65 - .8, y * 3.2 - .8, -.2), (x * 5.65 + .8, y * 3.2 + .8, .2)), cloth('lc', OX * .7, 'leather'), .035) for x in (1, -1) for y in (1, -1)]
    up = V(0, 0, 1); c = V(6.95, -3.15, -.1); cup = plain('cup', PARCH * .8, .12, spec=.8); raw_mesh('sc', [spun([(0, .03), (.6, .04), (.98, .16), (1.0, .19), (.95, .19), (.6, .09)], c, up, 60), spun([(.36, .08), (.56, .35), (.66, .75), (.68, .84), (.63, .82), (.55, .5)], c, up, 60), tube([c + V(.60, .1, .65), c + V(1.0, .22, .62), c + V(.98, .30, .35), c + V(.55, .15, .25)], .06, 10)], cup); raw_mesh('tea', [spun([(0, .70), (.61, .70)], c, up, 40)], plain('tea', (.09, .022, .005), .06, spec=.8)); raw_mesh('ln', [ringt(c + V(0, 0, .845), .65, up, .02, 60), ringt(c + V(0, 0, .17), .93, up, .02, 60)], br)
    d = unit((.38, .92, 0)); A = V(-7.55, -2.9, .02); rod('pc', A, d, [(0, 0), (.02, .05), (.085, .25), (.085, 2.35), (.09, 2.36), (.09, 2.5), (.07, 2.51), (.075, 2.66), (0, 2.68)], plain('pcl', OCHRE * .9, .4)); rod('pt', A, d, [(0, 0), (.02, .04), (.07, .22), (.087, .25)], plain('tip', PARCH * .7, .7)); rod('pf', A, d, [(.093, 2.34), (.095, 2.5)], br)
    c = V(-7.05, 3.25, -.1); raw_mesh('cs', [spun([(0, .02), (.75, .03), (.80, .12), (.74, .13), (.30, .08), (.22, .12), (.22, .5), (.17, .52)], c, up, 50), ringt(c + V(-.95, .1, .1), .18, up, .045, 30)], br); w = plain('wax', (.80, .70, .50), .5); m = w.node_tree.nodes['Principled BSDF']; m.inputs['Emission Color'].default_value = (1, .55, .2, 1); m.inputs['Emission Strength'].default_value = .25; raw_mesh('cd', [spun([(.165, .3), (.17, .9), (.15, .94), (.08, .90), (0, .90)], c, up, 30)], w); f = plain('fl', (1, .6, .2), .5, emit=0); q = f.node_tree.nodes['Principled BSDF']; q.inputs['Emission Color'].default_value = (1, .60, .22, 1); q.inputs['Emission Strength'].default_value = 14; raw_mesh('fl', [spun([(0, .9), (.06, 1.0), (.05, 1.1), (0, 1.35)], c + V(.02, 0, 0), up, 14)], f); light('POINT', tuple(B(np.array([c + V(.1, -.1, 1.6)]))[0]), None, .9, (1, .55, .22), .03)
    c = V(7.05, 3.2, -.05); sh = plain('shell', lin('#D9B99A'), .35); T = [tube(line([c + V(0, -.45, 0), c + V(math.sin(a) * .35, -.45 + math.cos(a) * .55, .18), c + V(math.sin(a) * .72, -.45 + math.cos(a) * 1.02, .05)], 9), np.linspace(.05, .13, 9), 8) for a in np.radians(np.linspace(-62, 62, 11))]; raw_mesh('sh', T, sh); c = V(7.45, .75, -.02); b = [put('stn', ell(V(*c) + V(dx, dy, 0), (a, b_, .13)), ((c[0] + dx - .5, c[1] + dy - .5, -.3), (c[0] + dx + .5, c[1] + dy + .5, .4)), plain('st', lin(k), .45), .03) for dx, dy, a, b_, k in ((0, 0, .36, .27, '#4F6470'), (-.55, -.38, .22, .28, '#8A8378'), (.12, -.62, .27, .2, '#698C9C'))]
def shot(n):
    f, w, h, cy, k, smp, persp, warm = T_[n]; fresh(); PP.FINE[0] = 1.; f(); world((.30, .30, .30), .55)
    if persp: persp()
    else: light('AREA', (-.55, -1.3, .95), (0, 0, 0), 15 * warm * max(1, w / 6) ** 1.4, (1, .86, .66), .5); light('AREA', (.9, -1.0, -.3), (0, 0, 0), 5 * max(1, w / 6) ** 1.4, (.55, .78, 1), .8); c = camera((0, -4, cy * .1), (0, 0, cy * .1), 50, ortho=max(w, h) * .1)
    render(f'{UI}/{n}.exr', int(w * k), int(h * k), smp, bounces=5); x, a = SH.finish(f'{UI}/{n}.exr'); Image.fromarray((np.dstack([x, a]) * 255 + .5).astype(np.uint8)).save(f'{UI}/{n}.png'); os.remove(f'{UI}/{n}.exr'); print('THING', n, flush=True)
import human as PP
if __name__ == '__main__':
    import traceback
    for n in sys.argv[1:] or list(T_):
        try: shot(n)
        except Exception: print('FAILED', n); traceback.print_exc(limit=-3)

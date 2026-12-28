"""The house map: Gullwick House as a doll's house with its front taken off, on its cliff above the boathouse.
   python house.py wide|tall [k=.5] [samples=48]    photographs the shell, with a hole where each room's own picture goes
   python house.py export ../..                      writes img/ui/house-*.webp and the places in js/house.js
   The rooms are left empty on purpose. The game puts tonight's picture of each room behind its hole, so the map can't disagree with the room."""
import sys, os, json, re; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from things import *; from boathouse import rock, lighthouse; import kit, stage, mats, develop as DV, oidn, cv2; from PIL import Image
D = 30.                                                     # how far away the camera stands from the cut
W_ = .30                                                    # how thick a wall or a floor is
DEEP = .85                                                  # how deep the empty rooms are
WIDE = dict(size=(1600, 900), x=(-15.35, 15.0), top=13.35, eye=4.4, sea=-3.35, land=0., gh=3.0,
    rooms=dict(kitchen=(-7.95, 0, -2.85, 2.9), hall=(-2.55, 0, 2.55, 2.9), gallery=(2.85, 0, 7.95, 2.9), library=(-7.95, 3.2, -1.62, 6.2), study=(1.62, 3.2, 7.95, 6.2), attic=(-3.75, 6.5, 3.75, 9.5), conservatory=(9.3, 0, 14.3, 2.9), boathouse=(-14.55, -2.55, -9.45, .3)), stair=(-1.32, 3.2, 1.32, 6.2))
TALL = dict(size=(1000, 1500), x=(-8.95, 8.95), top=16.6, eye=3.4, sea=-9.4, land=-3.6, gh=4.2,
    rooms=dict(kitchen=(-7.95, 0, -2.85, 4.0), hall=(-2.55, 0, 2.55, 4.0), gallery=(2.85, 0, 7.95, 4.0), library=(-7.95, 4.3, -1.42, 8.3), study=(1.42, 4.3, 7.95, 8.3), attic=(-4.3, 8.6, 4.3, 12.4), conservatory=(.75, -6.8, 7.95, -2.95), boathouse=(-7.95, -8.5, -1.1, -4.6)), stair=(-1.12, 4.3, 1.12, 8.3))
LINING = dict(kitchen=(.055, .20, .17), hall=(.20, .095, .045), gallery=(.17, .040, .085), library=(.36, .29, .19), study=(.17, .13, .06), attic=(.16, .09, .05), conservatory=(.30, .33, .27), boathouse=(.15, .15, .13))
GLOWS = dict(kitchen=(1, .66, .34), hall=(1, .60, .27), gallery=(1, .52, .27), library=(1, .60, .26), study=(1, .62, .28), attic=(.62, .74, .86), conservatory=(.40, .86, .66), boathouse=(.55, .74, .86))
def slates(name='slates', w=1024, seed=12):
    """Small slates in rows, a few of them slipped."""
    r = np.random.RandomState(seed); a = np.zeros((w, w, 3), np.float32); H, L = 32, 44; n = T.noise(w, w, 60, seed, 5)
    for i in range(w // H):
        for j in range(-1, w // L + 2):
            x = j * L + (L // 2 if i % 2 else 0) + r.randint(-2, 3); q = r.uniform(.70, 1.18); c = np.array(((62, 78, 90), (54, 70, 84), (70, 82, 88), (50, 74, 78))[r.randint(4)]) * q; y0 = i * H; a[y0:y0 + H, max(0, x):max(0, x + L)] = c; a[y0:y0 + H, max(0, x):max(0, x + 2)] *= .35; a[y0 + H - 4:y0 + H, max(0, x):max(0, x + L)] *= .42; a[y0:y0 + 3, max(0, x):max(0, x + L)] *= 1.25
    return T.keep(name, Image.fromarray(np.clip(a * (.55 + .85 * n[..., None]), 0, 255).astype(np.uint8)))
def mats_():
    M = type('M', (), {})(); M.st = paper(T.masonry(), .8, rep=(1 / 9, 1 / 9), tint=(1.25, 1.2, 1.08), spec=.3, bump=.5); M.trim = plaster((.40, .40, .34), .7, .45, .8, .3); M.slate = paper(slates(), .45, rep=(1 / 3.1, 1 / 3.1), spec=.5, bump=.8); M.lead = worn('verd', (.085, .215, .180), .5, .4, (.045, .08, .06)); M.b = brass(.3); M.dk = paint((.018, .026, .028), .4); M.wal = wood((.16, .075, .035), 'x', .4, 1.2); M.walz = wood((.16, .075, .035), 'z', .4, 1.2); M.cream = plaster((.52, .45, .33), .75, .3, 1.5, .25); M.rock = plaster((.115, .125, .118), .75, .7, 1.1, .8); M.brick = plaster((.26, .11, .06), .8, .4, 3); M.boards = paper(T.planks('hboards', (96, 92, 80), 6, 4, .28, 5, 128, vertical=False), .8, rep=(1 / 6, 1 / 4), bump=.5)
    m = bpy.data.materials.new('hole'); m.use_nodes = True; n = m.node_tree.nodes; h = n.new('ShaderNodeHoldout'); m.node_tree.links.new(h.outputs[0], n['Material Output'].inputs[0]); M.hole = m; return M
def quad(P, mat, uv=None): return mesh(P, [[0, 1, 2, 3]], mat, uv=uv)
def wallface(x0, x1, z0, z1, y, mat): return quad([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], mat, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)])
def hole(L, M, name, box_, poly=None):
    """One empty room: a coloured lining, a brass bead round the cut, a lamp nobody can see and a hole at the back."""
    x0, z0, x1, z1 = box_; P = poly or [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]; n = len(P); c = LINING[name]; lin = plaster(tuple(c), .7, .3, 2, .2); fl = wood((.17, .085, .04), 'x', .35, 2.2)
    e = lambda p: (p[0] + (.015 if p[0] < (x0 + x1) / 2 else -.015), p[1] + (.015 if p[1] < (z0 + z1) / 2 else -.015))     # a hair inside the woodwork
    for i in range(n): (a, b), (c_, d) = e(P[i]), e(P[(i + 1) % n]); quad([(a, 0, b), (c_, 0, d), (c_, DEEP, d), (a, DEEP, b)], fl if abs(b - d) < .01 and b < z0 + .1 else lin)
    mesh([(a, DEEP, b) for a, b in P], [list(range(n))], M.hole); rod([(a, -.03, b) for a, b in P + P[:1]], .042, M.b, 8)
    with lit('base'): o = light('AREA', ((x0 + x1) / 2, DEEP - .06, (z0 + z1) / 2), ((x0 + x1) / 2, -5, (z0 + z1) / 2), 46 * (x1 - x0) * (z1 - z0) / 15, GLOWS[name], (x1 - x0) * .9, None, (z1 - z0) * .85); o.visible_camera = False; [light('POINT', (q, .30, z0 + (z1 - z0) * .5), None, 12, GLOWS[name], .25) for q in (x0 + .8, x1 - .8)]
def chimney(M, x, z, h, y, n=3, w=1.0): box(x, y, z, w, .8, h, M.st, .02); wallface(x - w / 2, x + w / 2, z, z + h, y - .405, M.st); [box(x, y, z + h + .14 * i, w + .28 - .16 * i, .8 + .28 - .16 * i, .14, M.trim, .02) for i in range(2)]; [turn(x + (i - (n - 1) / 2) * .30, y, z + h + .28, [(.10, 0), (.13, .1), (.09, .42), (.12, .46), (.10, .5)], M.brick, 12) for i in range(n)]
def slope(M, P, mat=None):
    """A piece of roof: eaves left, eaves right, ridge right, ridge left. Slates run along the eaves."""
    P = [np.array(p, float) for p in P]; L = np.linalg.norm(P[3] - P[0] - np.array([(P[3] - P[0])[0], 0, 0])); mesh(P, [[0, 1, 2, 3]], mat or M.slate, uv=[(P[0][0], 0), (P[1][0], 0), (P[2][0], L), (P[3][0], L)])
def house(L, M):
    R = L['rooms']; g, u, a = R['hall'], R['library'], R['attic']; X = 8.25; z1, z2, z3 = u[1], a[1], a[3]
    # what holds it up: floors with a stone string course, party walls edged in walnut
    for z in (z1, z2): box(0, .5, z - W_, 2 * X, 1.1, W_, M.cream, .01); box(0, -.10, z - W_ + .05, 2 * X + .34, .22, W_ - .10, M.trim, .03); box(0, -.24, z - W_ + .17, 2 * X + .5, .10, .07, M.lead, .02)
    box(0, .5, -.34, 2 * X + .3, 1.2, .34, M.trim, .03); box(0, -.10, -.42, 2 * X + .7, .5, .2, M.trim, .03)
    for r in ('kitchen', 'hall'): x = R[r][2]; box(x + W_ / 2, .5, 0, W_, 1.0, z1 - W_, M.wal, .01); box(x + W_ / 2, -.03, 0, W_ * .5, .06, z1 - W_, M.walz, .02)
    S = L['stair']
    for x in (u[2], S[2]): w = S[0] - u[2]; box(x + w / 2, .5, z1, w, 1.0, z2 - W_ - z1, M.wal, .01); box(x + w / 2, -.03, z1, w * .5, .06, z2 - W_ - z1, M.walz, .02)
    for s in (-1, 1):
        box(s * (X + .02), .5, 0, .62, 1.15, z2 - W_, M.st, .02); wallface(*sorted((s * (X - .30), s * (X + .33))), 0, z2 - W_, -.08, M.st); n = int((z2 - W_) / .52)
        for i in range(n): w = (.62, .44)[i % 2]; box(s * (X + .36 - w / 2), -.12, i * (z2 - W_) / n + .02, w, .12, (z2 - W_) / n - .05, M.trim, .03)
        rod([(s * (X + .50), -.16, z2 - .3), (s * (X + .50), -.16, .1)], .05, M.lead, 8); [box(s * (X + .50), -.16, q, .17, .15, .07, M.lead, .02) for q in (.7, z1 + .4, z2 - .8)]
    # the wings' roofs, hipped, and a chimney on each
    e, h = z2 - .02, (z3 - z2) * .80
    for s in (-1, 1):
        A = [(s * (X + .75), -.45, e), (s * (a[2] + .2), -.45, e), (s * (a[2] - .4), 2.6, e + h), (s * (X - 1.6), 2.6, e + h)]; slope(M, A if s < 0 else [A[1], A[0], A[3], A[2]]); quad([A[0], (s * (X + .75), 5, e), (s * (X - 1.6), 3.4, e + h), A[3]], M.slate, [(0, 0), (3, 0), (3, 2), (0, 2)]); rod([A[0], A[3]], .075, M.lead, 8); rod([A[3], A[2]], .10, M.lead, 8); box(s * (X + .75 + a[2]) / 2, -.46, e - .13, X + .95 - a[2], .16, .16, M.lead, .03); chimney(M, s * (X - 2.2), e + h * .55, h * .45 + 1.35, 2.2, 3)
        # one dormer with a light on
        dx = s * (X - 1.55 if L is TALL else X - 1.75); dz = e + .32; box(dx, .75, dz, 1.0, 1.9, 1.0, M.trim, .02); slab([(dx - .66, dz + 1.0), (dx + .66, dz + 1.0), (dx, dz + 1.62)], .60, 2.2, M.lead, .02); slab(rect(dx, dz + .16, .62, .76), -.23, .03, glow((1, .66, .28), 3.2), 0); hollow(rect(dx, dz + .10, .78, .90), rect(dx, dz + .16, .62, .76), -.25, .08, M.trim, .01); [box(dx, -.27, dz + .52, .62, .04, .045, M.dk, 0), box(dx, -.27, dz + .16, .045, .04, .76, M.dk, 0)]
    # the attic: a steep roof cut straight through
    k = .62; P = [(a[0], a[1]), (a[2], a[1]), (a[2] - k, a[3]), (a[0] + k, a[3])]; O = [(a[0] - .62, z2 - .1), (a[2] + .62, z2 - .1), (a[2] - k + .42, a[3] + .34), (a[0] + k - .42, a[3] + .34)]; I = [(p[0] + s * .0, p[1]) for p, s in zip(P, (-1, 1, 1, -1))]
    hollow(O, I, .5, 1.0, M.wal, .01); O2 = [(O[0][0] - .16, O[0][1]), (O[1][0] + .16, O[1][1]), (O[2][0] + .14, O[2][1] + .16), (O[3][0] - .14, O[3][1] + .16)]; hollow(O2, O, .44, 1.2, M.lead, .02); [quad([(O2[i][0], .2, O2[i][1]), (O2[i][0], 4, O2[i][1]), (O2[j][0], 4, O2[j][1]), (O2[j][0], .2, O2[j][1])], M.slate) for i, j in ((0, 3), (1, 2))]
    [box(s * (a[2] - .02 - k * q), -.03, a[1] + (a[3] - a[1]) * q - .07, .34, .10, .14, M.walz, .02) for s in (-1, 1) for q in (.25, .5, .75)]
    hole(L, M, 'attic', a, P); [hole(L, M, r, R[r]) for r in ('kitchen', 'hall', 'gallery', 'library', 'study')]
    # the crown from the front of the house, with the gull on top
    z = a[3] + .5; w0 = a[2] - k + .1
    for i, (w, h) in enumerate(((2 * w0 * .86, .52), (2 * w0 * .60, .46), (2 * w0 * .36, .42))): box(0, 1.2, z, w, 1.6, h, M.st, .03); wallface(-w / 2, w / 2, z, z + h, .39, M.st); [box(w * q, .37, z + .04, .10, .10, h - .14, M.trim, .01) for q in np.linspace(-.46, .46, 9 - 2 * i)]; box(0, 1.2, z + h - .11, w + .22, 1.84, .13, M.trim, .02); z += h
    turn(0, 1.2, z, [(.80, 0), (.78, .22), (.60, .55), (.30, .80), (.13, .88), (.08, 1.15), (.02, 1.5), (0, 1.5)], M.lead, 28); sunburst(0, a[3] + .52, .78, M.b, .30, 15, 6, 174, .24)
    with group((0, 1.2, z + 1.40), 0, 0, 2.5): stuffedgull(-.02, 0, 0)
    # the stairs, with the great window behind them
    x0, z0, x1, z1_ = S; m = plaster((.10, .19, .18), .7, .3, 2, .2); red = cloth((.20, .025, .03)); y1 = 1.7; wallface(x0 - .2, x1 + .2, z0, z1_, y1, m); [quad([(x, 0, z0), (x, y1, z0), (x, y1, z1_), (x, 0, z1_)], m) for x in (x0, x1)]; [quad([(x0, 0, q), (x1, 0, q), (x1, y1, q), (x0, y1, q)], M.wal) for q in (z0, z1_)]; rod([(x0, -.03, z0), (x1, -.03, z0), (x1, -.03, z1_), (x0, -.03, z1_), (x0, -.03, z0)], .042, M.b, 8); H = z1_ - z0; w = x1 - x0
    zz, wh, ww = z0 + H * .20, H * .72, w * .44; J = arch(0, zz, ww, wh, 26); hollow(arch(0, zz - .10, ww + .30, wh + .25, 26), J, y1 - .06, .12, M.trim, .02); mesh([(q, y1 - .03, r) for q, r in J], [list(range(len(J)))], clean(paper(stairglass(), .5, emit=3.2)), uv=[((q + ww / 2) / ww, (r - zz) / wh) for q, r in J]); [box(q * ww / 3.4, y1 - .08, zz, .03, .05, wh * .93, M.dk, 0) for q in (-.5, .5)]; [box(0, y1 - .08, zz + wh * q, ww, .05, .03, M.dk, 0) for q in (.2, .4, .6, .8)]
    n = 9
    for f, (ya, s) in enumerate(((.95, 1), (1.35, -1))):
        for i in range(n): x = s * (x0 + .16 + (w - .32) * (i + .5) / n); zt = z0 + H / 2 * f + H / 2 * (i + 1) / n; st_ = (w - .32) / n; box(x, ya, zt - H / 2 / n - .10, st_ + .02, .40, H / 2 / n + .10, M.wal, .005); box(x, ya, zt - .01, st_ + .03, .26, .02, red, .004); rod([(x, ya - .19, zt), (x, ya - .19, zt + .42)], .013, M.b, 6)
        q = lambda i: (s * (x0 + .16 + (w - .32) * i / n), ya - .19, z0 + H / 2 * f + H / 2 * i / n + .46); rod([q(.3), q(n - .2)], .030, M.wal, 8)
    lamp((0, .55, z0 + H * .55), 34, (1, .62, .28), .15); o = light('AREA', (0, .1, z0 + H * .9), (0, 1.6, z0 + H * .3), 26, (1, .66, .34), w * .8); o.visible_camera = False
def glasshouse(L, M):
    a = L['rooms']['conservatory']; x0, z0, x1, z1 = a; xm, w = (x0 + x1) / 2, x1 - x0; f = M.lead
    hole(L, M, 'conservatory', a); box(xm, .5, z0 - .5, w + .6, 1.3, .5, M.st, .02); wallface(x0 - .3, x1 + .3, z0 - .5, z0, -.16, M.st); box(xm, .35, z0 - .10, w + .75, 1.5, .10, M.trim, .02); [box(x, .1, z0, .20, .34, z1 - z0, f, .03) for x in (x0 - .10, x1 + .10)]; box(xm, .1, z1, w + .5, .42, .16, f, .03)
    # a palm house roof: curved glass going up to a row of small upright panes, then a little raised cap with a crest along it
    def pane_(tint, haze):
        """Tinted glass with a little haze on it. It's worked out exactly, not sampled, so it comes out without speckles."""
        m = bpy.data.materials.new('pane'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; t, e, a_ = n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeEmission'), n.new('ShaderNodeAddShader'); t.inputs[0].default_value = (*tint, 1); e.inputs[0].default_value = (.30, .86, .80, 1); e.inputs[1].default_value = haze; l.new(t.outputs[0], a_.inputs[0]); l.new(e.outputs[0], a_.inputs[1]); l.new(a_.outputs[0], n['Material Output'].inputs[0]); return clean(m)
    near = [pane_((.80 * q, .97 * q, .92 * q), z) for q, z in ((1, .010), (.95, .022), (.88, .040), (.80, .085))]; far = pane_((.07, .15, .17), .006); pick = np.random.RandomState(8)
    v = 1. if L is WIDE else .82; b = z1 + .12; X, Y0, Y1 = w / 2 + .16, -.04, 3.5; ym = (Y0 + Y1) / 2; Q = [i / 9 for i in range(10)]
    bow = lambda x0_, y0_, z_, dx, dy, h: [(x0_ - dx * (1 - math.cos(t * math.pi / 2)), y0_ + dy * (1 - math.cos(t * math.pi / 2)), z_ + h * math.sin(t * math.pi / 2)) for t in Q]      # half width, front edge, height
    up = lambda x, y, z_, h: [(x, y, z_), (x, y, z_ + h)]
    S1 = bow(X, Y0, b, 1.25, 1.0, .98 * v); a1 = S1[-1]; S2 = up(a1[0], a1[1], a1[2] + .05, .30 * v); a2 = S2[-1]; S3 = bow(a2[0] + .07, a2[1] - .07, a2[2] + .05, .62, ym - a2[1] - .05, .50 * v); a3 = S3[-1]
    for C, n, m, r in ((S1, 14, 5, .026), (S2, 14, 5, .026), (S3, 10, 4, .024)):
        front = lambda s_, C=C: [(xm + s_ * x, y, z) for x, y, z in C]; back = lambda s_, C=C: [(xm + s_ * x, 2 * ym - y, z) for x, y, z in C]; side = lambda e, s_, C=C: [(xm + e * x, ym + s_ * (ym - y), z) for x, y, z in C]
        for g_, n_ in ((front, n), (lambda q: side(-1, -q), m), (lambda q: side(1, q), m)):
            for i in range(n_):
                A, B_ = g_(-1 + 2 * i / n_), g_(-1 + 2 * (i + 1) / n_); half = (len(A) - 1) // 2 if len(A) > 2 else 0
                for lo, hi in ((0, half), (half, len(A) - 1)):
                    if hi > lo: k = hi - lo + 1; mesh(A[lo:hi + 1] + B_[lo:hi + 1], [[q, k + q, k + q + 1, q + 1] for q in range(k - 1)], near[pick.choice(4, p=(.42, .30, .18, .10))] if g_ is front else far)
        A, B_ = back(1), back(-1); k = len(A); mesh(A + B_, [[q, k + q, k + q + 1, q + 1] for q in range(k - 1)], far)
        [rod(front(s_), r, f, 6) for s_ in np.linspace(-1, 1, n + 1)[1:-1]]; [rod(back(s_), r * .8, f, 5) for s_ in np.linspace(-1, 1, n // 2 + 1)[1:-1]]; [rod(side(e, s_), r, f, 6) for e in (-1, 1) for s_ in np.linspace(-1, 1, m + 1)[1:-1]]; [rod(g_(e), .048, f, 8) for g_ in (front, back) for e in (-1, 1)]
        ring = lambda x, y, z, q: rod([(xm - x, y, z), (xm + x, y, z), (xm + x, 2 * ym - y, z), (xm - x, 2 * ym - y, z), (xm - x, y, z)], q, f, 8); ring(*C[0], .055); ring(*C[-1], .05)
        if C is not S2: ring(*C[4], .022)
    # the crest along the top, and a finial at each end of it
    rl = a3[0]; box(xm, ym, a3[2], 2 * rl + .16, .20, .07, f, .02); n = max(3, round(2 * rl / .24)); [rod([(xm - rl + 2 * rl * (i + .5) / n + .09 * math.cos(t), ym - .02, a3[2] + .08 + .15 * math.sin(t)) for t in np.linspace(0, math.pi, 9)], .024, f, 5) for i in range(n)]
    for e in (-1, 1): turn(xm + e * rl, ym, a3[2] + .05, [(.10, 0), (.075, .08), (.04, .15), (.09, .25), (.05, .35), (.018, .56), (0, .56)], f, 12)
    # what's growing up into it, lit from below
    from furn import palm, broad; [palm(xm + x, ym + y, b + z, h * v, 13, k, (.05, .17, .075), droop=.8, wid=.08) for k, (x, y, z, h) in enumerate(((-w * .20, -.5, 0, 1.15), (w * .21, -.4, -.05, 1.1), (0, -.2, .30, 1.25)))]; [broad(xm + x, ym - .9, b - .10, .62 * v, 10, k, (.05, .155, .075), .20, .8) for k, x in enumerate((-w * .35, -w * .09, w * .09, w * .35))]
    [light('POINT', (xm + x, ym - 1.1, b + .30), None, 36, (1, .74, .36), .12) for x in (-w * .28, 0, w * .28)]; light('POINT', (xm, ym - .3, b + 1.35 * v), None, 26, (1, .92, .58), .2)
def boathouse_(L, M):
    a = L['rooms']['boathouse']; x0, z0, x1, z1 = a; xm, w = (x0 + x1) / 2, x1 - x0; H = 1.55; P = z0 - L['sea'] + .5
    hole(L, M, 'boathouse', a); [box(x, .5, z0 - .1, .26, 1.1, z1 - z0 + .2, M.walz, .02) for x in (x0 - .13, x1 + .13)]; box(xm, .5, z0 - .24, w + .8, 1.5, .24, M.boards, .02); box(xm, -.24, z0 - .20, w + .9, .12, .16, M.wal, .02); box(xm, .4, z1, w + .4, 1.2, .16, M.wal, .02)
    slab([(x0 - .2, z1 + .16), (x1 + .2, z1 + .16), (xm, z1 + H)], .18, .16, M.boards, .01)
    for i in range(9): x = x0 + w * (i + .5) / 9; hh = H * (1 - abs(x - xm) / (w / 2 + .2)); box(x, .06, z1 + .16, .05, .05, max(.05, hh - .22), M.walz, .01)
    for s in (-1, 1): q = lambda x, y, d=0: (xm + s * x, y, z1 + H + .12 - (H - .10) * x / (w / 2 + .2) + d); slab([(xm, z1 + H + .06), (xm + s * (w / 2 + .62), z1 - .12), (xm + s * (w / 2 + .62), z1 + .06), (xm, z1 + H + .26)], .35, 1.5, M.wal, .02)
    turn(xm, .05, z1 + .62, [(0, 0), (.34, 0), (.34, .06), (.27, .08), (.27, .0)], M.b, 28, axis='y'); slab([(xm + .27 * math.cos(t), z1 + .74 + .27 * math.sin(t)) for t in np.linspace(0, 6.283, 28)[:-1]], .02, .03, glow((1, .66, .28), 3), 0); hollow([(xm + .36 * math.cos(t), z1 + .74 + .36 * math.sin(t)) for t in np.linspace(0, 6.283, 28)[:-1]], [(xm + .27 * math.cos(t), z1 + .74 + .27 * math.sin(t)) for t in np.linspace(0, 6.283, 28)[:-1]], -.02, .08, M.b, .01)
    for x in np.linspace(x0, x1, 6): turn(x, -.05, z0 - P, [(.13, 0), (.12, P - .2), (0, P - .2)], M.walz, 12); turn(x, -.05, z0 - P + .35, [(.145, 0), (.145, .10), (.12, .12)], M.dk, 12)
    # a lantern on the end of the landing
    for x in (x0 - .52,): rod([(x, -.3, z0), (x, -.3, z0 + 1.35)], .045, M.walz, 8); ball(x, -.3, z0 + 1.52, .14, glow((1, .62, .24), 9), n=14); lamp((x, -.7, z0 + 1.5), 60, (1, .6, .26), .1)
def ground(L, M):
    """Rock and turf under it all, a boarded stair down to the water, and the sea."""
    R = np.random.RandomState(5); X0, X1 = L['x'][0] - 3, L['x'][1] + 3; wide = L is WIDE; sea = L['sea']; bo, co_ = L['rooms']['boathouse'], L['rooms']['conservatory']
    gr = clean(material('grassblade', (.13, .20, .10), .7, spec=.3))
    # carved like a model maker's cork: broad flat facets, with rough grass wherever it can hold on
    nx, nz = (74, 13) if wide else (46, 24); N = T.noise(nz, nx, 9, 6, 3); F_ = R.uniform(-1, 1, (nz, nx, 3)); G = []; dx, dz = (X1 - X0) / (nx - 1), (-.42 - sea + 1.4) / (nz - 1)
    for j in range(nz):
        row = []
        for i in range(nx):
            f = F_[j, i] * (1 if j else 0); x = X0 + dx * i + f[0] * dx * .36; z = -.42 - dz * j + f[1] * dz * .34; t = j / (nz - 1); y = -.75 - 1.3 * t - (N[j, i] - .45) * 2.2 * min(1, 3 * t) + f[2] * .30
            if wide and x < -8.7: y = 1.7 + f[2] * .3; z = min(z, z - (-8.7 - x) * 2.2)
            if not wide:
                if x > co_[0] - .9 and z > co_[1] - .6: y = 1.6 + f[2] * .1 if z < co_[3] + 2.1 else -.75 + f[2] * .12
                if x < bo[2] + .6 and z < bo[3] + 2.0: y = 1.6 + f[2] * .1
            row.append((x, y, z))
        G.append(row)
    M.rock2 = plaster((.085, .098, .088), .85, .6, 1.6, .6); fv = [q for j in range(nz - 1) for i in range(nx - 1) for q in ([j * nx + i, (j + 1) * nx + i, (j + 1) * nx + i + 1], [j * nx + i, (j + 1) * nx + i + 1, j * nx + i + 1])]; mesh([p for g_ in G for p in g_], fv, M.rock2, sharp=6, bevel=.02)
    [mesh([(x + dx_ + q * .02, y - .06, z + h_) for dx_, l_ in zip(R.uniform(-.2, .2, 9), R.uniform(.12, .3, 9)) for q, h_ in ((-1, -.02), (1, -.02), (l_ * 14, l_))], [[3 * i, 3 * i + 1, 3 * i + 2] for i in range(9)], gr, sharp=180) for x, y, z in (G[j][i] for j in range(1, nz - 3) for i in range(1, nx - 1) if F_[j, i, 2] < -.55 and G[j][i][1] < -.4)]
    # turf along the edges people walk on
    hm = paper(T.heath(), .9, rep=(1 / 5, 1 / 5), spec=.15, bump=.5)
    def turf(x0, x1, z, y=-.85, n=2600):
        quad([(x0, y, z), (x1, y, z), (x1, 1.0, z), (x0, 1.0, z)], hm, [(x0, 0), (x1, 0), (x1, 1), (x0, 1)]); co, fv = [], []
        for _ in range(n): a, b = R.uniform(x0, x1), y + abs(R.normal()) * .22; h = R.uniform(.10, .30); l = h * R.uniform(.2, .7); w = .020; k = len(co); dz = R.uniform(-.22, .02) if b < y + .08 else 0; co += [(a - w, b, z - .03 + dz), (a + w, b, z - .03 + dz), (a + l * .4 + w * .7, b, z + h * .66 + dz), (a + l * .4 - w * .5, b, z + h * .66 + dz), (a + l, b, z + h + dz)]; fv += [[k, k + 1, k + 2, k + 3], [k + 3, k + 2, k + 4]]
        mesh(co, fv, gr, sharp=180)
    if wide: turf(-9.0, X1, -.42, -1.0, 5200)
    else: turf(X0, X1, -.42, -1.0, 4200); turf(co_[0] - .9, X1, co_[1] - .5, -.75, 1800)
    # steps down to the boathouse
    def steps(p, q, n):
        p, q = np.array(p, float), np.array(q, float)
        for i in range(n + 1): c = p + (q - p) * i / n; box(c[0], c[1], c[2] - .06, abs(q[0] - p[0]) / n + .05, .62, .07, M.boards, .01)
        for s in (-.30, .30): rod([p + [0, s, -.12], q + [0, s, -.12]], .05, M.walz, 8); rod([p + [0, s, .62], q + [0, s, .62]], .028, M.wal, 8); [rod([p + (q - p) * t + [0, s, -.1], p + (q - p) * t + [0, s, .66]], .022, M.wal, 6) for t in np.linspace(0, 1, 6)]
    if wide: steps((-4.2, -1.75, -.42), (-8.7, -1.75, -2.45), 13); box(-9.0, -1.4, -2.62, 1.2, 1.5, .10, M.boards, .01)
    else: steps((.3, -1.6, -.5), (-.75, -1.6, -2.5), 7); steps((-.75, -1.9, -2.5), (.35, -1.9, -5.0), 8); steps((.35, -2.2, -5.0), (-.6, -2.2, bo[1] - .05), 9); [box(x, -1.8, z, .7, 1.2, .09, M.boards, .01) for x, z in ((-.8, -2.6), (.4, -5.1))]
    # sea: painted boards, one behind another, as they'd do it on a stage
    for i in range(7):
        c = np.array((.030, .115, .145)) * (.55 + .13 * i); y = 3.2 - .72 * i; zc = sea + .42 - .19 * i; A = .10 + .022 * i; Lw = 1.25 + .16 * i; ph = R.uniform(0, 6); xs = np.linspace(X0 - 2, (-8.0 if wide else X1 + 2), 220); zt = [zc + A * abs(math.sin(x / Lw * math.pi + ph)) ** .8 * 1.5 for x in xs]; m = paint(tuple(c), .3, .8); slab([(xs[0], sea - 3)] + [(xs[-1], sea - 3)] + [(x, z) for x, z in zip(xs[::-1], zt[::-1])], y, .10, m, 0); rod([(x, y - .06, z) for x, z in zip(xs, zt)], .022 + .004 * i, clean(paint((.42, .60, .60), .6)), 6)
    if wide: [rock(x, y, sea + .1, r, k, foam=False) for k, (x, y, r) in enumerate(((-9.0, -1.2, .55), (-8.2, -1.9, .8), (-14.9, 1.4, .5)))]
    # lamps on the terrace
    for x, z in (((8.72, -.42), (-8.78, -.42), (14.75, -.42)) if wide else ()):
        rod([(x, -.75, z), (x, -.75, z + 1.5)], .035, iron(), 8); turn(x, -.75, z, [(.13, 0), (.10, .12), (.045, .2)], iron(), 10); turn(x, -.75, z + 1.5, [(.07, 0), (.13, .30)], glow((1, .60, .24), 6), 6, sharp=20); turn(x, -.75, z + 1.8, [(.18, 0), (.10, .07), (0, .2)], iron(), 6, sharp=20); lamp((x, -1.05, z + 1.65), 45, (1, .62, .28), .1)
def scene(L):
    W, H = L['size']; x0, x1 = L['x']; P = W / (x1 - x0); s = fresh(); kit.reset(); kit.clear(); mats._img.clear(); world((.05, .10, .14), .55); M = mats_()
    cz = L['eye']; xc = (x0 + x1) / 2; top_, bot = L['top'], L['top'] - H / P
    # painted sky behind, sized to fill the picture
    y = 9.; k = (D + y) / D; X = lambda px: xc + (px - W / 2) / P * k; Z = lambda py: cz + ((top_ - py / P) - cz) * k; sk = T.sky('mapsky%d' % W, W, H, 83, 0, ((.835, .185) if L is WIDE else (.80, .075)), msize=.034 if L is WIDE else .05); quad([(X(-40), y, Z(H + 40)), (X(W + 40), y, Z(H + 40)), (X(W + 40), y, Z(-40)), (X(-40), y, Z(-40))], clean(paper(sk, .5, emit=.62)), [(0, 0), (1, 0), (1, 1), (0, 1)])
    house(L, M); glasshouse(L, M); boathouse_(L, M); kit.reset if 0 else None; ground(L, M)
    if L is WIDE: lighthouse(-13.4, 5.5, L['sea'] + 5.4, 2.1); rock(-13.4, 5.6, L['sea'] + 4.6, 1.1, 4, (1.6, 1, .9), foam=False)
    light('SUN', (0, 0, 40), (-14, 26, 6), 1.7, (.50, .76, .95), .05); light('AREA', (9, -16, 15), (0, 0, 4), 2600, (.52, .74, .88), 9); light('AREA', (-9, -20, 7), (0, 0, 3), 1500, (1, .72, .46), 10)
    c = stage.camera((xc, -D, cz), (xc, 0, cz), D / (x1 - x0) * 36, (0, ((top_ + bot) / 2 - cz) / (x1 - x0))); c.data.clip_end = 400
    if W < H: c.data.sensor_fit = 'HORIZONTAL'
    # where everything lands on the page, in hundredths of its width and height
    def at_(x, z, y=0): q = D / (D + y); return ((xc + (x - xc) * q - x0) * P / W * 100, (top_ - (cz + (z - cz) * q)) * P / H * 100)
    def box_(b, y): a, c_ = at_(b[0], b[3], y), at_(b[2], b[1], y); return [round(v, 2) for v in (a[0], a[1], c_[0] - a[0], c_[1] - a[1])]
    return dict(size=[W, H], rooms={r: dict(cut=box_(b, 0), pic=box_(b, DEEP)) for r, b in L['rooms'].items()})
def shoot(name, k=.5, samples=48):
    L = dict(wide=WIDE, tall=TALL)[name]; info = scene(L); W, H = L['size']; o = f'{T.HERE}/out/house-{name}'; s = bpy.context.scene; v = s.view_layers[0]; [v.lightgroups.add(name=g) for g in GROUPS if g not in v.lightgroups]; stage.render(o + '.exr', int(W * k), int(H * k), samples, True, 5, denoise=False); json.dump(info, open(o + '.json', 'w')); develop(name)
def develop(name, expose=1.35):
    """The same finish as the rooms, but nothing is out of focus, and the holes stay open."""
    import OpenEXR; o = f'{T.HERE}/out/house-{name}'; ch = {}
    for part in OpenEXR.File(o + '.exr').parts:
        for n, c in part.channels.items(): ch[n.split('.', 1)[1]] = c.pixels.astype(np.float32)
    A = next(ch[k] for k in ch if k.startswith('Combined') and ch[k].ndim == 3 and ch[k].shape[-1] == 4); a = np.clip(A[..., 3], 0, 1); dn = np.stack([ch['Denoising Normal.' + c] for c in 'XYZ'], -1); al = oidn.clean(ch['Denoising Albedo'][..., :3]); dn = oidn.clean(dn * .5 + .5) * 2 - 1; x = oidn.clean(A[..., :3], al, dn); H, W = a.shape; u = W / 1600
    z = ch['Depth.Z']; z = np.where(z > 1e4, 60, z).astype(np.float32); lz = np.log(np.maximum(z, .1)); dip = np.clip(sum(np.clip((cv2.GaussianBlur(lz, (0, 0), r * u) - lz), -.02, .02) * w for r, w in ((3, 9), (9, 6))), -.32, .2)[..., None]; r = np.random.RandomState(3); n = cv2.GaussianBlur(r.normal(size=(H, W)).astype(np.float32), (0, 0), sigmaX=2.6 * u, sigmaY=.7 * u) * 2.2
    x = x * (1 + dip) * (1 + .03 * n)[..., None]; br = np.minimum(np.maximum(x - .9, 0), 3); x = x + (.09 * cv2.GaussianBlur(br, (0, 0), 7 * u) + .06 * cv2.GaussianBlur(br, (0, 0), 26 * u)) * np.array((1.1, .9, .74), np.float32)
    lum = DV.lum(x)[..., None]; x = np.maximum(lum + (x - lum) * 1.06, 0); t = np.clip(lum / .5, 0, 1); x = x * (np.array((.90, 1.0, 1.10)) * (1 - t) + np.array((1.03, 1.0, .95)) * t); img = DV.srgb(DV.film(np.power(np.maximum(x * expose, 0) / .18, .93) * .18)).astype(np.float32); img = np.clip(img + np.array((.004, .012, .019)) * (1 - img) ** 6, 0, 1)
    DV.save(o + '.png', img / np.maximum(a, .02)[..., None] if 0 else img, a)
def export(repo):
    out = {}
    for name in ('wide', 'tall'): o = f'{T.HERE}/out/house-{name}'; Image.open(o + '.png').save(f'{repo}/img/ui/house-{name}.webp', quality=84, method=6, alpha_quality=90); out[name] = json.load(open(o + '.json'))
    p = repo + '/js/house.js'; s = open(p).read(); s = re.sub(r'(/\* PLACES \*/).*?(/\* END \*/)', lambda m: m[1] + ' ' + json.dumps(out, separators=(',', ':')) + ' ' + m[2], s, flags=re.S); open(p, 'w').write(s)
if __name__ == '__main__':
    a = sys.argv[1:]; kw = dict(q.split('=') for q in a if '=' in q)
    if a[0] == 'export': export(a[1])
    elif a[0] == 'develop': develop(a[1])
    else: shoot(a[0], float(kw.get('k', .5)), int(kw.get('samples', 48)))

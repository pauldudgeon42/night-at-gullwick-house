"""How a puppet is put together: head and face, hands, hair, arms and tailoring."""
from sculpt import *
FINE = [1.]     # 1 for finished pictures, larger for quick looks
def polyd(P):
    P = np.array(P, np.float32); Q = np.roll(P, -1, 0)
    def f(p):
        x = p[..., :2]; d = np.full(x.shape[:-1], 1e9, np.float32); s = np.ones(x.shape[:-1], np.float32)
        for a, b in zip(P, Q):
            e, w = b - a, x - a; t = np.clip(w @ e / float(e @ e), 0, 1)[..., None]; q = w - e * t; d = np.minimum(d, (q * q).sum(-1)); c = np.stack([x[..., 1] >= a[1], x[..., 1] < b[1], e[0] * w[..., 1] > e[1] * w[..., 0]]); s = np.where(c.all(0) | ~c.any(0), -s, s)
        return s * np.sqrt(d)
    return f
class Puppet:
    def __init__(s, tall, head=2.5, skin='#E3B089', lean=0): s.tall = tall; s.h = head; s.skin = lin(skin); s.objs = []; s.S = {}; s.R = np.eye(3); s.seed = 0
    # ---- making things ----
    def make(s, name, F, box, mat, h=.035, col=None, fuzz_=1.):
        co, f = solid(F, *box, h * FINE[0]); o = mesh(name, co, f, mat, None if col is None else col(co)); s.S[name] = F; k = mat.get('fuzz', 0) * fuzz_
        if k: A = np.linalg.norm(np.cross(co[f[:, 1]] - co[f[:, 0]], co[f[:, 2]] - co[f[:, 0]]), axis=1).sum() / 2; s.seed += 1; m2 = plain(name + 'fz', tuple(mat['c']), .9, spec=.1); fuzz(name + 'fz', co, f, m2, int(min(A * 420 * k, 60000)), .055, .0032, s.seed)
        return o
    def patch(s, on, P, mat, t=.06, box=None, back=False, r=.025):
        """Felt cut to a shape and laid on a garment."""
        F = s.S[on] if isinstance(on, str) else on; d2 = polyd(P); P = np.array(P); sg = -1 if back else 1; lo, hi = P.min(0) - .15, P.max(0) + .15; zz = onto(F, np.c_[P, np.full(len(P), 4. * sg)], (0, 0, -sg))[:, 2]; z0, z1 = min(zz) - .5, max(zz) + .5
        def G(p): a, b = F(p) - t, d2(p); k = r * 2; h = np.maximum(k - np.abs(a - b), 0) / k; return np.maximum(np.maximum(a, b) + h * h * k * .25, -sg * p[..., 2] * 1.)
        s.seed += 1; return s.make(f'patch{s.seed}', G, ((lo[0], lo[1], z0), (hi[0], hi[1], z1 + .15)), mat, .022, fuzz_=.6)
    def onto(s, on, P, off=0.):
        F = s.S[on] if isinstance(on, str) else on; P = np.atleast_2d(np.asarray(P, float)); P = P if P.shape[1] == 3 else np.c_[P, np.full(len(P), 4.)]; q = onto(F, P, (0, 0, -1)); return q + grad(F, q) * off, grad(F, q)
    def stitch(s, on, P, mat, gap=.17, r=.017, off=.0):
        q = line(P, 60); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; n = max(2, int(L[-1] / gap)); T = []
        for i in range(n):
            a, b = [np.array([np.interp(L[-1] * (i + t) / n, L, q[:, j]) for j in range(q.shape[1])]) for t in (.18, .82)]; w, nn = s.onto(on, [a, (a + b) / 2, b]); T.append(tube(line([w[0] - nn[0] * .012 + nn[0] * off, w[1] + nn[1] * (.022 + off), w[2] - nn[2] * .012 + nn[2] * off], 5), r, 6))
        raw_mesh('stitch', T, mat)
    def button(s, on, xy, mat, r=.13, thread=None, dome=False, off=.02):
        w, n = s.onto(on, [xy], off); w, n = w[0], n[0]
        if dome: raw_mesh('btn', [spun([(0, .07), (r * .5, .062), (r * .85, .035), (r, 0), (r * .9, -.02)], w, n), ringt(w + n * .012, r * .98, n, .016)], mat); return
        raw_mesh('btn', [spun([(0, .035), (r * .62, .035), (r * .72, .062), (r * .92, .062), (r, .035), (r, 0)], w, n)], mat); u = unit(np.cross(n, (0, 1, .2))); v = np.cross(n, u); k = r * .27; H = [w + n * .04 + a * u * k + b * v * k for a in (-1, 1) for b in (-1, 1)]
        if thread: raw_mesh('thr', [tube(line([H[i] - n * .02, (H[i] + H[j]) / 2 + n * .03, H[j] - n * .02], 6), .017, 6) for i, j in ((0, 3), (1, 2))], thread)
    # ---- arms and hands ----
    def arm(s, side, S, W, mat, up=.95, lo=.95, pole=(0, -.4, -1), r=(.46, .40, .30), name=None, cuff=None, seed=0, fold=.035, extra=None):
        """A stuffed sleeve from shoulder to wrist; the elbow finds its own place."""
        S, W = V(*S), V(*W); d = W - S; L = np.linalg.norm(d); a = (up ** 2 - lo ** 2 + L ** 2) / (2 * L); h = math.sqrt(max(up ** 2 - a ** 2, 0)); q = V(*pole); q = unit(q - unit(d) * (q @ unit(d))); E = S + unit(d) * a + q * h; c = unit(W - E); mid = E * .7 + (S + W) * .15; P = line([S, S * .5 + E * .5 + q * .03, mid, E * .45 + W * .55 + q * .02, W], 9); R = np.interp(np.linspace(0, 1, 9), [0, .5, 1], r); F = path(P, R, .1); F0 = F
        F = grow(F0, lambda p: fold * wob(p, 5.5, 3 + seed) + .4 * fold * wob(p, 13, seed)); F = keep(F, -c, W, .06); F = blend(F, *extra, k=.1) if extra else F; lo_, hi_ = P.min(0) - .65, P.max(0) + .65; nm = name or f'sleeve{side}'; s.make(nm, F, (lo_, hi_), mat, .034); s.__dict__.setdefault('arms', {})[side] = dict(E=E, W=W, d=c, S=S)
        if cuff:
            m, rc, ln = cuff; G = keep(keep(cone(W - c * (ln + .3), W + c * .3, rc, rc * 1.06), c, W - c * ln, .05), -c, W + c * .03, .05); s.make(nm + 'cuff', carve(G, cone(W - c * .05, W + c * .5, rc * .72, rc * .78), .03), (W - .75, W + .75), m, .026)
        return E
    def hand(s, side, W=None, d=None, n=(0, 0, -1), curl=(18, 26, 18), size=1., fist=False, spread=5, thumb=0, skin=None, glove=None, blush=True):
        """d: which way the fingers go. n: which way the palm faces."""
        A = s.arms[side]; W = A['W'] if W is None else V(*W); d = unit(d if d is not None else A['d']); n = V(*n); n = unit(n - d * (n @ d)); k = size * .92; sg = 1 if side == 'L' else -1; b = -np.cross(d, n) * sg     # b: towards the thumb
        W0 = W - d * .16; pc = W + d * .30 * k; F = [cone(W0, W + d * .1 * k, .15 * k, .165 * k), ell(pc, (.27 * k, .33 * k, .145 * k), np.stack([b, d, n], 1)), ell(pc - b * .02 + n * .06 * k + b * .13 * k - d * .08 * k, .15 * k)]; tips = []; c = (62, 74, 40) if fist else curl
        G = []
        for i in range(4):
            o = pc + d * (.24, .29, .27, .18)[i] * k + b * (.195, .07, -.06, -.18)[i] * k; L = (.23, .255, .24, .19)[i] * k; ang = (1.4 - i) * spread; q = math.cos(math.radians(ang)) * d + math.sin(math.radians(ang)) * b; P = [o - q * .1 * k, o]; t = 0
            for j in range(3): t += c[j] * (1 + .10 * i); v = math.cos(math.radians(t)) * q + math.sin(math.radians(t)) * n; P.append(P[-1] + v * L * (1, .82, .66)[j])
            G.append(path(P, np.array([.092, .094, .088, .083, .076]) * k, .03)); tips.append(P[-1])
        o = pc - d * .12 * k + b * .17 * k + n * .04 * k; v = unit(d * .75 + b * .75 + n * .35) if not fist else unit(b * .35 + d * .55 + n * .85); v = unit(v + b * thumb); v2 = unit(d * .95 + b * .25 + n * .3) if not fist else unit(d * .75 - b * .15 + n * .62); T = path([o, o + v * .23 * k, o + v * .23 * k + v2 * .20 * k, o + v * .23 * k + v2 * .36 * k], np.array([.12, .105, .098, .082]) * k, .05)
        H = blend(blend(*F, k=.16), *G, k=.045); H = blend(H, T, k=.06); mat = glove or s.clay; allp = np.array(tips + [W0, W, o + v * .6 * k, pc]); sk = skin if skin is not None else s.skin
        def col(co): w = hollow(H, co, .045)[:, None]; c = sk * (1 - .55 * w) + sk * V(.75, .28, .2) * .55 * w; r = np.exp(-np.min([((co - t) ** 2).sum(1) for t in tips], 0) / .012)[:, None] * (.35 if blush else 0); return c * (1 - r) + c * V(1.12, .72, .62) * r
        s.make('hand' + side, H, (allp.min(0) - .3, allp.max(0) + .3), mat, .017, col=None if glove else col); g = pc + d * .22 * k + n * .20 * k; s.__dict__.setdefault('grips', {})[side] = (g, b, d, n); return g, b
    # ---- the head ----
    def head(s, at, turn_=0, nod=0, tilt=0, **k):
        """All face measurements are shares of a plain head; 1 is ordinary."""
        K = dict(w=1., jaw=1., long=1., cheek=1., chin=1., chinw=1., nose=(1., 1., 0.), nosew=1., nosey=0, brow=.6, eye=.30, ex=.42, ey=.10, lid=.35, low=.2, slant=0, ear=1., eary=0, mouth=.42, smile=.10, lip=1., my=-.68, gaunt=0, age=0, blush=.5, blushc=(1.05, .42, .34), lipc='#A8433C', nosec=.3, iris='#5B4A2E', gaze=(0, 0), lidc=None, freckle=0, hairc=None, crown=1., neck=.42, open=0, stub=None, noear=False, hairline=None); K.update(k); s.K = K; z = s.h / 2.5; s.z = z; s.R = turn((0, 1, 0), turn_) @ turn((1, 0, 0), nod) @ turn((0, 0, 1), tilt); s.C = V(*at); w, lo = K['w'], K['long']; nl, nt, nh = K['nose']
        parts = [ell((0, .28, -.12), (1.0 * w, 1.0 * K['crown'], 1.02)), ell((0, -.40 * lo, .08), (.78 * w * K['jaw'], .78 * lo, .80)), ell((0, -1.02 * lo, .46 + .1 * (K['chin'] - 1)), (.30 * K['chinw'], .24 * K['chin'], .27 * K['chin']))]; parts += [ell((x * .52 * w, -.30, .50), (.33 * K['cheek'], .28 * K['cheek'], .30 * K['cheek'])) for x in (1, -1)]
        F = blend(*parts, k=.42); ex, ey, er = K['ex'] * w, K['ey'], K['eye']; ez = float(onto(F, [(ex, ey, 3)], (0, 0, -1))[0, 2]) - er * .62; s.eye = V(ex, ey, ez)
        if K['gaunt']: F = carve(F, blend(*[ell((x * .72 * w, -.62, .62), (.20, .34, .22)) for x in (1, -1)]), .5 * K['gaunt'])
        F = carve(F, blend(ell((ex, ey, ez + .12), (er * 1.12, er * 1.05, er * 1.2)), ell((-ex, ey, ez + .12), (er * 1.12, er * 1.05, er * 1.2)), k=.01), .16); fz = float(onto(F, [(0, ey, 3)], (0, 0, -1))[0, 2]); ny = K['nosey']
        tip = V(0, ey - .36 * nl + ny + .10 * nh, fz + .28 * nt); br = path(line([(0, ey + .16, fz - .10), (0, ey - .12 * nl, fz + .06 + .1 * nt), tip], 6), np.linspace(.115, .155 * K['nosew'], 6), .05); F = blend(F, br, ell(tip, (.175 * K['nosew'], .155 * K['nosew'], .17 * K['nosew'])), *[ell(tip + V(x * .15 * K['nosew'], .0, -.10), (.10 * K['nosew'], .09, .13)) for x in (1, -1)], k=.14); F = carve(F, blend(*[ell(tip + V(x * .085 * K['nosew'], -.12 * K['nosew'], -.05), (.045, .05, .06)) for x in (1, -1)], k=.01), .05)
        if K['brow']: F = blend(F, *[path(line([(x * .12, ey + er * 1.05, fz + .00), (x * ex, ey + er * 1.22, ez + er * .86), (x * (ex + er * .95), ey + er * .85, ez + er * .4)], 6), .10 * K['brow'] + .03, .05) for x in (1, -1)], k=.16)
        if not K['noear']:
            for x in (1, -1): e = V(x * 1.0 * w, -.06 + K['eary'], -.12); R = turn((0, 1, 0), x * -28); q = K['ear']; F = blend(F, carve(ell(e + V(x * .10 * q, 0, 0), (.10 * q, .34 * q, .24 * q), R), ell(e + V(x * .20 * q, .02, .07), (.09 * q, .22 * q, .14 * q), R), .07), k=.08)
        # the mouth: a cut with a lip above and below
        mw, my, sm = K['mouth'], K['my'] * lo, K['smile']; M = [(x * mw, my + sm * (x * x) * 1.0 - (.03 if x == 0 else 0), 3) for x in (-1, -.5, 0, .5, 1)]; M = onto(F, M, (0, 0, -1)); ml = line(M, 14); lp = K['lip']; prof = np.sin(np.linspace(.12, math.pi - .12, 14)); up = path(ml + np.c_[np.zeros(14), .055 * lp * prof, .01 * np.ones(14)], .022 + .055 * lp * prof, .03); dn = path(ml[2:-2] + np.c_[np.zeros(10), -.085 * lp * prof[2:-2], .02 * np.ones(10)], .02 + .075 * lp * prof[2:-2], .03); lips = blend(up, dn, k=.02); F = blend(F, lips, k=.07); F = carve(F, path(ml + V(0, 0, .055), .024 + .02 * K['open'] * prof, .02), .045); F = carve(F, blend(*[ell(ml[i] + V(0, 0, .05), .05) for i in (0, -1)], k=.01), .07); s.ml = ml
        if K['age']:
            a = K['age']; cr = []
            for x in (1, -1): cr += [onto(F, line([(x * .20 * K['nosew'], tip[1] + .02, 3), (x * (mw * .8 + .08), (tip[1] + my) / 2, 3), (x * (mw + .10), my - .02, 3)], 8), (0, 0, -1)), onto(F, line([(x * (ex - er * .7), ey - er * 1.25, 3), (x * ex, ey - er * 1.55, 3), (x * (ex + er * .8), ey - er * 1.15, 3)], 7), (0, 0, -1))]
            cr += [onto(F, line([(-.45, y, 3), (0, y + .05, 3), (.45, y, 3)], 8), (0, 0, -1)) for y in (ey + er * 1.75, ey + er * 2.2)]; F = carve(F, blend(*[path(c, .028 * a, .02) for c in cr], k=.01), .10)
        N = cone((0, -.9 * lo, -.12), (0, -1.75 * lo - .3, -.22), K['neck'], K['neck'] * 1.04); F = blend(F, N, k=.22); s.F = F; s.fz = fz
        # lids: thin caps of clay over the eyeballs
        L = []
        for x in (1, -1):
            c = V(x * ex, ey, ez); sh = shell(ell(c, er + .035), .034); sl = x * K['slant']; L += [keep(sh, V(sl, 1, -.05 + .0), c + V(0, er * (1 - 1.6 * K['lid']), 0) + V(0, 0, 0), .03), keep(sh, V(-sl * .3, -1, -.05), c - V(0, er * (1 - 1.1 * K['low']) , 0), .03)]
        LF = blend(*L, k=.01); s.LF = LF; sk = s.skin; lc = lin(K['lipc']); bc = V(*K['blushc'])
        def col(co):
            c = np.broadcast_to(sk, (len(co), 3)).copy(); x = np.abs(co[:, 0]); mix = lambda c, t, a: c * (1 - a[:, None]) + t * a[:, None]; g = lambda q, r: np.exp(-(((co - q) / r) ** 2).sum(1))
            fr = co[:, 2] > 0; q = np.c_[x, co[:, 1], co[:, 2]]; ch = np.exp(-(((q - V(.60 * w, -.36, .70)) / V(.30, .24, .6)) ** 2).sum(1)); c = mix(c, c * bc, np.clip(ch * K['blush'] * .62, 0, 1)); c = mix(c, c * bc, np.clip(g(tip, V(.22, .2, .3)) * K['nosec'], 0, 1)); c = mix(c, c * bc, np.clip((np.abs(co[:, 0]) > .98 * w) * .35 * (co[:, 2] < .3) * (co[:, 1] < .4), 0, 1)); c = mix(c, c * V(.78, .62, .60), .5 * np.exp(-(((q - V(ex, ey - .02, ez + .2)) / V(er * 1.35, er * 1.3, .6)) ** 2).sum(1)))
            if K['freckle']:
                r = np.random.RandomState(4); pts = onto(F, np.c_[r.uniform(-.75, .75, K['freckle']) * w, r.normal(-.22, .16, K['freckle']), np.full(K['freckle'], 3.)], (0, 0, -1)); d = np.min([((co - t) ** 2).sum(1) / rr ** 2 for t, rr in zip(pts, r.uniform(.020, .038, len(pts)))], 0); c = mix(c, c * V(.62, .40, .28), .8 * np.clip(1.6 - d, 0, 1))
            if K['stub']: a, y0 = K['stub']; c = mix(c, c * V(.62, .60, .62), a * np.clip((y0 - co[:, 1]) / .25, 0, 1) * (co[:, 2] > -.4) * (co[:, 1] > -1.35))
            w_ = hollow(F, co, .07); c = mix(c, c * V(.62, .38, .30), .55 * w_); c = mix(c, lc, np.clip(1 - lips(co.astype(np.float32)) / .022, 0, 1) * .9 * (co[:, 2] > 0)); c = mix(c, lc * .35, np.clip(1 - path(ml + V(0, 0, .035), .012, .02)(co.astype(np.float32)) / .030, 0, 1) * .7)
            if K['hairc'] is not None and K['hairline'] is not None: a = np.clip(K['hairline'](co) / .05, 0, 1); c = mix(c, lin(K['hairc']) * .55, a)
            return c
        co, f = solid(F, (-1.75, -2.5 * lo, -1.45), (1.75, 1.6 * K['crown'], 1.9), .024 * FINE[0]); mesh('head', s.place(co), f, s.clay, col(co)); co, f = solid(LF, (-ex - er * 1.4, ey - er * 1.3, ez - er * 1.2), (ex + er * 1.4, ey + er * 1.3, ez + er * 1.4), .014 * FINE[0]); ld = lin(K['lidc']) if K['lidc'] else sk * V(.82, .62, .56); up = np.clip((co[:, 1] - ey) / .06, 0, 1)[:, None]; mesh('lids', s.place(co), f, s.clay, ld * up + sk * V(.92, .72, .66) * (1 - up))
        for x in (1, -1): s.ball(V(x * ex, ey, ez), er, x)
        return s
    def ball(s, c, r, x):
        gx, gy = s.K['gaze']; g = unit((math.sin(math.radians(gx)), math.sin(math.radians(gy)), 1)); u = unit(np.cross((0, 1, 0), g)); v = np.cross(g, u); nt, nr = 72, 90; T = np.linspace(0, math.pi, nt); P = np.linspace(0, 2 * math.pi, nr, endpoint=False); co = np.array([c + r * (g * math.cos(t) + math.sin(t) * (u * math.cos(q) + v * math.sin(q))) for t in T for q in P]); f = [(i * nr + j, i * nr + (j + 1) % nr, (i + 1) * nr + (j + 1) % nr, (i + 1) * nr + j) for i in range(nt - 1) for j in range(nr)]
        t = np.repeat(T, nr); q = np.tile(P, nt); ir = lin(s.K['iris']); w = lin('#EFE6D2'); a = np.clip((t - .56) / .04, 0, 1)[:, None]; ray = (.75 + .45 * np.sin(q * 17 + 2 * np.sin(q * 5)) * .5 + .5 * np.clip(1 - np.abs(t - .34) / .2, 0, 1))[:, None]; c_ = ir * ray * (1 - np.clip((t - .47) / .09, 0, 1)[:, None] * .75); c_ = c_ * a * 0 + c_; c_ = np.where((t < .25)[:, None], V(.006, .005, .005), c_); col = c_ * (1 - a) + w * (1 - .25 * np.clip((t - .9) / .6, 0, 1)[:, None] * V(.3, 1, 1)) * a
        mesh('eye', s.place(co), f, s.glassy, col)
    def place(s, co): return (np.asarray(co, float) * s.z) @ s.R.T + s.C
    def hthing(s, name, F, box, mat, h=.03, col=None, fz=1.):
        co, f = solid(F, *box, h * FINE[0]); w = s.place(co); mesh(name, w, f, mat, None if col is None else col(co)); k = mat.get('fuzz', 0) * fz
        if k: A = np.linalg.norm(np.cross(w[f[:, 1]] - w[f[:, 0]], w[f[:, 2]] - w[f[:, 0]]), axis=1).sum() / 2; s.seed += 1; fuzz(name, w, f, plain('fz', tuple(mat['c']), .9, spec=.1), int(A * 420 * k), .05, .0032, s.seed)
    def htubes(s, name, T, mat, fz=.6):
        P = [(s.place(c), f) for c, f in T]; raw_mesh(name, P, mat)
        if fz and 'c' in mat: co, f = many(P); f = np.array([q[:3] for q in f if len(q) > 2]); s.seed += 1; fuzz(name, co, f, plain('fz', tuple(mat['c']), .85, spec=.15), int(9000 * fz), .06, .0028, s.seed, .7)
    def brows(s, mat, lift=0, tilt=0, thick=.05, length=1.):
        T = []
        for x in (1, -1):
            ex, ey, _ = s.eye; er = s.K['eye']; P = [(x * (ex - er * .85 * length), ey + er * 1.42 + lift - tilt, 3), (x * ex, ey + er * 1.68 + lift, 3), (x * (ex + er * 1.0 * length), ey + er * 1.3 + lift + tilt * .5, 3)]; q = onto(s.F, line(P, 9), (0, 0, -1)); T.append(tube(q + V(0, 0, .025), thick * np.sin(np.linspace(.35, 2.9, 9)) ** .5, 8))
        s.htubes('brow', T, mat, .12)
    # ---- hair made of yarn ----
    def yarnhair(s, mat, end, part=0, phi0=62, r=.066, layers=2, n=44, wave=0, curl=.12, out=1.0, back=None, fringe=None, twist=1, top=1.0, prof=None, wavek=5):
        """Strands laid from the parting down round the head. end: how far down at the sides."""
        T = []; w = s.K['w']; back = end if back is None else back; c = s.K['crown']
        for lay in range(layers):
            for sd in (1, -1):
                m = n // 2
                for i in range(m):
                    k = (i + (.5 if lay else 0)) / (m - .5); k = min(k, 1); f0, f1 = math.radians(4 + 172 * k), math.radians(phi0 + (180 - phi0) * k); ye = end + (back - end) * k; ro = 1 + .075 * lay; t = np.linspace(0, 1, 18); q = f0 + (f1 - f0) * np.minimum(t * 1.7, 1) ** .8; a = np.minimum(t / .55, 1) * math.pi / 2; y = np.where(t < .55, .28 + (1.02 * c * ro + .05) * np.cos(a), .28 + (ye - .28) * (t - .55) / .45); R = np.where(t < .55, np.sin(a), 1.); bulge = np.interp(t, [0, .55, .8, 1], prof or [1, 1.06, 1.10 * out, 1.02 * out]) * ro; tk = np.clip((t - .86) / .14, 0, 1); R = R * bulge - curl * tk ** 2 * 2; wv = wave * np.sin(t * wavek * math.pi + 1.2 * k + lay) * np.minimum(t * 3, 1); x = sd * R * (1.03 * w + wv) * np.sin(q) + part * (1 - R.clip(0, 1)); z = R * (1.06 + wv) * np.cos(q) - .12; z = z + (1 - np.minimum(t / .3, 1)) * (.72 - 1.5 * k) * .55; T.append(tube(np.c_[x, y, z], r * (1 + .12 * math.sin(i * 7.3)), 8))
        if fringe is not None:
            for lay in range(2):
                for i in range(17):
                    a = math.radians((i - 8 + .5 * lay) * phi0 / 8.2); t = np.linspace(0, 1, 12); b = t * math.pi / 2 * 1.02; y = np.maximum(.28 + (1.03 * c + .05 + .05 * lay) * np.cos(b * .92), 0); y = y[0] + (fringe - y[0]) * (1 - np.cos(b)) ; R = np.sin(b) * (1.10 + .06 * lay); T.append(tube(np.c_[R * w * np.sin(a) * 1.03, y, R * 1.07 * np.cos(a) - .12], r, 8))
        s.htubes('hair', T, mat, 1.)
    def updo(s, mat, lineF, knot, r=.062, n=52, puff=.12, kr=.42, wrap=True, ksq=.8):
        """Combed up from the hairline to a knot of wound yarn."""
        T = []; w = s.K['w']; c = s.K['crown']; K = V(*knot)
        for lay in range(2):
            for i in range(n):
                a = 2 * math.pi * (i + .5 * lay) / n; y0 = lineF(abs((math.degrees(a) + 180) % 360 - 180)); q0 = V(math.sin(a) * 1.02 * w, y0, math.cos(a) * 1.04 - .12); q0 = onto(s.F, [q0 * V(1.6, 1, 1.6)], -unit(V(math.sin(a), 0, math.cos(a))))[0]; ky = K + V(math.sin(a) * .2, -.1, math.cos(a) * .2); m = (q0 + ky) / 2; d = unit(V(math.sin(a), .55, math.cos(a))); m = onto(s.F, [m + d * 1.5], -d)[0] + d * (puff + .05 * lay); T.append(tube(line([q0 - d * .02, q0 * .55 + m * .45 + d * (.02 + puff * .6), m, m * .4 + ky * .6 + d * .06, ky], 14), r, 8))
        s.htubes('hair', T, mat, 1.)
        if wrap:
            B_ = []; t = np.linspace(0, 1, 260); 
            for j in range(2): u = t * 2 * math.pi * 6.5 + j * math.pi; b = (t - .5) * math.pi * .96; B_.append(tube(np.c_[K[0] + kr * np.cos(b) * np.cos(u), K[1] + kr * ksq * np.sin(b), K[2] + kr * np.cos(b) * np.sin(u)], r * 1.15, 8))
            s.hthing('core', ell(K, (kr * .97, kr * ksq * .97, kr * .97)), (K - kr * 1.2, K + kr * 1.2), mat, .04, fz=0); s.htubes('knot', B_, mat, .5)
def ringt(c, r, up, k, n=36, tw=1.): up = unit(up); u = unit(np.cross(up, (.31, .12, .95))); v = np.cross(up, u); return tube([c + r * (u * math.cos(t) + v * math.sin(t)) for t in np.linspace(0, 2 * math.pi, n)], k, 8, False)
def rope(P, r, n=90, pitch=9):
    """Two plies twisted together along a line."""
    q = line(P, n); T = np.gradient(q, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; u = np.cross(T, (.2, .3, 1.)); u /= np.linalg.norm(u, axis=1)[:, None]; v = np.cross(T, u); a = np.linspace(0, pitch * 2 * math.pi, n)[:, None]; return [tube(q + (u * np.cos(a + j) + v * np.sin(a + j)) * r * .55, r * .62, 7) for j in (0, math.pi)]

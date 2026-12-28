"""Posture and finery: what the guests share beyond plain tailoring. A puppet is built standing straight, then posed as a whole,
   so a hip can drop, a shoulder can lift and a back can stoop without anything coming unstitched."""
from human import *
from scipy.interpolate import PchipInterpolator

# ---------- posture ----------
def built(): return set(bpy.data.objects)
def pose(p, old, x=((0, 0), (1, 0)), z=((0, 0), (1, 0)), roll=((0, 0), (1, 0)), twist=((0, 0), (1, 0))):
    """Bend everything made since `old`. Each is a list of (height, amount): sideways, forwards, shoulders tipped and body turned (degrees)."""
    f = [PchipInterpolator(*np.array(sorted(q), float).T, extrapolate=False) for q in (x, z, roll, twist)]; lim = [(min(a for a, _ in q), max(a for a, _ in q)) for q in (x, z, roll, twist)]
    def go(c):
        c = np.array(c, float); c1 = np.atleast_2d(c); y = c1[:, 1]; dx, dz, r, t = [g(np.clip(y, *l)) for g, l in zip(f, lim)]; t = np.radians(t); r = np.radians(r); X = c1[:, 0] * np.cos(t) + c1[:, 2] * np.sin(t); Z = c1[:, 2] * np.cos(t) - c1[:, 0] * np.sin(t); out = np.stack([X * np.cos(r) + dx, y + X * np.sin(r), Z + dz], 1); return out.reshape(c.shape)
    for o in built() - old:
        at = o.data.vertices if o.type == 'MESH' else o.data.attributes['position'].data if o.type == 'CURVES' else None
        if at is None: continue
        k = 'co' if o.type == 'MESH' else 'vector'; q = np.empty(len(at) * 3, np.float32); at.foreach_get(k, q); q = q.reshape(-1, 3) * 10; at.foreach_set(k, B(go(np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1))).astype(np.float32).ravel())
        o.data.update() if o.type == 'MESH' else o.data.update_tag()
    e = go(np.array([p.C, p.C + p.R[:, 1] * .5, p.C + p.R[:, 0] * .5])); p.C = e[0]

# ---------- legs ----------
def trousers(p, hip, mat, feet=((.60, 0), (.60, 0)), x=.44, r=((0, .46), (.5, .36), (1, .30)), foot=.55, crease=.05, brk=.05, knee=.10, out=0, turnup=None, seam=None):
    """Pressed trousers: a crease down the front, a soft break at the ankle. feet: (x, z) for its left, then its right. r: (how far down, half width)."""
    ends = []
    for s, (fx, fz) in zip((1, -1), feet):
        t = np.linspace(0, 1, 9); A, Z = V(s * x, hip, 0), V(s * fx, foot, fz - .03); P = A + (Z - A) * t[:, None] + np.stack([s * out * np.sin(t * math.pi) ** 1.5, 0 * t, .06 + knee * np.sin(t * math.pi) ** 2], 1); R = PchipInterpolator(*np.array(r).T)(t); F = path(P, R, .01); cx = lambda q: np.interp(q[..., 1], P[::-1, 1], P[::-1, 0]); cz = lambda q: np.interp(q[..., 1], P[::-1, 1], P[::-1, 2])
        def G(q, F=F, cx=cx, cz=cz):
            u, w = q[..., 0] - cx(q), q[..., 2] - cz(q); y = q[..., 1]; d = F(q) - crease * np.exp(-(u / .075) ** 2) * (w > 0) * np.clip((hip - y) / .8, 0, 1); d = d - brk * np.exp(-((y - foot - .30) / .26) ** 2) * np.sin(y * 13 + u * 4 + s) - .010 * wob(q * V(1, 1.7, 1).astype(np.float32), 3.0, 4 + s); return d - .012 * np.exp(-((y - (hip + foot) / 2) / .35) ** 2) * np.sin(y * 11 + u * 5)
        G = keep(G, (0, 1, 0), (0, foot, 0), .05); lo, hi = P.min(0) - max(R) - .18, P.max(0) + max(R) + .18; p.make('leg' + 'LR'[s < 0], G, (lo, hi), mat, .034); w = P[-1]; ends.append(w)
        if turnup is not None: C = cone(w + V(0, -.05, 0), w + V(0, .30, 0), R[-1] + .05, R[-1] + .075); p.make('turnup', carve(keep(keep(C, (0, 1, 0), w + V(0, .0, 0), .04), (0, -1, 0), w + V(0, .25, 0), .04), cone(w - V(0, .4, 0), w + V(0, .18, 0), R[-1] * .8, R[-1] * .8), .03), (w - V(.7, .25, .7), w + V(.7, .6, .7)), turnup, .028)
        if seam is not None: q = onto(G, [(P[i, 0] + s * 2, P[i, 1], P[i, 2] + .10) for i in range(1, 9)], (-s, 0, 0)); raw_mesh('seam', [tube(line(q + V(s * .012, 0, 0), 24), .035, 6)], seam)
    return ends

# ---------- arms ----------
def barearm(p, side, S, W, sleeve, up=1.2, lo=1.15, pole=(1, 0, -.4), r=(.46, .40, .27, .24, .20), roll=.30, trim=None, fold=.04, blush=.35):
    """Sleeves rolled to the elbow over a proper working forearm."""
    S, W = V(*S), V(*W); d = W - S; L = np.linalg.norm(d); a = (up ** 2 - lo ** 2 + L ** 2) / (2 * L); h = math.sqrt(max(up ** 2 - a ** 2, 0)); q = V(*pole); q = unit(q - unit(d) * (q @ unit(d))); E = S + unit(d) * a + q * h; c = unit(W - E); p.__dict__.setdefault('arms', {})[side] = dict(E=E, W=W, d=c, S=S); lo_, hi_ = np.minimum(np.minimum(S, W), E) - .75, np.maximum(np.maximum(S, W), E) + .75
    f = path([E - unit(E - S) * .3, E, E + c * lo * .30, E + c * lo * .72, W + c * .04], (r[2], r[2] * 1.06, r[2] * 1.02, r[3], r[4]), .14); p.make('fore' + side, f, (lo_, hi_), p.clay, .028, col=lambda co: p.skin * (1 - blush * np.exp(-((co - E) ** 2).sum(1) / .10))[:, None] + p.skin * V(1.08, .72, .62) * blush * np.exp(-((co - E) ** 2).sum(1) / .10)[:, None])
    e2 = E + c * lo * roll; F = path(line([S, S * .5 + E * .5 + q * .04, E * .92 + S * .08, e2], 8), np.interp(np.linspace(0, 1, 8), [0, .5, 1], r[:2] + (r[2] + .09,)), .01); F = grow(F, lambda w: fold * wob(w, 5.5, 3) + .4 * fold * wob(w, 13, 1)); p.make('sleeve' + side, keep(F, -c, e2, .06), (lo_, hi_), sleeve, .032); m = trim or sleeve
    raw_mesh('roll', [ringt(e2 - c * k, r[2] + b, unit(c + V(.05, .08, .03) * j), t, 44) for j, (k, b, t) in enumerate(((.02, .10, .095), (.14, .15, .090), (.26, .165, .070)))], m); return E

# ---------- faces ----------
def lashes(p, mat, L=.13, n=11, r=.012, liner=.018, up=.55):
    """Painted lids get lashes: longest at the outer corner."""
    T = []; ex, ey, ez = p.eye; er = p.K['eye']; R = er + .070; y0 = er * (1 - 1.6 * p.K['lid']) - .010
    for s in (1, -1):
        Q = []
        for a in np.radians(np.linspace(-62, 74, n)): y = y0 - p.K['slant'] * R * math.sin(a); rh = math.sqrt(max(R * R - y * y, .001)); Q.append((V(s * (ex + rh * math.sin(a)), ey + y, ez + rh * math.cos(a)), a))
        if liner: T.append(tube(line([q for q, _ in Q], 26), liner * np.sin(np.linspace(.5, 2.9, 26)) ** .6, 6))
        for q, a in Q: k = L * (.45 + .75 * (a + 1.1) / 2.4); o = unit(V(s * math.sin(a), .10, math.cos(a))); T.append(tube(line([q, q + o * k * .6 + V(0, -.02, 0), q + o * k + V(s * .3 * k * max(a, 0), up * k, 0)], 6), np.linspace(r * 1.6, r * .4, 6), 5))
    p.htubes('lash', T, mat, 0)
def spot(p, at, mat, r=.03): q = onto(p.F, [at], (0, 0, -1))[0]; p.htubes('mole', [spun([(0, r * .5), (r * .7, r * .35), (r, 0)], q, grad(p.F, [q])[0], 14)], mat, 0)

# ---------- hair ----------
def lockhair(p, mats, end, part=0, phi0=58, n=26, r=.150, wave=0, wl=.62, curl=.15, out=1.06, back=None, side=0., seed=0, fz=.5, plies=6, layers=2, lift=.0):
    """Heavy combed locks, laid from the parting down round the head. The waves line up from lock to lock, as if set with a comb."""
    T = [[] for _ in mats]; w = p.K['w']; c = p.K['crown']; back = end if back is None else back; R_ = np.random.RandomState(seed)
    for lay in range(layers):
        for sd in (1, -1):
            m = n // 2
            for i in range(m):
                k = min((i + (.5 if lay else 0)) / (m - .5), 1); f0, f1 = math.radians(4 + 172 * k), math.radians(phi0 + (180 - phi0) * k); ye = end + (back - end) * k + R_.uniform(-.05, .05); t = np.linspace(0, 1, 26); q = f0 + (f1 - f0) * np.minimum(t * 1.7, 1) ** .8; a = np.minimum(t / .5, 1) * math.pi / 2; ro = 1.02 + .07 * lay + lift; y = np.where(t < .5, .28 + (1.02 * c * ro + .04) * np.cos(a), .28 + (ye - .28) * (t - .5) / .5); R = np.where(t < .5, np.sin(a), 1.) * ro * np.interp(t, [0, .5, .8, 1], [1, 1.05, 1.06 * out, 1.0 * out]); s = t * 2.6 / wl * math.pi
                R = R + wave * np.sin(s + .5 * lay) * np.clip(t * 4, 0, 1); q = q + side * np.cos(s) * np.clip(t * 3, 0, 1); tk = np.clip((t - .84) / .16, 0, 1); R = R - curl * tk ** 2 * 1.6; y = y + curl * .5 * tk ** 2; x = sd * R * 1.03 * w * np.sin(q) + part * (1 - R.clip(0, 1)); z = R * 1.06 * np.cos(q) - .12; z = z + (1 - np.minimum(t / .3, 1)) * (.72 - 1.5 * k) * .55; T[(i + lay + (sd > 0)) % len(mats) if len(mats) > 1 else 0] += lock(np.c_[x, y, z], r * R_.uniform(.9, 1.1), plies, .8, 30, i)
    for t, m in zip(T, mats): p.htubes('hair', t, m, fz)

# ---------- fine things ----------
def fur(p, name, F, box, cols, L=.26, n=240000, h=.05, down=.55, thick=.0030, clump=.8):
    """Real depth: a dark pelt, then fine guard hairs in several colours, gathered into soft points that all lie one way."""
    p.make(name, F, box, plain(name + 'b', V(*cols[0]) * .45, .95, spec=.05), h, fuzz_=0); co, fa = solid(F, *box, .07); a, b, c = [co[fa[:, i]] for i in range(3)]; nn = np.cross(b - a, c - a); ar = np.linalg.norm(nn, axis=1); W = lambda q, k, s_: np.stack([wob(q.astype(np.float32), k, s_ + i) for i in range(3)], 1)
    for j, col in enumerate(cols):
        r = np.random.RandomState(40 + j); m = n // len(cols); i = r.choice(len(fa), m, p=ar / ar.sum()); u, v = r.rand(m), r.rand(m); s_ = u + v > 1; u[s_], v[s_] = 1 - u[s_], 1 - v[s_]; P = a[i] + (b[i] - a[i]) * u[:, None] + (c[i] - a[i]) * v[:, None]; N = nn[i] / (ar[i][:, None] + 1e-9); D = N * .75 - V(0, down, 0) + clump * W(P, 7, 3) + r.normal(0, .16, (m, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; ln = L * (.72, .95, 1.12)[j % 3] * r.uniform(.55, 1.1, m)[:, None] * (1 + .35 * wob(P.astype(np.float32), 5, 9))[:, None]
        strands(name + 'h', np.stack([P - N * .02, P + D * ln * .55, P + D * ln - V(0, .28, 0) * ln], 1).reshape(-1, 3), 3, thick, plain('hair', tuple(col), .62, spec=.25))
def ribbon(name, C, wide, mat, n=60, m=11, ripple=.05, k=9., thick=.0035, seed=0):
    """A strip of cloth along a line, rippling as it goes. wide: which way its width runs, and how far."""
    c = line(C, n); t = np.linspace(0, 1, n); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; w = np.array([np.interp(t, np.linspace(0, 1, len(wide)), np.array(wide, float)[:, i]) for i in range(3)]).T if np.ndim(wide) == 2 else np.tile(V(*wide), (n, 1)); N = np.cross(T, w); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9; co = np.array([c[i] + w[i] * u + N[i] * ripple * (math.sin(k * t[i] * 6.28 + 3 * u + seed) * min(1, 5 * t[i]) + .5 * math.sin(4 * u + k * t[i])) for i in range(n) for u in np.linspace(-1, 1, m)])
    o = raw_mesh(name, [(co, [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(n - 1) for j in range(m - 1)])], mat, True, 1); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = thick; return co.reshape(n, m, 3)
def braid(p, on, P, mat, r=.03, n=60, off=.02, twist=True): q = p.onto(on, line(P, n), off)[0]; raw_mesh('braid', rope(q, r, n * 2, max(4, n // 5)) if twist else [tube(q, r, 7)], mat); return q
FORE = [(0, .05), (.22, .40), (.70, .66), (1.0, .56), (.92, .24), (.58, .02), (.12, -.06)]; HIND = [(.02, .02), (.40, .02), (.72, -.16), (.70, -.46), (.40, -.66), (.16, -.50), (.03, -.2)]
def moth(c, n, up, size, wing, wing2, body, spot_, put=lambda q: q, lift=.18):
    """A pinned moth: two pairs of wings with eye spots, a furred body, and feathered feelers."""
    c = V(*c); n = unit(n); up = unit(V(*up) - n * (V(*up) @ n)); x = np.cross(up, n); at = lambda a, b, h=0: c + (x * a + up * b + n * (h + lift * abs(a))) * size; G = lambda name, parts, m: raw_mesh(name, [(put(a), b) for a, b in parts], m)
    for prof, m, h in ((HIND, wing2, .02), (FORE, wing, .05)):
        for s in (1, -1): q = line(prof + prof[:1], 34)[:-1]; r = [at(s * a, b, h) for a, b in q]; k = at(s * np.mean([a for a, _ in q]), np.mean([b for _, b in q]), h + .05); o = G('wing', [(np.array(r + [k]), [(i, (i + 1) % 33, 33) for i in range(33)])], m); d = o.modifiers.new('t', 'SOLIDIFY'); d.thickness = .003 * size
    G('eyes', [spun([(0, .012 * size), (e * size, .008 * size), (e * size, 0)], at(s * a, b, .13), n, 16) for s in (1, -1) for a, b, e in ((.66, .38, .10), (.42, -.30, .11))], spot_); G('bars', [tube([at(s * a, b, .115) for a, b in line([(.30, .40), (.46, .20), (.50, .04)], 9)], .022 * size, 6) for s in (1, -1)], spot_)
    G('moth', [tube([at(0, y, .10) for y in np.linspace(.34, -.52, 9)], np.array([.05, .10, .13, .12, .11, .10, .09, .06, .02]) * size, 10)] + [tube([at(s * a, b, .12) for a, b in line([(.03, .32), (.14, .54), (.30, .66)], 8)], np.linspace(.022, .010, 8) * size, 5) for s in (1, -1)], body)
def keycord(p, on, a, b, drop, br, keys=3):
    """The green cord everybody on the staff wears their keys on."""
    g = cloth('cord', lin('#2F7A45'), 'felt', lin('#1D4F2C')); qa, qb = p.onto(on, [a, b], .05)[0]; lo = p.onto(on, [drop], .24)[0][0]; raw_mesh('cord', rope([qa, qa * .5 + lo * .5 + V(.02, -.12, .03), lo], .034, 50, 7) + rope([lo, qb * .5 + lo * .5 + V(-.02, -.12, .03), qb], .034, 50, 7), g); raw_mesh('keyring', [ringt(lo + V(0, -.12, 0), .13, (.25, .1, 1), .020, 30)], br)
    for i in range(keys): t = math.radians(-20 + 20 * i); d = V(math.sin(t), -math.cos(t), .05 * i); o = lo + V(0, -.24, .03 + .03 * i); u = V(d[1] * -1, d[0], 0); raw_mesh('key', [ringt(o + d * .09, .085, (0, .1, 1), .024, 20), tube([o + d * .17, o + d * .50], .024, 7), tube([o + d * .47, o + d * .47 + u * .11], .026, 6), tube([o + d * .37, o + d * .37 + u * .085], .024, 6)], br)
def tuft(c, n, r, mat, seed=0): R = np.random.RandomState(seed); raw_mesh('tuft', [tube(line([c, c + (unit(n) + R.normal(0, .35, 3)) * r * .6, c + (unit(n) + R.normal(0, .55, 3)) * r], 5), np.linspace(.018, .006, 5), 5) for _ in range(26)], mat)

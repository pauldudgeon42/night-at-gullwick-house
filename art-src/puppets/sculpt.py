"""The puppet workshop: clay that can be pushed together and carved (signed distance fields), cloth, yarn, stitches and buttons.
   Everything is measured in units of 10 cm on the puppet's own scale: x to its left, y up, z towards you."""
import math, numpy as np, bpy
from skimage.measure import marching_cubes
from scipy.interpolate import CubicSpline, RegularGridInterpolator
V = lambda *a: np.array(a, float)
B = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1) * .1
unit = lambda v: np.asarray(v, float) / (np.linalg.norm(v) + 1e-9)
def turn(axis, deg):
    a = unit(axis); t = math.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K
def line(pts, n=24): P = np.array(pts, float); return CubicSpline(np.arange(len(P)), P)(np.linspace(0, len(P) - 1, n)) if len(P) > 2 else P[0] + (P[1] - P[0]) * np.linspace(0, 1, n)[:, None]
def wob(p, f=1., seed=0):
    r = np.random.RandomState(seed); v = np.zeros(p.shape[:-1], np.float32)
    for i in range(5): d = r.normal(size=3); d *= f * (1 + i * .55) / np.linalg.norm(d); v = v + np.sin(p @ d.astype(np.float32) + r.uniform(0, 6.28)) / (1 + i * .5)
    return v / 2.3
# ---------- shapes: each is a function from points to distance ----------
def ell(c, r, R=None):
    c, r = np.asarray(c, np.float32), np.asarray(np.broadcast_to(r, 3), np.float32); R = None if R is None else np.asarray(R, np.float32)
    def f(p): q = p - c; q = q if R is None else q @ R; k = np.linalg.norm(q / r, axis=-1); m = np.linalg.norm(q / r ** 2, axis=-1); return k * (k - 1) / np.maximum(m, 1e-6)
    return f
def cone(a, b, ra, rb):
    a, b = np.asarray(a, np.float32), np.asarray(b, np.float32); d = b - a; L = float(d @ d) + 1e-9
    def f(p): q = p - a; t = np.clip(q @ d / L, 0, 1); return np.linalg.norm(q - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
    return f
def path(P, r, k=.05):
    P = np.asarray(P, float); r = np.broadcast_to(r, len(P)); return blend(*[cone(P[i], P[i + 1], r[i], r[i + 1]) for i in range(len(P) - 1)], k=k)
def boxy(c, h, r=.1, R=None):
    c, h = np.asarray(c, np.float32), np.asarray(h, np.float32) - r; R = None if R is None else np.asarray(R, np.float32)
    def f(p): q = p - c; q = np.abs(q if R is None else q @ R) - h; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
    return f
def stack(rows, c=(0, 0), pw=2.0):
    """A body built up from cross-sections: rows of (y, half width, half depth, z shift). pw above 2 squares the section off."""
    R = np.array(rows, float); R = R[np.argsort(R[:, 0])]; ip = [CubicSpline(R[:, 0], R[:, i]) if len(R) > 3 else (lambda y, i=i: np.interp(y, R[:, 0], R[:, i])) for i in (1, 2, 3)]; lo, hi = R[0, 0], R[-1, 0]
    def f(p):
        y = np.clip(p[..., 1], lo, hi); w, d, z = [q(y).astype(np.float32) for q in ip]; w, d = np.maximum(w, .02), np.maximum(d, .02); a = np.abs((p[..., 0] - c[0]) / w); b = np.abs((p[..., 2] - c[1] - z) / d); k = (a ** pw + b ** pw) ** (1 / pw); s = (k - 1) * np.minimum(w, d); o = np.maximum(p[..., 1] - hi, lo - p[..., 1]); return np.where(o > 0, np.hypot(np.maximum(s, 0), o), np.maximum(s, o))
    return f
def blend(*F, k=.12):
    def f(p):
        d = F[0](p)
        for g in F[1:]: e = g(p); h = np.maximum(k - np.abs(d - e), 0) / k; d = np.minimum(d, e) - h * h * k * .25
        return d
    return f
def carve(F, G, k=.08):
    def f(p): d, e = F(p), -G(p); h = np.maximum(k - np.abs(d - e), 0) / k; return np.maximum(d, e) + h * h * k * .25
    return f
def keep(F, n, at, k=.04):
    """Only the part of F on the side of a plane that n points to."""
    n, at = np.asarray(unit(n), np.float32), np.asarray(at, np.float32); return carve(F, lambda p: (p - at) @ n, k)
def shell(F, t): return lambda p: np.abs(F(p)) - t
def grow(F, t): return lambda p: F(p) - (t(p) if callable(t) else t)
# ---------- from clay to mesh ----------
def solid(F, lo, hi, h=.03):
    lo, hi = np.asarray(lo, float), np.asarray(hi, float); n = np.ceil((hi - lo) / h).astype(int) + 1; ax = [(lo[i] + h * np.arange(n[i])).astype(np.float32) for i in range(3)]; D = np.empty(n, np.float32)
    # coarse look first, then only measure finely where the surface is near
    s = 6; ca = [np.arange(0, n[i] + s, s) for i in range(3)]; C = F(np.stack(np.meshgrid(*[(lo[i] + h * ca[i]).astype(np.float32) for i in range(3)], indexing='ij'), -1)); near = np.zeros(n, bool); far = 1.3 * s * h * 1.75
    for i in range(len(ca[0]) - 1):
        for j in range(len(ca[1]) - 1):
            for l in range(len(ca[2]) - 1):
                q = C[i:i + 2, j:j + 2, l:l + 2]; sl = tuple(slice(a[m], a[m] + s) for a, m in zip(ca, (i, j, l))); D[sl] = q.mean()
                if q.min() < far and q.max() > -far: near[sl] = True
    I = np.argwhere(near); P = lo.astype(np.float32) + h * I.astype(np.float32); out = np.empty(len(P), np.float32)
    for a in range(0, len(P), 400000): out[a:a + 400000] = F(P[a:a + 400000])
    D[tuple(I.T)] = out; co, f, _, _ = marching_cubes(D, 0, spacing=(h, h, h)); return co + lo, f[:, ::-1]
def grad(F, p, e=.01):
    p = np.asarray(p, np.float32); g = np.stack([F(p + d) - F(p - d) for d in np.eye(3, dtype=np.float32) * e], -1); return g / (np.linalg.norm(g, axis=-1, keepdims=True) + 1e-9)
def hollow(F, p, e=.06):
    """How far a spot sits in a dip: the wash of dark paint settles there."""
    p = np.asarray(p, np.float32); n = grad(F, p); return np.clip((F(p + n * e) - F(p) - e) / -e, -1, 1) * -1 if False else np.clip((e - F(p + n * e)) / e * 2.2, 0, 1)
def onto(F, p, d=None, steps=40):
    """Slide points onto the surface: straight along d, or by the shortest way."""
    p = np.array(p, np.float32).reshape(-1, 3)
    if d is not None:      # a ray that misses falls back to the place where it passed closest
        d = np.asarray(d, np.float32); best, q = np.full(len(p), 1e9, np.float32), p.copy(); run = np.zeros(len(p), np.float32)
        for _ in range(steps + 20):
            e = F(p); b = np.abs(e) < best; best[b] = np.abs(e)[b]; q[b] = p[b]; st = np.clip(e * .7, -.5, .5) * (run < 8); run += np.abs(st); p = p + d * st[:, None]
            if ((np.abs(e) < .003) | (np.abs(st) < .002)).all(): break

        p = q; steps = 6 if best.max() > .004 else 0
        if steps: k = best > .004; p[k] = onto(F, p[k])
        return p.astype(float)
    for _ in range(steps):
        e = F(p); p = p - grad(F, p) * e[:, None]
        if (np.abs(e) < .003).all(): break
    return p.astype(float)
def mesh(name, co, f, mat, col=None, smooth=True, sub=0):
    me = bpy.data.meshes.new(name); co = np.asarray(co, float); f = np.asarray(f); me.from_pydata(B(co).tolist(), [], f.tolist())
    if col is not None: a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.broadcast_to(col, (len(co), 3)), np.ones(len(co))].astype(np.float32).ravel())
    me.update(); me.validate()
    if smooth: me.shade_smooth()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat)
    if sub: x = o.modifiers.new('s', 'SUBSURF'); x.levels = x.render_levels = sub
    return o
def tube(P, r, n=10, ends=True):
    P = np.asarray(P, float); R = np.broadcast_to(r, len(P)).astype(float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; u = np.cross(T[0], (.13, .2, 1.)); u = unit(u) if np.linalg.norm(u) > .05 else unit(np.cross(T[0], (1, 0, 0))); co = []
    for p, t, q in zip(P, T, R): u = unit(u - t * (u @ t)); v = np.cross(t, u); co += [p + q * (u * math.cos(w) + v * math.sin(w)) for w in np.linspace(0, 2 * np.pi, n, endpoint=False)]
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(P) - 1) for j in range(n)]; k = len(co)
    if ends: co += [P[0], P[-1]]; f += [(k, (j + 1) % n, j, j) for j in range(n)] + [(k + 1, k - n + j, k - n + (j + 1) % n, k - n + (j + 1) % n) for j in range(n)]
    return np.array(co), f
def many(parts):
    """Join lots of (points, faces) into one mesh."""
    C, F, k = [], [], 0
    for co, f in parts: C.append(co); F += [tuple(dict.fromkeys(i + k for i in q)) for q in f]; k += len(co)
    return np.concatenate(C), F
def spun(prof, at, up=(0, 1, 0), n=28):
    """Turned on a lathe: (radius, height) pairs round an axis."""
    up = unit(up); u = unit(np.cross(up, (.3, .1, 1.))); v = np.cross(up, u); co = [np.asarray(at) + up * h + r * (u * math.cos(w) + v * math.sin(w)) for r, h in prof for w in np.linspace(0, 2 * np.pi, n, endpoint=False)]; return np.array(co), [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(prof) - 1) for j in range(n)]
def raw_mesh(name, parts, mat, smooth=True, sub=0, col=None):
    co, f = many(parts); me = bpy.data.meshes.new(name); me.from_pydata(B(co).tolist(), [], [q for q in f if len(q) > 2])
    if col is not None: a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.broadcast_to(col, (len(co), 3)), np.ones(len(co))].astype(np.float32).ravel())
    me.update(); me.validate(); smooth and me.shade_smooth(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat)
    if sub: x = o.modifiers.new('s', 'SUBSURF'); x.levels = x.render_levels = sub
    return o
def fuzz(name, co, f, mat, n, length=.05, thick=.004, seed=0, lie=.5, down=.3):
    """The loose fibres that stand up off felt and wool."""
    r = np.random.RandomState(seed); co = np.asarray(co, float); f = np.asarray(f)[:, :3]; a, b, c = co[f[:, 0]], co[f[:, 1]], co[f[:, 2]]; nn = np.cross(b - a, c - a); ar = np.linalg.norm(nn, axis=1); i = r.choice(len(f), n, p=ar / ar.sum()); u, v = r.rand(n), r.rand(n); s = u + v > 1; u[s], v[s] = 1 - u[s], 1 - v[s]
    P = a[i] + (b[i] - a[i]) * u[:, None] + (c[i] - a[i]) * v[:, None]; N = nn[i] / (ar[i][:, None] + 1e-9); D = N + r.normal(0, lie, (n, 3)) - V(0, down, 0); D /= np.linalg.norm(D, axis=1)[:, None]; L = length * r.uniform(.4, 1.4, n)[:, None]; bend = r.normal(0, .4, (n, 3)); Q = np.stack([P, P + D * L * .5, P + D * L + bend * L * .4], 1).reshape(-1, 3); return strands(name, Q, 3, thick, mat)
def strands(name, Q, seg, thick, mat):
    n = len(Q) // seg; h = bpy.data.hair_curves.new(name); h.add_curves([seg] * n); h.attributes['position'].data.foreach_set('vector', B(Q).astype(np.float32).ravel()); a = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.full(n * seg, thick * .1, np.float32)); h.materials.append(mat); o = bpy.data.objects.new(name, h); bpy.context.scene.collection.objects.link(o); return o
# ---------- what things are made of ----------
def lin(hexa): c = [int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return np.array([v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c])
def base(name, color=(.5, .5, .5), rough=.6, metal=0, spec=.5, sheen=0, sss=0, attr=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; p = n['Principled BSDF']; I = p.inputs; I['Base Color'].default_value = (*color, 1); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal; I['Specular IOR Level'].default_value = spec
    if sheen: I['Sheen Weight'].default_value = sheen; I['Sheen Roughness'].default_value = .5
    if sss: I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = (.012, .006, .003); I['Subsurface Scale'].default_value = 1
    out = None
    if attr: a = n.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; l.new(a.outputs['Color'], I['Base Color']); out = a.outputs['Color']
    tc = n.new('ShaderNodeTexCoord'); return m, n, l, p, tc.outputs['Object'], out
def noise(n, l, co, scale, detail=3, stretch=None):
    if stretch: mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; l.new(co, mp.inputs['Vector']); co = mp.outputs['Vector']
    t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail; l.new(co, t.inputs['Vector']); return t.outputs['Fac']
def bump(n, l, p, hs):
    prev = None
    for h, k, d in hs:
        u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = k; u.inputs['Distance'].default_value = d; l.new(h, u.inputs['Height'])
        if prev: l.new(prev, u.inputs['Normal'])
        prev = u.outputs['Normal']
    l.new(prev, p.inputs['Normal'])
def mottle(n, l, src, fac, lo, hi, amount=1):
    r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value, r.inputs['From Max'].default_value, r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = .3, .7, lo, hi; l.new(fac, r.inputs['Value']); x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = amount; l.new(src, x.inputs[6]); l.new(r.outputs['Result'], x.inputs[7]); return x.outputs[2]
def rgb(n, c): r = n.new('ShaderNodeRGB'); r.outputs[0].default_value = (*c, 1); return r.outputs[0]
def clay(name='clay', rough=.5, sss=.12):
    """Painted clay: thumb marks, brush strokes, a little life under the surface."""
    m, n, l, p, co, col = base(name, rough=rough, spec=.42, sss=sss, attr=True); l.new(mottle(n, l, mottle(n, l, col, noise(n, l, co, 26, 4), .88, 1.08), noise(n, l, co, 190, 3, (1, 1, .35)), .93, 1.05), p.inputs['Base Color']); bump(n, l, p, [(noise(n, l, co, 34, 2), .5, .0032), (noise(n, l, co, 150, 4, (1, 1, .4)), .35, .0011)]); return m
def cloth(name, color, kind='felt', color2=None, size=1.):
    c = np.asarray(color, float); c2 = np.asarray(color2, float) if color2 is not None else c * .62; m, n, l, p, co, _ = base(name, c, dict(felt=.95, tweed=.95, wool=.95, linen=.9, velvet=.8, silk=.42, leather=.44, knit=.95)[kind], spec=.25 if kind not in ('silk', 'leather') else .5, sheen=dict(felt=.35, wool=.3, velvet=1, tweed=.2, knit=.3, linen=.1).get(kind, 0)); src = rgb(n, c)
    def wave(d, s): w = n.new('ShaderNodeTexWave'); w.bands_direction = d; w.inputs['Scale'].default_value = s / size; w.inputs['Distortion'].default_value = 1.2; w.inputs['Detail Scale'].default_value = 2; l.new(co, w.inputs['Vector']); return w.outputs['Fac']
    def mix(a, b, f): x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; l.new(f, x.inputs[0]); l.new(a, x.inputs[6]); l.new(b, x.inputs[7]); return x.outputs[2]
    big = noise(n, l, co, 12, 4)
    if kind in ('tweed', 'linen', 'wool'):
        s = dict(tweed=34, linen=62, wool=58)[kind]; a, b = wave('DIAGONAL' if kind == 'tweed' else 'X', s * (.6 if kind == 'tweed' else 1)), wave('Z', s); x = n.new('ShaderNodeMath'); x.operation = 'MULTIPLY'; l.new(a, x.inputs[0]); l.new(b, x.inputs[1]); y = n.new('ShaderNodeMath'); y.operation = 'MAXIMUM'; l.new(a, y.inputs[0]); l.new(b, y.inputs[1]); f = n.new('ShaderNodeMath'); f.operation = 'SUBTRACT'; l.new(y.outputs[0], f.inputs[0]); l.new(x.outputs[0], f.inputs[1]); weave = f.outputs[0]
        fl = n.new('ShaderNodeMapRange'); fl.inputs['From Min'].default_value, fl.inputs['From Max'].default_value = .4, .75; l.new(noise(n, l, co, 210, 2), fl.inputs['Value']); src = mix(src, rgb(n, c2), weave if kind == 'tweed' else fl.outputs['Result']); hs = [(noise(n, l, co, 9, 2), .5, .012), (weave, .55, .0022), (noise(n, l, co, 330, 3), .6, .002)]
    elif kind == 'knit': w = wave('Z', 26); hs = [(noise(n, l, co, 10, 2), .4, .01), (w, .9, .005), (noise(n, l, co, 200, 3), .6, .002)]; src = mix(src, rgb(n, c2), noise(n, l, co, 160, 3))
    elif kind == 'leather': hs = [(noise(n, l, co, 14, 5), .7, .010), (noise(n, l, co, 110, 5), .5, .0022)]; src = mottle(n, l, src, noise(n, l, co, 22, 6), .6, 1.25)
    elif kind == 'silk': hs = [(noise(n, l, co, 11, 3, (2.2, 2.2, .5)), .55, .012), (wave('Z', 90), .10, .001)]
    elif kind == 'velvet': hs = [(noise(n, l, co, 9, 3, (2, 2, .6)), .55, .014), (noise(n, l, co, 380, 2), .4, .0014)]
    else: hs = [(noise(n, l, co, 9, 3), .55, .010), (noise(n, l, co, 90, 5), .55, .0028), (noise(n, l, co, 420, 3), .6, .0016)]; src = mottle(n, l, src, noise(n, l, co, 120, 5), .78, 1.15)
    l.new(mottle(n, l, src, big, .74, 1.12), p.inputs['Base Color']); bump(n, l, p, hs); m['fuzz'] = dict(felt=1., wool=.8, tweed=.6, knit=1., velvet=.25).get(kind, 0); m['c'] = list(np.clip(c * 1.25 + .015, 0, 1)); return m
def yarn(name, color, color2=None):
    """Wool for hair: two plies twisted together."""
    c = np.asarray(color, float); m, n, l, p, co, _ = base(name, c, .85, spec=.25, sheen=.3); src = mottle(n, l, rgb(n, c), noise(n, l, co, 60, 4), .62, 1.25); l.new(mottle(n, l, src, noise(n, l, co, 420, 2), .75, 1.15), p.inputs['Base Color']); bump(n, l, p, [(noise(n, l, co, 330, 3), .7, .0022)]); m['c'] = list(np.clip(c * 1.35 + .02, 0, 1)); return m
def wood(name, color=(.10, .035, .012)): m, n, l, p, co, _ = base(name, color, .38); l.new(mottle(n, l, rgb(n, color), noise(n, l, co, 60, 5, (1, 1, .12)), .5, 1.4), p.inputs['Base Color']); bump(n, l, p, [(noise(n, l, co, 90, 4, (1, 1, .1)), .3, .0012)]); return m
def metal(name, color=(.72, .44, .15), rough=.3):
    m, n, l, p, co, _ = base(name, color, rough, metal=1); l.new(mottle(n, l, rgb(n, color), noise(n, l, co, 45, 6), .45, 1.12), p.inputs['Base Color']); r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value, r.inputs['From Max'].default_value, r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = .3, .7, rough * .7, rough * 1.9; l.new(noise(n, l, co, 60, 5), r.inputs['Value']); l.new(r.outputs['Result'], p.inputs['Roughness']); bump(n, l, p, [(noise(n, l, co, 60, 3), .2, .0012)]); return m
def plain(name, color, rough=.5, metal=0, spec=.5, emit=0, alpha=1):
    m, n, l, p, co, _ = base(name, color, rough, metal, spec); p.inputs['Alpha'].default_value = alpha; bump(n, l, p, [(noise(n, l, co, 120, 3), .25, .0015)]) if alpha == 1 else None; return m

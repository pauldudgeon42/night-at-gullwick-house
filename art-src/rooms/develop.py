"""From render to picture: clean each lamp circuit, finish it like a photograph of a miniature set, then stack the circuits
   so that the game can lay them over one another with 'screen' and get exactly the finished picture when all are lit."""
import numpy as np, cv2, json, OpenEXR, oidn
from PIL import Image
def srgb(x): x = np.clip(x, 0, None); return np.where(x <= .0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - .055)
def lum(x): return x @ np.array([.2126, .7152, .0722], np.float32)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def film(x): return np.clip((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0, 1)
class Shot:
    def __init__(s, o, k, haze=(.030, .062, .072)):
        s.info = json.load(open(o + '.json')); s.k = k; ch = {}
        for part in OpenEXR.File(o + '.exr').parts:
            for n, c in part.channels.items(): ch[n.split('.', 1)[1]] = c.pixels.astype(np.float32)
        s.alb = ch['Denoising Albedo'][..., :3]; dn = np.stack([ch['Denoising Normal.' + c] for c in 'XYZ'], -1); s.z = ch['Depth.Z']; s.nor = np.stack([ch['Normal.' + c] for c in 'XYZ'], -1); s.dif = ch['Diffuse Color'][..., :3]; s.emit = ch['Emission'][..., :3] if 'Emission' in ch else None
        s.g = {g: oidn.clean(ch['Combined_' + g][..., :3], s.alb, dn) for g in s.info['groups']}
        s.H, s.W = s.z.shape; s.u = max(1, k * 1.2); s.px = 1.2 * k; s.o = s.info['crop'][:2] if s.info.get('crop') else (0, 0); s.haze = haze
        zz = np.where(s.z > 1e4, 60, s.z).astype(np.float32)
        s.zz = zz
        yy, xx = np.mgrid[0:s.H, 0:s.W].astype(np.float32); s.yy = yy; s.gx, s.gy = xx / s.px + s.o[0], yy / s.px + s.o[1]
    def poly(s, P, blur): m = np.zeros((s.H, s.W), np.float32); P = np.array([[(x - s.o[0]) * s.px, (y - s.o[1]) * s.px] for x, y in P]); cv2.fillPoly(m, [np.round(P * 16).astype(np.int32)], 1.0, cv2.LINE_AA, 4); return (cv2.GaussianBlur(m, (0, 0), blur) if blur else m), P
    def overlay(s, groups):
        out = np.zeros((s.H, s.W, 3), np.float32)
        for poly, c, a, g in s.info['shafts']:
            if g not in groups: continue
            m, P = s.poly(poly, 9 * s.px); top = P[:, 1].min(); bot = P[:, 1].max(); m *= np.clip(1.05 - (s.yy - top) / max(1, bot - top), .0, 1) ** .8; q = (s.gx + s.gy * .35); out += (m * (.82 + .18 * np.sin(q * .045) * np.sin(q * .021 + 1)))[..., None] * np.array(c) * a * .15
        if 'base' in groups:
            for poly, c, a, g in s.info['sheen']: out += s.poly(poly, .8 * s.px)[0][..., None] * np.array(c) * a * .35
        for (x, y), q, c, k, r, g in s.info['glow']:
            if g in groups: d = np.hypot(s.gx - x, s.gy - y) / (r * q); out += (np.exp(-(d * 1.6) ** 2 * 2) * .5 + np.exp(-(d * 5) ** 2) * .5)[..., None] * np.array(c) * k * .35
        return out
    def picture(s, groups, expose=1.25):
        """A lit miniature photographed close up: soft shadows lifted towards midnight, warm lamps, dust in the crevices, a shallow lens."""
        rgb = sum(s.g[g] for g in groups)
        if 'bolt' in groups and s.emit is not None:
            m = np.zeros((s.H, s.W), np.float32)
            for P in s.info['skies']: m = np.maximum(m, s.poly(P, 0)[0])
            rgb = rgb + (s.emit * m[..., None]) * np.array((1.2, 1.25, 1.4))
        if not hasattr(s, 'brush'):
            r = np.random.RandomState(3); n = cv2.GaussianBlur(r.normal(size=(s.H, s.W)).astype(np.float32), (0, 0), sigmaX=2.6 * s.u, sigmaY=.7 * s.u) * 2.2; n2 = cv2.GaussianBlur(r.normal(size=(s.H, s.W)).astype(np.float32), (0, 0), 5 * s.u) * 8; s.brush = (1 + .030 * n + .030 * n2)[..., None]
            s.soft = np.clip(np.maximum(smooth(.66, 1.0, (s.gy - 60) / 840) * .50, smooth(120, 0, s.gy) * .45), 0, 1)[..., None]
        if not hasattr(s, 'dip'): lz = np.log(np.maximum(s.zz, .1)); s.dip = np.clip(sum(np.clip((cv2.GaussianBlur(lz, (0, 0), r * s.u) - lz), -.03, .03) * w for r, w in ((3, 7), (9, 5))), -.32, .20)[..., None]
        fill = s.dif * np.array((.0105, .0165, .0205), np.float32) * (1 if 'base' in groups else 0); x = rgb + fill; x = x * (1 + s.dip) * s.brush
        air = np.clip((s.zz - 6.5) / 5, 0, 1)[..., None] * np.array(s.haze, np.float32) * .16; x = x + air + s.overlay(groups) * .7
        br = np.minimum(np.maximum(x - .9, 0), 3); x = x + (.08 * cv2.GaussianBlur(br, (0, 0), 12 * s.px) + .075 * cv2.GaussianBlur(br, (0, 0), 44 * s.px)) * np.array((1.10, .90, .74), np.float32)
        for r, w0 in ((1.3, 0.), (2.6, .5)): w = np.clip((s.soft - w0) * 2, 0, 1); x = x * (1 - w) + cv2.GaussianBlur(x, (0, 0), r * s.px) * w
        L = lum(x)[..., None]; x = np.maximum(L + (x - L) * 1.06, 0); t = np.clip(L / .5, 0, 1); x = x * (np.array((.90, 1.0, 1.10)) * (1 - t) + np.array((1.03, 1.0, .95)) * t)
        img = srgb(film(np.power(np.maximum(x * expose, 0) / .18, .93) * .18)).astype(np.float32); img = img + np.array((.004, .012, .019)) * (1 - img) ** 6 * (1 if 'base' in groups else 0)
        return np.clip(img * (1 - .26 * np.clip(np.hypot((s.gx - 800) / 1000, (s.gy - 430) / 620) - .5, 0, 1)[..., None] ** 1.3), 0, 1)
    def stack(s, order=None):
        """[(name, picture)]: the base, then one 'screen' layer for each circuit. Lightning comes last and is left out of the finished picture."""
        gs = [g for g in (order or s.info['groups']) if g not in ('base', 'bolt') and g in s.g]; on = ['base']; S = s.picture(on); out = [('base', S)]
        for g in gs: on.append(g); N = np.maximum(s.picture(on), S); out.append((g, screen(S, N))); S = N
        full = S
        if 'bolt' in s.g: out.append(('bolt', screen(S, np.maximum(s.picture(on + ['bolt']), S))))
        return full, out
def screen(a, b): L = np.clip(1 - (1 - b) / np.maximum(1 - a, .004), 0, 1); return L * np.clip((.985 - a) / .03, 0, 1)
def save(path, img, a=None, quality=84):
    x = (np.clip(img, 0, 1) * 255 + .5).astype(np.uint8); x = np.dstack([x, (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)]) if a is not None else x; Image.fromarray(x).save(path, **({'quality': quality, 'method': 6} if path.endswith('webp') else {}))

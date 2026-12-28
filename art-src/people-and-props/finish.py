"""The cel-shaded finish: real light, settled into steps, with ink where shapes meet."""
import numpy as np, cv2, OpenEXR
def load(path):
    f = OpenEXR.File(path); out = {}
    for part in f.parts:
        for k, c in part.channels.items(): out[k] = c.pixels
    return out
def pick(ch, name):
    for k, v in ch.items():
        if name in k: return v.astype(np.float32)
def srgb(x): x = np.clip(x, 0, None); return np.where(x <= .0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - .055)
def lum(x): return x @ np.array([.2126, .7152, .0722], np.float32)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def film(x): return np.clip((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0, 1)
def steps(L, n, soft):
    """Light level in stops, settled into n-per-stop steps with a soft edge between them."""
    s = np.log2(np.maximum(L, 1e-4)) * n; f = np.floor(s); return np.exp2((f + smooth(.5 - soft, .5 + soft, s - f)) / n)
def finish(path, amount=0, per=0, soft=0, ink=0, width=1, expose=1.0, paint=True, sat=1.0, bare=False):
    """A small hand-made thing under a warm lamp: dust and dark wash in the dips, a worn light edge, a trace of brushwork. No ink."""
    ch = load(path); c = pick(ch, 'Combined'); rgb, a = c[..., :3], c[..., 3]; z = pick(ch, 'Depth'); z = z if z.ndim == 2 else z[..., 0]; u = c.shape[1] / 512
    zz = np.where(z > 1e4, np.max(z[z < 1e4], initial=1.), z).astype(np.float32); lz = np.log(np.maximum(zz, .05)); m = cv2.erode((a > .98).astype(np.float32), np.ones((5, 5), np.uint8)); m = cv2.GaussianBlur(m, (0, 0), 1.2 * u)
    dip = sum(np.clip(cv2.GaussianBlur(lz, (0, 0), r * u) - lz, -.012, .012) * w for r, w in ((2, 14), (6, 9))) * m
    r = np.random.RandomState(7); n = cv2.GaussianBlur(r.normal(size=zz.shape).astype(np.float32), (0, 0), sigmaX=2.4 * u, sigmaY=.7 * u) * 2.2; n2 = cv2.GaussianBlur(r.normal(size=zz.shape).astype(np.float32), (0, 0), 6 * u) * 9
    x = rgb * expose * 1.12 * (1 + np.clip(dip, -.32, .2) + .022 * n + .028 * n2)[..., None]; g = lum(x)[..., None]; x = np.maximum(g + (x - g) * 1.02, 0); t = np.clip(g / .5, 0, 1); x = x * (np.array((.95, 1.0, 1.04)) * (1 - t) + np.array((1.03, 1.0, .95)) * t)
    img = srgb(film(x)).astype(np.float32); img = img + (img - cv2.GaussianBlur(img, (0, 0), 1.1 * u)) * .3
    return np.clip(img, 0, 1), np.clip(a, 0, 1)
def save(path, img, a=None, quality=90):
    from PIL import Image
    x = (img * 255 + .5).astype(np.uint8)
    if a is not None: x = np.dstack([x, (a * 255 + .5).astype(np.uint8)])
    Image.fromarray(x).save(path, **({'quality': quality, 'method': 5} if path.endswith('webp') else {}))
def room(o, k=.5, amount=.62, out=None, crop=None, haze=(.030, .062, .072), save_=True):
    """A whole room: the same cel light and ink, then dusty air, shafts of light and glowing lamps laid over."""
    import json
    info = json.load(open(o + '.json')); ch = load(o + '.exr'); rgb = pick(ch, 'Combined')[..., :3]; alb = pick(ch, 'Diffuse Color'); alb = (alb if alb is not None else pick(ch, 'DiffCol'))[..., :3]; nor = np.stack([pick(ch, 'Normal.' + c) for c in 'XYZ'], -1); z = pick(ch, 'Depth'); z = z if z.ndim == 2 else z[..., 0]
    H, W = z.shape; u = max(1, k * 1.2); px = 1.2 * k; ox, oy = (info['crop'][0], info['crop'][1]) if info.get('crop') else (0, 0)
    base = np.maximum(alb, .02); light = rgb / (base + .03); L = lum(light); Ls = cv2.bilateralFilter(np.log2(np.maximum(L, 1e-4)).astype(np.float32), 9, .55, 4 * u); q = steps(np.exp2(Ls), .95, .2); cel = rgb * (q / np.maximum(L, 1e-4))[..., None]; spec = np.maximum(rgb - cel * 1.7, 0) * .6; out_ = rgb * (1 - amount) + (cel + spec) * amount
    zz = np.where(z > 1e4, 60, z).astype(np.float32); K = np.ones((3, 3), np.uint8); lap = np.abs(cv2.Laplacian(zz, cv2.CV_32F, ksize=3)) / np.maximum(zz, .1); dn = sum(np.abs(cv2.Sobel(nor[..., i], cv2.CV_32F, 1, 0, ksize=3)) + np.abs(cv2.Sobel(nor[..., i], cv2.CV_32F, 0, 1, ksize=3)) for i in range(3)) / 8
    e = np.maximum(smooth(.010, .045, lap), smooth(.4, .95, dn) * .75); e = cv2.dilate(e.astype(np.float32), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2, 2))) if k > .8 else e; e = cv2.GaussianBlur(e.astype(np.float32), (0, 0), .55 * u)[..., None]
    air = np.clip((zz - 6.5) / 5, 0, 1)[..., None] * np.array(haze, np.float32) * .55; out_ = out_ * (1 - np.clip(e, 0, 1) * .9) + air
    glow = np.zeros_like(out_); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); gx, gy = xx / px + ox, yy / px + oy
    for poly, c, a in info['shafts']:
        m = np.zeros((H, W), np.float32); P = np.array([[(x - ox) * px, (y - oy) * px] for x, y in poly]); cv2.fillPoly(m, [np.round(P * 16).astype(np.int32)], 1.0, cv2.LINE_AA, 4); m = cv2.GaussianBlur(m, (0, 0), 9 * px); top = P[:, 1].min(); bot = P[:, 1].max(); m *= np.clip(1.05 - (yy - top) / max(1, bot - top), .0, 1) ** .8
        st = .82 + .18 * np.sin((gx + gy * .35) * .045) * np.sin((gx + gy * .35) * .021 + 1); glow += (m * st)[..., None] * np.array(c) * a * .22
    for poly, c, a in info.get('sheen', []):
        m = np.zeros((H, W), np.float32); P = np.array([[(x - ox) * px, (y - oy) * px] for x, y in poly]); cv2.fillPoly(m, [np.round(P * 16).astype(np.int32)], 1.0, cv2.LINE_AA, 4); glow += cv2.GaussianBlur(m, (0, 0), .8 * px)[..., None] * np.array(c) * a * .35
    for (x, y), s, c, g, r in info['glow']: d = np.hypot(gx - x, gy - y) / (r * s); glow += (np.exp(-(d * 1.6) ** 2 * 2) * .5 + np.exp(-(d * 5) ** 2) * .5)[..., None] * np.array(c) * g * .35
    br = np.maximum(out_ - .9, 0); br = np.minimum(br, 3); out_ = out_ + glow + .10 * cv2.GaussianBlur(br, (0, 0), 14 * px) + .10 * cv2.GaussianBlur(br, (0, 0), 40 * px)
    g = lum(out_)[..., None]; out_ = np.maximum(g + (out_ - g) * 1.14, 0); img = srgb(film(out_ * 1.15)).astype(np.float32); p = cv2.bilateralFilter(img, 7, .07, 3 * u); img = p + (img - p) * .4
    v = 1 - .38 * np.clip(np.hypot((gx - 800) / 1000, (gy - 430) / 620) - .45, 0, 1)[..., None] ** 1.3; img = img * v
    if save_: save((out or o) + '.png', img)
    return img

"""The torn letter: the library writing table by firelight, seen from above, and the creased sheet the game tears into nine."""
from kit import *; import tex as T, cv2
from PIL import Image, ImageDraw
from drawer import walnut
PW, PH = 6.6, 4.26           # the sheet, and the middle of everything
def hide(): 
    """Bottle-green leather, rubbed pale where elbows go, with a gold line tooled round it."""
    W, H = 2400, 1700; n, m = T.noise(H, W, 260, 3, 6), T.noise(H, W, 14, 4, 4); a = np.array((26, 58, 50)) * (.62 + .62 * n)[..., None] * (.86 + .28 * m)[..., None]; g = np.clip((T.noise(H, W, 420, 8, 4) - .5) * 3, 0, 1)[..., None]; a = a * (1 - .22 * g) + np.array((112, 104, 74)) * .22 * g; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); gold = (176, 134, 62)
    for q, w in ((60, 9), (92, 3)): d.rectangle([q, q, W - q, H - q], outline=gold, width=w)
    for x in range(120, W - 100, 60): [d.arc([x - 22, y - 22, x + 22, y + 22], s, s + 180, gold, 3) for y, s in ((118, 0), (H - 118, 180))]
    for y in range(120, H - 100, 60): [d.arc([x - 22, y - 22, x + 22, y + 22], s, s + 180, gold, 3) for x, s in ((118, 270), (W - 118, 90))]
    return T.keep('writing-hide', im)
def crumple(w, h, seed, amp=.05, folds=26, n=190):
    """The height of a sheet that has been screwed up and smoothed out again: many small flat facets."""
    r = np.random.RandomState(seed); X, Z = np.meshgrid(np.linspace(-w / 2, w / 2, n), np.linspace(-h / 2, h / 2, int(n * h / w))); H = np.zeros_like(X)
    for i in range(folds): t = r.uniform(0, math.pi); px, pz = r.uniform(-w / 2, w / 2), r.uniform(-h / 2, h / 2); d = (X - px) * math.cos(t) + (Z - pz) * math.sin(t); s = (X - px) * -math.sin(t) + (Z - pz) * math.cos(t); L = r.uniform(.8, 2.6); H += r.uniform(-1, 1) * np.maximum(0, 1 - np.abs(d) / r.uniform(.25, .8)) * np.clip(1.4 - np.abs(s) / L, 0, 1)
    return X, Z, H * amp
def stationery():
    W, H = 1980, 1278; n, m = T.noise(H, W, 300, 6, 6), T.noise(H, W, 26, 7, 4); a = np.array((232, 216, 178)) * (.86 + .2 * n)[..., None] * (.96 + .08 * m)[..., None]; r = np.random.RandomState(3); f = cv2.GaussianBlur((r.uniform(size=(H, W)) > .9992).astype(np.float32), (0, 0), 1.6)[..., None] * 9; a = a * (1 - .25 * np.clip(f, 0, 1)); im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); red = (128, 42, 44)
    for y in range(150, H - 100, 112): d.line([(96, y), (W - 96, y)], (178, 192, 192), 3)
    for q, w in ((52, 10), (72, 3)): d.rectangle([q, q, W - q, H - q], outline=red, width=w)
    for x, y, sx, sy in ((52, 52, 1, 1), (W - 52, 52, -1, 1), (52, H - 52, 1, -1), (W - 52, H - 52, -1, -1)): [d.line([(x + sx * k, y), (x + sx * k, y + sy * (72 - k)), (x, y + sy * (72 - k))] if 0 else [(x + sx * k, y), (x, y + sy * k)], red, 4) for k in (34, 52)]
    return T.keep('stationery', im)
def sheet_():
    X, Z, H = crumple(PW + .3, PH + .3, 11, .16, 40); h, w = X.shape; co = np.stack([X.ravel(), -.06 - (H - H.min()).ravel(), Z.ravel()], 1); f = [[i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j] for i in range(h - 1) for j in range(w - 1)]; uv = [(x / PW + .5, z / PH + .5) for x, z in zip(X.ravel(), Z.ravel())]; mesh(co, f, paper(stationery(), .85, spec=.15, bump=.15), uv=uv, sharp=180)
def scrunched(x, z, r, seed, c=(.52, .46, .34)):
    """A ball of waste paper."""
    q = np.random.RandomState(seed); a, b = np.meshgrid(np.linspace(0, 2 * math.pi, 110, endpoint=False), np.linspace(.02, math.pi - .02, 56)); D = np.stack([np.sin(b) * np.cos(a), np.cos(b), np.sin(b) * np.sin(a)], -1); R = np.full(a.shape, 9.)
    for i in range(46): v = q.normal(size=3); v /= np.linalg.norm(v); R = np.minimum(R, q.uniform(.80, 1.02) / np.maximum(D @ v, .05))
    for i in range(70): v = q.normal(size=3); v /= np.linalg.norm(v); u = np.cross(v, q.normal(size=3)); u /= np.linalg.norm(u); s = D @ u; L = q.uniform(.2, .6); R = R * (1 + q.uniform(-.16, .13) * np.clip(1 - np.abs(D @ v - q.uniform(-.5, .5)) / q.uniform(.05, .16), 0, 1) * np.clip((s - .1) / L, 0, 1))      # and every fold that crosses it
    P = D * R[..., None] * r; co = P.reshape(-1, 3) + [x, -r * .82, z]; n = 110; f = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(55) for j in range(n)] + [list(range(n))[::-1], list(range(55 * n, 56 * n))]; mesh(co, f, cloth(c, 'linen', scale=.05), sharp=26)
def table():
    b = brass(.28); w = walnut(); slab(rect(0, -12, 26, 24), .30, .4, w, .02); lea = paper(hide(), .46, spec=.35, bump=.5); slab(rect(0, -5.3, 15, 10.6), .02, .12, paint((.02, .05, .04)), .03); pane(0, -.045, -5.3, 15, 10.6, lea)
    # an inkstand, a pen, a reading glass and a few more goes at the crossword, all round the edge
    for x, z, r, s in ((-6.2, 2.7, .62, 1), (-5.55, 3.7, .5, 2), (-6.7, -2.3, .58, 3), (-5.7, -4.1, .66, 9), (5.9, -4.3, .55, 5)): scrunched(x, z, r, s)
    g = 5.95, 2.35; th = np.linspace(0, 2 * math.pi, 64); rod([(g[0] + 1.12 * math.cos(t), -.24, g[1] + 1.12 * math.sin(t)) for t in th], .10, b, 14); [rod([(g[0] + R * math.cos(t), -.30, g[1] + R * math.sin(t)) for t in np.linspace(math.radians(a0), math.radians(a1), 20)], [.004, .022, .004], glow((.8, .92, 1), .5), 8) for R, a0, a1 in ((.86, 112, 158), (.74, 122, 142))]; a = math.radians(-62); c, s = math.cos(a), math.sin(a); rod([(g[0] + 1.18 * c, -.24, g[1] + 1.18 * s), (g[0] + 1.5 * c, -.26, g[1] + 1.5 * s)], .09, b, 12); rod([(g[0] + 1.5 * c, -.28, g[1] + 1.5 * s), (g[0] + 2.2 * c, -.32, g[1] + 2.2 * s), (g[0] + 3.7 * c, -.30, g[1] + 3.7 * s)], [.13, .19, .16], walnut('z', .7), 16)
    slab(rect(-1.2, 3.55, 3.4, 1.25), -.20, .40, walnut('x', .7), .08); [turn(x, -.40, 4.2, [(.42, 0), (.44, -.14), (.40, -.22), (.28, -.25), (.26, -.33), (.20, -.33), (.20, -.10), (0, -.10)], b if i else glass((.3, .42, .46), .75), 36, axis='y') for i, x in enumerate((-2.2, -.2))]; rod([(1.0, -.18, 3.35), (4.2, -.20, 4.35)], [.05, .10, .09, .06], paint((.05, .012, .014), .22), 14); rod([(1.0, -.18, 3.35), (.55, -.13, 3.2)], [.06, .012], b, 10)
L_ = dict(key=2.7, warm=(1, .70, .42), at=(5.4, -3.6, 1.6), cool=.42, k=.75, soft=9)
LETTER = dict(
    test=dict(make=lambda: (table(), sheet_()), box=(-650, -560, 1300, 1120), light=L_, k=.7),
    back=dict(make=table, box=(-1100, -1100, 2200, 2200), light=L_, k=.8),
    mid=dict(make=table, box=(-680, -520, 1360, 1040), light=L_, k=1.6),
    paper=dict(make=sheet_, box=(-340, -223, 680, 446), light=dict(L_, key=2.5), k=2))

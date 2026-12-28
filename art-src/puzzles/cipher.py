"""The cipher wheel on the front of the travelling trunk: a brass ring of letters let into the lock plate, and a paper ring that turns inside it."""
from kit import *; import tex as T, cv2
from PIL import Image, ImageDraw
from drawer import walnut
AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; RO, RI, RH = 2.62, 1.86, .74            # outside of the brass ring, of the paper ring, and of the hub
def letters(d, size, ppm, r, ink, hi=None, f='fell', ticks=()):
    """Twenty-six letters round a circle, A at the top."""
    im = d; c = im.width / 2; ft = T.font(f, size)
    for i, ch in enumerate(AZ):
        t = Image.new('L', (size * 2, size * 2)); ImageDraw.Draw(t).text((size, size), ch, 255, font=ft, anchor='mm'); a = 2 * math.pi * i / 26; t = t.rotate(-math.degrees(a), Image.BICUBIC); x, y = c + r * ppm * math.sin(a) - size, c - r * ppm * math.cos(a) - size
        if hi: im.paste(hi, (round(x + 2), round(y + 3)), t)
        im.paste(ink, (round(x), round(y)), t)
    q = ImageDraw.Draw(im)
    for r0, r1, w in ticks:
        for i in range(26): a = 2 * math.pi * (i + .5) / 26; q.line([(c + r0 * ppm * math.sin(a), c - r0 * ppm * math.cos(a)), (c + r1 * ppm * math.sin(a), c - r1 * ppm * math.cos(a))], ink, w)
def ring(name, R, ppm, base, seed, brushed):
    S = round(2 * R * ppm); n = T.noise(S, S, 150, seed, 6); a = np.zeros((S, S, 3), np.float32) + np.array(base); a *= (.80 + .40 * n)[..., None]; yy, xx = np.mgrid[0:S, 0:S] - S / 2; r = np.random.RandomState(seed)
    if brushed: v = cv2.GaussianBlur(r.normal(size=(1, S * 2)).astype(np.float32), (0, 0), 1.2)[0]; a *= (1 + .10 * v[np.clip(np.hypot(xx, yy).astype(int), 0, S * 2 - 1)])[..., None]
    else: g = np.clip((T.noise(S, S, 60, seed + 3, 5) - .55) * 4, 0, 1)[..., None]; a = a * (1 - .20 * g) + np.array((150, 116, 70)) * .20 * g
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
def disc(R, y, m): N = 120; th = np.linspace(0, 2 * math.pi, N, endpoint=False); co = [(R * math.cos(t), y, R * math.sin(t)) for t in th]; mesh(co, [list(range(N))], m, uv=[(x / (2 * R) + .5, z / (2 * R) + .5) for x, _, z in co])
def outer():
    b = brass(.24); im = ring('o', RO, 220, (172, 126, 56), 5, True); letters(im, 118, 220, 2.24, (34, 20, 8), (238, 204, 126), ticks=((1.92, 2.02, 4), (2.46, 2.58, 5))); m = paper(T.keep('cipher-outer', im), .32, metal=.84, spec=.5, bump=.3)
    turn(0, 0, 0, [(0, -.26), (2.60, -.26), (2.60, .1)], b, 120, axis='y'); disc(RO - .02, -.262, m); th = np.linspace(0, 2 * math.pi, 140); [rod([(R * math.cos(t), y, R * math.sin(t)) for t in th], q, b, 12) for R, y, q in ((RO + .03, -.24, .085), (RI + .035, -.265, .045))]
    for i in range(78): t = 2 * math.pi * i / 78; rod([((RO + .115) * math.cos(t), -.30, (RO + .115) * math.sin(t)), ((RO + .115) * math.cos(t), -.12, (RO + .115) * math.sin(t))], .034, b, 6)
def inner():
    im = ring('i', RI, 260, (222, 202, 156), 9, False); d = ImageDraw.Draw(im); c = im.width / 2; red = (112, 34, 42)
    for r, w in ((RI - .05, 7), (RI - .09, 3), (1.12, 4), (1.07, 9)): d.ellipse([c - r * 260, c - r * 260, c + r * 260, c + r * 260], outline=red, width=w)
    letters(im, 108, 260, 1.47, (30, 24, 26), ticks=((1.68, 1.78, 5),))
    for i in range(26): a = 2 * math.pi * i / 26; d.line([(c + 780 * .26 * math.sin(a), c - 780 * .26 * math.cos(a)), (c + 270 * math.sin(a), c - 270 * math.cos(a))], red, 3)
    for i in range(3): a = 2 * math.pi * i / 3 + .4; x, y = c + 238 * math.sin(a), c - 238 * math.cos(a); d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=red)
    disc(RI, -.30, paper(T.keep('cipher-inner', im), .8, spec=.15, bump=.25))
def hub():
    """What holds it together: a domed washer, a wing nut, and a hand that marks the top."""
    b, k = brass(.20), brass(.32, (.58, .36, .14)); turn(0, -.31, 0, [(RH, 0), (RH, -.05), (.66, -.10), (.44, -.14), (.42, -.24), (.26, -.26), (.24, -.62), (.18, -.68), (0, -.69)], b, 60, axis='y')
    for s in (-1, 1): P = [(s * .10, -.12), (s * .30, -.20), (s * .62, -.10), (s * .86, .16), (s * .84, .44), (s * .60, .50), (s * .36, .26), (s * .10, .16)]; slab([(x * math.cos(.5) - z * math.sin(.5), x * math.sin(.5) + z * math.cos(.5)) for x, z in P], -.78, .13, b, .05)
    turn(0, -.62, 0, [(.27, 0), (.27, -.30), (.20, -.36), (0, -.36)], b, 6, axis='y')
def hand(): b = brass(.22); slab([(-.20, 3.02), (-.10, 2.66), (0, 2.52), (.10, 2.66), (.20, 3.02), (.10, 3.12), (-.10, 3.12)], -.36, .10, material('enamel', (.20, .022, .035), .22, spec=.6), .03); hollow([(-.26, 3.06), (-.14, 2.62), (0, 2.42), (.14, 2.62), (.26, 3.06), (.13, 3.19), (-.13, 3.19)], [(-.20, 3.02), (-.10, 2.66), (0, 2.52), (.10, 2.66), (.20, 3.02), (.10, 3.12), (-.10, 3.12)], -.36, .14, b, .02)
def hidecloth():
    W, H = 2600, 2600; n, m = T.noise(H, W, 300, 13, 6), T.noise(H, W, 10, 14, 3); a = np.array((34, 62, 66)) * (.60 + .66 * n)[..., None] * (.80 + .40 * m)[..., None]; g = np.clip((T.noise(H, W, 180, 18, 6) - .60) * 6, 0, 1)[..., None]; a = a * (1 - .35 * g) + np.array((120, 104, 78)) * .35 * g; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); r = np.random.RandomState(4)
    for i in range(60): x, y = r.uniform(0, W, 2); t = r.uniform(-.5, .5); L = r.uniform(20, 170); d.line([(x, y), (x + L * math.cos(t), y + L * math.sin(t))], (126, 128, 112), r.randint(1, 4))
    return T.keep('trunk-hide', im)
def plateface():
    W, H = 1540, 1650; n = T.noise(H, W, 260, 21, 6); r = np.random.RandomState(8); a = np.array((150, 108, 50)) * (.66 + .56 * n)[..., None] * (1 + .05 * cv2.GaussianBlur(r.normal(size=(H, W)).astype(np.float32), (0, 0), sigmaX=30, sigmaY=.8) * 4)[..., None]; yy, xx = np.mgrid[0:H, 0:W]; e = np.minimum(np.minimum(xx, W - xx), np.minimum(yy, H - yy)); a = a * (1 - .45 * np.exp(-e / 90.))[..., None]; q = np.hypot(xx - W / 2, yy - (H / 2 - .42 * 220)) / 220; return T.keep('trunk-plate', Image.fromarray(np.clip(a * (1 - .5 * np.exp(-np.maximum(q - 2.75, 0) / .16))[..., None], 0, 255).astype(np.uint8)))
def label(text, sub, bg, ink, w, h, name):
    im = Image.new('RGB', (round(w * 220), round(h * 220)), bg); a = np.array(im).astype(np.float32) * (.72 + .5 * T.noise(im.height, im.width, 90, len(text), 5))[..., None]; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); q = 14; d.rectangle([q, q, im.width - q, im.height - q], outline=ink, width=5); d.text((im.width / 2, im.height * .40), text, ink, font=T.font('fell', round(im.height * .34)), anchor='mm'); d.text((im.width / 2, im.height * .74), sub, ink, font=T.font('fell', round(im.height * .16)), anchor='mm'); return paper(T.keep(name, im), .85, bump=.3)
def trunk_():
    from fittings import screw, plate
    b, w = brass(.34, (.52, .32, .115)), wood((.085, .036, .016), 'z', .34, .6); pane(0, .10, -13, 26, 26, paper(hidecloth(), .52, spec=.4, bump=.8, rep=None)); wx = wood((.085, .036, .016), 'x', .34, .6)
    for x in (-6.4, 6.4): slab(rect(x, -13, 1.25, 26), .02, .16, w, .04); [screw(x + s * .42, -.07, z, .085, rot=31 * i) for i, z in enumerate(np.arange(-10, 11, 1.7)) for s in (-1, 1)]
    slab(rect(0, 4.55, 26, .62), -.03, .20, b, .03); box(0, .02, 4.48, 26, .16, .05, paint((.006, .006, .006))); slab(rect(0, -7.4, 26, .6), -.02, .18, b, .03); [screw(x, -.14, z, .08, rot=17 * i) for i, x in enumerate(np.arange(-10.5, 11, 1.75)) for z in (4.86, -7.1)]
    # the lock plate, stepped at the corners
    W, H = 7.0, 7.5; q = .5; f = paper(plateface(), .38, metal=.80, spec=.45, bump=.25); Z = -.42
    for i, (u, v) in enumerate(((W - 2 * q, H), (W, H - 2 * q), (W - q, H - q))): slab(rect(0, Z - v / 2, u, v), -.04 - .0005 * i, .12, brass(.34, (.50, .31, .11)), .03); pane(0, -.1012 - .0006 * i, Z - 3.75, 7.0, 7.5, f, poly=[(x * (u / 2 - .035), 3.75 + z * (v / 2 - .035)) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    dk = paint((.03, .018, .008), .6); [slab(rect(x, Z - h / 2, w_, h), -.104, .01, dk, 0) for x, w_, h in ((-3.32, .035, 5.9), (3.32, .035, 5.9))]; [slab(rect(0, z, 5.4, .035), -.104, .01, dk, 0) for z in (Z - 3.60, Z + 3.565)]; [screw(sx * 3.02, -.10, Z + sz * 3.28, .13, rot=20 + 60 * sx + 30 * sz) for sx in (-1, 1) for sz in (-1, 1)]
    for s in (-1, 1):       # two thumb plates, with an arrow cut in each
        x, z = s * 2.02, -3.42; th = np.linspace(0, 2 * math.pi, 40, endpoint=False); turn(x, -.10, z, [(.60, 0), (.60, -.10), (.54, -.15), (0, -.12)], b, 48, axis='y'); slab([(x + s * a, z + c) for a, c in ((.30, 0), (-.06, .26), (-.06, .10), (-.28, .10), (-.28, -.10), (-.06, -.10), (-.06, -.26))], -.245, .03, dk, .004)
    slab(rect(0, -3.66, 1.9, .50), -.14, .06, brass(.24), .02); pane(0, -.1715, -3.64, 1.84, .46, plate('TURN', 1.84, .46, 'trunk-turn', 74, bg=(168, 124, 54)))
    for x, z, w_, h, r_, a in ((-9.0, 1.2, 3.0, 2.0, 7, ('MARSEILLE', 'par la mer', (176, 148, 84), (96, 30, 34), 'lab1')), (9.4, -2.6, 2.8, 2.0, -8, ('LEEDS', 'Empire Theatre', (40, 88, 92), (222, 202, 150), 'lab2')), (-9.3, -3.8, 2.6, 1.7, -5, ('OSTEND', 'steamer', (150, 62, 50), (228, 210, 168), 'lab3'))): c, s = math.cos(math.radians(r_)), math.sin(math.radians(r_)); P = [(x + u * c - v * s, z + u * s + v * c) for u, v in ((-w_ / 2, -h / 2), (w_ / 2, -h / 2), (w_ / 2, h / 2), (-w_ / 2, h / 2))]; mesh([(p[0], .088, p[1]) for p in P], [[0, 1, 2, 3]], label(*a[:4], w_, h, a[4]), uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
def under(): trunk_(); outer(); hand()
L_ = dict(key=1.85, warm=(1, .78, .54), at=(3.6, -5.2, 4.0), cool=.95, k=.75, soft=8)
CIPHER = dict(
    test=dict(make=lambda: (under(), inner(), hub()), box=(-600, -600, 1200, 1200), light=L_, k=.7),
    back=dict(make=under, box=(-1150, -1150, 2300, 2300), light=L_, k=.8),
    mid=dict(make=under, box=(-420, -420, 840, 880), light=L_, k=2),
    inner=dict(make=inner, box=(-188, -188, 376, 376), light=L_, k=2, alpha=True),
    hub=dict(make=hub, box=(-110, -110, 220, 220), light=L_, k=2, alpha=True))

"""The locked drawer in the study desk: walnut with a gold line, a brass lock with three bone number wheels, and what is inside."""
from kit import *; import tex as T, cv2
from PIL import Image, ImageDraw
NUMBERS = '/usr/share/fonts/truetype/crosextra/Caladea-Bold.ttf'      # an old-face bold whose 1 can't be taken for an I
W_ = (-1.72, -.46, .80); R_ = 1.15; TURN = 6            # where the wheels sit, how big they are, and pictures for each number
UI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'ui')
def walnut(a='x', k=1.0): return wood((.062 * k, .024 * k, .0105 * k), a, .27, .45, .40, .5, .14)
def goldline(x0, x1, z0, z1, y, r=.022): b = brass(.30); [box((x0 + x1) / 2, y, z - r, x1 - x0, .02, 2 * r, b, .004) for z in (z0, z1)]; [box(x, y, z0, 2 * r, .02, z1 - z0, b, .004) for x in (x0, x1)]
def digits():
    """The strip that runs round a wheel: bone, with the numbers cut in and blacked."""
    from PIL import ImageFont; NUM = ImageFont.truetype(NUMBERS, 236); h, w = 2600, 330; r = np.random.RandomState(4); n = T.noise(h, w, 60, 5, 5, .3); a = np.array((212, 194, 152)) * (.80 + .36 * n)[..., None] * (1 + .05 * cv2.GaussianBlur(r.normal(size=(h, w)).astype(np.float32), (0, 0), sigmaX=.8, sigmaY=9) * 3)[..., None]; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    for i in range(10): y = (i + .5) * h / 10; d.text((w / 2 + 1, y + 4), str(i), (236, 222, 186), font=NUM, anchor='mm'); d.text((w / 2, y), str(i), (22, 15, 11), font=NUM, anchor='mm'); [d.line([(x0, y + h / 20), (x1, y + h / 20)], (96, 74, 44), 4) for x0, x1 in ((0, 46), (w - 46, w))]
    a = np.array(im).astype(np.float32); g = np.clip((T.noise(h, w, 30, 9, 5) - .52) * 5, 0, 1)[..., None]; a = a * (1 - .30 * g) + np.array((92, 70, 40)) * .30 * g; return T.keep('digits', Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)))
def wheel(x, z, turned, y=-.10):
    """One wheel standing out of its slot. `turned` is in numbers: 3.5 is halfway from three to four, coming up from below."""
    cy = y - .36 + R_; n = 90; m = paper(T.path('digits'), .42, spec=.45, bump=.35); hw = .43; th = np.linspace(-math.pi, math.pi, n + 1); co, uv, f = [], [], []; base = math.radians(6)
    for t in th:
        for s in (-1, 1): co.append([x + s * hw, cy - R_ * math.cos(t), z + R_ * math.sin(t)]); uv.append(((s + 1) / 2, 1 - (((base - t) / (2 * math.pi) * 10 + turned + .5) / 10)))
    f = [[2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2] for i in range(n)]; mesh(co, f, m, uv=uv, sharp=180); b = brass(.30); a0 = -base + math.radians(turned * 36)
    for s in (-1, 1):
        N = 45 * 4; P = [(R_ + (.030 if i % 4 in (1, 2) else -.012), a0 + 2 * math.pi * i / N) for i in range(N)]; q = [[(x + s * hw + e, cy - r * math.cos(t), z + r * math.sin(t)) for r, t in P] for e in (-.045, .045)]; mesh(q[0] + q[1], [[i, (i + 1) % N, (i + 1) % N + N, i + N] for i in range(N)] + [list(range(N)), list(range(N, 2 * N))[::-1]], b, sharp=30)
def slot(x, z, w=1.06, h=1.66, y=-.10): k = paint((.010, .008, .007), .6); slab(rect(x, z - h / 2, w, h), y - .004, .012, k, 0); hollow([(x + a * (w / 2 + .10), z + c * (h / 2 + .10)) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(x + a * w / 2, z + c * h / 2) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], y - .055, .13, brass(.26), .030)
def lockface(w=5.7, h=2.52):
    W, H = int(w * 280), int(h * 280); r = np.random.RandomState(2); n = T.noise(H, W, 130, 3, 5); a = np.array((178, 134, 60)) * (.72 + .5 * n)[..., None] * (1 + .05 * cv2.GaussianBlur(r.normal(size=(H, W)).astype(np.float32), (0, 0), sigmaX=26, sigmaY=.8) * 4)[..., None]; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); px = lambda x, z: ((x + w / 2) * 280, (h / 2 - z) * 280); ink = (40, 24, 9)
    for x in W_:
        for s in (-1, 1): X, Y = px(x, s * 1.075); d.polygon([(X, Y - s * 17), (X - 26, Y + s * 15), (X + 26, Y + s * 15)], ink)
    X, Y = px(2.08, -.34); d.text((X, Y), 'OPEN', ink, font=T.font('fell', 92), anchor='mm'); d.line([(X - 84, Y + 62), (X + 70, Y + 62)], ink, 6); d.polygon([(X + 92, Y + 62), (X + 60, Y + 46), (X + 60, Y + 78)], ink)
    for k in range(7): t = math.radians(-60 + 20 * k); X, Y = px(2.08, .62); d.line([(X + 26 * math.sin(t), Y - 26 * math.cos(t)), (X + 96 * math.sin(t), Y - 96 * math.cos(t))], ink, 5)      # a rising sun
    d.line([(X - 100, Y + 4), (X + 100, Y + 4)], ink, 6); q = 22; d.rectangle([q, q, W - q, H - q], outline=ink, width=5); return T.keep('lockface', im)
def corners(w, h, s=.20): return [(-w / 2 + s, -h / 2), (w / 2 - s, -h / 2), (w / 2 - s, -h / 2 + s), (w / 2, -h / 2 + s), (w / 2, h / 2 - s), (w / 2 - s, h / 2 - s), (w / 2 - s, h / 2), (-w / 2 + s, h / 2), (-w / 2 + s, h / 2 - s), (-w / 2, h / 2 - s), (-w / 2, -h / 2 + s), (-w / 2 + s, -h / 2 + s)]
def front(wheels=None):
    slab(rect(0, -1.45, 6.8, 2.9), .125, .25, walnut(), .035); goldline(-3.18, 3.18, -1.32, 1.32, -.004); w, h = 5.7, 2.52; b = brass(.26); q = .20; fc = paper(lockface(), .36, metal=.80, spec=.5, bump=.25)
    for i, (u, v) in enumerate(((w - 2 * q, h), (w, h - 2 * q))): slab(rect(0, -v / 2, u, v), -.045 - .0004 * i, .09, b, .022); pane(0, -.0915 - .0006 * i, -h / 2, w, h, fc, poly=[(x * (u / 2 - .025), h / 2 + z * (v / 2 - .025)) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))])       # two plain pieces make the notched corners
    from fittings import screw
    [screw(sx * 2.55, -.095, sz * .96, .075, rot=17 + 50 * sx + 23 * sz) for sx in (-1, 1) for sz in (-1, 1)]; [slot(x, 0) for x in W_]; [wheel(x, 0, t) for x, t in zip(W_, wheels or ())]
    k = paint((.010, .008, .007), .6); slab(corners(1.02, .30, .06) and rect(2.08, .13, 1.02, .24), -.094, .012, k, 0); hollow([(2.08 + a * .58, .25 + c * .19) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(2.08 + a * .51, .25 + c * .12) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], -.115, .05, b, .014)
def latch(x=1.76, z=.25):
    b = brass(.22); box(x, -.13, z - .085, .30, .06, .17, b, .01); turn(x, -.16, z, [(0, .02), (.13, .02), (.13, -.06), (.19, -.08), (.215, -.12), (.215, -.20), (.19, -.235), (.12, -.245), (0, -.235)], b, 40, axis='y'); [rod([(x + .212 * math.cos(t), -.245, z + .212 * math.sin(t)), (x + .212 * math.cos(t), -.355, z + .212 * math.sin(t))], .011, b, 6) for t in np.linspace(0, 2 * math.pi, 26, endpoint=False)]
def letter():
    """Folded, sealed in black wax, with a magpie's feather. It could be any of the Magpie's orders."""
    W, H = 900, 580; n = T.noise(H, W, 90, 6, 6); a = np.array((226, 208, 168)) * (.80 + .32 * n)[..., None]; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    for o, c in ((3, (250, 238, 206)), (0, (120, 96, 60))): d.line([(6, 6 + o), (W / 2, H * .60 + o), (W - 6, 6 + o)], c, 4); d.line([(6, H - 6 + o), (W * .40, H * .50 + o)], c, 3); d.line([(W - 6, H - 6 + o), (W * .60, H * .50 + o)], c, 3)
    return T.keep('orders', im)
def drawer_():
    m = walnut('y', .8); L = 8.; k = wood((.20, .12, .06), 'y', .6); [box(s * 3.12, L / 2 + .1, -1.3, .16, L, 2.45, k, .02) for s in (-1, 1)]; felt = cloth((.17, .028, .040), 'velvet', scale=.10); box(0, L / 2, -1.2, 6.1, L, .1, felt, .01)
    p = [cloth(c, 'linen', scale=.05) for c in ((.46, .38, .25), (.52, .45, .32), (.40, .33, .22))]; r = np.random.RandomState(5)      # loose papers, right up to the top
    for i in range(16): box(r.uniform(-.35, .35), 3.3 + r.uniform(-.25, .25), -1.05 + .125 * i, 4.6 + r.uniform(-.4, .4), 3.6, .05 + .05 * r.uniform(), p[i % 3], .012, rot=r.uniform(-5, 5))
    with group((-.15, 3.15, 1.0), rot=-7):
        lt = paper(letter(), .75, spec=.2, bump=.4); q = cloth((.50, .42, .28), 'linen', scale=.05); box(0, 0, 0, 3.5, 2.26, .06, q, .015); mesh([(-1.74, -1.12, .064), (1.74, -1.12, .064), (1.74, 1.12, .064), (-1.74, 1.12, .064)], [[0, 1, 2, 3]], lt, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); wax = material('wax', (.030, .012, .016), .24, spec=.6); th = np.linspace(0, 2 * math.pi, 40, endpoint=False); O = [((.40 + .035 * math.sin(5 * t) + .02 * math.sin(9 * t + 1)) * math.cos(t), -.22 + (.38 + .03 * math.sin(4 * t)) * math.sin(t)) for t in th]; slab(O, .10, .09, wax, .035, 'xy'); turn(0, -.22, .145, [(0, .012), (.23, .012), (.25, .035), (.28, .035), (.30, 0)], wax, 36)
        f = paper(os.path.abspath(UI + '/nb-feather.webp'), .5, alpha=True, spec=.4); w, h = Image.open(UI + '/nb-feather.webp').size; k_ = 2.7 / max(w, h)
        with group((.75, .25, .26), rot=-28): mesh([(-w * k_ / 2, -h * k_ / 2, 0), (w * k_ / 2, -h * k_ / 2, .03), (w * k_ / 2, h * k_ / 2, .12), (-w * k_ / 2, h * k_ / 2, .05)], [[0, 1, 2, 3]], f, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    rod([(-2.75, 1.8, 1.02), (-2.55, 2.6, 1.05), (-2.8, 3.5, 1.02), (-2.5, 4.6, 1.04)], .05, cloth((.17, .03, .045), 'silk'), 8, 30)
def desk_():
    a, u = walnut(), walnut('z'); kn = wood((.030, .013, .007), 'x', .20, .5); b = brass(.28); dark = paint((.006, .005, .004), .9)
    slab(rect(0, 1.47, 6.94, .33), .2, .4, a, .02); slab(rect(0, -1.86, 6.94, .37), .2, .4, a, .02); box(0, .9, -11, 9.5, .1, 9.2, dark); [slab(rect(s * 4.135, -11, 1.33, 12.8), .2, .4, u, .02) for s in (-1, 1)]; box(0, 6, -1.6, 7.2, .1, 3.4, dark); [box(s * 3.5, 3.2, -1.6, .06, 6, 3.2, dark) for s in (-1, 1)]; box(0, 3.2, -1.62, 7, 6, .1, dark)
    slab(rect(0, -4.85, 6.8, 2.92), .10, .30, a, .035); goldline(-3.18, 3.18, -4.72, -2.06, -.055); rod([(-1.0, -.10, -3.3), (-1.0, -.42, -3.36), (-.85, -.55, -3.38), (.85, -.55, -3.38), (1.0, -.42, -3.36), (1.0, -.10, -3.3)], .085, b, 14, 0); [turn(s * 1.0, -.05, -3.3, [(.22, 0), (.24, -.04), (.16, -.09), (0, -.10)], b, 28, axis='y') for s in (-1, 1)]
    slab(rect(0, -5.3, 6.94, .43), .2, .4, a, .02); slab(rect(0, -9.4, 6.8, 4.0), .10, .30, a, .035); goldline(-3.18, 3.18, -9.2, -5.6, -.055)
    box(-9.55, 3.2, -11, 9.6, .2, 13, paint((.012, .008, .006), .8)); [turn(4.95 + .42 * i, .55 + .10 * i, -11, [(.24, 0), (.24, 12.6)], u, 20) for i in range(16)]                                    # the kneehole on the left, a reeded end on the right
    slab(rect(0, 1.80, 26, .10), .12, .60, b, .02); slab(rect(0, 1.90, 26, .38), 7.7, 16, kn, .06); g = cloth((.013, .036, .031), 'leather', scale=.35); box(-1.4, 5.9, 2.28, 11.2, 7.6, .06, g, .03); z = 2.345
    [mesh([(x, y, z), (x - s * 1.0, y, z), (x, y + t * 1.0, z)], [[0, 1, 2]], b, solid=.03) for s, t, x, y in ((-1, 1, -7.0, 2.1), (1, 1, 4.2, 2.1))]; [box(-1.4, y, z, 9.6, .03, .008, b, .003) for y in (2.85, 9.0)]
    lamp_at = (6.4, 4.3, 2.28); turn(*lamp_at, [(0, .26), (.18, .26), (.30, .20), (1.15, .13), (1.32, .08), (1.36, 0), (0, 0)], b, 64); rod([(6.4, 4.3, 2.4), (6.4, 4.3, 9.)], .11, b, 20)
    pc = cloth((.58, .50, .36), 'linen', scale=.05); [box(x, y, 2.36 + .015 * i, 2.9, 3.9, .012, pc, .004, rot=q) for i, (x, y, q) in enumerate(((-4.4, 6.2, 8), (-3.9, 6.5, 24)))]; rod([(-2.2, 4.0, 2.44), (-.1, 5.5, 2.44)], [.03, .075, .08, .07], paint((.02, .02, .025), .2), 14); rod([(-2.2, 4.0, 2.44), (-2.55, 3.75, 2.41)], [.05, .008], b, 8)
    with kit_lit('base'): kit_light('SPOT', (6.4, 3.4, 8.5), (3.4, 2.0, 1), 5200, (1, .66, .32), .5, 74)
import kit; kit_lit, kit_light = kit.lit, kit.light
def wheels_():
    digits(); [(slot(1.3 * (i % 15), -2.2 * (i // 15)), wheel(1.3 * (i % 15), -2.2 * (i // 15), i / TURN)) for i in range(10 * TURN)]; slab([(-2, -9), (21, -9), (21, 2), (-2, 2)], -.045, .09, brass(.30), 0)
def whole(): desk_(); digits(); drawer_(); front((3, 7, 1)); latch()
C26 = math.cos(math.radians(26)); L_ = dict(key=2.5, warm=(1, .76, .50), at=(3.4, -5.0, 4.4), cool=.40, k=.8)
DRAWER = dict(
    test=dict(make=whole, box=(-650, -650, 1300, 1300), tilt=26, light=L_, k=.6),
    back=dict(make=desk_, box=(-1100, -1100, 2200, 2200), tilt=26, light=L_, k=.8),
    mid=dict(make=desk_, box=(-520, -420, 1040, 920), tilt=26, light=L_, k=2),
    drawer=dict(make=lambda: (drawer_(), front()), box=(-350, -420, 700, 562), tilt=26, light=L_, k=2, alpha=True),
    latch=dict(make=latch, box=(150, -60, 55, 75), tilt=26, light=L_, k=2, alpha=True),
    wheels=dict(make=wheels_, box=(-65, -99, 1950, 792), tilt=26, light=L_, k=2))

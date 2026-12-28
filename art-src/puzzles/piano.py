"""The music room piano from the stool: black lacquer, ivory keys, candles, an empty music desk, and a panel in the fall that isn't what it seems."""
from kit import *; import tex as T, cv2, contextlib
from PIL import Image, ImageDraw
P_, N_, LEN = .92, 20, 5.9; WX = lambda i: (i - (N_ - 1) / 2) * P_        # 20 white keys; the eight that have names are 6 to 13, C to C
NOTE = lambda i: (i - 6) % 7                                               # 0 is C
BLACK = {0: -.08, 1: .08, 3: -.10, 4: 0, 5: .10}                          # the whites that have a black on their right, and how far it sits off the join
BLACKS = [(i, WX(i) + P_ / 2 + BLACK[NOTE(i)] * P_) for i in range(N_ - 1) if NOTE(i) in BLACK]; BW, CUT = .50, -3.85; DROP = .34
def lacquer(): return paint((.008, .008, .012), .12, .45)
def ivory(k): c = (.66, .60, .47) if k % 5 else (.62, .55, .40); return material(f'ivory{k % 5}', c, .22, spec=.5, sss=.03)
@contextlib.contextmanager
def dipped(on):
    """A key goes down by turning about its far end."""
    with group((0, .9, 0)) as e:
        e.rotation_euler = (math.asin(DROP / (LEN + .9)) if on else 0, 0, 0)
        with group((0, -.9, 0)): yield
def keys(whites=(), blacks=()):
    for i in range(N_):
        x, w = WX(i), P_ / 2 - .018; L = max([bx + BW / 2 + .035 for j, bx in BLACKS if j == i - 1], default=x - w); R = min([bx - BW / 2 - .035 for j, bx in BLACKS if j == i], default=x + w)
        with dipped(i in whites): slab([(x - w, -LEN), (x + w, -LEN), (x + w, CUT), (R, CUT), (R, -.02), (L, -.02), (L, CUT), (x - w, CUT)], -.07, .14, ivory(i), .022, 'xy'); box(x, -LEN + .16, -.62, 2 * w, .22, .55, wood((.30, .19, .10), 'z', .5), .01)
    for j, bx in BLACKS:
        with dipped(j in blacks):
            h, w, f = .46, BW / 2, CUT + .06; co = [(bx - w, f, 0), (bx + w, f, 0), (bx + w, -.02, 0), (bx - w, -.02, 0), (bx - w * .80, f + .30, h), (bx + w * .80, f + .30, h), (bx + w * .80, -.02, h), (bx - w * .80, -.02, h)]; mesh(co, [[0, 3, 2, 1], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]], material('ebony', (.013, .011, .012), .20, spec=.55), bevel=.05, seg=3)
PX, PZ, PWD, PHT = 0, .98, 3.7, 1.05                                       # the secret panel in the fall
def marquetry():
    """A rising sun and two gulls, in pale woods and mother-of-pearl."""
    W, H = 1480, 448; n = T.noise(H, W, 120, 5, 5, 6.); a = np.array((58, 26, 14)) * (.6 + .8 * n)[..., None]; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((W * 2, H * 2)); d = ImageDraw.Draw(im); c = (W, 2 * H - 90); r = np.random.RandomState(2)
    for k in range(13):
        t0, t1 = math.pi * (k + .12) / 13, math.pi * (k + .88) / 13; col = tuple(int(v * r.uniform(.86, 1.1)) for v in ((196, 150, 84) if k % 2 else (226, 206, 160))); R = 1220 if k % 2 else 1080; d.polygon([(c[0] + q * math.cos(t), c[1] - q * .62 * math.sin(t)) for q, t in ((250, t0), (R, t0), (R, t1), (250, t1))], col)
    d.pieslice([c[0] - 210, c[1] - 150, c[0] + 210, c[1] + 150], 180, 360, (222, 170, 70)); d.rectangle([0, c[1] + 8, W * 2, H * 2], fill=(34, 70, 74)); [d.arc([x - 60, c[1] + 24, x + 60, c[1] + 74], 180, 360, (206, 196, 162), 6) for x in range(60, 2 * W, 120)]
    d.rectangle([22, 22, 2 * W - 22, 2 * H - 22], outline=(206, 160, 82), width=12); return T.keep('marquetry', im.resize((W, H), Image.LANCZOS))
def panel(): slab(rect(PX, PZ, PWD - .02, PHT - .02), .0, .10, wood((.05, .022, .012), 'x', .2), .015); pane(PX, -.052, PZ, PWD - .06, PHT - .06, paper(marquetry(), .24, spec=.55, bump=.12))
def pips(up):
    """Six brass pins under the panel. Each stands out while its note is right."""
    b = brass(.18)
    for i in range(6):
        x = -1.5 + .6 * i; turn(x, -.02, .70, [(.15, .04), (.15, -.03), (.115, -.04), (.115, .03)], brass(.35), 28, axis='y'); turn(x, 0, .70, [(.11, .05), (.11, .03), (0, .03)], paint((.008, .006, .005)), 24, axis='y')
        if i < up: turn(x, -.02, .70, [(.085, .04), (.085, -.20), (.12, -.24), (.13, -.31), (.09, -.37), (0, -.385)], b, 28, axis='y')
        else: turn(x, .0, .70, [(.085, .04), (.085, .01), (0, .0)], brass(.45, (.40, .25, .09)), 24, axis='y')
def inside():
    """Behind the panel: a bundle of papers, a black seal and a feather."""
    from drawer import letter, UI
    k = wood((.16, .09, .04), 'x', .55); x0, z0, D = PWD / 2, PZ, 1.6; box(PX, D / 2 + .1, z0 - .09, PWD + .1, D, .08, k); box(PX, D / 2 + .1, z0 + PHT, PWD + .1, D, .08, k); box(PX, D + .1, z0, PWD, .06, PHT, k); [box(s * (x0 + .04), D / 2 + .1, z0, .08, D, PHT, k) for s in (-1, 1)]; pc = cloth((.50, .42, .28), 'linen', scale=.05)
    [box(-.3 + .03 * i, .9, z0 + .10 * i, 2.3, .9, .085, pc, .01, rot=3 * (-1) ** i) for i in range(2)]; lt = paper(letter(), .75, spec=.2, bump=.4)
    with group((-.35, .46, z0 + .23), rot=5, tilt=-58): slab(rect(0, 0, 1.62, 1.0), .02, .03, pc, .006); pane(0, 0, .01, 1.58, .98, lt); th = np.linspace(0, 2 * math.pi, 30, endpoint=False); wax = material('wax', (.030, .012, .016), .24, spec=.6); slab([(.16 * math.cos(t) * (1 + .08 * math.sin(5 * t)), .42 + .16 * math.sin(t)) for t in th], -.02, .05, wax, .015)
    f = paper(os.path.abspath(UI + '/nb-feather.webp'), .5, alpha=True, spec=.4); w, h = Image.open(UI + '/nb-feather.webp').size; q = 1.5 / max(w, h)
    with group((1.12, .42, z0 + .46), tilt=-24): pane(0, 0, -h * q / 2, w * q, h * q, f)
def case_(opened=True):
    bl, b = lacquer(), brass(.22); X = 13.
    for x, w in ((-(X + PWD / 2) / 2, X - PWD / 2), ((X + PWD / 2) / 2, X - PWD / 2)): slab(rect(x, 0, w, 2.25), .06, .12, bl, .015)          # the fall, with a hole in it
    slab(rect(0, 0, PWD, PZ), .06, .12, bl, .012); slab(rect(0, PZ + PHT, PWD, 2.25 - PZ - PHT), .06, .12, bl, .012); hollow([(a * (PWD / 2 + .09), PZ + PHT / 2 + c * (PHT / 2 + .09)) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(a * PWD / 2, PZ + PHT / 2 + c * PHT / 2) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], -.03, .10, b, .02)
    [slab(rect(s * 7.5, z, 10.6, .028), -.006, .02, brass(.3), .002) for s in (-1, 1) for z in (.60, 2.08)]; box(0, -.10, -.02, 2 * X, .10, .10, cloth((.16, .02, .03), 'velvet', scale=.1), .02)
    box(0, .9, 2.25, 2 * X, 2.2, .14, bl, .05); box(0, -LEN - .62, -.75, 2 * X, .9, .62, bl, .12); box(0, -3, -1.2, 2 * X, 7, .3, paint((.004, .004, .005))); [box(s * (N_ * P_ / 2 + .75), -LEN / 2 - .3, -.6, 1.4, LEN + .9, 1.15, bl, .16) for s in (-1, 1)]; [box(s * (N_ * P_ / 2 + 3.2), -LEN / 2 - .3, -.7, 3.4, LEN + 1, 1.5, bl, .2) for s in (-1, 1)]
    # the top, the music desk with its gilt fretwork, and the lid going up behind
    with group((0, 1.35, 2.39), tilt=-12):
        slab(rect(0, 0, 7.6, 3.7), .06, .14, wood((.040, .018, .011), 'x', .16, .5, .5, .55), .05); hollow([(a * 3.8, 1.85 + c * 1.85) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(a * 3.66, 1.85 + c * 1.71) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))], -.02, .06, b, .015); box(0, -.24, 0, 7.6, .55, .12, bl, .03); [box(0, -.48, .10, 7.4, .05, .10, b, .012) for _ in (0,)]
        for s in (-1, 1):
            for k in range(6): t = math.radians(8 + 15 * k); rod([(s * 3.55, -.03, .30), (s * (3.55 - .95 * math.sin(t)), -.03, .30 + 2.6 * math.cos(t) ** .8)], .018, b, 6)
    dr = cloth((.050, .012, .022), 'velvet', scale=.4); curtain(-13, 13, -9, 12, dr, 5.5, 26, .35)
    for s in (-1, 1):       # a branch of candles at either end of the desk
        x = s * 5.35; turn(x, 1.0, 2.39, [(0, 0), (.62, 0), (.60, .07), (.20, .14), (.10, .30), (.13, .55), (.08, .70), (.09, 1.05), (0, 1.05)], b, 40); rod([(x - .8, 1.0, 3.73), (x - .62, 1.0, 3.35), (x, 1.0, 3.28), (x + .62, 1.0, 3.35), (x + .8, 1.0, 3.73)], .055, b, 12, 24)
        for dx, h in ((-.8, 1.1), (0, 1.5), (.8, .85)): z = 3.73 if dx else 3.43; turn(x + dx, 1.0, z, [(0, 0), (.24, .02), (.26, .06), (.13, .10), (.13, .22), (0, .22)], b, 28); turn(x + dx, 1.0, z + .2, [(.095, 0), (.093, h), (.06, h + .02), (0, h - .01)], material('wax2', (.78, .70, .52), .45, sss=.3), 20); rod([(x + dx, 1, z + .2 + h), (x + dx + .01, 1, z + .32 + h)], .012, paint((.01, .01, .01)), 6)
        with kit_lit('flame'):
            for dx, h in ((-.8, 1.1), (0, 1.5), (.8, .85)): z = (3.73 if dx else 3.43) + .30 + h; turn(x + dx, 1.0, z, [(0, 0), (.055, .06), (.062, .15), (.035, .30), (.008, .44), (0, .46)], glow((1, .62, .24), 9), 14); kit_light('POINT', (x + dx, .8, z + .3), None, 60, (1, .56, .24), .16)
import kit; kit_lit, kit_light = kit.lit, kit.light
def page():
    """A sheet of music paper, ruled by hand but with no notes on it. The game writes the tune."""
    W, H = 1560, 780; n, m = T.noise(H, W, 260, 16, 6), T.noise(H, W, 20, 17, 4); a = np.array((230, 214, 174)) * (.84 + .22 * n)[..., None] * (.96 + .08 * m)[..., None]; e = np.minimum.reduce([np.arange(W)[None, :].repeat(H, 0), (W - np.arange(W))[None, :].repeat(H, 0), np.arange(H)[:, None].repeat(W, 1), (H - np.arange(H))[:, None].repeat(W, 1)]) / 90.; a *= (1 - .20 * np.exp(-e))[..., None]; return T.keep('music-page', Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)))
def sheet_():
    g = []; w, h = 5.2, 2.62; m = paper(page(), .85, spec=.12, bump=.2); X, Z = np.meshgrid(np.linspace(-w / 2, w / 2, 60), np.linspace(0, h, 30))
    with group((0, 1.35, 2.39), tilt=-12): Y = -.16 - .05 * np.cos(X * 1.2) - .10 * np.clip((np.abs(X) - 1.9), 0, 1) ** 2 - .05 * np.clip(Z - 1.9, 0, 1) ** 2; n = 60; mesh(np.stack([X.ravel(), Y.ravel(), Z.ravel() + .16], 1), [[i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j] for i in range(29) for j in range(n - 1)], m, uv=[(x / w + .5, z / h) for x, z in zip(X.ravel(), Z.ravel())], sharp=180)
def all_(w=(), b=(), up=0, shut=False, sheet=False): case_(); inside(); keys(w, b); pips(up); [f() for f, y in ((panel, shut), (sheet_, sheet)) if y]
L_ = dict(key=1.7, warm=(1, .74, .46), at=(2.6, -4.2, 5.4), cool=.38, k=.85, soft=12); TILT_ = 38; KB = (-930, -45, 1860, 455)
def state(w=(), b=(), up=0): return dict(make=lambda: all_(w, b, up), box=KB, tilt=TILT_, light=L_, k=1.5)
PIANO = dict(
    test=dict(make=lambda: all_((6, 9), (7,), 3, True, True), box=(-700, -640, 1400, 1100), tilt=TILT_, light=L_, k=.7),
    back=dict(make=all_, box=(-1150, -1150, 2300, 2300), tilt=TILT_, light=L_, k=.8),
    mid=dict(make=all_, box=(-700, -620, 1400, 1060), tilt=TILT_, light=L_, k=1.6),
    w0=state([i for i in range(N_) if i % 3 == 0]), w1=state([i for i in range(N_) if i % 3 == 1]), w2=state([i for i in range(N_) if i % 3 == 2]), b0=state((), [j for q, (j, _) in enumerate(BLACKS) if q % 2 == 0]), b1=state((), [j for q, (j, _) in enumerate(BLACKS) if q % 2]),
    pips=dict(make=lambda: all_(up=6), box=(-190, -85, 380, 60), tilt=TILT_, light=L_, k=2),
    panel=dict(make=panel, box=(-190, -165, 380, 95), tilt=TILT_, light=L_, k=2, alpha=True),
    sheet=dict(make=sheet_, box=(-280, -530, 560, 300), tilt=TILT_, light=L_, k=2, alpha=True))

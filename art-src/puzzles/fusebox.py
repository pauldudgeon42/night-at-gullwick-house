"""The fuse box down in the boathouse: a stepped iron case, black slate, porcelain rotaries with copper let into them, and a hatch that somebody has been behind."""
from kit import *; import tex as T, cv2
from PIL import Image, ImageDraw
UI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'ui')
P_ = 1.24; CX_ = [P_ * (i - 2) for i in range(5)]; CZ_ = [-.10 + P_ * (1.5 - j) for j in range(4)]; SHAPE = dict(I=(0, 2), L=(0, 1), T=(0, 1, 2)); STEP = 6     # pictures for each quarter turn
def slate(): return plaster((.026, .029, .033), .46, .55, 2.6, .10)
def china(): m = material('china', (.36, .325, .245), .20, spec=.55, sss=.04); return m
def case_(k=1.0, c=0): w, a, b_, t = 4.75 - c, 3.35 - c * .4, 1.7 - c * .4, 4.95 - c; return [(-w, -4.75 + c), (w, -4.75 + c), (w, 3.55 - c * .4), (a, 3.55 + .75 - c), (b_, 3.55 + .75 - c), (b_ - .35, t), (-b_ + .35, t), (-b_, 3.55 + .75 - c), (-a, 3.55 + .75 - c), (-w, 3.55 - c * .4)]
def rotary(x, z, shape=None, a=0, hot=None, y=-.42):
    """A porcelain disc with a copper strip let into it. a: degrees clockwise."""
    turn(x, y, z, [(.515, .10), (.515, 0), (.49, -.045), (.44, -.055), (0, -.055)], china(), 64, axis='y')
    if not shape: return
    m = hot or worn('strip', (.78, .33, .15), .26, 1); w = .115; q = -math.radians(a); rot = lambda p: (x + p[0] * math.cos(q) - p[1] * math.sin(q), z + p[0] * math.sin(q) + p[1] * math.cos(q)); d = SHAPE[shape]; E = .507
    O = dict(I=[(-w, -E), (w, -E), (w, E), (-w, E)], L=[(-w, -w), (E, -w), (E, w), (w, w), (w, E), (-w, E)], T=[(-w, -E), (w, -E), (w, -w), (E, -w), (E, w), (w, w), (w, E), (-w, E)])[shape]; slab([rot(p) for p in O], y - .062, .075, m, .018); b = brass(.24); turn(x, y - .10, z, [(.165, .02), (.165, -.03), (.13, -.055), (.105, -.05), (.10, -.035), (0, -.035)], b, 32, axis='y')
    from fittings import screw
    for r_ in [k for k in (.36,)]:
        for k in d: t = math.radians(90 - 90 * k); p = rot((r_ * math.cos(t), r_ * math.sin(t))); turn(p[0], y - .098, p[1], [(.038, 0), (.034, -.018), (0, -.024)], b if not hot else hot, 12, axis='y')
    ball(x, y - .135, z, .085, glow((1, .80, .42), 9) if hot else material('bead', (.10, .085, .06), .08, spec=.8), (1, .7, 1), 20)
def dial(name, text, unit):
    W = 520; im = Image.new('RGB', (W, W), (214, 200, 162)); a = np.array(im).astype(np.float32) * (.82 + .30 * T.noise(W, W, 90, len(text), 5))[..., None]; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); c = W / 2; ink = (26, 18, 12); cy = c + 70
    for i in range(21): t = math.radians(-58 + 116 * i / 20); r0, r1 = 214, 238 if i % 5 else 252; d.line([(c + r0 * math.sin(t), cy - r0 * math.cos(t)), (c + r1 * math.sin(t), cy - r1 * math.cos(t))], ink, 9 if i % 5 == 0 else 5)
    d.arc([c - 214, cy - 214, c + 214, cy + 214], 212, 328, ink, 6)
    for i, n in enumerate(unit): t = math.radians(-50 + 100 * i / (len(unit) - 1)); d.text((c + 178 * math.sin(t), cy - 178 * math.cos(t)), n, ink, font=T.font('fell', 50), anchor='mm')
    d.text((c, cy + 96), text, ink, font=T.font('fell', 70), anchor='mm'); return T.keep(name, im)
def clip(x, z): c = copper(); box(x, -.40, z - .13, .17, .20, .26, c, .015); [box(x, -.52, z + s * .115 - .02, .15, .16, .04, c, .01) for s in (-1, 1)]
def cartridge(x, z, y=-.62):
    turn(x, y, z, [(0, -.42), (.115, -.42), (.125, -.40), (.125, -.24), (.115, -.23)], brass(.24), 28, axis='x'); turn(x, y, z, [(0, .42), (.115, .42), (.125, .40), (.125, .24), (.115, .23)][::-1], brass(.24), 28, axis='x'); turn(x, y, z, [(.10, -.24), (.140, -.22), (.140, .22), (.10, .24)], china(), 32, axis='x'); slab(rect(x, z - .035, .22, .07), y - .136, .02, paint((.05, .035, .02), .15), .008)
def bulb(x, z, y=-1.05):
    turn(x, y, z - .62, [(0, 0), (.36, 0), (.36, .14), (.27, .20), (.25, .34), (0, .34)], china(), 40); turn(x, y, z - .30, [(.20, 0), (.20, .16), (.17, .20), (0, .20)], brass(.3), 32); [turn(x, y, z - .28 + .045 * i, [(.205, 0), (.222, .02), (.205, .04)], brass(.25), 32) for i in range(3)]
    turn(x, y, z - .12, [(.15, 0), (.17, .06), (.25, .18), (.36, .36), (.41, .54), (.38, .72), (.27, .86), (.12, .935), (.03, .97), (0, 1.02)], glass((.95, .82, .60), .16, .02), 48, sharp=180); w = brass(.4); [rod([(x + s * .05, y, z - .1), (x + s * .07, y, z + .16), (x + s * .15, y, z + .30)], .011, w, 6) for s in (-1, 1)]; P = [(x - .15 + .30 * t, y - .02 * math.sin(t * 40), z + .30 + .30 * abs(math.sin(t * math.pi * 3)) + .02 * math.cos(t * 40)) for t in np.linspace(0, 1, 60)]; rod(P, .010, paint((.10, .05, .03), .5), 6)
    with lit('bulb'):
        rod(P, .013, glow((1, .62, .22), 60), 6); kit.light('POINT', (x, y - .1, z + .45), None, 700, (1, .60, .24), .22); kit.light('POINT', (x, -4.2, 2.6), None, 2200, (1, .60, .24), .6)
import kit
def lever(x, z, a):
    """A knife switch, hinged at the foot. a: 0 is shut, 1 is thrown right down."""
    with group((x, -.50, z), tilt=165 * a):
        [box(s * .20, -.06, 0, .06, .16, 1.12, copper(), .012) for s in (-1, 1)]; box(0, -.06, 1.06, .56, .12, .14, china(), .02); turn(0, -.06, 1.18, [(.05, 0), (.085, .06), (.12, .18), (.13, .32), (.10, .42), (0, .46)], paint((.016, .013, .012), .18), 28)
def works():
    """Behind the hatch: a clockwork timer, wired in, with a magpie's feather on the lid."""
    k = wood((.05, .028, .016), 'x', .6); slab(rect(0, -4.25, 4.1, 1.5), .5, .1, k, 0); b = brass(.24); y = .10; c = -3.52; g = paint((.028, .020, .016), .8)
    turn(-.95, y, c, [(.56, .3), (.56, -.10), (.60, -.14), (.55, -.18), (.52, -.12), (0, -.12)], b, 48, axis='y'); pane(-.95, y - .125, c - .5, 1.0, 1.0, paper(face(), .4, spec=.5), poly=[(.49 * math.cos(t), .5 + .49 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 48, endpoint=False)]); ink = paint((.012, .010, .010), .3); [rod([(-.95, y - .15 - .01 * i, c), (-.95 + L * math.sin(t), y - .15 - .01 * i, c + L * math.cos(t))], w, ink, 6) for i, (L, t, w) in enumerate(((.26, math.radians(270), .026), (.40, math.radians(2), .016)))]; turn(-.95, y - .16, c, [(.04, 0), (.03, -.03), (0, -.035)], b, 16, axis='y')
    for x, z, r, n, a in ((.02, c + .10, .40, 24, 0), (.56, c - .24, .27, 16, 5), (.68, c + .33, .20, 12, 2)):
        P = [((r + (.045 if i % 4 in (1, 2) else 0)) * math.cos(t + a), (r + (.045 if i % 4 in (1, 2) else 0)) * math.sin(t + a)) for i, t in enumerate(np.linspace(0, 2 * math.pi, n * 4, endpoint=False))]; slab([(x + p, z + q) for p, q in P], y - .05 - .05 * (n % 3), .06, b, .006); turn(x, y - .1, z, [(.09, 0), (.09, -.08), (0, -.09)], b, 20, axis='y'); [turn(x + r * .58 * math.cos(t), y - .085 - .05 * (n % 3), z + r * .58 * math.sin(t), [(r * .20, 0), (0, 0)], g, 16, axis='y') for t in np.linspace(0, 2 * math.pi, 5, endpoint=False)]
    [rod([(1.05, y, c - .3 + .12 * i), (1.3, y - .25, c - .1 + .16 * i), (1.6, y - .1, c + .1 + .1 * i), (2.1, y, c - .2 + .2 * i)], .035, cloth(((.20, .03, .03), (.03, .06, .05))[i % 2], 'knit'), 8, 24) for i in range(3)]; rod([(-1.62, y - .2, c + .3), (-1.95, y - .2, c + .3)], .05, b, 10)
    f = paper(os.path.abspath(UI + '/nb-feather.webp'), .5, alpha=True, spec=.4); w, h = Image.open(UI + '/nb-feather.webp').size; q = 1.75 / max(w, h); t = math.radians(-52); mesh([(.10 + (a * math.cos(t) - e * math.sin(t)) * q, y - .42, c - .02 + (a * math.sin(t) + e * math.cos(t)) * q) for a, e in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2))], [[0, 1, 2, 3]], f, uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
def face():
    W = 420; im = Image.new('RGB', (W, W), (220, 206, 168)); d = ImageDraw.Draw(im); c = W / 2
    for i in range(12): t = math.radians(30 * i); d.text((c + 160 * math.sin(t), c - 160 * math.cos(t)), 'XII I II III IV V VI VII VIII IX X XI'.split()[i], (24, 18, 14), font=T.font('fell', 46), anchor='mm')
    d.ellipse([10, 10, W - 10, W - 10], outline=(24, 18, 14), width=5); return T.keep('timerface', im)
def hatch():
    from fittings import plate, screw
    g = worn('hatch', (.075, .110, .106), .46, .35, (.070, .038, .022)); slab(rect(0, -4.15, 3.84, 1.27), -.36, .06, g, .015); [box(0, -.40, z - .03, 3.5, .02, .06, brass(.3), .006) for z in (-4.0, -3.04)]; pane(0, -.41, -3.76, 2.3, .46, plate('INSPECTION', 2.3, .46, 'inspection', 78)); [screw(s * 1.72, -.40, z, .055, rot=33 * s + z * 40) for s in (-1, 1) for z in (-3.86, -3.18)]; rod([(-.42, -.40, -3.99), (-.42, -.52, -3.99), (.42, -.52, -3.99), (.42, -.40, -3.99)], .035, brass(.24), 10)
def box_(blank=True, wall_=True):
    from fittings import plate, screw
    if wall_: wall = T.planks('fusewall', (56, 60, 56), 26, 26, 2.5, 21, ppm=100, paintc=(30, 56, 60)); mesh([(-13, .02, -13), (13, .02, -13), (13, .02, 13), (-13, .02, 13)], [[0, 1, 2, 3]], paper(wall, .85, spec=.2, bump=.9), uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    g = worn('case', (.052, .082, .080), .50, .30, (.060, .032, .018)); hollow(case_(), case_(c=.30), -.55, 1.1, g, .05); hollow(case_(c=.09), case_(c=.15), -1.10, .035, brass(.28), .008); b = brass(.28)
    [slab(q, -.17, .22, slate(), .01) for q in (rect(0, -2.86, 9.0, 6.5), rect(-3.22, -4.17, 2.58, 1.31), rect(3.22, -4.17, 2.58, 1.31), rect(0, -4.9, 9.02, .73))]; slab(case_(c=.2)[2:], -.155, .22, slate(), .01); works(); hollow([(sx * 2.06, -3.52 + sz * .76) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(sx * 1.92, -3.52 + sz * .635) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))], -.34, .16, b, .02)
    for x in CX_:
        for z in CZ_: turn(x, -.36, z, [(.600, .08), (.600, -.07), (.575, -.10), (.545, -.10), (.530, -.07), (.530, .08)], b, 72, axis='y'); blank and rotary(x, z)
    c = copper(); q = bronze(); [box(x + P_ / 2, -.40, z - .055, .15, .12, .11, q, .012) for z in CZ_ for x in [CX_[0] - P_] + CX_]; [box(x, -.40, z - P_ / 2 - .075, .11, .12, .15, q, .012) for z in CZ_[:-1] for x in CX_]
    for s in (-1, 1):
        [(clip(s * 3.27, z), clip(s * 3.98, z), box(s * 3.18, -.36, z - .07, .22, .07, .14, c, .01)) for z in CZ_]; slab(rect(s * 4.17, CZ_[-1] - .35, .30, CZ_[0] - CZ_[-1] + .7), -.32, .08, c, .012); [screw(s * 4.17, -.36, z + .30, .06, rot=25 + 90 * z) for z in CZ_]; [screw(s * 4.17, -.36, CZ_[-1] - .25, .06)]
    [screw(sx * 4.18, -.30, z, .10, rot=sx * 40 + z * 30) for sx in (-1, 1) for z in (-4.15, 3.2)]; rb = cloth((.020, .020, .024), 'knit'); rod([(4.17, -.42, CZ_[0] + .32), (4.17, -.34, 2.9), (4.0, -.33, 3.16), (3.0, -.33, 3.18), (.95, -.36, 3.0), (.55, -.60, 3.0), (.28, -.95, 3.22)], .05, rb, 10, 60); rod([(-4.17, -.42, CZ_[0] + .32), (-4.17, -.34, 2.9), (-4.0, -.33, 3.16), (-3.0, -.33, 3.18), (-.95, -.36, 3.0), (-.55, -.60, 3.0), (-.28, -.95, 3.22)], .05, rb, 10, 60)
    for s, n, t, u in ((-1, 'volts', 'VOLTS', ('0', '50', '100', '150', '200')), (1, 'amps', 'AMPS', ('0', '5', '10', '15', '20'))): x, z = s * 2.35, 3.10; turn(x, -.30, z, [(0, .1), (.64, .1), (.66, -.10), (.64, -.17), (.57, -.18), (.545, -.10), (0, -.10)], b, 64, axis='y'); pane(x, -.405, z - .55, 1.10, 1.10, paper(dial(n, t, u), .5, spec=.4), poly=[(.545 * math.cos(q), .55 + .545 * math.sin(q)) for q in np.linspace(0, 2 * math.pi, 64, endpoint=False)])
    bulb(0, 3.78); x = -3.22; slab(rect(x, -4.02, .84, 1.42), -.34, .12, china(), .03); [box(x + s * .20, -.44, z, .13, .16, h, c, .012) for s in (-1, 1) for z, h in ((-3.98, .24), (-2.96, .22))]; [screw(x, -.40, z, .06) for z in (-3.86, -2.76)]
    pane(x, -.31, -4.44, 1.5, .34, plate('START AGAIN', 1.5, .34, 'again', 52)); pane(3.22, -.31, -4.0, 1.85, .98, plate('MIND YOUR\nFINGERS', 1.85, .98, 'fingers', 62)); [screw(3.22 + s * .82, -.32, -3.51 + t * .39, .045) for s in (-1, 1) for t in (-1, 1)]; [rod([(x, -.35, 4.9), (x, -.30, 13)], .11, rb, 12) for x in (-.35, 0, .35)]
def grid(shapes, n, hot=None, cols=12): return [(rotary(1.3 * (i % cols), -1.3 * (i // cols), s, 360 * k / n, hot), turn(1.3 * (i % cols), -.36, -1.3 * (i // cols), [(.600, .08), (.600, -.07), (.575, -.10), (.545, -.10), (.530, -.07), (.530, .08)], brass(.28), 72, axis='y')) for i, (s, k) in enumerate((s, k) for s in shapes for k in range(n))]
def back(): slab([(-2, -12), (20, -12), (20, 2), (-2, 2)], -.17, .22, slate(), 0)
LT = dict(key=2.2, warm=(1, .80, .56), at=(-3.4, -5.0, 4.6), cool=.42, k=.8)
def whole():
    box_(False); r = np.random.RandomState(3); [rotary(x, z, 'ILLT'[r.randint(4)], 90 * r.randint(4)) for x in CX_ for z in CZ_]; hatch(); lever(-3.22, -3.86, 0); cartridge(-3.625, CZ_[1]); cartridge(3.625, CZ_[2])
FUSEBOX = dict(
    test=dict(make=whole, box=(-650, -650, 1300, 1300), light=LT, k=.6),
    back=dict(make=box_, box=(-1150, -1150, 2300, 2300), light=LT, k=.8),
    mid=dict(make=box_, box=(-520, -540, 1040, 1060), light=LT, k=2),
    tiles=dict(make=lambda: (grid('ILT', 4 * STEP), back()), box=(-65, -65, 1560, 780), light=LT, k=2),
    live=dict(make=lambda: (grid('ILT', 4, glow((1, .30, .045), 1.15)), back()), box=(-65, -65, 1560, 130), light=LT, k=2),
    hatch=dict(make=hatch, box=(-192, 288, 384, 127), light=LT, k=2, alpha=True),
    lever=dict(make=lambda: [lever(1.5 * i, 0, i / 8) for i in range(9)], box=(-75, -175, 1350, 350), light=LT, k=2, alpha=True),
    fuse=dict(make=lambda: cartridge(0, 0), box=(-46, -20, 92, 40), light=LT, k=2, alpha=True))

"""The kitchen, second dressing. A room that is used all day: sea-green tiles below, limewash above, a black range under a smoky hood, and everything within reach.
   The fire and the table in front of it hold the middle; the sink stands in cold light from the window."""
from things import *
from dress import *
CREAM = (.46, .42, .32)
def crock(x, y, z, r=.06, h=.15, c=CREAM, lid=True, band=None, word=None):
    """Stoneware, salt-glazed, chipped at the rim."""
    m = plaster(c, .34, .22, 6, .1); turn(x, y, z, [(0, 0), (r * .92, 0), (r, .012), (r * 1.02, h * .72), (r * .86, h * .92), (r * .90, h), (r * .80, h), (0, h * .96)], m, 30); band and turn(x, y, z + h * .30, [(r * 1.006, 0), (r * 1.018, h * .16)], paint(band, .35), 30)
    if lid: turn(x, y, z + h, [(0, .034), (.012, .034), (.014, .018), (r * .5, .012), (r * .92, .006), (r * .92, 0)][::-1], m, 28); ball(x, y, z + h + .038, .014, m, n=12)
    if word: pane(x, y - r * 1.035, z + h * .34, r * 1.25, h * .26, paper(T.label('crock' + word, word, (196, 182, 140), (50, 34, 22), w=360, h=150), .7))
def utensils(x, y, z, seed=0):
    crock(x, y, z, .055, .14, (.30, .20, .12), False); R = np.random.RandomState(seed); w = wood((.28, .17, .08), 'z', .7)
    for i in range(6):
        a = R.uniform(0, 6.28); q = np.array([math.cos(a) * .03, math.sin(a) * .02]); L = R.uniform(.24, .34); e = (x + q[0] * 3.0, y + q[1] * 2, z + L); rod([(x + q[0] * .4, y + q[1] * .4, z + .05), e], .006, w if i % 2 else steel(), 7)
        if i % 3 == 0: ball(*e, .026, w, (.9, .4, 1.35), 12)
        elif i % 3 == 1: [rod([(e[0], e[1], e[2]), (e[0] + .024 * s, e[1], e[2] + .045), (e[0], e[1], e[2] + .09)], .0022, steel(), 5, 8) for s in (-1, -.4, .4, 1)]
        else: box(e[0], e[1], e[2] - .01, .045, .008, .075, w if i % 2 else steel(), .003)
def herbs(x, y, z, L=.34, seed=0, c=(.10, .13, .055), n=26):
    R = np.random.RandomState(seed); m = plaster(c, .95, .5, 20); rod([(x, y, z), (x, y, z - .05)], .010, cloth((.34, .27, .15), 'tweed'), 7)
    for i in range(n): a = R.uniform(0, 6.28); q = R.uniform(.2, 1) * .10; l = L * R.uniform(.6, 1); P = [(x, y, z - .03), (x + q * .5 * math.cos(a), y + q * .5 * math.sin(a), z - l * .5), (x + q * math.cos(a), y + q * math.sin(a), z - l)]; rod(P, [.003, .0015], m, 5, 6); [ball(P[1][0] + (P[2][0] - P[1][0]) * t + R.uniform(-.012, .012), P[1][1], P[1][2] + (P[2][2] - P[1][2]) * t, .012, m, (1.2, .5, 1.5), 6) for t in (.1, .4, .7, 1)]
def rangetop(x):
    """The range, its hood and its mantel shelf."""
    with spot('range'): cooker(x, -.33, fire=False)
    f = -.64
    with lit('fire'): flames(x, f + .005, .47, .40, .24, 11, 5, 9); g = glow((1, .24, .04), 6); R = np.random.RandomState(4); [ball(x + R.uniform(-.21, .21), f - .004, .455 + R.uniform(0, .03), R.uniform(.012, .026), g, n=7) for _ in range(24)]; lamp((x, f - .18, .62), 46, (1, .42, .12), .16, .42, .8).visible_glossy = False
    hw, y0 = 1.04, -.70; pl = plaster((.36, .31, .225), .92, .40, 1.8, .5); soot = plaster((.10, .085, .065), .95, .5, 2); bm = wood((.105, .052, .024), 'x', .62, 1, .6, .4, .6)
    co = [(x - hw, 0, 2.20), (x - hw, y0, 2.20), (x + hw, y0, 2.20), (x + hw, 0, 2.20), (x - .62, 0, 3.15), (x - .62, y0 + .24, 3.15), (x + .62, y0 + .24, 3.15), (x + .62, 0, 3.15), (x - .60, 0, 4.6), (x - .60, y0 + .26, 4.6), (x + .60, y0 + .26, 4.6), (x + .60, 0, 4.6)]; mesh(co, [[4 * i + j, 4 * i + j + 1, 4 * i + 5 + j, 4 * i + 4 + j] for i in (0, 1) for j in range(3)], pl, bevel=.012); mesh([(x - hw, 0, 2.02), (x + hw, 0, 2.02), (x + hw, y0, 2.02), (x - hw, y0, 2.02)], [[0, 1, 2, 3]], soot)
    box(x, y0 + .02, 2.0, 2.24, .16, .20, bm, .018); [box(x + s * 1.04, y0 / 2, 2.0, .12, -y0, .20, wood((.105, .052, .024), 'y', .62, 1, .6, .4, .6), .016) for s in (-1, 1)]; box(x, y0 - .03, 2.20, 2.34, .22, .035, bm, .010); [rod([(x + s * .95, 0, 1.50), (x + s * .95, y0 * .55, 1.72), (x + s * .95, y0 + .03, 2.0)], .035, bm, 10, 12) for s in (-1, 1)]
    for i, (q, r, h, c, w) in enumerate(((-.98, .070, .19, CREAM, 'Flour'), (-.78, .064, .17, CREAM, 'Sugar'), (-.60, .056, .15, CREAM, 'Tea'), (-.40, .080, .12, (.10, .16, .15), None), (.48, .050, .20, (.22, .10, .05), None), (.66, .070, .15, (.34, .24, .13), 'Salt'), (.88, .078, .21, (.28, .30, .26), None))): crock(x + q, y0 - .05 + .02 * (i % 2), 2.235, r, h, c, i != 3, (.05, .14, .15) if w else None, w)
    jug(x - .16, y0 - .04, 2.235, (.12, .22, .22), .20); [turn(x + .14 + .02 * i, y0 - .03 - .012 * i, 2.32, [(0, 0), (.085 - .012 * i, 0), (.092 - .012 * i, -.012), (0, -.006)], paint(CREAM, .25), 28, axis='y') for i in range(1)]
    tw = cloth((.40, .36, .26), 'linen', (.16, .05, .04)); blanket([(x + .52, .86), (x + .53, .875), (x + .53, .60), (x + .53, .46)], f - .12, f - .06, tw, 12, 3, .006) if False else None; g = [[(x - .74 + .26 * j / 13 + .006 * math.sin(i * 1.3), f - .108 + .012 * math.sin(j * 1.1 + i * .3) - (.0 if i else .01), .845 - .036 * i) for j in range(14)] for i in range(11)]; sheet(g, tw, .007, 1)
def drainer(x, y, z):
    """Plates put up to dry, not quite in order."""
    w = wood((.26, .16, .08), 'x', .7); [rod([(x - .22, y + q, z + .02), (x + .22, y + q, z + .02)], .009, w, 7) for q in (-.09, .09)]; [rod([(x - .20 + .057 * i, y + .09, z), (x - .20 + .057 * i, y + .09, z + .17)], .006, w, 6) for i in range(8)]
    for i, (q, r, c) in enumerate(((-.16, .10, CREAM), (-.10, .10, CREAM), (-.02, .085, (.10, .22, .22)), (.05, .105, CREAM), (.15, .07, (.40, .30, .18)))):
        with group((x + q, y, z + .02 + r), 0, 0) as e: e.rotation_euler = (0, math.radians(76 + 3 * i), math.radians(8)); turn(0, 0, 0, [(0, 0), (r * .6, 0), (r, .014), (r, .02), (r * .6, .008), (0, .008)], paint(c, .22), 28)
def kitchen(v):
    world((.05, .08, .09), .50); b = brass(.36); st = v['state']; TX, TY = -.94, -3.3; oak = wood((.105, .052, .024), 'x', .62, 1, .6, .4, .6); wx = wood((.085, .040, .020), 'x', .5)
    wl = T.tiles('ktiles2', (42, 104, 96), None, seed=3, band=((1.275, 1.425), (176, 160, 118)), damp=((3.7, .9, 1.6),), soot=((-1.35, 1.4, 1.1),), missing=.004, cracked=.10, grime=.55); lime = plaster((.40, .365, .275), .93, .30, 1.3, .55); fl = chequer((.285, .185, .110), (.150, .066, .038), .31, .42, .35, 'quarry', 5)
    shell(oldwall(wl, rough=.30, spec=.5, bump=.45), fl); rail(0, SKIRT, paint((.030, .055, .052), .5)); ZT = 2.14; mesh([[-4, -.010, ZT], [4, -.010, ZT], [4, -.010, 4.6], [-4, -.010, 4.6]], [[0, 1, 2, 3]], lime); [mesh([[s * 3.99, -9.4, ZT], [s * 3.99, 0, ZT], [s * 3.99, 0, 4.6], [s * 3.99, -9.4, 4.6]], [[0, 1, 2, 3]], lime) for s in (-1, 1)]; rail(ZT - .03, [(0, 0), (.02, 0), (.03, .02), (.02, .05), (0, .06)], paint((.045, .11, .105), .4), gaps=((-2.42, -.28), (1.10, 2.52)))
    rangetop(-1.35)
    with spot('kettle'): bigkettle(-.80, -.30, .955, .98)
    saucepan(-1.42, -.26, .955, .17, .24, True, 200); saucepan(-1.95, -.30, .955, .13, .15, True, -150, iron((.05, .05, .052), .55)); rod([(-1.62, -.50, .965), (-1.20, -.56, .97)], .007, wood((.28, .17, .08), 'x', .7), 7)
    with spot('mat'): scuttle(-2.62, -.62)
    with spot('logs'): basket(-3.22, -1.05, .24, .26, logs=True)
    with spot('broom'): rod([(-2.44, -.14, .3), (-2.52, -.05, 1.55)], .013, wood((.3, .18, .08), 'z'), 8); rod([(-2.43, -.15, .34), (-2.42, -.17, .02)], [.03, .085, .10], material('bristle', (.28, .19, .07), .95), 12)
    # the pickle shelf, and plates that do not match above it
    box(-3.16, -.13, 1.90, 1.66, .27, .035, wx, .006); [slab([(0, 1.66), (0, 1.90), (-.22, 1.90)], -3.9 + 1.44 * i, .03, wx, .004, 'yz') for i in range(2)]
    with spot('count'): pickles(-3.90, 1.936, v['n'])
    box(-3.16, -.12, 2.54, 1.60, .24, .035, wx, .006); [slab([(0, 2.34), (0, 2.54), (-.19, 2.54)], -3.86 + 1.38 * i, .03, wx, .004, 'yz') for i in range(2)]; rod([(-3.92, -.20, 2.62), (-2.40, -.20, 2.62)], .008, wx, 7)
    for i, (r, c) in enumerate(((.155, CREAM), (.12, (.14, .24, .23)), (.165, CREAM), (.135, (.36, .20, .12)), (.15, (.40, .38, .31)))): turn(-3.72 + .30 * i, -.085 - .01 * (i % 2), 2.575 + r, [(0, 0), (r * .66, 0), (r, -.018), (r * .97, -.022), (r * .62, -.006), (0, -.005)], plaster(c, .28, .15, 5, 0), 36, axis='y'); turn(-3.72 + .30 * i, -.108 - .01 * (i % 2), 2.575 + r, [(r * .84, 0), (r * .90, -.002)], paint((.05, .13, .15), .35), 36, axis='y')
    # ---- the table: baking stopped halfway
    tw = wood((.27, .165, .085), 'x', .72, 1, .5, .3, .5); tw['rub'] = (.42, .30, .18); box(TX, TY, .74, 1.46, .74, .055, tw, .010); [turn(TX + s * .64, TY + q, 0, [(0, 0), (.028, 0), (.034, .05), (.030, .12), (.044, .20), (.046, .52), (.036, .56), (.048, .60), (.048, .74), (0, .74)], wood((.17, .095, .045), 'z', .6), 18) for s in (-1, 1) for q in (-.29, .29)]; box(TX, TY - .31, .60, 1.26, .03, .13, tw, .004); box(TX - .1, TY - .335, .625, .5, .02, .085, wood((.19, .10, .05), 'x', .5), .004); ball(TX - .1, TY - .355, .668, .016, b, n=12); z = .796
    with spot('table'):
        slate(TX + .30, TY - .02, z + .012, st, .36, .27, -24, 57)
        if st in ('occupied', 'pair'): mug(TX + .62, TY - .10, z, rot=-20)
        if st == 'pair': mug(TX + .56, TY + .10, z, rot=200, c=(.46, .50, .44))
    with spot('bread'): loaf(TX - .34, TY - .05, z + .05, 12)
    turn(TX - .08, TY - .20, z, [(0, 0), (.055, 0), (.10, .055), (.105, .075), (.095, .075), (.05, .012), (0, .012)], paint((.50, .46, .36), .2), 28); [ball(TX - .08 + .045 * math.cos(a), TY - .20 + .04 * math.sin(a), z + .06, .034, paint((.52, .33, .19), .5), (1, 1, 1.2), 14) for a in (0, 2, 4)]
    bottle(TX - .62, TY + .18, z, .30, .042, (.02, .07, .035), label_=(.5, .42, .28)); utensils(TX - .46, TY + .24, z, 3); [ball(TX - .60 + .075 * i, TY - .20 + .03 * (i % 2), z + .035, .038, paint(((.34, .12, .10), (.42, .36, .26))[i % 2], .5), (1, 1, .88), 14) for i in range(3)]; jug(TX + .10, TY - .21, z, h=.21); crock(TX + .24, TY + .29, z, .062, .15, (.05, .13, .13)); crock(TX + .44, TY + .29, z, .052, .11, (.36, .28, .16))
    fd = material('flour', (.66, .62, .52), .98, spec=.1); R = np.random.RandomState(6); [ball(TX - .22 + R.normal() * .10, TY - .27 + R.normal() * .035, z, R.uniform(.004, .016), fd, (1.6, 1, .12), 8) for _ in range(40)]; rod([(TX - .44, TY - .30, z + .024), (TX - .16, TY - .34, z + .024)], .024, wood((.32, .20, .10), 'x', .6), 14); [rod([(TX - .44 - .06 * 0 + (.28 if s > 0 else -.06), TY - .30 - (.04 if s > 0 else -.008), z + .024), (TX - .44 + (.34 if s > 0 else 0), TY - .30 - (.048 if s > 0 else 0), z + .024)], .011, wood((.20, .11, .05), 'x', .6), 8) for s in (-1, 1)]
    # ---- the sink under its window
    sk = T.sky('sky3', seed=17, moon=(.3, .2)); wb = window(1.82, 1.62, 1.16, 1.22, lacquer((.34, .32, .25), .5), sk, 4, 3, bright=1.3, sill=paint((.40, .40, .33), .4), flat=.45); moonlight(wb, 34, (.34, .72, .86), (1.2, -3.6, 0), shaft=.18, land=[(.4, -2.6, 0), (2.1, -3.6, 0)], bolt_=18)
    with spot('sink'): sinkunit(1.82, opened=v['open'] == 'sink')
    vase(1.42, -.17, 1.62, .13, (.10, .16, .15), True, 5); [bottle(2.12 + .1 * i, -.17, 1.62, .15 + .03 * i, .025, ((.02, .10, .12), (.10, .04, .015))[i], False) for i in range(2)]; [turn(1.62 + .12 * i, -.18, 1.62, [(0, 0), (.032, 0), (.042, .07), (.036, .07), (0, .06)], plaster((.36, .15, .08), .85, .4, 8), 18) for i in range(2)]; [herbs(1.62 + .12 * i, -.18, 1.60 + .20, -.16, 7 + i, (.09, .16, .05), 12) for i in range(0)]; [rod([(1.62 + .12 * i, -.18, 1.68), (1.62 + .12 * i + .05 * math.cos(a), -.19 + .02 * math.sin(a), 1.76 + .03 * math.sin(a * 2))], [.003, .008, .002], leaf((.06, .15, .05)), 6, 8) for i in range(2) for a in np.linspace(.2, 6, 9)]
    dw = wood((.24, .15, .08), 'x', .7); box(1.02, -.30, .885, .40, .46, .035, dw, .006); [box(1.02 + s * .15, -.30, 0, .05, .40, .885, wood((.17, .095, .045), 'z', .6), .006) for s in (-1, 1)]; drainer(1.02, -.24, .92)
    with spot('icebox'): icebox(3.12, v['gone'])
    basket(3.34, -.42, .20, .20) if False else None
    with moved(0, 0, 1.985): crate(3.30, -.38, 0, .42, .32, .20, (.20, .13, .07), 4)
    crock(2.88, -.38, 1.985, .09, .23, (.30, .20, .12), False)
    with spot('bells'): bellboard(.42, 2.44, 1.3)
    rod([(-.10, -.09, 2.24), (.98, -.09, 2.24)], .012, iron(), 8)
    with spot('pans'): [hangpan(-.02 + .22 * i, 2.22, r, c=None if i % 2 == 0 else iron((.06, .058, .056), .5)) for i, r in enumerate((.09, .125, .07, .11, .06))]; whisk(.98, 2.20)
    onions(2.62, 3.3, -.10, 10, 4); onions(2.70, 3.0, -.16, 6, 5, (.55, .50, .38))
    # ---- ceiling beam with things hung out of the way
    box(0, -3.0, 2.955, 8, .20, .22, oak, .02); box(0, -.9, 3.45, 8, .20, .22, oak, .02); [rod([(q, -3.0, 2.97), (q, -3.02, 2.90), (q + .02, -3.02, 2.88)], .006, iron(), 6) for q in (-2.75, -2.45, -2.1, 2.05, 2.4, 2.72)]; herbs(-2.75, -3.02, 2.90, .36, 1); herbs(-2.45, -3.02, 2.90, .30, 2, (.15, .11, .06)); herbs(-2.1, -3.02, 2.90, .24, 3, (.08, .12, .06)); herbs(2.05, -3.02, 2.90, .26, 4, (.13, .12, .05)); herbs(2.72, -3.02, 2.90, .34, 6, (.09, .12, .06)); turn(2.4, -3.02, 2.62, [(0, 0), (.06, .01), (.12, .07), (.14, .14), (.13, .14), (0, .03)], iron((.08, .078, .075), .5), 24); [rod([(2.4 + s * .13, -3.02, 2.76), (2.4, -3.02, 2.89)], .004, iron(), 5) for s in (-1, 1)]
    with lit('lamp'): pendant(-.75, -2.55, 2.40, 74, r=.21); light('AREA', (2.4, -3.6, 3.6), (2.2, -.6, .8), 38, (1, .66, .34), 1.0)
    # ---- floor: suds, mop and bucket, a mouse's front door
    suds(1.25, -2.15, 1.25, .95)
    if st == 'passed':
        with spot('table2'): prints([(2.6, -3.1), (1.7, -2.35), (.95, -1.75)], c=(.02, .022, .022), z=.006, a=.75); prints([(1.12, -1.60), (1.9, -2.12), (2.8, -2.80)], c=(.02, .022, .022), z=.006, a=.75)
    if st in ('occupied', 'pair'): prints([(2.5, -2.9), (1.5, -2.4), (.3, -2.6)], c=(.02, .022, .022), z=.006, a=.65, seed=2); prints([(.4, -2.3), (1.0, -1.6), (1.6, -1.5), (.8, -2.0), (.2, -1.8)], c=(.02, .022, .022), z=.006, a=.65)
    with spot('bucket'): bucket(2.55, -1.55, 0, .17, .27); rod([(2.60, -1.52, .12), (2.86, -.80, 1.50)], .013, wood((.3, .18, .08), 'z'), 8)
    with spot('mouse'): slab(arch(.62, .0, .11, .13, 14), -.062, .012, paint((.004, .004, .004), .9), 0); hollow(arch(.62, .0, .15, .155, 14), arch(.62, .001, .11, .13, 14), -.066, .012, wx, .002)
    # ---- close to us: a butcher's block, and what came from the garden this morning
    bk = wood((.24, .15, .08), 'y', .72, 1, .5, .3, .5); box(2.10, -4.85, .66, .96, .70, .16, bk, .02); [box(2.10 + s * .40, -4.85 + q, 0, .10, .10, .66, wood((.15, .085, .04), 'z', .6), .01) for s in (-1, 1) for q in (-.28, .28)]; turn(2.02, -4.74, .82, [(0, 0), (.08, 0), (.17, .10), (.185, .15), (.175, .155), (.09, .02), (0, .02)], paint((.42, .34, .20), .3), 36); ball(2.02, -4.74, .92, .125, plaster((.60, .53, .40), .9, .15, 5), (1, 1, .55), 24); box(1.80, -5.02, .82, .26, .06, .008, steel(), .002, 12); rod([(1.93, -4.99, .828), (2.05, -4.965, .828)], .013, wood((.10, .04, .02), 'x', .5), 8)
    crate(-1.92, -4.80, 0, .62, .44, .30, (.20, .13, .07), 9); R = np.random.RandomState(9); [ball(-1.92 + R.uniform(-.24, .24), -4.80 + R.uniform(-.15, .15), .30 + R.uniform(-.01, .04), R.uniform(.045, .065), plaster(((.34, .24, .12), (.30, .20, .10), (.22, .055, .030))[i % 3], .9, .4, 10), (1.2, 1, .9), 14) for i in range(20)]; [rod([(-2.12 + .05 * i, -4.72, .34), (-2.20 + .07 * i, -4.70, .52 + .04 * (i % 3))], [.012, .020, .006], leaf((.05, .13, .045)), 7, 8) for i in range(6)]
    puddle(1.5, -1.0, .45, .16, 2); puddle(3.0, -2.0, .4, .2, 7); fills(92, 60); cobweb(3.98, -.02, 3.6, .6, True, seed=3); wear(.62); weather(.30, .40, .45)

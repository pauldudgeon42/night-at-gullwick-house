"""The study, second dressing. The old Admiral's room, and nobody has had the heart to change it: charts, brass instruments, letters tied with ribbon.
   Tobacco leather and walnut, one green lamp, and a round window like a porthole on the storm."""
from things import *
from dress import *
def chart(name, seed=0, w=900, h=660, bg=(196, 176, 130)):
    """A sea chart: soundings, a coast, a compass rose and a pencilled course."""
    r = np.random.RandomState(seed); im = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(im); n = T.noise(h, w, 260, seed, 5); a = np.array(im).astype(np.float32); land = n > .56; edge = (np.abs(n - .56) < .006); shal = (n > .50) & ~land; a[land] = (172, 140, 88); a[shal] = a[shal] * .55 + np.array((120, 150, 138)) * .45; a[edge] = (70, 50, 34); im = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(im); f = T.font('fell', 17)
    [d.line([(x, 0), (x, h)], (150, 126, 88), 1) for x in range(60, w, 120)]; [d.line([(0, y), (w, y)], (150, 126, 88), 1) for y in range(50, h, 110)]
    for _ in range(150): x, y = r.randint(20, w - 20), r.randint(20, h - 20); (not land[y, x]) and d.text((x, y), str(r.randint(3, 48)), (92, 72, 50), font=f, anchor='mm')
    cx, cy = int(w * .78), int(h * .74); [d.polygon([(cx, cy), (cx + (76 if k % 2 == 0 else 46) * math.cos(t - .12) * .5, cy + (76 if k % 2 == 0 else 46) * math.sin(t - .12) * .5), (cx + (76 if k % 2 == 0 else 46) * math.cos(t), cy + (76 if k % 2 == 0 else 46) * math.sin(t))], (112, 36, 30) if k % 2 == 0 else (60, 60, 54)) for k, t in enumerate(np.linspace(0, 2 * math.pi, 9)[:-1])]; d.ellipse([cx - 80, cy - 80, cx + 80, cy + 80], None, (80, 60, 40), 3)
    P = [(w * .12, h * .82), (w * .30, h * .60), (w * .46, h * .52), (w * .62, h * .30)]; d.line(P, (120, 30, 26), 3); d.rectangle([10, 10, w - 10, h - 10], None, (80, 58, 38), 4); d.rectangle([18, 18, w - 18, h - 18], None, (80, 58, 38), 1); im.save(T.path(name)); return T.path(name)
def rolled(x, y, z, L=.6, r=.022, rot=0, c=(.50, .43, .30)):
    with group((x, y, z), rot): rod([(-L / 2, 0, r), (L / 2, 0, r)], r, plaster(c, .85, .2, 6, 0), 14); rod([(-.004, 0, r), (.012, 0, r)], r * 1.04, cloth((.20, .03, .03), 'satin'), 14)
def letters(x, y, z, n=9, rot=0, seed=0, ribbon=(.05, .10, .14)):
    """A bundle tied with ribbon."""
    R = np.random.RandomState(seed)
    with group((x, y, z), rot):
        for i in range(n): box(R.uniform(-.004, .004), R.uniform(-.004, .004), .0055 * i, .17, .11, .005, paint(tuple(np.round(np.array((.50, .44, .32)) * R.uniform(.82, 1.1), 3)), .9), 0, R.uniform(-2, 2))
        h = .0055 * n; m = cloth(ribbon, 'satin'); box(0, 0, 0, .012, .116, h + .003, m, 0); box(0, 0, 0, .176, .012, h + .003, m, 0); [rod([(0, 0, h), (s * .03, .008, h + .02), (s * .045, -.012, h + .012), (0, -.004, h + .004)], .004, m, 6, 14) for s in (-1, 1)]
def photo(x, y, z, w=.13, h=.17, rot=0, seed=0, m=None):
    """A little standing photograph in a frame: a ship, a cliff, a wedding too faded to make out."""
    p = T.path(f'photo{seed}'); r = np.random.RandomState(seed); im = Image.new('RGB', (180, 230), (168, 146, 112)); d = ImageDraw.Draw(im); d.rectangle([0, 150, 180, 230], (120, 98, 70)); 
    if seed % 3 == 0: d.polygon([(30, 150), (150, 150), (134, 172), (46, 172)], (66, 50, 38)); [d.polygon([(x0, 146), (x0 + 30, 146), (x0, 60)], (206, 188, 152)) for x0 in (56, 92)]
    elif seed % 3 == 1: d.polygon([(0, 150), (0, 90), (60, 84), (90, 150)], (92, 74, 54)); d.polygon([(40, 84), (50, 84), (48, 36), (42, 36)], (208, 190, 154))
    else: [(d.ellipse([q - 13, 62, q + 13, 92], (196, 172, 138)), d.polygon([(q - 22, 190), (q + 22, 190), (q + 14, 92), (q - 14, 92)], c)) for q, c in ((68, (70, 54, 42)), (112, (206, 190, 158)))]
    a = np.array(im).astype(np.float32) * (.8 + .4 * T.noise(230, 180, 40, seed, 4))[..., None]; Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(p); m = m or brass(.42)
    with group((x, y, z), rot, -14): hollow(rect(0, 0, w, h), rect(0, .014, w - .028, h - .028), 0, .014, m, .003); pane(0, -.002, .014, w - .028, h - .028, paper(p, .35)); 
    rod([(x, y + .02, z + h * .6), (x + .02 * math.sin(math.radians(rot)), y + .09, z)], .004, m, 5)
def sextant(x, y, z, k=1.0, rot=0):
    b = brass(.38)
    with group((x, y, z), rot, -8, k):
        a = np.radians(np.linspace(238, 302, 22)); rod([(.24 * math.cos(t), 0, .27 + .24 * math.sin(t)) for t in a], .010, b, 8); [rod([(0, 0, .27), (.24 * math.cos(t), 0, .27 + .24 * math.sin(t))], .007, b, 8) for t in (a[0], a[-1])]; rod([(0, -.012, .28), (.035, -.012, .02)], .008, b, 8); rod([(-.075, 0, .14), (.075, 0, .14)], .006, b, 8); rod([(.05, -.02, .17), (.15, -.02, .20)], [.012, .018], b, 14); box(-.05, -.01, .17, .035, .02, .045, b, .003); ball(0, 0, .275, .015, b, n=10)
def spyglass(x, y, h=1.28, rot=30):
    b = brass(.36); w = wood((.11, .045, .018), 'z', .4); [rod([(x, y, h - .06), (x + .34 * math.cos(a), y + .34 * math.sin(a), 0)], [.018, .013], w, 10) for a in (.5, 2.6, 4.7)]; turn(x, y, h - .08, [(0, 0), (.035, 0), (.035, .05), (.02, .06), (.02, .10), (0, .10)], b, 18)
    with group((x, y, h + .05), rot) as e: e.rotation_euler = (0, math.radians(-14), math.radians(rot)); turn(0, 0, 0, [(0, -.42), (.028, -.42), (.028, -.40), (.022, -.38), (.022, -.16), (.030, -.15), (.030, -.13)], b, 22, axis='x'); turn(0, 0, 0, [(.030, -.13), (.032, .30), (.042, .33), (.042, .40), (0, .40)], cloth((.09, .035, .016), 'leather'), 22, axis='x'); [turn(0, 0, 0, [(.031, q), (.037, q + .01), (.031, q + .02)], b, 22, axis='x') for q in (-.13, .06, .29)]
def study(v):
    world((.05, .08, .09), .46); b = brass(.36); st = v['state']; wx, wz = wood((.105, .044, .018), 'x', .42), wood((.105, .044, .018), 'z', .42); dk = wood((.050, .022, .011), 'x', .44); gilt = worn('gilt', (.55, .33, .10), .42, .9); X = -.55
    tile = T.deco('tobacco2', (80, 50, 26), (142, 98, 48), 'diamonds', seed=3); old = oldwall(T.wall('tobacco2wall', tile, .62, seed=33, damp=((3.6, .7, .9),), soot=((2.26, 3.0, .35),), ghost=((1.30, 3.05, .42, .50),), cracks=1, grime=.36), rough=.62, bump=.5); fl = floorboards((.120, .058, .028), .17, .40, 6, 'studyfloor2', .3); [q for q in fl.node_tree.nodes if q.type == 'MAPPING'][0].inputs['Rotation'].default_value = (0, 0, math.pi / 2)
    shell(old, fl, side=paper(tile, .75, rep=(1.6, 1.6), tint=(.62, .62, .6))); wainscot(wz, 1.45); rail(0, SKIRT, dk); rail(1.42, DADO, dk); panelling(-4, 4, .23, 1.42, 10, 1, wz, -.03, s=.10, d=.034, mould=wx)
    [fluted(X + s * 1.44, -.05, 4.6, .10, wz, None, .22, 10) for s in (-1, 1)]; [turn(X + s * 1.44, -.05, 1.42, [(.10, 0), (.135, .02), (.135, .06), (.10, .10)], gilt, 30) for s in (-1, 1)]; wb = sunwindow(X, 2.52, .92, T.sky('sky5', 1300, 1300, seed=41, moon=(.70, .36)), bright=1.45); moonlight(wb, 62, (.34, .70, .84), (-.9, -4.4, 0), shaft=.20, land=[(-2.4, -3.3, 0), (.6, -4.7, 0)], bolt_=16)
    # ---- the desk and everything on it
    D_ = desk(X, -1.35, opened=v['open'] == 'desk'); t = D_['top']; box(X, -1.30, t, 1.05, .52, .004, cloth((.035, .085, .060), 'leather'), .002)
    with spot('desk'): dials(D_['x'], D_['front'] + .012 - (.24 if v['open'] == 'desk' else 0), D_['z'] + .052)
    with spot('count'): ledgers(-1.36, -1.42, t, v['n'])
    with spot('typewriter'): typewriter(-.52, -1.42, t, 6)
    with spot('lamp'), lit('lamp'): bankerslamp(.40, -1.36, t, 40, -12)
    [box(-.98 + .012 * i, -1.62 + .01 * i, t + .003 * i, .21, .29, .002, paint((.60 - .05 * (i % 2), .54, .40), .85), 0, 12 - 14 * i) for i in range(4)]; turn(-.02, -1.60, t, [(0, 0), (.035, 0), (.035, .05), (.018, .055), (.018, .07), (0, .07)], paint((.01, .015, .04), .05, .9), 18); rod([(-.02, -1.60, t + .05), (.10, -1.52, t + .24)], .004, paint((.6, .55, .45)), 6); slab([(.055, t + .13), (.115, t + .25), (.13, t + .27), (.10, t + .15)], -1.53, .003, paint((.52, .47, .36)), 0)
    with spot('sandwich'): turn(.72, -1.62, t, [(0, 0), (.07, 0), (.095, .012), (.09, .014), (0, .008)], paint((.55, .53, .45), .15), 28); mesh([(.66, -1.65, t + .012), (.78, -1.66, t + .012), (.72, -1.56, t + .012), (.66, -1.65, t + .06), (.78, -1.66, t + .06), (.72, -1.56, t + .06)], [[2, 1, 0], [3, 4, 5], [0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]], paint((.52, .38, .20), .9), bevel=.006)
    [box(-1.74 + .0, -1.34 + .045 * i, t, .20, .008, .13 - .02 * (i % 2), wood((.10, .04, .016), 'x', .3), .002) for i in range(3)]; [box(-1.74, -1.32 + .045 * i, t + .006, .17, .004, .15, paint((.55, .49, .36), .85), 0, 4 * i - 3) for i in range(2)]; [rod([(-.98, -1.28, t + .09), (-.98 + .04 * q, -1.27, t + .24)], .004, paint(((.3, .05, .02), (.04, .1, .1), (.3, .2, .05))[q], .4), 6) for q in range(3)]; turn(-.98, -1.28, t, [(0, 0), (.035, 0), (.04, .11), (.034, .11), (0, .02)], b, 18)
    photo(.10, -1.14, t, .13, .17, 10, 2); photo(-.18, -1.12, t, .11, .14, -8, 0); letters(.16, -1.66, t, 9, 18, 2); box(.52, -1.70, t, .15, .10, .003, paint((.52, .46, .33), .9), 0, -14); rod([(.46, -1.71, t + .008), (.58, -1.69, t + .008)], .005, b, 6)
    with group((X, -.62, 0), 188): wingseat()
    # ---- left: the globe, the moths, a tall case of log books
    with spot('globe'): worldglobe(-3.16, -.96)
    with spot('moths'): framed(-3.22, 2.52, .82, .60, paper(T.moths(), .5), wood((.05, .02, .01), 'x', .4), .06); sheen(-3.22, -.04, 2.22, .82, .6, .05)
    sx = -2.30; [box(sx + s * .36, -.14, 1.52, .035, .27, 1.98, wz, .006) for s in (-1, 1)]; box(sx, -.15, 3.48, .82, .32, .05, dk, .01); box(sx, -.012, 1.52, .7, .02, 1.98, dk, 0)
    LOG = [(.05, .075, .10), (.16, .045, .025), (.10, .06, .03), (.24, .17, .09), (.04, .07, .055)]
    for i, z in enumerate((1.54, 1.97, 2.40, 2.86)):
        box(sx, -.14, z - .025, .70, .26, .025, wx, .004); i != 2 and oldbooks(sx - .33, sx + (.33, .02, 0, .33)[i], -.14, z, .36, 40 + i, .20, LOG, .06, .06, .3)
    hourglass(sx + .16, -.15, 1.97); [rolled(sx - .12 + .05 * (i % 3) - .025 * (i > 2), -.14 - .01 * i, 2.40 + .040 * (i // 3), .30, .020, 90) for i in range(0)]; ship(sx - .14, -.15, 2.40, 1.1); photo(sx + .20, -.19, 2.40, .15, .19, -6, 1)
    # ---- right: wireless, keys, dictating machine, filing
    with lit('lamp'), spot('radio'): wireless(1.42, -.32, .92, .92)
    sidetable(1.42, -.32, .62, .36, .92, (.075, .032, .014), False); pile(1.40, -.34, .30, 3, 8, .26, .2); box(1.42, -.32, .28, .5, .3, .02, wx, .003); sidetable(2.28, -.44, .78, .44, .76)
    with spot('dictaphone'): dictaphone(2.34, -.46, .76)
    turn(2.02, -.50, .76, [(0, 0), (.035, 0), (.035, .10), (0, .10)], paint((.10, .045, .02), .3), 20); turn(2.02, -.50, .862, [(0, 0), (.037, 0), (.037, .03), (0, .03)], paint((.4, .32, .18), .7), 20); turn(1.99, -.36, .76, [(0, 0), (.035, 0), (.035, .13), (0, .13)], paint((.03, .06, .06), .5), 20)
    with spot('keys'): keyboard(2.26, 1.74, v['gone'])
    with lit('buzz'), spot('keylamp'): rod([(2.26, -.02, 2.70), (2.26, -.16, 2.78), (2.26, -.30, 2.72)], .010, b, 8, 12); turn(2.06, -.31, 2.705, [(0, 0), (.026, 0), (.026, .40), (0, .40)], b, 14, axis='x'); box(2.26, -.305, 2.676, .34, .02, .006, glow((1, .74, .40), 16), 0); a_ = light('AREA', (2.26, -.33, 2.66), (2.26, .0, 2.1), 15, (1, .70, .38), .4, 165, .05); a_.visible_camera = a_.visible_glossy = False; GLOW.append(((2.26, -.34, 2.62), (1, .70, .38), .30, .5, 'buzz')); lamp((2.26, -.52, 2.30), 8, (1, .68, .36), .1, .0, .1)
    framed(3.36, 2.60, .80, .58, paper(chart('chart1', 4), .75), wood((.06, .026, .012), 'x', .45), .05); framed(1.30, 2.72, .52, .40, paper(chart('chart2', 9), .75), wood((.06, .026, .012), 'x', .45), .045)
    with spot('cabinet'): filing(3.36, -.32, opened=v['open'] == 'cabinet')
    sextant(3.30, -.34, 1.75, .92, -10); [box(3.06 + .01 * i, -.95, .0 + .06 * i, .36, .28, .058, paint(((.30, .22, .11), (.25, .18, .09))[i % 2], .85), .004, 6 * i - 5) for i in range(4)]
    with spot('bin'): basket(-2.28, -.66, .15, .28, paperballs=True)
    # ---- the middle, and close to us: a visitor's chair, a telescope, and the chart table
    rg = wornrug('studyrugworn', T.rug('studyrug2', (88, 40, 22), (28, 34, 34), (162, 124, 70), seed=12), 7, .5); flat_rug(-.55, -2.62, 3.5, 1.75, rg, .014); armchair(-1.92, -3.05, 212, (.16, .055, .022), True, 1.02, .80, 4); pages(.55, -2.75, .28, 3, 9, .016)
    tb = wood((.095, .040, .017), 'x', .42); box(2.12, -4.95, .74, 1.5, .84, .05, tb, .012); [box(2.12 - .62, -4.95 + q, 0, .09, .09, .74, wz, .01) for q in (-.30, .30)]; ct = paper(chart('chart3', 15, 1100, 720), .8); g = [[(1.56 + .98 * j / 15, -5.26 + .60 * i / 9, .794 + (.05 * max(0, (.10 - j / 15) / .10) ** 1.5) + .004 * math.sin(j * .9 + i)) for j in range(16)] for i in range(10)]; sheet(g, ct, 0, 0); rolled(1.72, -4.68, .79, .50, .026, 8); rolled(2.02, -4.62, .79, .46, .022, 3)
    rod([(1.90, -5.08, .802), (2.02, -4.98, .808), (2.10, -5.10, .802)], .005, b, 7); box(1.62, -5.10, .80, .09, .06, .03, brass(.4), .006, 14); turn(2.18, -4.76, .79, [(0, 0), (.075, 0), (.08, .02), (.072, .045), (.06, .05), (0, .05)], b, 30); turn(2.18, -4.76, .842, [(0, 0), (.058, 0)], paint((.50, .44, .30), .3), 28)
    spyglass(-3.40, -2.55, 1.22, 152)
    with lit('lamp'): light('AREA', (-3.0, -3.0, 3.6), (-2.8, -.5, 1.2), 52, (1, .64, .32), 1.0); light('AREA', (3.1, -2.6, 3.8), (3.2, -.2, 1.6), 26, (1, .64, .32), .9)
    fills(92, 48); cobweb(3.98, -.02, 3.7, .6, True, seed=2); strand((-3.4, -.7, 1.5), (-3.9, -.2, 2.0), .1); wear(.6); weather(.36, .32, .3)

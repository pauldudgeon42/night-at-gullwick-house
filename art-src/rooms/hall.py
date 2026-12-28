"""The entrance hall, second dressing. Oak from floor to ceiling, a real staircase under a stained-glass window, and an open arch into the rest of the house.
   Everything leads to the front door, where the storm is trying to get in."""
from things import *
from dress import *
def staircase(x0, y0, y1, oak, dark, carpet, st=.27, ri=.172, n=8):
    """Up to the right and out of sight: carved newel, turned balusters, a runner held down with brass."""
    b = brass(.36); w = y0 - y1; cy = (y0 + y1) / 2; f = y1
    for i in range(n):
        x = x0 + st * i; z = ri * i; box(x + st / 2 + .9, cy, z, st + 1.8, w, ri - .03, oak, 0); box(x + st / 2 - .014, cy - .02, z + ri - .032, st + .045, w + .07, .034, dark, .010); box(x + st / 2 - .022, cy, z + ri, st + .03, .78, .013, carpet, .005); box(x - .024, cy, z, .013, .78, ri, carpet, .004); rod([(x - .036, cy - .42, z + .014), (x - .036, cy + .42, z + .014)], .008, b, 8)
        slab([(x + .02, z + ri - .035), (x + st - .01, z + ri - .035), (x + st - .03, z + ri - .075), (x + .15, z + ri - .10), (x + .07, z + ri - .14), (x + .025, z + ri - .13)], f - .018, .020, dark, .004)   # a carved bracket under every tread
    for k, (r, h) in enumerate(((.52, .0), )): turn(x0 + .10, f + .10, 0, [(0, 0), (.36, 0), (.36, ri - .034), (0, ri - .034)], oak, 44); turn(x0 + .10, f + .10, ri - .032, [(0, 0), (.385, 0), (.395, .017), (.385, .034), (0, .034)], dark, 44)
    top = lambda x: 1.06 + (x - x0 - .10) * ri / st
    for i in range(1, n):
        for k in (0, 1): u = x0 + st * (i + .27 + .5 * k); zt = ri * (i + 1); baluster(u, f + .06, zt, top(u) - zt - .03, oak, 1.0)
    rl = wood((.135, .055, .022), 'x', .26); P = [(x0 + .10, f + .06, 1.045), (x0 + .28, f + .06, top(x0 + .28) - .02)] + [(x0 + q, f + .06, top(x0 + q)) for q in (.6, 1.2, 1.9, 2.8)]; rod(P, .040, rl, 14, 40); rod([(a, c - .035, d - .045) for a, c, d in P], .014, rl, 8, 40)
    turn(x0 + .06, f + .06, 0, [(0, 0), (.165, 0), (.165, .20), (.135, .235), (.115, .25), (.125, .30), (.085, .36), (.100, .55), (.108, .66), (.080, .82), (.095, .86), (.080, .90), (.125, .94), (.140, .98), (.140, 1.03), (.10, 1.06), (0, 1.06)], wood((.11, .044, .018), 'z', .34), 32); [turn(x0 + .06, f + .06, q, [(.118, 0), (.124, .01), (.118, .02)], b, 28) for q in (.255, .955)]
    for i in range(3):   # the panelled side under the flight
        a, c = x0 + .72 + .56 * i, x0 + 1.20 + .56 * i; za, zc = ri * (a - x0) / st - .10, ri * (c - x0) / st - .10; hollow([(a, .10), (c, .10), (c, zc), (a, za)], [(a + .05, .15), (c - .05, .15), (c - .05, zc - .085), (a + .05, za - .02)], f - .012, .024, dark, .005)
def passage(x, w, h, oak, floor, paper_):
    """The way through to the back of the house, with somebody's lamp left on."""
    D = 4.2; a, c = x - w / 2 - .25, x + w / 2 + .25
    for X in (a, c): mesh([[X, 0, 0], [X, D, 0], [X, D, h + .3], [X, 0, h + .3]], [[0, 1, 2, 3]], paper_, uv=[(0, 0), (D, 0), (D, h + .3), (0, h + .3)])
    mesh([[a, D, 0], [c, D, 0], [c, D, h + .3], [a, D, h + .3]], [[0, 1, 2, 3]], paper_, uv=[(0, 0), (c - a, 0), (c - a, h + .3), (0, h + .3)]); mesh([[a, 0, h + .25], [c, 0, h + .25], [c, D, h + .25], [a, D, h + .25]], [[3, 2, 1, 0]], oak); mesh([[a, 0, 0], [c, 0, 0], [c, D, 0], [a, D, 0]], [[0, 1, 2, 3]], floor, uv=[(a + 4, 9.4), (c + 4, 9.4), (c + 4, 9.4 + D), (a + 4, 9.4 + D)])
    for X, s in ((a, 1), (c, -1)): box(X + s * .02, D / 2, 0, .04, D, 1.02, oak, .006); box(X + s * .035, D / 2, 1.0, .07, D, .05, oak, .008); [box(X + s * .05, 1.0 + .9 * i, 1.45, .03, .42, .52, worn('gilt', (.5, .3, .1), .45, .9), .01) for i in range(3)]; [box(X + s * .05, q, 0, .10, .12, h + .3, oak, .01) for q in (1.4, 2.8)]
    box(x, D - .03, 0, .82, .06, 2.05, oak, .01); hollow(rect(x, .06, .66, 1.9), rect(x, .12, .54, 1.78), D - .075, .03, wood((.05, .02, .01), 'z', .4), .006); ball(x + .30, D - .10, 1.0, .03, brass(.3), n=12)
    flat_rug(x, D / 2, .60, D - .3, T.rug('runner', (70, 16, 18), (26, 34, 36), (160, 120, 60), 400, 1500), .006)
    with lit('lamp'): z = h - .30; rod([(x, 1.7, z + .28), (x, 1.7, h + .25)], .008, brass(.35), 8); turn(x, 1.7, z, [(0, 0), (.06, .02), (.10, .10), (.085, .22), (.04, .28), (0, .29)], glow((1, .60, .26), 4.5), 24); lamp((x, 1.7, z - .08), 170, (1, .56, .25), .10, .30, .6); light('POINT', (x, .55, 1.95), None, 45, (1, .56, .26), .10); light('POINT', (x, D - .7, 2.2), None, 40, (1, .56, .26), .10)
def hall(v):
    world((.05, .08, .10), .50); b = brass(.36); oak, oakx = wood((.125, .052, .021), 'z', .44, 1, .5), wood((.115, .047, .019), 'x', .44, 1, .5); dark, dz = wood((.062, .026, .012), 'x', .42), wood((.062, .026, .012), 'z', .42); gilt = worn('gilt', (.55, .33, .10), .42, .9); stone = marble((.25, .23, .185), (.10, .09, .07), .50, .8, .05)
    fl = chequer((.40, .365, .29), (.018, .021, .022), .62, .30, .45, 'chequer2'); px, pw, ph = 1.70, .98, 2.86
    lite = wood((.20, .090, .036), 'x', .40, 1, .4); lite['rub'] = (.42, .24, .11); light('AREA', (-2.9, -1.7, 4.3), (-2.9, 0, 2.2), 26, (1, .70, .42), 1.6).visible_camera = False; light('AREA', (3.0, -2.4, 4.3), (3.0, -.4, 1.4), 22, (1, .70, .42), 1.4).visible_camera = False
    # walls: the back one is cut for the arch behind the coats
    for q in (-1, 1): mesh([[q * 4, -9.4, 0], [q * 4, 0, 0], [q * 4, 0, 4.6], [q * 4, -9.4, 4.6]], [[0, 1, 2, 3]], oak)
    mesh([[-4, -9.4, 0], [4, -9.4, 0], [4, 0, 0], [-4, 0, 0]], [[0, 1, 2, 3]], fl, uv=[(0, 0), (8, 0), (8, 9.4), (0, 9.4)]); mesh([[-4, -9.4, 4.6], [4, -9.4, 4.6], [4, 0, 4.6], [-4, 0, 4.6]], [[3, 2, 1, 0]], oakx)
    wallhole(-4, 4, 4.6, arch(px, 0, pw, ph, 28), oak); o1 = arch(px, 0, pw + .30, ph + .15, 28); hollow(o1, arch(px, .001, pw, ph, 28), -.045, .09, dz, .012); hollow(arch(px, 0, pw + .13, ph + .065, 28), arch(px, .001, pw - .02, ph - .01, 28), -.10, .03, oak, .008); slab([(px - .07, ph - .02), (px + .07, ph - .02), (px + .10, ph + .26), (px - .10, ph + .26)], -.09, .12, dz, .012)
    pap = paper(T.deco('oxblood', (70, 16, 20), (190, 120, 62), 'papyrus', seed=4), .8, rep=(.95, .95), tint=(.75, .72, .7)); passage(px, pw, ph, oak, fl, pap)
    panelling(-4, -1.76, .24, 1.12, 4, 1, oak, d=.036, mould=lite); panelling(-4, -1.76, 1.22, 4.42, 4, 4, oak, d=.036, mould=lite); panelling(2.36, 4, .24, 1.12, 3, 1, oak); panelling(2.36, 4, 1.22, 4.42, 3, 4, oak, d=.036, mould=lite, skip=((2.76, 3.96, 2.1, 4.4),))
    for a, c in ((-4, -1.76), (1.12, 1.18), (2.34, 4)): box((a + c) / 2, -.03, 1.12, c - a, .07, .09, dark, .012); box((a + c) / 2, -.03, 0, c - a, .07, .22, dark, .012)
    for s in (-1, 1): [box(s * 3.975, -.75 - 1.0 * i, 0, .05, .16, 4.6, dz, .01) for i in range(3)]; box(s * 3.965, -4, 1.12, .07, 8, .09, wood((.062, .026, .012), 'y', .42), .012); [box(s * 3.985, -1.25, 1.42 + 1.05 * i, .03, .66, .08, dark, .008) for i in range(3)]
    # ---- the front door, with the storm beyond its fanlight
    dx = -.32; sk = T.sky('sky2', seed=11, moon=(.5, .2)); O = lambda o: arch(dx, 0, o, 3.74 + (o - 2.2) * .5, 32)
    for o, i, dep, m in ((2.88, 2.60, .20, dz), (2.62, 2.40, .30, stone), (2.42, 2.16, .16, oak)): hollow(O(o), [(a, max(c, .001)) for a, c in O(i)], -dep / 2, dep, m, .016)
    for i in range(11): t = math.radians(12 + 15.6 * i); r1, r2, zc = 1.20, 1.31, 3.74 + .21 - 1.31; rod([(dx + r1 * math.cos(t), -.305, zc + r1 * math.sin(t)), (dx + r2 * math.cos(t), -.305, zc + r2 * math.sin(t))], .006, paint((.05, .045, .035), .9), 6)   # joints between the stones
    [box(dx + s * 1.255, -.302, .42 * j + .40, .11, .012, .012, paint((.05, .045, .035), .9), 0) for s in (-1, 1) for j in range(6)]; slab([(dx - .11, 3.70), (dx + .11, 3.70), (dx + .15, 4.05), (dx - .15, 4.05)], -.30, .14, stone, .014)
    wb = window(dx, .5, 2.06, 3.02, dark, sk, 4, 2, bright=1.45, bar=.05); box(dx, -.1, 0, 2.2, .14, .5, oak, .01); [panelling(dx + s * .86 - .24, dx + s * .86 + .24, .06, .48, 1, 1, oak, -.17) for s in (-1, 1)]; box(dx, -.15, 2.36, 2.2, .2, .12, dark, .014); box(dx, -.155, 0, 1.28, .12, 2.38, dz, .012); dr = lacquer((.022, .105, .098), .42, .35); dr['rub'] = (.16, .09, .045)
    with spot('door'):
        box(dx, -.215, .02, 1.10, .05, 2.3, dr, .008); [hollow(rect(dx + a, z, w, h), rect(dx + a, z + .05, w - .10, h - .10), -.248, .022, dr, .007) for a, z, w, h in ((-.255, .24, .44, .60), (.255, .24, .44, .60), (-.255, 1.10, .44, .38), (.255, 1.10, .44, .38), (0, 1.58, .95, .60))]; hollow(rect(dx, .06, 1.06, 2.22), rect(dx, .075, 1.03, 2.19), -.246, .010, b, .002)
        turn(dx + .46, -.29, 1.02, [(0, 0), (.036, .012), (.04, .035), (.02, .05), (.02, .07), (0, .07)], b, 24, axis='y'); rod([(dx + .075 * math.sin(a), -.285, 1.40 - .075 * math.cos(a) - .05) for a in np.linspace(.4, 5.9, 26)], .012, b, 10); ball(dx, -.275, 1.42, .034, b); box(dx, -.25, .92, .28, .02, .06, b, .004); box(dx, -.250, .03, 1.02, .012, .15, b, .003); sunburst(dx, 1.68, .36, b, -.262, 9, 14, 166, .3)
        for z in (2.02, .56): box(dx + .36, -.265, z, .34, .03, .034, iron(), .004); rod([(dx + .22, -.290, z + .017), (dx + .53, -.290, z + .017)], .011, b, 8); ball(dx + .27, -.31, z + .017, .014, b, n=8)   # bolted, and bolted again
        rod([(dx + .40 - .024 * i, -.29 - .01 * (i % 2), 1.24 - .03 * math.sin(math.pi * i / 12)) for i in range(13)], .006, steel(), 6)
    moonlight(wb, 52, (.34, .68, .88), (-.4, -4.5, 0), -.45, .16, [(-1.6, -3.6, 0), (.9, -4.8, 0)], bolt_=20)
    mat = cloth((.13, .095, .05), 'tweed'); box(dx, -.62, 0, 1.25, .56, .022, mat, .006); R = np.random.RandomState(5)
    with spot('post'): [pane(dx - .35 + .13 * i, -.66 + .1 * R.uniform(-1, 1), .026 + .003 * i, .17, .11, paper(T.path('env') if os.path.exists(T.path('env')) else T.writing('env', ['Gullwick House'], (206, 194, 160), (60, 40, 40), 340, 220, 'fell-italic', 40, 0, False), .8), R.uniform(-40, 40), 90) for i in range(5)]
    # ---- the telephone corner, under the Admiral
    with spot('admiral'), moved(0, -.036): framed(-3.46, 2.86, .80, 1.0, paper(T.portrait('admiral', 'admiral-face', shape=.8), .55, tint=(.9, .85, .75)), gilt, .10)
    sidetable(-3.05, -.62, .98, .46, .78)
    with spot('phone'): telephone(-3.10, -.66, .784)
    with spot('tubes'): tubes(-2.70, 1.70)
    with lit('buzz'), spot('tablelamp'): tablelamp(-2.72, -.62, .78, 17)
    with spot('vase'): vase(-3.42, -.60, .78, .24, seed=3)
    box(-2.92, -.78, .78, .22, .13, .035, paint((.10, .03, .03), .6), .004, 8); box(-2.90, -.78, .815, .20, .12, .03, paint((.03, .06, .07), .6), .004, -6); pane(-3.28, -.76, .786, .15, .1, paper(T.path('env'), .8), 20, 90)
    with spot('clock'): longclock(-2.10, -.5)
    with spot('fern'): turn(-2.62, -1.25, 0, [(0, 0), (.13, 0), (.17, .08), (.2, .22), (.18, .3), (.16, .3), (.15, .25), (0, .25)], b, 28); broad(-2.62, -1.25, .22, .72, 17, 4, (.045, .095, .035), .17)
    with spot('umbrella'): umbrellas(1.28, -.62)
    with spot('boots'): [rod([(-1.42 - .15 * i, -.46, .34), (-1.42 - .15 * i, -.46, .10), (-1.42 - .17 * i, -.60, .055)], [.066, .056, .046], paint((.016, .035, .028), .38), 16, 14) for i in (0, 1)]
    with spot('coats'): coatstand(1.86, -.66, v['gone'])
    with spot('barometer'): barometer(2.46, 2.44)
    # ---- the stairs, and the window that lights them
    staircase(2.22, -.10, -1.42, oak, dark, cloth((.15, .022, .024), 'wool')); wx, wz = 3.36, 2.18; hollow(rect(wx, wz - .06, 1.26, 2.2), rect(wx, wz, 1.14, 2.08), -.05, .12, dz, .014); mesh([[wx - .6, -.004, wz], [wx + .6, -.004, wz], [wx + .6, -.004, 4.3], [wx - .6, -.004, 4.3]], [[0, 1, 2, 3]], stone); box(wx, -.09, wz - .09, 1.34, .20, .06, dark, .012)
    for i, t in enumerate(('anchor', 'light', 'gull')):
        X = wx + (i - 1) * .372; H = 1.50 + (.16 if i == 1 else 0); L = lancet(X, wz + .06, .325, H); hollow([(X + (a - X) * 1.16, wz + .03 + (c - wz - .06) * 1.045) for a, c in L], L, -.04, .07, stone, .008); mesh([[a, -.012, c] for a, c in L], [list(range(len(L)))], paper(leaded('lancet-' + t, what=t, seed=i), .35, emit=.62, spec=.5), uv=[((a - X) / .325 + .5, (c - wz - .06) / 1.66) for a, c in L])
    kit.SKIES.append([(wx - .6, 0, wz), (wx + .6, 0, wz), (wx + .6, 0, 4.2), (wx - .6, 0, 4.2)]); light('AREA', (wx, -.30, 3.0), (2.4, -2.8, 0), 16, (.52, .74, .78), 1.1, 130, 1.5).visible_camera = False
    for q, w, c in ((1.90, -2.05, (1, .30, .16)), (2.16, -2.20, (.25, .75, .85)), (2.02, -2.42, (1, .75, .28)), (2.30, -2.55, (.35, .9, .6))): light('SPOT', (3.3, -.25, 3.4), (q, w, 0), 320, c, .012, 4.2, blend=.5)   # colours thrown on the marble
    with lit('bolt'): [light('SPOT', (3.3, -.25, 3.4), (q, w, 0), 420, c, .012, 4.4, blend=.4) for q, w, c in ((1.90, -2.05, (1, .30, .16)), (2.16, -2.20, (.25, .75, .85)), (2.02, -2.42, (1, .75, .28)))]
    with lit('lamp'), spot('statue'): statue(2.28, -1.36, 1.08, .62, 40)
    with spot('bags'): suitcase(3.18, -2.05, 0, .72, .24, .46, (.16, .075, .03), 6); suitcase(3.10, -2.05, .47, .58, .2, .3, (.03, .07, .07), -5); turn(3.66, -2.3, 0, [(0, 0), (.17, 0), (.17, .2), (.176, .2), (.176, .26), (0, .27)], cloth((.2, .16, .10), 'linen'), 28)
    with spot('bucket'): bucket(2.42, -2.35, 0, .13, .22)
    # ---- the rug keeps the thief's tracks
    rg = wornrug('hallrugworn', T.rug('hallrug2', (78, 18, 20), (26, 36, 38), (168, 128, 64)), 6, .42); flat_rug(-.35, -3.15, 3.0, 1.45, rg, .014)
    with spot('rug'):
        lv = v['level']; mud = dict(c=(.21, .15, .09), a=.82); prints([(-1.62, -3.48), (-1.2, -3.34), (-.62, -3.2)], toes=lv == 'up', **mud)
        if lv == 'ground': prints([(-.5, -2.95), (-.95, -2.72), (-1.5, -2.75), (-2.2, -3.05), (-3.1, -3.25)], **mud)
        elif lv == 'up': prints([(-.25, -3.06), (.7, -2.62), (1.5, -1.85), (1.90, -1.45)], toes=True, **mud)
        else: prints([(-.42, -2.9), (-.36, -2.0), (-.32, -1.0)], **mud); drops(-1.0, -3.2, .8, 60, 1); drops(-.4, -1.6, .8, 90, 2, .004)
    with spot('count'), lit('candle'): chandelier(-.20, -2.6, 2.62, v['n'])
    # ---- close to us: the arch we are standing in, its curtain, and a hall chair with a wet cape on it
    box(-2.42, -4.6, 0, .36, .40, 4.6, oak, .02); panelling(-2.56, -2.28, .5, 3.9, 1, 3, dz, -4.80); port = cloth((.105, .020, .022), 'velvet'); curtain(-2.36, -1.80, -.02, 4.3, port, -4.5, 5, .07, (.62, .34), -1, seed=4, n=90, tie=gilt)
    box(2.45, -4.6, 0, .36, .40, 4.6, oak, .02)
    fills(92, 48); puddle(-.2, -1.35, .75, .20, 3); puddle(2.45, -2.45, .36, .2, 5); CLOSE[0] or leaves(-.3, -1.4, .9, 14, 3); CLOSE[0] or leaves(1.1, -1.6, .4, 4, 4)      # from close to, these would be taken for footprints
    cobweb(-3.95, -.04, 3.76, .6, seed=1); strand((-.6, -2.6, 2.7), (-1.6, -.4, 3.5), .16); wear(.6); weather(.34, .34, .35)

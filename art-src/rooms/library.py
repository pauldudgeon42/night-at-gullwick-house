"""The library, second dressing. Warm, close and overflowing: a cream lacquered chimney breast with gilt-capped columns, ebonised cases on either side,
   a green marble hearth, and forty years of reading put down wherever it was finished. The light leads to the fire and the wreck of the Patience above it."""
from things import *
from dress import *
CASE = (.17, .20, .23)   # how far back the cases stand
def case(x0, x1, seed, zs=(1.02, 1.40, 1.76, 2.12, 2.47), top=2.84, d=.34, odd=(), y=.24, doors=3, base=.92):
    """A bookcase with cupboards below, a cornice on top, and brass along the edges."""
    e, ex = ebony('z'), ebony('x'); b = brass(.42); w = x1 - x0; cx = (x0 + x1) / 2; r = np.random.RandomState(seed)
    with moved(0, y):
        box(cx, -.012, 0, w, .02, top, paint((.014, .011, .009), .9), 0); box(cx, -d / 2 - .03, 0, w + .02, d + .10, .11, ex, .010); box(cx, -d / 2 - .02, .11, w, d + .06, base - .11, ex, .006); box(cx, -d / 2 - .04, base, w + .05, d + .13, .045, ex, .012)
        for i in range(doors):
            dw = (w - .10) / doors; X = x0 + .05 + dw * (i + .5); Y = -d - .052; hollow(rect(X, .18, dw - .03, base - .24), rect(X, .24, dw - .15, base - .36), Y, .022, ex, .006); s = -1 if i % 2 else 1; ball(X + s * (dw / 2 - .05), Y - .025, .56, .014, b, n=12)
            [rod([(X - s * (dw / 2 - .085), Y + .006, .25), (X - s * (dw / 2 - .085) + s * (dw - .17) * math.cos(t), Y + .006, .25 + (base - .39) * math.sin(t))], .0045, b, 6) for t in np.linspace(.0, math.pi / 2, 6)]
        for x in (x0 + .03, x1 - .03): box(x, -d / 2, base, .06, d, top - base, e, .006); [box(x + q, -d - .005, base + .10, .006, .010, top - base - .2, b, .002) for q in (-.012, .012)]
        box(cx, -d / 2 - .02, top, w + .04, d + .06, .05, ex, .008); box(cx, -d / 2 - .035, top + .05, w + .10, d + .10, .045, ex, .012); box(cx, -d - .062, top + .018, w + .03, .008, .012, b, .002)
        for i, z in enumerate(zs):
            box(cx, -d / 2, z - .028, w - .10, d - .02, .028, ex, .005); h = (zs[i + 1] - .028 if i + 1 < len(zs) else top) - z - .022; a = x0 + .07
            for q in sorted((q for q in odd if q[0] == i), key=lambda q: q[1]): oldbooks(a, q[1] - q[2], -d / 2 - .04, z, h, r.randint(9999), .21); a = q[1] + q[2]
            oldbooks(a, x1 - .07, -d / 2 - .04, z, h, r.randint(9999), .21)
def pilaster(x, y, h, r, stone, gilt):
    """A fluted half column with a gilt capital."""
    fluted(x, y, h, r, stone, None, .20, 12); turn(x, y, h - .50, [(0, 0), (r * 1.10, 0), (r * 1.18, .03), (r * 1.10, .06), (r * 1.12, .10), (r * 1.55, .30), (r * 1.66, .33), (r * 1.66, .37), (0, .37)], gilt, 36); [slab([(x + r * 1.05 * math.sin(t) - .024, h - .42), (x + r * 1.05 * math.sin(t) + .024, h - .42), (x + r * 1.5 * math.sin(t) + .030, h - .22), (x + r * 1.5 * math.sin(t), h - .16), (x + r * 1.5 * math.sin(t) - .030, h - .22)], y - r * 1.32 * math.cos(t), .02, gilt, .006) for t in (-1.0, -.5, 0, .5, 1.0)]
def hearth(x, w=2.0, h=1.42, seed=1):
    """Stepped green marble, a brass sunrise over the opening, and a proper fire in it."""
    g = marble((.028, .088, .068), (.26, .38, .28), .30, .9, .03); k = marble((.014, .015, .015), (.26, .24, .18), .28, 1, .02); b = brass(.36); o = 1.02; oh = .86; soot = plaster((.030, .026, .022), .95, .6, 3)
    for i in range(4):
        dd = .34 - .06 * i; ww = o + .24 + .22 * i; hh = oh + .10 + .12 * i; m = g if i % 2 == 0 else k; [box(x + s * (ww / 2 - .06), -dd / 2, 0, .13 + .02 * i, dd, hh, m, .007) for s in (-1, 1)]; box(x, -dd / 2, hh - .13, ww, dd, .13, m, .007)
    box(x, -.21, h - .02, w + .10, .44, .06, k, .012); box(x, -.23, h + .04, w + .22, .50, .035, g, .010); box(x, -.44, 0, w + .3, .98, .04, k, .014); box(x, -.01, .035, o + .1, .02, oh, soot, 0); [box(x + s * (o / 2 - .02), -.16, .04, .03, .28, oh, soot, 0) for s in (-1, 1)]
    for j in range(7):   # firebricks
        for i in range(6): box(x - o / 2 + .09 + .17 * i + (.085 if j % 2 else 0), -.03, .06 + .115 * j, .158, .03, .105, plaster(tuple(np.round(np.array((.105 + .022 * ((i * 3 + j) % 3), .045, .028)) * (1 - .10 * j) * (.55 + .16 * abs(i - 2.5)), 3)), .95, .5, 6), .006)
    [rod([(x + s * (o / 2 + .02), -.36, .04), (x + s * (o / 2 + .02), -.36, .86)], .012, b, 8) for s in (-1, 1)]; rod([(x - o / 2 - .02, -.36, .86), (x + o / 2 + .02, -.36, .86)], .012, b, 8); sunburst(x, .885, .27, b, -.37, 11, 8, 172, .3)
    i = iron((.02, .02, .022), .6); box(x, -.20, .13, .64, .24, .025, i, .004); [box(x + s * .33, -.20, .04, .03, .22, .10, i, .003) for s in (-1, 1)]; [rod([(x - .30 + .1 * q, -.33, .10), (x - .30 + .1 * q, -.345, .27 - .02 * abs(q - 3))], .009, i, 8) for q in range(7)]; [rod([(x - .34, -.33, z), (x + .34, -.33, z)], .010, i, 8) for z in (.12, .22)]
    for s in (-1, 1): turn(x + s * .40, -.40, .04, [(0, 0), (.055, 0), (.055, .015), (.02, .04), (.028, .09), (.016, .14), (.022, .22), (.036, .26), (.030, .31), (0, .33)], b, 24)   # firedogs
    R = np.random.RandomState(seed); bark = plaster((.050, .030, .020), .95, .6, 14, .6); char = plaster((.012, .010, .010), .95, .4, 9, .6); [rod([(x - .29 + .05 * q, -.26 + .05 * (q % 2), .19 + .055 * (q // 2)), (x + .27 - .03 * q, -.20 - .05 * (q % 2), .20 + .055 * (q // 2))], .040 - .004 * q, bark if q % 2 else char, 11, 9) for q in range(4)]
    ash = plaster((.26, .24, .22), .98, .4, 12); [ball(x + R.uniform(-.34, .34), -.24 + R.uniform(-.10, .08), .052, R.uniform(.02, .05), ash, (1.6, 1, .35), 10) for _ in range(22)]
    with lit('fire'):
        g1, g2 = glow((1, .20, .03), 5), glow((1, .42, .09), 10); [ball(x + (u := R.uniform(-.29, .29)), -.21 + R.uniform(-.09, .07), .165 + .035 * R.uniform() * (1 - abs(u) * 2), R.uniform(.014, .034), g1 if q % 3 else g2, (1, .8, .7), 7) for q in range(46)]
        flames(x, -.21, .19, .54, .42, 13, seed, 9); flames(x + .02, -.26, .17, .40, .27, 8, seed + 4, 13); lamp((x, -.56, .42), 84, (1, .40, .12), .22, .42, 1.0)
def library(v):
    world((.05, .08, .09), .50); st = v['state']; b = brass(.36); cream = lacquer((.47, .425, .315)); trim = lacquer((.52, .47, .35), .5, .10); ink = paint((.020, .018, .016), .5); ex = ebony('x'); wx = wood((.075, .033, .015), 'x', .45); gilt = worn('gilt', (.55, .33, .10), .42, .9)
    oak = paper(herring('herring-lib', [(.150, .072, .032), (.225, .125, .058), (.095, .044, .020), (.180, .100, .048)], .115, .575, seed=3, span=4.6), .46, rep=(1 / 4.6, 1 / 4.6), spec=.4); wetfloor(oak, .44, .25)
    olive = T.deco('bottle', (18, 58, 46), (170, 128, 62), 'arches', seed=7); back = oldwall(T.wall('libgreen', olive, .92, seed=21, damp=((3.4, 1.0, 1.3),), soot=((2.9, 3.3, .6),), cracks=2, grime=.4))
    # the shell: the cases stand in alcoves, the chimney breast comes forward
    with moved(0, .24): shell(back, oak, side=cream, ceil=cream, front=-9.7); rail(4.0, CORNICE, trim)
    mesh([[-4, -9.4, .0005], [4, -9.4, .0005], [4, .24, .0005], [-4, .24, .0005]], [[0, 1, 2, 3]], oak, uv=[(0, 0), (8, 0), (8, 9.64), (0, 9.64)]); case(-3.98, -2.48, 1, odd=((3, -3.62, .16), (1, -2.86, .15)), doors=3); case(-2.44, -1.42, 2, odd=((2, -1.70, .15), (3, -2.14, .10)), doors=2); case(2.02, 3.98, 5, odd=((2, 2.62, .17), (1, 3.52, .13), (3, 3.12, .16), (0, 2.34, .11)), doors=4)
    # ---- chimney breast
    BX, BW = -.2, 2.42
    with moved(0, -.10):
        box(BX, .17, 0, BW, .34, 4.6, cream, .012); fret(BX, 1.98, 1.96, 1.34, ink, -.008, .15); box(BX, -.012, 3.44, BW - .04, .03, .05, trim, .01); box(BX, -.012, 1.86, BW - .30, .03, .04, trim, .01)
        for s in (-1, 1): pilaster(BX + s * (BW / 2 - .10), .0, 4.05, .105, trim, gilt)
        hearth(BX)
        with spot('count'): framed(BX, 2.58, 1.54, .905, paper(T.wreck(f'wreck{v["n"]}', v['n']), .55, tint=(1.08, 1.04, .96)), gilt, .095)
        with lit('lamp'): rod([(BX, -.02, 3.19), (BX, -.22, 3.26), (BX, -.34, 3.19)], .012, b, 8, 12); turn(BX - .26, -.35, 3.17, [(0, 0), (.026, 0), (.026, .52), (0, .52)], b, 14, axis='x'); light('AREA', (BX, -.36, 3.16), (BX, -.02, 2.4), 15, (1, .72, .42), .5, 160, .05).visible_camera = False
        z = 1.495
        with lit('candle'): [candle(BX + q, -.30, z + .035, h, .020, True, 12, cup=b) for q, h in ((-.92, .20), (-.80, .12), (.93, .16))]
        with spot('mclock'): mclock(BX, -.24, z)
        turn(-.62, -.24, z, [(0, 0), (.04, 0), (.060, .06), (.032, .14), (.050, .16), (0, .16)], paint((.20, .045, .02), .25), 24); [rod([(-.62, -.24, z + .13), (-.62 + a, -.24 + .02 * i, z + .30 + .03 * (i % 2))], .0022, paint((.18, .13, .07), .9), 5, 8) for i, a in enumerate((-.09, -.04, .02, .07, .11))]; [ball(-.62 + a, -.24 + .02 * i, z + .31 + .03 * (i % 2), .020, plaster((.34, .22, .12), .95, .4, 20), (1, 1, .8), 8) for i, a in enumerate((-.09, -.04, .02, .07, .11))]
        box(.24, -.17, z, .15, .015, .21, paint((.45, .38, .26), .8), .002, 7, 9); box(.33, -.19, z, .13, .010, .16, paint((.5, .44, .32), .8), .002, -6, 11); box(.44, -.20, z, .10, .008, .13, paint((.36, .30, .20), .85), .002, 14, 12); ball(.60, -.26, z + .028, .028, brass(.45), n=16)   # letters, and a brass apple
    with spot('hearth'): firetools(1.12, -.50, v['gone'])
    with spot('bellows'): bellows(-.98, -.70)
    basket(-1.44, -.62, .19, .22, logs=True)
    # ---- things put down among the books, and on top of them
    bust(-3.62, .06, 1.02 + 1.10, .28); hourglass(-2.86, .06, 1.40, .95); oillamp(-1.70, .06, 1.76, .72); hourglass(-2.14, .06, 2.12, .9)
    with spot('owl'): owl(2.62, .04, 1.76, .29)
    turn(3.52, .06, 1.40, [(0, 0), (.075, 0), (.08, .14), (.066, .16), (0, .17)], worn('tin', (.24, .06, .04), .5, .5), 20); ship(3.12, .05, 2.12); turn(2.34, .06, 1.02, [(0, 0), (.05, 0), (.085, .08), (.045, .17), (.058, .20), (0, .20)], paint((.03, .085, .085), .22), 24)
    tz = 2.935; yacht(2.72, .03, tz, .88, -8); shelllamp(3.52, .0, tz, 13, 1.05); pile(3.12, .02, tz, 4, 12, .26, .20); [box(2.20 + .075 * i, .06, tz, .07, .22, .28 + .01 * (i % 2), paint(c, .7), .004) for i, c in enumerate(((.10, .12, .09), (.20, .05, .03), (.10, .12, .09)))]
    bust(-3.40, .04, tz, .40); pile(-2.72, .02, tz, 5, 14, .28, .21); shelllamp(-1.92, .0, tz, 11, .95); turn(-1.60, .05, tz, [(0, 0), (.07, 0), (.10, .10), (.045, .23), (.065, .27), (0, .27)], paint((.36, .33, .25), .35), 28); pile(-2.28, .02, tz, 2, 15, .30, .2)
    rod([(-3.98, -.18, 2.80), (-1.42, -.18, 2.80)], .015, b, 10); [ball(q, -.18, 2.80, .024, b, n=12) for q in (-3.9, -2.46, -1.5)]
    with spot('ladder'): ladder(-3.02, y0=-1.02, h=3.22, y1=-.20)
    # ---- the atlas on its stand
    with spot('atlas'): giantatlas(-1.86, -.66, .85, 9)
    lectern(-1.86, -.62, 9); pile(-2.46, -.72, 0, 7, 4, .30, .22); pile(-3.60, -.78, 0, 9, 6, .28, .2); openbook(-3.60, -.78, .40, .30, .21, 12, seed=2)
    # ---- the window, its curtains, and the reading table
    sk = T.sky('sky4', seed=23, moon=(.6, .25)); box(1.50, .27, 0, 1.06, .14, 4.4, cream, 0); wb = window(1.48, 1.35, .74, 2.05, trim, sk, 2, 5, bright=1.35, sill=ex, y=.16, bar=.030); moonlight(wb, 40, (.34, .70, .84), (.9, -4.0, 0), shaft=.34, land=[(.2, -2.9, 0), (1.5, -4.1, 0)], bolt_=17)
    fret(1.48, .24, .80, .92, ink, .19, .10, .012, .035); g = cloth((.024, .080, .056), 'velvet'); rod([(.90, -.02, 3.62), (2.04, -.02, 3.62)], .022, b, 12); [ball(q, -.02, 3.62, .040, b, n=14) for q in (.90, 2.04)]; [turn(.98 + .11 * i, -.02, 3.62, [(.026, -.005), (.034, 0), (.026, .005)], b, 14, axis='x') for i in range(10)]
    curtain(.95, 1.24, .02, 3.60, g, -.04, 4, .055, None, -1, seed=8, n=70); curtain(1.74, 2.01, .02, 3.60, g, -.04, 4, .055, None, 1, seed=9, n=70)
    tx, ty, tt = 1.50, -1.02, .72; m = wood((.10, .042, .018), 'z', .38); turn(tx, ty, tt - .04, [(0, 0), (.36, 0), (.37, .02), (.36, .04), (0, .04)], wood((.13, .055, .022), 'x', .36), 48); turn(tx, ty, tt - .03, [(.372, 0), (.374, .018)], b, 48); turn(tx, ty, 0, [(0, 0), (.24, 0), (.24, .03), (.18, .05), (.18, .08), (.05, .10), (.045, .5), (.12, .66), (0, .69)], m, 8, sharp=20)
    pile(tx - .20, ty + .08, tt, 3, 9, .20, .15); oillamp(tx + .16, ty + .10, tt, .95); box(tx + .02, ty - .19, tt, .22, .15, .03, paint((.12, .03, .03), .6), .004, 18)
    with spot('teatable'):
        if st == 'occupied': hourcandle(tx - .06, ty - .12, tt + .0, .085)
        if st == 'pair': hourcandle(tx - .07, ty - .10, tt, .085); hourcandle(tx + .10, ty - .16, tt + .03, .08)
        if st == 'passed': hourcandle(tx - .06, ty - .12, tt, .20)
        if st == 'unclear': teacup(tx - .05, ty - .14, tt)
        box(tx, ty - .05, tt, .52, .3, .30, None, 0).hide_render = True
    # ---- the chair somebody slept in, its lamp and its steps
    armchair(2.50, -1.22, 26, (.20, .062, .024), True, 1.14, .84, 3); plaid = cloth((.16, .055, .030), 'tweed', (.030, .055, .045), .06)
    with group((2.50, -1.22, 0), 26): blanket([(-.13, .52), (-.24, .665), (-.36, .672), (-.445, .60), (-.455, .40), (-.46, .24)], -.30, .16, plaid, seed=2); cushion(.02, .06, .47, .36, .13, .32, cloth((.30, .24, .13), 'linen'), .55, 7, .06, 0, -16)
    with lit('buzz'), spot('standlamp'): standlamp(3.04, -.74, 1.66, 30)
    with spot('steps'): steps(3.46, -.72)
    with spot('basket'): basket(2.98, -1.62, .19, .30, paperballs=True)
    [ball(q, w, .045, .045, paint((.52, .47, .36), .85), n=7) for q, w in ((2.66, -1.95), (3.32, -1.92), (3.0, -2.25))]
    # ---- the middle of the room: a rug, a stopped game, a low chair drawn up to the fire
    rg = wornrug('librugworn', T.rug('librug2', (22, 52, 42), (52, 18, 18), (158, 122, 68), seed=8), 4, .5); flat_rug(-.45, -2.55, 3.7, 1.9, rg, .014); [rod([(-.45 + s * 1.85, -3.49 + .031 * i, .008), (-.45 + s * (1.92 + .012 * math.sin(i * 2.1)), -3.49 + .031 * i + .01 * math.sin(i * 1.3), .006)], .0035, paint((.40, .34, .23), .9), 4) for s in (-1, 1) for i in range(61)]
    chesstable(-.40, -2.92, 14, .50); armchair(-1.62, -2.95, 206, (.052, .085, .062), False, .86, .84, 9); cushion(-1.50, -3.02, .47, .38, .13, .34, cloth((.24, .055, .032), 'velvet'), .5, 5, .06, 206, -18)
    openbook(-2.16, -2.55, .012, .30, .21, -24, seed=3); pile(-2.36, -2.86, .0, 3, 21, .26, .19); [box(q, w, z, .22, .16, .035, paint(c, .6), .004, a) for q, w, z, c, a in ((1.52, -2.30, 0, (.16, .03, .03), 25), (1.60, -2.34, .035, (.03, .07, .10), -12))]
    # ---- close to us: the end of the big table, and the back of a settee
    wt = wood((.085, .036, .015), 'x', .40); box(-2.02, -5.55, .70, 1.62, 1.0, .055, wt, .012); box(-2.02, -5.55, .66, 1.50, .9, .04, wt, .006); rod([(-2.80, -5.055, .728), (-1.24, -5.055, .728)], .006, b, 6)
    armillary(-1.86, -5.35, .755, .86, 23); pile(-1.52, -5.30, .755, 3, 31, .26, .19); openbook(-1.50, -5.62, .755, .32, .23, 10, seed=5)
    sf = cloth((.060, .020, .016), 'leather'); cushion(2.30, -4.75, .12, 1.50, .30, .66, sf, .34, 11, .02); cushion(1.62, -4.45, .12, .24, .86, .50, sf, .45, 12, .02); [ball(1.62 + .095 * i, -4.905, .30, .008, b, n=6) for i in range(15)]
    # ---- side walls
    for s in (-1, 1): sideframe(s, -1.55, -.35, .30, 1.02, ink); sideframe(s, -1.55, -.35, 1.30, 3.60, ink); box(s * 3.985, -1.0, 1.10, .04, 3.2, .06, trim, .01); box(s * 3.985, -1.6, 0, .05, 3.4, .20, ex, .01)
    pages(-1.05, -3.55, .30, 3, 7, .012); fills(74, 46); rubble(1.9, -.35, .14, 8, 3); cobweb(-1.44, .02, 2.80, .34, seed=3); cobweb(3.94, -.12, 3.60, .5, True, seed=4); strand((-2.4, -.10, 3.05), (-1.75, -.12, 2.96), .08); wear(.62); weather(.42, .36, .35)

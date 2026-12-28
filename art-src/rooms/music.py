"""The music room, second dressing. Plum silk and gilt, a low stage for the piano, and the morning after a party that stopped at nine o'clock.
   The empty glass case under the sunburst is what you look at first; the piano is what you look at next."""
from things import *
from dress import *
def basketwood(name, cols, S=2048, n=10, k=5, seed=0):
    """Squares of short oak strips, turned this way and that."""
    p = T.path(name); r = np.random.RandomState(seed); L = S // n; q = L // k; im = np.zeros((n * L, n * L, 3), np.float32); c = np.array(cols, np.float32); g = [T.noise(n * L, n * L, 7, seed + i, 4, a) for i, a in ((0, 9), (1, 9))]; g = [g[0], g[1].T]
    for i in range(n):
        for j in range(n):
            f = (i + j) % 2; tile = np.zeros((L, L, 3), np.float32)
            for m in range(k): t = c[r.randint(len(c))] * r.uniform(.75, 1.2); a = slice(m * q, (m + 1) * q); s = (a, slice(None)) if f == 0 else (slice(None), a); tile[s] = t; e = (slice(m * q, m * q + 2), slice(None)) if f == 0 else (slice(None), slice(m * q, m * q + 2)); tile[e] = t * .3
            tile[:3] *= .3; tile[:, :3] *= .3; y, x = i * L, j * L; im[y:y + L, x:x + L] = tile * (.62 + .7 * g[f][y:y + L, x:x + L])[..., None]
    im *= (.72 + .5 * T.noise(n * L, n * L, 420, seed + 5, 5))[..., None]; v = np.where(im <= .0031308, im * 12.92, 1.055 * np.power(np.clip(im, 1e-6, 1), 1 / 2.4) - .055); Image.fromarray((np.clip(v, 0, 1) * 255).astype(np.uint8)).save(p); return p
def swagcloth(x0, x1, z, drop, mat, y=-.34, seed=0, trim=None):
    """A looped pelmet: folds hanging between two points."""
    g = []; R, C = 22, 46
    for i in range(R):
        t = i / (R - 1); g.append([[x0 + (x1 - x0) * (j / (C - 1)), y - .05 * math.sin(t * math.pi) - .022 * math.sin(t * 23 + seed) * math.sin(math.pi * j / (C - 1)), z - .06 * t * abs(2 * j / (C - 1) - 1) - drop * t * math.sin(math.pi * j / (C - 1)) ** .85] for j in range(C)])
    sheet(g, mat, .010, 1)
    if trim: e = g[-1]; rod(e, .014, trim, 8); [rod([(p[0], p[1], p[2]), (p[0], p[1] - .004, p[2] - .055)], .0045, trim, 5) for p in e[1:-1:1]]
def tassel(x, y, z, mat): rod([(x, y, z + .22), (x, y, z)], .006, mat, 6); ball(x, y, z, .026, mat, n=12); turn(x, y, z - .16, [(.036, 0), (.030, .10), (.014, .145), (0, .15)], mat, 16)
def coupe(x, y, z, full=.6, tip=0):
    g = material('coupe', (.34, .36, .34), .06, spec=.9); P = [(0, 0), (.032, 0), (.032, .003), (.004, .008), (.0035, .085), (.012, .092), (.040, .105), (.050, .125), (.048, .135), (.044, .125), (.036, .108), (0, .098)]
    with group((x, y, z + (.030 if tip else 0)), 0, tip): turn(0, 0, 0, P, g, 22); full and turn(0, 0, .098, [(0, 0), (.036, .008), (.042, .016 * full + .008), (0, .016 * full + .008)], material('fizz', (.55, .36, .10), .1, spec=.8), 20)
def winecooler(x, y, z):
    s = worn('silver', (.55, .55, .52), .30, 1); turn(x, y, z, [(0, 0), (.07, 0), (.075, .01), (.05, .03), (.085, .07), (.105, .19), (.115, .21), (.105, .215), (.095, .19), (0, .16)], s, 32); [turn(x + q * .108, y, z + .13, [(.022, -.006), (.030, 0), (.022, .006)], s, 16, axis='x') for q in (-1, 1)]; ice = material('ice', (.45, .52, .54), .12, spec=.9); R = np.random.RandomState(2); [box(x + R.uniform(-.06, .06), y + R.uniform(-.06, .06), z + .165 + R.uniform(0, .02), .034, .034, .03, ice, .006, R.uniform(0, 90), R.uniform(-30, 30)) for _ in range(12)]
    with group((x + .02, y, z + .06), 0, 0) as e: e.rotation_euler = (math.radians(6), math.radians(16), 0); turn(0, 0, 0, [(0, 0), (.040, 0), (.041, .16), (.030, .22), (.014, .27), (.014, .33), (.017, .335), (.016, .35), (0, .35)], material('fizzbottle', (.020, .060, .030), .12, spec=.8), 24); turn(0, 0, .24, [(.0225, 0), (.0155, .03), (.0155, .095), (.018, .10), (.017, .112), (0, .113)], worn('foil', (.55, .36, .12), .4, .8), 20)
def candelabrum(x, y, h=1.42, lit_=(1, 1, 1, 0, 1)):
    b = brass(.34); turn(x, y, 0, [(0, 0), (.16, 0), (.16, .02), (.12, .05), (.04, .08), (.022, .14), (.030, .5), (.018, .55), (.018, h - .30), (.035, h - .26), (.018, h - .22), (0, h - .2)], b, 26)
    for i, (dx, dz) in enumerate(((-.26, -.10), (-.13, -.03), (0, .05), (.13, -.03), (.26, -.10))): rod([(x, y, h - .24), (x + dx * .5, y, h - .30 + abs(dx) * .2), (x + dx, y, h - .20 + dz), (x + dx, y, h - .10 + dz)], .009, b, 8, 16); candle(x + dx, y, h - .07 + dz, .13 + .03 * ((i * 2) % 3), .013, bool(lit_[i]), 11, cup=b, glow_=.24)
def giltchair(x, y, rot=0, seat=(.16, .030, .075), paper_=0):
    """A little ballroom chair, bamboo-turned, worn where hands have pulled it out."""
    g = worn('gilt', (.52, .32, .10), .42, .9); h = .90
    with group((x, y, 0), rot):
        for s in (-1, 1):
            rod([(s * .20, -.19, 0), (s * .19, -.18, .45)], [.013, .017], g, 10); rod([(s * .19, .19, 0), (s * .185, .17, .45), (s * .175, .20, .70), (s * .165, .24, h)], [.013, .017, .014, .014], g, 10, 20); [ball(s * .176, .185 + .05 * q, .62 + .22 * q, .019, g, n=10) for q in (0, 1)]; rod([(s * .195, -.18, .18), (s * .19, .18, .18)], .008, g, 8)
        box(0, 0, .43, .42, .40, .035, g, .012); cushion(0, -.01, .46, .39, .37, .07, cloth(seat, 'velvet'), .5, 1, .02); rod([(-.17, .24, h), (0, .245, h + .035), (.17, .24, h)], .016, g, 10, 14); rod([(-.175, .195, .66), (.175, .195, .66)], .010, g, 8); [rod([((i - 2) * .058, .197, .66), ((i - 2) * .054, .24, h + .02)], .0065, g, 8) for i in range(5)]; rod([(-.19, -.17, .22), (.19, -.17, .22)], .008, g, 8)
        if paper_: pane(.02, -.10, .535, .15, .20, paper(programme(), .85), 12, 88)
def programme():
    p = T.path('programme'); im = Image.new('RGB', (300, 400), (214, 200, 162)); d = ImageDraw.Draw(im); d.rectangle([14, 14, 286, 386], None, (120, 40, 44), 4); d.text((150, 70), 'Gullwick House', (70, 40, 34), font=T.font('fell', 34), anchor='mm'); d.text((150, 120), 'An Evening of Music', (70, 40, 34), font=T.font('fell', 25), anchor='mm'); [d.line([(60, 176 + 26 * i), (240 - 20 * (i % 3), 176 + 26 * i)], (120, 96, 76), 3) for i in range(7)]; im.save(p); return p
def tasselled(): return worn('goldthread', (.50, .32, .10), .7, .2)
def gallery(v):
    world((.05, .08, .11), .50); b = brass(.36); gilt = worn('gilt', (.55, .33, .10), .42, .9); ex, ez = ebony('x', (.030, .016, .020)), ebony('z', (.030, .016, .020)); silk = T.fans('plum2', (66, 26, 54), (170, 118, 70), r=128, seed=2, shade=.2); dado = lacquer((.060, .026, .044), .5, .3); dado['rub'] = (.22, .13, .10)
    old = oldwall(T.wall('plumsilk', silk, 1.30, seed=2, damp=((3.5, .8, .9),), soot=((.12, 2.9, .5), (-3.12, 2.7, .35)), ghost=(), cracks=0, grime=.34), rough=.66); oakfloor = wetfloor(paper(basketwood('basketwood', [(.120, .055, .026), (.165, .080, .038), (.090, .040, .018)], seed=2), .40, rep=(1 / 4.2, 1 / 4.2), spec=.45), .40, .30)
    shell(old, oakfloor, side=paper(silk, .75, rep=(.70, .70), tint=(.7, .7, .68))); wainscot(dado, 1.10); rail(0, SKIRT, ex); rail(1.10, DADO, gilt); panels(.30, .70, np.arange(-3.6, 3.9, .72), .6, dado, m=.045); [hollow(rect(q, .36, .50, .58), rect(q, .368, .484, .564), -.045, .010, gilt, .002) for q in np.arange(-3.6, 3.9, .72)]
    # ---- the window and its curtains
    red = cloth((.150, .018, .030), 'velvet'); gold = tasselled(); wb = window(-1.62, .42, 1.36, 3.1, lacquer((.30, .26, .20), .5), T.sky('sky', seed=3), 4, 6, bright=1.45, sill=ex, bar=.03)
    with spot('curtain'): curtain(-2.80, -1.98, .015, 3.72, red, -.24, 8, .085, (.60, .40), -1, tie=gold, seed=1, n=170); tassel(-2.42, -.42, 1.36, gold)
    with spot('curtain2'): curtain(-1.26, -.44, .015, 3.72, red, -.24, 8, .085, (.60, .40), 1, tie=gold, seed=2, n=170); tassel(-.80, -.42, 1.36, gold)
    sheerm = material('sheer', (.40, .42, .40), .9); box(-1.62, -.26, 3.74, 2.66, .26, .10, gilt, .02); [swagcloth(-2.92 + .87 * i, -2.05 + .87 * i, 3.78, .50, red, -.40, i, gold) for i in range(3)]; [tassel(q, -.46, 3.42, gold) for q in (-2.05, -1.18)]
    moonlight(wb, 82, (.34, .70, .88), (-.6, -4.2, 0), shaft=.22, land=[(-1.9, -3.2, 0), (.5, -4.4, 0)], bolt_=15)
    gm = marble((.030, .070, .058), (.16, .24, .19), .34, .9, .04); [(fluted(x, y, 4.6, r, gm, None, .22, 12), turn(x, y, 0, [(0, 0), (r * 1.5, 0), (r * 1.5, .08), (r * 1.3, .12), (r * 1.3, .18), (r * 1.1, .24), (0, .24)], gilt, 40)) for x, y, r in ((-3.72, -.28, .2), (3.76, -.28, .2), (1.02, -.10, .12))]
    with spot('horn'): gramophone(-3.02, -.62)
    for i in range(7): box(-2.56 + .012 * (i % 3), -.50 + .014 * i, .012 * i, .31, .31, .010, paint(((.10, .05, .03), (.03, .06, .07), (.16, .12, .06))[i % 3], .7), .002, 5 * i)
    # ---- the case
    with spot('case'): case(.12, -.56, v['mark'])
    with lit('lamp'):
        light('SPOT', (.12, -1.5, 4.3), (.12, -.55, 1.0), 820, (1, .74, .42), .12, 30, blend=.7); shaft([(-.06, -.9, 4.4), (.30, -.9, 4.4), (.92, -.6, .9), (-.68, -.6, .9)], a=.08)
        with spot('sun'): sunburst(.12, 2.55, .62, b, n=19); sconce(.12, 2.46, power=32, k=.9)
        light('AREA', (3.2, -4.5, 3.4), (1.8, -1, .8), 50, (1, .62, .32), 1.2)
    with lit('buzz'): sconce(-3.12, 2.35, power=30, k=.8)
    [hollow(rect(q, 1.34, w, 2.7), rect(q, 1.366, w - .052, 2.648), -.012, .022, gilt, .005) for q, w in ((1.72, 1.10), (3.02, 1.22), (.12, 1.18), (-3.22, .72))]
    with spot('sea'):
        framed(1.72, 2.55, .74, .56, paper(T.oil('pic1', T.Image.open(T.sky('sea1', 900, 700, 8, .42)).convert('RGB')), .5), gilt, .08); rod([(1.72, -.02, 2.94), (1.72, -.16, 3.0), (1.72, -.26, 2.94)], .01, b, 8, 12); turn(1.59, -.27, 2.92, [(0, 0), (.022, 0), (.022, .26), (0, .26)], b, 14, axis='x')
    with lit('lamp'): light('SPOT', (1.72, -.7, 3.4), (1.72, 0, 2.4), 24, (1, .76, .46), .1, 60); light('SPOT', (2.75, -.9, 3.6), (3.02, 0, 2.6), 14, (1, .72, .42), .1, 55)
    with spot('painting'):
        with group((3.02, 0, 2.56), 0, 0) as e: e.rotation_euler = (0, math.radians(3.2), 0); framed(0, 0, .78, 1.04, paper(T.portrait('first', 'lady-face', shape=.75), .5, tint=(.86, .8, .7)), gilt, .1)
    # ---- the stage
    H = .13; st = paper(basketwood('stagewood', [(.105, .045, .022), (.135, .060, .028)], 1024, 4, 6, 7), .30, rep=(1, 1), spec=.5); a = np.linspace(math.pi, 2 * math.pi, 60); O = [(2.55 + 1.98 * math.cos(t), -.95 + 1.62 * math.sin(t)) for t in a] + [(4, -.95), (4, 0), (.86, 0), (.60, -.95)]; O = [(min(p, 4.0), q) for p, q in O]
    mesh([[p, q, H] for p, q in O], [list(range(len(O)))], wetfloor(st, .32, .4), uv=[(p / 2.2, q / 2.2) for p, q in O]); E_ = O[:60]; [mesh([[p * 1.0, q, z] for z in (0, H) for p, q in E_], [[i, i + 1, 61 + i, 60 + i] for i in range(59)], ez, sharp=60)]; [rod([(p, q - .004, z) for p, q in E_], r, m, 8) for z, r, m in ((H - .012, .014, gilt), (.02, .016, ex))]
    with moved(0, 0, H):
        with spot('piano'): piano(2.22, -1.62, -52, 'candle')
        with spot('metronome'): metronome(2.05, -1.18, 1.02)
        stool(1.46, -2.20, .5, (.14, .030, .062))
        with spot('cello'):
            with group((1.34, -.44, 0), 0, 0, 1.16): cello(0, 0, -8, 9)
        with lit('candle'): candelabrum(3.42, -.72)
        pages(2.0, -2.35, .20, 2, 5); vase(3.10, -.98, 1.02, .30, (.36, .33, .26), True, 5)
    with spot('rope'): stanchion(-.62, -1.72); stanchion(.72, -1.72); swag((-.62, -1.72, .88), (.72, -1.72, .88), .24, cloth((.16, .015, .030), 'velvet'), .024)
    with spot('harp'): harp(-3.42, -2.0, 1.72, 16)
    palm(-3.75, -1.25, 0, 1.45, 11, 3, pot=b, c=(.05, .09, .035))
    with spot('bucket'): bucket(.84, -1.04, 0, .11, .18)
    # ---- the party that stopped at nine: glasses, programmes, chairs pushed back
    giltchair(-.30, -4.05, 172, paper_=1) if False else None; tm = wood((.07, .030, .014), 'z', .38)
    def smalltable(x, y, r=.30, h=.70): turn(x, y, 0, [(0, 0), (.17, 0), (.17, .02), (.06, .05), (.022, .10), (.022, h - .08), (.08, h - .02), (0, h - .02)], b, 28); turn(x, y, h - .02, [(0, 0), (r, 0), (r + .008, .012), (r, .024), (0, .024)], marble((.045, .040, .040), (.3, .26, .2), .25, 1.4, .02), 44)
    smalltable(-1.72, -4.35, .33); winecooler(-1.78, -4.28, .704); [coupe(q, w, .704, f, t) for q, w, f, t in ((-1.56, -4.42, .8, 0), (-1.62, -4.16, .3, 0), (-1.93, -4.48, .5, 0))]; pane(-1.66, -4.62, .707, .13, .17, paper(programme(), .85), -24, 90)
    smalltable(.28, -3.02, .24, .62) if False else None
    [giltchair(x, y, r, paper_=k) for x, y, r, k in ((.66, -5.05, 166, 1), (1.18, -5.12, 176, 0), (1.72, -5.02, 188, 1))]; giltchair(-3.02, -3.0, 118, paper_=0)
    coupe(1.62, -5.10, .545, .4) if False else None; [pane(q, w, .012, .15, .20, paper(programme(), .85), r, 90) for q, w, r in ((.42, -3.32, 24), (-.55, -2.72, -50))]; coupe(-.86, -2.62, 0, .0, 96); ribbon = cloth((.42, .27, .08), 'satin')
    R = np.random.RandomState(8); [rod([(q + .05 * math.sin(t * 9 + q) * (1 + t), w + t * .5 - .25, .006 + .010 * abs(math.sin(t * 11))) for t in np.linspace(0, 1, 22)], .006, ribbon if i % 2 else red, 5) for i, (q, w) in enumerate(((-.2, -3.4), (.95, -3.0), (-1.3, -3.0)))]
    fills(92, 54); puddle(.84, -1.10, .24, .12, 4); cobweb(-3.52, -.25, 3.76, .6, seed=1); strand((3.4, -.06, 1.95), (3.6, -.3, 1.4)); wear(.6); weather(.32, .32, .35)

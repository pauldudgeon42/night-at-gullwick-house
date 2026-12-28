"""The attic, second dressing. Everything the house has forgotten: trunks, photographs, a whole touring theatre packed flat.
   Moonlight comes through the round window onto the bath; a warm lantern and one dying star hold the edges."""
from things import *
from dress import *
from study import photo
def flat_(x, y, w, h, tex, rot=0, lean=-7):
    """A piece of painted scenery on its batten frame, leaning where it was left."""
    m = wood((.16, .11, .07), 'z', .85)
    with group((x, y, 0), rot, lean): pane(0, -.012, 0, w, h, paper(tex, .92)); [box(q, .015, 0, .05, .03, h, m, .004) for q in (-w / 2 + .025, w / 2 - .025)]; box(0, .015, h - .05, w, .03, .05, m, .004)
def scenery(name, kind, w=700, h=1000, seed=0):
    r = np.random.RandomState(seed); im = Image.new('RGB', (w, h), (44, 66, 78)); d = ImageDraw.Draw(im)
    if kind == 'sea':
        [d.rectangle([0, i * h // 12, w, (i + 1) * h // 12], tuple(int(a + (b_ - a) * i / 11) for a, b_ in zip((26, 40, 58), (150, 120, 92)))) for i in range(12)]; d.ellipse([w * .55, h * .14, w * .55 + 150, h * .14 + 150], (226, 208, 158))
        for j in range(6): y = h * (.52 + .085 * j); P = [(x, y + 26 * abs(math.sin(x / 58 + j * 1.3))) for x in range(0, w + 1, 6)]; d.polygon(P + [(w, h), (0, h)], tuple(int(a * (1 - .10 * j)) for a in (74, 120, 126)), None); d.line(P, (206, 206, 176), 6)
    else:
        d.rectangle([0, 0, w, h], (96, 40, 38)); [d.polygon([(w / 2, h * .62), (w / 2 + 1400 * math.cos(a), h * .62 - 1400 * math.sin(a)), (w / 2 + 1400 * math.cos(a + .10), h * .62 - 1400 * math.sin(a + .10))], (190, 142, 66)) for a in np.linspace(0, math.pi, 16)]; d.ellipse([w / 2 - 130, h * .62 - 130, w / 2 + 130, h * .62 + 130], (214, 172, 92)); d.rectangle([0, h * .62, w, h], (52, 34, 34)); d.text((w / 2, h * .76), 'GULLWICK', (206, 164, 90), font=T.font('fell', 92), anchor='mm'); d.text((w / 2, h * .86), 'PLAYERS', (206, 164, 90), font=T.font('fell', 92), anchor='mm')
    a = np.array(im).astype(np.float32); n = T.noise(h, w, 210, seed, 6); f = T.noise(h, w, 7, seed + 1, 3); a = a * (.66 + .6 * n)[..., None] * (.86 + .28 * f)[..., None]; bald = np.clip((T.noise(h, w, 60, seed + 4, 6) - .64) * 9, 0, .8)[..., None]; a = a * (1 - bald) + np.array((128, 108, 78)) * bald; p = T.path(name); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(p); return p
def costumerail(x, y, w=1.1, h=1.62, rot=0):
    """Old costumes on a rail: velvet, sequins, moth."""
    i = iron((.07, .068, .065), .55)
    with group((x, y, 0), rot):
        for s in (-1, 1): rod([(s * w / 2, 0, .03), (s * w / 2, 0, h)], .015, i, 9); rod([(s * w / 2, -.22, .03), (s * w / 2, .22, .03)], .015, i, 9)
        rod([(-w / 2 - .05, 0, h), (w / 2 + .05, 0, h)], .014, i, 9); C = [((.12, .03, .035), 'velvet', 1.05), ((.30, .24, .13), 'satin', 1.20), ((.035, .06, .10), 'velvet', .95), ((.055, .085, .055), 'wool', 1.12), ((.22, .11, .035), 'satin', .90), ((.10, .045, .085), 'velvet', 1.15)]
        for k, (c, kind, L) in enumerate(C): q = -w / 2 + .12 + (w - .24) * k / (len(C) - 1); n = 40; r = np.random.RandomState(k); ph = r.uniform(0, 6, 3); rows = [[(q + (.030 + .030 * min(1, t * 3) + .025 * t) * (1 + .3 * math.sin(a * 3 + ph[1])) * math.cos(a), (.06 + .15 * min(1, t * 4) ** .6 + .04 * t) * (1 + .12 * math.sin(a * 6 + ph[0])) * math.sin(a), h - .05 - L * t) for a in np.linspace(0, 2 * math.pi, n)] for t in np.linspace(0, 1, 14)]; sheet(rows, cloth(c, kind), .006, 1); rod([(q, 0, h - .05), (q, 0, h + .01), (q + .02, 0, h + .025)], .004, i, 5)
        fe = cloth((.40, .34, .26), 'knit'); rod([(-w * .12 + .05 * math.sin(t * 9), -.20 - .02 * math.cos(t * 7), h - .02 - .85 * t) for t in np.linspace(0, 1, 26)], [.030 + .010 * math.sin(k * 2.2) for k in range(26)], fe, 9)
def shipwheel(x, y, z, r=.34, rot=0, tilt=-12):
    w = wood((.17, .085, .035), 'x', .5); b = brass(.45)
    with group((x, y, z), rot, tilt): turn(0, 0, r * 1.35, [(r * .80, -.022), (r * .98, -.022), (r * .98, .022), (r * .80, .022), (r * .80, -.022)], w, 44, axis='y'); turn(0, 0, r * 1.35, [(0, -.04), (r * .20, -.04), (r * .22, 0), (r * .20, .04), (0, .04)], w, 26, axis='y'); turn(0, -.045, r * 1.35, [(0, 0), (r * .10, 0), (r * .08, -.012), (0, -.014)], b, 18, axis='y'); [rod([(r * .16 * math.cos(a), 0, r * 1.35 + r * .16 * math.sin(a)), (r * .85 * math.cos(a), 0, r * 1.35 + r * .85 * math.sin(a)), (r * 1.05 * math.cos(a), 0, r * 1.35 + r * 1.05 * math.sin(a)), (r * 1.34 * math.cos(a), 0, r * 1.35 + r * 1.34 * math.sin(a))], [.016, .014, .012, .019], w, 9) for a in np.linspace(0, 2 * math.pi, 9)[:-1] + .2]
def strongbox(x, y, z, w=.8, d=.44, h=.40, c=(.12, .075, .045), rot=0):
    """A domed sea chest with iron straps."""
    m = wood(c, 'x', .75, 1, .55, .3, .7); i = iron((.075, .068, .060), .65)
    with group((x, y, z), rot):
        box(0, 0, 0, w, d, h, m, .012); n = 14; P = [(-d / 2 + d * k / n, h + .13 * math.sin(math.pi * k / n)) for k in range(n + 1)]; slab([(-d / 2, h)] + P[1:-1] + [(d / 2, h)], 0, w, m, .008, 'yz')
        for q in (-w * .36, w * .36): box(q, 0, 0, .045, d + .014, h, i, .003); slab([(-d / 2 - .007, h)] + [(a * 1.02, c_ + .008) for a, c_ in P[1:-1]] + [(d / 2 + .007, h)], q, .045, i, .002, 'yz')
        box(0, -d / 2 - .006, h - .07, .10, .014, .12, i, .004); [rod([(s * (w / 2 + .012), -.07, h * .62), (s * (w / 2 + .045), 0, h * .50), (s * (w / 2 + .012), .07, h * .62)], .010, i, 7, 12) for s in (-1, 1)]
def attic(v):
    world((.05, .075, .115), .52); st = v['state']; tim = oldwall(T.planks('attwall2', (104, 88, 72), 8, 4.6, .19, 5, damp=((-.9, .8, 1.6), (3.3, .9, 1.4))), rough=.85, spec=.25, bump=.7); tim2 = paper(T.planks('attside2', (92, 78, 64), 8, 4.6, .19, 6), .88, rep=(1 / 4, 1 / 2.4), spec=.2, bump=.6); fl = floorboards((.125, .090, .062), .21, .55, 9, 'attfloor2', .15); [q for q in fl.node_tree.nodes if q.type == 'MAPPING'][0].inputs['Rotation'].default_value = (0, 0, math.pi / 2); attic_shell(tim, tim2, fl, tone=(.085, .058, .038))
    wb = roundwin(-.05, 2.12, .66, T.sky('sky6', 1200, 1200, seed=52, moon=(.42, .34))); moonlight(wb, 190, (.40, .68, .92), (-.3, -3.2, 0), shaft=.52, land=[(-1.35, -2.2, 0), (.65, -3.4, 0)], bolt_=7); light('SPOT', (-.05, -.25, 2.3), (-.45, -2.5, 0), 420, (.42, .68, .95), .08, 34, blend=.35).visible_camera = False
    with spot('star'): star(1.98, -.30, 2.02, .56, -8)
    with spot('easel'): easel(-2.78, -.72, v['gone'])
    with spot('mirror'): tallmirror(-1.72, -.42, rot=6)
    # ---- the players' scenery, stacked flat against the gable
    flat_(-2.30, -.10, .92, 1.55, scenery('sceneA', 'sea', seed=3), 2); flat_(.62, -.13, .74, 1.42, scenery('sceneB', 'sun', seed=5), -3); flat_(-3.10, -.10, .8, 1.25, scenery('sceneA', 'sea', seed=3), 0) if False else None
    with spot('cage'): birdcage(-3.42, -1.35, .47)
    suitcase(-3.42, -1.35, 0, .72, .34, .26, (.10, .05, .03), 8); suitcase(-3.40, -1.33, .27, .60, .32, .19, (.05, .08, .09), -4)
    with spot('masks'): mask(-1.02, -.06, 2.72, 1.0, False, (.42, .36, .24)); mask(-1.24, -.07, 2.40, .92, True, (.24, .30, .30))
    with spot('bath'): tinbath(-.52, -1.75)
    with spot('dummy'): dressdummy(1.02, -.55)
    with spot('cot'): cotbed(2.18, -1.05, st)
    bx, by = 1.22, -1.30; crate(bx, by, 0, .40, .34, .42, (.14, .095, .06), 6)
    with spot('cot'): hourcandle(bx - .02, by - .03, .435, .24 if st in ('empty', 'passed', 'unclear') else .07, .022)
    box(bx + .12, by + .06, .435, .12, .09, .03, paint((.10, .03, .03), .6), .003, 20)
    with spot('trunk'): bigtrunk(1.62, -3.42, opened=v['open'] == 'trunk')
    with spot('count'): hatboxes(3.42, -1.55, v['n'])
    with spot('horse'): rockinghorse(-2.05, -2.75, -24, .92)
    with spot('ghost'): ghostchair(3.50, -.40)
    # ---- years of it: rolled carpets, frames, a ship's wheel from the harbour play, photographs strung on a line
    [rod([(-1.05 + .13 * i, -.26, .02), (-1.12 + .15 * i, -.10, 1.10 - .16 * i)], .065, cloth(c, 'tweed'), 16) for i, c in enumerate(((.20, .05, .05), (.06, .12, .11)))]; [hollow(rect(-2.52 + .14 * i, .02, .62 - .1 * i, .80 - .14 * i), rect(-2.52 + .14 * i, .08, .50 - .1 * i, .68 - .14 * i), -.32 - .05 * i, .03, worn('gilt2', (.42, .25, .08), .55, .85, (.10, .08, .05)), .006) for i in range(2)]; costumerail(2.62, -.34, 1.0, 1.55, 4) if False else None
    costumerail(3.02, -.24, .80, 1.62, 0); shipwheel(1.62, -.24, 0, .27, 8); strongbox(-1.10, -.62, 0, .62, .38, .30, (.13, .080, .045), -6); pile(-1.16, -.62, .43, 4, 17, .24, .18); pile(-1.46, -2.05, 0, 5, 12, .28, .2); pile(.42, -.44, 0, 6, 13, .26, .2)
    a, c = np.array((.72, -.20, 2.92)), np.array((2.62, -.30, 2.62)); L = [a + (c - a) * t - np.array((0, 0, .26 * 4 * t * (1 - t) * .5)) for t in np.linspace(0, 1, 20)]; rod(L, .003, cloth((.36, .29, .17), 'tweed'), 5)
    for k, t in enumerate((3, 6, 9, 16)): q = L[t]; photo(q[0], q[1] - .012, q[2] - .17, .12, .16, -4 + 3 * (k % 3), 20 + k, paint((.44, .38, .27), .85)) if False else (box(q[0], q[1] - .006, q[2] - .150, .115, .003, .150, paint((.50, .44, .32), .85), 0, 0, 4 * (k % 2)), pane(q[0], q[1] - .012, q[2] - .138, .095, .124, paper(T.path(f'photo{k % 3}') if os.path.exists(T.path(f'photo{k % 3}')) else T.path('mosaic'), .6)), box(q[0], q[1] - .008, q[2] - .012, .010, .012, .034, wood((.3, .2, .1), 'z'), .002))
    if st == 'passed':
        with spot('cot2'): prints([(-.1, -3.4), (.9, -2.4), (1.25, -1.85)], c=(.022, .018, .015), a=.85, z=.004); prints([(1.05, -1.75), (.5, -2.3), (-.4, -3.2)], c=(.022, .018, .015), a=.85, z=.004); [turn(.80, -2.62, .003, [(0, .028), (.025, .024), (.045, .010), (.068, .005), (.08, 0)], paint((.80, .72, .54), .3), 22, .8), ball(.94, -2.68, .006, .028, paint((.80, .72, .54), .3), (1, 1, .5), 12), ball(.68, -2.54, .006, .020, paint((.80, .72, .54), .3), (1, 1, .5), 12)]
    puddle(-.35, -2.32, .5, .16, 4); puddle(.25, -1.7, .25, .12, 5)
    with spot('lantern'): stormlantern(-2.32, -1.62, 2.62 - .30, 1.15, True, 72)
    # ---- close to us: a chest of photographs, open, and a chair under a dust sheet
    strongbox(-1.86, -4.75, 0, .92, .56, .36, (.105, .062, .035), 14)
    openbook(-1.78, -4.92, .535, .42, .30, 12, 6, (.06, .10, .10), 1) if False else None; ab = paint((.045, .038, .035), .8); [box(-1.92 + .26 * k, -4.86 + .03 * k, .50 + .012 * k, .24, .30, .012, ab, .002, 10 + 8 * k) for k in (0, 1)]; [pane(q, w, .518 + .012 * (i > 1), .085, .11, paper(T.path(f'photo{i % 3}') if os.path.exists(T.path(f'photo{i % 3}')) else T.path('mosaic'), .5), 10 + 4 * i, 90) for i, (q, w) in enumerate(((-1.96, -4.94), (-1.88, -4.80), (-1.68, -4.92)))]
    fills(82, 62, at=(-1.5, -7.0, 3.4)); light('AREA', (0, -.8, 3.6), (0, -3, 0), 20, (.42, .60, .85), 1.6).visible_camera = False; light('AREA', (2.6, -3.4, 2.9), (2.4, -.6, .8), 24, (1, .66, .36), .9).visible_camera = False
    for i, (x, y, z, s, f) in enumerate(((-3.98, -.1, 1.55, .7, False), (3.98, -.1, 1.55, .5, True), (.78, -.14, 3.18, .42, False), (-2.12, -.40, 1.9, .24, True))): cobweb(x, y, z, s, f, seed=i % 5)
    strand((-2.3, -1.6, 3.2), (-1.0, -1.45, 3.2), .18); strand((-.6, -.2, 3.1), (.7, -.2, 3.0), .25); wear(.55); weather(.55, .36, .25, (.24, .215, .18))

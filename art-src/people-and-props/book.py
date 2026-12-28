"""The loose things in Tess's notebook: a pin, a paper clip, a magpie's feather, a pressed flower and a pencil. Photographed like the clues, but saved with the interface."""
from props import *
RED_ = (.46, .02, .03)
@prop('nb_pin', 24, 0)
def _():
    with group((0, 0, .34), -62, 38): turn(0, 0, 0, [(.001, .34), (.12, .335), (.155, .30), (.15, .26), (.10, .22), (.092, .10), (.13, .03), (.19, .01), (.195, -.03), (.001, -.035)], paint(RED_, .24, .8), 48); rod([(0, 0, -.03), (0, 0, -.46)], [.022, .006], silver(), 10)
@prop('nb_brasspin', 24, 0)
def _():
    with group((0, 0, .34), -62, 38): turn(0, 0, 0, [(.001, .34), (.12, .335), (.155, .30), (.15, .26), (.10, .22), (.092, .10), (.13, .03), (.19, .01), (.195, -.03), (.001, -.035)], brass(.22, (.80, .52, .18)), 48); rod([(0, 0, -.03), (0, 0, -.46)], [.022, .006], silver(), 10)
@prop('nb_clip', 78, 0)
def _():
    def loop(w, y0, y1, n=14): return [(-w, y0)], [(w * math.cos(t), y1 + w * math.sin(t)) for t in np.linspace(math.pi, 0, n)]
    P = [(.10, -.34)] + [(.10, y) for y in np.linspace(-.3, .30, 8)] + [(.0 + .10 * math.cos(t), .30 + .10 * math.sin(t)) for t in np.linspace(0, math.pi, 12)][1:] + [(-.10, y) for y in np.linspace(.26, -.42, 10)] + [(.035 + .135 * math.cos(t), -.42 + .135 * math.sin(t)) for t in np.linspace(math.pi, 2 * math.pi, 14)][1:] + [(.17, y) for y in np.linspace(-.38, .36, 10)] + [(.0 + .17 * math.cos(t), .38 + .17 * math.sin(t)) for t in np.linspace(0, math.pi, 16)][1:] + [(-.17, y) for y in np.linspace(.34, -.20, 8)]
    rod([(x, y, .02 + .012 * math.sin(i * .2)) for i, (x, y) in enumerate(P)], .018, brass(.22, (.78, .52, .20)), 10)
@prop('nb_feather', 60, -8)
def _(): feather(0, 0, .02, 1.0, -34, 0, w=.34)
@prop('nb_flower', 66, 0)
def _():
    """Sea pink, the flower that grows on the cliffs, pressed flat."""
    r = np.random.RandomState(4); st, pk1, pk2 = flat((.16, .19, .08), .8), flat((.52, .20, .26), .75), flat((.36, .12, .18), .75)
    for x0, bend, H, k in ((0, .10, .95, 1.0), (.03, -.24, .74, .82), (-.03, .32, .58, .66)):
        S = [(x0 + bend * (q ** 1.6), H * q, .01) for q in np.linspace(0, 1, 16)]; rod(S, .011, st, 8); cx, cy = S[-1][:2]
        for i in range(34): t, q = r.uniform(-.5, math.pi + .5), r.uniform(.02, .15) * k; X, Y = cx + q * math.cos(t), cy + q * math.sin(t) * .85; a = t + r.uniform(-.4, .4); L, W = .075 * k, .034 * k; u, v = np.array((math.cos(a), math.sin(a))), np.array((-math.sin(a), math.cos(a))); p = [np.array((X, Y)) + u * L * c + v * W * s for c, s in ((0, -.2), (.5, -1), (.95, -.7), (.85, 0), (.95, .7), (.5, 1), (0, .2))]; mesh([(x, y, .02 + i * .0012) for x, y in p], [list(range(7))], pk1 if r.rand() < .6 else pk2, solid=.002)
    for i in range(9): t = math.radians(r.uniform(-76, 76)); L = r.uniform(.24, .44); P = [(L * q * math.sin(t), L * q * math.cos(t) - .02, .012 + i * .001) for q in np.linspace(0, 1, 8)]; rod(P, [.010, .003], st, 6)
@prop('nb_pencil', 70, 0)
def _():
    y = paint((.72, .40, .04), .3, .6); turn(0, 0, 0, [(.001, 0), (.034, 0), (.034, 1.0), (.001, 1.0)], y, 6, axis='x', sharp=20); turn(1.0, 0, 0, [(.034, 0), (.009, .10), (.001, .10)], flat((.66, .44, .22), .7), 18, axis='x'); turn(1.095, 0, 0, [(.0095, 0), (.001, .03)], flat((.03, .03, .035), .4), 12, axis='x'); turn(-.07, 0, 0, [(.001, 0), (.036, 0), (.036, .08), (.001, .08)], brass(.25), 24, axis='x'); turn(-.15, 0, 0, [(.001, 0), (.028, .004), (.033, .02), (.033, .08)], flat((.62, .22, .20), .8), 24, axis='x')

"""Where Tess lays things out to look at them: her own green blotter with a ruler and tweezers, and, for anything of the Magpie's, a cold blue cloth with feathers at the edge."""
from kit import *; import tex as T, cv2
from PIL import Image, ImageDraw
from drawer import walnut
def felt(name, c, seed, nap=.34):
    W, H = 2000, 1300; n, m, f = T.noise(H, W, 380, seed, 5), T.noise(H, W, 40, seed + 1, 4), T.noise(H, W, 5, seed + 2, 2); a = np.array(c) * (.66 + .55 * n)[..., None] * (.92 + .16 * m)[..., None] * (1 - nap / 2 + nap * f)[..., None]; return paper(T.keep(name, Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))), .95, spec=.08, bump=.7)
def ruler():
    W, H = 2200, 200; n = T.noise(H, W, 60, 5, 5); im = Image.fromarray(np.clip(np.array((196, 142, 62)) * (.74 + .5 * n)[..., None], 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); f = T.font('fell', 58)
    for i in range(0, 121): x = 40 + i * 17.6; d.line([(x, H), (x, H - (78 if i % 10 == 0 else 56 if i % 5 == 0 else 38))], (48, 28, 12), 4); i % 10 == 0 and i and i < 120 and d.text((x, 62), str(i // 10), (48, 28, 12), font=f, anchor='mm')
    return paper(T.keep('ruler', im), .32, metal=.85)
def quill(x, z, L, rot, y=-.10):
    """One of the bird's own feathers."""
    p = T.path('trayfeather'); im = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'ui', 'nb-feather.webp')).convert('RGBA'); im.save(p); w = L * im.width / im.height; a = math.radians(rot); R = lambda u, v: (x + u * math.cos(a) - v * math.sin(a), y - .06 * abs(v) / L, z + u * math.sin(a) + v * math.cos(a)); mesh([R(-w / 2, -L / 2), R(w / 2, -L / 2), R(w / 2, L / 2), R(-w / 2, L / 2)], [[0, 1, 2, 3]], paper(p, .5, spec=.4, alpha=True), uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
def mine():
    b = brass(.26); slab(rect(0, -12, 34, 24), .30, .4, walnut(), .02); slab(rect(0, -5.1, 19.0, 10.2), .02, .12, paint((.02, .05, .04)), .05); pane(0, -.045, -5.1, 19.0, 10.2, felt('trayfelt', (27, 52, 43), 4)); [slab(rect(s * 9.32, z, .55, .55), -.06, .10, b, .03) for s in (-1, 1) for z in (-4.95, 4.55)]
    q = 1.0; slab(rect(-3.2, 4.45, 9.4, .82), -.10, .08, b, .02); pane(-3.2, -.15, 4.45, 9.36, .80, ruler()); s8 = steel(); [rod([(7.0 + k * .06, -.16, -4.4), (7.1 + k * .16, -.20, -2.6), (7.28 + k * .03, -.14, -.9), (7.30, -.12, -.55)], [.05, .10, .07, .02], s8, 10) for k in (-1, 1)]
def theirs():
    b = brass(.34, (.45, .31, .13)); slab(rect(0, -12, 34, 24), .30, .4, paint((.012, .018, .026), .5), .02); pane(0, -.045, -5.6, 21, 11.2, felt('trayvelvet', (20, 38, 48), 14, .5)); hollow(rect(0, -5.2, 20.4, 10.4), rect(0, -4.95, 19.9, 9.9), -.10, .16, b, .03); [quill(*q) for q in ((-8.6, 3.0, 4.6, 32), (8.7, -3.1, 4.4, -150), (7.9, 3.9, 2.6, 78), (-9.0, -3.9, 2.4, -64))]
L1 = dict(key=2.2, warm=(1, .80, .56), at=(-3.4, -5.0, 4.6), cool=.42, k=.8); L2 = dict(key=1.5, warm=(.86, .86, .90), at=(-3.4, -5.0, 4.6), cool=.9, k=.8)
TRAY = dict(mine=dict(make=mine, box=(-960, -540, 1920, 1080), light=L1, k=1), theirs=dict(make=theirs, box=(-960, -540, 1920, 1080), light=L2, k=1))

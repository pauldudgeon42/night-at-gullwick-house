"""Screws and engraved plates, for the puzzles and for the rooms they stand in."""
from kit import *; import tex as T, numpy as np, cv2
def screw(x, y, z, r=.075, m=None, rot=20, axis='y'):
    """A slotted screw head, facing us."""
    m = m or brass(.34); turn(x, y, z, [(r, 0), (r, -r * .25), (r * .82, -r * .52), (0, -r * .60)], m, 24, axis='y'); a = math.radians(rot); q = np.array((math.cos(a), math.sin(a))) * r * .74; n = np.array((-q[1], q[0])) * .16; slab([(x + q[0] + n[0], z + q[1] + n[1]), (x - q[0] + n[0], z - q[1] + n[1]), (x - q[0] - n[0], z - q[1] - n[1]), (x + q[0] - n[0], z + q[1] - n[1])], y - r * .58, r * .10, paint((.02, .014, .008), .7), 0)
def plate(text, w, h, name, size=None, bg=(176, 136, 58), ink=(34, 20, 8), f='fell'):
    """Engraved brass."""
    from PIL import Image, ImageDraw, ImageFilter
    W, H = round(w * 260), round(h * 260); r = np.random.RandomState(len(text)); a = np.zeros((H, W, 3), np.float32) + np.array(bg, np.float32); a *= (1 + .10 * cv2.GaussianBlur(r.normal(size=(H, W)).astype(np.float32), (0, 0), sigmaX=30, sigmaY=.8) * 3)[..., None]; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); L = text.split('\n'); s = size or int(H / len(L) * .58)
    for i, t in enumerate(L): q = (W / 2, H * (i + .5) / len(L)); d.text((q[0] + 1, q[1] + 2), t, (236, 200, 120), font=T.font(f, s), anchor='mm'); d.text(q, t, ink, font=T.font(f, s), anchor='mm')
    d.rectangle([7, 7, W - 8, H - 8], outline=ink, width=3); p = T.path(name); im.save(p); return paper(p, .34, metal=.85, spec=.5)

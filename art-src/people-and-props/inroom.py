"""Stands a guest in the real 3D set and photographs them there, so the room's own lamps, moonlight and reflected light
   fall on them, and their shadow falls on the room's own floor.
   inroom.py ROOM NAME[@x,y] [NAME[@x,y] ...] [s=64] [k=1]      everybody in one picture
   inroom.py ROOM each NAME NAME ... [s=64] [k=1]               one picture each; the room is only built once
        needs GULLWICK_ART, with the finished room in out/fin
   Leaves out/inroom/ROOM-NAME.png: a clear picture holding the guest and their shadow, to be laid over the room."""
import sys, os, re, json, math, time; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..', 'rooms'), H]
import roomshot as R, develop as DV, kit, stage; from roomshot import *; import human as PP; from people2 import CAST; import numpy as np, cv2
OUT = os.environ['GULLWICK_ART'] + '/out/inroom/'; os.makedirs(OUT, exist_ok=True)
STAND = {m[0]: tuple(map(float, m[1:])) for m in re.findall(r"(\w+): \[(\d+), (\d+), (\d+)\]", re.search(r'const STAND = \{(.*?)\};', open(H + '/../../js/data.js').read(), re.S)[1])}
BOX = (.60, 1.12, 1.20, 1.24)       # the picture, in guest heights: left of the feet, above the feet, width, height. js/art.js lays it out the same way
# a small lamp of the guest's own, as a film crew would hold: which side the room's warm light comes from, and how strong
KEY = dict(hall=(1, 1.), gallery=(1, 1.), kitchen=(-1, 1.), library=(-1, 1.), study=(-1, .9), attic=(1, 1.), conservatory=(-1, .9), boathouse=(-1, 1.))
EXPOSE = dict()
DRAWN = ('boathouse',)       # rooms whose floor differs from night to night (puddles, a dry patch): only the shadow is laid down, never a piece of this floor
def place(name, x, y, h):
    """Build a puppet and set its feet on the floor at a spot on the page."""
    old = set(bpy.data.objects); PP.FINE[0] = 1. if K >= .9 else 1.5; CAST[name](); new = [o for o in bpy.data.objects if o not in old]; g = ground(x, y); s = h * (g[1] - CY) / F / 1.44; e = bpy.data.objects.new('stand', None); bpy.context.scene.collection.objects.link(e); e.location = g; e.scale = (s,) * 3; e.rotation_euler = (0, 0, math.atan2(g[0], g[1] - CY) * -.7)
    c = bpy.data.collections.new('cast-' + name); bpy.context.scene.collection.children.link(c)
    for o in new: o.parent = e; o.lightgroup = 'base'; c.objects.link(o)
    return new, g, s, c
def follow(room, g, s, c):
    side, k = KEY[room]; at = lambda x, y, z: (g[0] + x * s, g[1] + y * s, z * s); to = at(0, 0, 1.0)
    for p, w, col, size in ((at(side * 1.3, -1.9, 1.9), 17 * k, (1, .70, .40), .5), (at(-side * 1.5, .9, 1.7), 30, (.38, .66, 1), .5), (at(-side * .9, -2.4, 1.1), 3, (.52, .74, .95), 1.2)):
        o = stage.light('AREA', p, to, w * s * s, col, size * s); o.lightgroup = 'base'; o.light_linking.receiver_collection = c
def build(room): fresh(); kit.reset(); kit.clear(); mats._img.clear(); ROOMS[room](V()); eye()
def each(room, names, smp=64, k=1.):
    build(room); keep = set(bpy.data.objects); coll = set(bpy.data.collections)
    for n in names:
        run(room, [n], smp, k, False)
        for o in set(bpy.data.objects) - keep: bpy.data.objects.remove(o)
        for c in set(bpy.data.collections) - coll: bpy.data.collections.remove(c)
        for o in keep: o.is_holdout = False
        bpy.ops.outliner.orphans_purge(do_recursive=True)
def run(room, who, smp=64, k=1., fresh_=True):
    global K; K = k; t = time.time(); fresh_ and build(room); s = sc = bpy.context.scene; setobj = [o for o in bpy.data.objects if o.type not in ('CAMERA', 'LIGHT', 'EMPTY')]; new = []; X, Y, HH = STAND[room]; spots = []
    for q in who: n, _, at = q.partition('@'); x, y = map(float, at.split(',')) if at else (X, Y); h = HH * (y - kit.HY) / (Y - kit.HY); o, g, sz, c = place(n, x, y, h); follow(room, g, sz, c); new += o; spots.append((x, y, h))
    x0 = min(x - BOX[0] * h for x, y, h in spots); x1 = max(x + (BOX[2] - BOX[0]) * h for x, y, h in spots); y0 = min(y - BOX[1] * h for x, y, h in spots); y1 = max(y + (BOX[3] - BOX[1]) * h for x, y, h in spots); a, b, c_, d = max(0, x0), max(0, y0), min(1600, x1), min(900, y1); a, b, c_, d = [round(v * 1.2) / 1.2 for v in (a, b, c_, d)]
    s.render.use_border = s.render.use_crop_to_border = True; s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = a / 1600, c_ / 1600, 1 - d / 900, 1 - b / 900; o = OUT + f'{room}-' + '-'.join(q.split('@')[0] for q in who); f = lambda P: [view(p) for p in P]; W, Hh = int(1920 * k), int(1080 * k)
    R.photograph(o + '.exr', W, Hh, smp); info = dict(boxes={}, groups=GROUPS, shafts=[(f(q), c, al, g) for q, c, al, g in SHAFTS], sheen=[(f(q), c, al, 'base') for q, c, al in SHEEN], glow=[(view(p), F / (p[1] - CY), c, g, r, q) for p, c, g, r, q in GLOW], skies=[f(q) for q in SKIES], crop=(a, b, c_ - a, d - b)); json.dump(info, open(o + '.json', 'w')); json.dump([(x0, y0, x1, y1), (a, b), spots], open(o + '-w.json', 'w'))
    # a second, quick picture gives a clean outline of the guest, loose fibres and all, with a hole wherever the furniture stands in front
    for q in setobj: q.is_holdout = True
    stage.render(o + '-a.exr', W, Hh, 24, True, 1, denoise=False); print('INROOM', room, who, round(time.time() - t, 1), flush=True); develop(room, o, k, (x0, y0, x1, y1), (a, b), spots); print('READY', o, round(time.time() - t, 1), flush=True)
def empty(room, got, S):
    """The same window of the finished room, exactly as the game stacks it."""
    from PIL import Image; G = H + '/../../img/rooms/'; L = json.loads(re.search(r'  %s: (\{.*\})' % room, open(H + '/../../js/rooms.js').read())[1])['layers']; a = None
    for l in L:
        if l != 'bolt': q = np.asarray(Image.open(f'{G}{room}-{l}.webp').convert('RGB').resize((int(1600 * S.px), int(900 * S.px)), 3), np.float32) / 255; a = q if a is None else 1 - (1 - a) * (1 - q)
    X, Y = round(got[0] * S.px), round(got[1] * S.px); return a[Y:Y + S.H, X:X + S.W]
def develop(room, o, k, want, got, feet=()):
    px = 1.2 * k; S = DV.Shot(o, k); al = [c.pixels for p in DV.OpenEXR.File(o + '-a.exr').parts for n, c in p.channels.items() if n.endswith('Combined')][0][..., 3].astype(np.float32)[:S.H, :S.W]; gs = [g for g in S.info['groups'] if g != 'bolt']; B = lambda v, r: cv2.GaussianBlur(v, (0, 0), r * px)
    room_ = S.picture(gs); E = empty(room, got, S); yy, xx = np.mgrid[0:S.H, 0:S.W].astype(np.float32); gx, gy = xx / px + got[0], yy / px + got[1]
    # the guest: sharper than the set behind, clear of the light shafts, a little darker towards the floor, with the deep tones cooled like the room's
    S.soft = S.soft * .2; S.dip = S.dip * .5; ov = S.overlay; S.overlay = lambda g: ov(g) * .28; low = np.zeros_like(al)
    for x, y, h in feet: low = np.maximum(low, np.clip(1 - np.abs(gx - x) / (.42 * h), 0, 1) ** .3 * np.clip((gy - (y - .62 * h)) / (.62 * h), 0, 1) ** 1.6)
    for g in gs: S.g[g] = S.g[g] * (1 - .42 * low[..., None])
    S.dif = S.dif * .45; im = S.picture(gs, EXPOSE.get(room, .92)); L = DV.lum(im)[..., None]; im = np.clip(L + (im - L) * 1.05, 0, 1)
    # the floor: the real photograph wherever the guest changed it, by shadow or by reflection, and a dark line where the soles meet the boards
    d = np.abs(np.stack([B(room_[..., i] - E[..., i], 3.2) for i in range(3)], -1)).max(-1); ch = DV.smooth(.030, .105, d); near = np.zeros_like(al)
    for x, y, h in feet: near = np.maximum(near, np.clip(1.5 - np.hypot((gx - x) / (.52 * h), (gy - y) / (.50 * h)), 0, 1) * (gy > y - .34 * h))
    edge = np.clip(np.minimum(np.minimum(xx + 1e3 * (got[0] <= 0), S.W - xx), yy) / (26 * px), 0, 1); ch = B(ch, 1.2) * np.clip(near * 1.6, 0, 1) * edge * (room not in DRAWN)
    foot = np.zeros_like(al)
    for x, y, h in feet: foot = np.maximum(foot, al * (gy > y - .055 * h) * (np.abs(gx - x) < .4 * h))
    m = np.float32([[1, 0, 0], [0, 1, 4 * px]]); f2 = cv2.warpAffine(foot, m, (S.W, S.H)); pool = np.clip(np.maximum(np.maximum(B(f2, 3) * 1.3, B(f2, 9) * 1.45), B(f2, 20) * 1.5), 0, 1) * .80
    # the shadow thrown by the guest's lamp: their outline laid down on the floor, behind them and to the other side, softer the further it goes
    cast = np.zeros_like(al); side = KEY[room][0]
    for x, y, h in feet:
        one = al * (np.abs(gx - x) < .45 * h) * (gy > y - 1.1 * h); fy, fx = (y - got[1]) * px, (x - got[0]) * px; q, r = -side * .62, .19; M = np.float32([[1, -q, q * fy], [0, r, fy * (1 - r)]]); w = cv2.warpAffine(one, M, (S.W, S.H)); far = np.clip((y - gy) / (r * h), 0, 1); w = B(w, 3) * np.clip(1 - far * 2.2, 0, 1) + B(w, 9) * np.clip(np.minimum(far * 2.2, 2 - far * 2), 0, 1) + B(w, 16) * np.clip(far * 2 - 1, 0, 1); cast = np.maximum(cast, w * (.84 - .44 * far))
    foot = 1 - (1 - pool) * (1 - np.clip(cast, 0, 1) * edge)
    fa = 1 - (1 - ch) * (1 - foot); fl = room_ * (ch * (1 - foot))[..., None] + np.array((.012, .022, .028)) * foot[..., None]; A = al + (1 - al) * fa; col = (im * al[..., None] + fl * (1 - al)[..., None]) / np.maximum(A, 1e-4)[..., None]
    W, H_ = round((want[2] - want[0]) * px), round((want[3] - want[1]) * px); out = np.zeros((H_ + 4, W + 4, 4), np.float32); ox, oy = round((got[0] - want[0]) * px), round((got[1] - want[1]) * px); p = np.dstack([col, A])[:H_ + 4 - oy, :W + 4 - ox]; out[oy:oy + p.shape[0], ox:ox + p.shape[1]] = p; out = out[:H_, :W]; DV.save(o + '.png', out[..., :3], out[..., 3])
if __name__ == '__main__':
    if 'develop' in sys.argv:       # only the darkroom work again, for photographs already taken
        for q in sorted(os.listdir(OUT)):
            if q.endswith('-w.json') and os.path.exists(OUT + q[:-7] + '-a.exr') and (len(sys.argv) < 3 or q[:-7] in sys.argv): w, g, sp = json.load(open(OUT + q)); develop(q.split('-')[0], OUT + q[:-7], 1., w, g, sp); print('DEVELOPED', q[:-7], flush=True)
        sys.exit()
    a = [q for q in sys.argv[1:] if '=' not in q]; v = dict(q.split('=') for q in sys.argv[1:] if '=' in q); (each if a[1] == 'each' else run)(a[0], a[2:] if a[1] == 'each' else a[1:], int(v.get('s', 64)), float(v.get('k', 1)))

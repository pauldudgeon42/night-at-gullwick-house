"""Evidence you can pick up: the same clue models as props*.py, photographed large, and again from either side so they can be turned in the hand.
   evidence.py [NAME ...] [s=40]      leaves out/evidence/NAME.png and NAME-0.png to NAME-6.png; needs GULLWICK_ART
   evidence.py export [NAME ...]    packs them into img/evidence: NAME.webp, and the six turns side by side in NAME-turn.webp"""
import sys, os, time, fnmatch; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import props, props1, props2, props3, props4  # noqa: they fill PROPS
from props import *; import pk; props.CLOSE[0] = True
OUT = T.HERE + '/out/evidence/'; os.makedirs(OUT, exist_ok=True)
TURN = ['hair_*', 'height_*', 'hand_*', 'shoes_*', 'scent_*', 'glove_*', 'timer_*', 'fate_*']; FLAT = ['topic_*', 'wedge_*']; STEPS = (-42, -28, -14, 0, 14, 28, 42)
def shot(name, size, smp, out, daz=0, elev=None, frame=None, grow=1.):
    """One photograph. frame keeps the camera at the same distance while the thing turns, so it doesn't swell and shrink."""
    f, e, az, roll, k = PROPS[name]; fresh(); reset(); FOCUS.clear(); pk._group.clear(); forget_images(); pk.clear(); extra = f(); setup(e if elev is None else elev, az + daz, roll, k); cam = bpy.context.scene.camera
    cam.data.ortho_scale = frame or cam.data.ortho_scale * grow
    bpy.context.scene.cycles.volume_bounces = 0; render(out + '.exr', size, size, smp, bounces=5); img, a = Fin.finish(out + '.exr', amount=.62, per=1.0, width=2, expose=1.12, sat=1.16, paint=False, bare=True)
    if extra: img, a = extra(img, a)
    Fin.save(out + '.png', img, a); os.remove(out + '.exr'); return cam.data.ortho_scale
def export(names):
    from PIL import Image; to = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'evidence'); os.makedirs(to, exist_ok=True)
    for n in names:
        if not os.path.exists(f'{OUT}{n}.png'): print('NOT YET', n); continue
        Image.open(f'{OUT}{n}.png').save(f'{to}/{n}.webp', quality=84, method=5); F = [f'{OUT}{n}-{i}.png' for i, d in enumerate(STEPS) if d]
        if all(map(os.path.exists, F)): m = Image.new('RGBA', (1920, 1280)); [m.paste(Image.open(f).convert('RGBA'), (i % 3 * 640, i // 3 * 640)) for i, f in enumerate(F)]; m.save(f'{to}/{n}-turn.webp', quality=80, method=5)
if __name__ == '__main__' and sys.argv[1:2] == ['export']: export([q.replace(' ', '-') for q in sys.argv[2:]] or [n.replace(' ', '-') for n in PROPS if any(fnmatch.fnmatch(n, q) for q in TURN + FLAT)])
elif __name__ == '__main__':
    a = [q for q in sys.argv[1:] if '=' not in q]; v = dict(q.split('=') for q in sys.argv[1:] if '=' in q); smp = int(v.get('s', 40)); only = [int(q) for q in v['only'].split(',')] if 'only' in v else None; hit = lambda n, L: any(fnmatch.fnmatch(n, q) for q in L)
    for n in [n for n in PROPS if hit(n, TURN + FLAT) and (not a or hit(n, a))]:
        t = time.time(); o = OUT + n.replace(' ', '-')
        if only:      # a quick look at chosen turns, small
            for i in only: shot(n, 360, 5, f'{OUT}look-{n.replace(" ", "-")}-{i}', STEPS[i], 78 if hit(n, FLAT) else None, grow=1.1)
            print('LOOKED', n, flush=True); continue
        if hit(n, FLAT): shot(n, 1200, smp, o, elev=78); print('TAKEN', n, round(time.time() - t, 1), flush=True); continue
        big = shot(n, 1200, smp, o, grow=1.10)
        for i, d in enumerate(STEPS):
            if d: shot(n, 640, max(8, smp * 3 // 4), f'{o}-{i}', d, frame=big)
        print('TAKEN', n, round(time.time() - t, 1), flush=True)

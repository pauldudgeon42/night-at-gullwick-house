import sys, os, time, traceback; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import human as PP; from people2 import CAST; from stage import *; import cv2
from PIL import Image
OUT = os.path.join(os.environ.get('GULLWICK_ART') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'out', 'people'); os.makedirs(OUT, exist_ok=True)
TALL, MID = 1.50, .69     # the frame: 1.5 units high, with the floor just inside it
EYE = 1.295     # the camera stands where the room camera stands, so shoes and hems are seen from the same height as the floor
def lights():
    world((.10, .14, .20), .55); light('AREA', (-1.5, -2.2, 2.1), (0, 0, .75), 46, (1, .72, .42), .55); light('AREA', (1.7, 1.1, 1.8), (0, 0, .85), 62, (.36, .66, 1.0), .7); light('AREA', (-1.0, 1.5, 1.9), (0, 0, .95), 14, (1, .72, .45), .5); light('AREA', (1.9, -2.6, 1.0), (0, 0, .7), 9, (.62, .76, 1), 1.4)
def finish(path):
    import OpenEXR; ch = {}
    for part in OpenEXR.File(path).parts:
        for n, c in part.channels.items(): ch[n] = c.pixels
    c = [v for k, v in ch.items() if 'Combined' in k][0].astype(np.float32); x, a = c[..., :3], c[..., 3]; x = x * 1.25; x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); x = np.clip(x, 0, 1); s = np.where(x <= .0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - .055); sh = s + (s - cv2.GaussianBlur(s, (0, 0), 1.2)) * .35; return np.clip(sh, 0, 1), np.clip(a, 0, 1)
np = PP.np
def shoot(name, k=.4, smp=24, what='fb'):
    t = time.time(); fresh(); PP.FINE[0] = 1. if k >= .7 else 1.5; p = CAST[name](); lights(); b = time.time() - t; H = p.place([(0, -.1, 0)])[0] * .1
    for w in what:
        o = f'{OUT}/{name}' + ('-face' if w == 'f' else ''); 
        if w == 'b': camera((0, -3.83, EYE), (0, 0, EYE), 180, (0, (MID - EYE) / TALL)); bpy_cam(TALL, 3.83); render(o + '.exr', int(1000 * k), int(2000 * k), smp)
        else: camera((H[0], -3.0, H[1] * 0 + H[1] + .02), (H[0], 0, H[1] - .01), 180); bpy_cam(.50 * p.z, 3.0); render(o + '.exr', int(1080 * k * .72), int(1200 * k * .72), smp)
        x, a = finish(o + '.exr'); Image.fromarray((np.dstack([x, a]) * 255 + .5).astype(np.uint8)).save(o + '.png'); os.remove(o + '.exr')
    print('SHOT', name, 'build', round(b, 1), 'all', round(time.time() - t, 1), flush=True)
def bpy_cam(tall, dist): import bpy; c = bpy.context.scene.camera.data; c.sensor_fit = 'VERTICAL'; c.sensor_height = 24; c.lens = 24 * dist / tall
if __name__ == '__main__':
    a = [q for q in sys.argv[1:] if '=' not in q]; o = dict(q.split('=') for q in sys.argv[1:] if '=' in q)
    for n in a:
        try: shoot(n, float(o.get('k', .4)), int(o.get('s', 24)), o.get('w', 'fb'))
        except Exception: print('FAILED', n); traceback.print_exc(limit=-3)

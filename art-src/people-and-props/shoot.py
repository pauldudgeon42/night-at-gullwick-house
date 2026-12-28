import sys, os, time, traceback; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import human as PP, moods; from people2 import CAST; from stage import *; import cv2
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
TALK = (.80, .66, .27)     # the talking portrait: how much of the guest it holds, up and across, and how much of that is above the middle of the face
def talk(name, k=1., smp=64, want=None, blink=True):
    """Everybody's six faces for a conversation, waist up, and the closed eyes of each one. Only the face changes, so the pictures lie exactly on top of one another."""
    import json, bpy; from bpy_extras.object_utils import world_to_camera_view as see; PP.KEPT.update(on=True, have={}); W, h = int(990 * k), int(1200 * k); PP.FINE[0] = 1. if k >= .7 else 1.5; J = f'{OUT}/{name}-talk.json'; eyes = json.load(open(J)) if os.path.exists(J) else {}
    for mood in want or moods.NAMES:
        for shut in {'only': (True,), True: (False, True), False: (False,)}[blink]:
            t = time.time(); fresh(); PP.KEPT['n'] = 0; moods.NOW.update(who=name, mood=mood, shut=shut); p = CAST[name](); lights(); p.R, r = p.R0, p.R; H = p.place([(0, -.1, 0)])[0] * .1; p.R = r; y = H[1] + TALK[2] - TALK[0] / 2; camera((H[0], -3.0, H[1] + .02), (H[0], 0, H[1] + .02), 180, (0, (y - H[1] - .02) / TALK[0])); bpy_cam(TALK[0], 3.0); s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = W, h; o = f'{OUT}/{name}-{mood}' + ('-shut' if shut else '')
            if shut:
                bpy.context.view_layer.update(); q = [see(s, s.camera, v.co) for e in s.objects if e.name.split('.')[0] == 'eye' for v in e.data.vertices]; x0, x1, y0, y1 = min(a.x for a in q), max(a.x for a in q), min(a.y for a in q), max(a.y for a in q); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; bw, bh = BLINK; s.render.use_border = s.render.use_crop_to_border = True; s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = cx - bw / 2, cx + bw / 2, cy - bh / 2, cy + bh / 2; eyes[mood] = [round(cx - bw / 2, 4), round(1 - cy - bh / 2, 4)]
            b = time.time() - t; render(o + '.exr', W, h, smp); x, a = finish(o + '.exr'); Image.fromarray((np.dstack([x, a]) * 255 + .5).astype(np.uint8)).save(o + '.png'); os.remove(o + '.exr'); print('TALK', name, mood, 'shut' if shut else '', x.shape, 'build', round(b, 1), 'all', round(time.time() - t, 1), flush=True)
    json.dump(eyes, open(J, 'w')); moods.NOW.update(who=None, mood='neutral', shut=False); PP.KEPT['on'] = False
BLINK = (.40, .17)     # the patch with the eyes in it, as a share of the portrait
def bpy_cam(tall, dist): import bpy; c = bpy.context.scene.camera.data; c.sensor_fit = 'VERTICAL'; c.sensor_height = 24; c.lens = 24 * dist / tall
if __name__ == '__main__':
    a = [q for q in sys.argv[1:] if '=' not in q]; o = dict(q.split('=') for q in sys.argv[1:] if '=' in q)
    for n in a:
        try:
            if 'faces' in o: talk(n, float(o.get('k', .4)), int(o.get('s', 24)), None if o['faces'] == 'all' else o['faces'].split(','), 'only' if o.get('blinks') == 'only' else 'noblink' not in o)
            else: shoot(n, float(o.get('k', .4)), int(o.get('s', 24)), o.get('w', 'fb'))
        except Exception: print('FAILED', n); traceback.print_exc(limit=-3)

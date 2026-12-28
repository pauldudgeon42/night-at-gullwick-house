"""The puzzles, seen from close up. A long, flat lens and a sun-like lamp mean that anything which only slides (a drawer, a latch, a hatch)
   can be one picture that the game moves, and that anything which turns (a wheel, a rotary, a lever) can be photographed in every position
   at once, side by side, with the light falling the same way each time.
     python closeup.py NAME[:part ...] [k=1] [s=64] [show]      e.g. closeup.py drawer:mid k=.5 s=16
   Sizes are in the game's scene units, which run from the middle of the picture. A hundred of them make one unit here."""
import sys, os, math, json, time; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'rooms'))
import numpy as np, bpy, cv2, OpenEXR
from kit import *; import kit, stage, mats, oidn, develop as DV, tex as T
OUT = os.path.join(T.HERE, 'out', 'puzzles'); os.makedirs(OUT, exist_ok=True); TILT = [0.]
def env():
    """What the brass has to reflect: a dark room, a cold window on the left and a warm lamp on the right."""
    p = OUT + '/env.exr'; h, w = 256, 512; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); a = np.zeros((h, w, 3), np.float32) + np.array((.030, .042, .055), np.float32) + (np.clip(1 - yy / h, 0, 1) ** 2)[..., None] * np.array((.10, .10, .09), np.float32)
    def soft(cx, cy, rx, ry, c): d = np.maximum(np.abs(((xx - cx + w / 2) % w) - w / 2) / rx, np.abs(yy - cy) / ry); a[:] += np.clip((1.15 - d) / .3, 0, 1)[..., None] * np.array(c, np.float32)
    soft(w * .80, h * .30, 34, 30, (5.0, 3.1, 1.5)); soft(w * .64, h * .36, 20, 46, (.55, 1.0, 1.35)); soft(w * .73, h * .10, 70, 14, (1.0, .85, .6)); a += np.exp(-(((xx - w * .75) / 70) ** 2 + ((yy - h * .52) / 50) ** 2))[..., None] * np.array((.34, .27, .18), np.float32); im = bpy.data.images.new('env', w, h, float_buffer=True); im.pixels.foreach_set(np.dstack([a[::-1], np.ones((h, w, 1), np.float32)]).ravel().astype(np.float32)); im.filepath_raw = p; im.file_format = 'OPEN_EXR'; im.save(); return p
def light_(key=3.0, warm=(1, .80, .56), at=(3.2, -4.6, 5.0), cool=.55, soft=7, k=1.0):
    w = bpy.context.scene.world.node_tree; e = w.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(env()); b = w.nodes['Background']; w.links.new(e.outputs[0], b.inputs[0]); b.inputs[1].default_value = k; bpy.context.scene.world.lightgroup = 'base'
    kit.light('SUN', at, (0, 0, 0), key, warm, math.radians(soft)); kit.light('SUN', (-5, -4, 2.5), (0, 0, 0), cool, (.55, .80, 1), math.radians(25))
def shoot(path, box, k, samples, alpha=False, bounces=6):
    """box: (x, y, w, h) in scene units, y down. Everything outside it is left out."""
    x, y, w, h = box; t = TILT[0]; s = bpy.context.scene; right, up, away = np.array((1, 0, 0.)), np.array((0, math.sin(t), math.cos(t))), np.array((0, math.cos(t), -math.sin(t))); c = right * (x + w / 2) / 100 + up * -(y + h / 2) / 100
    camera(tuple(c - away * 40), tuple(c), ortho=max(w, h) / 100); s.camera.data.clip_end = 200; v = s.view_layers[0]; [v.lightgroups.add(name=g) for g in kit.GROUPS if g not in v.lightgroups]; stage.render(path + '.exr', round(w * k), round(h * k), samples, alpha, bounces, denoise=False); return develop(path, k)
def develop(path, k, expose=1.25):
    ch = {}
    for part in OpenEXR.File(path + '.exr').parts:
        for n, c in part.channels.items(): ch[n.split('.', 1)[1]] = c.pixels.astype(np.float32)
    alb = ch['Denoising Albedo'][..., :3]; nor = np.stack([ch['Denoising Normal.' + c] for c in 'XYZ'], -1); A = ch['Combined'][..., 3] if ch['Combined'].shape[-1] > 3 else np.ones(alb.shape[:2], np.float32); out = {}; S = None; dif = ch['Diffuse Color'][..., :3]
    lin = {g: oidn.clean(ch['Combined_' + g][..., :3], alb, nor) for g in kit.GROUPS}; x = 0
    for g in kit.GROUPS:
        x = x + lin[g] + (dif * np.array((.012, .017, .020), np.float32) if g == 'base' else 0); q = x / np.maximum(A, .02)[..., None] if A.min() < 1 else x; br = np.minimum(np.maximum(q - .95, 0), 3); q = q + (.07 * cv2.GaussianBlur(br, (0, 0), 7 * k) + (.05 * cv2.GaussianBlur(br, (0, 0), 30 * k) if A.min() >= 1 else 0)) * np.array((1.1, .9, .75), np.float32)
        L = DV.lum(q)[..., None]; q = np.maximum(L + (q - L) * 1.05, 0); t = np.clip(L / .5, 0, 1); q = q * (np.array((.92, 1.0, 1.08)) * (1 - t) + np.array((1.03, 1.0, .95)) * t); p = np.clip(DV.srgb(DV.film(np.power(np.maximum(q * expose, 0) / .18, .95) * .18)), 0, 1).astype(np.float32); out[g] = p if S is None else DV.screen(S, np.maximum(p, S)); S = p if S is None else np.maximum(p, S)
    return out, A, S
def begin(tilt=0): kit.reset(); kit.clear(); mats._img.clear(); fresh(); TILT[0] = math.radians(tilt); s = bpy.context.scene; s.render.use_border = False
def scene(name): return getattr(__import__(name), name.upper())      # each puzzle is a file here, with its parts listed at the end
def run(name, parts, k, s, show):
    for part, spec in scene(name).items():
        if parts and part not in parts: continue
        t = time.time(); begin(spec.get('tilt', 0)); spec['make'](); light_(**spec.get('light', {})); q = spec.get('k', 1.6) * k; o, A, full = shoot(f'{OUT}/{name}-{part}', spec['box'], q, s, spec.get('alpha', False)); al = A if spec.get('alpha') else None
        for g, im in o.items(): DV.save(f'{OUT}/{name}-{part}{"" if g == "base" else "-" + g}.png', im, al if g == 'base' else None)
        print('SHOT', name, part, full.shape, round(time.time() - t, 1), flush=True)
if __name__ == '__main__':
    a = [q for q in sys.argv[1:] if '=' not in q]; v = dict(q.split('=') for q in sys.argv[1:] if '=' in q); n, *p = a[0].split(':'); run(n, p, float(v.get('k', 1)), int(v.get('s', 64)), 'show' in a)

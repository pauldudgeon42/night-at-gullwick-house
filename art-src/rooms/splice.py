"""Lay a freshly photographed window into a finished room photograph. splice.py ROOM x y w h"""
import sys, OpenEXR, numpy as np, json, shutil, os
r = sys.argv[1]; x, y, w, h = map(float, sys.argv[2:6]); D = os.path.join(os.environ['GULLWICK_ART'], 'out', 'fin', ''); O = f'{D}{r}.exr'; C = f'{D}{r}-face.exr'
os.path.exists(O + '.bak') or shutil.copy(O, O + '.bak'); a, c = OpenEXR.File(O + '.bak'), OpenEXR.File(C); x0, y0 = round(x * 1.2), round(y * 1.2); m = 3; n = 0
src = {k: ch.pixels for p in c.parts for k, ch in p.channels.items()}
for p in a.parts:
    for k, ch in p.channels.items():
        if k not in src: print('missing', k); continue
        s = src[k]; H, W = s.shape[:2]; ch.pixels[y0 + m:y0 + H - m, x0 + m:x0 + W - m] = s[m:H - m, m:W - m]; n += 1
a.write(O); print('SPLICED', r, n)

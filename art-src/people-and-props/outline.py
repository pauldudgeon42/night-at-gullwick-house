"""Traces every guest in every room, so that pressing any part of somebody you can see talks to them, and pressing past them doesn't.
   outline.py GAME_FOLDER        reads out/inroom/ROOM-NAME-a.exr and writes js/outline.js; needs GULLWICK_ART"""
import sys, os, json, glob; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '..', 'rooms'), H]
import numpy as np, cv2, OpenEXR
from collections import defaultdict
IN, G = os.environ['GULLWICK_ART'] + '/out/inroom/', sys.argv[1]; out = defaultdict(dict)
for f in sorted(glob.glob(IN + '*-a.exr')):
    room, who = os.path.basename(f)[:-6].split('-', 1)
    if '-' in who: continue
    al = [c.pixels for p in OpenEXR.File(f).parts for n, c in p.channels.items() if n.endswith('Combined')][0][..., 3]; (x0, y0, x1, y1), (a, b), _ = json.load(open(f[:-6] + '-w.json')); px = 1.2
    m = cv2.dilate((al > .5).astype(np.uint8), np.ones((9, 9), np.uint8))       # a few pixels to spare all round
    c = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea); q = cv2.approxPolyDP(c, 5, True)[:, 0]
    out[room][who] = ' '.join(f'{(x / px + a - x0) / (x1 - x0) * 100:.0f},{(y / px + b - y0) / (y1 - y0) * 100:.0f}' for x, y in q)
rows = ',\n'.join(f"    {r}: {{ " + ', '.join(f"{w}: '{v}'" for w, v in sorted(d.items())) + ' }' for r, d in sorted(out.items()))
open(G + '/js/outline.js', 'w').write('/* The outline of each guest in each room, in hundredths of their picture. Written by art-src/people-and-props/outline.py. */\n(function () {\n  const OUTLINE = {\n' + rows + ',\n  };\n  if (typeof module !== \'undefined\') module.exports = OUTLINE; else window.OUTLINE = OUTLINE;\n})();\n')
print({r: len(d) for r, d in out.items()}, max(len(v.split()) for d in out.values() for v in d.values()), 'points at most')

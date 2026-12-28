"""Turns the finished pictures into the small files the game loads. export.py GAME_FOLDER"""
import os, sys; from PIL import Image
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); G = sys.argv[1]; big = '--any' not in sys.argv
def put(im, path, q): os.makedirs(os.path.dirname(path), exist_ok=True); im.save(path, 'WEBP', quality=q, alpha_quality=92, method=6); return os.path.getsize(path)
tot = 0; small = []
for f in sorted(os.listdir(f'{HERE}/out/props')):
    if not f.endswith('.png') or f.startswith('z_') or f[:-4] in ('last_true', 'last_false', 'metal_true', 'metal_false', 'size_big', 'size_small') and False: continue
    im = Image.open(f'{HERE}/out/props/{f}')
    if im.width < 512:
        small.append(f[:-4])
        if big: continue
    if f == 'mag.png': c = im.convert('RGBA'); grey = c.convert('L').convert('RGB'); m = Image.blend(grey, c.convert('RGB'), .3); m.putalpha(c.getchannel('A')); im = m   # black and white, with only a hint of blue
    tot += put(im, f"{G}/img/props/{f[:-4].replace(' ', '-')}.webp", 88)
print('kB', tot // 1024, 'still small:', ' '.join(small))

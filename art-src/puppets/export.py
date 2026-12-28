"""Puppet pictures into the game. export.py GAME_FOLDER [names]"""
import sys, os; from PIL import Image
P = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'out', 'pup'); G = sys.argv[1] + '/img/people/'
for n in sys.argv[2:] or 'tess brine odette quill pottle crane sable rory thrupp lady'.split():
    f = Image.open(f'{P}/{n}.png').convert('RGBA'); w, h = f.size
    if h < 1400: print('small', n); continue
    f.crop((int(w * .12), 0, int(w * .88), h)).resize((502, 1320), Image.LANCZOS).save(f'{G}{n}.webp', quality=90, method=6)
    b = Image.open(f'{P}/{n}-face.png').convert('RGBA').resize((540, 600), Image.LANCZOS); b.save(f'{G}{n}-face.webp', quality=90, method=6); x0, y0, x1, y1 = b.getbbox(); H = 440; W = 396; y = max(0, min(y0 - 4, 160)); b.crop((270 - W // 2, y, 270 + W // 2, y + H)).resize((216, 240), Image.LANCZOS).save(f'{G}{n}-head.webp', quality=90, method=6)
print('people', len(os.listdir(G)))

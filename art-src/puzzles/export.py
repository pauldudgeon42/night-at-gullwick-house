"""Cut the photographs into the small files the game loads. python export.py [name ...]"""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); IN = os.path.join(os.environ.get('GULLWICK_ART', os.path.join(os.path.expanduser('~'), 'gullwick-art')), 'out', 'puzzles'); TO = os.path.join(HERE, '..', '..', 'img', 'puzzles'); os.makedirs(TO, exist_ok=True)
from PIL import Image
def put(im, name, w, h, q=84): im = im.resize((round(w), round(h)), Image.LANCZOS) if im.size != (round(w), round(h)) else im; im.save(f'{TO}/{name}.webp', quality=q, method=6); print(name, im.size, os.path.getsize(f'{TO}/{name}.webp') // 1024, 'KB')
def load(n): return Image.open(f'{IN}/{n}.png')
def cells(n, k0, pitch, size, count, cols, first=(0, 0), k=2):
    """Pick the pictures of one moving part off its contact sheet and pack them close together. Sizes are in scene units."""
    im = load(n).convert('RGB'); r = im.width / k0; w, h = size; out = Image.new('RGB', (round(w * k) * cols, round(h * k) * -(-count // cols)))
    for i, (cx, cy) in enumerate(pitch(i) for i in range(count)): c = im.resize((round(w * k), round(h * k)), Image.LANCZOS, box=[(v) * r for v in (cx - w / 2 - first[0], cy - h / 2 - first[1], cx + w / 2 - first[0], cy + h / 2 - first[1])]); out.paste(c, (i % cols * round(w * k), i // cols * round(h * k)))
    return out
def drawer():
    put(load('drawer-back').convert('RGB'), 'drawer-back', 1760, 1760, 78); put(load('drawer-mid').convert('RGB'), 'drawer-mid', 2080, 1840); put(load('drawer-drawer'), 'drawer-front', 1400, 1124, 86); put(load('drawer-latch'), 'drawer-latch', 110, 150, 88)
    s = cells('drawer-wheels', 1950, lambda i: (130 * ((q := i % 10 * 6 + i // 10) % 15), 4.4 + 197.74 * (q // 15)), (116, 158), 60, 10, (-65, -99)); put(s, 'drawer-wheels', *s.size)
def fusebox():
    put(load('fusebox-back').convert('RGB'), 'fuse-back', 1840, 1840, 78); put(load('fusebox-mid').convert('RGB'), 'fuse-mid', 2080, 2120); put(load('fusebox-back-bulb').convert('RGB'), 'fuse-back-lit', 1380, 1380, 74)
    for n, c in (('tiles', 72), ('live', 12)): s = cells('fusebox-' + n, 1560, lambda i: (130 * (i % 12), 130 * (i // 12)), (106, 106), c, 12, (-65, -65)); put(s, 'fuse-' + n, *s.size, 82)
    put(load('fusebox-hatch'), 'fuse-hatch', 768, 254); put(load('fusebox-lever').crop((0, 0, round(load('fusebox-lever').width * 7 / 9), load('fusebox-lever').height)), 'fuse-lever', 2100, 700); put(load('fusebox-fuse'), 'fuse-link', 184, 80)
def letter(): put(load('letter-back').convert('RGB'), 'letter-back', 1760, 1760, 78); put(load('letter-mid').convert('RGB'), 'letter-mid', 2176, 1664, 80); put(load('letter-paper').convert('RGB'), 'letter-paper', 1360, 892, 82)
def cipher(): put(load('cipher-back').convert('RGB'), 'cipher-back', 1840, 1840, 78); put(load('cipher-mid').convert('RGB'), 'cipher-mid', 1680, 1760); put(load('cipher-inner'), 'cipher-ring', 752, 752, 86); put(load('cipher-hub'), 'cipher-hub', 440, 440, 86)
def piano():
    """The candles are on their own circuit so they can flicker; the keys are photographed up, and down in five sets, so no two neighbours are down together."""
    from PIL import ImageChops as C
    lit = lambda n: C.screen(load(n).convert('RGB'), load(n + '-flame').convert('RGB'))
    for n, w, h, q in (('back', 1840, 1840, 78), ('mid', 2240, 1696, 82)): put(lit('piano-' + n), 'piano-' + n, w, h, q)
    put(load('piano-mid-flame').convert('RGB'), 'piano-flame', 1120, 848, 74)
    for n in ('w0', 'w1', 'w2', 'b0', 'b1'): put(lit('piano-' + n), 'piano-' + n, 2790, 682, 80)
    put(lit('piano-pips'), 'piano-pips', 760, 120); put(load('piano-panel'), 'piano-panel', 760, 190); put(load('piano-sheet'), 'piano-sheet', 1120, 600)
def tray():
    for n in ('mine', 'theirs'): im = load('tray-' + n).convert('RGB').resize((1920, 1080), Image.LANCZOS); f = os.path.join(TO, '..', 'evidence', f'tray-{n}.webp'); os.makedirs(os.path.dirname(f), exist_ok=True); im.save(f, quality=78, method=6); print(f'tray-{n}', os.path.getsize(f) // 1024, 'KB')
ALL = dict(tray=tray, drawer=drawer, fusebox=fusebox, letter=letter, cipher=cipher, piano=piano)
if __name__ == '__main__': [ALL[n]() for n in sys.argv[1:] or ALL]

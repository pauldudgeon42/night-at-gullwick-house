"""Evidence, close to. The same room sets, photographed again through a long lens at the spot where the clue is, once for every way the case
   can turn out. The camera doesn't move, so in the game the close-up grows straight out of the room.
   closeups.py [ROOM or PICTURE ...] [s=40] [w=1500]      leaves out/evidence/NAME.png; needs GULLWICK_ART"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from roomshot import *; import stage, kit; kit.CLOSE[0] = True
OUT = f'{T.HERE}/out/evidence'; os.makedirs(OUT, exist_ok=True); S5 = ('empty', 'occupied', 'pair', 'unclear', 'passed')
state = lambda room, box, **k: {f'{room}-{s}': (room, dict(state=s), k.get(s, box)) for s in S5}; tool = lambda n, room, box: {f'{n}-there': (room, dict(), box), f'{n}-gone': (room, dict(gone=1), box)}
# picture: (room, what's different, window [x, y, w, h] on the game's 1600 x 900 page)
SHOTS = {
    **{f'mark-{m}': ('gallery', dict(mark=m), [878, 424, 57, 38]) for m in ('picked', 'clean')}, 'mark-prised': ('gallery', dict(mark='prised'), [868, 356, 156, 104]),
    'level-ground': ('hall', dict(level='ground'), [130, 540, 540, 360]), 'level-up': ('hall', dict(level='up'), [770, 530, 540, 360]), 'level-out': ('hall', dict(level='out'), [480, 500, 540, 360]),
    **tool('hatpin', 'hall', [1084, 230, 150, 100]), **tool('icepick', 'kitchen', [1285, 352, 156, 104]), **{f'poker-{n}': ('library', dict(state='bare', **g), [872, 535, 192, 128]) for n, g in (('there', {}), ('gone', dict(gone=1)))}, **tool('palette', 'attic', [275, 478, 117, 78]), **tool('key', 'study', [1116, 196, 231, 154]), **tool('magnet', 'boathouse', [150, 420, 345, 230]),
    **state('library', [1019, 440, 195, 130]), **state('kitchen', [560, 510, 270, 180], empty=[595, 300, 900, 600], passed=[595, 300, 900, 600]), 'study': ('study', dict(), [1120, 400, 195, 130]), 'hall': ('hall', dict(), [140, 400, 195, 130]), **state('attic', [1018, 440, 420, 280], passed=[760, 440, 660, 440]),
    **state('conservatory', [1100, 420, 480, 320], passed=[900, 440, 660, 440]), **state('boathouse', [960, 500, 330, 220], empty=[985, 550, 330, 220]),
}
def torch(box, k=1.):
    """Tess holds a lamp up to it: a warm light a little above and to the left of the camera, as far off as the view is wide."""
    x, y, w, h = box; eye_ = Vector((0, CY, CZ)); hits = []
    for fx, fy in ((.5, .5), (.4, .55), (.6, .55), (.5, .7)):
        d = Vector((x + w * fx - CX, F, HY - y - h * fy)); ok, at, *_ = bpy.context.scene.ray_cast(bpy.context.evaluated_depsgraph_get(), eye_, d.normalized()); ok and hits.append(((at - eye_).length, at))
    n, at = sorted(hits, key=lambda q: q[0])[len(hits) // 2]; wide = n * w / F; r = max(.35, wide * 1.15); back = (eye_ - at).normalized(); side = back.cross(Vector((0, 0, 1))).normalized(); p = at + back * r * .85 + side * r * .55 + Vector((0, 0, r * .55)); o = stage.light('AREA', tuple(p), tuple(at), 9.5 * k * r * r, (1, .80, .56), r * .22); o.lightgroup = 'base'; print('TORCH', round(n, 2), 'wide', round(wide, 2))
class Quick:
    """OpenCV, except that a very wide blur is done on a smaller copy. From this close the lens glow is hundreds of pixels across."""
    def __init__(s, cv): s.cv = cv
    def __getattr__(s, n): return getattr(s.cv, n)
    def GaussianBlur(s, a, k, sx=None, *r, **q):
        if sx is None: return s.cv.GaussianBlur(a, k, **q)
        if q or r or k != (0, 0) or sx < 16: return s.cv.GaussianBlur(a, k, sx, *r, **q)
        f = sx / 6; h, w = a.shape[:2]; m = s.cv.resize(a, (max(2, round(w / f)), max(2, round(h / f))), interpolation=s.cv.INTER_AREA); m = s.cv.GaussianBlur(m, (0, 0), 6); return s.cv.resize(m, (w, h), interpolation=s.cv.INTER_CUBIC).reshape(a.shape)
DV.cv2 = Quick(DV.cv2)
def take(name, w=1500, smp=40):
    room, v, box, *more = SHOTS[name]; k = min(w / (box[2] * 1.2), 22); o = f'{OUT}/{name}'; R_ = sys.modules['roomshot']; real = R_.photograph
    R_.photograph = lambda *q: (torch(box, *more), real(*q))
    try: shoot(room, {**v, 'close': 1}, k, smp, o, box)
    finally: R_.photograph = real
    S = DV.Shot(o, k); full = S.picture(['base'] + [g for g in S.info['groups'] if g not in ('base', 'bolt') and g in S.g]); DV.save(o + '.png', full); os.remove(o + '.exr'); print('TAKEN', name, full.shape, flush=True)
def export(game):
    """The finished pictures, small enough for the game, and js/evidence.js, which says which part of the room each one shows."""
    import json; from PIL import Image; d = f'{game}/img/evidence'; os.makedirs(d, exist_ok=True); man = {}
    for n, (room, v, box, *_) in SHOTS.items():
        if os.path.exists(f'{OUT}/{n}.png'): im = Image.open(f'{OUT}/{n}.png').convert('RGB'); im.thumbnail((1500, 1100), Image.LANCZOS); im.save(f'{d}/{n}.webp', quality=82, method=6); man[n] = [*box, *im.size]
    open(f'{game}/js/evidence.js', 'w').write('/* Written by art-src/rooms/closeups.py: the window [x, y, w, h] each close-up shows of its room, then the size of the picture. */\nwindow.EVIDENCE = {\n' + ''.join(f'  {json.dumps(n)}: {json.dumps(b)},\n' for n, b in man.items()) + '};\n'); print('EXPORTED', len(man))
if __name__ == '__main__':
    if sys.argv[1:2] == ['export']: export(sys.argv[2]); sys.exit()
    a = [q for q in sys.argv[1:] if '=' not in q]; v = dict(q.split('=') for q in sys.argv[1:] if '=' in q)
    for n, s in SHOTS.items():
        if not a or n in a or s[0] in a: take(n, int(v.get('w', 1500)), int(v.get('s', 40)))

"""Deckled note paper, luggage tag and pinboard cork: flat things that need no 3D. paperui.py OUT"""
import numpy as np, cv2, sys; from PIL import Image
def nz(n, lo, hi, seed, p=1.0):
    r = np.random.RandomState(seed); f = np.hypot(*np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n)); a = np.where((f >= lo) & (f <= hi), 1 / np.maximum(f, 1) ** p, 0); x = np.fft.ifft2(np.fft.fft2(r.normal(size=(n, n))) * a).real; x -= x.mean(); return (x / x.std()).astype(np.float32)
def paper(w, h, seed, rag=7, edge=44, tone=(231, 215, 181)):
    N = max(w, h); big, mid, fine = nz(N, 1, 6, seed, 1.2)[:h, :w], nz(N, 8, 60, seed + 1, 1)[:h, :w], nz(N, 90, 400, seed + 2, .3)[:h, :w]; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); d = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) - rag - nz(N, 6, 60, seed + 3, .9)[:h, :w] * rag * .42
    a = np.array(tone, np.float32) + (big * 3.5 + mid * 2.2 + fine * 2.4)[..., None] * (1, 1.05, 1.25); a -= (np.exp(-np.maximum(d, 0) / edge) * 40)[..., None] * (.5, .85, 1.15); a -= (np.exp(-((d - 1.5) / 2.2) ** 2) * 34)[..., None]; a += (np.exp(-((d - 6) / 2.5) ** 2) * 12)[..., None]; return a, np.clip(d + .5, 0, 1)
def save(n, a, al=None, q=80): a = np.clip(a, 0, 255); Image.fromarray((np.dstack([a, al * 255]) if al is not None else a).astype(np.uint8)).save(f'{sys.argv[1]}/{n}.webp', quality=q, method=6)
if __name__ == '__main__':
    save('note', *paper(900, 600, 3))
    a, al = paper(420, 132, 9, 3, 14, (226, 207, 167)); yy, xx = np.mgrid[0:132, 0:420].astype(np.float32); cut = np.minimum(xx - (np.abs(yy - 66) - 30) * .9, 9e9); al *= np.clip(cut / 1.2, 0, 1); r = np.hypot(xx - 34, yy - 66); al *= np.clip(r - 9, 0, 1); ring = np.exp(-((r - 13.5) / 3.4) ** 2)[..., None]; a = a * (1 - ring * .85) + np.array((178, 128, 62)) * (1.12 - (yy[..., None] - 52) / 60) * ring * .85; save('tag', a, al)
    n = 600; g = nz(n, 20, 90, 5, .5); f = nz(n, 100, 300, 6, .2); m = nz(n, 1, 8, 7, 1); a = np.array((142., 98, 60)) + (g * 11 + f * 8)[..., None] * (1, .85, .6) + (m * 4)[..., None]; a -= (np.clip(g - 1.5, 0, 1) * 60)[..., None]; save('cork', a, None, 62)

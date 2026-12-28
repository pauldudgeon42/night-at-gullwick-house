"""Turns the finished pictures into the small files the game loads. export.py GAME_FOLDER [props] [people] [talk] [inroom] [ui] [names...]"""
import os, sys, re; from PIL import Image, ImageFilter; import numpy as np
HERE = os.path.join(os.environ.get('GULLWICK_ART') or os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'out'); G = sys.argv[1]; a = sys.argv[2:]; KINDS = ('props', 'people', 'talk', 'inroom', 'ui'); want = [k for k in a if k in KINDS] or KINDS; names = [n for n in a if n not in KINDS]
def put(im, path, q=90): path = f'{G}/img/{path}.webp'; os.makedirs(os.path.dirname(path), exist_ok=True); im.save(path, 'WEBP', quality=q, alpha_quality=92, method=6)
def files(d): return [f for f in sorted(os.listdir(f'{HERE}/{d}')) if f.endswith('.png')] if os.path.isdir(f'{HERE}/{d}') else []
def props():
    for f in files('props'):
        im = Image.open(f'{HERE}/props/{f}')
        if f.startswith(('z_', 'nb_')) or im.width < 512 or names and f[:-4] not in names: continue
        if f == 'mag.png': c = im.convert('RGBA'); m = Image.blend(c.convert('L').convert('RGB'), c.convert('RGB'), .3); m.putalpha(c.getchannel('A')); im = m   # black and white, with only a hint of blue
        put(im, 'props/' + f[:-4].replace(' ', '-'), 88)
def people():
    """Three sizes: the whole figure, the bust that talks, and the small portrait."""
    for f in files('people'):
        n = f[:-4]; im = Image.open(f'{HERE}/people/{f}').convert('RGBA')
        if n.endswith('-face') or im.height < 1400 or names and n not in names: continue
        w, h = im.size; put(im.crop((int(w * .12), 0, int(w * .88), h)).resize((502, 1320), Image.LANCZOS), 'people/' + n)
        b = Image.open(f'{HERE}/people/{n}-face.png').convert('RGBA').resize((540, 600), Image.LANCZOS); y = max(0, min(b.getbbox()[1] - 4, 160)); W, H = 396, 440; put(b.crop((270 - W // 2, y, 270 + W // 2, y + H)).resize((216, 240), Image.LANCZOS), f'people/{n}-head')
def talk():
    """One picture for each person who talks: six faces, three by two, and under them a strip with the closed eyes of each. js/talk.js knows the layout."""
    import json; from moods import NAMES; W, H, w, h = 990, 1200, 396, 204; J = f'{G}/js/cast.js'; js = open(J).read(); m = re.search(r'const EYES = (\{.*?\}); /\* end of eyes \*/', js); eyes = json.loads(re.sub(r'(\w+):', r'"\1":', m[1]))
    fade = np.minimum(np.minimum(np.arange(w), np.arange(w)[::-1])[None] / 14, np.minimum(np.arange(h), np.arange(h)[::-1])[:, None] / 14).clip(0, 1)
    for n in names or [f[:-10] for f in os.listdir(f'{HERE}/people') if f.endswith('-talk.json')]:
        o = Image.new('RGBA', (W * 3, H * 2 + h)); at = json.load(open(f'{HERE}/people/{n}-talk.json'))
        for i, k in enumerate(NAMES):
            a = np.array(Image.open(f'{HERE}/people/{n}-{k}.png').convert('RGBA').resize((W, H), Image.LANCZOS)); a[-4:, :, 3] = 0; a[:4, :, 3] = 0; a[:, :3, 3] = 0; a[:, -3:, 3] = 0; o.paste(Image.fromarray(a), (i % 3 * W, i // 3 * H))
            e = np.array(Image.open(f'{HERE}/people/{n}-{k}-shut.png').convert('RGBA').resize((w, h), Image.LANCZOS)); e[..., 3] = e[..., 3] * fade; o.paste(Image.fromarray(e), (i * w, H * 2))
        put(o, f'people/{n}-talk', 84); eyes[n] = at
    open(J, 'w').write(js[:m.start(1)] + json.dumps(dict(sorted(eyes.items()))).replace('"', '') + js[m.end(1):])
def inroom():
    for f in files('inroom'):
        if f.count('-') == 1 and not (names and f[:-4].split('-')[1] not in names): put(Image.open(f'{HERE}/inroom/{f}'), 'rooms/guests/' + f[:-4], 86)
def ui():
    """Tess's things: the frame, plaque, watch, map, notebook, bell, letter, glass and desk."""
    A = f'{HERE}/ui/'; G_ = f'{G}/img/ui/'
    def thing(n,size=None,q=88,f=None,o=None):
        p=A+n+'.png'
        if not os.path.exists(p): print('no',n); return
        im=Image.open(p); im=f(im) if f else im
        if size: im=im.resize(size,Image.LANCZOS)
        im.save(G_+(o or n)+'.webp',quality=q,method=6,alpha_quality=92)
    def dark(k,c=(1,1,1)): return lambda im: Image.fromarray((np.array(im).astype(float)*np.array([k*c[0],k*c[1],k*c[2]]+([1] if im.mode=='RGBA' else []))).clip(0,255).astype('uint8'),im.mode)
    def rail(im): a=np.array(im.convert('RGB')).astype(float); a=a[:, :int(a.shape[1]*.62)]; m=a.mean((0,1)); col=np.array((66,45,33.)); a=a*(col/m); a=np.concatenate([a,a[:,::-1]],1); return Image.fromarray(a.clip(0,255).astype('uint8'))
    def calm(im): a=np.array(im).astype(float); b=np.array(im.filter(ImageFilter.GaussianBlur(26))).astype(float); H,W=a.shape[:2]; m=np.zeros((H,W)); m[26:-26,60:-60]=1; m=np.array(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.GaussianBlur(8)))/255.; a[...,:3]=a[...,:3]*(1-m[...,None]*.62)+b[...,:3]*m[...,None]*.62; return Image.fromarray(a.clip(0,255).astype('uint8'))
    thing('frame',(600,600)); thing('cover',(600,600)); thing('rail',(1500,120),80,rail); thing('plaque',(500,170),88,calm); thing('red',(340,120)); thing('blue',(340,120)); thing('watch',(260,300)); thing('desk',(1600,900),80,lambda i:i.convert('RGB').crop((27,15,1573,885)))
    for n in ('map','notebook','bell','seal'): thing(n,(220,220))
    for n in ('pin','brasspin','clip','feather','flower','pencil'):   # the loose things in the notebook, made by book.py
        p=f'{HERE}/props/nb_{n}.png'
        if os.path.exists(p): im=Image.open(p); im=im.crop(im.getbbox()); k={'pin':84,'brasspin':84,'clip':150,'feather':420,'flower':380,'pencil':420}[n]/max(im.size); im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS).save(f'{G_}nb-{n}.webp',quality=88,method=6,alpha_quality=92)
    def glass(im): a=np.array(im).astype(float); m=(a[...,3]>10)&(a[...,3]<235); a[m,:3]=a[m,:3]*.45+np.array((190,214,216))*.55; a[m,3]=150; return Image.fromarray(a.clip(0,255).astype('uint8'))
    thing('lens',(220,220),88,glass)
for k in want: globals()[k](); print('exported', k)

"""The interface objects into the game. things_export.py GAME_FOLDER"""
import os,sys; from PIL import Image, ImageEnhance, ImageFilter; import numpy as np
A=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'out','ui','') ; G=os.path.join(sys.argv[1],'img','ui','')
def put(n,size=None,q=88,f=None,o=None):
    p=A+n+'.png'
    if not os.path.exists(p): print('no',n); return
    im=Image.open(p); im=f(im) if f else im
    if size: im=im.resize(size,Image.LANCZOS)
    im.save(G+(o or n)+'.webp',quality=q,method=6,alpha_quality=92)
def dark(k,c=(1,1,1)): return lambda im: Image.fromarray((np.array(im).astype(float)*np.array([k*c[0],k*c[1],k*c[2]]+([1] if im.mode=='RGBA' else []))).clip(0,255).astype('uint8'),im.mode)
def rail(im): a=np.array(im.convert('RGB')).astype(float); a=a[:, :int(a.shape[1]*.62)]; m=a.mean((0,1)); col=np.array((66,45,33.)); a=a*(col/m); a=np.concatenate([a,a[:,::-1]],1); return Image.fromarray(a.clip(0,255).astype('uint8'))
def calm(im): a=np.array(im).astype(float); b=np.array(im.filter(ImageFilter.GaussianBlur(26))).astype(float); H,W=a.shape[:2]; m=np.zeros((H,W)); m[26:-26,60:-60]=1; m=np.array(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.GaussianBlur(8)))/255.; a[...,:3]=a[...,:3]*(1-m[...,None]*.62)+b[...,:3]*m[...,None]*.62; return Image.fromarray(a.clip(0,255).astype('uint8'))
put('frame',(600,600)); put('cover',(600,600)); put('rail',(1500,120),80,rail); put('plaque',(500,170),88,calm); put('red',(340,120)); put('blue',(340,120)); put('watch',(260,300)); put('desk',(1600,900),80,lambda i:i.convert('RGB').crop((27,15,1573,885)))
for n in ('map','notebook','bell','seal'): put(n,(220,220))
def glass(im): a=np.array(im).astype(float); m=(a[...,3]>10)&(a[...,3]<235); a[m,:3]=a[m,:3]*.45+np.array((190,214,216))*.55; a[m,3]=150; return Image.fromarray(a.clip(0,255).astype('uint8'))
put('lens',(220,220),88,glass)

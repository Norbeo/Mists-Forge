import numpy as np, colorsys
from PIL import Image
from scipy import ndimage as nd
def load(n):
    a=np.asarray(Image.open(f'/tmp/claude-0/canva/cut/{n}.png').convert('RGBA')).astype(float)/255
    return a
def hsv(a):
    r,g,b=a[...,0],a[...,1],a[...,2];mx=np.maximum(np.maximum(r,g),b);mn=np.minimum(np.minimum(r,g),b)
    v=mx;s=np.where(mx>0,(mx-mn)/np.maximum(mx,1e-6),0)
    h=np.zeros_like(mx);d=np.maximum(mx-mn,1e-6)
    h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))/6
    return h,s,v
def lum(a): return a[...,0]*.299+a[...,1]*.587+a[...,2]*.114
def ramp(a,mask,dark,light,gain=1.0):
    L=lum(a);lo,hi=np.percentile(L[mask],[5,97]) if mask.sum()>50 else (0,1)
    t=np.clip((L-lo)/max(hi-lo,1e-3),0,1)**gain
    dark=np.array(dark)/255;light=np.array(light)/255
    c=dark+(light-dark)*t[...,None]
    out=a.copy();m=mask[...,None]
    out[...,:3]=np.where(m,c,a[...,:3]);return out
def zones(a):
    al=a[...,3]>.4;ys,xs=np.where(al);y0,y1=ys.min(),ys.max();H=y1-y0
    h,s,v=hsv(a);L=lum(a);Y=np.arange(a.shape[0])[:,None]*np.ones(a.shape[1])
    head=(Y<y0+H*.24)&al
    skin=(h>.02)&(h<.11)&(s>.22)&(v>.35)
    hair=head&~skin&(L<.30)&(s<.55)
    hair=nd.binary_opening(hair,iterations=1)
    leather=al&(Y>y0+H*.18)&(Y<y0+H*.72)&(h>.0)&(h<.12)&(s>.30)&(v>.10)&(v<.75)
    leather=nd.binary_opening(leather,iterations=1)
    metal=al&(s<.18)&(L>.28)
    return dict(hair=hair,leather=leather,metal=metal,skin=skin)
def zones2(a):
    al=a[...,3]>.4;ys,xs=np.where(al);y0,y1=ys.min(),ys.max();H=y1-y0
    h,s,v=hsv(a);L=lum(a);Y=np.arange(a.shape[0])[:,None]*np.ones(a.shape[1]);X=np.ones(a.shape[0])[:,None]*np.arange(a.shape[1])
    skin=al&(h>.0)&(h<.11)&(s>.2)&(s<.6)&(v>.38)
    fs=skin&(Y<y0+H*.2)
    fs=nd.binary_opening(fs,iterations=2)
    fy,fx=np.where(fs)
    if len(fy)>30:
        fx0,fx1=np.percentile(fx,[2,98]);fy1=np.percentile(fy,98)
        w=fx1-fx0
        box=(X>fx0-w*.55)&(X<fx1+w*.45)&(Y<fy1+H*.012)
    else: box=(Y<y0+H*.17)
    hair=al&box&~skin&(L<.33)&(s<.6)
    hair=nd.binary_opening(hair,iterations=1)
    leather=al&(Y>y0+H*.17)&(Y<y0+H*.70)&(h<.11)&(s>.42)&(v<.58)&(v>.08)
    leather=nd.binary_closing(nd.binary_opening(leather,iterations=1),iterations=2)&al&~(skin&(v>.45))
    metal=al&(s<.16)&(L>.26)&~box
    return dict(hair=hair,leather=leather,metal=metal)
def zones3(a):
    al=a[...,3]>.4;ys,xs=np.where(al);y0,y1=ys.min(),ys.max();H=y1-y0
    h,s,v=hsv(a);L=lum(a);Y=np.arange(a.shape[0])[:,None]*np.ones(a.shape[1])
    head=al&(Y<y0+H*.165)
    hair=head&(L<.17)&(s<.7)
    hair=nd.binary_opening(hair,iterations=1)
    leather=al&(Y>y0+H*.16)&(Y<y0+H*.70)&(h<.11)&(s>.40)&(v<.60)&(v>.06)
    leather=nd.binary_fill_holes(nd.binary_closing(nd.binary_opening(leather,iterations=1),iterations=4))&al
    leather&=~((h<.11)&(s<.55)&(v>.5))
    metal=al&(s<.30)&(L>.18)&~leather&~head
    return dict(hair=hair,leather=leather,metal=metal)
def tint(a,mask,col,keep=.25):
    # garde la lumière, change la teinte (multiplication douce)
    L=lum(a)[...,None];c=np.array(col)/255
    new=np.clip(L*1.9*c*(1-keep)+a[...,:3]*keep,0,1)
    o=a.copy();o[...,:3]=np.where(mask[...,None],new,a[...,:3]);return o

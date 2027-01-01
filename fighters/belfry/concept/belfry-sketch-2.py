import sys
from PIL import Image,ImageDraw,ImageFont
C=dict(k='#0c0814',n0='#1c1848',n1='#2a3486',n2='#3f5cc4',n3='#7aa0ec',b0='#a4521c',b1='#e89c22',b2='#ffe066',c0='#b0908f',c1='#f2e2c6',r0='#6e3b24',r1='#c48646',p0='#a8426e',e='#ffe066',w='#ffffff')
OUT=(12,8,20,255)
def new(w,h):
    im=Image.new('RGBA',(w,h));return im,ImageDraw.Draw(im)
def outline(im):
    a=im.getchannel('A').load();o=im.copy();q=o.load();w,h=im.size
    for y in range(h):
        for x in range(w):
            if not a[x,y] and any(0<=x+i<w and 0<=y+j<h and a[x+i,y+j] for i,j in((1,0),(-1,0),(0,1),(0,-1))):q[x,y]=OUT
    return o
def P(d,c,*l):d.polygon(l,C[c])
def R(d,c,x0,y0,x1,y1):d.rectangle([x0,y0,x1,y1],C[c])
def L(d,c,*l,w=1):d.line(l,C[c],w)
def layer(base,fn):
    t,d=new(*base.size);fn(d);base.alpha_composite(outline(t))
def head(x,y,angry=False):
    def f(d):
        # ears swept back, big flat planes
        P(d,'n1',(x-5,y-2),(x-12,y-7),(x-13,y-11),(x-7,y-10),(x-1,y-5));P(d,'p0',(x-6,y-5),(x-11,y-8),(x-11,y-9),(x-6,y-8))
        P(d,'n2',(x-1,y-4),(x-2,y-10),(x+1,y-14),(x+5,y-9),(x+6,y-3));P(d,'p0',(x+1,y-6),(x+1,y-10),(x+3,y-8),(x+4,y-5))
        # blocky skull with a heavy brow
        P(d,'n1',(x-7,y-3),(x-4,y-6),(x+5,y-6),(x+8,y-3),(x+8,y+2),(x+5,y+6),(x-4,y+6),(x-7,y+2))
        P(d,'n2',(x-3,y-6),(x+5,y-6),(x+8,y-3),(x+7,y-2),(x-4,y-2));L(d,'n3',(x-2,y-6),(x+5,y-6))
        P(d,'n0',(x-7,y+1),(x-2,y+3),(x-2,y+6),(x-4,y+6))
        P(d,'c1',(x+1,y+2),(x+9,y+1),(x+9,y+3),(x+6,y+6),(x+2,y+6));R(d,'c0',x+2,y+6,x+6,y+6)
        R(d,'p0',x+8,y-1,x+9,y+1)
        R(d,'e',x+1,y-1,x+5,y+1);R(d,'k',x+4,y-1,x+5,y+1);L(d,'k',(x,y-2),(x+4,y-2),(x+6,y-1));d.point((x+1,y+1),C['n1'])
        if angry:P(d,'k',(x+3,y+3),(x+8,y+3),(x+6,y+5),(x+4,y+5));d.point((x+7,y+3),C['w']);d.point((x+4,y+3),C['w'])
        else:
            L(d,'k',(x+4,y+4),(x+8,y+3));d.point((x+5,y+5),C['w'])
    return f
def ruff(x,y):
    def f(d):
        P(d,'c1',(x-8,y),(x+7,y),(x+10,y+4),(x+6,y+4),(x+5,y+7),(x+1,y+5),(x-2,y+8),(x-4,y+4),(x-9,y+6))
        P(d,'c0',(x-9,y+6),(x-8,y+3),(x-4,y+3),(x-5,y+5));P(d,'c0',(x-2,y+8),(x-2,y+5),(x,y+5));P(d,'c0',(x+5,y+7),(x+3,y+5),(x+6,y+4))
    return f
def rope(x0,x1,y):
    def f(d):
        R(d,'r1',x0,y,x1,y+2);R(d,'r0',x0,y+2,x1,y+2)
        for x in range(x0+2,x1,4):L(d,'r0',(x,y),(x-1,y+1))
    return f
def tail(*l):
    def f(d):
        L(d,'r1',*l,w=2);x,y=l[-1];P(d,'r1',(x,y-1),(x-4,y-1),(x-3,y+1),(x-5,y+3),(x-2,y+3),(x,y+2));L(d,'r0',(x-4,y+3),(x-2,y+2))
    return f
def closed():
    im,_=new(56,50);x=27
    def feet(d):
        P(d,'n0',(x-9,38),(x-3,38),(x-3,43),(x-11,43));P(d,'n1',(x+4,38),(x+10,38),(x+14,43),(x+4,43));R(d,'c1',x+12,43,x+13,43);R(d,'c1',x+9,43,x+10,43);R(d,'c0',x-4,43,x-4,43)
    layer(im,feet);layer(im,tail((x-12,29),(x-16,29),(x-19,32)))
    def bell(d):
        P(d,'n1',(x-7,17),(x+7,17),(x+12,20),(x+13,24),(x+13,30),(x+15,34),(x+19,37),(x+19,40),(x-20,40),(x-20,37),(x-16,34),(x-14,30),(x-14,24),(x-12,20))
        P(d,'n2',(x+2,18),(x+8,18),(x+12,22),(x+13,29),(x+16,35),(x+6,35),(x+3,28));P(d,'n3',(x+7,20),(x+10,22),(x+10,28),(x+13,35),(x+10,35),(x+7,28))
        P(d,'n0',(x-7,18),(x-12,22),(x-14,29),(x-19,35),(x-10,35),(x-7,28))
        R(d,'n1',x-20,37,x+19,38);R(d,'n2',x+2,37,x+19,38);R(d,'n0',x-20,39,x+19,40)
        P(d,'b1',(x+2,30),(x+6,40),(x+2,40));L(d,'b2',(x+2,31),(x+4,37));L(d,'k',(x+1,20),(x+1,40))
    layer(im,bell);rope(x-13,x+13,27)(ImageDraw.Draw(im));L(ImageDraw.Draw(im),'n0',(x-13,30),(x+13,30))
    layer(im,ruff(x+1,19));layer(im,head(x+3,14))
    o,_=new(56,50);o.paste(im,(0,0));return o
    return im
def opened():
    im,_=new(104,54);x=50
    def far(d):
        s=(x-4,26)
        P(d,'b1',s,(x-16,10),(x-40,5),(x-37,17),(x-42,26),(x-31,26),(x-30,36),(x-20,32),(x-14,40),(x-5,38))
        P(d,'b2',s,(x-16,10),(x-38,6),(x-36,12),(x-18,15));P(d,'b0',(x-5,38),(x-14,40),(x-20,32),(x-17,24),(x-4,30));P(d,'b0',(x-31,26),(x-30,36),(x-27,35),(x-19,16))
        L(d,'n1',s,(x-16,10),(x-41,4),w=3);P(d,'c1',(x-41,3),(x-45,1),(x-42,6))
    layer(im,far)
    layer(im,tail((x-7,38),(x-13,43),(x-20,43)))
    def legs(d):
        P(d,'n0',(x-5,37),(x+2,38),(x-4,43),(x-13,50),(x-20,50),(x-18,47),(x-12,45));P(d,'n1',(x,37),(x+9,36),(x+15,41),(x+13,47),(x+20,50),(x+9,50),(x+8,43));P(d,'n2',(x+6,37),(x+9,36),(x+14,41),(x+12,43));R(d,'c1',x+18,50,x+19,50);R(d,'c1',x+15,50,x+16,50);R(d,'c0',x-19,50,x-18,50)
    layer(im,legs)
    def torso(d):P(d,'n1',(x-5,22),(x+9,22),(x+9,32),(x+7,39),(x-5,39),(x-6,30));P(d,'n2',(x+3,24),(x+9,24),(x+8,32),(x+3,32));P(d,'n0',(x-5,26),(x-2,28),(x-3,39),(x-5,39))
    layer(im,torso);layer(im,rope(x-6,x+8,34))
    def near(d):
        s=(x+7,26)
        P(d,'b1',s,(x+20,14),(x+45,19),(x+38,26),(x+39,35),(x+29,32),(x+25,42),(x+18,35),(x+9,36))
        P(d,'b2',s,(x+20,15),(x+43,20),(x+39,24),(x+20,20));P(d,'b0',(x+9,36),(x+18,35),(x+20,38),(x+20,28),(x+9,30));P(d,'b0',(x+29,32),(x+39,35),(x+39,32),(x+24,21))
        L(d,'n2',s,(x+20,14),(x+45,18),w=3);L(d,'n3',(x+21,13),(x+43,17));P(d,'c1',(x+45,17),(x+50,19),(x+45,20))
    layer(im,near);layer(im,ruff(x+4,21));layer(im,head(x+9,16,True))
    return im
if __name__=='__main__':
    a,b=closed(),opened();a=a.crop(a.getbbox());b=b.crop(b.getbbox());K=10
    W,H=1640,860;im=Image.new('RGB',(W,H),'#8fc7dc');d=ImageDraw.Draw(im)
    F=lambda n,bd=1:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if bd else ''),n)
    d.rectangle([0,620,W,H],fill='#4d6a58');d.rectangle([0,620,W,632],fill='#9cc46c')
    up=lambda s,k:s.resize((s.width*k,s.height*k),0)
    A,B=up(a,K),up(b,K);im.paste(A,(50,622-A.height),A);im.paste(B,(W-50-B.width,622-B.height),B)
    d.text((40,28),'Belfry, second sketch',fill='#14152b',font=F(34))
    def sil(s):
        q=Image.new('RGBA',s.size,OUT);q.putalpha(s.getchannel('A'));return q
    x=40
    for s in(a,b,sil(a),sil(b)):
        q=up(s,2);im.paste(q,(x,800-q.height),q);x+=q.width+30
    d.text((x,715),'Game size and outline',fill='white',font=F(20));d.text((x,745),'Concept sketch, not a game sprite',fill='white',font=F(20,0))
    im.save(sys.argv[1]);print(a.size,b.size)

import sys
from PIL import Image,ImageDraw,ImageFont
C=dict(k='#0b0a18',n0='#141a3c',n1='#1f2a5c',n2='#31418a',n3='#4a60b4',b0='#8a5a1c',b1='#d1962c',b2='#f6cf5a',
 c0='#a79a8c',c1='#dcd0ba',c2='#f6efdd',r0='#6b4a30',r1='#a87c4c',r2='#cfa770',p='#c9788a',e='#ffe9a0')
def new(w,h):
    im=Image.new('RGBA',(w,h));return im,ImageDraw.Draw(im)
def outline(im):
    a=im.getchannel('A').load();o=im.copy();q=o.load();w,h=im.size
    for y in range(h):
        for x in range(w):
            if not a[x,y] and any(0<=x+i<w and 0<=y+j<h and a[x+i,y+j] for i,j in((1,0),(-1,0),(0,1),(0,-1))):q[x,y]=(11,10,24,255)
    return o
def pts(d,c,l):
    for p in l:d.point(p,C[c])
def head(d,x,y):
    d.polygon([(x-7,y-1),(x-11,y-8),(x-10,y-14),(x-5,y-10),(x-1,y-5)],C['n1']);d.polygon([(x-7,y-4),(x-9,y-8),(x-9,y-11),(x-5,y-7)],C['p'])
    d.polygon([(x,y-5),(x+3,y-10),(x+8,y-14),(x+9,y-8),(x+7,y-2)],C['n2']);d.polygon([(x+3,y-5),(x+5,y-9),(x+7,y-11),(x+7,y-7),(x+6,y-4)],C['p'])
    d.ellipse([x-8,y-6,x+8,y+6],C['n1']);d.ellipse([x-6,y-6,x+7,y+2],C['n2']);d.line([x-2,y-5,x+4,y-5],C['n3'])
    d.ellipse([x+2,y+1,x+9,y+6],C['c1']);d.line([x+4,y+1,x+8,y+1],C['c2'])
    d.rectangle([x+7,y,x+9,y+1],C['p']);d.point((x+8,y-1),C['p']);d.line([x+5,y+4,x+8,y+4],C['k']);d.point((x+6,y+5),C['c2'])
    d.rectangle([x+2,y-3,x+5,y-1],C['e']);d.rectangle([x+4,y-3,x+5,y-1],C['k']);d.line([x+1,y-4,x+5,y-4],C['k'])
def ruff(d,x,y):
    d.polygon([(x-9,y-1),(x+9,y-1),(x+11,y+3),(x+7,y+3),(x+6,y+7),(x+3,y+4),(x,y+8),(x-3,y+4),(x-6,y+7),(x-7,y+3),(x-11,y+4)],C['c1'])
    d.line([x-8,y-1,x+8,y-1],C['c2']);d.line([x-7,y,x+6,y],C['c2'])
    pts(d,'c0',[(x-9,y+3),(x-6,y+5),(x-6,y+6),(x-3,y+3),(x,y+6),(x,y+7),(x+3,y+3),(x+6,y+5),(x+6,y+6),(x+9,y+2)])
def rope(d,x0,x1,y):
    for x in range(x0,x1+1):
        for j in range(4):d.point((x,y+j),C['r0' if j==3 or (x+j)%4==0 else 'r2' if (x+j)%4==2 and j<2 else 'r1'])
def tail(d,l):
    for i,(x,y) in enumerate(l):
        d.rectangle([x,y,x+2,y+1],C['r1']);d.point((x,y),C['r2' if i%2 else 'r0'])
    x,y=l[-1];pts(d,'r2',[(x-1,y+2),(x-2,y+4),(x+1,y+2),(x+1,y+3),(x+1,y+4),(x+3,y+2),(x+4,y+3)]);pts(d,'r1',[(x-1,y+3),(x,y+2),(x+2,y+2),(x+3,y+3)])
def closed():
    im,d=new(60,54);x=31
    d.rectangle([x-7,47,x-2,50],C['n0']);d.rectangle([x+3,47,x+9,50],C['n1']);pts(d,'c1',[(x-3,50),(x+8,50),(x+6,50)])
    R=[(8,20),(12,23),(13,28),(13,35),(14,39),(17,43),(21,46)]
    d.polygon([(x-u,v) for u,v in R]+[(x-20,48),(x,49),(x+20,48)]+[(x+u,v) for u,v in R[::-1]],C['n1'])
    d.polygon([(x+1,20),(x+8,20),(x+11,24),(x+11,35),(x+15,43),(x+18,46),(x+4,47),(x+3,30)],C['n2'])
    d.polygon([(x+7,24),(x+9,24),(x+9,34),(x+12,42),(x+9,42),(x+7,35)],C['n3'])
    d.polygon([(x-8,20),(x-12,24),(x-13,35),(x-20,46),(x-12,47),(x-8,36)],C['n0'])
    d.line([(x+1,26),(x+1,38),(x+3,48)],C['k']);d.line([(x+2,41),(x+4,48)],C['b1'])
    d.line([(x-5,38),(x-8,46)],C['n0'])
    d.rectangle([x-20,46,x+20,48],C['n1']);d.line([x-20,46,x+20,46],C['n3']);d.line([x-20,48,x+20,48],C['n0']);d.point((x+4,47),C['b2'])
    rope(d,x-13,x+13,32);tail(d,[(x-16,33),(x-19,34),(x-22,36),(x-24,38)])
    ruff(d,x,20);head(d,x+1,15)
    return outline(im)
def opened():
    im,d=new(96,60);x=46
    # far wing, behind
    def wing(t,arm,fing,lin,mid):
        d.polygon([arm]+t,C[lin])
        for f in fing:d.line([arm,f],C[mid])
    sh=(x-4,25)
    d.polygon([sh,(x-20,12),(x-38,8),(x-41,22),(x-36,27),(x-35,37),(x-27,37),(x-23,45),(x-16,41),(x-8,46)],C['b1'])
    d.polygon([sh,(x-20,12),(x-36,9),(x-36,14),(x-20,18)],C['b2'])
    d.polygon([(x-8,46),(x-16,41),(x-23,45),(x-25,40),(x-15,35),(x-5,36)],C['b0'])
    for f in((x-41,22),(x-35,37),(x-23,45)):d.line([(x-20,13),f],C['b0'])
    d.line([sh,(x-20,12),(x-38,8)],C['n2'],3)
    sh=(x+5,25)
    d.polygon([sh,(x+19,15),(x+41,17),(x+42,29),(x+35,31),(x+32,40),(x+25,38),(x+19,45),(x+13,41),(x+7,45)],C['b1'])
    d.polygon([sh,(x+19,15),(x+39,18),(x+37,22),(x+19,21)],C['b2'])
    d.polygon([(x+7,45),(x+13,41),(x+19,45),(x+21,40),(x+14,35),(x+6,35)],C['b0'])
    for f in((x+42,29),(x+32,40),(x+19,45)):d.line([(x+19,16),f],C['b0'])
    d.line([sh,(x+19,15),(x+41,17)],C['n3'],3);d.rectangle([x+41,15,x+43,16],C['c1']);d.rectangle([x-40,6,x-39,7],C['c1'])
    tl,td=new(96,60);tail(td,[(x-8,38),(x-10,41),(x-13,43),(x-16,45),(x-19,46),(x-22,46),(x-25,46)]);tl=outline(tl);im.alpha_composite(tl);d=ImageDraw.Draw(im)
    # legs, lunge
    d.polygon([(x-5,40),(x+1,40),(x-6,48),(x-12,55),(x-17,55),(x-15,52),(x-10,48)],C['n0'])
    d.polygon([(x,40),(x+7,40),(x+12,47),(x+11,52),(x+17,55),(x+8,55),(x+6,48)],C['n1']);d.line([(x+7,42),(x+11,47)],C['n2'])
    pts(d,'c1',[(x+15,55),(x+13,55),(x-16,55),(x-14,55)])
    d.polygon([(x-6,24),(x+7,24),(x+6,34),(x+7,42),(x-5,42),(x-5,34)],C['n1']);d.polygon([(x+1,26),(x+6,26),(x+5,34),(x+1,34)],C['n2'])
    rope(d,x-6,x+7,35);
    ruff(d,x+1,24);head(d,x+3,18)
    return outline(im)
if __name__=='__main__':
    a,b=closed(),opened();K=9;S=2
    W,H=1560,900;im=Image.new('RGB',(W,H),'#c9d2dc');d=ImageDraw.Draw(im)
    F=lambda n,bd=1:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if bd else ''),n)
    d.rectangle([0,690,W,H],fill='#aab6c4')
    up=lambda s,k:s.resize((s.width*k,s.height*k),0)
    A,B=up(a,K),up(b,K)
    im.paste(A,(60,690-51*K),A);im.paste(B,(620,690-56*K),B)
    d.text((40,30),'Belfry, first sketch',fill='#1a1d35',font=F(34))
    d.text((312,715),'Cloak closed',fill='#1a1d35',font=F(22),anchor='ma');d.text((1050,715),'Cloak snapped open',fill='#1a1d35',font=F(22),anchor='ma')
    def sil(s):
        q=Image.new('RGBA',s.size,(11,10,24,255));q.putalpha(s.getchannel('A'));return q
    x=40
    for s,k in((sil(a),2),(sil(b),2),(a,2),(b,2)):
        q=up(s,k);im.paste(q,(x,890-q.height),q);x+=q.width+24
    d.text((x+10,800),'Outline check and in-game size',fill='#1a1d35',font=F(18));d.text((x+10,828),'Concept sketch. Face, ears and height are open.',fill='#3a4058',font=F(18,0))
    im.save(sys.argv[1]);print(a.getbbox(),b.getbbox())

"""Second logo set: one idea per mark, flat shapes, three colors at most.
Reuses the geometry helpers in logos.py. Writes brand/logos2/{key}-{dark,light,mono}.svg
for the bare mark and {key}-name-* for the mark locked up with the name."""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from logos import *
A=F+'-variable/archivo/files/archivo-latin-standard-normal.woff2'
FONTS['blk']=load(A,wght=900,wdth=125);FONTS['lab']=load(A,wght=750,wdth=125)
PAL2={'dark':dict(main='#FFF3DB',red='#EE2B24',gold='#FFBC3B',cut='#EE2B24'),'light':dict(main='#14211D',red='#E0231C',gold='#F2A313',cut='#E0231C')}
def skew(sh,k=.18): return [[tuple((p[0]-p[1]*k,p[1]) for p in s) for s in c] for c in sh]
def mir(sh): return tf(sh,sx=-1,sy=1)
UPG='M0,-210C30,-172 62,-132 84,-82C110,-22 94,50 48,80H-48C-94,50 -110,-22 -84,-82C-62,-132 -30,-172 0,-210Z'
def base(y=92,w=100,g=9): # screw thread: two bars and a tip
    return rect(-w/2,y,w,21,8)+rect(-w*.42,y+21+g,w*.84,21,8)+rect(-w*.2,y+42+2*g,w*.4,15,7)
def c9(x,y,s,r=0,flip=False): # small clean bulb, point down
    g=tf(P(UPG),0,0,1,180);k=tf(base(),0,0,1,180);return tf(k,x,y,s,r),tf(g,x,y,s,r)
def peak():
    g=P(UPG);cap=[(-140,-260),(140,-260),(140,14),(50,-88),(6,-10),(-36,-92),(-140,14)]
    return [('clip',g,[(poly([(-200,-300),(200,-300),(200,100),(-200,100)]),'red'),(grow(poly(cap),7),None),(poly(cap),'main')]),(base(),'main')]
def outlet():
    return [(rect(-122,-52,244,214,44),'red'),(rect(-72,-14,33,86,6),None),(rect(39,-14,33,72,6),None),
     (P('M-24,138V108A24,24 0 0 1 24,108V138Z'),None),
     (poly([(0,-216),(204,-46),(204,12),(0,-158),(-204,12),(-204,-46)]),'main')]
def buck():
    k=tf(P(UPG),0,40,1.02,180);L=[]
    an=[stroke('M30,-74C84,-78 128,-108 138,-168C142,-196 136,-222 122,-246',19),stroke('M78,-88C88,-122 80,-162 62,-192',19),stroke('M130,-134C158,-146 176,-168 180,-200',19)]
    from fontTools.pens.recordingPen import DecomposingRecordingPen as R
    for p in an:
        for sx in(1,-1):
            q=pathops.Path();r=R(None);p.draw(r);sh=tf(rec2c(r.value),sx=sx,sy=1);L.append((sh,'main'))
    ear=P('M84,-34C112,-70 158,-78 192,-62C176,-26 134,-6 92,-10Z')
    L+=[(ear,'main'),(mir(ear),'main'),(grow(k,9),None),(k,'red')]
    L+=[(rect(-44,-84,88,20,8),'main'),(rect(-34,-118,68,20,8),'main')]
    return L
def match():
    g=P(UPG);st=rect(-15,-30,30,330,4);hd=P('M0,-92C26,-66 32,-40 26,-14C20,4 -20,4 -26,-14C-32,-40 -26,-66 0,-92Z')
    L=[(g,'red'),(grow(st+hd,10),None),(st,'main'),(hd,'gold')]
    L+=[(rect(-50,92,100,21,8),'main'),(rect(-42,122,84,21,8),'main')]
    return [(tf(s,r=24) if isinstance(s,list) else s,c) for s,c in [(x if isinstance(x,list) else from_po(x),c) for x,c in L]]
def from_po(p):
    r=DecomposingRecordingPen(None);p.draw(r);return rec2c(r.value)
SPADE='M0,-150C24,-96 128,-48 128,34C128,92 62,108 24,72H-24C-62,108 -128,92 -128,34C-128,-48 -24,-96 0,-150Z'
def ace():
    L=[(rect(-190,-265,380,530,40),'red'),(tf(P(SPADE),0,-22,1.12),None),(tf(base(0,92,10),0,74),None)]
    for r in(0,180): L.append((tf(T('blk','A',84,x=-140,y=-176).sh,r=r),None))
    return [(tf(q,r=0),c) for q,c in L]
def skull():
    cr=P('M0,-190C104,-190 168,-118 168,-30C168,34 134,62 112,84C100,96 98,106 98,120H-98C-98,106 -100,96 -112,84C-134,62 -168,34 -168,-30C-168,-118 -104,-190 0,-190Z')
    eye=tf(P(UPG),72,-10,.37,207)
    return [(cr,'main'),(eye,'cut'),(mir(eye),'cut'),(poly([(0,40),(19,80),(0,71),(-19,80)]),'cut'),
      (rect(-88,131,176,23,9),'main'),(rect(-76,164,152,23,9),'main'),(rect(-36,197,72,17,8),'main')]
def quote(cap,xe): # bulb apostrophe: one solid socket, one glass, cap height tall
    k=cap/353;x=xe-.36*cap;f=lambda q:tf(q,x,-210*k,k)
    return [(f(rect(-46,-143,92,46,10)),'main'),(f(tf(P(UPG),0,0,1,180)),'red')]
def em():
    t=T('blk','EM',300,track=-4,anchor='l')
    return [(skew(t.sh),'main')]+[(skew(q),c) for q,c in quote(-t.top,0)]
def word(x=0,y=0,s=1,label=False):
    a=T('blk','LIGHT',200,track=-3,anchor='l');b=T('blk','EM_UP',200,track=-3,anchor='l')
    H=-a.top;W=a.w;ins=.66*H;f=W/(b.w+ins);lead=24;y2=lead+H*f
    R=[(a.sh,'main'),(tf(b.sh,ins*f,y2,f),'main')]+[(tf(q,0,y2),c) for q,c in quote(H*f,ins*f)]
    tot=y2
    if label:
        t=T('lab','HOLIDAY LIGHTS',44,track=9,anchor='l');k=W/t.w;h=-t.top*k;tot=y2+30+h;R.append((tf(t.sh,0,tot,k),'red'))
    return [(tf(skew(q),x,y,s),c) for q,c in R],W*s,(H+tot)*s,H*s
def wordmark(): return word()[0]
def wire():
    g=tf(P(UPG),-42,-222,.52);k=rect(-67,-169,50,18,6)
    return [(stroke('M-262,96H-164L-42,-96L12,-10L46,-62L148,96H190',36,'round','miter'),'main'),
     (rect(178,46,86,100,24),'main'),(rect(254,64,56,18,5),'main'),(rect(254,110,56,18,5),'main'),(k,'main'),(g,'red')]
def arrow():
    k,g=c9(0,58,.8);return [(poly([(0,-236),(214,-22),(150,42),(0,-108),(-150,42),(-214,-22)]),'main'),(k,'main'),(g,'red')]
MARKS=[('01-first-peak','First Peak',peak),('02-outlet-house','House Current',outlet),('03-buck','Big Buck',buck),('04-strike','Strike',match),('05-ace','Ace',ace),
 ('06-skull','Lights Out',skull),('07-em',"'Em",em),('08-wordmark','Wordmark',wordmark),('09-live-wire','Live Wire',wire),('10-up','Up',arrow)]
def write(out,key,L):
    fl=flatten(L);b=bounds([p for p,_ in fl]);m=max(b[2]-b[0],b[3]-b[1])*.02
    vb=f'{b[0]-m:.1f} {b[1]-m:.1f} {b[2]-b[0]+2*m:.1f} {b[3]-b[1]+2*m:.1f}';h=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="Light \'Em Up Holiday Lights">'
    for th in PAL2: open(f'{out}/{key}-{th}.svg','w').write(h+''.join(f'<path fill="{PAL2[th][r]}" d="{d(p)}"/>' for p,r in fl)+'</svg>')
    acc=pathops.Path()
    for p,r in L: acc=pathops.op(acc,p,U if r and r!='cut' else D_)
    open(f'{out}/{key}-mono.svg','w').write(h+f'<path fill="currentColor" d="{d(acc)}"/></svg>');return b
def main2(only=None):
    out=ROOT+'/brand/logos2';os.makedirs(out,exist_ok=True)
    for key,name,fn in MARKS:
        if only and only not in key: continue
        L=list(expand(fn()));b=write(out,key,L)
        if key[:2]=='07': continue
        if key[:2]=='08': write(out,key+'-name',list(expand(word(label=True)[0]))); continue
        W,w,h,H=word(label=True);s=(b[3]-b[1])*.7/h;g=(b[3]-b[1])*.14
        W,w,h,H=word(b[2]+g+20,0,s,True);dy=(b[1]+b[3])/2-(h/2-H)
        write(out,key+'-name',L+list(expand([(tf(q,0,dy),c) for q,c in W])))
        print(key)
if __name__=='__main__': main2(sys.argv[1] if len(sys.argv)>1 else None)

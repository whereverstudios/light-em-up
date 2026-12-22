"""Light 'Em Up logo generator. Every mark is outlined, flattened vector art:
layers are boolean-subtracted from what sits under them, so nothing relies on a
background color and the one-color version is a single cut-ready path."""
import math, os, json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.svgLib.path import parse_path
from fontTools.varLib.instancer import instantiateVariableFont
import pathops
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F=ROOT+'/node_modules/@fontsource'
def load(p,**ax):
    f=TTFont(p)
    return instantiateVariableFont(f,ax) if ax else f
FONTS={'bowlby':load(F+'/bowlby-one/files/bowlby-one-latin-400-normal.woff2'),
 'script':load(F+'/shrikhand/files/shrikhand-latin-400-normal.woff2'),
 'slab':load(F+'/alfa-slab-one/files/alfa-slab-one-latin-400-normal.woff2'),
 'varsity':load(F+'/graduate/files/graduate-latin-400-normal.woff2'),
 'wide':load(F+'-variable/archivo/files/archivo-latin-standard-normal.woff2',wght=800,wdth=118),
 'cond':load(F+'-variable/archivo/files/archivo-latin-standard-normal.woff2',wght=800,wdth=75)}
# ---------- geometry: a shape is a list of contours, a contour is a list of cubic segs
def lerp(a,b,t): return (a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
def line(a,b): return (a,lerp(a,b,1/3),lerp(a,b,2/3),b)
def quad(a,q,b): return (a,lerp(a,q,2/3),lerp(b,q,2/3),b)
def rec2c(rec):
    out=[];cur=None;st=None;p=None
    for op,ar in rec:
        if op=='moveTo': cur=[];out.append(cur);p=st=ar[0]
        elif op=='lineTo':
            if ar[0]!=p: cur.append(line(p,ar[0]))
            p=ar[0]
        elif op=='curveTo': cur.append((p,)+tuple(ar));p=ar[-1]
        elif op=='qCurveTo':
            pts=list(ar)
            if pts[-1] is None:
                pts=pts[:-1];s=lerp(pts[-1],pts[0],.5);p=st=s;pts=pts+[s]
                if cur is None: cur=[];out.append(cur)
            for i in range(len(pts)-1):
                q=pts[i];e=pts[i+1] if i==len(pts)-2 else lerp(pts[i],pts[i+1],.5)
                cur.append(quad(p,q,e));p=e
        elif op in('closePath','endPath'):
            if p!=st and op=='closePath': cur.append(line(p,st))
            p=st
    return [c for c in out if c]
def split(s,n):
    r=[]
    for i in range(n):
        t0,t1=i/n,(i+1)/n
        def B(a,b,c):
            f=lambda k:((1-a)*(1-b)*(1-c)*s[0][k]+((a*(1-b)*(1-c)+(1-a)*b*(1-c)+(1-a)*(1-b)*c))*s[1][k]+((a*b*(1-c)+a*(1-b)*c+(1-a)*b*c))*s[2][k]+a*b*c*s[3][k])
            return (f(0),f(1))
        r.append((B(t0,t0,t0),B(t0,t0,t1),B(t0,t1,t1),B(t1,t1,t1)))
    return r
def warp(sh,fn,step=14):
    o=[]
    for c in sh:
        n=[]
        for s in c:
            L=math.dist(s[0],s[3]);k=max(1,min(14,int(L/step)+1))
            for q in split(s,k): n.append(tuple(fn(*p) for p in q))
        o.append(n)
    return o
def tf(sh,x=0,y=0,s=1,r=0,sx=None,sy=None):
    sx=s if sx is None else sx;sy=s if sy is None else sy
    c,n=math.cos(math.radians(r)),math.sin(math.radians(r))
    f=lambda p:(x+(p[0]*sx*c-p[1]*sy*n),y+(p[0]*sx*n+p[1]*sy*c))
    return [[tuple(f(p) for p in s) for s in k] for k in sh]
def shrink(sh,w):
    base=simp(to_po(sh));k=pathops.Path(base);k.stroke(w*2,pathops.LineCap.ROUND_CAP,pathops.LineJoin.MITER_JOIN,4)
    return pathops.op(base,simp(k),pathops.PathOp.DIFFERENCE)
def P(d):
    from fontTools.pens.recordingPen import RecordingPen
    r=RecordingPen();parse_path(d,r)
    v=[(op,ar) for op,ar in r.value]
    return rec2c([(('closePath',()) if op=='endPath' else (op,ar)) for op,ar in v])
def poly(pts): return [[line(pts[i],pts[(i+1)%len(pts)]) for i in range(len(pts))]]
def rect(x,y,w,h,r=0):
    if not r: return poly([(x,y),(x+w,y),(x+w,y+h),(x,y+h)])
    return P(f'M{x+r},{y}H{x+w-r}A{r},{r} 0 0 1 {x+w},{y+r}V{y+h-r}A{r},{r} 0 0 1 {x+w-r},{y+h}H{x+r}A{r},{r} 0 0 1 {x},{y+h-r}V{y+r}A{r},{r} 0 0 1 {x+r},{y}Z')
def circ(x,y,r): return P(f'M{x-r},{y}A{r},{r} 0 1 1 {x+r},{y}A{r},{r} 0 1 1 {x-r},{y}Z')
def bbox(sh):
    X=[p[0] for c in sh for s in c for p in s];Y=[p[1] for c in sh for s in c for p in s]
    return min(X),min(Y),max(X),max(Y)
def to_po(sh):
    p=pathops.Path();pen=p.getPen()
    for c in sh:
        pen.moveTo(c[0][0])
        for s in c: pen.curveTo(*s[1:])
        pen.closePath()
    return p
def simp(p):
    q=pathops.Path(p); q.convertConicsToQuads(.05); q.simplify(fix_winding=True,keep_starting_points=False); return q
def stroke(d_or_sh,w,cap='round',join='round',open_=True):
    p=pathops.Path();pen=p.getPen()
    sh=P(d_or_sh) if isinstance(d_or_sh,str) else d_or_sh
    for c in sh:
        pen.moveTo(c[0][0]); segs=c
        if open_ and isinstance(d_or_sh,str) and 'Z' not in d_or_sh.upper():
            segs=c[:-1] if (c[-1][3]==c[0][0] and len(c)>1) else c
        for s in segs: pen.curveTo(*s[1:])
        pen.endPath() if open_ else pen.closePath()
    p.stroke(w,getattr(pathops.LineCap,cap.upper()+'_CAP'),getattr(pathops.LineJoin,join.upper()+'_JOIN'),4)
    return simp(p)
def curve_pts(fn,n=40): return [fn(i/n) for i in range(n+1)]
def polyline(pts,w,cap='round'):
    p=pathops.Path();pen=p.getPen();pen.moveTo(pts[0])
    # Catmull-Rom to cubic for a smooth cord
    for i in range(len(pts)-1):
        a=pts[max(i-1,0)];b=pts[i];c=pts[i+1];d=pts[min(i+2,len(pts)-1)]
        pen.curveTo((b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6),(c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6),c)
    pen.endPath();p.stroke(w,getattr(pathops.LineCap,cap.upper()+'_CAP'),pathops.LineJoin.ROUND_JOIN,4);return simp(p)
def grow(sh,w):
    base=to_po(sh) if isinstance(sh,list) else pathops.Path(sh)
    base=simp(base);s=pathops.Path(base);s.stroke(w*2,pathops.LineCap.ROUND_CAP,pathops.LineJoin.ROUND_JOIN,4)
    return pathops.op(base,simp(s),pathops.PathOp.UNION)
# ---------- type. "*" reserves a slot for the bulb apostrophe
def text(font,s,size,track=0,slot=.40,kern=None):
    f=FONTS[font];gs=f.getGlyphSet();cm=f.getBestCmap();k=size/f['head'].unitsPerEm
    x=0;out=[];slots=[]
    for i,ch in enumerate(s):
        if ch=='_': x+=.16*size;continue
        if ch=='*': slots.append(x+slot*size/2);x+=slot*size;continue
        g=cm[ord(ch)];pen=DecomposingRecordingPen(gs);gs[g].draw(pen)
        out+=tf(rec2c(pen.value),x,0,sx=k,sy=-k)
        x+=gs[g].width*k+track
        if kern and s[i:i+2] in kern: x+=kern[s[i:i+2]]*size
    return out,x-track,slots
class T:  # centered/anchored text block with cap height
    def __init__(s,font,txt,size,track=0,anchor='m',x=0,y=0,**k):
        sh,w,sl=text(font,txt,size,track,**k)
        ink=bbox(sh);dx={'m':-(ink[0]+ink[2])/2,'l':-ink[0],'r':-ink[2]}[anchor]
        s.sh=tf(sh,x+dx,y);s.slots=[x+dx+v for v in sl];s.y=y
        s.box=bbox(s.sh);s.w=s.box[2]-s.box[0];s.top=s.box[1]
def on_circle(font,txt,size,R,track=0,center=-90,inside=False):
    sh,w,sl=text(font,txt,size,track)
    def f(x,y):
        a=(x-w/2)/R
        if inside:
            t=math.radians(center)-a;r=R+y;  # baseline on R, letters grow toward center
            return (r*math.cos(t),r*math.sin(t))
        t=math.radians(center)+a;r=R-y;return (r*math.cos(t),r*math.sin(t))
    o=warp(sh,f,8);S=[]
    for v in sl:
        a=(v-w/2)/R;t=math.radians(center)+(-a if inside else a);S.append((t,R))
    return o,S,w/R
# ---------- art parts
GLASS='M-8.5,-13C-19,-8 -22,5 -17,17C-12.5,28 -5,34 0,43C5,34 12.5,28 17,17C22,5 19,-8 8.5,-13Z'
SOCK='M-10,-33H10A2,2 0 0 1 12,-31V-15A2,2 0 0 1 10,-13H-10A2,2 0 0 1 -12,-15V-31A2,2 0 0 1 -10,-33Z'
SHINE='M-10.5,-3C-14,4 -12,13 -7.5,20C-9,11 -9.5,4 -6,-4C-7,-6 -9.5,-6 -10.5,-3Z'
def bulb(x,y,s,color,r=0,sock='ink',shine=True,halo=0):
    L=[];g=tf(P(GLASS),x,y,s,r);k=tf(P(SOCK),x,y,s,r)
    if halo: L.append((grow(g+k,halo),None))
    L.append((k,sock))
    gap=tf(rect(-13,-15.5,26,3.2),x,y,s,r);L.append((gap,None))
    L.append((g,color))
    if shine: L.append((tf(P(SHINE),x,y,s,r),'shine'))
    return L
RANGE=[(-215,0),(-150,-78),(-128,-60),(-62,-168),(-8,-84),(8,-96),(26,-78),(80,-140),(128,-74),(148,-88),(215,0)]
def mountains(x,y,s,body='pine',snow='snow'):
    # clean rebuild of his peaks: solid range, faceted caps
    m=tf(poly(RANGE),x,y,s)
    c1=poly([(-62,-168),(-101,-104),(-86,-112),(-77,-86),(-62,-106),(-50,-70),(-40,-100),(-26,-82),(-17,-98)])
    c2=poly([(80,-140),(47,-102),(60,-104),(68,-82),(80,-100),(91,-74),(98,-94),(112,-80),(111,-97)])
    c3=poly([(-150,-78),(-171,-53),(-160,-56),(-150,-40),(-142,-56),(-134,-65)])
    c4=poly([(148,-88),(136,-79.5),(141,-68),(149,-52),(157,-66),(168,-62)])
    return [(m,body)]+[(tf(c,x,y,s),snow) for c in(c1,c2,c3,c4)]
def pine(x,y,h,w=None):
    w=w or h*.46;o=[]
    pts=[(0,-h),(w*.24,-h*.70),(w*.12,-h*.70),(w*.38,-h*.42),(w*.20,-h*.42),(w*.5,-h*.10),(w*.09,-h*.10),(w*.09,0)]
    return poly([(x+a,y+b) for a,b in pts]+[(x-a,y+b) for a,b in reversed(pts[1:])])
def treeline(x0,x1,y,h,n,seed=3,dip=.45):
    o=[];r=seed
    for i in range(n):
        r=(r*16807)%2147483647;t=i/(n-1);e=abs(t-.5)*2
        hh=h*(1-dip+dip*e)*(0.72+0.42*(r%1000)/1000)
        o+=pine(x0+(x1-x0)*t,y,hh,hh*.55)
    return o
MULTI=['red','gold','green','blue','orange']
def strand(p0,p1,sag,n,s,cols=MULTI,w=4,halo=5,cord='ink',ends=True,sock='ink'):
    f=lambda t:(p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t+sag*4*t*(1-t))
    cordp=polyline(curve_pts(f,24),w);L=[(grow(cordp,halo),None)];B=[]
    for i in range(n):
        t=(i+.5)/n;x,y=f(t);x2,y2=f(t+.01);r=math.degrees(math.atan2(y2-y,x2-x))*.6
        B.append((x,y+33*s-1,s,cols[i%len(cols)],r))
    for b in B: L.append((grow(tf(P(GLASS),*b[:3],b[4])+tf(P(SOCK),*b[:3],b[4]),halo),None))
    L.append((cordp,cord))
    for b in B: L+=bulb(b[0],b[1],b[2],b[3],b[4],sock=sock)
    return L
def plug(x,y,s,r=0,c='ink'):
    a=P('M-16,-13H8C18,-13 24,-7 24,0C24,7 18,13 8,13H-16Z');b=rect(-34,-9.5,18,5,1.5)+rect(-34,4.5,18,5,1.5)
    return [(tf(a+b,x,y,s,r),c),(tf(rect(-9,-6,3.4,12,1.5)+rect(-2,-6,3.4,12,1.5),x,y,s,r),None)]
def star(x,y,r,n=5,k=.42,rot=-90):
    return poly([(x+(r if i%2==0 else r*k)*math.cos(math.radians(rot+i*180/n)),y+(r if i%2==0 else r*k)*math.sin(math.radians(rot+i*180/n))) for i in range(2*n)])
# ---------- the ten
def wm_arch(size,bow=.0,font='bowlby',x=0,y=0,arch=0,cols='red',ink='ink',shadow=False,bs=None):
    """main wordmark: LIGHT *EM UP, bulb apostrophe"""
    t=T(font,'LIGHT *EM UP',size,x=0,y=0);W=t.w/2;H=-t.top
    def f(px,py):
        u=px/W;return (x+px,y+py*(1+bow*(1-u*u))+arch*(u*u))
    L=[(warp(t.sh,f),ink)]
    sx=t.slots[0];s=bs or H/76*.80
    X,Y=f(sx-1,-H+33*s-.13*H);L+=bulb(X,Y,s,cols,14)
    return L,t
def L1():
    L=mountains(0,0,1.25)
    L.append((treeline(-262,262,14,74,25,7),None and 'ink'))
    L=mountains(0,0,1.25);tr=treeline(-262,262,14,72,25,7)
    L.insert(0,(grow(tf(poly(RANGE),0,0,1.25),6),'ink'));L+=[(grow(tr+rect(-270,4,540,12),4),None),(tr+rect(-275,2,550,12),'ink')]
    L+=strand((-226,-118),(220,-128),50,7,.70,w=4.5)
    wm,t=wm_arch(98,bow=.16,y=138);L+=wm
    b=T('wide','HOLIDAY LIGHTS',30,9,y=184);L.append((b.sh,'red'))
    g=b.w/2+18;L+=[(rect(-t.w/2,170,t.w/2-g,5),'ink'),(rect(g,170,t.w/2-g,5),'ink')]
    return L
def L2():
    L=[(circ(0,0,104),'red')]
    m=mountains(0,62,.80)
    disc=circ(0,0,92);L.append((disc,'night'))
    L+=[('clip',disc,m+[(treeline(-110,110,92,50,13,5)+rect(-110,70,220,40),'pine2')])]
    L+=strand((-78,-34),(78,-30),30,5,.46,w=3.5,halo=3.5,cord='cream',sock='cream')
    t=T('bowlby','LIGHT *EM UP',92,anchor='l',x=132,y=22);L.append((t.sh,'ink'));s=.70
    L+=bulb(t.slots[0]-1,t.top+33*s-9,s,'red',14)
    b=T('wide','HOLIDAY LIGHTS',34,0,anchor='l',x=134,y=72)
    tr=(t.w-b.w)/13;b=T('wide','HOLIDAY LIGHTS',34,tr,anchor='l',x=134,y=72);L.append((b.sh,'red'))
    return L
def L3():
    s=6.2;g=tf(P(GLASS),0,0,s);L=[(grow(g,14),'ink'),(g,'red')]
    sun=circ(0,-6,46);inner=tf(P(GLASS),0,3,s*.9)
    art=[(sun,'gold')]+mountains(4,92,.62,body='night',snow='cream')+[(grow(treeline(-120,120,112,58,15,11),4),'gap'),(treeline(-120,120,112,58,15,11)+rect(-130,106,260,170),'pine2')]
    L.append((inner,None));L.append((inner,'red'));L.append(('clip',inner,art))
    k=tf(P(SOCK),0,-6,s);L+=[(grow(k,14),'ink'),(k,'pine2')]
    for i in range(3): L.append((rect(-80,-184+i*31,160,10,5),'cream'))
    L.append((grow(P('M-26,-222H26V-240C26,-258 -26,-258 -26,-240Z'),2),'ink'))
    for a in(-62,-38,-14,14,38,62):
        for sg in(1,):
            t=math.radians(90+a+0);x=math.cos(t);y=math.sin(t)
    for i,(a,c) in enumerate([(-28,'gold'),(-4,'red'),(20,'gold'),(44,'red')]):
        for sg in(-1,1):
            t=math.radians(a);cx,cy=0,20;r0=178-(a>30)*14;r1=r0+(44 if i%2 else 34)
            p=[(sg*(r0*math.cos(t)),cy+r0*math.sin(t)),(sg*(r1*math.cos(t)),cy+r1*math.sin(t))]
            L.append((polyline(p,15),c))
    return L
def L4():
    L=[(circ(0,0,262),'ink'),(circ(0,0,250),'red')]
    n=40
    L.append((circ(0,0,228),'cream'));L.append((circ(0,0,221),'night'))
    for i in range(n):
        a=2*math.pi*i/n;L.append((circ(239*math.cos(a),239*math.sin(a),6.4),'gold' if i%2 else 'cream'))
    top,S,w=on_circle('bowlby','LIGHT *EM UP',60,156,2);L.append((top,'cream'))
    th,R=S[0];r=156+27;L+=bulb((r-4)*math.cos(th)-1,(r-4)*math.sin(th),.50,'red2',math.degrees(th)+90+10,sock='cream')
    bt,_,w2=on_circle('wide','HOLIDAY LIGHTS',31,199,5,center=90,inside=True);L.append((bt,'gold'))
    for sg in(-1,1): 
        a=math.radians(90+sg*(math.degrees(w2)/2+12));L.append((star(187*math.cos(a),187*math.sin(a),12),'red2'))
    c=circ(0,0,140);L.append((c,'cream'));c2=circ(0,0,133);L.append((c2,'red'))
    snow=[]
    import random;rd=random.Random(4)
    for _ in range(26):
        a=rd.uniform(math.pi,2*math.pi);r=rd.uniform(50,126);snow+=circ(r*math.cos(a),r*math.sin(a)+6,rd.uniform(1.6,3.2))
    art=[(snow,'cream')]+mountains(0,66,.98,body='night',snow='cream')+[(treeline(-150,150,84,60,17,9)+rect(-150,68,300,90),'pine2')]
    lk=[]
    for i,w in enumerate((120,170,130,80)): lk+=rect(-w/2,88+i*13,w,4,2)
    art.append((lk,'cream'))
    L.append(('clip',c2,art))
    L+=strand((-116,-58),(116,-58),36,6,.46,w=3.5,halo=4,cord='cream',sock='cream',cols=['gold','cream','gold','green','gold','cream'])
    return L
SHIELD='M-150,-196C-118,-178 -84,-180 -58,-200C-40,-190 -20,-184 0,-184C20,-184 40,-190 58,-200C84,-180 118,-178 150,-196L212,-128C190,-92 192,-56 206,-14C226,46 206,104 146,138C96,164 40,168 0,206C-40,168 -96,164 -146,138C-206,104 -226,46 -206,-14C-192,-56 -190,-92 -212,-128Z'
def L5():
    sh=P(SHIELD);inner=shrink(sh,9);core=shrink(sh,16)
    L=[(sh,'ink'),(inner,'cream'),(core,'red')]
    L.append(('clip',core,[(rect(-240,-240,480,143),'night'),(rect(-240,-97,480,8),'cream')]))
    t=T('wide','LAKE TAHOE',36,0);t=T('wide','LAKE TAHOE',36,(276-t.w)/9,y=-122);L.append((t.sh,'cream'))
    u=T('bowlby','LIGHT*EM',96,slot=.38);k=338/u.w;H=-u.top*k
    f=lambda x,y:(x*k,y*k-10);L.append((warp(u.sh,f),'cream'));s=H/76*.86
    L+=bulb(u.slots[0]*k-1,-10-H+33*s-.12*H,s,'gold',12,sock='cream')
    v=T('bowlby','UP',134,2,y=104);L.append((v.sh,'cream'))
    for sg,c in((-1,'gold'),(1,'gold')): L+=bulb(sg*(v.w/2+42),50,.95,c,sg*-10,sock='cream')
    w=T('wide','HOLIDAY LIGHTS',18.5,1.5,y=136);L.append((w.sh,'gold'))
    return L
def L6():
    A=text('script','Light',150)[0];wa=bbox(A);E=text('script','Em Up',150)[0]
    L=[];x2=wa[2]+44;W=A+tf(E,x2-bbox(E)[0],0);bx=bbox(W);cx=(bx[0]+bx[2])/2;R=-7
    W=tf(W,-cx,0);W=warp(W,lambda x,y:(x-.0*y,y-x*.12))
    L+=[(grow(W,13),'red'),(grow(W,0.1),'cream')]
    X=(wa[2]+20)-cx;L+=bulb(X,-X*.12-96,.95,'gold',16,halo=5,sock='ink')
    w=(bx[2]-bx[0])/2;f=lambda t:(-w*.80+t*w*1.86,-(-w*.80+t*w*1.86)*.12+52+16*math.sin(t*math.pi))
    c=polyline(curve_pts(f,20),8)
    e=f(1);cord=polyline(curve_pts(f,20)+[(e[0]+26,e[1]-14),(e[0]+40,e[1]-40),(e[0]+18,e[1]-52),(e[0]+4,e[1]-32),(e[0]+30,e[1]-14),(e[0]+66,e[1]-22)],8)
    L+=[(grow(cord,6),None),(cord,'ink')];L+=plug(e[0]+84,e[1]-26,1.0,172)
    s=f(0);L.append((circ(s[0],s[1],8),'ink'))
    for i in range(7):
        t=.06+i*.142;x,y=f(t);L+=bulb(x,y+33*.7,.7,['gold','red','green','blue','orange'][i%5],-5)
    h=T('wide','HOLIDAY LIGHTS',30,9);L.append((warp(h.sh,lambda x,y:(x+10,y-(x+10)*.12+158)),'ink'))
    return L
def L7():
    t=T('bowlby','LIGHT*EM_UP',128,slot=.36);W=t.w/2;H=-t.top;ap=118
    env=lambda x:H*.86+(ap+20)*(1-abs(x)/W)
    f=lambda x,y:(x,y/H*env(x))
    sh=[]
    L=[(warp(t.sh,f,8),'ink')]
    sl=t.slots[0];L+=bulb(sl-1,-env(sl)+38,1.02,'red',10)
    ov=30;y0=lambda x:-(H*.86+(ap+20)*(1-abs(x)/W))-34
    roof=[(-W-ov,y0(W+ov)),(0,y0(0)),(W+ov,y0(W+ov))]
    p=pathops.Path();pn=p.getPen();pn.moveTo(roof[0]);pn.lineTo(roof[1]);pn.lineTo(roof[2]);pn.endPath();p.stroke(17,pathops.LineCap.BUTT_CAP,pathops.LineJoin.MITER_JOIN,6);p=simp(p)
    L+=[(grow(p,8),None),(p,'red')]
    n=7
    for sg in(-1,1):
        for i in range(n):
            u=(i+.55)/n;x=sg*(W+ov)*u;y=y0(x)-13;a=math.degrees(math.atan((ap+20)/W))*sg
            L+=[(l[0],l[1]) for l in bulb(x+sg*6,y-14,.62,MULTI[(i*2+(sg>0))%5],180+a,sock='ink')]
    L+=bulb(0,y0(0)-28,.8,'gold',180)
    L.append((rect(-W,20,2*W,50,0),'red'))
    b=T('wide','HOLIDAY LIGHTS',32,0);b=T('wide','HOLIDAY LIGHTS',32,(2*W-60-b.w)/13,y=56);L.append((b.sh,'cream'))
    return L
def L8():
    import random;rd=random.Random(12);D=circ(0,-60,190);sn=[]
    for _ in range(44):
        a=rd.uniform(0,2*math.pi);r=180*math.sqrt(rd.random());sn+=circ(r*math.cos(a),-60+r*math.sin(a),rd.uniform(2,4.4))
    L=[(D,'red'),('clip',D,[(sn,'cream')])]
    m=mountains(0,64,1.28,body='pine')
    L+=[(grow(m[0][0],7),None)]+m
    # cabin, straight from the A-frame he lights
    roof=[(-92,70),(0,-40),(92,70)];cab=poly([(-70,70),(0,-18),(70,70),(70,104),(-70,104)])
    L+=[(grow(poly([(-104,82),(0,-46),(104,82),(80,104),(-80,104)]),7),None),(cab,'ink')]
    win=poly([(-5,2),(-5,48),(-42,48)])+poly([(5,2),(5,48),(42,48)])+rect(-52,60,28,24)+rect(24,60,28,24)
    L+=[(win,'gold'),(rect(-13,60,26,44),'red')]
    p=pathops.Path();pn=p.getPen();pn.moveTo(roof[0]);pn.lineTo(roof[1]);pn.lineTo(roof[2]);pn.endPath();p.stroke(13,pathops.LineCap.BUTT_CAP,pathops.LineJoin.MITER_JOIN,6);L.append((simp(p),'ink'))
    for sg in(-1,1):
        for i in range(5):
            u=(i+.8)/5.2;x=sg*92*u;L+=[(circ(x,-40+110*u-1,4.2),'gold')]
    tr=[]
    for x,h in((-232,64),(-206,92),(-176,70),(-150,98),(-122,66),(122,72),(150,100),(178,68),(206,88),(232,60)): tr+=pine(x,104,h,h*.52)
    L+=[(grow(tr,5),None),(tr,'ink')]
    L+=[(rect(-250,104,500,8),'ink')]
    wm,t=wm_arch(92,y=196);L+=wm
    b=T('wide','LAKE TAHOE',28,0);b=T('wide','LAKE TAHOE',28,20,y=238);L.append((b.sh,'red'))
    return L
def L9():
    t=T('slab','LIGHT *EM UP',122,4,slot=.54);W=t.w/2;H=-t.top;R=980
    f=lambda x,y:(((R-y)*math.sin(x/R)),R-(R-y)*math.cos(x/R))
    a=warp(t.sh,f,10);L=[(grow(a,17),'ink'),(grow(a,9),'cream'),(a,'red')]
    sx=t.slots[0];X,Y=f(sx-2,-H+26);L+=bulb(X,Y-6,.98,'gold',14+math.degrees(sx/R),halo=0,sock='ink')
    b=T('slab','ROOFTOP DEPT.',66,6,y=152);L.append((b.sh,'ink'))
    yy=172;L.append((rect(-b.w/2,yy,b.w,6),'red'))
    c=T('wide','HOLIDAY LIGHTS',21,0);c=T('wide','HOLIDAY LIGHTS / LAKE TAHOE',24,0)
    c=T('wide','HOLIDAY LIGHTS / LAKE TAHOE',24,(b.w-c.w)/26,y=212);L.append((c.sh,'ink'))
    p=T('wide','PROPERTY OF',20,8);
    return L
def L10():
    L=[(rect(-210,-140,420,280,34),'ink'),(rect(-201,-131,402,262,27),'red')]
    # stitch line
    st=[];n=0
    def seg(x0,y0,x1,y1,k):
        o=[]
        for i in range(k):
            a=(i+.2)/k;b=(i+.8)/k;o.append(polyline([(x0+(x1-x0)*a,y0+(y1-y0)*a),(x0+(x1-x0)*b,y0+(y1-y0)*b)],3.6))
        return o
    for q in seg(-168,-118,168,-118,17)+seg(-168,118,168,118,17)+seg(-188,-98,-188,98,10)+seg(188,-98,188,98,10): L.append((q,'cream'))
    t=T('bowlby','L*EU',142,slot=.42,x=0,y=36);L.append((t.sh,'cream'));s=1.12
    L+=bulb(t.slots[0]-4,t.top+33*s-12,s,'gold',12,sock='ink')
    L.append((T('wide','HOLIDAY LIGHTS',21,0,y=88).sh,'cream') if False else (T('wide','HOLIDAY LIGHTS',21,(t.w-T('wide','HOLIDAY LIGHTS',21).w)/13,y=82).sh,'cream'))
    return L
LOGOS=[('01-summit','Summit Strand',L1),('02-truck-door','Truck Door',L2),('03-big-bulb','Big Bulb',L3),('04-patch','Night Patch',L4),('05-highway','Highway 50',L5),
 ('06-script','Plug-In Script',L6),('07-roofline','Roofline',L7),('08-red-moon','Red Moon',L8),('09-coach','Rooftop Dept.',L9),('10-cap','Cap Patch',L10)]
PAL={'dark':dict(ink='#FFF3DB',cream='#FFF3DB',snow='#FFF3DB',shine='#FFF3DB',night='#0B1520',gap='#0B1520',red='#EE2B24',red2='#EE2B24',gold='#FFBC3B',green='#25A85F',blue='#2F86F0',orange='#FF7A1F',pine='#2A6B50',pine2='#1F5A43'),
 'light':dict(ink='#14211D',cream='#FFF3DB',snow='#FFF3DB',shine='#FFF3DB',night='#0B1520',gap='#0B1520',red='#DE2019',red2='#DE2019',gold='#FFB22E',green='#178A4B',blue='#1F6FD6',orange='#F2680F',pine='#1D4F3B',pine2='#1F5A43')}
MONO_ON={'ink','red2','red','gold','green','blue','orange','pine','pine2'}   # everything else knocks out
# per-logo mono overrides so shapes stay legible in one ink
MONO={'05-highway':dict(red=0,night=0,cream=1),'02-truck-door':dict(night=0,pine2=1,pine=1,cream=1,red=1),'03-big-bulb':dict(red=0,gold=1,night=1,cream=0,pine2=1,ink=1),
 '04-patch':dict(red=0,cream=1,night=0,gold=1,pine2=1,ink=1,green=1),'06-script':dict(red=1,cream=0),'07-roofline':dict(cream=0),
 '08-red-moon':dict(gold=0,red=1,cream=0),'09-coach':dict(cream=0,red=1,gold=1),'10-cap':dict(red=0,cream=1,gold=1,ink=1)}
U,D_,I=pathops.PathOp.UNION,pathops.PathOp.DIFFERENCE,pathops.PathOp.INTERSECTION
def norm(x): return simp(to_po(x)) if isinstance(x,list) else simp(x)
def expand(L):
    for l in L:
        if l[0]=='clip':
            c=norm(l[1])
            for sh,r in l[2]: yield pathops.op(c,norm(sh),I),r
        else: yield norm(l[0]),l[1]
def flatten(L):
    st=[]
    for p,r in L:
        st=[(pathops.op(q,p,U if s==r else D_),s) for q,s in st]
        if r and not any(s==r for _,s in st): st.append((p,r))
    return [(q,s) for q,s in st if len(list(q.segments))]
def flatten_old(L):
    st=[]
    for p,r in L:
        st=[(pathops.op(q,p,D_),s) for q,s in st]
        if r: 
            if st and st[-1][1]==r: st[-1]=(pathops.op(st[-1][0],p,U),r)
            else: st.append((p,r))
    return [(q,s) for q,s in st if len(list(q.segments))]
def d(p):
    pen=SVGPathPen(None,ntos=lambda v:('%.1f'%v).rstrip('0').rstrip('.') or '0');p.draw(pen);return pen.getCommands()
def bounds(ps):
    b=[p.bounds for p in ps];return min(x[0] for x in b),min(x[1] for x in b),max(x[2] for x in b),max(x[3] for x in b)
def main(only=None):
    out=ROOT+'/brand/logos';meta=[]
    for key,name,fn in LOGOS:
        if only and only not in key: 
            continue
        L=list(expand(fn()));fl=flatten(L)
        b=bounds([p for p,_ in fl]);m=max(b[2]-b[0],b[3]-b[1])*.02
        vb=f'{b[0]-m:.1f} {b[1]-m:.1f} {b[2]-b[0]+2*m:.1f} {b[3]-b[1]+2*m:.1f}'
        for th in('dark','light'):
            body=''.join(f'<path fill="{c}" d="{d(p)}"/>' for p,c in flatten([(p,PAL[th][r] if r else None) for p,r in L]))
            open(f'{out}/{key}-{th}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="Light \'Em Up Holiday Lights">{body}</svg>')
        ov=MONO.get(key,{});acc=pathops.Path()
        for p,r in L:
            on=bool(r) and (bool(ov[r]) if r in ov else r in MONO_ON)
            acc=pathops.op(acc,p,U if on else D_)
        open(f'{out}/{key}-mono.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="Light \'Em Up Holiday Lights"><path fill="currentColor" fill-rule="nonzero" d="{d(acc)}"/></svg>')
        meta.append((key,name));print(key,vb,flush=True)
if __name__=='__main__': main(sys.argv[1] if len(sys.argv)>1 else None)

"""Industrial set. The lettering is an original block alphabet drawn here, not a font.
No pictures of bulbs or houses: the letters are the logo. Writes brand/logos4/."""
import logos2
from logos2 import *
PAL4={'dark':dict(main='#FFFFFF',amb='#FFB000'),'light':dict(main='#101418',amb='#F5A300')}
c=13
G={ # cap height 100, y down
'L':(72,[[(0,0),(31,0),(31,74),(72,74),(72,100),(0,100)]]),
'I':(31,[[(0,0),(31,0),(31,100),(0,100)]]),
'G':(84,[[(c,0),(84-c,0),(84,c),(84,33),(54,33),(54,26),(31,26),(31,74),(54,74),(54,64),(43,64),(43,44),(84,44),(84,100-c),(84-c,100),(c,100),(0,100-c),(0,c)]]),
'H':(84,[[(0,0),(31,0),(31,37),(53,37),(53,0),(84,0),(84,100),(53,100),(53,63),(31,63),(31,100),(0,100)]]),
'T':(77,[[(0,0),(77,0),(77,26),(54,26),(54,100),(23,100),(23,26),(0,26)]]),
'E':(71,[[(0,0),(71,0),(71,25),(31,25),(31,38),(65,38),(65,62),(31,62),(31,75),(71,75),(71,100),(0,100)]]),
'M':(108,[[(0,0),(36,0),(54,40),(72,0),(108,0),(108,100),(78,100),(78,50),(63,82),(45,82),(30,50),(30,100),(0,100)]]),
'U':(84,[[(0,0),(31,0),(31,74),(53,74),(53,0),(84,0),(84,100-c),(84-c,100),(c,100),(0,100-c)]]),
'P':(82,[[(0,0),(82-c,0),(82,c),(82,68-c),(82-c,68),(31,68),(31,100),(0,100)],[(31,25),(31,44),(52,44),(52,25)]]),
"'":(27,[[(0,0),(27,0),(27,26),(12,46),(0,46)]])}
def ln(s,gap=8,space=24):
    x=0;R=[]
    for ch in s:
        if ch==' ': x+=space-gap;continue
        w,ps=G[ch];R.append((ch,tf([k for p in ps for k in poly(p)],x,0)));x+=w+gap
    return R,x-gap
def cat(R,skip=''): return [k for ch,s in R if ch not in skip for k in s]
def lean(sh,k=.2,y0=100): return [[tuple((p[0]-(p[1]-y0)*k,p[1]) for p in s) for s in q] for q in sh]
def label(w,x,y,track=16,size=30):
    t=T('lab','HOLIDAY LIGHTS',size,track=track,anchor='l');k=w/t.w;h=-t.top*k;return tf(t.sh,x,y+h,k),h
def tag(x,y,h,w=1): return tf(cat(ln("'")[0]),x,y,h/100)
def beam():
    # one amber blade is both the I in LIGHT and the apostrophe in 'EM
    x=80;L=cat(ln('L')[0]);g,gw=ln('GHT');e,ew=ln('EM UP',gap=9,space=22);s=gw/ew;X=x+31+8;y2=110
    blade=poly([(x,-34),(x+31,-52),(x+31,y2+100*s-26),(x,y2+100*s-4)])
    lb,h=label(X+gw,0,y2+100*s+13)
    P_=[(L,'main'),(tf(cat(g),X,0),'main'),(tf(cat(e),X,y2,s),'main'),(blade,'amb'),(lb,'main')]
    return [(lean(q),r) for q,r in P_]
def rising():
    a,w=ln("LIGHT 'EM UP",space=30);sh=cat(a);y=lambda x:92-(x+20)/(w+40)*78
    lo=poly([(-60,y(-60)),(w+60,y(w+60)),(w+60,140),(-60,140)]);gap=stroke(f'M-60,{y(-60)}L{w+60},{y(w+60)}',7,'butt')
    lb,h=label(w*.5,w*.5-6,113,20)
    k=lambda q:lean(q)
    base=to_po(k(sh));cut=to_po(k(lo));g=to_po(k(from_po(gap)))
    top=pathops.op(pathops.op(simp(base),simp(cut),D_),simp(g),D_);bot=pathops.op(pathops.op(simp(base),simp(cut),I),simp(g),D_)
    return [(top,'main'),(bot,'amb'),(k(lb),'main')]
def bolt(sc=1,x=0,y=0):
    l=poly([(-96,-190),(4,-190),(-8,-62),(92,-62),(92,-5),(-96,-5)]);r=poly([(-88,5),(100,5),(100,40),(4,235),(20,62),(-88,62)])
    f=lambda q:tf(lean(q,.5,0),x,y,sc);return [(f(l),'main'),(f(r),'amb')]
def boltname():
    a,w=ln('LIGHT');b,bw=ln("'EM UP",gap=8,space=24);s=w/bw;T_=[(cat(a),'main'),(tf(cat(b,"'"),0,110,s),'main'),(tf(cat(b[:1]),0,110,s),'amb')]
    lb,h=label(w,0,110+100*s+13);T_.append((lb,'main'));H=110+100*s+13+h
    return [(tf(lean(q),0,0),r) for q,r in T_]+bolt(H/425,-125,H/2)
def gable():
    a,w=ln('LIGHT',gap=8);P=96
    def f(x,y): return (x,y-P*(1-abs(2*x/w-1)) if y<34.5 else y)
    top=[]
    G['g']=(84,[[(84,35) if t==(84,33) else (54,35) if t==(54,33) else t for t in G['G'][1][0]]])
    a,w=ln('LIgHT',gap=8)
    def f(x,y): return (x,-22) if y==35 else (x,y-P*(1-abs(2*x/w-1)) if y<34.5 else y)
    for q in cat(a): # keep letter edges straight, add a vertex at the ridge and on every stem
        pts=[]
        for s in q:
            A,B=s[0],s[3];ts=[0]+sorted(t for t in [((w/2-A[0])/(B[0]-A[0])) if B[0]!=A[0] else -1,((34.4-A[1])/(B[1]-A[1])) if B[1]!=A[1] else -1,((34.6-A[1])/(B[1]-A[1])) if B[1]!=A[1] else -1] if 0<t<1 and not(35 in (A[1],B[1]) and t!=(w/2-A[0])/((B[0]-A[0]) or 1)))
            pts+=[f(*lerp(A,B,t)) for t in ts]
        top+=poly(pts)
    b,bw=ln("'EM UP");s=w/bw;y2=109;y3=y2+100*s+9
    lb,h=label(w-26,13,y3+10);bar=rect(0,y3,w,h+20)
    o=13;e=26;m=2*P/w;t=27;yb=-P-o+(w/2+e)*m;roof=poly([(w/2,-P-o-t),(w+e,yb-t),(w+e,yb),(w/2,-P-o),(-e,yb),(-e,yb-t)])
    return [(top,'main'),(tf(cat(b,"'"),0,y2,s),'main'),(tf(cat(b[:1]),0,y2,s),'amb'),(bar,'amb'),(lb,None),(roof,'amb')]
def octo(R,k=.30): # chamfered square
    a=R*(1-k*.98);return poly([(-a,-R),(a,-R),(R,-a),(R,a),(a,R),(-a,R),(-R,a),(-R,-a)])
def badge():
    a,w=ln('LEU',gap=9);s=1.09;v=1.9
    return [(octo(190),'amb'),(octo(174),None),(octo(161),'amb'),(lean(tf(cat(a),-w/2*s*.93,-50*v,sx=s*.93,sy=v),.1,0),None)]
def icon():
    X=80;return [(lean(tf(cat(ln('L')[0]),0,0)),'main'),(lean(poly([(X,-34),(X+31,-52),(X+31,134),(X,152)])),'amb')]
def plates():
    a,w=ln('LIGHT');b,bw=ln("'EM UP");s=.74;px,py=20,17
    A=poly([(-px,-py),(w+px-12,-py),(w+px,-py+12),(w+px,100+py),(-px+12,100+py),(-px,100+py-12)])
    hx=w+px-(bw*s+2*px);y=100+py+7;h=100*s+2*15
    B=poly([(hx,y),(w+px,y),(w+px,y+h-12),(w+px-12,y+h),(hx+12,y+h),(hx,y+h-12)])
    t1,h1=label(hx+px-14,-px,0);
    q=[(A,'main'),(cat(a),None),(B,'amb'),(tf(cat(b),hx+px,y+15,s),None)]
    return [(lean(z),r) for z,r in q]
def boltL():
    # same bolt, right side cut parallel to the I so the gap stays even
    return [(poly([(-.5,0),(53.5,0),(12.4,69.2),(58.2,69.2),(52,100),(-50.5,100)]),'main'),
            (poly([(-53.2,108),(50.4,108),(47.1,124.3),(-61.3,229.7),(-5.9,138),(-68.2,138)]),'amb')]
def strike():
    # stacked: the bolt is the L, its amber half drops past the second line
    b=boltL();X=60
    a,w=ln('IGHT');e,ew=ln("'EM UP",gap=8,space=22);s=(w-4)/ew;y2=110;y3=y2+100*s
    lb,h=label(w-8,X+6,y3+12)
    return b+[(lean(tf(cat(a),X,0)),'main'),(lean(tf(cat(e),X+4,y2,s)),'main'),(lean(lb),'main')]
def strikeline():
    b=boltL();X=60
    a,w=ln("IGHT 'EM UP",space=30);lb,h=label(w*.5,X+w*.5-4,113,20)
    return b+[(lean(tf(cat(a),X,0)),'main'),(lean(lb),'main')]
MARKS4=[('27-strike-header','Header',lambda:strikeline()[:-1]),('27-strike','Bolt name',strike),('27-strike-line','Bolt name, one line',strikeline),('21-beam','Beam',beam),('21-beam-icon','Beam icon',icon),('22-rising','Rising',rising),('23-bolt','L-Bolt',lambda:bolt()),('23-bolt-name','L-Bolt',boltname),('24-gable','Gable',gable),('25-octagon','LEU',badge),('26-plates','Plates',plates)]
if __name__=='__main__':
    PAL4['red-dark']=dict(main='#FFFFFF',amb='#E8261D');PAL4['red-light']=dict(main='#101418',amb='#DB1F17')
    logos2.PAL2=PAL4;out=ROOT+'/brand/logos4';os.makedirs(out,exist_ok=True)
    for k,n,f in MARKS4: write(out,k,list(expand(f())))

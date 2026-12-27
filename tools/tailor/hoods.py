"""The shape of a hood, up and down, as distance fields. Shared by garment.py, which cuts it, and atelier.py, which sews it."""
import numpy as np
TOR=.3; HEAD=(0,TOR+.092,0)
clamp = lambda x,a=0.,b=1.: np.clip(x,a,b)
def ease(a,b,x): t=clamp((x-a)/(b-a)); return t*t*(3-2*t)
mix = lambda a,b,t: a+(b-a)*t
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k/4
def smax(a,b,k): return -smin(-a,-b,k)
def egg(x,y,z,c,r):
    l=np.sqrt(((x-c[0])/r[0])**2+((y-c[1])/r[1])**2+((z-c[2])/r[2])**2); return (l-1)*min(r)*np.where(l>1,1,.9)

# A hood that is down is an open sack hung round the neck: from the neck seam the cloth goes down the back, folds, and comes up again to a thick
# hem, so you look into it from above. At the throat the two ends of the hem come together low. A jacket has only the back of it, behind the collar.
RX,RZ,RC,WALL=.064,.062,-.008,.0125
def sack(x,y,z,P):
    """distance, how far out from the neck, the height of the hem and how far out the outside of the sack lies"""
    a=np.arctan2(x/RX,(z-RC)/RZ); b=(1-np.cos(a))/2; out=(np.hypot(x/RX,(z-RC)/RZ)-1)*.063; e=ease(.0,.42,b); k=ease(.35,1,b); up=P.get('bag',False)
    if up: q=ease(.3,.62,b); top=TOR+mix(-.05,.016,q)-.012*k; ro=mix(-.012,.022,q)+.034*k; deep=mix(.02,.045,q)+.085*k**1.7
    else: top=TOR+mix(-.012,.034,ease(0,.36,b))-.014*k; ro=mix(.02,.021,e)+.034*k; deep=mix(.03,.05,e)+.1*k**1.7
    top=top+.004*np.sin(a*3+.9)*k; s=np.clip((top-y)/deep,0,1)
    soft=k*(.0034*np.sin(s*10.5+1.2*np.sin(a*2+.5)-.6)*ease(0,.3,s)*ease(1.1,.6,s)+.0022*np.sin(a*5+y*30+.6))   # the cloth hangs in a few long, uneven swags
    w=ro*(1-s**3.2)**.6+(.004+.016*k)*4*s*(1-s)*(.7+s*.5)+soft; w=np.where(y<top-deep,-.03,w)
    steep=np.sqrt(1+np.clip((ro*1.92*s**2.2/np.maximum(1-s**3.2,.08)**.4-(.004+.016*k)*4*(1-2*s)*.9)/deep,-4,4)**2)
    body=smax((out-w)/steep,y-top,.01); hole=np.maximum((out-w+WALL)/steep,top-deep+WALL*1.1-y); d=smax(body,-hole,.007)
    hem=np.hypot(out-ro+WALL*.42,(y-top+.003)*.8)-WALL*.72; return smin(d,np.where((ro>0),hem,1.),.006),out,top,w
# A hood that is up: full over the helmet, a little spare cloth at the crown, falling wide on to the shoulders. The front ends in a turned hem that
# runs from above the goggles down past the cheeks to the chin.
def brim(y): return mix(.052,.03,ease(HEAD[1]+.05,HEAD[1]-.01,y))+.034*ease(HEAD[1]-.02,TOR+.03,y)
def hooded(x,y,z,P):
    knit=P is not None and not P.get('zip'); h=egg(x,y,z,(0,HEAD[1]+.006,-.01),(.0865,.0865,.1)); h=smin(h,egg(x,y,z,(0,HEAD[1]+.03,-.064),(.046,.054,.06)),.05)
    h=smin(h,egg(x,y,z,(0,HEAD[1]-.045,-.018),(.079,.07,.083)),.04)                                                       # cheeks and nape
    fold=.0018*np.sin((y-TOR)*150+z*40+np.abs(x)*25)*ease(TOR+.075,TOR+.03,y)*ease(.03,-.03,z); h=smin(h,egg(x,y,z,(0,TOR+.01,.004),(.096,.044,.074)),.055)+fold
    chin=TOR+(.004 if knit else .026)+.03*np.clip((x-.02)/.05,0,1)**2; edge=brim(y)+.12*ease(chin+.012,chin-.004,y)
    return h,z-edge

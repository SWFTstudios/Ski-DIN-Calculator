"""How much room each garment leaves round the body as cut: the tightest point per part, in millimetres. Minus means the body would show through."""
import json, numpy as np, garment as G, os
B=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'body.json'))); V=np.array(B['vertices'],float).reshape(-1,3); F=np.array(B['faces']).reshape(-1,3); O=np.array(B['bone']).reshape(len(V),-1); bone=O[:,0]; w=np.array(B['weight'],float).reshape(len(V),-1); W=G.full(O,w/w.sum(1,keepdims=True)) if (O.min()>=0) else None
if __name__=='__main__':
    x=np.abs(V[:,0]); h=1e-4
    for kind,rack,mk in (('top',G.TOPS,G.top_field),('low',G.PANTS,G.pants_field)):
        for n,P in rack.items():
            f=mk(P); g=f(*V.T); gr=np.stack([f(*(V+h*np.eye(3)[i]).T)-g for i in range(3)],1)/h; room=-g/np.maximum(np.linalg.norm(gr,axis=1),.3)*G.M*1000
            t=G.upper.on(x,V[:,1]); q=G.fore.on(x,V[:,1]); arm=bone>=6; arm&=bone<10
            on=dict(hips=(V[:,1]<.02)&(V[:,1]>P.get('hem',-1))&~arm&(x<.15),waist=(V[:,1]>.02)&(V[:,1]<.12)&~arm,chest=(V[:,1]>.12)&(V[:,1]<.25)&~arm,shoulder=(V[:,1]>.25)&(V[:,1]<.31)&(t<.25),upper=arm&(t>.25)&(t<P.get('ends',1)),fore=arm&(q>0)&(q<1)&('ends' not in P)) if kind=='top' else dict(seat=(V[:,1]<.03)&(V[:,1]>-.1),thigh=(bone//2==1)&(V[:,1]<-.1),shin=(bone//2==2))
            print(n.ljust(8),{k:(int(room[m].min()),int(np.median(room[m]))) for k,m in on.items() if m.any()})

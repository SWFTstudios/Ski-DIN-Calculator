// Cloth draping: small steps, distance constraints, analytic body, self contact. Called from drape.py through ctypes.
#include <cmath>
#include <vector>
#include <unordered_map>
#include <algorithm>
#include <cstdint>
#include <cstdio>
typedef float F; struct V3{F x,y,z;}; 
static inline V3 operator+(V3 a,V3 b){return{a.x+b.x,a.y+b.y,a.z+b.z};} static inline V3 operator-(V3 a,V3 b){return{a.x-b.x,a.y-b.y,a.z-b.z};} static inline V3 operator*(V3 a,F s){return{a.x*s,a.y*s,a.z*s};}
static inline F dot(V3 a,V3 b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline F len(V3 a){return std::sqrt(dot(a,a));}
static inline V3 mul(const F*m,V3 p){return{m[0]*p.x+m[1]*p.y+m[2]*p.z+m[3],m[4]*p.x+m[5]*p.y+m[6]*p.z+m[7],m[8]*p.x+m[9]*p.y+m[10]*p.z+m[11]};}
static inline V3 rot(const F*m,V3 p){return{m[0]*p.x+m[1]*p.y+m[2]*p.z,m[4]*p.x+m[5]*p.y+m[6]*p.z,m[8]*p.x+m[9]*p.y+m[10]*p.z};}
static void inv(const F*m,F*o){for(int i=0;i<3;i++)for(int j=0;j<3;j++)o[i*4+j]=m[j*4+i];for(int i=0;i<3;i++)o[i*4+3]=-(o[i*4]*m[3]+o[i*4+1]*m[7]+o[i*4+2]*m[11]);}
extern "C" void drape(int n,F*pos,const F*goal,int gf,const F*pin,const int*layer, int ne,const int*ei,const F*er,const F*ec, int np,const int*pb,const int*pk,const F*pd, int nb,const F*mats, int frames,int sub,const int*snapAt,int ns,F*snaps,F thick,F selfd,F grav,F drag,F fric,int nk,const F*skin,F kr){
 // skin: frames x nk x 3, balls of radius kr that fill the body just under its skin, so the cloth meets its real shape and not only the round limbs
 std::vector<V3> K(nk); std::unordered_map<int64_t,std::vector<int>> KH; F kc=kr+thick+.004f; auto kk=[&](int X,int Y,int Z){return ((int64_t)(X+4096)<<32)|((int64_t)(Y+4096)<<16)|(Z+4096);};
 // goal: gf frames x n x 3 ; mats: frames x nb x 16 ; pk 0 egg (c,r) 1 cone (a,b,ra,rb)
 std::vector<V3> x(n),p(n),v(n,{0,0,0}),g(n); for(int i=0;i<n;i++){x[i]={pos[3*i],pos[3*i+1],pos[3*i+2]};} std::vector<V3> rest=x; F dt=1.f/30/sub; std::vector<std::pair<int,int>> near; std::vector<F> lam(ne);
 std::vector<F> M(nb*16),IM(nb*16); std::vector<V3> bc(np); std::vector<F> br(np); for(int k=0;k<np;k++){const F*d=pd+9*k; if(pk[k]==0){bc[k]={d[0],d[1],d[2]};br[k]=std::max(d[3],std::max(d[4],d[5]))+.03f;}else{bc[k]={(d[0]+d[3])/2,(d[1]+d[4])/2,(d[2]+d[5])/2};br[k]=len({d[0]-d[3],d[1]-d[4],d[2]-d[5]})/2+std::max(d[6],d[7])*std::max(1.f,1/d[8])+.03f;}}
 int si=0; for(int f=0;f<frames;f++){ for(int s=0;s<sub;s++){ F t=(f+(s+1.f)/sub); int a=std::min((int)t,frames-1),b=std::min(a+1,frames-1); F u=t-a; if(a==b)u=0;
   for(int k=0;k<nb*16;k++)M[k]=mats[a*nb*16+k]*(1-u)+mats[b*nb*16+k]*u; for(int k=0;k<nb;k++)inv(&M[k*16],&IM[k*16]);
   for(int i=0;i<n;i++){ v[i].y-=grav*dt; v[i]=v[i]*(1-drag*dt); F sp=len(v[i]); if(sp>5)v[i]=v[i]*(5/sp); p[i]=x[i]+v[i]*dt; }
   if((s%5)==0){ near.clear(); F c=selfd*1.7f; std::unordered_map<int64_t,std::vector<int>> H; H.reserve(n*2); auto key=[&](int X,int Y,int Z){return ((int64_t)(X+4096)<<32)|((int64_t)(Y+4096)<<16)|(Z+4096);}; for(int i=0;i<n;i++)H[key((int)std::floor(p[i].x/c),(int)std::floor(p[i].y/c),(int)std::floor(p[i].z/c))].push_back(i);
     for(int i=0;i<n;i++){int X=(int)std::floor(p[i].x/c),Y=(int)std::floor(p[i].y/c),Z=(int)std::floor(p[i].z/c); for(int dx=-1;dx<2;dx++)for(int dy=-1;dy<2;dy++)for(int dz=-1;dz<2;dz++){auto it=H.find(key(X+dx,Y+dy,Z+dz)); if(it==H.end())continue; for(int j:it->second){ if(j<=i)continue; if(len(p[i]-p[j])>c)continue; if(layer[i]==layer[j]&&len(rest[i]-rest[j])<selfd*2.6f)continue; near.push_back({i,j}); }}}}
   for(int i=0;i<n;i++)if(pin[i]>0){V3 q={goal[(a*n+i)*3]*(1-u)+goal[(b*n+i)*3]*u,goal[(a*n+i)*3+1]*(1-u)+goal[(b*n+i)*3+1]*u,goal[(a*n+i)*3+2]*(1-u)+goal[(b*n+i)*3+2]*u}; F w=pin[i]>=.99f?1.f:pin[i]*.2f; p[i]=p[i]*(1-w)+q*w;}
   for(int e=0;e<ne;e++){int i=ei[2*e],j=ei[2*e+1]; F wi=pin[i]>=.99f?0:1,wj=pin[j]>=.99f?0:1,w=wi+wj; if(w==0)continue; V3 d=p[i]-p[j]; F l=len(d); if(l<1e-7f)continue; F C=l-er[e]; F al=ec[e]; if(al>=1){ if(C<0)continue; al=0; } if(al<0){ if(C>0)continue; al=-al; } F k=C/(w+al/(dt*dt))/l; p[i]=p[i]-d*(k*wi); p[j]=p[j]+d*(k*wj);}
   for(auto&q:near){int i=q.first,j=q.second; V3 d=p[i]-p[j]; F l=len(d); if(l>=selfd||l<1e-7f)continue; F wi=pin[i]>=.99f?0:1,wj=pin[j]>=.99f?0:1; if(wi+wj==0)continue; F k=(selfd-l)/l/(wi+wj)*.6f; p[i]=p[i]+d*(k*wi); p[j]=p[j]-d*(k*wj); V3 dv=((p[i]-x[i])-(p[j]-x[j]))*.12f; p[i]=p[i]-dv*wi; p[j]=p[j]+dv*wj;}
   for(int i=0;i<n;i++){ if(pin[i]>=.99f)continue; for(int k=0;k<np;k++){ bool hip=pb[k]==0||pb[k]==2||pb[k]==3||pb[k]==10; F th=thick+(layer[i]?(hip?.024f:.004f):0); const F*m=&M[pb[k]*16],*im=&IM[pb[k]*16]; V3 q=mul(im,p[i]); V3 e=q-bc[k]; if(dot(e,e)>br[k]*br[k])continue; const F*d=pd+9*k; V3 nn;F depth;
       if(pk[k]==0){V3 r={d[3]+th,d[4]+th,d[5]+th}; V3 h={e.x/r.x,e.y/r.y,e.z/r.z}; F l=len(h); if(l>=1||l<1e-5f)continue; nn={h.x/r.x,h.y/r.y,h.z/r.z}; F gl=len(nn); depth=(1-l)*l/gl; depth=std::min(depth,.05f); nn=nn*(1/gl);}
       else{V3 A={d[0],d[1],d[2]},B={d[3],d[4],d[5]},ab=B-A; F tt=std::max(0.f,std::min(1.f,dot(q-A,ab)/dot(ab,ab))); V3 o=q-(A+ab*tt); o.z*=d[8]; F l=len(o),r=d[6]+(d[7]-d[6])*tt+th; if(l>=r||l<1e-6f)continue; nn=o*(1/l); nn.z*=d[8]; F gl=len(nn); depth=std::min((r-l)/gl,.05f); nn=nn*(1/gl);}   // d[8]: how much flatter front to back than side to side
       V3 nw=rot(m,nn); p[i]=p[i]+nw*depth; // friction against the moving body
       int o=pb[k]*16; F b0[16]; int a2=std::min((int)(t-1.f/sub),frames-1),b2=std::min(a2+1,frames-1); F u2=(t-1.f/sub)-a2; for(int z=0;z<16;z++)b0[z]=mats[a2*nb*16+o+z]*(1-u2)+mats[b2*nb*16+o+z]*u2; V3 was=mul(b0,q); V3 bodymove=mul(m,q)-was; V3 dx=(p[i]-x[i])-bodymove; V3 tn=dx-nw*dot(dx,nw); F tl=len(tn); if(tl>1e-8f)p[i]=p[i]-tn*std::min(1.f,fric*depth/tl+.02f); } }
   if((s%4)==0||s==sub-1){ KH.clear(); for(int k=0;k<nk;k++){const F*A=skin+(a*nk+k)*3,*B=skin+(b*nk+k)*3; K[k]={A[0]*(1-u)+B[0]*u,A[1]*(1-u)+B[1]*u,A[2]*(1-u)+B[2]*u}; KH[kk((int)std::floor(K[k].x/kc),(int)std::floor(K[k].y/kc),(int)std::floor(K[k].z/kc))].push_back(k);} }
   if(nk)
   #pragma omp parallel for schedule(static,512)
   for(int i=0;i<n;i++){ if(pin[i]>=.99f)continue; int X=(int)std::floor(p[i].x/kc),Y=(int)std::floor(p[i].y/kc),Z=(int)std::floor(p[i].z/kc); F r=kr+thick+(layer[i]?.004f:0),best=r; V3 push={0,0,0}; int c=0; for(int dx=-1;dx<2;dx++)for(int dy=-1;dy<2;dy++)for(int dz=-1;dz<2;dz++){auto it=KH.find(kk(X+dx,Y+dy,Z+dz)); if(it==KH.end())continue; for(int k:it->second){V3 d=p[i]-K[k]; F l=len(d); if(l<best&&l>1e-6f){best=l;push=d*((r-l)/l);c=1;}}} if(c){p[i]=p[i]+push; V3 dx=(p[i]-x[i]); F pl=len(push); V3 nw=push*(1/std::max(pl,1e-7f)); V3 tn=dx-nw*dot(dx,nw); p[i]=p[i]-tn*.05f;} }
   for(int i=0;i<n;i++){v[i]=(p[i]-x[i])*(1/dt); x[i]=p[i];}
  } while(si<ns&&snapAt[si]==f){for(int i=0;i<n;i++){snaps[(si*n+i)*3]=x[i].x;snaps[(si*n+i)*3+1]=x[i].y;snaps[(si*n+i)*3+2]=x[i].z;}si++;} }
}

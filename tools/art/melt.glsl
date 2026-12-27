precision highp float;uniform vec2 size,tile;uniform float base;
float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float map(vec3 p){float d=1e3;for(int i=0;i<26;i++){float f=float(i);vec3 c=vec3(sin(f*2.4+.6)*.62,(f/25.*2.-1.)*size.y/size.x*.96+.2*sin(f*5.1),-.12+.16*sin(f*3.3));float r=.13+.17*fract(sin(f*17.3)*43.7);vec3 q=p-c;q.y*=mix(.42,1.,fract(f*.37));d=smin(d,length(q)-r,.24);}
 d=smin(d,length(vec2(p.x-.42*sin(p.y*1.15),p.z+.1))-.12-.05*sin(p.y*3.),.3);return d+.012*sin(p.x*9.+p.y*5.)*sin(p.y*7.);}
vec3 room(vec3 r){float y=r.y*.5+.5;vec3 sky=mix(vec3(.10,.06,.2),vec3(.96,.72,.95),smoothstep(.1,.9,y));sky=mix(sky,vec3(.35,.86,1.),smoothstep(.55,.0,abs(r.x-.5)));sky=mix(sky,vec3(1.,.55,.32),.8*smoothstep(.3,0.,abs(r.y+.25+.2*r.x)));sky+=1.4*smoothstep(.955,.98,dot(r,normalize(vec3(-.45,.6,.66))));sky+=.75*smoothstep(.12,.05,abs(r.x+.72))*smoothstep(-.4,.5,r.y);sky*=mix(.12,1.,smoothstep(.02,.1,abs(r.y+.02+.08*sin(r.x*5.))));return sky;}
void main(){vec2 uv=(gl_FragCoord.xy+tile)/size*2.-1.;vec2 p=vec2(uv.x,uv.y*size.y/size.x);if(base>.5)p*=.62;vec3 o=vec3(p,2.),d=vec3(0,0,-1);float t=0.,h=1.;for(int i=0;i<90;i++){h=map(o+d*t);if(h<.0012||t>3.2)break;t+=h*.75;}
 if(h>.004){float s=0.;for(int i=1;i<6;i++){float f=float(i)*.07;s+=smoothstep(f*1.6,0.,map(vec3(p+vec2(-.05,.07),-.35+f)));}gl_FragColor=vec4(.06,.02,.14,clamp(s*.13,0.,.6));return;}
 vec3 q=o+d*t;vec2 e=vec2(.002,0);vec3 n=normalize(vec3(map(q+e.xyy)-map(q-e.xyy),map(q+e.yxy)-map(q-e.yxy),map(q+e.yyx)-map(q-e.yyx)));vec3 r=reflect(d,n);float f=pow(1.-max(n.z,0.),2.5);vec3 c=room(r);vec3 film=.5+.5*cos(6.283*(vec3(0.,.33,.67)+n.z*1.6+q.y*.22));c=mix(c,c*(.45+1.1*film),.55);c+=f*vec3(.5,.35,.7);
 if(base>.5)c=vec3(dot(c,vec3(.33)))*vec3(1.02,1.,1.05);c=c/(1.+.28*c)*1.16;gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.92)),1.);}

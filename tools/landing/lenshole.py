# Cuts the goggle lens out of the last night picture, so the landing page can show the sunny mountain through it. Run in the folder flight.sh made; needs Pillow, numpy and scipy.
import sys,numpy as np
from PIL import Image,ImageFilter,ImageDraw
from scipy import ndimage as nd
for name in ('lens','lenstall'):
    im=Image.open(f'lens/{name}.jpg').convert('RGB');a=np.asarray(im).astype(float);r,g,b=a[...,0],a[...,1],a[...,2]
    m=(g>50)&(b>r*1.03)&(g>r*1.09)&(g>b*.98)
    m=nd.binary_closing(m,iterations=6);l,n=nd.label(m);s=nd.sum(m,l,range(1,n+1));m=nd.binary_fill_holes(l==1+int(np.argmax(s)));m=nd.binary_opening(m,iterations=12)
    ys,xs=np.where(m);print(name,im.size,'box',xs.min()/im.width,ys.min()/im.height,xs.max()/im.width,ys.max()/im.height,'mid',xs.mean()/im.width,ys.mean()/im.height)
    al=Image.fromarray((~m*255).astype('uint8')).filter(ImageFilter.GaussianBlur(2))
    im.putalpha(al);im.save(f'lens/{name}.webp',quality=82,method=6)

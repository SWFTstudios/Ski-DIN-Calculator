import sys; from PIL import Image
I=[Image.open(f'out/{f}.jpg') for f in sys.argv[1:]]; o=Image.new('RGB',(1980,sum(i.height for i in I))); y=0
for i in I: o.paste(i,(0,y)); y+=i.height
o.save('out/all.jpg')

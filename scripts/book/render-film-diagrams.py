"""Original handbook diagrams. One shared artwork mask guarantees aligned film outputs."""
from PIL import Image, ImageDraw, ImageFont, ImageOps
from pathlib import Path
import sys
OUT=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/book-film-review'); OUT.mkdir(parents=True,exist_ok=True)
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; B=F.replace('.ttf','-Bold.ttf')
INK='#102f34'; TEAL='#087b72'; RED='#c53038'; GUIDE='#81c8ce'
def font(n,b=False):return ImageFont.truetype(B if b else F,n)
def text(im,xy,s,n=30,c=INK,b=False,anchor=None):ImageDraw.Draw(im).text(xy,s,font=font(n,b),fill=c,anchor=anchor)
def line(im,pts,c=INK,w=3):ImageDraw.Draw(im).line(pts,fill=c,width=w)
def arrow(im,a,b,c=INK):
 line(im,[a,b],c,3); d=ImageDraw.Draw(im)
 if a[1]==b[1]:
  d.polygon([a,(a[0]+12,a[1]-7),(a[0]+12,a[1]+7)],fill=c);d.polygon([b,(b[0]-12,b[1]-7),(b[0]-12,b[1]+7)],fill=c)
 else:
  d.polygon([a,(a[0]-7,a[1]+12),(a[0]+7,a[1]+12)],fill=c);d.polygon([b,(b[0]-7,b[1]-12),(b[0]+7,b[1]-12)],fill=c)
def carton():
 # Four panels: front / side / back / side, plus glue flap and tuck flaps.
 im=Image.new('RGB',(470,410),'white'); d=ImageDraw.Draw(im)
 poly=[(0,83),(145,83),(145,22),(154,10),(261,10),(270,22),(270,83),(460,83),(470,98),(470,323),(460,338),(270,338),(270,389),(260,400),(154,400),(145,389),(145,338),(0,338)]
 d.polygon(poly,fill='#f4f7f3')
 d.rectangle((0,83,145,338),fill=TEAL);d.rectangle((145,83,195,338),fill='#e7edd6');d.rectangle((195,83,340,338),fill='#f4f7f3');d.rectangle((340,83,390,338),fill='#e7edd6')
 # All finish targets are defined ONCE; used without redrawing in every film.
 mask=Image.new('L',im.size,0);m=ImageDraw.Draw(mask)
 m.ellipse((52,116,96,160),fill=255);m.polygon([(70,153),(84,123),(88,150)],fill=0)
 for s,y,n in [('MEADOW',182,22),('TEA',213,30)]:
  m.text((73,y),s,font=font(n,True),fill=255,anchor='mm')
 for x,y in [(207,41),(207,370)]:m.text((x,y),'MEADOW',font=font(17,True),fill=255,anchor='mm')
 white=Image.new('RGB',im.size,'#fff2b2');im.paste(white,(0,0),mask)
 text(im,(73,258),'LEAF TEA',14,'white',True,'mm');text(im,(73,290),'Original sample',12,'white',False,'mm')
 text(im,(266,110),'MEADOW TEA',16,INK,True,'mm');text(im,(266,143),'PACK DETAILS',12,INK,True,'mm')
 d=ImageDraw.Draw(im)
 for y in range(165,240,13):d.line((212,y,324-(y%3)*9,y),fill=INK,width=2)
 for x in range(215,313,5):d.line((x,266,x,300),fill=INK,width=(x%3)+1)
 text(im,(266,318),'SAMPLE ONLY',10,INK,False,'mm')
 return im,mask,poly
ART,MASK,POLY=carton()
def sheet(kind):
 size=(650,950);im=Image.new('RGB',size,'white');mask=Image.new('L',size,0)
 positions=[(30,y) for y in (64,340,616)]+[(340,y) for y in (64,340,616)]
 for p in positions:
  art=ART.resize((280,244),Image.Resampling.LANCZOS);m=MASK.resize((280,244),Image.Resampling.LANCZOS)
  if kind=='print':im.paste(art,p)
  mask.paste(m,p)
 # Crosshairs kept at exact same coordinates, separate from colour bar/gripper.
 md=ImageDraw.Draw(mask)
 for x,y in [(22,32),(628,32),(22,886),(628,886)]:
  md.line((x-10,y,x+10,y),fill=255,width=2);md.line((x,y-10,x,y+10),fill=255,width=2)
 if kind!='print':
  im=Image.new('RGB',size,'white');im.paste('black',(0,0),mask)
  if kind=='negative':im=ImageOps.invert(im)
 else:
  d=ImageDraw.Draw(im)
  for x,y in [(22,32),(628,32),(22,886),(628,886)]:d.line((x-10,y,x+10,y),fill='black',width=2);d.line((x,y-10,x,y+10),fill='black',width=2)
  for i,c in enumerate(['#00aeef','#ec008c','#fff200','#000000']):d.rectangle((245+i*35,910,274+i*35,925),fill=c)
 # Gripper note is an annotation OUTSIDE the exposure image, not coloured film artwork.
 return im

def place_sheet(canvas,kind,x,y,w=650):
 im=sheet(kind);h=round(w*19/13);canvas.paste(im.resize((w,h)),(x,y));d=ImageDraw.Draw(canvas);d.rectangle((x,y,x+w,y+h),outline=INK,width=2)
 arrow(canvas,(x,y-20),(x+w,y-20));text(canvas,(x+w/2,y-40),'13 inch',23,INK,True,'mm')
 arrow(canvas,(x-22,y),(x-22,y+h));text(canvas,(x+w/2,y+h+28),'19 inch sheet | Gripper 0.5 inch',21,INK,False,'mm')
 text(canvas,(x+w/2,y+h+57),'Feed edge: bottom   |   G | P',20,INK,True,'mm')

def new(w,h,title,sub):
 im=Image.new('RGB',(w,h),'white');text(im,(w/2,40),title,38,INK,True,'mm');text(im,(w/2,85),sub,24,INK,False,'mm');return im
im=new(1600,1380,'POSITIVE vs NEGATIVE: the SAME finish artwork','Original MEADOW carton | Same scale, same position, same reading direction')
text(im,(405,136),'POSITIVE FILM',30,INK,True,'mm');text(im,(1195,136),'NEGATIVE FILM',30,INK,True,'mm')
place_sheet(im,'positive',80,240);place_sheet(im,'negative',870,240)
text(im,(405,1280),'BLACK artwork / CLEAR background',25,INK,True,'mm');text(im,(1195,1280),'CLEAR artwork / BLACK background',25,INK,True,'mm')
text(im,(800,1340),'White represents transparent film. Polarity is NOT mirroring.',23,RED,True,'mm')
im.save(OUT/'film_polarity_original_v2.png')
# Detail panel: source, selected targets, final exact mask.
im=new(1700,680,'SPOT POSITIVE: select artwork, not the whole carton','Only the leaf emblem and MEADOW / TEA lettering receive this finish')
for i,title in enumerate(['1. FULL COLOUR ARTWORK','2. SELECT FINISH TARGETS','3. POSITIVE: K 100 ONLY']):
 x=45+i*555;im.paste(ART,(x,155))
 if i==1:
  overlay=Image.new('RGB',ART.size,RED);im.paste(overlay,(x,155),MASK)
 if i==2:
  im.paste('white',(x,155,x+470,155+410));black=Image.new('RGB',ART.size,'black');im.paste(black,(x,155),MASK)
 text(im,(x+235,605),title,23,INK,True,'mm')
text(im,(850,654),'No barcode, ingredients, background colour or cutting / folding guides in this spot film.',21,INK,False,'mm')
im.save(OUT/'film_spot_detail_original_v2.png')
im=new(1600,1380,'PRINT LAYOUT -> SPOT POSITIVE','Six identical cartons | Selected finish targets stay in their original positions')
text(im,(405,136),'FULL COLOUR PRINT SHEET',29,INK,True,'mm');text(im,(1195,136),'SPOT POSITIVE SHEET',29,INK,True,'mm')
place_sheet(im,'print',80,240);place_sheet(im,'positive',870,240)
text(im,(405,1280),'CMYK artwork + one 4-colour bar',24,INK,True,'mm');text(im,(1195,1280),'Selected targets + registration crosses',24,INK,True,'mm')
text(im,(800,1340),'No cyan die guides in the actual spot output. Original teaching artwork, not a production die.',21,RED,True,'mm')
im.save(OUT/'film_spot_sheet_original_v2.png')
print('Rendered 3 original diagrams:',OUT)

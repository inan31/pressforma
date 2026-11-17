"""Original diagrams: trapping, overprint black, CMYK separation, 3->2 colour reduction, screen-print mirror."""
from PIL import Image, ImageDraw, ImageFont
import sys
OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/out"
FB = "/usr/share/fonts/noto/NotoSans-Bold.ttf"
def F(s):
    try: return ImageFont.truetype(FB, s)
    except: return ImageFont.truetype("/usr/share/fonts/noto/NotoSans.ttf", s)
C=(0,166,214); M=(220,0,120); Y=(255,222,0); K=(25,25,25); W=(255,255,255); RED=(210,30,40); GRN=(20,140,70); NAVY=(20,40,100)
def ct(d,x,y,t,f,fill=K): d.text((x-d.textlength(t,font=f)/2,y),t,font=f,fill=fill)
def word(d,x,y,t,f,fill,stroke=0,sf=None):
    d.text((x-d.textlength(t,font=f)/2,y),t,font=f,fill=fill,stroke_width=stroke,stroke_fill=sf or fill)

def trapping():
    im=Image.new("RGB",(1600,700),W); d=ImageDraw.Draw(im); f=F(130)
    for i,(lab,col,ok) in enumerate([("WRONG: no trap",RED,False),("RIGHT: 0.2 pt over stroke",GRN,True)]):
        x0=60+i*780; d.rectangle([x0,120,x0+700,560],fill=C)
        # knockout hole shifted (misregistration) showing white gap
        if not ok: word(d,x0+350+10,250,"PRINT",f,W)
        word(d,x0+350,250,"PRINT",f,Y,stroke=(4 if ok else 0),sf=Y)
        ct(d,x0+350,40,lab,F(44),col)
        ct(d,x0+350,590,"white gap on edge" if not ok else "yellow spreads under cyan",F(34),col)
    im.save(f"{OUT}/trapping_over_stroke.png")

def overprint():
    im=Image.new("RGB",(1600,700),W); d=ImageDraw.Draw(im); f=F(120)
    for i,(lab,col,op) in enumerate([("Knockout black text",RED,False),("Overprint black text",GRN,True)]):
        x0=60+i*780; d.rectangle([x0,120,x0+700,560],fill=M)
        if not op: word(d,x0+350+9,250,"Sale 50%",f,W)
        word(d,x0+350,250,"Sale 50%",f,K)
        ct(d,x0+350,40,lab,F(44),col)
        ct(d,x0+350,590,"plate shift = white halo" if not op else "no halo, sharp text",F(34),col)
    im.save(f"{OUT}/overprint_black.png")

def separation():
    im=Image.new("RGB",(1800,760),W); d=ImageDraw.Draw(im)
    def art(dd,x,y,cols):
        if "C" in cols: dd.ellipse([x+20,y+40,x+220,y+240],fill=C)
        if "M" in cols: dd.ellipse([x+110,y+40,x+310,y+240],fill=M)
        if "Y" in cols: dd.ellipse([x+65,y+120,x+265,y+320],fill=Y)
        if "K" in cols: dd.text((x+60,y+330),"LOGO",font=F(70),fill=K)
    # full
    full=Image.new("RGB",(330,430),W); fd=ImageDraw.Draw(full,"RGBA")
    fd.ellipse([20,40,220,240],fill=C+(255,)); fd.ellipse([110,40,310,240],fill=M+(170,)); fd.ellipse([65,120,265,320],fill=Y+(150,)); fd.text((60,330),"LOGO",font=F(70),fill=K)
    im.paste(full,(40,180)); ct(d,205,120,"Final print",F(38))
    d.text((390,350),"=",font=F(90),fill=K)
    for i,(n,col) in enumerate([("C",C),("M",M),("Y",Y),("K",K)]):
        x=480+i*330; d.rectangle([x,180,x+310,620],outline=(150,150,150),width=3)
        sub=Image.new("RGB",(310,430),W); sd=ImageDraw.Draw(sub)
        if n=="K": sd.text((50,330),"LOGO",font=F(70),fill=K)
        else:
            box={"C":[10,40,210,240],"M":[100,40,300,240],"Y":[55,120,255,320]}[n]; sd.ellipse(box,fill=col)
        im.paste(sub,(x+1,185)); ct(d,x+155,120,f"Plate {n}",F(38),col if n!="Y" else (170,140,0))
    ct(d,900,670,"One design is split into 4 plates: Cyan, Magenta, Yellow, Black",F(36),NAVY)
    im.save(f"{OUT}/cmyk_separation.png")

def reduction():
    im=Image.new("RGB",(1700,820),W); d=ImageDraw.Draw(im)
    BL=(0,90,170); LBL=(140,190,235); GR=(20,150,80)
    def pad(x,cols,title,sub,tc):
        d.rectangle([x,120,x+700,700],outline=K,width=3)
        d.rectangle([x,120,x+700,230],fill=cols[0]); ct(d,x+350,145,"Dr. A. Rahman  MBBS",F(46),W)
        d.text((x+40,260),"Rx",font=F(90),fill=cols[1])
        for k in range(5): d.line([(x+40,420+k*45),(x+660,420+k*45)],fill=(180,180,180),width=2)
        d.rectangle([x,640,x+700,700],fill=cols[2]); ct(d,x+350,650,"Chamber: Dhanmondi",F(34),W)
        ct(d,x+350,30,title,F(44),tc); ct(d,x+350,730,sub,F(32),tc)
    pad(60,[BL,GR,K],"3 colours = 3 plates","blue + green + black",RED)
    pad(940,[BL,LBL,K],"2 colours = 2 plates","green changed to light blue tint (30%)",GRN)
    d.line([(790,420),(900,420)],fill=NAVY,width=10); d.polygon([(900,395),(935,420),(900,445)],fill=NAVY)
    im.save(f"{OUT}/colour_reduction.png")

def mirror():
    im=Image.new("RGB",(1600,720),W); d=ImageDraw.Draw(im); f=F(90)
    for i,(lab,mir,col) in enumerate([("Direct screen print: positive RIGHT-READING",False,GRN),("Heat transfer paper: positive MIRRORED",True,RED)]):
        x0=60+i*780; d.rectangle([x0,140,x0+700,560],outline=K,width=3)
        t=Image.new("RGB",(600,200),W); td=ImageDraw.Draw(t); td.text((300-td.textlength("JUST GO",font=f)/2,40),"JUST GO",font=f,fill=K)
        if mir: t=t.transpose(Image.FLIP_LEFT_RIGHT)
        im.paste(t,(x0+50,250)); ct(d,x0+350,60,lab,F(32),col)
        ct(d,x0+350,590,"film emulsion side touches screen" if not mir else "flips back when pressed on shirt",F(32),NAVY)
    im.save(f"{OUT}/screen_mirror_positive.png")

for fn in (trapping,overprint,separation,reduction,mirror): fn()

"""Original diagrams: four imposition methods, 40-page saddle-stitch, die blade gap, desk calendar."""
from PIL import Image, ImageDraw, ImageFont
import sys
OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/out"
FP = "/usr/share/fonts/noto/NotoSans.ttf"
def F(s): return ImageFont.truetype(FP, s)
NAVY=(20,40,100); RED=(210,30,40); GRN=(20,140,70); GREY=(120,120,120); LB=(225,235,250)
PAL=[(255,214,214),(214,232,255),(214,245,222),(255,240,200),(235,220,255),(255,225,240),(210,240,240),(245,235,215),(225,225,255),(230,250,210)]
_orig=ImageDraw.ImageDraw.text
def _t(self,xy,text,font=None,fill=None,*a,**k):
    if isinstance(font,ImageFont.FreeTypeFont) or font is None: return _orig(self,xy,text,fill=k.pop('fill',fill),font=font,*a,**k)
    return _orig(self,xy,text,fill=font,font=fill)
ImageDraw.ImageDraw.text=_t
def ctext(d,xy,t,f,fill=(0,0,0)):
    w=d.textlength(t,font=f); d.text((xy[0]-w/2,xy[1]),t,font=f,fill=fill)
def arrow(d,a,b,col,w=4,hs=14):
    import math
    d.line([a,b],fill=col,width=w); ang=math.atan2(b[1]-a[1],b[0]-a[0])
    for s in (2.6,-2.6):
        d.line([b,(b[0]+hs*math.cos(ang+s),b[1]+hs*math.sin(ang+s))],fill=col,width=w)

# 1. Four methods: classification, no arrows between
def four():
    W,H=2400,1100; im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    d.rounded_rectangle([700,30,1700,130],20,fill=NAVY); ctext(d,(1200,52),"Printing Imposition Methods",F(48),"white")
    cards=[("1","Single Side","Front only","1 plate set","Poster, sticker"),
           ("2","Sheetwise","Back to Back","2 plate sets","Book forma, big jobs"),
           ("3","Work & Turn","Juri (left-right flip)","1 plate set","Card, leaflet"),
           ("4","Work & Tumble","2-Gripper (top-bottom flip)","1 plate set","When width won't fit")]
    cw=520; gap=(W-4*cw)/5
    for k,(n,t,s,p,u) in enumerate(cards):
        x=gap+k*(cw+gap); y=260
        d.line([(1200,130),(1200,190)],fill=NAVY,width=5); d.line([(gap+cw/2,190),(W-gap-cw/2,190)],fill=NAVY,width=5)
        d.line([(x+cw/2,190),(x+cw/2,y)],fill=NAVY,width=5)
        d.rounded_rectangle([x,y,x+cw,y+780],24,outline=NAVY,width=5,fill=(248,250,255))
        d.ellipse([x+cw/2-45,y+25,x+cw/2+45,y+115],fill=RED); ctext(d,(x+cw/2,y+40),n,F(52),"white")
        ctext(d,(x+cw/2,y+135),t,F(46),NAVY); ctext(d,(x+cw/2,y+195),s,F(30),GREY)
        # icon sheet
        sx,sy=x+110,y+260; sw,sh=300,210
        if k==0:
            d.rectangle([sx,sy,sx+sw,sy+sh],fill=LB,outline=NAVY,width=3); ctext(d,(sx+sw/2,sy+80),"FRONT",F(36),NAVY)
        elif k==1:
            d.rectangle([sx,sy,sx+140,sy+sh],fill=LB,outline=NAVY,width=3); ctext(d,(sx+70,sy+70),"Plate",F(26)); ctext(d,(sx+70,sy+105),"A",F(40),NAVY)
            d.rectangle([sx+160,sy,sx+sw,sy+sh],fill=(255,228,228),outline=RED,width=3); ctext(d,(sx+230,sy+70),"Plate",F(26)); ctext(d,(sx+230,sy+105),"B",F(40),RED)
        else:
            d.rectangle([sx,sy,sx+sw,sy+sh],outline=NAVY,width=3)
            if k==2:
                d.rectangle([sx,sy,sx+sw/2,sy+sh],fill=LB); d.rectangle([sx+sw/2,sy,sx+sw,sy+sh],fill=(255,228,228))
                ctext(d,(sx+75,sy+80),"A",F(40),NAVY); ctext(d,(sx+225,sy+80),"B",F(40),RED)
                d.line([(sx+sw/2,sy-15),(sx+sw/2,sy+sh+15)],fill=GREY,width=2)
                arrow(d,(sx+40,sy+sh+40),(sx+sw-40,sy+sh+40),RED); ctext(d,(sx+sw/2,sy+sh+55),"flip left-right",F(24),RED)
            else:
                d.rectangle([sx,sy,sx+sw,sy+sh/2],fill=LB); d.rectangle([sx,sy+sh/2,sx+sw,sy+sh],fill=(255,228,228))
                ctext(d,(sx+150,sy+25),"A",F(40),NAVY); ctext(d,(sx+150,sy+125),"B",F(40),RED)
                arrow(d,(sx+sw+30,sy+sh-10),(sx+sw+30,sy+10),RED); ctext(d,(sx+sw/2,sy+sh+55),"flip top-bottom",F(24),RED)
        d.line([(x+40,y+590),(x+cw-40,y+590)],fill=(210,215,230),width=2)
        ctext(d,(x+cw/2,y+610),p,F(32),GRN); ctext(d,(x+cw/2,y+665),u,F(28),(60,60,60))
    ctext(d,(W/2,H-60),"These are 4 separate types (classification), not steps one after another.",F(30),GREY)
    im.save(f"{OUT}/imp_four_methods.png")

# 2. 40 page saddle stitch: 3 clear steps
def pin():
    W,H=2400,1700; im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    ctext(d,(W/2,20),"40 Page Pin Binding (Saddle Stitch) - how page numbers come",F(46),NAVY)
    # step1
    d.text((60,110),"STEP 1: One sheet = 4 pages",F(36),fill=RED)
    for j,(lab,l,r) in enumerate([("FRONT side",40,1),("BACK side",2,39)]):
        x=80+j*560; y=180
        d.rectangle([x,y,x+480,y+300],fill=PAL[0],outline=NAVY,width=4)
        d.line([(x+240,y),(x+240,y+300)],fill=RED,width=3)
        for t in range(y,y+300,24): pass
        ctext(d,(x+120,y+100),str(l),F(80),NAVY); ctext(d,(x+360,y+100),str(r),F(80),NAVY)
        ctext(d,(x+240,y+310),lab+"  (fold in middle)",F(26),GREY)
    ctext(d,(620,560),"40 + 1 = 41      2 + 39 = 41",F(34),GRN)
    # step2 table
    d.text((1260,110),"STEP 2: 40 / 4 = 10 sheets",F(36),fill=RED)
    tx,ty=1260,175; cols=[0,200,560,920]
    d.rectangle([tx,ty,tx+1080,ty+50],fill=NAVY)
    for c,h in zip(cols,["Sheet","Front (L | R)","Back (L | R)","Sum"]):
        d.text((tx+c+15,ty+8),h,F(28),fill="white")
    for s in range(10):
        y=ty+50+s*44; d.rectangle([tx,y,tx+1080,y+44],fill=PAL[s],outline=(200,200,200))
        fl,fr=40-2*s,1+2*s; bl,br=2+2*s,39-2*s
        nm=f"{s+1}"+(" outside" if s==0 else (" centre" if s==9 else ""))
        for c,v in zip(cols,[nm,f"{fl} | {fr}",f"{bl} | {br}","41"]):
            d.text((tx+c+15,y+6),v,F(28),fill=(0,0,0))
    # step3: side view nested
    d.text((60,720),"STEP 3: Put sheets one inside another, then pin in the middle fold",F(36),fill=RED)
    cx,top=1200,800
    for s in range(10):
        off=s*55; col=PAL[s]
        # inverted V lines from spine (bottom) outward -- draw as open book seen from top-edge
        d.line([(cx,1500-s*6),(cx-950+off,900+s*20)],fill=tuple(int(v*0.6) for v in col),width=10)
        d.line([(cx,1500-s*6),(cx+950-off,900+s*20)],fill=tuple(int(v*0.6) for v in col),width=10)
        fl,fr=40-2*s,1+2*s
        d.text((cx-950+off-10,850+s*20-25 - (s%2)*0),str(fl),F(30),fill=NAVY) if s<10 else None
        d.text((cx+950-off-20,850+s*20-25),str(fr),F(30),fill=NAVY)
    d.rectangle([cx-10,1460,cx+10,1540],fill=(60,60,60)); d.text((cx+25,1480),"PIN (staple)",F(30),fill=(60,60,60))
    d.text((cx-950,1550),"Outside sheet: pages 40 | 1   (page 1 = first page after cover)",F(28),fill=GREY)
    d.text((cx-950,1600),"Centre sheet: pages 20 | 21  (the pin is seen here)",F(28),fill=GREY)
    im.save(f"{OUT}/pin_nested_v2.png")

# 3. die blade gap
def gap():
    W,H=2400,1300; im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    ctext(d,(W/2,20),"Die Blade Safety Gap: keep 3-4 mm between two cutting lines",F(46),NAVY)
    def stick(x,y,w,h,lab):
        d.rounded_rectangle([x,y,x+w,y+h],28,outline=RED,width=5,fill=(255,247,225))
        ctext(d,(x+w/2,y+h/2-22),lab,F(36),NAVY)
    # wrong
    d.rectangle([60,120,1150,820],outline=(200,200,200),width=2)
    ctext(d,(605,135),"WRONG: lines touching (0-1 mm)",F(36),RED)
    stick(150,230,440,300,"LABEL"); stick(592,230,440,300,"LABEL")
    ctext(d,(605,600),"no wood between two blades:",F(30),RED); ctext(d,(605,650),"wood breaks, blade bends, size goes wrong",F(30),RED)
    d.line([(1050,160),(1120,230)],fill=RED,width=10); d.line([(1120,160),(1050,230)],fill=RED,width=10)
    # right
    d.rectangle([1250,120,2340,820],outline=(200,200,200),width=2)
    ctext(d,(1795,135),"RIGHT: 3-4 mm safety wood",F(36),GRN)
    stick(1320,230,440,300,"LABEL"); stick(1860,230,440,300,"LABEL")
    d.rectangle([1762,230,1858,530],fill=(222,190,140))
    arrow(d,(1700,580),(1760,580),GRN); arrow(d,(1920,580),(1860,580),GRN)
    ctext(d,(1810,600),"3-4 mm",F(34),GRN)
    d.line([(2250,180),(2280,210),(2330,150)],fill=GRN,width=10)
    # option common blade + sheet
    d.rectangle([60,880,1150,1260],outline=(200,200,200),width=2)
    ctext(d,(605,895),"OPTION: common blade (exactly 0 gap)",F(34),NAVY)
    d.rectangle([200,980,560,1180],outline=RED,width=5); d.rectangle([560,980,920,1180],outline=RED,width=5)
    d.line([(560,980),(560,1180)],fill=(0,0,0),width=9); ctext(d,(560,1190),"one shared blade",F(26))
    # sheet layout with gaps
    d.rectangle([1250,880,2340,1260],outline=NAVY,width=3)
    ctext(d,(1795,895),"Sheet layout: rows and columns with 4 mm gap",F(32),NAVY)
    for r in range(2):
        for c in range(6):
            x=1300+c*170; y=960+r*140
            d.ellipse([x,y,x+150,y+120],outline=RED,width=4)
    d.text((1300,1230),"Gap all sides = 4 mm,  keep 3 mm bleed inside the gap",F(22),fill=GREY)
    im.save(f"{OUT}/die_blade_gap.png")

# 4. desk calendar real look
def desk():
    W,H=2400,1300; im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    ctext(d,(W/2,20),"Desk Calendar: how it really looks",F(46),NAVY)
    # side view
    d.text((80,110),"Side view",F(34),fill=RED)
    base=900; ax,bx,top=200,900,330
    d.polygon([(ax,base),(550,top),(bx,base)],outline=NAVY,fill=(225,232,250))
    d.line([(ax,base),(550,top),(bx,base)],fill=NAVY,width=10); d.line([(ax,base),(bx,base)],fill=NAVY,width=10)
    for k in range(4): d.line([(550-8,top+8+k*3),(ax-12-k*6,base-14-k*2)],fill=(140+k*25,140+k*25,140+k*25),width=6)
    d.ellipse([515,top-35,585,top+35],outline=(90,90,90),width=9)
    arrow(d,(130,520),(370,600),NAVY,3); d.text((40,470),"Pages (art paper)",F(28),fill=NAVY)
    arrow(d,(960,560),(760,640),NAVY,3); d.text((900,500),"Stand board",F(28),fill=NAVY); d.text((900,535),"(laminated)",F(26),fill=GREY)
    d.text((600,top-90),"Spiral / wire-o",F(28),fill=(90,90,90))
    d.text((ax,base+20),"Board folded: front + back + base",F(26),fill=GREY)
    # front view
    d.text((1150,110),"Front view",F(34),fill=RED)
    fx,fy,fw,fh=1150,250,1150,650
    d.rectangle([fx,fy,fx+fw,fy+fh],fill=(248,250,255),outline=NAVY,width=5)
    for i in range(24):
        cx=fx+40+i*46; d.ellipse([cx,fy-22,cx+24,fy+22],outline=(90,90,90),width=5)
    d.rectangle([fx+20,fy+40,fx+fw-20,fy+260],fill=(60,90,170)); ctext(d,(fx+fw/2,fy+120),"Picture / company message",F(36),"white")
    ctext(d,(fx+fw/2,fy+290),"JANUARY 2027",F(42),NAVY)
    for r in range(5):
        for c in range(7):
            d.rectangle([fx+80+c*140,fy+360+r*55,fx+200+c*140,fy+405+r*55],outline=(190,200,220))
    d.text((fx,fy+fh+30),"Flip the page over the top -> next month",F(30),fill=NAVY)
    d.text((fx,fy+fh+80),"13 pages: Welcome, Jan ... Dec  (both sides printed = 26 sides)",F(28),fill=GREY)
    im.save(f"{OUT}/cal_desk_real.png")

four(); pin(); gap(); desk()

"""Original diagrams: paper grain direction, bi-fold card spread, book cover + spine anatomy."""
from PIL import Image, ImageDraw, ImageFont
import sys, math, random
OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/out"
FP = "/usr/share/fonts/noto/NotoSans.ttf"
def F(s): return ImageFont.truetype(FP, s)
NAVY=(20,40,100); RED=(210,30,40); GRN=(20,140,70); GREY=(110,110,110); LB=(232,240,252)
def ct(d,x,y,t,f,fill=(0,0,0)): d.text((x-d.textlength(t,font=f)/2,y),t,font=f,fill=fill)
def arrow(d,a,b,col,w=4,hs=16):
    d.line([a,b],fill=col,width=w); g=math.atan2(b[1]-a[1],b[0]-a[0])
    for s in (2.6,-2.6): d.line([b,(b[0]+hs*math.cos(g+s),b[1]+hs*math.sin(g+s))],fill=col,width=w)
def dim(d,a,b,t,col=NAVY,f=None,off=(0,0)):
    arrow(d,a,b,col,3); arrow(d,b,a,col,3); m=((a[0]+b[0])/2+off[0],(a[1]+b[1])/2+off[1]); ct(d,m[0],m[1],t,f or F(30),col)
def dash(d,a,b,col,w=4,on=18,off=12):
    L=math.dist(a,b); n=int(L//(on+off))+1
    for i in range(n):
        s=i*(on+off)/L; e=min(1,(i*(on+off)+on)/L)
        d.line([(a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s),(a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*e)],fill=col,width=w)

def grain():
    W,H=2400,1500; im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    ct(d,W/2,30,"Paper Grain Direction",F(56),NAVY)
    for k,(name,vert) in enumerate([("LONG GRAIN (LG)",True),("SHORT GRAIN (SG)",False)]):
        x0=150+k*1150; y0=170; w,h=600,840
        d.rectangle([x0,y0,x0+w,y0+h],fill=LB,outline=NAVY,width=5)
        random.seed(k)
        for i in range(34):
            if vert: x=x0+20+i*17; d.line([(x,y0+15),(x+random.randint(-4,4),y0+h-15)],fill=(160,175,205),width=2)
            else: y=y0+20+i*24; d.line([(x0+15,y),(x0+w-15,y+random.randint(-4,4))],fill=(160,175,205),width=2)
        ct(d,x0+w/2,y0+h+20,name,F(42),NAVY)
        ct(d,x0+w/2,y0+h+75,"fibres run along the "+("long side" if vert else "short side"),F(30),GREY)
        if vert: arrow(d,(x0+w+60,y0+h-80),(x0+w+60,y0+80),RED,6,24); d.text((x0+w+85,y0+h/2-20),"fibre",font=F(30),fill=RED)
        else: arrow(d,(x0+80,y0-40),(x0+w-80,y0-40),RED,6,24); d.text((x0+w/2-40,y0-95),"fibre",font=F(30),fill=RED)
        dim(d,(x0,y0+h+140),(x0+w,y0+h+140),"23 inch",off=(0,8))
        # tear test
        tx=x0+w+150 if True else 0
        bx=x0+w+170; by=y0+120
        d.text((bx,by-60),"Tear test",font=F(34),fill=NAVY)
        d.rectangle([bx,by,bx+260,by+300],outline=GREY,width=3)
        if vert: d.line([(bx+130,by),(bx+130,by+300)],fill=GRN,width=5); d.text((bx,by+310),"Along grain:",font=F(26),fill=GRN); d.text((bx,by+345),"straight tear",font=F(26),fill=GRN)
        else:
            pts=[(bx+130+(18 if i%2 else -18)*random.random()*1.6,by+i*20) for i in range(16)]
            d.line(pts,fill=RED,width=5); d.text((bx,by+310),"Across grain:",font=F(26),fill=RED); d.text((bx,by+345),"rough tear",font=F(26),fill=RED)
        # fold
        fy=by+460; d.text((bx,fy-50),"Fold",font=F(34),fill=NAVY)
        d.polygon([(bx,fy+140),(bx+130,fy),(bx+260,fy+140)],outline=NAVY,width=4)
        ok=vert; d.text((bx,fy+160),"clean fold" if ok else "cracks!",font=F(30),fill=GRN if ok else RED)
        if not ok:
            for j in range(5): d.line([(bx+110+j*10,fy+18),(bx+118+j*10,fy+40)],fill=RED,width=3)
    d.rounded_rectangle([150,H-150,W-150,H-50],18,fill=(255,245,225),outline=RED,width=3)
    ct(d,W/2,H-125,"Rule: book spine and every main fold must run PARALLEL to the grain.",F(38),RED)
    im.save(f"{OUT}/paper_grain.png")

def bifold():
    W,H=2400,1350; im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    ct(d,W/2,25,"Bi-fold Card: A4 flat spread (2 panels)",F(54),NAVY)
    pages=[("OUTSIDE (Front side of sheet)",["Page 4","Page 1"],["Back cover","Front cover"]),("INSIDE (Back side of sheet)",["Page 2","Page 3"],["Inside left","Inside right"])]
    for k,(t,ps,sub) in enumerate(pages):
        x0=170+k*1150; y0=200; w,h=1000,735
        ct(d,x0+w/2,y0-70,t,F(36),NAVY)
        for j in range(2):
            px=x0+j*w/2; d.rectangle([px,y0,px+w/2,y0+h],fill=LB if (j+k)%2 else (255,248,230),outline=NAVY,width=4)
            ct(d,px+w/4,y0+h/2-60,ps[j],F(64),NAVY); ct(d,px+w/4,y0+h/2+20,sub[j],F(30),GREY)
        dash(d,(x0+w/2,y0-15),(x0+w/2,y0+h+15),RED,5); ct(d,x0+w/2,y0+h+25,"Crease / fold",F(28),RED)
        dim(d,(x0,y0+h+100),(x0+w,y0+h+100),"297 mm (A4 long side)",off=(0,8))
        dim(d,(x0-45,y0),(x0-45,y0+h),"",)
        d.text((x0-110,y0+h/2-15),"210",font=F(28),fill=NAVY)
    # folded result
    fx=W/2; fy=1090
    arrow(d,(fx-200,fy+60),(fx-60,fy+60),GRN,5)
    d.rectangle([fx-20,fy,fx+180,fy+140],outline=NAVY,width=4,fill=(255,248,230)); ct(d,fx+80,fy+50,"Page 1",F(30),NAVY)
    d.line([(fx-20,fy),(fx-35,fy+12),(fx-35,fy+152),(fx-20,fy+140)],fill=NAVY,width=3)
    d.text((fx+210,fy+30),"Folded: Page 1 in front,",font=F(30),fill=GRN); d.text((fx+210,fy+70),"Page 4 at the back",font=F(30),fill=GRN)
    d.text((110,fy+20),"Print Page 4|1 on one side,",font=F(30),fill=GREY); d.text((110,fy+60),"then Page 2|3 on the other.",font=F(30),fill=GREY)
    im.save(f"{OUT}/bifold_spread.png")

def cover():
    W,H=2400,1500; im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    ct(d,W/2,25,"Book Cover Layout: Back + Spine + Front",F(54),NAVY)
    bl=40; x0=200; y0=260; bw=860; sp=160; h=860
    X=[x0,x0+bw,x0+bw+sp,x0+2*bw+sp]
    d.rectangle([x0-bl,y0-bl,X[3]+bl,y0+h+bl],fill=(255,232,232))
    d.rectangle([X[0],y0,X[1],y0+h],fill=(235,242,255)); d.rectangle([X[1],y0,X[2],y0+h],fill=(255,240,200)); d.rectangle([X[2],y0,X[3],y0+h],fill=(230,248,232))
    d.rectangle([X[0],y0,X[3],y0+h],outline=(0,0,0),width=4)
    for xx in (X[1],X[2]): dash(d,(xx,y0-bl-60),(xx,y0+h+bl+60),RED,5)
    ct(d,(X[0]+X[1])/2,y0+330,"BACK COVER",F(56),NAVY); ct(d,(X[0]+X[1])/2,y0+410,"blurb, barcode, price",F(30),GREY)
    ct(d,(X[2]+X[3])/2,y0+330,"FRONT COVER",F(56),NAVY); ct(d,(X[2]+X[3])/2,y0+410,"title, picture, author",F(30),GREY)
    sp_t=Image.new("RGBA",(700,90),(0,0,0,0)); ImageDraw.Draw(sp_t).text((10,10),"SPINE  (book title)",font=F(48),fill=NAVY)
    sp_t=sp_t.rotate(90,expand=True); im.paste(sp_t,(int(X[1]+sp/2-45),int(y0+100)),sp_t)
    # crop marks
    for cx in (X[0],X[3]):
        for cy in (y0,y0+h):
            sx=-1 if cx==X[0] else 1; sy=-1 if cy==y0 else 1
            d.line([(cx+sx*(bl+10),cy),(cx+sx*(bl+70),cy)],fill=(0,0,0),width=3); d.line([(cx,cy+sy*(bl+10)),(cx,cy+sy*(bl+70))],fill=(0,0,0),width=3)
    dim(d,(X[0],y0+h+130),(X[1],y0+h+130),"Width",off=(0,8)); dim(d,(X[1],y0+h+130),(X[2],y0+h+130),"Spine",off=(0,8)); dim(d,(X[2],y0+h+130),(X[3],y0+h+130),"Width",off=(0,8))
    dim(d,(X[3]+bl+110,y0),(X[3]+bl+110,y0+h),"",); d.text((X[3]+bl+20,y0-bl-110),"Height",font=F(30),fill=NAVY)
    ct(d,W/2,1320,"Red dashed = crease at spine      Pink edge = 3 mm bleed      Black corners = crop marks",F(30),RED)
    d.rounded_rectangle([200,H-120,W-200,H-40],16,fill=(255,245,225),outline=RED,width=3)
    ct(d,W/2,H-102,"Total width = Back + Spine + Front + 2 x 3 mm bleed;  spine = pages / 2 x paper thickness",F(32),RED)
    im.save(f"{OUT}/cover_spine.png")
grain(); bifold(); cover()

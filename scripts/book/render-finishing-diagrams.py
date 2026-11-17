"""Original diagrams: 4-fold brochure, window box die-line, hangtag lines, dangler nesting."""
from PIL import Image, ImageDraw, ImageFont
import sys, math, os
OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/out"
FB="/usr/share/fonts/noto/NotoSans-Bold.ttf"; FR="/usr/share/fonts/noto/NotoSans.ttf"
if not os.path.exists(FB): FB=FR
def F(s,b=False): return ImageFont.truetype(FB if b else FR, s)
NAVY=(20,40,100); RED=(210,30,40); GREY=(120,120,120); CY=(0,170,230); PINK=(255,190,205)
def ct(d,x,y,t,f,fill=(0,0,0)): d.text((x-d.textlength(t,font=f)/2,y),t,font=f,fill=fill)
def dash(d,a,b,col,w=4,on=18,off=12):
    L=math.dist(a,b); n=int(L//(on+off))+1
    for i in range(n):
        s=i*(on+off)/L; e=min(1,(i*(on+off)+on)/L)
        d.line([(a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s),(a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*e)],fill=col,width=w)
def arrow2(d,a,b,col,w=3,hs=14):
    d.line([a,b],fill=col,width=w)
    for p,q in ((a,b),(b,a)):
        g=math.atan2(q[1]-p[1],q[0]-p[0])
        for s in (2.6,-2.6): d.line([q,(q[0]+hs*math.cos(g+s),q[1]+hs*math.sin(g+s))],fill=col,width=w)
def crops(d,x0,y0,x1,y1,L=30,g=10):
    for x,y,sx,sy in ((x0,y0,-1,-1),(x1,y0,1,-1),(x0,y1,-1,1),(x1,y1,1,1)):
        d.line([(x+sx*g,y),(x+sx*(g+L),y)],fill="black",width=2); d.line([(x,y+sy*g),(x,y+sy*(g+L))],fill="black",width=2)
def cmyk(d,x,y):
    for i,(n,c) in enumerate((("C",(0,170,230)),("M",(230,0,125)),("Y",(255,225,0)),("K",(20,20,20)))):
        d.rectangle([x+i*44,y,x+i*44+38,y+26],fill=c); ct(d,x+i*44+19,y-1,n,F(20,True),"black" if n=="Y" else "white")
def gp(d,x,y): ct(d,x,y,"G | P",F(28,True),RED)

def fourfold():
    W,H=2400,1500; im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    ct(d,W/2,25,"4-Fold Brochure (Roll Fold, 8 panels) - flat 20.5 x 8.5 inch",F(54,True),NAVY)
    
    def side(x0,y0,title,labels,order):
        x=x0; h=440; ct(d,x0+520,y0-70,title,F(40,True),NAVY)
        ws=order
        d.rectangle([x0,y0,x0+sum(ws),y0+h],outline="black",width=4)
        for i,w in enumerate(ws):
            d.rectangle([x+8,y0+8,x+w-8,y0+h-8],fill=(240,245,252))
            ct(d,x+w/2,y0+170,labels[i],F(44,True),NAVY)
            ct(d,x+w/2,y0+235,f"{'5.0' if w<260 else '5.17'}\"",F(30),GREY)
            x+=w
            if i<3: dash(d,(x,y0-20),(x,y0+h+20),RED,4)
        crops(d,x0,y0,x0+sum(ws),y0+h); cmyk(d,x0,y0-40)
        arrow2(d,(x0,y0+h+60),(x0+sum(ws),y0+h+60),"black"); ct(d,x0+sum(ws)/2,y0+h+72,"20.5 inch",F(30,True))
    side(120,250,"FRONT side (outside)",["P2","P7","P8","P1"],[252,262,262,262])
    side(1280,250,"BACK side (inside)",["P3","P4","P5","P6"],[262,262,262,252])
    gp(d,W/2,1000)
    y=1080
    for t in ["Red dashed = fold line.  P1 = front cover,  P8 = back cover.",
              "P2/P3 panel folds in first (innermost), so it is 1-2 mm narrower and does not buckle.",
              "Fold order: innermost panel first, then keep rolling toward P1 - test with a paper dummy first.",
              "Two sides: Sheetwise / Back to Back (2 plate sets) or Work and Turn (1 plate set)."]:
        ct(d,W/2,y,t,F(34),RED if "dashed" in t else (0,0,0)); y+=70
    im.save(f"{OUT}/fourfold_brochure.png")

def windowbox():
    W,H=2400,1500; im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    ct(d,W/2,25,"Window Box - flat die-line with window and hang hole",F(54,True),NAVY)
    x0,y0=360,420; pan=[("GLUE",90),("BACK",380),("SIDE",220),("FRONT",380),("SIDE",220)]; h=560
    xs=[x0]
    for _,w in pan: xs.append(xs[-1]+w)
    for i,(n,w) in enumerate(pan):
        a=xs[i]
        if n=="GLUE": d.polygon([(a,y0+40),(a+w,y0),(a+w,y0+h),(a,y0+h-40)],outline="black",width=4)
        else: d.rectangle([a,y0,a+w,y0+h],outline="black",width=4)
        ct(d,a+w/2,y0+h-60,n,F(34 if n!="GLUE" else 26,True),NAVY)
    for x in xs[1:-1]: dash(d,(x,y0),(x,y0+h),RED)
    fx=xs[3]; d.rectangle([fx+60,y0+90,fx+320,y0+420],outline="black",width=5)
    d.rectangle([fx+30,y0+60,fx+350,y0+450],outline=CY,width=3)
    ct(d,fx+190,y0+220,"WINDOW",F(34,True),"black")
    d.line([(fx+350,y0+455),(fx+520,y0+700)],fill=CY,width=2); d.text((fx+430,y0+705),"PET/PVC film: 10 mm bigger each side",font=F(28),fill=CY)
    for (a,w) in ((xs[1],380),(xs[3],380)):
        for yy,up in ((y0,True),(y0+h,False)):
            t=170
            pts=[(a,yy),(a+20,yy-t if up else yy+t),(a+w-20,yy-t if up else yy+t),(a+w,yy)]
            d.line(pts,fill="black",width=4); dash(d,(a,yy),(a+w,yy),RED)
    hx=xs[1]+190; hy=y0-120
    d.rounded_rectangle([hx-70,hy-20,hx+70,hy+20],20,outline="black",width=4); ct(d,hx,hy-80,"HANG HOLE",F(28,True),RED)
    for (a,w) in ((xs[2],220),(xs[4],220)):
        for yy,up in ((y0,True),(y0+h,False)):
            d.line([(a,yy),(a+30,yy-120 if up else yy+120),(a+w-30,yy-120 if up else yy+120),(a+w,yy)],fill="black",width=4)
    cmyk(d,x0,140); gp(d,W/2,1250)
    ct(d,W/2,1310,"Solid black = cutting     Red dashed = creasing     Cyan = film size (not printed)",F(32),RED)
    ct(d,W/2,1370,"Keep text, barcode and logo 5 mm away from the window edge.",F(32))
    im.save(f"{OUT}/window_box_dieline.png")

def hangtag():
    W,H=2400,1500; im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    ct(d,W/2,25,"Hangtag: lines and marks",F(54,True),NAVY)
    x0,y0,w,h=200,160,460,1080; b=26; s=44
    d.rounded_rectangle([x0-b,y0-b,x0+w+b,y0+h+b],60,fill=PINK)
    d.rounded_rectangle([x0,y0,x0+w,y0+h],45,fill=(240,245,252),outline="black",width=5)
    d.rounded_rectangle([x0+s,y0+s,x0+w-s,y0+h-s],30,outline=CY,width=4)
    d.ellipse([x0+w/2-22,y0+70,x0+w/2+22,y0+114],outline="black",width=4)
    ct(d,x0+w/2,y0+260,"BRAND",F(52,True),NAVY); ct(d,x0+w/2,y0+330,"since 2026",F(30),GREY)
    for yy,t in ((y0+520,"HOLOGRAM"),(y0+700,"BARCODE / PRICE")):
        dash(d,(x0+70,yy),(x0+w-70,yy),GREY,2); dash(d,(x0+70,yy+130),(x0+w-70,yy+130),GREY,2)
        dash(d,(x0+70,yy),(x0+70,yy+130),GREY,2); dash(d,(x0+w-70,yy),(x0+w-70,yy+130),GREY,2)
        ct(d,x0+w/2,yy+48,t,F(28),GREY)
    lx=1000; items=[(180,(x0+w/2+22,y0+92),RED,"1. Hole - punched after cutting, eyelet if needed"),
        (310,(x0+w+b/2,y0+300),(220,60,110),"2. Bleed (pink) - colour runs 2-3 mm outside the cut"),
        (440,(x0+w,y0+450),(0,0,0),"3. Cutting line (black) - die cuts here, round corners"),
        (570,(x0+w-s,y0+560),CY,"4. Safe line (cyan) - keep text & logo inside, 3-4 mm in"),
        (700,(x0+w-70,y0+585),GREY,"5. Dashed box - hologram / barcode space")]
    for yy,(tx,ty),c,t in items:
        mx=lx-60
        d.line([(lx-10,yy),(mx,yy),(tx+8,ty)],fill=c,width=4)
        d.ellipse([tx-9,ty-9,tx+9,ty+9],fill=c)
        d.text((lx,yy-24),t,font=F(36,True),fill=c)
    # sheet example
    sx,sy=1500,900; ct(d,1900,sy-100,"On sheet: 4 x 2 tags, cutting 13 x 9.4 inch",F(32,True),NAVY)
    for r in range(2):
        for c in range(4):
            a=sx+c*200; bb=sy+r*260
            d.rounded_rectangle([a+8,bb+8,a+192,bb+252],22,outline="black",width=3)
            d.rounded_rectangle([a+24,bb+24,a+176,bb+236],14,outline=CY,width=2)
    crops(d,sx,sy,sx+800,sy+520); cmyk(d,sx,sy-40); gp(d,sx+400,sy+560)
    im.save(f"{OUT}/hangtag_lines.png")

def dangler():
    W,H=2400,1500; im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    ct(d,W/2,25,"Dangler - shaped die-cut, nested 180 degrees to save board",F(54,True),NAVY)
    def shape(cx,top,flip):
        s=-1 if flip else 1
        pts=[(-150,0),(150,0),(150,380),(90,430),(-90,430),(-150,380)]
        P=[(cx+x*s,top+(y if not flip else 430-y)) for x,y in pts]
        d.polygon(P,fill=(232,245,236),outline="black"); d.line(P+[P[0]],fill="black",width=4)
        hy=top+(40 if not flip else 390); d.ellipse([cx-16,hy-16,cx+16,hy+16],outline="black",width=4)
        ct(d,cx,top+180,"BUY 1",F(40,True),NAVY); ct(d,cx,top+235,"GET 1",F(40,True),RED)
    sx,sy=250,230; sw,sh=1900,980
    for i in range(6):
        cx=sx+180+i*310; shape(cx,sy+40,i%2==1); shape(cx,sy+520,i%2==0)
    d.rectangle([sx,sy,sx+sw,sy+sh],outline=NAVY,width=3)
    crops(d,sx,sy,sx+sw,sy+sh); cmyk(d,sx,sy-45); gp(d,W/2,sy+sh+20)
    ct(d,W/2,1290,"Every second dangler is turned 180 degrees so the narrow ends fit together.",F(34))
    ct(d,W/2,1350,"Board: 300-350 GSM art card, often laminated. Hole at top for string or hook.",F(34))
    im.save(f"{OUT}/dangler_nesting.png")
fourfold(); windowbox(); hangtag(); dangler()

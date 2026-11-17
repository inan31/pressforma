"""Original diagrams: CMYK common colours, paper cutting chart, carton anatomy, bottle label."""
from PIL import Image, ImageDraw, ImageFont
import sys, math
OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/out"
FB="/usr/share/fonts/noto/NotoSans-Bold.ttf"; FR="/usr/share/fonts/noto/NotoSans.ttf"
import os
if not os.path.exists(FB): FB=FR
def F(s,b=False): return ImageFont.truetype(FB if b else FR, s)
NAVY=(20,40,100); RED=(210,30,40); GREY=(110,110,110); LB=(232,240,252)
def ct(d,x,y,t,f,fill=(0,0,0)): d.text((x-d.textlength(t,font=f)/2,y),t,font=f,fill=fill)
def cmyk2rgb(c,m,y,k): return tuple(int(255*(1-v/100)*(1-k/100)) for v in (c,m,y))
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

def cmyk():
    rows=[("Red",0,90,85,0,(220,40,40)),("Orange",0,60,100,0,(240,125,30)),("Yellow",0,0,100,0,(255,230,0)),
          ("Green",100,0,100,0,(0,155,75)),("Royal Blue",100,80,0,0,(20,60,160)),("Navy",100,100,0,20,(35,30,110)),
          ("Purple",30,55,0,30,(125,90,145)),("Magenta",0,100,0,0,(230,0,125)),("Brown",0,60,90,50,(130,70,25)),
          ("Rich Black",40,30,30,100,(15,15,20))]
    W=1800; RH=110; top=330; H=top+RH*len(rows)+200
    im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    d.rectangle([20,20,W-20,H-20],outline=NAVY,width=8)
    ct(d,W/2,60,"CMYK Recipes for Everyday Colours",F(64,True),NAVY)
    cols=[("Colour",160),("C",560),("M",760),("Y",960),("K",1160),("Sample",1480)]
    inks={"C":(0,170,230),"M":(230,0,125),"Y":(255,230,0),"K":(25,25,25)}
    for n,x in cols:
        if n in inks:
            d.rounded_rectangle([x-55,190,x+55,280],12,fill=inks[n]); ct(d,x,205,n+" %",F(44,True),"black" if n=="Y" else "white")
        else: ct(d,x if n!="Colour" else x+80,215,n,F(44,True),NAVY)
    for i,(nm,c,m,y,k,rgb) in enumerate(rows):
        y0=top+i*RH
        if i%2==0: d.rectangle([40,y0,W-40,y0+RH],fill=(244,247,253))
        d.text((90,y0+30),nm,font=F(42),fill=NAVY)
        for v,x in zip((c,m,y,k),(560,760,960,1160)): ct(d,x,y0+28,str(v),F(46,True),(0,0,0))
        d.rounded_rectangle([1380,y0+12,1580,y0+RH-12],10,fill=rgb,outline=GREY,width=2)
    ct(d,W/2,H-150,"Screen colour and paper colour never match 100% - always check a printed proof.",F(36),RED)
    ct(d,W/2,H-95,"Rich Black is for big solid areas only; small text uses plain K 100.",F(36),RED)
    im.save(f"{OUT}/cmyk_common_colours.png")

def fmt(v):
    s=f"{v:.2f}".rstrip("0").rstrip("."); return s
def pieces(a,b,n):
    out=[]; w,h=max(a,b),min(a,b)
    for _ in range(n):
        w,h=max(w/2,h),min(w/2,h)  # cut the long side in half
        out.append((w,h))
    return out
def papercut():
    sheets=[("Offset / Art",[(23,36)]),("Art Card",[(22,28)]),
            ("Duplex Board",[(31.5,41.5)]),("Swedish Board",[(28,44)])]
    heads=["Sheet","2 pcs","3 pcs","4 pcs","8 pcs","16 pcs"]
    W=2400; RH=100; top=290; n=sum(len(s) for _,s in sheets); H=top+RH*n+560
    im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    d.rectangle([20,20,W-20,H-20],outline=NAVY,width=8)
    ct(d,W/2,50,"Paper Cutting Chart (inch)",F(66,True),NAVY)
    ct(d,W/2,140,"2-4-8-16: cut the LONG side in half each time. 3 pcs: cut the long side in three equal parts. Size of ONE piece shown.",F(32),GREY)
    X=[60,330,640,1000,1340,1680,2010,W-60]
    d.rectangle([X[0],top-80,X[-1],top],fill=NAVY)
    ct(d,(X[0]+X[1])/2,top-62,"Paper",F(38,True),"white")
    for j,hd in enumerate(heads): ct(d,(X[j+1]+X[j+2])/2,top-62,hd,F(38,True),"white")
    tints=[(225,236,252),(255,238,220),(226,244,230),(245,232,248)]
    r=0
    for gi,(g,ss) in enumerate(sheets):
        y0=top+r*RH; y1=y0+RH*len(ss)
        d.rectangle([X[0],y0,X[1],y1],fill=tints[gi],outline=NAVY,width=2)
        words=g.split(" / ") if "/" in g else g.split(" ")
        for k,wd in enumerate(words): ct(d,(X[0]+X[1])/2,(y0+y1)/2-25*len(words)+k*50,wd,F(34,True),NAVY)
        for a,b in ss:
            y=top+r*RH
            d.rectangle([X[1],y,X[-1],y+RH],fill=tints[gi] if r%2 else "white",outline=(190,200,220),width=2)
            ct(d,(X[1]+X[2])/2,y+25,f"{fmt(a)} x {fmt(b)}",F(42,True),RED)
            pc=pieces(a,b,4); L,S=max(a,b),min(a,b); t3=(max(L/3,S),min(L/3,S))
            for j,(w,h) in enumerate([pc[0],t3]+pc[1:]):
                ct(d,(X[j+2]+X[j+3])/2,y+27,f"{fmt(h)} x {fmt(w)}",F(38),(0,0,0))
            r+=1
    d.rectangle([X[0],top-80,X[-1],top+RH*n],outline=NAVY,width=4)
    # halving diagram
    by=top+RH*n+60; bw,bh=260,170
    labels=["Full","2 pcs","3 pcs","4 pcs","8 pcs","16 pcs"]
    for i in range(6):
        x=90+i*385; d.rectangle([x,by,x+bw,by+bh],fill=LB,outline=NAVY,width=4)
        cols,rows=[(1,1),(2,1),(3,1),(2,2),(4,2),(4,4)][i]
        for c in range(1,cols): dash(d,(x+bw*c/cols,by),(x+bw*c/cols,by+bh),RED,3,12,8)
        for q in range(1,rows): dash(d,(x,by+bh*q/rows),(x+bw,by+bh*q/rows),RED,3,12,8)
        ct(d,x+bw/2,by+bh+15,labels[i],F(34,True),NAVY)
        if i<5: d.line([(x+bw+25,by+bh/2),(x+bw+80,by+bh/2)],fill=GREY,width=5); d.polygon([(x+bw+80,by+bh/2-14),(x+bw+105,by+bh/2),(x+bw+80,by+bh/2+14)],fill=GREY)
    ct(d,W/2,H-150,"Red dashed line = knife cut. Pure size only: keep gripper, bleed and trim allowance extra.",F(36),RED)
    im.save(f"{OUT}/paper_cutting_chart.png")

def carton():
    W,H=2400,1500; im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    ct(d,W/2,25,"Carton Anatomy (Reverse Tuck End) - flat die-cut blank",F(54,True),NAVY)
    L,Wd,D=330,200,330  # length, width, depth(height) panels in px
    x0=200; y0=470
    panels=[("GLUE FLAP",60),("BACK",L),("SIDE",Wd),("FRONT",L),("SIDE",Wd)]
    xs=[x0]; 
    for _,w in panels: xs.append(xs[-1]+w)
    # body
    for i,(nm,w) in enumerate(panels):
        a,b=xs[i],xs[i+1]
        if nm=="GLUE FLAP": d.polygon([(a,y0+30),(b,y0),(b,y0+D),(a,y0+D-30)],fill=LB,outline=(0,0,0),width=4)
        else: d.rectangle([a,y0,b,y0+D],fill=LB)
        ct(d,(a+b)/2,y0+D/2-20,nm if nm!="GLUE FLAP" else "",F(36,True),NAVY)
    t=Image.new("RGBA",(300,60),(0,0,0,0)); ImageDraw.Draw(t).text((5,5),"GLUE FLAP",font=F(32,True),fill=RED)
    t=t.rotate(90,expand=True); im.paste(t,(xs[0]+8,y0+20),t)
    d.line([(xs[1],y0),(xs[-1],y0)],fill=(0,0,0),width=4); d.line([(xs[1],y0+D),(xs[-1],y0+D)],fill=(0,0,0),width=4)
    d.line([(xs[-1],y0),(xs[-1],y0+D)],fill=(0,0,0),width=4)
    for x in xs[1:-1]: dash(d,(x,y0),(x,y0+D),(0,0,0),4)
    # top tuck on FRONT (index 3) top, bottom tuck on BACK bottom (reverse)
    def tuck(a,b,yb,up):
        s=-1 if up else 1; dash(d,(a,yb),(b,yb),(0,0,0),4)
        y1=yb+s*Wd; d.line([(a,yb),(a,y1),(b,y1),(b,yb)],fill=(0,0,0),width=4); d.rectangle([min(a,b)+2,min(yb,y1)+2,max(a,b)-2,max(yb,y1)-2],fill=(245,248,255))
        dash(d,(a,y1),(b,y1),(0,0,0),4); y2=y1+s*70
        d.line([(a,y1),(a+20,y2),(b-20,y2),(b,y1)],fill=(0,0,0),width=4)
        ct(d,(a+b)/2,(yb+y1)/2-20,"TUCK LID",F(32,True),NAVY); ct(d,(a+b)/2,(y1+y2)/2-18,"tuck flap",F(26),GREY)
    def dust(a,b,yb,up):
        s=-1 if up else 1; dash(d,(a,yb),(b,yb),(0,0,0),4)
        d.line([(a,yb),(a+15,yb+s*150),(b-40,yb+s*150),(b,yb)],fill=(0,0,0),width=4)
        ct(d,(a+b)/2,yb+s*80-18,"dust flap",F(26),GREY)
    tuck(xs[3],xs[4],y0,True); dust(xs[2],xs[3],y0,True); dust(xs[4],xs[5],y0,True)
    tuck(xs[1],xs[2],y0+D,False); dust(xs[2],xs[3],y0+D,False); dust(xs[4],xs[5],y0+D,False)
    # dims
    yd=y0+D+330
    arrow2(d,(xs[1],yd),(xs[2],yd),NAVY); ct(d,(xs[1]+xs[2])/2,yd+10,"L (length)",F(30),NAVY)
    arrow2(d,(xs[2],yd),(xs[3],yd),NAVY); ct(d,(xs[2]+xs[3])/2,yd+10,"W",F(30),NAVY)
    xr=xs[-1]+60; arrow2(d,(xr,y0),(xr,y0+D),NAVY); d.text((xr+15,y0+D/2-20),"D (height)",font=F(30),fill=NAVY)
    # legend
    lx=xs[-1]+20; ly=180
    d.line([(lx,ly),(lx+90,ly)],fill=(0,0,0),width=4); d.text((lx+110,ly-22),"Cutting line",font=F(30),fill=(0,0,0))
    dash(d,(lx,ly+60),(lx+90,ly+60),(0,0,0),4,14,10); d.text((lx+110,ly+38),"Creasing line",font=F(30),fill=(0,0,0))
    d.rounded_rectangle([200,H-130,W-200,H-40],16,fill=(255,245,225),outline=RED,width=3)
    ct(d,W/2,H-110,"Reverse tuck: top lid opens from FRONT, bottom lid from BACK.  Glue flap is pasted inside the last side panel.",F(30),RED)
    im.save(f"{OUT}/carton_anatomy.png")

def label():
    W,H=2400,1250; im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    ct(d,W/2,25,"Bottle / Jar Label Layout (wrap-around)",F(54,True),NAVY)
    x0,y0,w,h=220,250,1700,560; overlap=110
    d.rectangle([x0-25,y0-25,x0+w+25,y0+h+25],fill=(255,225,230))
    d.rectangle([x0,y0,x0+w,y0+h],fill=LB,outline=(0,0,0),width=4)
    d.rectangle([x0+w-overlap,y0,x0+w,y0+h],fill="white"); dash(d,(x0+w-overlap,y0),(x0+w-overlap,y0+h),RED,3)
    parts=[("FRONT",0.0,0.4,"logo, product name"),("SIDE",0.4,0.65,"ingredients, barcode"),("BACK",0.65,0.935,"use, MFG / EXP date")]
    for nm,a,b,sub in parts:
        xa=x0+w*a; xb=x0+w*b
        if a>0: dash(d,(xa,y0+20),(xa,y0+h-20),GREY,3,10,10)
        ct(d,(xa+xb)/2,y0+h/2-60,nm,F(48,True),NAVY); ct(d,(xa+xb)/2,y0+h/2+10,sub,F(28),GREY)
    t=Image.new("RGBA",(500,60),(0,0,0,0)); ImageDraw.Draw(t).text((5,5),"OVERLAP 0.5 in - keep blank",font=F(28,True),fill=RED)
    t=t.rotate(90,expand=True); im.paste(t,(int(x0+w-overlap+30),y0+30),t)
    arrow2(d,(x0,y0+h+90),(x0+w,y0+h+90),NAVY); ct(d,x0+w/2,y0+h+100,"Label length = bottle diameter x 3.14 + 0.5 in overlap",F(32),NAVY)
    xr=x0+w+90; arrow2(d,(xr,y0),(xr,y0+h),NAVY); d.text((xr+15,y0+h/2-60),"Height",font=F(30),fill=NAVY); d.text((xr+15,y0+h/2-20),"= label",font=F(26),fill=NAVY); d.text((xr+15,y0+h/2+15),"panel - 2 mm",font=F(26),fill=NAVY)
    ct(d,W/2,y0+h+180,"Pink edge = 2-3 mm bleed      Red dashed = overlap start      Grey dashed = panel guide (not printed)",F(30),RED)
    d.rounded_rectangle([200,H-130,W-200,H-40],16,fill=(255,245,225),outline=RED,width=3)
    ct(d,W/2,H-110,"Example: 60 mm bottle -> 60 x 3.14 = 188.4 mm + 12.7 mm overlap = about 201 mm label length",F(32),RED)
    im.save(f"{OUT}/bottle_label_layout.png")
if __name__=="__main__":
    which=sys.argv[2:] or ["cmyk","papercut","carton","label"]
    for w in which: globals()[w]()

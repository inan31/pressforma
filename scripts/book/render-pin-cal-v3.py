"""Original diagrams: desk calendar sheetwise set 2, and 40-page booklet reading order."""
import sys
sys.argv=[sys.argv[0]]+sys.argv[1:]
exec(open(__file__.replace("render-pin-cal-v3.py","render-fix-diagrams.py")).read().split("# 1. Four methods")[0])
OUT=sys.argv[1] if len(sys.argv)>1 else "/tmp/out"
def cal2():
    W,H=2400,1500; im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    ctext(d,(W/2,20),"Desk Calendar - Back to Back / Sheetwise - SET 2 (pages 11-13)",F(48),NAVY)
    pages={11:("October","November"),12:("November","December"),13:("December","Next Year")}
    order=[11,12,13,11,12,13,11,12,13,None]
    for j,side in enumerate(["FRONT plate","BACK plate (columns swapped)"]):
        x0=120+j*1140; y0=130; cw,ch=440,230
        d.text((x0,y0),side,F(38),fill=RED)
        d.rectangle([x0,y0+60,x0+2*cw+40,y0+60+5*ch+40],outline=NAVY,width=5)
        for i,p in enumerate(order):
            r,c=divmod(i,2)
            if j==1: c=1-c
            x=x0+20+c*cw; y=y0+80+r*ch
            if p is None:
                d.rectangle([x+6,y+6,x+cw-6,y+ch-6],fill=(245,245,245),outline=GREY,width=2)
                ctext(d,(x+cw/2,y+90),"blank",F(34),GREY); continue
            d.rectangle([x+6,y+6,x+cw-6,y+ch-6],fill=PAL[p-10],outline=NAVY,width=3)
            ctext(d,(x+cw/2,y+40),pages[p][j],F(48),NAVY)
            ctext(d,(x+cw/2,y+130),f"leaf {p} - {'front' if j==0 else 'back'}",F(30),(0,0,0))
        ctext(d,(x0+cw+20,y0+60+5*ch+50),"G | P  (gripper)",F(30),GREY)
    ctext(d,(W/2,1430),"3 leaves x 3 copies = 9 cells, 1 blank. 334 sheets give 1000 of each leaf.",F(34),GRN)
    im.save(f"{OUT}/cal_desk_b2b_set2.png")
def pinread():
    W,H=2400,1250; im=Image.new("RGB",(W,H),"white"); d=ImageDraw.Draw(im)
    ctext(d,(W/2,20),"After pinning: open the book and read 1 -> 40",F(48),NAVY)
    spreads=[(None,1),(2,3),(4,5),("...","..."),(20,21),("...","..."),(36,37),(38,39),(40,None)]
    bw=240
    for i,(l,r) in enumerate(spreads):
        x=40+i*262; y=200
        for k,v in enumerate((l,r)):
            px=x+k*(bw//2)
            if v is None: continue
            col=LB if v!="..." else (250,250,250)
            d.rectangle([px,y,px+bw//2,y+300],fill=col,outline=NAVY,width=3)
            ctext(d,(px+bw//4,y+120),str(v),F(46),NAVY)
        if l is not None and r is not None and l!="...": d.line([(x+bw//2,y),(x+bw//2,y+300)],fill=RED,width=4)
    ctext(d,(40+0*262+180,520),"page 1 = first",F(28),GRN)
    ctext(d,(40+4*262+120,520),"centre: pin seen",F(28),RED)
    ctext(d,(40+8*262+60,520),"page 40 = last",F(28),GRN)
    arrow(d,(200,600),(2200,600),GRN,6,24)
    ctext(d,(W/2,620),"reading direction",F(30),GRN)
    d.text((80,720),"Why are 40 and 1 side by side on the flat sheet?",F(40),fill=RED)
    for i,t in enumerate(["The OUTSIDE sheet wraps the whole book.",
        "Its right half becomes page 1 (start), its left half becomes page 40 (end).",
        "So on the flat sheet they sit together, but in the finished book they are first and last.",
        "Every sheet follows this: left + right = 41 (39|2, 38|3 ... 21|20)."]):
        d.text((110,800+i*80),"- "+t,F(34),fill=(0,0,0))
    im.save(f"{OUT}/pin_read_order.png")
cal2(); pinread()

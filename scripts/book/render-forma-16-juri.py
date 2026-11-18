"""16-page Juri (Work and Turn) plate + relabel 32-page Sheetwise titles.

Page numbers come from a fold simulation (2 cols x 4 rows half sheet, folds:
bottom up, bottom up, right over left) and are asserted below.
Usage: python3 scripts/book/render-forma-16-juri.py OUT_DIR [FRONT32 BACK32]
"""
import sys
from PIL import Image, ImageDraw, ImageFont

F = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
NAVY, RED, INK = (14, 30, 90), (210, 25, 25), (20, 20, 60)

# Juri plate (front view), 4 cols x 4 rows. (page, head_up)
LEFT = [[2, 9], [5, 14], [8, 15], [3, 12]]       # front 8 pages
RIGHT = [[10, 1], [13, 6], [16, 7], [11, 4]]     # back 8 pages (back-plate drawing)
UP = [True, False, True, False]
GRID = [LEFT[r] + RIGHT[r] for r in range(4)]

# --- checks: after a left-right turn, cell (c,r) backs onto (3-c,r) ---
BACK = {1: 2, 2: 1}
for p in range(1, 17):
    BACK[p] = p + 1 if p % 2 else p - 1
for r in range(4):
    for c in range(4):
        assert BACK[GRID[r][c]] == GRID[r][3 - c], (r, c)
assert sorted(sum(LEFT, [])) == sorted(set(sum(LEFT, []))) and len(set(sum(GRID, []))) == 16

COL = [(255, 179, 186), (186, 225, 255), (200, 255, 200), (255, 230, 170), (220, 200, 255),
       (170, 255, 230), (255, 205, 170), (240, 255, 170), (170, 220, 255), (255, 170, 210),
       (190, 200, 255), (210, 255, 160), (255, 190, 160), (170, 255, 255), (255, 235, 140), (200, 230, 255)]


def font(s):
    return ImageFont.truetype(F, s)


def text_c(d, xy, s, f, fill, img=None, rot=False):
    if not rot:
        d.text(xy, s, font=f, fill=fill, anchor="mm")
        return
    tw, th = d.textbbox((0, 0), s, font=f)[2:]
    t = Image.new("RGBA", (tw + 20, th + 20), (0, 0, 0, 0))
    ImageDraw.Draw(t).text(((tw + 20) / 2, (th + 20) / 2), s, font=f, fill=fill, anchor="mm")
    t = t.rotate(180)
    img.paste(t, (int(xy[0] - t.width / 2), int(xy[1] - t.height / 2)), t)


def juri16(out):
    W, H = 1860, 1600
    im = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(im)
    d.text((90, 40), "16 Pages Juri (Work and Turn) - ONE PLATE (8 + 8)", font=font(38), fill=NAVY, anchor="lm")
    x0, y0, x1, y1 = 70, 80, 1790, 1410
    d.rectangle([x0, y0, x1, y1], outline="black", width=4)
    for (a, b, c, e) in [(20, y0, 60, y0), (x0, 30, x0, 70), (1800, y0, 1840, y0), (x1, 30, x1, 70),
                         (20, y1, 60, y1), (x0, y1 + 10, x0, y1 + 50), (1800, y1, 1840, y1), (x1, y1 + 10, x1, y1 + 50)]:
        d.line([a, b, c, e], fill="black", width=3)
    d.text(((x0 + x1) / 2, 108), "Gripper 0.5\" (same edge both prints)", font=font(26), fill=RED, anchor="mm")
    gx0, gy0, cw, ch = 90, 150, 420, 300
    for r in range(4):
        for c in range(4):
            p = GRID[r][c]
            bx, by = gx0 + c * cw, gy0 + r * ch
            d.rectangle([bx, by, bx + cw, by + ch], fill=COL[p - 1], outline=(40, 40, 40), width=3)
            cx, cy = bx + cw / 2, by + ch / 2
            if UP[r]:
                text_c(d, (cx, cy + 10), f"Page {p}", font(52), INK)
                d.polygon([(cx - 22, by + 46), (cx + 22, by + 46), (cx, by + 18)], fill=RED)
                d.text((cx + 30, by + 30), "HEAD", font=font(22), fill=RED, anchor="lm")
            else:
                text_c(d, (cx, cy - 10), f"Page {p}", font(52), INK, im, rot=True)
                d.polygon([(cx - 22, by + ch - 46), (cx + 22, by + ch - 46), (cx, by + ch - 18)], fill=RED)
                text_c(d, (cx - 70, by + ch - 32), "HEAD", font(22), RED, im, rot=True)
    mx = gx0 + 2 * cw
    for yy in range(gy0 - 26, gy0 + 4 * ch + 4, 24):
        d.line([mx, yy, mx, yy + 14], fill=(0, 150, 210), width=6)
    d.text((gx0 + cw, 1445), "FRONT 8 pages", font=font(28), fill=NAVY, anchor="mm")
    d.text((gx0 + 3 * cw, 1445), "BACK 8 pages", font=font(28), fill=NAVY, anchor="mm")
    for i, cc in enumerate([(0, 170, 230), (230, 0, 140), (255, 220, 0), (0, 0, 0)]):
        d.rectangle([110 + i * 50, 1365, 150 + i * 50, 1395], fill=cc)
    d.text((mx + 60, 1380), "G|P", font=font(28), fill="black", anchor="mm")
    d.text((90, 1500), "Sheet 23 x 36 in  |  print, turn left to right, print again on the same plate", font=font(28), fill=(60, 60, 60), anchor="lm")
    d.text((90, 1550), "Blue dashed line = cut in the middle  ->  2 copies of the 16-page forma", font=font(28), fill=(60, 60, 60), anchor="lm")
    im.save(out)


def retitle(src, out, side):
    im = Image.open(src).convert("RGB")
    d = ImageDraw.Draw(im)
    d.rectangle([80, 0, 1760, 74], fill="white")
    d.text((90, 40), f"32 Pages Back to Back (Sheetwise) - {side} PLATE", font=font(38), fill=NAVY, anchor="lm")
    d.rectangle([80, 1480, 1840, 1540], fill="white")
    d.text((90, 1507), "Sheet 23 x 36 in  |  16 pages per plate  |  2 separate plates (front + back)", font=font(28), fill=(60, 60, 60), anchor="lm")
    im.save(out)


if __name__ == "__main__":
    o = sys.argv[1]
    juri16(f"{o}/forma_16_juri.png")
    if len(sys.argv) > 3:
        retitle(sys.argv[2], f"{o}/forma_32_front_v2.png", "FRONT")
        retitle(sys.argv[3], f"{o}/forma_32_back_v2.png", "BACK")
    print("ok")

# Cover fix + PDF download fix

## 1. PDF download (left-shift problem)
- Download currently captures the page while it sits off-centre on screen, so the cover is cut on the right and white space appears on the left.
- Fix: capture each A4 page at its exact fixed size (independent of screen position/scroll), one page per PDF page, high resolution (about 3x).
- Check by actually downloading in the test browser and viewing the PDF pages.

## 2. Cover - bring back the earlier version
- Return to the earlier cover layout and look (your 2nd picture): same title, same machine, same high quality.
- Only change in the picture: in the marked area (right side, white box + silver sheets) and around the books, put fewer books and add packaging items - shopping bag, printed box, desk calendar, leaflet.
- The offset machine and overall style stay the same (edited from the earlier picture, not a new one).

## 3. Money icon
- Replace the round "$" icon in the yellow strip with a cash/banknote icon.

## 4. All cover text in English
- Subtitle: "From Graphic Design to Commercial Offset Press & Packaging"
- Yellow strip: "Learn the Printing Press Business - Turn Skills into Real Income"
- Five icons: Pre-press & Design, Color Management, Offset Printing, Folding & Finishing, Packaging
- No Bangla anywhere on the cover.

## Technical
- Recover earlier cover image from history if overwritten; use image edit on it for the packaging swap; save as new file.
- Export: clone page node into an off-screen fixed 794x1123 container (no transform/margins) before html-to-image, jsPDF A4 addImage at 0,0,210,297.

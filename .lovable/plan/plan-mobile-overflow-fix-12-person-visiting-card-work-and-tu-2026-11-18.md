# Plan: Mobile overflow fix + 12-person visiting card Work and Turn layout

## 1. Mobile: text spilling outside page (page 1 Disclaimer, TOC page 5)
- Cause: on mobile the page content is taller than the fixed A4 box, so the last lines run past the bottom and get hidden.
- Fix: on page 1, make Disclaimer + Dedication boxes compact (slightly smaller text/line spacing, tighter padding) so all text fits inside its box.
- TOC: measure each TOC page's real height after fonts load; if a line would cross the bottom, move it to the next TOC page instead of letting it clip (so 8.5.4 moves to the next page).
- Verify with a mobile-size screenshot (412px wide) that page 1 and all TOC pages have no clipped lines.

## 2. New section: 12-person visiting cards, both sides, Work and Turn (Chapter 6, after 6.2)
- New sub-section "6.2.1 12 jon-er alada visiting card - Work and Turn" with own vector diagram (English labels/digits), recreated from the designer's concept, not copied:
  - One plate, 24 cells (8 x 3). Right half = fronts 1-A ... 12-A, left half = backs 1-B ... 12-B, mirrored so each B sits exactly behind its A after turning.
  - Centre red line marked "B to B" (back to back), gripper "G" side shown, turn arrow (left-right turn, same gripper).
  - Small inset: one finished card showing 1-A front and 1-B back.
- Simple text steps: why one plate serves both sides, print the sheet, turn left-to-right, print again, cut in half -> 2 full sets of 12 people's cards (each sheet gives 2 copies of every card), quantity math example (e.g. 100 cards each = 50 sheets).
- Warnings: card orientation (head to head), equal bleed, same gripper edge, check dummy before plate.
- Add to TOC and add matching English terminology.

## Technical details
- Files: src/pages/book-studio.css (mobile text-size lock, page-1 compact rules), src/pages/BookStudio.tsx (TOC overflow split by measured height), src/lib/book/content.ts (new section + inline SVG diagram block).
- No changes to calculation engines.

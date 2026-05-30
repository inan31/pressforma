# Plan

## What I’ll build

1. **Show empty-slot size on hover/click**
   - Each visible empty slot in the sheet preview will expose its exact size in inches.
   - On desktop: hover will show the slot width × height.
   - On tap/click: keep the slot info visible so it also works on touch devices.

2. **Make “খালি জায়গা ভরুন” use the left product library**
   - Suggestions will be generated from **পণ্য বাছুন** items, not only from products already placed on the sheet.
   - That means items like **ভিজিটিং কার্ড** and **স্টিকার** can appear even if they are not currently on the sheet.

3. **Replace the current rough suggestion logic with slot-based counting**
   - The current suggestion logic is effectively based on “how much extra quantity can be added without increasing sheet count” for existing jobs, so it misses many products that visually fit.
   - I’ll change this to analyze the actual visible empty rectangles on the sheet and calculate how many of each candidate product can fit across all slots.
   - The suggestion count will reflect the **real capacity** of those empty slots for the current sheet layout.

4. **Rank suggestions by best real fit**
   - Suggestions will prioritize products that use the empty slots best.
   - The panel will show the most useful candidates first, with an exact total count such as “ভিজিটিং কার্ড 20 টি” or “স্টিকার 40 টি”.

5. **Keep counts consistent with the current sheet total**
   - Suggestions will be based on the current total sheet count (for example 84 sheets).
   - If you add a suggested product, the system will recalculate from the new layout state, so the next suggestion list updates correctly from that new baseline.

## Technical details

- Update `src/pages/PressTray.tsx`:
  - add interactive metadata for `stripLeftovers` and bottom empty bands
  - source suggestion candidates from preset/library data instead of `jobs`
  - show slot dimension text/tooltip/popover state in preview

- Update suggestion algorithm:
  - compute per-slot fit for each candidate using both orientations where allowed
  - sum fits across all visible empty slots on one sheet
  - multiply by `result.totalSheets` for the total printable add-on count
  - rank by total fits and slot utilization quality

- If needed, extract the slot-fit math into a small helper under `src/lib/combo/` so the UI stays clean.

## Expected result

- Empty slots will tell you their inch size directly.
- “খালি জায়গা ভরুন” will finally suggest products like visiting card/sticker when they fit.
- The suggestion count will be based on the actual empty slot geometry, not a rough estimate.
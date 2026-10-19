# Put the big-sheet size and price back in the calendar

## Problem
On the calendar page (wall and desk), step 2 "Machine" shows only the machines. The big-sheet boxes (paper preset, width × height, price per sheet) are hidden. On notebooks they sit in each part, but the calendar has no parts, so there is nowhere to enter the paper.

## Change
- Calendar only: step 2 becomes "Paper and machine". At the top it shows the same paper boxes as the other calculators: paper preset from Settings, big-sheet width × height (editable) and price per sheet (decimals like 6.4 allowed).
- Machine ticks, wastage, gripper, margin and gap stay below, as they are now.
- Until size and price are filled in, a short note says "Enter the big sheet size and price".
- Notebook and magazine stay the same. Saved calendars open with the paper they already had. The pricing math does not change.

## Checks
- Run the calendar tests again.
- Open a wall calendar and a desk calendar in a test browser on computer and mobile. Enter 23×36 and a price, and confirm the price and layout appear.

## Technical details
- `src/components/press/DiaryPart.tsx` step 2: pass `machineOnly={!d.calendar}` to `PaperMachineBox`, so the calendar renders its sheet W×H/price/preset row through the existing `onSheet` handler. Title/hint switch to "কাগজ ও মেশিন" when `d.calendar`.
- `ready` hint text adds sheet size/price for the calendar.

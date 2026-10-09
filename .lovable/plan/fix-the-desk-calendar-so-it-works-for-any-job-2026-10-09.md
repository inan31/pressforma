# Fix the desk calendar so it works for any job

## What is wrong now
- **Size and copies are missing.** When "Desk calendar" is picked, the step-1 screen hides the page size box (W × H, common sizes) and the copies box. They only show for wall calendars, so a desk job like 6 × 9.5, 1000 copies can't be entered and the price never shows up properly.
- **Locked to only 13 or 7 sheets.** Your 13-sheet example was turned into a fixed rule. The only choices are "13 sheets" or "7 sheets" with a fixed month order, so any other desk calendar (8, 10, 14 sheets, a different order, no cover) can't be priced.

## What will change (desk calendar only)
1. **Size + copies are back** on the desk screen, the same boxes as the wall calendar (common-size picker plus editable W × H, copies).
2. **"How many sheets?" box** that takes any number, with quick buttons **7** and **13**.
3. **Month names only when they fit:**
   - 13 sheets: cover, each month twice, year page (as now).
   - 7 sheets: cover, each two-month pair twice, year page (as now).
   - Any other number: plain labels like "Sheet 3 — front / back", so nothing wrong is shown.
4. Front colours, back colours, and Juri / back-to-back stay as they are. Plates, printing (min 1000), paper and the layout pictures use the real sheet count: sheets × 2 printed sides.
5. Older saved desk calendars open as before (13 or 7).
6. The wall calendar stays exactly the same.

## How I will check it
- Calculator checks: 13 sheets = 26 sides, 7 = 14, and 10 = 20 with sheet labels. 6 × 9.5, 1000 copies on GTO must give a price, a layout picture and a plate count.
- Open the desk calendar in a test browser on computer and mobile to confirm that size and copies show, the price appears and the layout pictures load. To do this I need to sign in as one of the app's accounts, and I'll ask your permission first.

## Technical details
- `src/components/press/CalendarStep.tsx`: drop `!desk &&` from the size/copies row; replace the two fixed desk-format buttons with a sheets input plus 7/13 quick picks.
- `src/lib/diary/compute.ts`: `CalendarOpts.leaves` drives desk sheet count; `deskCalendarSides()` returns the month layout for 13/7 (with matching `deskFormat`) and generic "Sheet N front/back" sides otherwise. `calendarApply` already uses `deskCalendarSides().length`, so pricing follows automatically. `deskCalendarFormat` keeps legacy mapping.
- Summary line uses the real sheet count instead of the `13 : 7` ternary; `DiaryPart` labels already go through `calendarSideLabel`.
- Extend `src/lib/diary/__tests__/calendar.test.ts`; update the desk rule in `src/lib/diary/AGENTS.md` (13/7 are presets, not the only formats).

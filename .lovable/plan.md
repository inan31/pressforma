## সমস্যা

বর্তমানে সব size input শুধু **mm** এ। User চায় **mm / cm / inch** — তিনটাই থাকবে, এবং সব calculator page এ। Combo, Wastage, Forma, Spine, Cost — সব জায়গায়।

## সমাধান — Global Unit System

### 1. নতুন utility: `src/lib/units.ts`
```ts
export type Unit = "mm" | "cm" | "in";
export const UNIT_LABEL = { mm: "mm", cm: "cm", in: "inch" };

// All internal state stays in mm (canonical)
export const toMm = (v: number, u: Unit): number =>
  u === "mm" ? v : u === "cm" ? v * 10 : v * 25.4;

export const fromMm = (mm: number, u: Unit): number =>
  u === "mm" ? mm : u === "cm" ? mm / 10 : mm / 25.4;

export const formatU = (mm: number, u: Unit, digits = u === "mm" ? 1 : 2): string =>
  fromMm(mm, u).toFixed(digits);
```

### 2. নতুন hook + persistence: `src/lib/useUnit.ts`
- `localStorage` key `pf.unit` — default `mm`
- Cross-page consistent (একবার সেট করলে সব page এ apply)
- Returns `{ unit, setUnit }`

### 3. নতুন কম্পোনেন্ট: `src/components/UnitToggle.tsx`
Premium 3-button pill toggle:
```
[ mm ][ cm ][ inch ]
```
- Active button: primary gradient bg, white text
- Inactive: surface bg, muted text
- Compact, sits at top-right of each page header next to title/reset

### 4. প্রতিটি calculator page এ wire করা

**Combo.tsx, Wastage.tsx, Forma.tsx, Spine.tsx, Cost.tsx:**
- Page header এ `<UnitToggle />` যোগ
- Each numeric size input এ:
  - **Display value:** `formatU(stateMm, unit)`
  - **onChange:** `setState(toMm(parseFloat(e.target.value), unit))`
- `hint="mm"` → `hint={UNIT_LABEL[unit]}` (dynamic)
- Result stat boxes (যেমন "Imposed size 584×914 mm") → unit-aware display

**Calculator.tsx:**
- ইতিমধ্যে একটা inline "unit" field আছে (in/cm radio) — সেটাকে global UnitToggle দিয়ে replace করব যেন সব page এ একই pattern থাকে

### 5. State stays canonical
- সব internal calculation **mm** এই হবে (algorithms untouched)
- শুধু display + input parsing layer এ unit conversion হবে
- Unit switch → state পরিবর্তন হয় না, শুধু displayed value তে instant rerender

## কী file edit হবে

**নতুন:**
- `src/lib/units.ts`
- `src/lib/useUnit.ts`
- `src/components/UnitToggle.tsx`

**Edit:**
- `src/pages/Combo.tsx`
- `src/pages/Wastage.tsx`
- `src/pages/Forma.tsx`
- `src/pages/Spine.tsx`
- `src/pages/Cost.tsx`
- `src/pages/Calculator.tsx` (existing unit field cleanup)
- `src/lib/i18n.tsx` (add `unit.toggle` strings if needed)

## QA

- প্রতিটা page এ top এ pill toggle: mm / cm / inch
- Toggle ক্লিক → সব input + result instant update
- 584.2 mm → 58.42 cm → 23.00 inch (correct conversion)
- Refresh → saved unit বহাল থাকে
- Calculations (sheet count, waste %) untouched — শুধু display change
- Mobile তে toggle compact, wrap-safe

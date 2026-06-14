# Fix Quotation Date Crash

## Root cause

`src/pages/Quotation.tsx` line 230:

```ts
date: new Date(e.target.value).toISOString()
```

When the date picker is opened, cleared, or partially edited, `e.target.value` can be `""` or an incomplete string. `new Date("").toISOString()` throws **RangeError: Invalid time value**, the React render aborts and the screen goes blank.

## Fix

One-file change in `src/pages/Quotation.tsx`:

- Guard the `onChange` handler. If the value is empty or parses to an invalid date, keep the previous `q.date` instead of throwing.

```ts
onChange={(e) => {
  const v = e.target.value;            // "YYYY-MM-DD" or ""
  if (!v) return;                       // user cleared field — keep previous
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return;
  setQ((p) => ({ ...p, date: d.toISOString() }));
}}
```

No other files affected.

## Verification

1. Open `/quotation`, click the date field, clear it → page stays, no blank.
2. Pick a new date → value updates, totals/UI intact.
3. Console: no `RangeError: Invalid time value`.

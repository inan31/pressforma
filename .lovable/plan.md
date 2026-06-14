# Fix Blank Screen — Infinite Loop in Tray Storage Hooks

## Root cause

`src/lib/tray/storage.ts` defines `usePresets()` and `usePapers()`. Each hook has two effects:

1. **Write effect** — on every `presets` change, writes to `localStorage` and dispatches a `pf:settings-changed` window event.
2. **Refresh effect** — listens for that same event and calls `setPresets(loadJSON(...))`, returning a brand-new array reference.

When more than one component uses the hook at the same time (Multiple Jobs mode mounts one `SheetEditor` per job, plus Settings, plus other places), the two effects ping-pong between instances:

```
Instance A writes → dispatch → Instance B refresh → setState (new ref)
→ Instance B writes → dispatch → Instance A refresh → setState (new ref) → ...
```

React aborts with **"Maximum update depth exceeded"**, the `SheetEditor` subtree unmounts, and the right side of the page goes blank.

The console error confirms it (origin: `src/lib/tray/storage.ts:32` `refresh`, called from `SheetEditor`).

## The fix

Edit only `src/lib/tray/storage.ts`. Two small, surgical changes per hook:

1. **Skip no-op writes.** Before writing to `localStorage`, compare the serialized value to what's already there. If equal, do nothing (don't dispatch). This breaks the loop because a refresh that produces the same JSON won't re-broadcast.
2. **Skip no-op refreshes.** In the refresh handler, only call `setPresets` when the loaded JSON differs from the current state's JSON. Prevents creating a fresh array reference for identical content.
3. **Tag self-originated events.** Use a module-level "writer id" + `event.detail.source` on the `CustomEvent` so a hook instance ignores its own dispatch (belt-and-suspenders against React 18 double-invoke / StrictMode).

Apply the same three changes to `usePapers`.

No other files need to change. The `SheetEditor`, `StepOrder`, and `Job.tsx` logic stays exactly as-is.

## Technical detail

```ts
// pseudo-shape after the fix
const instanceId = useRef(Math.random().toString(36)).current;

useEffect(() => {
  const serialized = JSON.stringify(presets);
  if (localStorage.getItem(KEY_PRESETS) === serialized) return;       // (1) no-op write
  localStorage.setItem(KEY_PRESETS, serialized);
  window.dispatchEvent(new CustomEvent("pf:settings-changed",
    { detail: { source: instanceId, key: KEY_PRESETS } }));            // (3) tag origin
}, [presets]);

useEffect(() => {
  const refresh = (e: Event) => {
    const detail = (e as CustomEvent).detail;
    if (detail?.source === instanceId) return;                         // (3) skip own
    if (detail?.key && detail.key !== KEY_PRESETS) return;             // ignore unrelated keys
    const next = loadJSON(KEY_PRESETS, DEFAULT_PRESETS);
    setPresets((prev) =>
      JSON.stringify(prev) === JSON.stringify(next) ? prev : next      // (2) no-op refresh
    );
  };
  window.addEventListener("pf:settings-changed", refresh);
  window.addEventListener("storage", refresh);
  return () => {
    window.removeEventListener("pf:settings-changed", refresh);
    window.removeEventListener("storage", refresh);
  };
}, []);
```

## Verification

1. Open `/job`, switch to **Multiple jobs** — page must render the editor (currently blanks).
2. Add/remove a preset from one editor — other editors and Settings update without flicker.
3. Console: no "Maximum update depth exceeded" warnings.

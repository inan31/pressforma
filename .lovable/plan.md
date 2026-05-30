
# Sun Press Calculator — Rebuild Plan

ভাই, আপনার কথা ঠিক। বর্তমান system দুটো সমস্যায় ভুগছে:

1. **Layout engine ভুল** — MAXRECTS freeform বসায়, press-এ guillotine cutter দিয়ে কাটা অসম্ভব।
2. **UI confusing** — Brain, Combo, Tray আলাদা পেজ। Press owner-কে চিন্তা করতে হয় কোথায় যাবো।

## সমাধান — এক কথায়

**একটাই পেজ** (`/`), যেখানে press owner শুধু job add করবে, বাকি সব system নিজে করবে এবং ছবি দিয়ে দেখাবে।

---

## ১. নতুন Guillotine Strip Engine (`src/lib/combo/guillotine.ts` — নতুন)

CutList Optimizer-এর মতো recursive guillotine algorithm:

```text
Sheet (23×36)
 │
 ├─ Horizontal cut → Strip 1 (23×11)
 │                    └─ Vertical cuts → 8.5 | 8.5 | 5.5 ...
 ├─ Horizontal cut → Strip 2 (23×8.5)
 │                    └─ Vertical cuts → 5.5 | 5.5 | 5.5 ...
 └─ Leftover band   → fill suggestion
```

**Algorithm:**
- Group jobs by height (পিস-এর সমান উচ্চতা গুলো একসাথে = এক strip)
- প্রতি strip-এ same-height pieces পাশাপাশি বসাবে
- Recursive: strip-এর ভিতরেও sub-strip বানাতে পারবে যদি height ছোট pieces থাকে
- Output: শুধু `placements[]` না, বরং **proper cut sequence** (strip cuts → piece cuts), যেটা press operator হুবহু follow করতে পারবে
- Gripper edge respect করবে
- Grain direction respect করবে

পুরোনো `nesting.ts` deprecate (file রাখব কিন্তু use হবে না), `combo/index.ts` নতুন engine call করবে।

## ২. Unified Calculator Page (`src/pages/Home.tsx` — rewrite)

Brain এবং Combo merge হয়ে একটাই workflow:

```text
┌─ ১. কাজ যোগ করুন ─────────────────────────┐
│  [Quick add: Visiting Card | Memo | Pad |  │
│   Letterhead | Sticker | Box | Custom]     │
│  Job 1: ভিজিটিং কার্ড  3.5×2  qty 1000  ✕ │
│  Job 2: প্রেসক্রিপশন   5.5×8.5 qty 500  ✕ │
│  [+ আরো কাজ যোগ করুন]                       │
└────────────────────────────────────────────┘

┌─ ২. কাগজ ও মেশিন ────────────────────────┐
│  কাগজ: 23×36 Demy  [▼]   Gripper: 0.5"    │
│  মেশিন: SORD  [▼]    Paper: Art Card [▼]  │
└────────────────────────────────────────────┘

┌─ ৩. Layout (auto) ───────────────────────┐
│  [Strip-by-strip visual SVG]              │
│  ★ Sheet 1 × 123 কপি                      │
│  ★ Strip 1: 8.5 | 8.5 | 8.5 | 8.5         │
│  ★ Strip 2: 5.5 | 5.5 | 5.5                │
│  Wastage: 14%                              │
└────────────────────────────────────────────┘

┌─ ৪. কাটিং নির্দেশনা (operator-friendly) ─┐
│  ১) প্রথমে y=11 তে কাটুন → ২ strip         │
│  ২) উপরের strip-এ x=8.5, 17 কাটুন          │
│  ৩) নিচের strip-এ x=5.5, 11, 16.5 কাটুন   │
└────────────────────────────────────────────┘

┌─ ৫. খরচের হিসাব ─────────────────────────┐
│  আলাদা ছাপলে:  
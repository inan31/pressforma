## কী করব

আগের সব কিছু ফিরিয়ে আনব। শুধু **Brain + Combo** একসাথে করব। **Sun Press Tray** ও থাকবে আলাদা পেজ হিসেবে।

## পরিবর্তন

### 1. Routing (`src/App.tsx`)
- `/` → **Home** (আগের সুন্দর homepage ফিরবে)
- `/tray` → **PressTray** (নতুন simple drag-drop পেজ থাকবে)
- `/brain` → **Brain** (merged Brain+Combo — default tab: Brain)
- `/combo` → **Brain** (same page, query `?tab=combo`)
- `/calculator`, `/spine`, `/forma`, `/wastage`, `/cost`, `/quotation`, `/about`, `/settings` → সব আগের মতো ফিরবে

### 2. Navbar (`src/components/layout/Layout.tsx`)
আগের পুরো nav ফিরিয়ে আনব — Home, Calculator, Brain, Spine, Forma, Wastage, Cost, Quotation, About, Settings। সাথে নতুন **"Press Tray"** link যোগ করব (highlight সহ)।

Mobile bottom nav ও আগের মতো — Home, Calculator, Quotation, More (drawer-এ বাকি সব + Press Tray)।

### 3. Homepage (`src/pages/Home.tsx`)
আগের hero + Press Brain flagship card + 7 feature cards অপরিবর্তিত থাকবে। শুধু উপরে একটা নতুন **"Press Tray (Beta)"** card যোগ করব যাতে user চাইলে simple version এ যেতে পারে।

### 4. Brain + Combo Merge (`src/pages/Brain.tsx`)
Brain page-এ উপরে দুটো tab বসাব:
- **Tab 1: "Brain" (Single Job Decision)** — আগের Brain content (8 scenarios, batch suggestion, pending tray)
- **Tab 2: "Combo (Multi-Job Nesting)"** — আগের Combo page content (guillotine nesting, multi-job)

URL: `/brain?tab=combo` দিয়ে directly Combo tab খুলবে। `/combo` route same page-এ ?tab=combo দিয়ে redirect হবে।

পুরোনো `src/pages/Combo.tsx` থেকে content টা Brain page-এর Combo tab-এ embed হিসেবে আনব (component এ refactor)। `Combo.tsx` file delete হবে না — শুধু Brain থেকে import হবে।

### 5. PressTray অপরিবর্তিত
`src/pages/PressTray.tsx` যেমন আছে তেমন থাকবে। শুধু route `/tray` এ সরিয়ে দিব।

## Files

**Edit:**
- `src/App.tsx` — সব route ফিরিয়ে আনব, `/tray` যোগ করব
- `src/components/layout/Layout.tsx` — পুরো nav ফিরিয়ে আনব
- `src/pages/Home.tsx` — উপরে Press Tray card যোগ করব
- `src/pages/Brain.tsx` — Tabs wrapper যোগ করব (Brain | Combo)
- `src/pages/Combo.tsx` — content টা export করার মতো করে refactor (যাতে Brain page-এ embed করা যায়)

**No delete:** কোনো ফাইল delete হবে না।

## Out of scope
- Brain বা Combo এর internal logic-এ কোনো পরিবর্তন না
- PressTray-এর কোনো পরিবর্তন না
- Backend/Supabase কোনো পরিবর্তন না

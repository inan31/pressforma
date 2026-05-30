## লক্ষ্য (Goal)

বর্তমানে সাইটটি শুধু ডার্ক মোডে আছে। ইউজার চায় **লাইট + ডার্ক দুইটাই**, একটা টগল বাটন দিয়ে সুইচ করা যাবে — এবং লাইট মোডটাও যেন প্রিমিয়াম, ক্লিন ও সুন্দর দেখায় (cheap white না)।

## কী যোগ হবে

### 1. Light theme tokens (`src/index.css`)
- বর্তমান dark tokens `.dark { ... }` ক্লাসের ভেতরে সরানো হবে
- `:root` এ নতুন polished light palette বসানো হবে:
  - **Background:** off-white `210 40% 98%` (pure white না — চোখে আরাম)
  - **Surface/Card:** `0 0% 100%` সাথে subtle border `220 13% 91%`
  - **Foreground:** deep slate `222 47% 11%`
  - **Primary:** একই electric cyan কিন্তু slightly darker `189 94% 38%` যেন white বেতে contrast ভালো হয়
  - **Accent:** amber রাখা হবে
  - **Gradient-hero (light):** soft cyan + warm peach radial glow on near-white — premium SaaS feel
  - **Shadow-card (light):** soft layered shadow `0 1px 2px / 0 8px 24px -8px slate/10%`
  - **Grid lines:** lighter opacity যেন subtle থাকে

### 2. Theme provider (`src/lib/theme.tsx` — নতুন)
- React Context + `localStorage` (`pf.theme` key)
- Default: system preference (`prefers-color-scheme`)
- `<html>` এ `dark` ক্লাস toggle করবে
- SSR/flash এড়াতে `index.html` head এ ছোট inline script — saved theme বা system pref আগেই apply করবে

### 3. Theme toggle button (`Layout.tsx`)
- `Sun` / `Moon` lucide icon সহ ছোট icon button
- LangToggle এর পাশে header এ বসবে (desktop + mobile উভয়ে)
- Smooth transition (`transition-colors duration-200`)

### 4. App wiring (`src/App.tsx`)
- `<ThemeProvider>` দিয়ে wrap

### 5. কম্পোনেন্ট ভেরিফাই
- সব pages (Home, Calculator, Spine, Forma, Combo, Wastage, Cost, Quotation) already semantic tokens ব্যবহার করে — তাই extra কাজ লাগবে না
- শুধু hardcoded color যদি কোথাও থাকে (যেমন `bg-slate-900`, `text-white`) সেগুলো scan করে semantic এ convert করব
- PDF generation untouched (white background এই থাকে)

## প্রযুক্তিগত বিবরণ (Technical)

**Files তৈরি হবে:**
- `src/lib/theme.tsx` — ThemeProvider + `useTheme()` hook

**Files এডিট হবে:**
- `src/index.css` — light + dark tokens, gradient-hero light variant
- `src/App.tsx` — ThemeProvider wrap
- `src/components/layout/Layout.tsx` — ThemeToggle button header এ যোগ
- `index.html` — flash-prevention inline script
- (যদি দরকার হয়) hardcoded colors fix in any page

**No new dependencies** — lucide-react এ Sun/Moon আছেই।

## QA

- Toggle click → instant theme change, no flash on reload
- Refresh → saved theme থাকে
- লাইট মোড: Hero gradient সুন্দর, cards এ soft shadow, primary cyan readable, borders subtle
- ডার্ক মোড: আগের মতই থাকবে, কিছু change হবে না
- Mobile bottom nav উভয় mode এ ঠিক দেখায়
- PDF এক্সপোর্ট আগের মতই

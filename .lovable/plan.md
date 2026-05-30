## সমস্যা

বর্তমান light mode টা কেমন pale/washed cyan এ আছে — premium feeling আসছে না। User চায় **colorful, lucrative, eye-catching** light theme যেটা দেখলেই printing/press tool এর energy বুঝা যাবে।

## নতুন Light Palette — "Sunrise Press"

একটা bold, multi-color, modern SaaS feel আনব — Linear/Vercel/Stripe-এর মতো premium।

### Core colors
- **Background:** ultra-soft cream-tinted white `30 40% 99%` (pure white না, একটু warm)
- **Surface/Card:** pure white `0 0% 100%` সাথে subtle warm border `30 20% 90%`
- **Foreground:** rich deep navy `224 71% 12%` (কাল না — navy, এতে premium feel আসে)
- **Muted text:** slate `220 14% 46%`

### Brand accents (multi-color, lucrative)
- **Primary:** vivid violet-blue `250 84% 54%` — Linear/Stripe style, eye-magnet
- **Primary glow:** `250 95% 68%`
- **Accent:** hot magenta-pink `330 85% 58%` — for CTAs, badges
- **Secondary accent:** warm amber `35 95% 55%` — for highlights, "Live" badges

### Layout tool colors (printing context)
- **Piece (paper):** bright sky `200 95% 50%`
- **Combo:** vivid orange `20 95% 55%`
- **Waste:** coral red `355 85% 60%`
- **Gripper:** royal purple `265 80% 58%`

### Mood gradients
- **Hero gradient:** layered multi-radial — violet top-left + pink top-right + amber bottom + warm cream base
  ```
  radial(violet/15% top-left) + radial(magenta/12% top-right) 
  + radial(amber/10% bottom) + cream base
  ```
  → এটাই key — মন্দ pale না হয়ে rich aurora feel দিবে
- **Gradient-primary:** violet → magenta (`250 84% 54% → 330 85% 58%`) — buttons, logo
- **Gradient-accent:** amber → coral (`35 95% 55% → 14 95% 58%`)

### Shadows & depth
- **Card shadow:** soft layered — `0 1px 2px navy/4% + 0 12px 32px -12px violet/15%` (colored shadow = premium)
- **Glow:** `0 0 60px violet/25%` for primary CTAs
- **Grid pattern:** very subtle violet-tinted lines `border/0.5` opacity

### Dark mode
**Untouched** — আগের cyan/dark থাকবে।

## কী file edit হবে

**শুধু `src/index.css`** — `:root` block টা পুরোটা rewrite। `.dark` block অপরিবর্তিত। কোনো component change লাগবে না কারণ সবাই semantic tokens use করে।

## QA Check

- Homepage hero: rich aurora gradient (violet/pink/amber) — flat না
- Tool cards: white surface, colored shadow, violet primary badges, amber "Live" pills
- Buttons: violet→magenta gradient, glowing
- Borders & dividers: subtle warm, not harsh
- Navy text on cream = perfect readability
- Mobile bottom nav: violet active state on white
- Dark mode toggle → আগের মত পরিবর্তন নেই

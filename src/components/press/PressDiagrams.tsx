import type { DiagramKey } from "@/lib/ai/estimator/schema";

/** Single card for Sheetwise (separate front & back plates). */
function SheetwiseCard({ bn }: { bn: boolean }) {
  return (
    <div className="rounded-xl border-2 border-border bg-card p-3 space-y-2">
      <div className="text-sm font-extrabold text-primary">1. Sheetwise</div>
      <div className="text-xs text-muted-foreground">
        {bn ? "সামনে আলাদা প্লেট, পিছনে আলাদা প্লেট · ১টি গ্রিপার কিনারা" : "Separate front & back plates · 1 gripper edge"}
      </div>
      <svg viewBox="0 0 220 110" className="w-full h-auto rounded-lg border border-border bg-background">
        <rect x="8" y="10" width="92" height="84" rx="4" fill="hsl(var(--primary) / 0.08)" stroke="hsl(var(--primary))" strokeWidth="1.5" />
        <rect x="8" y="10" width="92" height="14" fill="hsl(var(--muted))" />
        <text x="54" y="20" textAnchor="middle" fontSize="8" fill="hsl(var(--muted-foreground))" fontWeight="700">GRIPPER</text>
        <text x="54" y="54" textAnchor="middle" fontSize="11" fill="hsl(var(--primary))" fontWeight="800">PLATE 1</text>
        <text x="54" y="70" textAnchor="middle" fontSize="9" fill="hsl(var(--foreground))">FRONT (A)</text>
        <text x="110" y="55" textAnchor="middle" fontSize="14" fill="hsl(var(--muted-foreground))" fontWeight="700">+</text>
        <rect x="120" y="10" width="92" height="84" rx="4" fill="hsl(var(--accent) / 0.12)" stroke="hsl(var(--accent-foreground))" strokeWidth="1.5" />
        <rect x="120" y="10" width="92" height="14" fill="hsl(var(--muted))" />
        <text x="166" y="20" textAnchor="middle" fontSize="8" fill="hsl(var(--muted-foreground))" fontWeight="700">SAME GRIPPER</text>
        <text x="166" y="54" textAnchor="middle" fontSize="11" fill="hsl(var(--foreground))" fontWeight="800">PLATE 2</text>
        <text x="166" y="70" textAnchor="middle" fontSize="9" fill="hsl(var(--foreground))">BACK (B)</text>
      </svg>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {bn
          ? "বড় অর্ডার, সামনে-পিছনে আলাদা রঙ (যেমন 4+1), বা বিজোড় ঘর থাকলে সবচেয়ে নিরাপদ। কাগজ বাম-ডানে উল্টে একই গ্রিপার রেখে পিছনের প্লেটে ছাপা হয়।"
          : "Best for long runs, unequal front/back colours (e.g. 4+1), or odd layouts. Flip side-to-side on the same gripper edge and run the separate back plates."}
      </p>
    </div>
  );
}

/** Single card for Work-and-Turn (same plate, side flip, 1 gripper). */
function WorkAndTurnCard({ bn }: { bn: boolean }) {
  return (
    <div className="rounded-xl border-2 border-border bg-card p-3 space-y-2">
      <div className="text-sm font-extrabold text-primary">2. Work-and-Turn</div>
      <div className="text-xs text-muted-foreground">
        {bn ? "একই প্লেটে সামনে+পিছন পাশাপাশি · বাম-ডানে উল্টানো · ১টি গ্রিপার" : "Front & back side-by-side on 1 plate · Side flip · 1 gripper"}
      </div>
      <svg viewBox="0 0 220 110" className="w-full h-auto rounded-lg border border-border bg-background">
        <rect x="16" y="10" width="188" height="84" rx="4" fill="hsl(var(--background))" stroke="hsl(var(--foreground))" strokeWidth="1.5" />
        <rect x="16" y="10" width="188" height="14" fill="hsl(var(--muted))" />
        <text x="110" y="20" textAnchor="middle" fontSize="8" fill="hsl(var(--muted-foreground))" fontWeight="700">SAME GRIPPER EDGE</text>
        <rect x="22" y="28" width="84" height="60" fill="hsl(var(--primary) / 0.12)" stroke="hsl(var(--primary))" />
        <rect x="114" y="28" width="84" height="60" fill="hsl(var(--accent) / 0.16)" stroke="hsl(var(--accent-foreground))" />
        <line x1="110" y1="10" x2="110" y2="94" stroke="hsl(var(--destructive))" strokeWidth="1.6" strokeDasharray="4 3" />
        <text x="64" y="61" textAnchor="middle" fontSize="11" fill="hsl(var(--primary))" fontWeight="800">FRONT (A)</text>
        <text x="156" y="61" textAnchor="middle" fontSize="11" fill="hsl(var(--foreground))" fontWeight="800">BACK (B)</text>
        <text x="110" y="105" textAnchor="middle" fontSize="8" fill="hsl(var(--destructive))" fontWeight="700">{bn ? "বাম ↔ ডানে উল্টান · মাঝে কাটুন" : "Flip Left ↔ Right · Cut Centre"}</text>
      </svg>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {bn
          ? "প্লেট খরচ অর্ধেক হয়। কমপক্ষে ২টি কলাম (বাম ও ডান) লাগে। ছাপার পর বাম-ডানে উল্টে একই প্লেটে আবার ছাপুন, তারপর মাঝ বরাবর কাটুন।"
          : "Cuts plate cost in half. Requires at least 2 columns (left & right). Print, flip left-to-right keeping the same gripper edge, print again on the same plate, then cut down the centre."}
      </p>
    </div>
  );
}

/** Single card for Work-and-Tumble (2-Gripper, same plate, top-bottom flip). */
function WorkAndTumbleCard({ bn }: { bn: boolean }) {
  return (
    <div className="rounded-xl border-2 border-border bg-card p-3 space-y-2">
      <div className="text-sm font-extrabold text-primary">3. Work-and-Tumble (2-Gripper)</div>
      <div className="text-xs text-muted-foreground">
        {bn ? "একই প্লেটে উপর+নিচ · উপর-নিচে উল্টানো · ২ কিনারায় গ্রিপার" : "Front & back top/bottom on 1 plate · Top-bottom flip · 2 grippers"}
      </div>
      <svg viewBox="0 0 220 110" className="w-full h-auto rounded-lg border border-border bg-background">
        <rect x="16" y="6" width="188" height="92" rx="4" fill="hsl(var(--background))" stroke="hsl(var(--foreground))" strokeWidth="1.5" />
        <rect x="16" y="6" width="188" height="12" fill="hsl(var(--muted))" />
        <text x="110" y="15" textAnchor="middle" fontSize="7.5" fill="hsl(var(--muted-foreground))" fontWeight="700">GRIPPER 1 (PASS 1)</text>
        <rect x="16" y="86" width="188" height="12" fill="hsl(var(--muted))" />
        <text x="110" y="95" textAnchor="middle" fontSize="7.5" fill="hsl(var(--muted-foreground))" fontWeight="700">GRIPPER 2 (PASS 2)</text>
        <rect x="24" y="21" width="172" height="28" fill="hsl(var(--primary) / 0.12)" stroke="hsl(var(--primary))" />
        <rect x="24" y="55" width="172" height="28" fill="hsl(var(--accent) / 0.16)" stroke="hsl(var(--accent-foreground))" />
        <line x1="16" y1="52" x2="204" y2="52" stroke="hsl(var(--destructive))" strokeWidth="1.6" strokeDasharray="4 3" />
        <text x="110" y="38" textAnchor="middle" fontSize="10" fill="hsl(var(--primary))" fontWeight="800">FRONT (A) ▲</text>
        <text x="110" y="72" textAnchor="middle" fontSize="10" fill="hsl(var(--foreground))" fontWeight="800">BACK (B) ↻ 180°</text>
        <text x="110" y="107" textAnchor="middle" fontSize="7.5" fill="hsl(var(--destructive))" fontWeight="700">{bn ? "উপর ↕ নিচে উল্টান · দুই দিকে গ্রিপার" : "Flip Top ↕ Bottom · Exact Sheet Trim Needed"}</text>
      </svg>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {bn
          ? "যখন চওড়া কাজে শুধু ১ কলাম × ২ সারি ধরে, তখন কাজে লাগে। ২য় ছাপায় উল্টো কিনারা গ্রিপারে যায়, তাই উপরে-নিচে দুই দিকেই গ্রিপার বাদ দিতে হয় এবং শিট একদম সমান করে কাটা জরুরি।"
          : "Useful when wide jobs only fit 1 column × 2 rows. Because the opposite edge enters the gripper on pass 2, leave gripper allowance on BOTH top and bottom edges and trim sheets to exact length first."}
      </p>
    </div>
  );
}

/** Reusable three-method diagram grid (used on /manual and inside AI answers). */
export function TwoSidedDiagrams({ bn }: { bn: boolean }) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <SheetwiseCard bn={bn} />
      <WorkAndTurnCard bn={bn} />
      <WorkAndTumbleCard bn={bn} />
    </div>
  );
}

/** Visual comparison of GTO 13×19, Demai 18×23, and Double Demai 23×36 press sheet sizes. */
export function MachinesCompareDiagram({ bn }: { bn: boolean }) {
  return (
    <div className="rounded-xl border-2 border-border bg-card p-3 space-y-2">
      <div className="text-sm font-extrabold text-primary">
        {bn ? "৩টি প্রচলিত অফসেট মেশিনের শিট মাপ তুলনা" : "3 Standard Offset Press Sheet Sizes"}
      </div>
      <svg viewBox="0 0 360 156" className="w-full h-auto rounded-lg border border-border bg-background">
        {/* Double Demai 23x36 */}
        <rect x="14" y="12" width="180" height="132" rx="4" fill="hsl(var(--primary) / 0.08)" stroke="hsl(var(--primary))" strokeWidth="1.6" />
        <text x="104" y="28" textAnchor="middle" fontSize="10" fontWeight="800" fill="hsl(var(--primary))">Double Demai · 23×36"</text>
        <text x="104" y="40" textAnchor="middle" fontSize="7.8" fill="hsl(var(--muted-foreground))">Print area ~22.5×35.5"</text>
        {/* Demai 18x23 */}
        <rect x="14" y="48" width="128" height="96" rx="3" fill="hsl(var(--accent) / 0.16)" stroke="hsl(var(--accent-foreground))" strokeWidth="1.5" strokeDasharray="4 2" />
        <text x="78" y="63" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="hsl(var(--foreground))">Demai · 18×23"</text>
        <text x="78" y="74" textAnchor="middle" fontSize="7.5" fill="hsl(var(--muted-foreground))">Half of 23×36" sheet</text>
        {/* GTO 13x19 */}
        <rect x="14" y="84" width="98" height="60" rx="3" fill="hsl(var(--secondary))" stroke="hsl(var(--foreground))" strokeWidth="1.4" />
        <text x="63" y="111" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="hsl(var(--foreground))">GTO · 13×19"</text>
        <text x="63" y="124" textAnchor="middle" fontSize="7.5" fill="hsl(var(--muted-foreground))">Print ~12×17.5"</text>
        {/* Right legend */}
        <g fontSize="8.5" fill="hsl(var(--foreground))">
          <text x="208" y="34" fontWeight="800" fill="hsl(var(--primary))">Double Demai (23×36")</text>
          <text x="208" y="46" fill="hsl(var(--muted-foreground))">16-p book, cartons, large bags</text>
          <text x="208" y="74" fontWeight="800">Demai (18×23")</text>
          <text x="208" y="86" fill="hsl(var(--muted-foreground))">8-p book, posters, folders, boxes</text>
          <text x="208" y="114" fontWeight="800">GTO (13×19")</text>
          <text x="208" y="126" fill="hsl(var(--muted-foreground))">Cards, memos, small leaflets</text>
        </g>
      </svg>
    </div>
  );
}

/** Visual diagram for Gripper Margin, Bleed, Trim Line, Safety Zone & Gutter Gap. */
export function GripperBleedDiagram({ bn }: { bn: boolean }) {
  return (
    <div className="rounded-xl border-2 border-border bg-card p-3 space-y-2">
      <div className="text-sm font-extrabold text-primary">
        {bn ? "গ্রিপার, ব্লিড, সেফটি জোন ও কাটিং গ্যাপ" : "Gripper, Bleed, Safety Zone & Gutter Gap"}
      </div>
      <svg viewBox="0 0 320 132" className="w-full h-auto rounded-lg border border-border bg-background">
        {/* Outer press sheet */}
        <rect x="12" y="10" width="296" height="112" rx="4" fill="hsl(var(--background))" stroke="hsl(var(--foreground))" strokeWidth="1.5" />
        {/* Gripper strip */}
        <rect x="12" y="10" width="296" height="20" fill="hsl(var(--destructive) / 0.14)" />
        <line x1="12" y1="30" x2="308" y2="30" stroke="hsl(var(--destructive))" strokeWidth="1.2" strokeDasharray="4 2" />
        <text x="160" y="23" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="hsl(var(--destructive))">GRIPPER MARGIN (10–12 mm · NO PRINT)</text>
        {/* Left job with bleed + trim + safety */}
        <rect x="28" y="40" width="118" height="70" fill="hsl(var(--primary) / 0.10)" stroke="hsl(var(--primary))" strokeWidth="1.2" strokeDasharray="3 2" />
        <rect x="34" y="46" width="106" height="58" fill="hsl(var(--background))" stroke="hsl(var(--foreground))" strokeWidth="1.4" />
        <rect x="41" y="53" width="92" height="44" fill="none" stroke="hsl(var(--primary))" strokeWidth="1" strokeDasharray="2 2" />
        <text x="87" y="72" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="hsl(var(--foreground))">SAFE TEXT</text>
        <text x="87" y="84" textAnchor="middle" fontSize="7.5" fill="hsl(var(--muted-foreground))">Bleed 3mm · Trim</text>
        {/* Gutter gap between two jobs */}
        <line x1="146" y1="75" x2="174" y2="75" stroke="hsl(var(--destructive))" strokeWidth="1.5" />
        <text x="160" y="68" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="hsl(var(--destructive))">GAP</text>
        <text x="160" y="87" textAnchor="middle" fontSize="7" fill="hsl(var(--muted-foreground))">3–6mm</text>
        {/* Right job */}
        <rect x="174" y="40" width="118" height="70" fill="hsl(var(--accent) / 0.14)" stroke="hsl(var(--accent-foreground))" strokeWidth="1.2" strokeDasharray="3 2" />
        <rect x="180" y="46" width="106" height="58" fill="hsl(var(--background))" stroke="hsl(var(--foreground))" strokeWidth="1.4" />
        <text x="233" y="77" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="hsl(var(--foreground))">JOB 2</text>
      </svg>
    </div>
  );
}

/** Renders an optional inline diagram inside an AI chat answer. */
export function AiInlineDiagram({ diagram, bn }: { diagram: DiagramKey; bn: boolean }) {
  if (!diagram || diagram === "none") return null;
  if (diagram === "two_sided_all") return <TwoSidedDiagrams bn={bn} />;
  if (diagram === "sheetwise") return <div className="max-w-sm"><SheetwiseCard bn={bn} /></div>;
  if (diagram === "work_and_turn") return <div className="max-w-sm"><WorkAndTurnCard bn={bn} /></div>;
  if (diagram === "work_and_tumble") return <div className="max-w-sm"><WorkAndTumbleCard bn={bn} /></div>;
  if (diagram === "machines_compare") return <MachinesCompareDiagram bn={bn} />;
  if (diagram === "gripper_bleed") return <GripperBleedDiagram bn={bn} />;
  return null;
}
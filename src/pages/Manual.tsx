import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { BookOpen, ArrowLeft, Layers, Scissors, Ruler, Calculator, Grid2X2, BookMarked } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/** Small SVG diagram showing the three international two-sided printing methods. */
function MethodDiagrams({ bn }: { bn: boolean }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {/* 1. Sheetwise */}
      <div className="rounded-xl border-2 border-border bg-card p-3 space-y-2">
        <div className="text-sm font-extrabold text-primary">1. Sheetwise</div>
        <div className="text-xs text-muted-foreground">
          {bn ? "সামনে আলাদা প্লেট, পিছনে আলাদা প্লেট · ১টি গ্রিপার কিনারা" : "Separate front & back plates · 1 gripper edge"}
        </div>
        <svg viewBox="0 0 220 110" className="w-full h-auto rounded-lg border border-border bg-background">
          {/* Plate 1 */}
          <rect x="8" y="10" width="92" height="84" rx="4" fill="hsl(var(--primary) / 0.08)" stroke="hsl(var(--primary))" strokeWidth="1.5" />
          <rect x="8" y="10" width="92" height="14" fill="hsl(var(--muted))" />
          <text x="54" y="20" textAnchor="middle" fontSize="8" fill="hsl(var(--muted-foreground))" fontWeight="700">GRIPPER</text>
          <text x="54" y="54" textAnchor="middle" fontSize="11" fill="hsl(var(--primary))" fontWeight="800">PLATE 1</text>
          <text x="54" y="70" textAnchor="middle" fontSize="9" fill="hsl(var(--foreground))">FRONT (A)</text>
          {/* Arrow */}
          <text x="110" y="55" textAnchor="middle" fontSize="14" fill="hsl(var(--muted-foreground))" fontWeight="700">+</text>
          {/* Plate 2 */}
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

      {/* 2. Work-and-Turn */}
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

      {/* 3. Work-and-Tumble (2-Gripper) */}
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
    </div>
  );
}

export default function Manual() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash]);

  const sections = [
    { id: "two-sided", label: bn ? "দুই পাশ ছাপার ৩ পদ্ধতি" : "3 Two-Sided Methods" },
    { id: "gripper-margin", label: bn ? "গ্রিপার, ব্লিড ও ডাই-কাট গ্যাপ" : "Gripper, Bleed & Die-Cut Gap" },
    { id: "gang-run", label: bn ? "গ্যাং-রান ও অটো লেআউট" : "Gang-Run & Auto Layout" },
    { id: "book-forma", label: bn ? "বই ও ম্যাগাজিন ফর্মা" : "Book & Magazine Formas" },
    { id: "cutting-grain", label: bn ? "কাটিং, শিট ও গ্রেইন" : "Cutting, Sheets & Grain" },
    { id: "costing", label: bn ? "প্লেট ও ছাপার হিসাব" : "Plate & Printing Costing" },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
            <BookOpen className="h-3.5 w-3.5" />
            {bn ? "প্রেসফর্মা লেআউট ম্যানুয়াল" : "PressForma Layout Manual"}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">
            {bn ? "অফসেট ইমপোজিশন, লেআউট ও কস্টিং গাইড" : "Offset Imposition, Layout & Costing Guide"}
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            {bn
              ? "কাজ হিসাব করার সময় আন্তর্জাতিক ছাপার নিয়ম, গ্রিপার, ব্লিড, ডাই-কাটিং গ্যাপ ও ফর্মা সহজে বোঝার সংক্ষিপ্ত গাইড।"
              : "Practical shop-floor reference for international two-sided printing methods, gripper allowances, bleed, die-cutting gaps, gang-runs, and costing inside PressForma."}
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/job">
            <ArrowLeft className="h-4 w-4 mr-1" />
            {bn ? "ক্যালকুলেটরে ফিরুন" : "Back to Calculator"}
          </Link>
        </Button>
      </div>

      {/* Quick jump navigation */}
      <nav aria-label="Manual sections" className="flex flex-wrap gap-2">
        {sections.map((sec) => (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary hover:text-primary transition-colors"
          >
            {sec.label}
          </a>
        ))}
      </nav>

      {/* Section 1: Two-sided printing */}
      <Card id="two-sided" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Layers className="h-5 w-5 text-primary" />
            {bn ? "১. দুই পাশ ছাপার আন্তর্জাতিক ৩টি পদ্ধতি" : "1. Three International Two-Sided Printing Methods"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <MethodDiagrams bn={bn} />
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b-2 border-border text-left">
                  <th className="py-2 pr-3 font-bold">{bn ? "পদ্ধতি" : "Method"}</th>
                  <th className="py-2 pr-3 font-bold">{bn ? "প্লেট সংখ্যা (4+4)" : "Plates (4+4)"}</th>
                  <th className="py-2 pr-3 font-bold">{bn ? "উল্টানোর দিক" : "Flip Direction"}</th>
                  <th className="py-2 pr-3 font-bold">{bn ? "গ্রিপার কিনারা" : "Gripper Edges"}</th>
                  <th className="py-2 font-bold">{bn ? "কখন বাছবেন" : "When to Use"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="py-2 pr-3 font-bold text-primary">Sheetwise</td>
                  <td className="py-2 pr-3">8 (4 Front + 4 Back)</td>
                  <td className="py-2 pr-3">{bn ? "বাম ↔ ডানে" : "Left ↔ Right"}</td>
                  <td className="py-2 pr-3">{bn ? "১টি (একই কিনারা)" : "1 (same edge)"}</td>
                  <td className="py-2">{bn ? "বড় রান, অসমান রঙ (4+1), বা ১ ঘর/বিজোড় লেআউট" : "Long runs, unequal colours (4+1), or 1-up / odd grids"}</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-bold text-primary">Work-and-Turn</td>
                  <td className="py-2 pr-3">4 ({bn ? "একই প্লেট" : "1 set"})</td>
                  <td className="py-2 pr-3">{bn ? "বাম ↔ ডানে" : "Left ↔ Right"}</td>
                  <td className="py-2 pr-3">{bn ? "১টি (একই কিনারা)" : "1 (same edge)"}</td>
                  <td className="py-2">{bn ? "কম/মাঝারি রান যখন ২+ কলাম ধরে — প্লেট অর্ধেক বাঁচে" : "Short/medium runs with ≥2 columns — halves plate cost"}</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-bold text-primary">Work-and-Tumble (2-Gripper)</td>
                  <td className="py-2 pr-3">4 ({bn ? "একই প্লেট" : "1 set"})</td>
                  <td className="py-2 pr-3">{bn ? "উপর ↕ নিচে" : "Top ↕ Bottom"}</td>
                  <td className="py-2 pr-3 font-semibold text-destructive">{bn ? "২টি (উপর + নিচ)" : "2 (top + bottom)"}</td>
                  <td className="py-2">{bn ? "চওড়া কাজ (১ কলাম × ২ সারি) — শিট সমান কাটা থাকা চাই" : "Wide jobs (1 col × 2 rows) — requires square-cut sheets"}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs leading-relaxed">
            <strong>{bn ? "জরুরি টিপস (Work-and-Tumble):" : "Shop Tip (Work-and-Tumble):"}</strong>{" "}
            {bn
              ? "২য় ছাপার সময় কাগজের উল্টো কিনারা গ্রিপারে ঢোকে, তাই শিট লম্বায় ১–২ মিমি ছোট-বড় হলে সামনে-পিছনের রেজিস্ট্রেশন সরে যাবে। ছাপার আগে সব শিট পোলার মেশিনে একদম সমান করে কেটে নিন।"
              : "Because the opposite edge enters the gripper on pass 2, even a 1–2 mm variation in sheet length causes front-to-back misregistration. Always square-trim sheets to exact length on the guillotine before printing."}
          </div>
        </CardContent>
      </Card>

      {/* Section 2: Gripper, Margin, Bleed & Die-cutting Gap */}
      <Card id="gripper-margin" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Ruler className="h-5 w-5 text-primary" />
            {bn ? "২. গ্রিপার, ব্লিড, মার্জিন ও ডাই-কাটিং গ্যাপ" : "2. Gripper, Bleed, Margin & Die-Cutting Gap"}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 text-xs leading-relaxed">
          <div className="rounded-lg border border-border p-3 space-y-1">
            <div className="font-bold text-foreground">{bn ? "গ্রিপার জায়গা (Gripper Margin)" : "Gripper Allowance"}</div>
            <p className="text-muted-foreground">
              {bn
                ? "অফসেট মেশিনের গ্রিপার কাগজের সামনের কিনারা ধরে টানে — এখানে কোনো ছাপা হয় না। সাধারণত 10–12 mm (প্রায় 0.4–0.5 ইঞ্চি) গ্রিপার ধরুন। Work-and-Tumble-এ উপরে ও নিচে দুই দিকেই গ্রিপার বাদ যায়।"
                : "Press grippers hold the leading edge of every sheet (non-printable zone). Typically allow 10–12 mm (~0.4–0.5 in). Work-and-Tumble reserves this allowance on BOTH top and bottom edges."}
            </p>
          </div>
          <div className="rounded-lg border border-border p-3 space-y-1">
            <div className="font-bold text-foreground">{bn ? "ব্লিড ও কাটিং গ্যাপ (Bleed & Gutter)" : "Bleed & Trim Gutter"}</div>
            <p className="text-muted-foreground">
              {bn
                ? "রঙ যদি কাটার দাগ পর্যন্ত যায়, তবে প্রতিটি পাশে 3 mm (~0.12 ইঞ্চি) ব্লিড রাখুন। পাশাপাশি দুটি ব্লিডযুক্ত কাজের মাঝে মোট 6 mm (~0.24 ইঞ্চি) গ্যাপ দিলে সাদা দাগ বা রঙ কাটার ভয় থাকে না।"
                : "Keep 3 mm (~0.12 in) bleed beyond the trim line on every side. Between two adjacent full-bleed designs, set a 6 mm (~0.24 in) gap (double-cut gutter) so trimming never leaves white edges."}
            </p>
          </div>
          <div className="rounded-lg border border-border p-3 space-y-1">
            <div className="font-bold text-foreground">{bn ? "ডাই-কাটিং গ্যাপ (Die-Cutting Gap)" : "Die-Cutting Blade Gap"}</div>
            <p className="text-muted-foreground">
              {bn
                ? "বক্স, লেবেল বা শেপ ডাই-কাটিং হলে দুটি ডাই-ব্লেডের মাঝে সাধারণত 3–4 mm (কাজ ভেদে 5–6 mm) গ্যাপ রাখুন, যেন ডাই-বোর্ডের কাঠ ভেঙে না যায়। ডাই-মেকারের মাপ অনুযায়ী গ্যাপ বসান।"
                : "For die-cut boxes, folders, or custom shapes, leave 3–4 mm (or 5–6 mm for heavy board) between adjacent steel rules so the die wood stays strong. Confirm exact spacing with your die maker."}
            </p>
          </div>
          <div className="rounded-lg border border-border p-3 space-y-1">
            <div className="font-bold text-foreground">{bn ? "নিরাপদ মার্জিন (Safety Zone)" : "Safety Zone & Edge Margin"}</div>
            <p className="text-muted-foreground">
              {bn
                ? "জরুরি লেখা ও লোগো কাটার দাগের ভেতরে কমপক্ষে 3–5 mm দূরে রাখুন। শিটের চারদিকে সাইড-ট্রিম বা রেজিস্ট্রেশন মার্কের জন্য প্রয়োজনমতো মার্জিন দিন।"
                : "Keep key text and logos at least 3–5 mm inside the trim line. Add edge margin around the sheet when registration marks, colour bars, or side trims are needed."}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Section 3: Gang-Run */}
      <Card id="gang-run" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Grid2X2 className="h-5 w-5 text-primary" />
            {bn ? "৩. এক শিটে অনেক কাজ (Gang-Run / Auto Layout)" : "3. Multi-Job Gang-Run & Auto Layout"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
          <p>
            {bn
              ? "একই কাগজের ধরন ও GSM-এর কয়েকটি কাজ এক প্লেটে বসিয়ে ছাপলে প্লেট ও মেশিন রান উভয় খরচ কমে। PressForma-র অটো লেআউট স্বয়ংক্রিয়ভাবে রঙ ও পাশ অনুযায়ী দল বানায় এবং Sheetwise, Work-and-Turn ও Work-and-Tumble তুলনা করে সবচেয়ে সাশ্রয়ী পরিকল্পনা বেছে নেয়।"
              : "Combining several jobs printed on the same stock and GSM onto one plate reduces plate and press-run costs. Auto Layout groups jobs by ink colours and sides, compares Sheetwise, Work-and-Turn, and Work-and-Tumble, and selects the lowest total cost."}
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>{bn ? "দুই পাশের গ্যাং-রানে সামনের ও পিছনের ঘর রেজিস্ট্রেশন-নিরাপদ গ্রিডে জোড়া ধরে বসে, যাতে উল্টানোর পর প্রতিটি কাজের পিছনে ঠিক তার নিজের ব্যাক পড়ে।" : "Two-sided gang layouts use a registration-safe paired grid so every front cell aligns accurately with its exact back cell after flipping."}</li>
            <li>{bn ? "১ পাশের কাজ ২ পাশের শিটে বসলে শুধু Sheetwise পদ্ধতিতে পিছনের প্লেট ফাঁকা রেখে ছাপা যায় (কখনো এক প্লেটে দুই পাশ নয়)।" : "A one-sided job riding a two-sided sheet always uses Sheetwise with its back cell left blank on the back plate."}</li>
            <li>{bn ? "সব কাজের পিছনের ডিজাইন এক হলে 'একই পিছন' অপশন চালু করলে পিছনের প্লেট একটাই লাগে।" : "If every job shares the exact same back artwork, enable 'Shared back' so only one back plate set is needed."}</li>
          </ul>
        </CardContent>
      </Card>

      {/* Section 4: Book & Magazine Formas */}
      <Card id="book-forma" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <BookMarked className="h-5 w-5 text-primary" />
            {bn ? "৪. বই ও ম্যাগাজিন ফর্মা (Signatures)" : "4. Book & Magazine Signatures (Formas)"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
          <ul className="list-disc pl-5 space-y-1">
            <li>{bn ? "বই-ম্যাগাজিনের পৃষ্ঠা সাধারণত 4, 8, 16 বা 32 পৃষ্ঠার ফর্মায় সাজানো হয় (প্রতি শিট ভাঁজ করলে 4-এর গুণিতক পৃষ্ঠা হয়)।" : "Book and magazine pages are imposed in 4, 8, 16, or 32-page signatures (multiples of 4 pages per folded sheet)."}</li>
            <li>{bn ? "স্যাডল-স্টিচ (পিন) বাঁধাইয়ে মোটা বইয়ের ভেতরের পাতা সামান্য বেরিয়ে আসে (Page Creep ≈ শিট সংখ্যা × কাগজের পুরুত্ব) — ভেতরের মার্জিনে বাড়তি জায়গা রাখুন।" : "In thick saddle-stitched booklets, inner leaves push outward (Page Creep ≈ sheet count × paper thickness) — leave extra safety margin inside the trim."}</li>
            <li>{bn ? "পারফেক্ট বাইন্ডিং (গ্লু বাইন্ডিং) হলে স্পাইনে মিলিংয়ের জন্য ভিতরের গটারে প্রায় 2–3 mm বাড়তি জায়গা রাখুন।" : "For glue / perfect binding, allow about 2–3 mm extra at the inner spine gutter for milling."}</li>
            <li>{bn ? "বইয়ের কভার ছাপার সময় সামনের কভার (Front Cover) গ্রিপার কিনারার দিকে বসালে রঙের মান ও শার্পনেস সবচেয়ে ভালো থাকে।" : "When imposing book covers, place the front cover closest to the gripper edge for the most consistent ink density and sharp registration."}</li>
            <li>{bn ? "আন্তর্জাতিক মাপ: 1 inch = 25.4 mm। প্রচলিত মাপ — ISO A4 (210×297 mm / 8.27×11.69 in), ISO A5 (148×210 mm / 5.83×8.27 in), US Letter (8.5×11 in), Trade Book (6×9 in)। একই কাজে একটি একক (in / mm / cm) ব্যবহার করুন।" : "International measurements: 1 inch = 25.4 mm. Common trim sizes — ISO A4 (210×297 mm / 8.27×11.69 in), ISO A5 (148×210 mm / 5.83×8.27 in), US Letter (8.5×11 in), Trade Book (6×9 in). Stick to one unit (in / mm / cm) throughout a job."}</li>
          </ul>
        </CardContent>
      </Card>

      {/* Section 5: Cutting & Grain */}
      <Card id="cutting-grain" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Scissors className="h-5 w-5 text-primary" />
            {bn ? "৫. শিট কাটিং, কাগজের গ্রেইন ও স্পেয়ার শিট" : "5. Sheet Cutting, Paper Grain & Make-Ready Spare"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
          <ul className="list-disc pl-5 space-y-1">
            <li>{bn ? "ভাঁজ বা বইয়ের স্পাইনের সমান্তরালে কাগজের গ্রেইন (Grain Direction) রাখুন — উল্টো গ্রেইনে ভাঁজ করলে কাগজ ফেটে যায় ও পাতা খুলে থাকে।" : "Keep paper grain parallel to the fold or book spine — folding against the grain causes cracking and poor lay-flat."}</li>
            <li>{bn ? "ফুল শিট (যেমন 23×36 বা 25×36) কেটে মেশিনের উপযোগী টুকরা (যেমন Demai 18×23 বা GTO 13×19) করা হয়; অপচয় কমাতে সব কাটিং অপশন তুলনা করুন।" : "Parent sheets (e.g. 23×36 or 25×36 in) are cut down into press sheets for your press size; PressForma compares standard cuts and trimmed strips to minimise paper waste."}</li>
            <li>{bn ? "মেক-রেডি, রঙ সেট করা ও কাটিং ক্ষতির জন্য কাজের আকার ও ফিনিশিং অনুযায়ী বাড়তি স্পেয়ার শিট যোগ করুন।" : "Always add make-ready / wastage spare sheets based on run length, colour count, and post-press finishing (lamination, die-cutting, folding)."}</li>
          </ul>
        </CardContent>
      </Card>

      {/* Section 6: Costing Rule */}
      <Card id="costing" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calculator className="h-5 w-5 text-primary" />
            {bn ? "৬. প্লেট ও ছাপার খরচের নিয়ম" : "6. How Plate & Printing Charges Work"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
          <p>
            {bn
              ? "অফসেট ছাপার চার্জ হিসাব হয়: প্লেট সংখ্যা × প্রতি প্লেটের হাজার (কমপক্ষে ১,০০০) × প্রতি হাজারের রেট। প্লেটের দাম আলাদা যোগ হয়।"
              : "Offset printing charge = Plates × 1,000-sheet impression blocks per plate (minimum 1,000) × rate per 1,000. CTP plate cost is calculated separately."}
          </p>
          <p>
            {bn
              ? "উদাহরণ: 4+4 রঙের কাজ 500 প্রেস শিট — Sheetwise-এ 8 প্লেট × 1 হাজার (প্রতি প্লেট 500 → 1 হাজার), আর Work-and-Turn / Work-and-Tumble-এ 4 প্লেট × 1 হাজার (একই প্লেটে 2 পাশ = 500×2 = 1,000 ইম্প্রেশন)!"
              : "Example: 4+4 colours on 500 press sheets — Sheetwise uses 8 plates × 1 block (500/plate → min 1,000), while Work-and-Turn / Work-and-Tumble uses 4 plates × 1 block (same plate prints both sides: 500×2 = 1,000 impressions)."}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
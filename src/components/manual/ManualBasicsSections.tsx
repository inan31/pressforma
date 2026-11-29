import { Link } from "react-router-dom";
import { Printer, FileSpreadsheet, CalendarDays } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ManualBasicsSections({ bn }: { bn: boolean }) {
  return (
    <>
      {/* Section 7: Machines & Plates for Beginners */}
      <Card id="machines-basics" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Printer className="h-5 w-5 text-primary" />
            {bn ? "৭. নতুনদের জন্য অফসেট মেশিন ও প্লেট পরিচিতি" : "7. Offset Machines & Plates for Beginners"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-xs leading-relaxed text-muted-foreground">
          <p>
            {bn
              ? "সহজে শেখা ও হিসাব বোঝার জন্য প্রেসফর্মায় স্ট্যান্ডার্ড হিসেবে ৩টি প্রচলিত অফসেট মেশিন ব্যবহার করা হয় — GTO, Demai এবং Double Demai। আপনি চাইলে Settings পাতায় নিজের প্রেসের যেকোনো মেশিনের মাপ ও রেট বদলে নিতে পারবেন।"
              : "For clear learning and standard reference, PressForma uses three common offset press sizes — GTO, Demai, and Double Demai. You can edit or add your own custom press sizes and rates anytime in Settings."}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b-2 border-border text-left text-foreground">
                  <th className="py-2 pr-3 font-bold">{bn ? "মেশিন" : "Machine"}</th>
                  <th className="py-2 pr-3 font-bold">{bn ? "সর্বোচ্চ শিট" : "Max Sheet"}</th>
                  <th className="py-2 pr-3 font-bold">{bn ? "ছাপার এরিয়া" : "Printable Area"}</th>
                  <th className="py-2 font-bold">{bn ? "কোন কাজে সেরা" : "Best Used For"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="py-2 pr-3 font-bold text-primary">GTO</td>
                  <td className="py-2 pr-3 tabular-nums">13 × 19 in</td>
                  <td className="py-2 pr-3 tabular-nums">~12 × 17.5 in</td>
                  <td className="py-2">{bn ? "ভিজিটিং কার্ড গ্যাং, ক্যাশ মেমো, ছোট লিফলেট, রিসিট" : "Visiting card gang-runs, cash memos, small leaflets, receipts"}</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-bold text-primary">Demai</td>
                  <td className="py-2 pr-3 tabular-nums">18 × 23 in</td>
                  <td className="py-2 pr-3 tabular-nums">~17.5 × 22.5 in</td>
                  <td className="py-2">{bn ? "23×36 শিটের অর্ধেক — পোস্টার, ৮-পৃষ্ঠা ফর্মা, ফোল্ডার, মাঝারি বক্স" : "Exact half of 23×36 — posters, 8-page formas, folders, medium boxes"}</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-bold text-primary">Double Demai</td>
                  <td className="py-2 pr-3 tabular-nums">23 × 36 in</td>
                  <td className="py-2 pr-3 tabular-nums">~22.5 × 35.5 in</td>
                  <td className="py-2">{bn ? "১৬-পৃষ্ঠা বই ফর্মা, বড় ক্যালেন্ডার, শপিং ব্যাগ, বড় কার্টন ও গ্যাং" : "16-page book formas, large wall calendars, shopping bags, big cartons"}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong className="text-foreground">{bn ? "প্রতিটি মেশিনের প্লেট আলাদা:" : "Separate plate size per machine:"}</strong>{" "}
              {bn
                ? "GTO, Demai আর Double Demai — প্রতিটির প্লেটের মাপ ও দাম আলাদা। ছোট মেশিনের প্লেট বড় মেশিনে লাগানো যায় না।"
                : "Each press model takes its own CTP plate size and price — a GTO plate will not fit a Demai or Double Demai machine."}
            </li>
            <li>
              <strong className="text-foreground">{bn ? "প্রতি রঙের জন্য আলাদা প্লেট:" : "One plate per ink colour:"}</strong>{" "}
              {bn
                ? "১ রঙের (যেমন শুধু কালো) কাজে ১টি প্লেট, ২ রঙের কাজে ২টি প্লেট, আর ফুল কালার (CMYK = ৪ রঙ) কাজে এক পাশে ৪টি প্লেট লাগে। দুই পাশে ৪+৪ রঙ হলে Sheetwise-এ ৮টি প্লেট, আর Work-and-Turn / Work-and-Tumble-এ ৪টি প্লেট লাগে।"
                : "1 colour = 1 plate, 2 colours = 2 plates, and full-colour CMYK (4 colours) = 4 plates per side. For 4+4 two-sided work, Sheetwise needs 8 plates while Work-and-Turn / Work-and-Tumble needs 4 plates."}
            </li>
          </ul>
        </CardContent>
      </Card>

      {/* Section 8: Worked Examples */}
      <Card id="worked-examples" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            {bn ? "৮. হাতে-কলমে হিসাবের ২টি সহজ উদাহরণ" : "8. Two Worked Step-by-Step Examples"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-xs leading-relaxed text-muted-foreground">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border p-3 space-y-1.5">
              <div className="font-bold text-foreground">
                {bn ? "উদাহরণ ১: লিফলেট (5.5 × 8.5 ইঞ্চি) — 4,000 পিস, 4 রঙ, ১ পাশ" : "Example 1: Leaflet (5.5 × 8.5 in) — 4,000 pcs, 4-colour, 1-side"}
              </div>
              <ol className="list-decimal pl-4 space-y-1">
                <li>{bn ? "বাজারের ফুল শিট 23 × 36 ইঞ্চি কেটে 4 টুকরা করলে প্রতিটি প্রেস শিট হয় 11.5 × 18 ইঞ্চি (GTO মেশিনে সহজে ধরে)।" : "Cut a 23 × 36 in parent sheet into 4 pieces → each press sheet is 11.5 × 18 in (fits a GTO 13×19 press cleanly)."}</li>
                <li>{bn ? "প্রতি 11.5 × 18 শিটে 5.5 × 8.5 লিফলেট বসে 4 আপ (2 × 2 = 11 × 17 ইঞ্চি, বাকি অংশ গ্রিপার ও কাটিং মার্জিন)।" : "On each 11.5 × 18 press sheet, 5.5 × 8.5 fits 4 ups (2 × 2 = 11 × 17 in, leaving room for gripper & trim)."}</li>
                <li>{bn ? "প্রেস শিট দরকার: 4,000 ÷ 4 আপ = 1,000 প্রেস শিট (+ মেক-রেডি স্পেয়ার ধরুন 50–100 শিট)।" : "Net press sheets: 4,000 ÷ 4 ups = 1,000 press sheets (+ make-ready spare, e.g. 50–100 sheets)."}</li>
                <li>{bn ? "ফুল শিট (23 × 36): 1,000 ÷ 4 টুকরা = 250 ফুল শিট (+ স্পেয়ার)।" : "Parent 23 × 36 sheets: 1,000 ÷ 4 cuts = 250 full sheets (+ spare)."}</li>
                <li>{bn ? "প্লেট ও ছাপা: 4 রঙ = 4 প্লেট। 1,000 প্রেস শিট = 1 হাজার ব্লক → ছাপার চার্জ = 4 প্লেট × 1 হাজার × প্রতি হাজারের রেট (প্লেটের দাম আলাদা)।" : "Plates & print: 4 colours = 4 plates. 1,000 sheets = 1 block → Printing charge = 4 plates × 1 block × rate per 1,000 (CTP plates priced separately)."}</li>
              </ol>
            </div>

            <div className="rounded-lg border border-border p-3 space-y-1.5">
              <div className="font-bold text-foreground">
                {bn ? "উদাহরণ ২: ক্যাশ মেমো (7 × 10 ইঞ্চি) — 2,000 পাতা, 1 রঙ, ১ পাশ" : "Example 2: Cash Memo (7 × 10 in) — 2,000 sheets, 1-colour, 1-side"}
              </div>
              <ol className="list-decimal pl-4 space-y-1">
                <li>{bn ? "23 × 36 ফুল শিট 2 টুকরা করলে প্রতিটি হয় 18 × 23 ইঞ্চি (Demai); অথবা 4 টুকরা করলে 11.5 × 18 ইঞ্চি (GTO)।" : "Cut a 23 × 36 sheet into 2 pieces for 18 × 23 in (Demai), or into 4 pieces for 11.5 × 18 in (GTO)."}</li>
                <li>{bn ? "Demai (18 × 23) শিটে 7 × 10 বসে 4 আপ (14 × 20 ইঞ্চি ব্যবহৃত, গ্রিপার ও কাটিং জায়গা থাকে)। GTO (11.5 × 18)-তে বসে 2 আপ।" : "On Demai (18 × 23), 7 × 10 fits 4 ups (14 × 20 in used). On GTO (11.5 × 18), it fits 2 ups."}</li>
                <li>{bn ? "Demai-তে 4 আপ ধরলে প্রেস শিট: 2,000 ÷ 4 = 500 প্রেস শিট (+ স্পেয়ার) → ফুল শিট 500 ÷ 2 = 250 শিট।" : "At 4 ups on Demai: 2,000 ÷ 4 = 500 press sheets (+ spare) → 500 ÷ 2 = 250 full sheets."}</li>
                <li>{bn ? "প্লেট ও ছাপা: 1 রঙ = 1 প্লেট। 500 শিট হলেও 1,000-এর নিচে পূর্ণ 1 হাজার ধরা হয় → 1 প্লেট × 1 হাজার × রেট।" : "Plates & print: 1 colour = 1 plate. Under 1,000 sheets still counts as 1 block → 1 plate × 1 block × rate."}</li>
                <li>{bn ? "এর সাথে নাম্বারিং, পারফোরেশন ও বাইন্ডিং (বই বাঁধাই) বাড়তি খরচে যোগ করুন।" : "Then add numbering, perforation, and book binding under Extra Costs."}</li>
              </ol>
            </div>
          </div>
          <p className="rounded-lg border border-primary/30 bg-primary/5 p-3">
            <strong className="text-foreground">{bn ? "নোট:" : "Note:"}</strong>{" "}
            {bn
              ? "উপরের সংখ্যাগুলো শুধু শেখার উদাহরণ — চূড়ান্ত দামের জন্য Settings ও ক্যালকুলেটরে আপনার দোকানের নিজস্ব কাগজ, প্লেট ও ছাপার দর বসান।"
              : "All figures above are learning examples only — enter your own shop paper, plate, and printing rates in Settings or the calculator for real quotes."}
          </p>
        </CardContent>
      </Card>

      {/* Section 9: Calendar Guide */}
      <Card id="calendar-guide" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <CalendarDays className="h-5 w-5 text-primary" />
            {bn ? "৯. ক্যালেন্ডার ক্যালকুলেটর কীভাবে কাজ করে (ওয়াল ও ডেস্ক)" : "9. How the Calendar Calculator Works (Wall & Desk)"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-xs leading-relaxed text-muted-foreground">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border p-3 space-y-1.5">
              <div className="font-bold text-foreground">{bn ? "ওয়াল ক্যালেন্ডার (দেয়ালে ঝোলানো)" : "Wall Calendar"}</div>
              <ul className="list-disc pl-4 space-y-1">
                <li>{bn ? "পাতার মাপ ও কপি সংখ্যা দিন, তারপর কয় পাতা (টপ শিট ছাড়া) বাছুন — দ্রুত বাটন আছে: 1, 3, 4, 6, 12 পাতা।" : "Enter page size and copies, then pick leaf count (without top sheet) using quick buttons: 1, 3, 4, 6, or 12 leaves."}</li>
                <li>{bn ? "ছাপা কোন দিকে: 'শুধু সামনে' (যেমন 12 পাতায় 12 মাস, পিছন খালি) অথবা 'সামনে-পিছনে দুই দিকেই' (যেমন 6 পাতায় 12 মাস)।" : "Printed sides: 'Front only' (e.g. 12 leaves = 12 months, back blank) or 'Front and back' (e.g. 6 leaves = 12 months)."}</li>
                <li>{bn ? "টপ শিট বাটন: 'নেই', 'আছে — একই কাগজে' (১ পাতা বাড়ে, যেমন 12 → 13), বা 'আছে — অন্য কাগজে' (যেমন আর্ট কার্ড, নিচে ধাপ 6-এ আলাদা কাগজ ও দাম দিন)।" : "Top sheet options: 'No', 'Yes — same paper' (+1 leaf, e.g. 12 → 13), or 'Yes — other paper' (e.g. art card, priced separately in Step 6)."}</li>
              </ul>
            </div>
            <div className="rounded-lg border border-border p-3 space-y-1.5">
              <div className="font-bold text-foreground">{bn ? "ডেস্ক ক্যালেন্ডার (টেবিলে দাঁড়ানো)" : "Desk Calendar"}</div>
              <ul className="list-disc pl-4 space-y-1">
                <li>{bn ? "'এক পাশে কয়টা মাস থাকবে?' বাটন থেকে বাছুন: 1, 2, 3, 4, 6 মাস অথবা 'নিজে দিন' (Custom) চেপে রিংয়ের মোট শিট সংখ্যা লিখুন।" : "Pick 'How many months on one side?': 1, 2, 3, 4, or 6 months, or tap 'Custom' to type the exact sheet count on the ring."}</li>
                <li>{bn ? "'শুরুতে কভার পাতা আছে' ও 'শেষে বছরের পাতা আছে' টিক অন/অফ করলে শিট সংখ্যা সাথে সাথে আপডেট হয়।" : "Toggle 'Cover side at the start' and 'Year page at the end' to update the ring sheet count automatically."}</li>
                <li>{bn ? "প্রতিটি মাসের নকশা ২ বার ছাপা হয় যেন টেবিলের দুই পাশের মানুষই দেখতে পায়। রিং ঘোরানোর পর সোজা পড়ার জন্য পিছনের নকশা ১৮০° উল্টো বসাতে হয়।" : "Each month prints twice so both sides of the desk see it. For ring-bound calendars, back sides are imposed 180° upside down so they read upright when flipped."}</li>
              </ul>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b-2 border-border text-left text-foreground">
                  <th className="py-2 pr-3 font-bold">{bn ? "এক পাশে মাস (ডেস্ক)" : "Months / Side (Desk)"}</th>
                  <th className="py-2 pr-3 font-bold">{bn ? "মোট ছাপার দিক (কভার+বছরসহ)" : "Printed Sides (with Cover + Year)"}</th>
                  <th className="py-2 font-bold">{bn ? "রিংয়ে মোট শিট" : "Physical Sheets on Ring"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border tabular-nums">
                <tr><td className="py-1.5 pr-3 font-semibold text-foreground">{bn ? "1 মাস" : "1 month"}</td><td className="py-1.5 pr-3">26</td><td className="py-1.5 font-bold text-primary">{bn ? "13 শিট" : "13 sheets"}</td></tr>
                <tr><td className="py-1.5 pr-3 font-semibold text-foreground">{bn ? "2 মাস" : "2 months"}</td><td className="py-1.5 pr-3">14</td><td className="py-1.5 font-bold text-primary">{bn ? "7 শিট" : "7 sheets"}</td></tr>
                <tr><td className="py-1.5 pr-3 font-semibold text-foreground">{bn ? "3 মাস" : "3 months"}</td><td className="py-1.5 pr-3">10</td><td className="py-1.5 font-bold text-primary">{bn ? "5 শিট" : "5 sheets"}</td></tr>
                <tr><td className="py-1.5 pr-3 font-semibold text-foreground">{bn ? "4 মাস" : "4 months"}</td><td className="py-1.5 pr-3">8</td><td className="py-1.5 font-bold text-primary">{bn ? "4 শিট" : "4 sheets"}</td></tr>
                <tr><td className="py-1.5 pr-3 font-semibold text-foreground">{bn ? "6 মাস" : "6 months"}</td><td className="py-1.5 pr-3">6</td><td className="py-1.5 font-bold text-primary">{bn ? "3 শিট" : "3 sheets"}</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            {bn
              ? "দুই পাশের ক্যালেন্ডারে Sheetwise না Work-and-Turn — আপনাকে ভাবতে হবে না; নিচে প্রতিটি মেশিনে দুইভাবেই হিসাব করে সবচেয়ে সাশ্রয়ী কার্ডটি বাছা থাকে।"
              : "For two-sided calendars, PressForma automatically compares Sheetwise and Work-and-Turn on every machine and highlights the lowest-cost card."}{" "}
            <Link to="/job?mode=calendar" className="font-semibold text-primary underline">
              {bn ? "ক্যালেন্ডার ক্যালকুলেটর খুলুন →" : "Open Calendar Calculator →"}
            </Link>
          </p>
        </CardContent>
      </Card>
    </>
  );
}
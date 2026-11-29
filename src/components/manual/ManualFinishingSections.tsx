import { Link } from "react-router-dom";
import { Sparkles, Stamp, Scissors, Layers, BookOpen, Receipt } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ManualFinishingSections({ bn }: { bn: boolean }) {
  return (
    <>
      {/* Section 10: Lamination */}
      <Card id="lamination" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="h-5 w-5 text-primary" />
            {bn ? "১০. ল্যামিনেশন (প্রতি বর্গ ইঞ্চি হিসাব)" : "10. Lamination (Per Square Inch Costing)"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
          <p>
            {bn
              ? "অফসেট ছাপার পর কাগজের উপর সুরক্ষা ও সৌন্দর্যের জন্য ম্যাট (Matte) বা গ্লস (Gloss) ফিল্ম বসানোই ল্যামিনেশন। সাধারণত পুরো প্রেস শিটের ক্ষেত্রফল অনুযায়ী প্রতি বর্গ ইঞ্চি (sq inch) দরে হিসাব হয়:"
              : "Lamination coats printed sheets with protective Matte or Gloss film. In commercial presses, it is priced by sheet area in square inches:"}
          </p>
          <div className="rounded-lg border border-border bg-muted/40 p-3 font-semibold text-foreground">
            {bn
              ? "সূত্র: শিটের চওড়া (ইঞ্চি) × উচ্চতা (ইঞ্চি) × শিট সংখ্যা × প্রতি বর্গ ইঞ্চি দর"
              : "Formula: Sheet Width (in) × Sheet Height (in) × Sheet Count × Rate per sq inch"}
          </div>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong className="text-foreground">{bn ? "ম্যাট বনাম গ্লস ও স্পট UV:" : "Matte vs Gloss vs Spot UV:"}</strong>{" "}
              {bn
                ? "ম্যাট ল্যামিনেশন নরম ও আভিজাত্যপূর্ণ লুক দেয় (সাধারণত প্রিমিয়াম বক্স, কার্ড ও কভারে); গ্লস উজ্জ্বল ও চকচকে। আর স্পট UV পুরো শিটে নয় — শুধু লোগো বা নির্দিষ্ট অংশে চকচকে প্রলেপ দেয়।"
                : "Matte gives a smooth, glare-free premium finish (boxes, covers, cards); Gloss makes colours brighter and shiny. Spot UV coats only selected highlights (like a logo) rather than the full sheet."}
            </li>
            <li>
              <strong className="text-foreground">{bn ? "উদাহরণ (শুধু বোঝার জন্য — নিজের দর বসান):" : "Example (illustration only — use your own rate):"}</strong>{" "}
              {bn
                ? "18 × 23 ইঞ্চি শিট = 414 বর্গ ইঞ্চি। 1,000 শিটে উদাহরণ দর 0.005 ধরলে: 18 × 23 × 1,000 × 0.005 = 2,070।"
                : "An 18 × 23 in sheet = 414 sq in. For 1,000 sheets at an example rate of 0.005/sq in: 18 × 23 × 1,000 × 0.005 = 2,070."}
            </li>
          </ul>
        </CardContent>
      </Card>

      {/* Section 11: Foil & Emboss */}
      <Card id="foil-emboss" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Stamp className="h-5 w-5 text-primary" />
            {bn ? "১১. ফয়েল ও এমবস (ব্লক তৈরি + মারার খরচ)" : "11. Foil Stamping & Embossing (Block Making + Running Charge)"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
          <p>
            {bn
              ? "গোল্ড/সিলভার ফয়েল (Hot Foil) এবং কাগজ উঁচু করে তোলা (Emboss) — দুটি কাজেই সবসময় আলাদা ২টি খরচ যোগ হয়:"
              : "Both metallic Foil Stamping and raised Embossing always have two separate costs:"}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border p-3 space-y-1">
              <div className="font-bold text-foreground">{bn ? "১) ব্লক তৈরি খরচ (এককালীন)" : "1) Block Making Cost (One-Time)"}</div>
              <p>
                {bn
                  ? "যতটুকু অংশে ফয়েল বা এমবস হবে সেই ডিজাইনের ধাতব ব্লক (Zinc/Copper/Brass) বানাতে হয়। হিসাব হয়: ব্লকের চওড়া (ইঞ্চি) × উচ্চতা (ইঞ্চি) × প্রতি বর্গ ইঞ্চি দর (ছোট ব্লকে মিনিমাম চার্জ থাকতে পারে)।"
                  : "A metal die block is etched for the artwork area. Priced as: Block W (in) × Block H (in) × rate per sq inch (block makers often apply a minimum charge for very small blocks)."}
              </p>
            </div>
            <div className="rounded-lg border border-border p-3 space-y-1">
              <div className="font-bold text-foreground">{bn ? "২) ফয়েল / এমবস মারার খরচ (রানিং)" : "2) Stamping / Running Charge"}</div>
              <p>
                {bn
                  ? "ব্লক মেশিনে বসিয়ে প্রতিটি শিট বা পিসে ছাপ মারার মজুরি। সাধারণত প্রতি 1,000 ইম্প্রেশনে (কমপক্ষে 1,000) অথবা প্রতি পিস দরে হিসাব হয়।"
                  : "Press running cost to stamp each sheet or piece with the block — usually billed per 1,000 impressions (minimum 1,000) or per piece."}
              </p>
            </div>
          </div>
          <p>
            <strong className="text-foreground">{bn ? "উদাহরণ (শুধু বোঝার জন্য — নিজের দর বসান):" : "Example (illustration only — set your own rate):"}</strong>{" "}
            {bn
              ? "3 × 2 ইঞ্চি লোগো = 6 বর্গ ইঞ্চি ব্লক (এককালীন খরচ) + 2,000 শিটে মারার খরচ = 2 হাজার × প্রতি হাজারের রেট। একই ব্লক পরের রিপিট অর্ডারে আবার ব্যবহার করা যায়।"
              : "A 3 × 2 in logo = 6 sq in block (one-time) + stamping run for 2,000 sheets = 2 blocks × rate per 1,000. Keep the metal block to reuse on repeat orders."}
          </p>
        </CardContent>
      </Card>

      {/* Section 12: Die-Cutting */}
      <Card id="die-cutting" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Scissors className="h-5 w-5 text-primary" />
            {bn ? "১২. ডাই-কাটিং (ডাইস তৈরি + কাটার / মারার খরচ)" : "12. Die-Cutting (Die Making + Running Charge)"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
          <p>
            {bn
              ? "বক্স, শপিং ব্যাগ, ফোল্ডার, হ্যাং-ট্যাগ বা বিশেষ শেপ কাটার জন্য ডাই-কাটিং লাগে। এতেও দুটি আলাদা খরচ আছে:"
              : "Boxes, shopping bags, presentation folders, hang-tags, and custom shapes require die-cutting, which also has two separate costs:"}
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong className="text-foreground">{bn ? "ডাইস (Dies) তৈরি খরচ (এককালীন):" : "Die (Dies) Making Cost (One-Time):"}</strong>{" "}
              {bn
                ? "কাঠের বোর্ডে কাটিং ও ক্রিজিং (ভাঁজ করার) স্টিল ব্লেড বসিয়ে ডাইস বানানো হয়। ব্লেডের দৈর্ঘ্য ও নকশার জটিলতা অনুযায়ী দাম ঠিক হয়; পরের অর্ডারে একই ডাইস পুনরায় ব্যবহার করা যায়।"
                : "A wooden die board fitted with steel cutting and creasing rules, priced by rule length and complexity. Reuse the same die on repeat orders."}
            </li>
            <li>
              <strong className="text-foreground">{bn ? "ডাই-কাটিং মারার খরচ (রানিং):" : "Die-Cutting Running Charge:"}</strong>{" "}
              {bn
                ? "ডাই-কাটিং মেশিনে শিটগুলো কেটে ও ক্রিজ করে বের করার মজুরি — সাধারণত প্রতি 1,000 শিটে (কমপক্ষে 1,000) বা প্রতি পিস দরে হিসাব হয়।"
                : "Machine running charge to cut and crease the sheets — usually billed per 1,000 sheets (minimum 1,000) or per piece."}
            </li>
          </ul>
          <p>
            {bn ? "পাশাপাশি দুটি ডাই-ব্লেডের মাঝে 3–4 mm (ভারী বোর্ডে 5–6 mm) গ্যাপ রাখার নিয়ম দেখতে দেখুন: " : "See the 3–4 mm (5–6 mm on heavy board) blade spacing rule in: "}
            <a href="#gripper-margin" className="font-semibold text-primary underline">
              {bn ? "ধাপ ২: ডাই-কাটিং গ্যাপ ↑" : "Section 2: Die-Cutting Blade Gap ↑"}
            </a>
          </p>
        </CardContent>
      </Card>

      {/* Section 13: Pasting */}
      <Card id="pasting" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Layers className="h-5 w-5 text-primary" />
            {bn ? "১৩. পেস্টিং (বোর্ড পেস্টিং ও বক্স গ্লুইং)" : "13. Pasting (Board Layering & Box Gluing)"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
          <p>
            {bn
              ? "ছাপা কাগজের নিচে বাড়তি বোর্ড বা করুগেটেড প্লাই আঠা দিয়ে জোড়া লাগানো (যেমন মিষ্টির বক্স, শক্ত কার্টন, হার্ড কভার) অথবা বক্স/ব্যাগের সাইড ফ্ল্যাপ পেস্টিং করার খরচ এখানে হিসাব হয়।"
              : "Pasting covers gluing printed sheets onto extra backing board/ply (sweet boxes, rigid cartons, thick covers) as well as gluing box/bag side flaps."}
          </p>
          <div className="rounded-lg border border-border bg-muted/40 p-3 font-semibold text-foreground">
            {bn
              ? "বোর্ড পেস্টিং মজুরি = ছাপা শিট সংখ্যা × জোড়া (Joins) × প্রতি শিট পেস্টিং রেট (+ নিচের বোর্ডের কাগজ খরচ)"
              : "Board Pasting Labour = Printed Sheets × Joins (layers joined) × Rate per sheet (+ backing board paper cost)"}
          </div>
          <p>
            {bn
              ? "একক জব (Single Job) ক্যালকুলেটরে ধাপ ৪-এ 'পেস্টিং আছে?' চালু করলে নিচের বোর্ডের শিট কাটিং, কাগজের দাম এবং পেস্টিং মজুরি স্বয়ংক্রিয়ভাবে যোগ হয়ে যায়। আর শুধু বক্স/ব্যাগ ফ্ল্যাপ পেস্টিং হলে বাড়তি খরচে প্রতি পিস বা প্রতি হাজার হিসেবে বসান।"
              : "In Single Job, turn on the 'Pasting?' toggle to automatically add backing board cutting, paper cost, and pasting labour. For simple box/bag flap gluing, add a per-piece or per-1,000 line in Extra Costs."}
          </p>
        </CardContent>
      </Card>

      {/* Section 14: Binding */}
      <Card id="binding" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <BookOpen className="h-5 w-5 text-primary" />
            {bn ? "১৪. বাঁধাই (Binding) — কোন কাজে কোন বাঁধাই" : "14. Binding Types & When to Use Each"}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 text-xs leading-relaxed">
          <div className="rounded-lg border border-border p-3 space-y-1">
            <div className="font-bold text-foreground">{bn ? "স্যাডল-স্টিচ / পিন বাইন্ডিং (Saddle-Stitch)" : "Saddle-Stitch (Pin / Wire)"}</div>
            <p className="text-muted-foreground">
              {bn
                ? "ভাঁজ করা ফর্মার মাঝখানে পিন মারা হয়। পাতলা ম্যাগাজিন, ব্রোশিওর, স্কুল খাতা ও 8–64 পৃষ্ঠার বুকলেটের জন্য সবচেয়ে সাশ্রয়ী।"
                : "Folded signatures stapled along the centre fold. Most economical for thin booklets, brochures, and magazines (typically 8–64 pages)."}
            </p>
          </div>
          <div className="rounded-lg border border-border p-3 space-y-1">
            <div className="font-bold text-foreground">{bn ? "পারফেক্ট / গ্লু বাইন্ডিং (Perfect Binding)" : "Perfect / Glue Binding"}</div>
            <p className="text-muted-foreground">
              {bn
                ? "স্পাইন সমান করে কেটে আঠা দিয়ে র‍্যাপ-অ্যারাউন্ড কভার বসানো হয়। মোটা বই, ক্যাটালগ ও বার্ষিক প্রতিবেদনের জন্য সেরা (ভেতরে 2–3 mm গটার রাখুন)।"
                : "Flat milled spine glued into a wrap-around cover. Ideal for thicker books, catalogues, and reports (leave 2–3 mm inner spine gutter)."}
            </p>
          </div>
          <div className="rounded-lg border border-border p-3 space-y-1">
            <div className="font-bold text-foreground">{bn ? "সেলাই / হার্ডকভার (Section Sewing)" : "Section Sewing / Hardcover"}</div>
            <p className="text-muted-foreground">
              {bn
                ? "প্রতিটি ফর্মা সুতা দিয়ে সেলাই করে বোর্ড কভারে বাঁধা হয়। ডায়েরি, পাঠ্যবই ও দীর্ঘস্থায়ী বইয়ের জন্য সবচেয়ে মজবুত।"
                : "Signatures sewn with thread before casing into board covers. Strongest durability for diaries, textbooks, and keepsake books."}
            </p>
          </div>
          <div className="rounded-lg border border-border p-3 space-y-1">
            <div className="font-bold text-foreground">{bn ? "স্পাইরাল / রিং বাইন্ডিং (Spiral / Wire-O)" : "Spiral / Wire-O Binding"}</div>
            <p className="text-muted-foreground">
              {bn
                ? "কিনারায় ছিদ্র করে ধাতব রিং বা কয়েল লাগানো হয় — পাতা ৩৬০° ঘুরে সমান হয়ে থাকে। ডেস্ক ক্যালেন্ডার, নোটপ্যাড ও মেনুর জন্য আদর্শ।"
                : "Punched holes bound with wire or plastic coil so pages open 360° flat. Ideal for desk calendars, notebooks, and menus."}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Section 15: Where to enter these costs */}
      <Card id="extra-costs" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Receipt className="h-5 w-5 text-primary" />
            {bn ? "১৫. ক্যালকুলেটরে এই খরচগুলো কোথায় ও কীভাবে বসাবেন" : "15. Where to Enter Finishing Costs in Calculators"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
          <p>
            {bn
              ? "প্রেসফর্মার প্রতিটি ক্যালকুলেটরের নিচে বাড়তি খরচ (Extra Costs) অংশে 'খরচ যোগ' চেপে ল্যামিনেশন, ফয়েল, এমবস, ডাইস, কাটিং, বাইন্ডিং বা পেস্টিং যোগ করতে পারবেন।"
              : "Inside every PressForma calculator, open the Extra Costs section and tap 'Add cost' to add lamination, foil, emboss, dies, cutting, binding, or pasting."}
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong className="text-foreground">{bn ? "তৈরি খরচ গ্রুপ ('সেটিং থেকে নিন…'):" : "Preset Cost Groups ('Pick from Settings…'):"}</strong>{" "}
              {bn
                ? "ড্রপডাউনে খরচগুলো ৫টি ভাগে সাজানো আছে — লেমিনেশন (ম্যাট, গ্লস, স্পট UV), ফয়েল ও এমবস, ডাইস ও কাটিং (ডাইস, পারফোরেশন, নাম্বারিং), বাইন্ডিং (সেলাই, পারফেক্ট, স্পাইরাল, পেস্টিং) এবং অন্যান্য।"
                : "The dropdown organizes items into 5 groups: Lamination (Matte, Gloss, Spot UV), Foil & Emboss, Die & Cutting (Die, Perforation, Numbering), Binding (Stitch, Perfect, Spiral, Pasting), and Other."}
            </li>
            <li>
              <strong className="text-foreground">{bn ? "৪টি গুণের ঘর [ ] × [ ] × [ ] × [ ] = [মোট]:" : "4 Multiply Boxes [ ] × [ ] × [ ] × [ ] = [Total]:"}</strong>{" "}
              {bn
                ? "যে ঘরগুলোতে সংখ্যা দেবেন শুধু সেগুলোই গুণ হয়ে মোট বের হবে — যেমন ল্যামিনেশনে 18 × 23 × 1000 × 0.005, অথবা ফয়েল ব্লকে 3 × 2 × ব্লক-রেট। আর এককালীন ফিক্সড খরচ (যেমন ডাইস তৈরি) হলে ৪ ঘর খালি রেখে সরাসরি 'মোট' ঘরে টাকা লিখুন!"
                : "Only filled boxes multiply automatically — e.g. enter 18 × 23 × 1000 × 0.005 for lamination, or 3 × 2 × block-rate for a foil block. For a one-time fixed cost (like die making), leave the 4 boxes blank and type the amount directly into Total."}
            </li>
          </ul>
          <p>
            <Link to="/settings" className="font-semibold text-primary underline">
              {bn ? "Settings-এ নিজের ফিনিশিং দর সেট করুন →" : "Set your own finishing rates in Settings →"}
            </Link>
          </p>
        </CardContent>
      </Card>
    </>
  );
}
import { Scissors, NotebookPen, Printer, Calculator, LayoutGrid, Wand2, BookOpen, BookMarked, CalendarDays, Ruler } from "lucide-react";
export function jobTypes(bn: boolean) {
  return [
    { k: "cutting" as const, red: true, icon: Scissors, l: bn ? "কাগজ কাটিং" : "Paper cutting", d: bn ? "বড় কাগজ থেকে কত পিস হবে, কীভাবে কাটবেন — ছবিসহ দেখুন" : "Pieces from a big sheet, with cutting diagram" },
    { k: "single" as const, icon: Calculator, l: bn ? "একক জব" : "Single job", d: bn ? "ছাপার কাজের হিসাব — কভার, ভেতরের পাতা, লিফলেট" : "One printed job" },
    { k: "many" as const, icon: LayoutGrid, l: bn ? "এক শিটে অনেক কাজ" : "Many jobs, one sheet", d: bn ? "হাতে সাজানো গ্যাং — কাজগুলো নিজে লিখবেন" : "Hand-arranged gang" },
    { k: "auto" as const, icon: Wand2, l: bn ? "অনেক কাজ — অটো লেআউট" : "Many jobs — Auto layout", d: bn ? "কাজগুলো দিন, সফটওয়্যার নিজেই শিটে সাজিয়ে দেবে" : "Add jobs, the software arranges the sheet" },
    { k: "magazine" as const, icon: BookOpen, l: bn ? "ম্যাগাজিন / বই" : "Magazine / book", d: bn ? "পৃষ্ঠা দিন, ফর্মা ও মেশিন বাছুন" : "Pages, forma and machine" },
    { k: "diary" as const, icon: BookMarked, l: bn ? "ডাইরি / নোটবুক" : "Diary / notebook", d: bn ? "একই ছাপার পাতা + আলাদা শুরুর পৃষ্ঠা" : "Same-print leaves + unique first pages" },
    { k: "calendar" as const, icon: CalendarDays, l: bn ? "ক্যালেন্ডার" : "Calendar", d: bn ? "ওয়াল / ডেস্ক — পাতা, মাস, টপ শিট দিন; লে-আউট নিজে হবে" : "Wall / desk — leaves, months, top sheet; layout is automatic" },
    { k: "laser" as const, icon: Printer, l: bn ? "কালার লেজার / ফটোকপি — শিট ও বই" : "Colour laser / photocopy — sheets & books", d: bn ? "প্লেট নেই — কাটা শিটের এক পিঠ / দুই পিঠ দাম; বইয়ের পৃষ্ঠা, মলাট, বাঁধাই" : "Per-sheet one/two-side pricing; book pages, cover, binding" },
    { k: "digital" as const, icon: Printer, l: bn ? "ডিজিটাল প্রিন্ট — ব্যানার / স্টিকার" : "Digital print — banner / sticker", d: bn ? "স্কয়ার ফিট হিসাব, রোলের মিডিয়া, নষ্ট ও জোড়া — ইঞ্চি বা ফুটে" : "Square-foot pricing on roll media, waste and joints" },
    { k: "spine" as const, icon: Ruler, l: bn ? "স্পাইন / বইয়ের কভার / পুট মাপ" : "Spine / book cover size", d: bn ? "পৃষ্ঠা ও কাগজের gsm দিন, পুট আর খোলা কভারের মাপ পাবেন" : "Pages and gsm give spine and open cover size" },
    { k: "blank" as const, icon: NotebookPen, l: bn ? "ব্ল্যাংক হিসাব" : "Blank pad", d: bn ? "খালি খাতায় নিজের মতো হিসাব" : "Freehand scratch calc" },
  ];
}
export const workIconTone = (mode: string) => mode === "cutting" ? "bg-accent/10 text-accent ring-1 ring-accent/40" : mode === "blank" ? "bg-rough/10 text-rough ring-1 ring-rough/40" : "bg-primary/10 text-primary ring-1 ring-primary/30";

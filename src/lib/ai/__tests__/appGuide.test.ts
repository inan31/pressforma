import assert from "node:assert/strict";
import { matchLocalHelpAnswer, PRESSFORMA_KNOWLEDGE_PROMPT } from "../knowledge/appGuide";
import { detectPromptLang, parsePromptBatchLocally, sanitizeEstimateBatch, toEnglishDigits } from "../estimator/normalize";
import { ESTIMATOR_SYSTEM_PROMPT } from "../estimator/schema";
import { normalizeExtractedLines } from "../../quotation/aiExtract";
import type { LiveAppContext } from "../knowledge/liveAppContext";

const bnRes = matchLocalHelpAnswer("এই অ্যাপ দিয়ে কী কী করতে পারবেন?", "bn");
assert.ok(bnRes, "Bangla full overview should match");
assert.equal(bnRes.suggestedRoute, "/job");
for (const k of ["রিসাইকেল বিন", "কুইক কাজ", "অর্ডারের খাতা", "কর্মচারী", "Draft"]) {
  assert.ok(bnRes.reply.includes(k), `Bangla overview missing: ${k}`);
}

const enRes = matchLocalHelpAnswer("What can I do with PressForma?", "en");
assert.ok(enRes, "English full overview should match");
assert.equal(enRes.suggestedRoute, "/job");
for (const k of ["Recycle Bin", "Order Book", "Quick Tasks", "Staff & Parties"]) {
  assert.ok(enRes.reply.includes(k), `English overview missing: ${k}`);
}

const memo = matchLocalHelpAnswer("ক্যাশ মেমো কিভাবে কাজ করে?", "bn");
assert.equal(memo?.suggestedRoute, "/quotation");
assert.ok(memo?.reply.includes("Draft") && memo.reply.includes("Final") && memo.reply.includes("রিসাইকেল বিন"));

const bin = matchLocalHelpAnswer("রিসাইকেল বিন থেকে মুছে ফেলা কাজ কীভাবে ফেরত আনব?", "bn");
assert.equal(bin?.suggestedRoute, "/recycle-bin");
assert.ok(bin?.reply.includes("30 দিন"));

const orders = matchLocalHelpAnswer("অর্ডারের খাতা ও কাজের ধাপগুলো কীভাবে কাজ করে?", "bn");
assert.equal(orders?.suggestedRoute, "/orders");
assert.ok(orders?.reply.includes("14টি") && orders.reply.includes("ডিজাইন"));

assert.equal(matchLocalHelpAnswer("কুইক কাজ কীভাবে ব্যবহার করব?", "bn")?.suggestedRoute, "/quick-tasks");
assert.equal(matchLocalHelpAnswer("কর্মচারীদের হিসাব ও পার্টি খাতা কীভাবে রাখব?", "bn")?.suggestedRoute, "/parties");
assert.equal(matchLocalHelpAnswer("নোট খাতায় কী রাখা যায়?", "bn")?.suggestedRoute, "/notes");

for (const k of [
  "Draft vs Final Save",
  "Recycle Bin",
  "Quick Tasks",
  "Default 14 printing production steps",
  "Staff & Parties Ledger",
  "Cloud Notes",
]) {
  assert.ok(PRESSFORMA_KNOWLEDGE_PROMPT.includes(k), `Gemini knowledge prompt missing: ${k}`);
}

// Finishing, calendar, machines/plates for beginners & worked examples (Bangla + English)
const lamEn = matchLocalHelpAnswer("how is lamination charged", "en");
assert.equal(lamEn?.suggestedRoute, "/manual#lamination");
assert.ok(lamEn?.reply.includes("square inches") && lamEn.reply.includes("example only"));

const lamBn = matchLocalHelpAnswer("ল্যামিনেশন হিসাব কীভাবে করে?", "bn");
assert.equal(lamBn?.suggestedRoute, "/manual#lamination");
assert.ok(lamBn?.reply.includes("বর্গ ইঞ্চি") && lamBn.reply.includes("শুধু বোঝার জন্য"));

const foilEn = matchLocalHelpAnswer("foil block cost", "en");
assert.equal(foilEn?.suggestedRoute, "/manual#foil-emboss");
assert.ok(foilEn?.reply.includes("Block Making") && foilEn.reply.includes("Running Charge"));

const embossBn = matchLocalHelpAnswer("এমবস ব্লক তৈরি আর মারার খরচ কীভাবে হিসাব হয়?", "bn");
assert.equal(embossBn?.suggestedRoute, "/manual#foil-emboss");
assert.ok(embossBn?.reply.includes("ব্লক তৈরি") && embossBn.reply.includes("মারার খরচ"));

const dieEn = matchLocalHelpAnswer("how does die cutting cost work?", "en");
assert.equal(dieEn?.suggestedRoute, "/manual#die-cutting");
assert.ok(dieEn?.reply.includes("Die") && dieEn.reply.includes("Running Charge"));

const dieBn = matchLocalHelpAnswer("ডাইস তৈরি ও ডাইকাটিং খরচ কত?", "bn");
assert.equal(dieBn?.suggestedRoute, "/manual#die-cutting");
assert.ok(dieBn?.reply.includes("ডাইস") && dieBn.reply.includes("মারার খরচ"));

// Die-cut gap should still route to gripper/bleed diagram
const dieGapEn = matchLocalHelpAnswer("what is the die-cut gap?", "en");
assert.equal(dieGapEn?.diagram, "gripper_bleed");
assert.equal(dieGapEn?.suggestedRoute, "/manual");

const pasteEn = matchLocalHelpAnswer("how is pasting labour calculated?", "en");
assert.equal(pasteEn?.suggestedRoute, "/manual#pasting");
assert.ok(pasteEn?.reply.includes("Joins") && pasteEn.reply.includes("Pasting?"));

const pasteBn = matchLocalHelpAnswer("পেস্টিং খরচ কীভাবে হিসাব হয়?", "bn");
assert.equal(pasteBn?.suggestedRoute, "/manual#pasting");
assert.ok(pasteBn?.reply.includes("জোড়া") && pasteBn.reply.includes("পেস্টিং আছে?"));

const bindEn = matchLocalHelpAnswer("which binding type should I use?", "en");
assert.equal(bindEn?.suggestedRoute, "/manual#binding");
assert.ok(bindEn?.reply.includes("Saddle-Stitch") && bindEn.reply.includes("Spiral"));

const bindBn = matchLocalHelpAnswer("বাঁধাই কয় ধরনের হয়?", "bn");
assert.equal(bindBn?.suggestedRoute, "/manual#binding");
assert.ok(bindBn?.reply.includes("স্যাডল-স্টিচ") && bindBn.reply.includes("স্পাইরাল"));

const calEn = matchLocalHelpAnswer("calendar 6 months", "en");
assert.equal(calEn?.suggestedRoute, "/job?mode=calendar");
assert.ok(calEn?.reply.includes("3 sheets") && calEn.reply.includes("13 sheets") && calEn.reply.includes("180°"));

const calBn = matchLocalHelpAnswer("ক্যালেন্ডার ৬ মাস আর ৩ মাস কীভাবে কাজ করে?", "bn");
assert.equal(calBn?.suggestedRoute, "/job?mode=calendar");
assert.ok(calBn?.reply.includes("3 শিট") && calBn.reply.includes("5 শিট") && calBn.reply.includes("13 শিট"));

const plateEn = matchLocalHelpAnswer("how many plates per colour do I need?", "en");
assert.equal(plateEn?.suggestedRoute, "/manual#costing");
assert.ok(plateEn?.reply.includes("4 plates") && plateEn.reply.includes("8 plates"));

const plateBn = matchLocalHelpAnswer("প্রতি কালারের জন্য কয়টা প্লেট লাগে?", "bn");
assert.equal(plateBn?.suggestedRoute, "/manual#costing");
assert.ok(plateBn?.reply.includes("4টি প্লেট") && plateBn.reply.includes("8 প্লেট"));

const machEn = matchLocalHelpAnswer("explain offset machines for beginners", "en");
assert.equal(machEn?.suggestedRoute, "/manual#machines-basics");
assert.equal(machEn?.diagram, "machines_compare");
assert.ok(machEn?.reply.includes("GTO") && machEn.reply.includes("Demai") && machEn.reply.includes("Double Demai"));

const machBn = matchLocalHelpAnswer("নতুনদের জন্য মেশিনগুলো সম্পর্কে বলো", "bn");
assert.equal(machBn?.suggestedRoute, "/manual#machines-basics");
assert.equal(machBn?.diagram, "machines_compare");

const exEn = matchLocalHelpAnswer("give me a worked leaflet calculation example", "en");
assert.equal(exEn?.suggestedRoute, "/manual#worked-examples");
assert.ok(exEn?.reply.includes("5.5 × 8.5") && exEn.reply.includes("23 × 36") && exEn.reply.includes("7 × 10"));

const exBn = matchLocalHelpAnswer("লিফলেট হিসাবের উদাহরণ দিয়ে বোঝাও", "bn");
assert.equal(exBn?.suggestedRoute, "/manual#worked-examples");
assert.ok(exBn?.reply.includes("5.5 × 8.5") && exBn.reply.includes("23 × 36") && exBn.reply.includes("7 × 10"));

const extraEn = matchLocalHelpAnswer("where to enter finishing costs in PressForma?", "en");
assert.equal(extraEn?.suggestedRoute, "/manual#extra-costs");
assert.ok(extraEn?.reply.includes("4 Multiply Boxes"));

const extraBn = matchLocalHelpAnswer("ফিনিশিং খরচ কোথায় বসাব?", "bn");
assert.equal(extraBn?.suggestedRoute, "/manual#extra-costs");
assert.ok(extraBn?.reply.includes("বাড়তি খরচ"));

for (const k of [
  "Lamination (per square inch)",
  "Foil & Emboss",
  "Die-Cutting",
  "Pasting:",
  "Binding Types:",
  "5.5 x 8.5 in",
  "7 x 10 in",
  "1 mo/side = 13 sheets",
  "EMAIL + PASSWORD sign-in ONLY",
  "Customer \"AI Assist\"",
  "Items \"AI Assist\"",
  "Send to order book",
  "If you do NOT own a banner printer",
  "NO CTP plates and NO 1,000-impression minimum",
]) {
  assert.ok(PRESSFORMA_KNOWLEDGE_PROMPT.includes(k), `Gemini knowledge prompt missing new topic: ${k}`);
}

// Anti-hallucination rules in system prompt
assert.ok(ESTIMATOR_SYSTEM_PROMPT.includes("NEVER mention \"Login with Google\""));
assert.ok(ESTIMATOR_SYSTEM_PROMPT.includes("LIVE_APP_SETTINGS"));

// Live trial duration injected dynamically (e.g. 30 days set by owner in Admin)
const live30: LiveAppContext = {
  trial: { bdDays: 30, bdHours: 0, intlDays: 30, intlHours: 0, loaded: true },
};

// Exact real user prompts from screenshots (Banglish + greeting + account question)
assert.equal(detectPromptLang("ASSLAMUALIKUM VAI ,,ACCOUNT KIVABE KHULBO"), "bn");
assert.equal(detectPromptLang("MANE ACCOUNT KIVABE KHULBO,,,MAILE DIYE?"), "bn");

const acc1 = parsePromptBatchLocally("ASSLAMUALIKUM VAI ,,ACCOUNT KIVABE KHULBO", undefined, undefined, live30);
assert.equal(acc1.intent, "help");
assert.equal(acc1.suggestedRoute, "/signin");
assert.ok(acc1.reply.includes("ইমেইল ও পাসওয়ার্ড"), "Must explain email+password signup");
assert.ok(acc1.reply.includes("30 দিন"), "Must reflect live 30-day trial from Admin");
assert.ok(acc1.reply.includes("ভেরিফাই"), "Must mention email verification");
assert.ok(!/Login with Google.*বাটনটি দেখতে পাবেন/i.test(acc1.reply), "Must never hallucinate Google login button");

const acc2 = parsePromptBatchLocally("MANE ACCOUNT KIVABE KHULBO,,,MAILE DIYE?", undefined, undefined, live30);
assert.equal(acc2.intent, "help");
assert.equal(acc2.suggestedRoute, "/signin");
assert.ok(acc2.reply.includes("বাংলাদেশ") && acc2.reply.includes("International"));

const accEn = matchLocalHelpAnswer("How do I create an account and start my free trial?", "en", undefined, live30);
assert.equal(accEn?.suggestedRoute, "/signin");
assert.ok(accEn?.reply.includes("30 days") && accEn.reply.includes("email and password"));

// Terms, Privacy & Refund, About, Contact, Plans, Home
const termsBn = matchLocalHelpAnswer("টার্মস ও রিফান্ড পলিসি কী?", "bn");
assert.equal(termsBn?.suggestedRoute, "/terms-privacy");
assert.ok(termsBn?.reply.includes("অ্যাডমিন") && termsBn.reply.includes("রিফান্ড"));

const aboutEn = matchLocalHelpAnswer("Tell me about PressForma", "en");
assert.equal(aboutEn?.suggestedRoute, "/about");

const contactBn = matchLocalHelpAnswer("যোগাযোগ বা WhatsApp নম্বর কত?", "bn");
assert.equal(contactBn?.suggestedRoute, "/contact");
assert.ok(contactBn?.reply.includes("+8801850880083"));

const plansEn = matchLocalHelpAnswer("What are the subscription plans and pricing?", "en", undefined, live30);
assert.equal(plansEn?.suggestedRoute, "/plans");
assert.ok(plansEn?.reply.includes("30 days"));

const homeBn = matchLocalHelpAnswer("হোম পেজে কী কী আছে?", "bn");
assert.equal(homeBn?.suggestedRoute, "/");
assert.ok(homeBn?.reply.includes("FAQ"));

// Cash Memo AI Assist & Send to Order Book
const assistBn = matchLocalHelpAnswer("ক্যাশ মেমোর AI Assist আর অর্ডারের খাতায় পাঠান কীভাবে কাজ করে?", "bn");
assert.equal(assistBn?.suggestedRoute, "/quotation");
assert.ok(assistBn?.reply.includes("কাস্টমার AI Assist") && assistBn.reply.includes("আইটেম AI Assist") && assistBn.reply.includes("অর্ডারের খাতায় পাঠান"));

// Digital Print: non-shopkeeper does NOT need roll length
const digBn = matchLocalHelpAnswer("ব্যানার হিসাব করতে কি রোলের দৈর্ঘ্য দিতেই হবে?", "bn");
assert.equal(digBn?.suggestedRoute, "/job?mode=digital");
assert.ok(digBn?.reply.includes("দরকার নেই") && digBn.reply.includes("164 ft"));

const digEn = matchLocalHelpAnswer("Do I need roll length for digital banner pricing?", "en");
assert.equal(digEn?.suggestedRoute, "/job?mode=digital");
assert.ok(digEn?.reply.includes("NOT") && digEn.reply.includes("164 ft"));

// Colour Laser market pricing
const laserBn = matchLocalHelpAnswer("বাজারে কালার লেজার প্রিন্ট কীভাবে হিসাব করা হয়?", "bn");
assert.equal(laserBn?.suggestedRoute, "/job?mode=laser");
assert.ok(laserBn?.reply.includes("CTP প্লেট লাগে না") && laserBn.reply.includes("প্রতি প্রিন্ট করা শিট"));

// Settings presets vs typing manually + Saved Work + Backup/PIN
const setBn = matchLocalHelpAnswer("মেশিনের তথ্য কি প্রতিবার লিখতে হয় নাকি সেটিংসে দিলে অটো আসে?", "bn");
assert.equal(setBn?.suggestedRoute, "/settings");
assert.ok(setBn?.reply.includes("নিজের মাপ/দাম") && setBn.reply.includes("1 ক্লিকে"));

const savedEn = matchLocalHelpAnswer("Where do I find my saved work?", "en");
assert.equal(savedEn?.suggestedRoute, "/quotes");

const backupEn = matchLocalHelpAnswer("How do I backup my data or set a PIN lock?", "en");
assert.equal(backupEn?.suggestedRoute, "/account");
assert.ok(backupEn?.reply.includes("PIN") && backupEn.reply.includes("ZIP"));

// Founder accuracy: always Inan Mohammad, never hallucinated names
assert.ok(PRESSFORMA_KNOWLEDGE_PROMPT.includes("Inan Mohammad"));
assert.ok(ESTIMATOR_SYSTEM_PROMPT.includes("Inan Mohammad"));
assert.ok(ESTIMATOR_SYSTEM_PROMPT.includes("STRICT ENGLISH DIGITS RULE"));

for (const q of [
  "ei app er founder er nam ki",
  "PressForma এর প্রতিষ্ঠাতা কে?",
  "Who is the founder of PressForma?",
  "এই অ্যাপ কে বানিয়েছে?",
]) {
  const lang = detectPromptLang(q);
  const res = parsePromptBatchLocally(q);
  assert.equal(res.intent, "help", `Founder query should match help: ${q}`);
  assert.ok(res.reply.includes("Inan Mohammad"), `Founder reply must name Inan Mohammad (${lang}): ${q}`);
  assert.ok(!/ashik/i.test(res.reply), `Founder reply must never mention Ashikuzzaman: ${q}`);
}

// Strict English-digits-only enforcement across AI replies, offline guide & Cash Memo AI
const BN_DIGIT_RE = /[\u09E6-\u09EF]/;
assert.equal(toEnglishDigits("১০০০ পিস কার্ড ১২×১৮ ইঞ্চি, ৫০% ছাড়"), "1000 পিস কার্ড 12×18 ইঞ্চি, 50% ছাড়");

const batchWithBnDigits = sanitizeEstimateBatch({
  intent: "help",
  mode: "new",
  reply: "১. মোট ১২০০ পিস, ৪টি প্লেট ও ৩০ দিন মেয়াদ।",
  questions: ["আপনি কি ৫০০ পিস নাকি ১০০০ পিস চান?"],
  diagram: "none",
  suggestedRoute: "",
  items: [
    {
      supported: true,
      unsupportedReason: "",
      productType: "flat_print",
      productName: "লিফলেট ৪ কালার",
      dim1: 5.5,
      dim2: 8.5,
      dim3: null,
      unit: "in",
      qty: 1000,
      pages: null,
      calendarKind: null,
      sides: "single",
      colorsFront: 4,
      colorsBack: 0,
      paperNote: "১৫০ GSM আর্ট পেপার",
      gsm: 150,
      finishing: ["২ পাশ লেমিনেশন"],
      glueFlap: null,
      topFold: null,
      bottomOverlap: null,
      tuckFlap: null,
      autoLockBottom: null,
      uncertain: ["কমপক্ষে ১০০০ পিস"],
      confidence: "high",
    },
  ],
});
assert.ok(!BN_DIGIT_RE.test(batchWithBnDigits.reply), "AI reply must never contain Bengali digits");
assert.equal(batchWithBnDigits.reply, "1. মোট 1200 পিস, 4টি প্লেট ও 30 দিন মেয়াদ।");
assert.ok(!BN_DIGIT_RE.test(batchWithBnDigits.questions[0] ?? ""), "AI questions must never contain Bengali digits");
assert.equal(batchWithBnDigits.items[0]?.productName, "লিফলেট 4 কালার");
assert.equal(batchWithBnDigits.items[0]?.paperNote, "150 GSM আর্ট পেপার");
assert.equal(batchWithBnDigits.items[0]?.finishing[0], "2 পাশ লেমিনেশন");

const extracted = normalizeExtractedLines([
  { description: "১০০০ পিস ভিজিটিং কার্ড ৩০০ GSM", qty: "১০০০", unitPrice: "২.৫", lineTotal: "২৫০০" },
]);
assert.equal(extracted[0]?.description, "1000 পিস ভিজিটিং কার্ড 300 GSM");
assert.equal(extracted[0]?.qty, 1000);
assert.equal(extracted[0]?.unitPrice, 2.5);

// Verify offline Bangla replies never leak Bengali digits
for (const r of [bnRes, memo, bin, orders, lamBn, embossBn, dieBn, pasteBn, bindBn, calBn, plateBn, machBn, exBn, extraBn, termsBn, contactBn, homeBn, assistBn, digBn, laserBn, setBn]) {
  assert.ok(r && !BN_DIGIT_RE.test(r.reply), `Offline Bangla reply must not contain Bengali digits: ${r?.reply.slice(0, 60)}`);
}

console.log("appGuide knowledge tests ok");
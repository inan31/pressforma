import assert from "node:assert/strict";
import { matchLocalHelpAnswer, PRESSFORMA_KNOWLEDGE_PROMPT } from "../knowledge/appGuide";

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
assert.ok(bin?.reply.includes("৩০ দিন"));

const orders = matchLocalHelpAnswer("অর্ডারের খাতা ও কাজের ধাপগুলো কীভাবে কাজ করে?", "bn");
assert.equal(orders?.suggestedRoute, "/orders");
assert.ok(orders?.reply.includes("১৪টি") && orders.reply.includes("ডিজাইন"));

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
assert.ok(plateBn?.reply.includes("৪টি প্লেট") && plateBn.reply.includes("৮ প্লেট"));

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
]) {
  assert.ok(PRESSFORMA_KNOWLEDGE_PROMPT.includes(k), `Gemini knowledge prompt missing new topic: ${k}`);
}

console.log("appGuide knowledge tests ok");
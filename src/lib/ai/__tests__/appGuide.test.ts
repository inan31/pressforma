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

console.log("appGuide knowledge tests ok");
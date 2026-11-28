import assert from "node:assert/strict";
import {
  DEFAULT_FIREBASE_CONFIG,
  dataUrlToInlinePart,
  isFirebaseConfigured,
  loadFirebaseConfig,
} from "../../firebase";
import { normalizeExtractedLines, normalizePhone } from "@/lib/quotation/aiExtract";

const cfg = loadFirebaseConfig();
assert.ok(cfg !== null, "default Firebase config should be present");
assert.equal(cfg.projectId, "pressforma-ai");
assert.equal(cfg.appId, DEFAULT_FIREBASE_CONFIG.appId);
assert.equal(isFirebaseConfigured(), true);

assert.deepEqual(dataUrlToInlinePart("data:image/jpeg;base64,/9j/4AAQ=="), {
  type: "inlineData",
  inlineData: { mimeType: "image/jpeg", data: "/9j/4AAQ==" },
});
assert.equal(dataUrlToInlinePart("not-a-data-url"), null);

assert.deepEqual(
  normalizeExtractedLines([
    { description: "Visiting card 1000 pcs", qty: 1000, unitPrice: 350, lineTotal: 350 },
    { description: "Shopping bag", qty: 500, unitPrice: 12, lineTotal: 6000 },
  ]),
  [
    { description: "Visiting card 1000 pcs", qty: 1000, unitPrice: 0.35 },
    { description: "Shopping bag", qty: 500, unitPrice: 12 },
  ],
);

assert.equal(normalizePhone("+৮৮০১৮৫০-৮৮০০৮৩"), "01850880083");
assert.equal(normalizePhone("+88001850880083"), "01850880083");

console.log("firebase-config tests ok");
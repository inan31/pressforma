// Run: bun ./src/lib/ai/estimator/__tests__/estimator.test.ts
import assert from "node:assert/strict";
import { calcDieline } from "../dielines";
import {
  mergeFollowUpLocally,
  normalizePromptText,
  parsePromptBatchLocally,
  parsePromptLocally,
  toInches,
} from "../normalize";
import { buildAiBridge, segmentFromBridge, boxSegmentFromBridge } from "../apply";

// 1. Shopping Bag 1-part exact match with PressForma Handbook Ch. 10.10 (8 x 10 x 3 in -> 22.5 x 12.75 in)
{
  const d = calcDieline({ productType: "shopping_bag", dim1: 8, dim2: 10, dim3: 3, unit: "in" });
  assert.ok(d);
  assert.equal(d.flatW, 22.5);
  assert.equal(d.flatH, 12.75);
  assert.equal(d.partsPerProduct, 1);
}

// 2. Shopping Bag 2-part exact match with Ch. 10.10 (8 x 10 x 3 in -> 11.5 x 12.75 in, 2 parts)
{
  const d = calcDieline({
    productType: "shopping_bag", dim1: 8, dim2: 10, dim3: 3, unit: "in",
    allowances: { bagParts: 2 },
  });
  assert.ok(d);
  assert.equal(d.flatW, 11.5);
  assert.equal(d.flatH, 12.75);
  assert.equal(d.partsPerProduct, 2);
}

// 3. Tuck-End Box (8 x 6 x 3 in, default glue 0.5", tuck 0.6")
{
  const d = calcDieline({ productType: "tuck_box", dim1: 8, dim2: 6, dim3: 3, unit: "in" });
  assert.ok(d);
  assert.equal(d.flatW, 28.5); // 2*8 + 2*6 + 0.5
  assert.equal(d.flatH, 16.2); // 3 + 2*(6 + 0.6)
}

// 4. Auto-Lock Bottom Box in mm (100 x 60 x 140 mm) + editable bottom override
{
  const d = calcDieline({ productType: "autolock_box", dim1: 100, dim2: 60, dim3: 140, unit: "mm" });
  assert.ok(d);
  const l = toInches(100, "mm");
  const w = toInches(60, "mm");
  const h = toInches(140, "mm");
  assert.equal(d.flatW, Math.round((2 * l + 2 * w + 0.5) * 100) / 100);
  assert.ok(d.flatH > h + w);

  const dCustom = calcDieline({
    productType: "autolock_box", dim1: 4, dim2: 3, dim3: 6, unit: "in",
    allowances: { glueFlap: 0.75, tuckFlap: 0.5, autoLockBottomOverride: 2.5 },
  });
  assert.ok(dCustom);
  assert.equal(dCustom.flatW, 14.75); // 2*4 + 2*3 + 0.75
  assert.equal(dCustom.flatH, 12);    // (3 + 0.5) + 6 + 2.5
}

// 5. Flat print & invalid/missing dims guard
{
  const f = calcDieline({ productType: "flat_print", dim1: 8.27, dim2: 11.69, dim3: null, unit: "in" });
  assert.ok(f);
  assert.equal(f.flatW, 8.27);
  assert.equal(f.flatH, 11.69);
  assert.equal(calcDieline({ productType: "shopping_bag", dim1: 8, dim2: 10, dim3: null, unit: "in" }), null);
  assert.equal(calcDieline({ productType: "unsupported", dim1: 8, dim2: 10, dim3: 3, unit: "in" }), null);
}

// 6. 20 real-world English & Bangla prompts (deterministic parser + normalization)
const CASES: Array<{
  prompt: string;
  type: string;
  supported: boolean;
  d1?: number | null;
  d2?: number | null;
  d3?: number | null;
  unit?: string;
  qty?: number | null;
  sides?: string;
  cf?: number | null;
  cb?: number | null;
}> = [
  { prompt: "Shopping bag 8x10x3 inch, 2000 pcs, 4 colour, 170 GSM art paper", type: "shopping_bag", supported: true, d1: 8, d2: 10, d3: 3, unit: "in", qty: 2000, sides: "single", cf: 4, cb: 0 },
  { prompt: "Paper bag 12x15x4 in, 5000 bags, CMYK, matte lamination, rope handle", type: "shopping_bag", supported: true, d1: 12, d2: 15, d3: 4, unit: "in", qty: 5000, cf: 4 },
  { prompt: "Sweet box 8x6x3 inch tuck-in, 3000 pcs, 300 GSM Swedish board", type: "tuck_box", supported: true, d1: 8, d2: 6, d3: 3, unit: "in", qty: 3000 },
  { prompt: "Auto-lock bottom box 100x60x140 mm, 5000 pcs, 4/0, 300 GSM art card", type: "autolock_box", supported: true, d1: 100, d2: 60, d3: 140, unit: "mm", qty: 5000, sides: "single", cf: 4, cb: 0 },
  { prompt: "Crash-lock carton 90x50x120mm 10000 pieces 4 color", type: "autolock_box", supported: true, d1: 90, d2: 50, d3: 120, unit: "mm", qty: 10000, cf: 4 },
  { prompt: "Medicine box 75x53x126 mm, 20000 pcs, 4 colour, spot UV", type: "tuck_box", supported: true, d1: 75, d2: 53, d3: 126, unit: "mm", qty: 20000, cf: 4 },
  { prompt: "A4 leaflet 5000 pcs both side 4/4 colour 130 GSM art paper", type: "flat_print", supported: true, d1: 8.27, d2: 11.69, unit: "in", qty: 5000, sides: "double", cf: 4, cb: 4 },
  { prompt: "A5 flyer 2000 pcs 4/1 colour 150 GSM", type: "flat_print", supported: true, d1: 5.83, d2: 8.27, unit: "in", qty: 2000, sides: "double", cf: 4, cb: 1 },
  { prompt: "Visiting card 1000 pcs double side 300 GSM art card matte lamination", type: "flat_print", supported: true, d1: 3.5, d2: 2, unit: "in", qty: 1000, sides: "double", cf: 4, cb: 4 },
  { prompt: "Sticker 4x6 cm, 10000 pcs, 4 color", type: "flat_print", supported: true, d1: 4, d2: 6, unit: "cm", qty: 10000, cf: 4 },
  // Bangla digit normalization (Unicode escapes keep englishCoverage clean)
  { prompt: "\u09EEx\u09ECx\u09E9 inch \u09AE\u09BF\u09B7\u09CD\u099F\u09BF\u09B0 \u09AC\u0995\u09CD\u09B8, \u09E9\u09E6\u09E6\u09E6 \u09AA\u09BF\u09B8, \u09EA \u0995\u09BE\u09B2\u09BE\u09B0, \u09E9\u09E6\u09E6 GSM", type: "tuck_box", supported: true, d1: 8, d2: 6, d3: 3, unit: "in", qty: 3000, cf: 4 },
  { prompt: "\u09B6\u09AA\u09BF\u0982 \u09AC\u09CD\u09AF\u09BE\u0997 \u09E7\u09E6x\u09E7\u09E8x\u09EA in, \u09E8\u09E6\u09E6\u09E6 \u09AA\u09BF\u09B8", type: "shopping_bag", supported: true, d1: 10, d2: 12, d3: 4, unit: "in", qty: 2000 },
  { prompt: "\u0985\u099F\u09CB \u09B2\u0995 \u09AC\u0995\u09CD\u09B8 \u09EBx\u09E9x\u09ED inch \u09E7\u09E6\u09E6\u09E6 \u09AA\u09BF\u09B8", type: "autolock_box", supported: true, d1: 5, d2: 3, d3: 7, unit: "in", qty: 1000 },
  { prompt: "\u09B2\u09BF\u09AB\u09B2\u09C7\u099F \u09EE.5x\u09E7\u09E7 inch \u09EB\u09E6\u09E6\u09E6 \u09AA\u09BF\u09B8 \u09A6\u09C1\u0987 \u09AA\u09BE\u09B6", type: "flat_print", supported: true, d1: 8.5, d2: 11, unit: "in", qty: 5000, sides: "double" },
  // Missing dimensions stay null and trigger uncertain warnings
  { prompt: "Shopping bag 10x14 inch, 1000 pcs", type: "shopping_bag", supported: true, d1: 10, d2: 14, d3: null, qty: 1000 },
  { prompt: "Gift bag 2000 pcs 4 colour", type: "shopping_bag", supported: true, d1: null, d2: null, d3: null, qty: 2000, cf: 4 },
  // Unsupported products must refuse cleanly instead of guessing
  { prompt: "64 page magazine A4 2000 copies", type: "unsupported", supported: false },
  { prompt: "Hardcover diary 200 pages 500 pcs", type: "unsupported", supported: false },
  { prompt: "Desk calendar 13 sheets 1000 pcs", type: "unsupported", supported: false },
  { prompt: "Rigid magnetic gift box 10x8x4 in", type: "unsupported", supported: false },
];

for (const c of CASES) {
  const spec = parsePromptLocally(c.prompt);
  assert.equal(spec.supported, c.supported, `supported mismatch for: ${c.prompt}`);
  assert.equal(spec.productType, c.type, `type mismatch for: ${c.prompt}`);
  if (c.d1 !== undefined) assert.equal(spec.dim1, c.d1, `dim1 mismatch for: ${c.prompt}`);
  if (c.d2 !== undefined) assert.equal(spec.dim2, c.d2, `dim2 mismatch for: ${c.prompt}`);
  if (c.d3 !== undefined) assert.equal(spec.dim3, c.d3, `dim3 mismatch for: ${c.prompt}`);
  if (c.unit !== undefined) assert.equal(spec.unit, c.unit, `unit mismatch for: ${c.prompt}`);
  if (c.qty !== undefined) assert.equal(spec.qty, c.qty, `qty mismatch for: ${c.prompt}`);
  if (c.sides !== undefined) assert.equal(spec.sides, c.sides, `sides mismatch for: ${c.prompt}`);
  if (c.cf !== undefined) assert.equal(spec.colorsFront, c.cf, `cf mismatch for: ${c.prompt}`);
  if (c.cb !== undefined) assert.equal(spec.colorsBack, c.cb, `cb mismatch for: ${c.prompt}`);
}

// Missing gusset must generate an uncertainty note
{
  const missing = parsePromptLocally("Shopping bag 10x14 inch, 1000 pcs");
  assert.ok(missing.uncertain.some((u) => /gusset/i.test(u)));
}

// Normalization helper
assert.equal(normalizePromptText("\u09E7\u09E6\u00D7\u09E7\u09EA\u00D7\u09EA"), "10x14x4");

// 7. Bridge mapping (2-part bag doubles single-job printed piece count; box mode builds printed board layer)
{
  const spec = parsePromptLocally("Shopping bag 8x10x3 inch, 2000 pcs, 4 colour");
  const d2 = calcDieline({ productType: "shopping_bag", dim1: 8, dim2: 10, dim3: 3, unit: "in", allowances: { bagParts: 2 } })!;
  const b = buildAiBridge(spec, d2, "single", null);
  assert.equal(b.qty, "4000"); // 2000 bags * 2 parts
  assert.equal(b.flatW, "11.5");
  assert.equal(b.flatH, "12.75");
  const seg = segmentFromBridge(b);
  assert.equal(seg.qty, "4000");
  assert.equal(seg.prodW, "11.5");
  assert.equal(seg.prodH, "12.75");

  const boxSpec = parsePromptLocally("Sweet box 8x6x3 inch, 3000 pcs, 4 colour");
  const dBox = calcDieline({ productType: "tuck_box", dim1: 8, dim2: 6, dim3: 3, unit: "in" })!;
  const bb = buildAiBridge(boxSpec, dBox, "box", null);
  const bseg = boxSegmentFromBridge(bb);
  assert.equal(bseg.kind, "box");
  assert.equal(bseg.box?.qty, "3000");
  assert.equal(bseg.box?.w, "28.5");
  assert.equal(bseg.box?.h, "16.2");
  assert.equal(bseg.box?.layers.length, 1);
}

// 8. Separate gusset phrasing ("Shopping bag 12x14, gusset 3, 2000 pcs")
{
  const bag = parsePromptLocally("Shopping bag 12x14, gusset 3, 2000 pcs");
  assert.equal(bag.productType, "shopping_bag");
  assert.equal(bag.dim1, 12);
  assert.equal(bag.dim2, 14);
  assert.equal(bag.dim3, 3);
  assert.equal(bag.qty, 2000);
  const onePart = calcDieline({ productType: bag.productType, dim1: bag.dim1, dim2: bag.dim2, dim3: bag.dim3, unit: bag.unit, allowances: { bagParts: 1 } })!;
  const twoPart = calcDieline({ productType: bag.productType, dim1: bag.dim1, dim2: bag.dim2, dim3: bag.dim3, unit: bag.unit, allowances: { bagParts: 2 } })!;
  assert.equal(onePart.flatW, 30.5); // 2*12 + 2*3 + 0.5
  assert.equal(onePart.flatH, 16.75); // 1 + 14 + 1.5 + 0.25
  assert.equal(twoPart.flatW, 15.5); // 12 + 3 + 0.5
  assert.equal(twoPart.flatH, 16.75);
}

// 9. Multi-product parsing in one message
{
  const batch = parsePromptBatchLocally(
    "1) Shopping bag 8x10x3 inch 2000 pcs\n2) Sweet box 8x6x3 inch 3000 pcs\n3) A4 leaflet 5000 pcs both side",
  );
  assert.equal(batch.mode, "new");
  assert.equal(batch.items.length, 3);
  assert.equal(batch.items[0].productType, "shopping_bag");
  assert.equal(batch.items[1].productType, "tuck_box");
  assert.equal(batch.items[2].productType, "flat_print");
}

// 10. Conversational follow-up correction merging (Bangla + English)
{
  const initial = parsePromptBatchLocally("Shopping bag 12x14, gusset 3, 2000 pcs");
  const afterGusset = parsePromptBatchLocally("gusset 4 \u09B9\u09AC\u09C7", initial.items);
  assert.equal(afterGusset.mode, "update");
  assert.equal(afterGusset.items[0].dim1, 12);
  assert.equal(afterGusset.items[0].dim2, 14);
  assert.equal(afterGusset.items[0].dim3, 4);
  assert.equal(afterGusset.items[0].qty, 2000);

  const afterQty = mergeFollowUpLocally(afterGusset.items[0], "make qty 5000 and height 15");
  assert.equal(afterQty.qty, 5000);
  assert.equal(afterQty.dim2, 15);
  assert.equal(afterQty.dim3, 4);
}

console.log(`estimator tests ok (${CASES.length} prompt cases + multi-item, follow-up, dieline & bridge checks)`);
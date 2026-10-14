import { strict as assert } from "node:assert";
import { containSignature, linesOnPage } from "../pdfLayout";

const wide = containSignature(3000, 300);
assert.equal(wide.w, 110);
assert.equal(wide.h, 11);
const tall = containSignature(300, 3000);
assert.equal(tall.h, 44);
assert.equal(tall.w, 4.4);
assert.deepEqual(containSignature(0, 100), { w: 0, h: 0 });
assert.equal(linesOnPage(700, 780, 12, 14), 5);
assert.equal(linesOnPage(775, 780, 12, 14), 0);
console.log("Quotation PDF geometry tests passed");
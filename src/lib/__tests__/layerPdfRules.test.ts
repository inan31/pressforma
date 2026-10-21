import { computeSegment } from "../press/segment";
import { pickShopHeader } from "../shopHeader";
import { latinSafe } from "../quotation/pdfText";

function same(a: unknown, b: unknown) { if (a !== b) throw new Error(`Expected ${String(b)}, got ${String(a)}`); }

// Material part with an empty pasted layer still uses the sheet price: 556 sheets × 240.
const seg = { id: "m", kind: "material", name: "FOAM", qty: "10000", prodW: "9", prodH: "12", sheetW: "32", sheetH: "72", sheetPrice: "240", gap: "", extras: [], charges: [],
  layers: [{ id: "l", name: "", packPrice: "", packQty: "", sheetPrice: "", count: "" }] } as unknown as Parameters<typeof computeSegment>[0];
const c = computeSegment(seg).cost!;
same(c.totalSheets, 556); same(c.paper, 133440);

// PDF header: cash memo first, then profile, then email — never the PressForma brand.
same(pickShopHeader({ name: "Rahim Press", address: "A", phone: "1" }, { company: "X" }, "e@x").name, "Rahim Press");
same(pickShopHeader(null, { company: "X Press", phone: "2" }, "e@x").name, "X Press");
same(pickShopHeader({ name: "PressForma" }, null, "e@x").name, "e@x");

// No broken symbols in PDF text.
same(latinSafe("1000 ÷ 20 = 50 → 50 ÷ 4 = 13"), "1000 ÷ 20 = 50, 50 ÷ 4 = 13");
same(latinSafe("৳120 × 4"), "Tk 120 × 4");

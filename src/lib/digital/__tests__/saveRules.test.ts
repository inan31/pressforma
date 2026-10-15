import { digitalSaveNamed } from "../saveRules";
const eq = (a: unknown, b: unknown) => { if (a !== b) throw new Error(`Expected ${b}, got ${a}`); };
eq(digitalSaveNamed("", ""), false);
eq(digitalSaveNamed("  ", "  "), false);
eq(digitalSaveNamed("কার্ড", ""), true);
eq(digitalSaveNamed("", "রহিম"), true);
console.log("Explicit digital save naming passed");

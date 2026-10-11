// Single-side mixed fill: straight grid rows, then the leftover width strip filled
// with products turned the other way — the designer's paper-saving trick.
import assert from "node:assert/strict";
import { splitOptions } from "@/lib/press/engine";

const base = { sheetW: 26, sheetH: 36, machineW: 13, machineH: 18, gripper: 0.5, margin: 0, gap: 0 };

{
    // straight: 2×2 = 4 up; turned: 1×3 = 3 up; turned + straight strip: 3 + 1×2 = 5 up
    const opts = splitOptions({ ...base, prodW: 5, prodH: 8 });
    const mixed = opts.find((o) => o.strip);
    assert.ok(mixed);
    assert.deepEqual(mixed.strip, { cols: 1, rows: 2 });
    assert.equal(mixed.upsPerPiece, 5);
    // pure options must still exist unchanged
    const pure = opts.filter((o) => !o.strip);
    assert.equal(pure.some((o) => o.upsPerPiece === 4), true);
    assert.equal(pure.some((o) => o.upsPerPiece === 3), true);
}

{
    // straight cols 3 × 4 = 12 → leftover 0; turned 2×4 = 8 → leftover 0
    const opts = splitOptions({ ...base, prodW: 4, prodH: 6 });
    assert.equal(opts.every((o) => !o.strip), true);
}

{
    for (const [pw, ph] of [[5, 8], [4, 6], [3, 5], [6, 10]] as const) {
      const opts = splitOptions({ ...base, prodW: pw, prodH: ph });
      for (const o of opts.filter((x) => x.strip)) {
        const bestPureSamePiece = Math.max(...opts.filter((x) => !x.strip && x.pieceW === o.pieceW && x.pieceH === o.pieceH).map((x) => x.upsPerPiece));
        assert.ok(o.upsPerPiece > bestPureSamePiece);
      }
    }
}
console.log("pass mixed-fill rules");

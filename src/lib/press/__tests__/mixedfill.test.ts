// Single-side mixed fill: straight grid rows, then the leftover width strip filled
// with products turned the other way — the designer's paper-saving trick.
import { describe, expect, it } from "vitest";
import { splitOptions } from "@/lib/press/engine";

const base = { sheetW: 26, sheetH: 36, machineW: 13, machineH: 18, gripper: 0.5, margin: 0, gap: 0 };

describe("mixed fill cut options", () => {
  it("offers a strip option that beats both pure orientations", () => {
    // straight: 2×2 = 4 up; turned: 1×3 = 3 up; turned + straight strip: 3 + 1×2 = 5 up
    const opts = splitOptions({ ...base, prodW: 5, prodH: 8 });
    const mixed = opts.find((o) => o.strip);
    expect(mixed).toBeDefined();
    expect(mixed!.strip).toEqual({ cols: 1, rows: 2 });
    expect(mixed!.upsPerPiece).toBe(5);
    // pure options must still exist unchanged
    const pure = opts.filter((o) => !o.strip);
    expect(pure.some((o) => o.upsPerPiece === 4)).toBe(true);
    expect(pure.some((o) => o.upsPerPiece === 3)).toBe(true);
  });

  it("adds no strip when the leftover width fits nothing", () => {
    // straight cols 3 × 4 = 12 → leftover 0; turned 2×4 = 8 → leftover 0
    const opts = splitOptions({ ...base, prodW: 4, prodH: 6 });
    expect(opts.every((o) => !o.strip)).toBe(true);
  });

  it("never proposes a strip that is worse than a pure orientation on the same piece", () => {
    for (const [pw, ph] of [[5, 8], [4, 6], [3, 5], [6, 10]] as const) {
      const opts = splitOptions({ ...base, prodW: pw, prodH: ph });
      for (const o of opts.filter((x) => x.strip)) {
        const bestPureSamePiece = Math.max(...opts.filter((x) => !x.strip && x.pieceW === o.pieceW && x.pieceH === o.pieceH).map((x) => x.upsPerPiece));
        expect(o.upsPerPiece).toBeGreaterThan(bestPureSamePiece);
      }
    }
  });
});

import { describe, it, expect, beforeEach } from "bun:test";
import { PRESS_EXTRAS_KEY } from "@/lib/settings/pressExtras";
import { newSegment, normalizeSegment } from "@/lib/press/segment";
import { DEFAULT_KEYS } from "@/lib/defaults";

const mem: Record<string, string> = {};
beforeEach(() => {
  for (const k of Object.keys(mem)) delete mem[k];
  (globalThis as any).localStorage = { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = v; }, removeItem: (k: string) => { delete mem[k]; } };
});

describe("shop press extras", () => {
  it("new single job gets settings gripper 0.5", () => {
    mem[PRESS_EXTRAS_KEY] = JSON.stringify({ spare: "5", gripper: "0.5", margin: "", gap: "0.1" });
    const s = newSegment("x");
    expect(s.gripper).toBe("0.5");
    expect(s.gap).toBe("0.1");
    expect(s.margin).toBe("");
  });
  it("new gang and notebook get wastage 5", () => {
    mem[PRESS_EXTRAS_KEY] = JSON.stringify({ spare: "5", gripper: "0.5", margin: "", gap: "" });
    expect(newSegment("", undefined, "gang").gang?.spare).toBe("5");
    expect(newSegment("", undefined, "diary").diary?.spare).toBe("5");
  });
  it("saved work keeps its own values", () => {
    mem[PRESS_EXTRAS_KEY] = JSON.stringify({ spare: "5", gripper: "0.5", margin: "", gap: "" });
    const saved = { ...newSegment("", undefined, "gang"), gang: { spare: "" } } as any;
    expect(normalizeSegment(saved).gang?.spare).toBe("");
  });
  it("is part of admin starting settings", () => {
    expect(DEFAULT_KEYS).toContain(PRESS_EXTRAS_KEY);
  });
});

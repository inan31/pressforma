import { PRESS_EXTRAS_KEY } from "../settings/pressExtras";
import { newSegment, normalizeSegment } from "../press/segment";
import { DEFAULT_KEYS } from "../defaults";

function same(a: unknown, b: unknown) { if (a !== b) throw new Error(`Expected ${String(b)}, got ${String(a)}`); }
const mem: Record<string, string> = {};
(globalThis as any).localStorage = { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = v; }, removeItem: (k: string) => { delete mem[k]; } };
mem[PRESS_EXTRAS_KEY] = JSON.stringify({ spare: "5", gripper: "0.5", margin: "", gap: "0.1" });

// New single job gets the shop gripper/gap; empty margin stays empty.
const s = newSegment("x");
same(s.gripper, "0.5"); same(s.gap, "0.1"); same(s.margin, "");
// New gang and notebook get wastage 5.
same(newSegment("", undefined, "gang").gang?.spare, "5");
same(newSegment("", undefined, "diary").diary?.spare, "5");
// Saved work keeps its own value.
same(normalizeSegment({ ...newSegment("", undefined, "gang"), gang: { spare: "" } } as any).gang?.spare, "");
// Admin starting settings carry it.
same((DEFAULT_KEYS as readonly string[]).includes(PRESS_EXTRAS_KEY), true);
console.log("press extras tests passed");

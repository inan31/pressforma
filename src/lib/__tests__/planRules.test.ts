function expect(a: any) { return { toBe(b: unknown) { if (a !== b) throw new Error(`Expected ${b}, got ${a}`); }, toBeNull() { if (a !== null) throw new Error(`Expected null, got ${JSON.stringify(a)}`); }, toEqual(o: unknown) { if (JSON.stringify(a) !== JSON.stringify(o)) throw new Error(`Expected ${JSON.stringify(o)}, got ${JSON.stringify(a)}`); }, toMatchObject(o: Record<string, unknown>) { for (const k in o) if (a?.[k] !== o[k]) throw new Error(`Expected ${k}=${o[k]}, got ${a?.[k]}`); } }; }
function describe(_n: string, f: () => void) { f(); }
function it(n: string, f: () => void) { f(); console.log('pass', n); }
import { nextBinEmpty } from "@/lib/recycleRules";
import { marketAllowed } from "@/lib/recycleRules";
import { splitLinks } from "@/lib/linkify";

describe("recycle bin cycle starts from each member's own account day", () => {
  it("a brand new member sees 30 days", () => {
    const now = Date.parse("2026-10-28T10:00:00Z");
    expect(nextBinEmpty(new Date(now - 60000).toISOString(), now).daysLeft).toBe(30);
  });
  it("after 4 days the member sees 26", () => {
    const now = Date.parse("2026-10-28T10:00:00Z");
    expect(nextBinEmpty(new Date(now - 4 * 86400000).toISOString(), now).daysLeft).toBe(26);
  });
});

describe("links become tappable", () => {
  it("finds a WhatsApp group link and leaves the full stop outside", () => {
    const parts = splitLinks("গ্রুপে আসুন https://chat.whatsapp.com/AbC123.");
    expect(parts[1]).toEqual({ text: "https://chat.whatsapp.com/AbC123", href: "https://chat.whatsapp.com/AbC123" });
    expect(parts[2].text).toBe(".");
  });
  it("adds https to www links", () => {
    expect(splitLinks("www.pressforma.online")[0].href).toBe("https://www.pressforma.online");
  });
});


describe("market rates access", () => {
  it("main app plan alone cannot open market rates", () => { expect(marketAllowed(false, false, true)).toBe(false); });
  it("market package opens it", () => { expect(marketAllowed(false, true, true)).toBe(true); });
  it("paused account cannot open it", () => { expect(marketAllowed(false, true, false)).toBe(false); });
});

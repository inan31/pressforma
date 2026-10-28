import { describe, it, expect } from "vitest";
import { nextBinEmpty } from "@/lib/recycleRules";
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

import { marketAllowed } from "@/lib/recycleRules";
describe("market rates access", () => {
  it("main app plan alone cannot open market rates", () => { expect(marketAllowed(false, false, true)).toBe(false); });
  it("market package opens it", () => { expect(marketAllowed(false, true, true)).toBe(true); });
  it("paused account cannot open it", () => { expect(marketAllowed(false, true, false)).toBe(false); });
});

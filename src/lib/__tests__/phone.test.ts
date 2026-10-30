import { describe, expect, it } from "bun:test";
import { nationalDigits, toE164, phoneSearchKey, resendWait } from "../phone";

describe("phone helpers", () => {
  it("drops leading 0 for Bangladesh numbers", () => {
    expect(toE164("+880", "01850880083")).toBe("+8801850880083");
    expect(nationalDigits("01850 880083")).toBe("1850880083");
  });
  it("accepts a number pasted with its country code", () => {
    expect(toE164("+880", "+8801850880083")).toBe("+8801850880083");
  });
  it("search key matches 0-, +880- and plain forms", () => {
    const k = phoneSearchKey("01850880083");
    expect(phoneSearchKey("+880 1850-880083")).toBe(k);
    expect(phoneSearchKey("1850880083")).toBe(k);
  });
  it("resend waits 60 seconds", () => {
    expect(resendWait(0, 1000)).toBe(0);
    expect(resendWait(1_000, 31_000)).toBe(30);
    expect(resendWait(1_000, 61_000)).toBe(0);
  });
});

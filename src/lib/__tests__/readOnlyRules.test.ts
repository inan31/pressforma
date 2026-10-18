import { describe, it, expect } from "bun:test";
import { readOnlyAllowed, readOnlyGuarded } from "../readOnlyRules";
describe("paused member pages", () => {
  it("opens a saved cash memo", () => expect(readOnlyAllowed("/quotation", "?id=abc")).toBe(true));
  it("blocks a new cash memo", () => expect(readOnlyAllowed("/quotation", "")).toBe(false));
  it("blocks the job calculator", () => expect(readOnlyAllowed("/job", "?mode=single")).toBe(false));
  it("opens orders and staff books", () => { expect(readOnlyAllowed("/orders/x")).toBe(true); expect(readOnlyAllowed("/parties")).toBe(true); });
  it("guards notes against edits", () => expect(readOnlyGuarded("/notes/f1")).toBe(true));
});

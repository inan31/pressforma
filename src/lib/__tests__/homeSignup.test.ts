import { describe, it, expect } from "vitest";
import { normalizeSignupSwitch, signupOpen, normalizeHomeHero, HOME_HERO_DEFAULT } from "../sitePages/homeSignup";

describe("signup switch", () => {
  it("defaults to open for both", () => expect(normalizeSignupSwitch(null)).toEqual({ bd: true, intl: true }));
  it("closing abroad blocks non-BD countries only", () => {
    const sw = normalizeSignupSwitch({ intl: false });
    expect(signupOpen(sw, "BD")).toBe(true);
    expect(signupOpen(sw, "IN")).toBe(false);
  });
  it("closing Bangladesh blocks BD only", () => {
    const sw = normalizeSignupSwitch({ bd: false });
    expect(signupOpen(sw, "BD")).toBe(false);
    expect(signupOpen(sw, "US")).toBe(true);
  });
});

describe("home hero", () => {
  it("empty fields fall back", () => expect(normalizeHomeHero({ title_bn: "  " }).title_bn).toBe(HOME_HERO_DEFAULT.title_bn));
});

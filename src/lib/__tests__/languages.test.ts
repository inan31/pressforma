import { describe, it, expect } from "vitest";
import { countryLang, readyLangs, langInfo, baseLang } from "../languages";

describe("language registry", () => {
  it("only Bangla and English are offered until other languages are finished", () => {
    expect(readyLangs().map(l => l.code)).toEqual(["bn", "en"]);
  });
  it("country picks its language only when ready, else English", () => {
    expect(countryLang("Bangladesh")).toBe("bn");
    expect(countryLang("India")).toBe("en");
    expect(countryLang("Saudi Arabia")).toBe("en");
    expect(countryLang("Germany")).toBe("en");
    expect(countryLang("")).toBeNull();
  });
  it("unfinished language codes fall back to English", () => {
    expect(langInfo("ar").code).toBe("en");
    expect(baseLang("hi")).toBe("en");
    expect(baseLang("bn")).toBe("bn");
  });
});

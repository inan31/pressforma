// Run: bun ./src/lib/__tests__/numberInput.test.ts
import { cleanNumberDraft, numberFromDraft } from "../../components/ui/number-input";

const eq = (actual: unknown, expected: unknown, message: string) => {
  if (actual !== expected) throw new Error(`${message}: ${actual} !== ${expected}`);
};

eq(cleanNumberDraft(""), "", "the pack-size field can be cleared");
eq(numberFromDraft("", true), 0, "clearing does not immediately force 1");
eq(numberFromDraft("", true, 1), 1, "minimum pack size is restored only when committing");
eq(numberFromDraft("500", true, 1), 500, "500 sheets stays unchanged");
eq(cleanNumberDraft("9.", false), "9.", "an unfinished decimal stays visible");
eq(cleanNumberDraft("9.25", false), "9.25", "decimal prices are accepted");
eq(numberFromDraft("9.25"), 9.25, "decimal value is preserved");
eq(cleanNumberDraft("9.2.5", false), "9.25", "extra decimal points are removed");
eq(cleanNumberDraft("12.5", true), "125", "integer fields do not accept a decimal point");
eq(numberFromDraft("0", true, 1), 1, "zero pack size becomes one on commit");

console.log("number input draft rules ok");

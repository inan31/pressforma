// Run: bun ./src/lib/__tests__/accountLang.test.ts
import { accountLang } from "../accountLang";
const eq = (a: unknown, b: unknown, m: string) => { if (a !== b) throw new Error(`${m}: ${a} !== ${b}`); };
eq(accountLang("intl", false), null, "never auto-switches language by region");
eq(accountLang("bd", false), null, "Bangladesh region does not force Bangla");
eq(accountLang("intl", true), null, "own button choice is kept");
eq(accountLang(null, false), null, "no signup info keeps current language");
console.log("accountLang ok");

// Run: bun ./src/lib/__tests__/accountLang.test.ts
import { accountLang } from "../accountLang";
const eq = (a: unknown, b: unknown, m: string) => { if (a !== b) throw new Error(`${m}: ${a} !== ${b}`); };
eq(accountLang("intl", false), "en", "international member gets English");
eq(accountLang("bd", false), "bn", "Bangladesh member gets Bangla");
eq(accountLang("intl", true), null, "own button choice is kept");
eq(accountLang(null, false), null, "no signup info keeps current language");
console.log("accountLang ok");

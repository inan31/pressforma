// Run: bun ./src/lib/__tests__/socialLinks.test.ts
import { FACEBOOK_URL } from "../social";
const eq = (a: unknown, b: unknown, m: string) => { if (a !== b) throw new Error(`${m}: ${a} !== ${b}`); };
eq(FACEBOOK_URL, "https://www.facebook.com/pressforma.online", "footer Facebook button opens our own page");
console.log("socialLinks ok");

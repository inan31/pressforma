// Run: bun ./src/lib/__tests__/socialLinks.test.ts
import { FACEBOOK_URL, YOUTUBE_URL } from "../social";
const eq = (a: unknown, b: unknown, m: string) => { if (a !== b) throw new Error(`${m}: ${a} !== ${b}`); };
eq(FACEBOOK_URL, "https://www.facebook.com/pressforma.online", "footer Facebook button opens our own page");
eq(YOUTUBE_URL, "https://www.youtube.com/channel/UCRBK9_vI_P4qWcxJ4QFvzHg", "footer YouTube button opens our own channel");
console.log("socialLinks ok");

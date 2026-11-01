// Tutorial link rules (run: bun ./src/lib/__tests__/tutorials.test.ts).
import { youtubeId, placeFor, normalizeTutorials } from "../tutorials";
const eq = (a: unknown, b: unknown, m: string) => { if (a !== b) { console.error("FAIL", m, a, b); process.exit(1); } };
eq(youtubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "dQw4w9WgXcQ", "watch link");
eq(youtubeId("https://youtu.be/dQw4w9WgXcQ?t=3"), "dQw4w9WgXcQ", "short link");
eq(youtubeId("https://youtube.com/shorts/dQw4w9WgXcQ"), "dQw4w9WgXcQ", "shorts");
eq(youtubeId("https://example.com/x"), null, "bad link");
eq(placeFor("/job", "?mode=many"), "job-many", "job mode");
eq(placeFor("/job", ""), "job-single", "default job");
eq(placeFor("/", ""), null, "home has none");
eq(normalizeTutorials({ cutting: { videos: [{ url: "bad", title: "" }] } }).cutting.videos.length, 0, "drops bad");
console.log("tutorials ok");

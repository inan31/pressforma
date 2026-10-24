// Run with: bun run src/lib/__tests__/usage.test.ts
import { formatBytes, groupUsage } from "../usage";
const eq = (a: unknown, b: unknown, m: string) => { if (a !== b) throw new Error(`${m}: ${a} !== ${b}`); };
eq(formatBytes(0), "0 B", "zero");
eq(formatBytes(512), "512 B", "bytes");
eq(formatBytes(1536), "1.5 KB", "kb");
eq(formatBytes(5 * 1024 * 1024), "5 MB", "mb");
eq(formatBytes(1.5 * 1024 ** 3), "1.5 GB", "gb");
const g = groupUsage({ files: [{ bucket: "note-audio", count: 2, bytes: 100 }, { bucket: "note-images", count: 3, bytes: 300 }], rows: [{ table: "job_quotations", count: 4, bytes: 50 }, { table: "notes", count: 1, bytes: 10 }], trash_bytes: 0 });
eq(g.total, 460, "total");
eq(g.groups.find((x) => x.key === "audio")?.bytes, 100, "audio");
eq(g.groups.find((x) => x.key === "photos")?.count, 3, "photos count");
console.log("usage pass");
const video = groupUsage({ files: [{ bucket: 'work-videos', count: 1, bytes: 1024 }], rows: [], trash_bytes: 0 });
eq(video.groups.find(x => x.key === 'video')?.bytes, 1024, 'video bytes');
eq(video.groups.find(x => x.key === 'photos')?.bytes, 0, 'video not counted as photo');
eq(video.total, 1024, 'video included exactly once');
eq(groupUsage({ files: [], rows: [{ table: "quick_tasks", count: 2, bytes: 40 }], trash_bytes: 0 }).groups.find(x => x.key === "other")?.bytes, 40, "quick tasks counted");

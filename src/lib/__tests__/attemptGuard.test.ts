// Run: bun ./src/lib/__tests__/attemptGuard.test.ts
import { recordFail, lockLeft, clearFails, LOCK_MS } from "../attemptGuard";
const eq = (a: unknown, b: unknown, m: string) => { if (a !== b) throw new Error(`${m}: ${a} !== ${b}`); };
const mem = new Map<string, string>(); const s = { get: (k: string) => mem.get(k) ?? null, set: (k: string, v: string) => void mem.set(k, v) };
const t = 1_000_000;
for (let i = 0; i < 4; i++) eq(recordFail("login", t, s), 0, `fail ${i + 1} does not lock`);
eq(recordFail("login", t, s), LOCK_MS, "5th wrong try locks for 5 minutes");
eq(lockLeft("login", t + 60_000, s), LOCK_MS - 60_000, "lock counts down");
eq(lockLeft("login", t + LOCK_MS, s), 0, "free after 5 minutes");
eq(recordFail("login", t + LOCK_MS + 1, s), 0, "count restarts after lock");
clearFails("login", s); eq(lockLeft("login", t, s), 0, "successful login clears");
console.log("attemptGuard ok");

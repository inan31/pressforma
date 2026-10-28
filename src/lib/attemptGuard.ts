// Device-side brake for repeated failed tries (login, reset requests). Server auth limits stay the real guard.
export const MAX_TRIES = 5;
export const LOCK_MS = 5 * 60 * 1000;

type State = { fails: number; until: number };
type Store = { get(k: string): string | null; set(k: string, v: string): void };

const browser: Store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

const read = (s: Store, k: string): State => { try { return { fails: 0, until: 0, ...JSON.parse(s.get(`pf.guard.${k}`) || "{}") }; } catch { return { fails: 0, until: 0 }; } };
const write = (s: Store, k: string, v: State) => s.set(`pf.guard.${k}`, JSON.stringify(v));

/** Milliseconds left on the lock (0 = free to try). */
export function lockLeft(key: string, now = Date.now(), s: Store = browser) { return Math.max(0, read(s, key).until - now); }

/** Record a failure; the 5th failure starts a 5-minute lock. Returns ms locked (0 if not locked). */
export function recordFail(key: string, now = Date.now(), s: Store = browser) {
  const st = read(s, key);
  if (st.until && st.until <= now) { st.fails = 0; st.until = 0; }
  st.fails += 1;
  if (st.fails >= MAX_TRIES) { st.until = now + LOCK_MS; st.fails = 0; }
  write(s, key, st);
  return Math.max(0, st.until - now);
}

export function clearFails(key: string, s: Store = browser) { write(s, key, { fails: 0, until: 0 }); }

export const fmtWait = (ms: number) => { const t = Math.ceil(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };

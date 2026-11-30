// Work drafts (cash memo, job orders, magazine, settings…) live in this browser's storage.
// When a different account signs in on the same browser, wipe the previous account's local data
// so nobody ever sees someone else's drafts. Saved work in the cloud is untouched.
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;
const OWNER = "pf.deviceOwner.v1";
const KEEP = [/^sb-/, /^pf\.lang$/, /^pf\.theme$/, /^pf\.unit$/, /^pf\.device$/, /^pf\.deviceOwner\.v1$/, /^pf-guest-cred$/];

/** Returns true when another account's data was cleared. */
export function claimDevice(uid: string, s: Store = localStorage): boolean {
  const prev = s.getItem(OWNER);
  if (prev === uid) return false;
  let cleared = false;
  if (prev) {
    const keys: string[] = [];
    for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k && !KEEP.some((r) => r.test(k))) keys.push(k); }
    keys.forEach((k) => s.removeItem(k));
    cleared = keys.length > 0;
  }
  s.setItem(OWNER, uid);
  return cleared;
}

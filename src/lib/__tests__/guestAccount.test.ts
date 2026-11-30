import assert from "node:assert/strict";
import {
  formatGuestCopyText,
  GUEST_CRED_KEY,
  isGuestUser,
  readSavedGuestCred,
  saveGuestCred,
} from "../guestAccount";
import { claimDevice } from "../deviceOwner";
import { memberState } from "../memberState";
import { accessKind } from "../accessMessage";
import { accountEnabled } from "../adminRules";
import { matchLocalHelpAnswer } from "../ai/knowledge/appGuide";

function memStore(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get length() { return map.size; },
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => { map.set(k, v); },
    removeItem: (k: string) => { map.delete(k); },
  };
}

// 1. Active 30-day guest trial vs expired guest trial (never "paused"/"hold").
{
  const now = Date.parse("2026-11-30T12:00:00Z");
  const activeEnd = new Date(now + 30 * 86400_000).toISOString();
  const expiredEnd = new Date(now - 3600_000).toISOString();
  const holdReason = "Self registration — guest trial";

  assert.equal(memberState({ emailOk: true, status: "hold", holdReason, trialEnd: activeEnd }, now), "trial");
  assert.equal(accessKind({ status: "hold", hold_reason: holdReason, trial_ends_at: activeEnd }, now), "trial");
  assert.equal(accountEnabled("hold", false, null, activeEnd, now), true);

  assert.equal(memberState({ emailOk: true, status: "hold", holdReason, trialEnd: expiredEnd }, now), "trial_over");
  assert.equal(accessKind({ status: "hold", hold_reason: holdReason, trial_ends_at: expiredEnd }, now), "trial_over");
  assert.equal(accountEnabled("hold", false, null, expiredEnd, now), false);
}

// 2. Saves, reads, and formats copyable guest credentials.
{
  const store = memStore();
  const cred = {
    email: "guest-abc234@guest.pressforma.app",
    password: "Pf-TestPass99",
    createdAt: "2026-11-30T12:00:00Z",
    trialEndsAt: "2026-12-30T12:00:00Z",
  };
  saveGuestCred(cred, store);
  assert.deepEqual(readSavedGuestCred(store), cred);
  assert.ok(formatGuestCopyText(cred, false).includes(cred.email));
  assert.ok(formatGuestCopyText(cred, false).includes(cred.password));
  assert.ok(formatGuestCopyText(cred, true).includes("পাসওয়ার্ড"));
}

// 3. Preserves saved guest credentials across device account switches.
{
  const store = memStore({
    "pf.deviceOwner.v1": "old-user-id",
    "pf-guest-cred": JSON.stringify({ email: "guest-xyz789@guest.pressforma.app", password: "Pf-KeepMe123" }),
    "job-draft": "should-clear",
  });
  const cleared = claimDevice("new-user-id", store);
  assert.equal(cleared, true);
  assert.equal(store.getItem("job-draft"), null);
  assert.notEqual(store.getItem(GUEST_CRED_KEY), null);
}

// 4. Identifies guest accounts by metadata or guest email domain.
{
  assert.equal(isGuestUser({ app_metadata: { guest: true }, email: "any@example.com" } as never), true);
  assert.equal(isGuestUser({ app_metadata: {}, email: "guest-a1b2c3@guest.pressforma.app" } as never), true);
  assert.equal(isGuestUser({ app_metadata: {}, email: "member@example.com" } as never), false);
}

// 5. Teaches AI guide about open browsing and 1-click guest login without inventing Google login.
{
  const live30 = { trial: { bdDays: 30, bdHours: 0, intlDays: 30, intlHours: 0, loaded: true } };
  const en = matchLocalHelpAnswer("How does guest sign in work?", "en", undefined, live30);
  assert.ok(en?.reply.includes("1-Click"));
  assert.ok(en?.reply.includes("30 days"));
  assert.ok(!/Login with Google.*button/i.test(en?.reply ?? ""));

  const bn = matchLocalHelpAnswer("গেস্ট হিসেবে কিভাবে ঢুকব?", "bn", undefined, live30);
  assert.ok(bn?.reply.includes("১-ক্লিক গেস্ট"));
  assert.ok(bn?.reply.includes("30 দিন"));
}

console.log("guestAccount tests ok");
function expect(a: any) { return { toBe(b: unknown) { if (a !== b) throw new Error(`Expected ${b}, got ${a}`); }, toBeNull() { if (a !== null) throw new Error(`Expected null, got ${JSON.stringify(a)}`); }, toMatchObject(o: Record<string, unknown>) { for (const k in o) if (a?.[k] !== o[k]) throw new Error(`Expected ${k}=${o[k]}, got ${a?.[k]}`); } }; }
function describe(_n: string, f: () => void) { f(); }
function it(n: string, f: () => void) { f(); console.log('pass', n); }
import { reminderFor, normalizeReminders } from "../reminders";

const now = Date.parse("2026-10-27T06:00:00Z"); // 12:00 Dhaka
const day = 86400000;

describe("membership reminders", () => {
  it("trial just started shows trial_start", () => {
    expect(reminderFor({ status: "hold", hold_reason: "Self registration", trial_starts_at: new Date(now - day).toISOString(), trial_ends_at: new Date(now + 4 * day).toISOString() }, now)?.key).toBe("trial_start");
  });
  it("trial with 1 day left shows trial_soon", () => {
    expect(reminderFor({ status: "hold", hold_reason: "Self registration", trial_ends_at: new Date(now + 20 * 3600000).toISOString() }, now)?.key).toBe("trial_soon");
  });
  it("finished trial shows trial_over", () => {
    expect(reminderFor({ status: "hold", hold_reason: "Self registration", trial_ends_at: new Date(now - day).toISOString() }, now)?.key).toBe("trial_over");
  });
  it("subscription started today shows sub_start with total days", () => {
    const r = reminderFor({ status: "active", subscription_start: "2026-10-27", subscription_end: "2026-11-26" }, now);
    expect(r?.key).toBe("sub_start"); expect(r?.total).toBe(30);
  });
  it("subscription with 3 days left (warn 5) shows sub_soon", () => {
    expect(reminderFor({ status: "active", subscription_start: "2026-09-30", subscription_end: "2026-10-30" }, now, 5)).toMatchObject({ key: "sub_soon", days: 3 });
  });
  it("ended subscription shows sub_expired", () => {
    expect(reminderFor({ status: "active", subscription_start: "2026-09-01", subscription_end: "2026-10-20" }, now)?.key).toBe("sub_expired");
  });
  it("mid-subscription shows nothing", () => {
    expect(reminderFor({ status: "active", subscription_start: "2026-10-01", subscription_end: "2026-12-01" }, now)).toBeNull();
  });
  it("admin hold shows no reminder", () => {
    expect(reminderFor({ status: "hold", hold_reason: "Admin hold", trial_ends_at: new Date(now + 3 * day).toISOString() }, now)).toBeNull();
  });
  it("old info-page reminder wording is kept", () => {
    expect(normalizeReminders({}, { remind_soon: "পুরোনো লেখা" }).sub_soon).toBe("পুরোনো লেখা");
  });
});

describe("trial total days never shows 0", () => {
  it("uses days left when the trial start is unknown", () => {
    const now = Date.parse("2026-10-28T06:00:00Z");
    const r = reminderFor({ status: "hold", hold_reason: "Self registration", trial_ends_at: new Date(now + 3 * 86400000).toISOString() }, now);
    expect(r?.total).toBe(3);
  });
});

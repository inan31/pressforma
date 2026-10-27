// Member-facing access state for banners/notices. Mirrors account_is_active(): trial counts only while running.
export type AccessKind = 'trial' | 'trial_over' | 'expired' | 'hold' | 'pending' | 'ok';
export type AccessLike = { status: string; hold_reason?: string | null; subscription_end?: string | null; trial_ends_at?: string | null; trial_starts_at?: string | null; trial_grace?: boolean };

export function accessKind(a: AccessLike | null | undefined, now = Date.now()): AccessKind {
  if (!a) return 'ok';
  const today = new Date(now).toISOString().slice(0, 10);
  const paidOn = a.status === 'active' && (!a.subscription_end || a.subscription_end >= today);
  if (a.status === 'blocked') return 'hold';
  const selfReg = /^Self registration/i.test(a.hold_reason || '');
  if (a.status === 'hold' && !selfReg) return 'hold';
  if (paidOn) return 'ok';
  const tEnd = a.trial_ends_at ? Date.parse(a.trial_ends_at) : NaN;
  const tStart = a.trial_starts_at ? Date.parse(a.trial_starts_at) : NaN;
  if (Number.isFinite(tEnd) && tEnd > now && !(Number.isFinite(tStart) && tStart > now)) return 'trial';
  if (a.trial_grace) return 'ok';
  if (a.status === 'active' && a.subscription_end) return 'expired';
  if (Number.isFinite(tEnd) && tEnd <= now) return 'trial_over';
  return 'pending';
}

/** Dhaka-time "28/10/2026, 10:30 PM" for trial end. */
export function dhakaTime(iso: string) {
  return new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', day: '2-digit', month: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
}

export function accessText(kind: AccessKind, bn: boolean, trialEnd?: string | null): { title: string; body: string } | null {
  switch (kind) {
    case 'trial': return bn
      ? { title: 'আপনার ফ্রি ট্রায়াল চলছে', body: `ট্রায়াল শেষ হবে ${trialEnd ? dhakaTime(trialEnd) : ''}। এই সময়ে সব সুবিধা ব্যবহার করতে পারছেন। নিরবচ্ছিন্ন সেবার জন্য আগেই একটি প্ল্যান বেছে নিন।` }
      : { title: 'Your free trial is active', body: `Your trial ends on ${trialEnd ? dhakaTime(trialEnd) : ''}. You have full access until then. Choose a plan to continue without interruption.` };
    case 'trial_over': return bn
      ? { title: 'সেবা স্থগিত — ট্রায়ালের মেয়াদ শেষ', body: 'পুরোনো কাজ দেখা ও ডাউনলোড করা যাবে। নতুন কাজ চালু রাখতে একটি সাবস্ক্রিপশন প্ল্যান নিন।' }
      : { title: 'Service paused — trial ended', body: 'You can still view and download saved work. Subscribe to a plan to continue working.' };
    case 'expired': return bn
      ? { title: 'সেবা স্থগিত — সাবস্ক্রিপশনের মেয়াদ শেষ', body: 'পুরোনো কাজ দেখা ও ডাউনলোড করা যাবে। সেবা আবার চালু করতে আপনার প্ল্যান নবায়ন করুন।' }
      : { title: 'Service paused — subscription expired', body: 'You can still view and download saved work. Renew your plan to restore full access.' };
    case 'pending': return bn
      ? { title: 'অ্যাকাউন্ট এখনো চালু হয়নি', body: 'সাবস্ক্রিপশন সম্পন্ন হলে আপনার অ্যাকাউন্ট চালু হবে। প্ল্যান ও দাম দেখে নিন।' }
      : { title: 'Account not active yet', body: 'Your account activates once your subscription is complete. See plans and pricing.' };
    case 'hold': return bn
      ? { title: 'সেবা স্থগিত', body: 'পুরোনো কাজ দেখা ও ডাউনলোড করা যাবে, নতুন সেভ বন্ধ। চালু করতে যোগাযোগ করুন: +8801850880083' }
      : { title: 'Service on hold', body: 'You can view and download old work; new saving is off. Contact +8801850880083.' };
    default: return null;
  }
}


/** Who sees a notice in their own bell — same rule for admins (admins can read every row, but must not receive others' notices). */
export function noticeForMe(n: { audience?: string; target_ids?: string[]; starts_on?: string | null; ends_on?: string | null }, userId: string, a: { status?: string; subscription_end?: string | null } | null, today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" })): boolean {
  if (n.starts_on && n.starts_on > today) return false;
  if (n.ends_on && n.ends_on < today) return false;
  switch (n.audience ?? "all") {
    case "all": return true;
    case "selected": return (n.target_ids ?? []).includes(userId);
    case "hold": return a?.status === "hold";
    case "expired": return !!a?.subscription_end && a.subscription_end < today;
    default: return false;
  }
}


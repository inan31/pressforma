/** One account state per member — mirrors the `state` column of admin_members_list (keep both in sync). */
export type MemberState = 'admin' | 'unverified' | 'hold' | 'active' | 'soon' | 'trial' | 'expired' | 'trial_over' | 'new';

export const SELF_SIGNUP_REASON = 'Self registration';

export function memberState(m: { isAdmin?: boolean; emailOk: boolean; status?: string; holdReason?: string; trialEnd?: string | null; subEnd?: string | null }, now = Date.now()): MemberState {
  const today = new Date(now).toISOString().slice(0, 10);
  const plus7 = new Date(now + 7 * 86400000).toISOString().slice(0, 10);
  if (m.isAdmin) return 'admin';
  if (!m.emailOk) return 'unverified';
  if ((m.status === 'hold' || m.status === 'blocked') && !(m.holdReason ?? '').startsWith(SELF_SIGNUP_REASON)) return 'hold';
  if (m.status === 'active' && !m.subEnd) return 'active';
  if (m.status === 'active' && m.subEnd! > plus7) return 'active';
  if (m.status === 'active' && m.subEnd! >= today) return 'soon';
  if (m.trialEnd && Date.parse(m.trialEnd) > now) return 'trial';
  if (m.status === 'active') return 'expired';
  if (m.trialEnd) return 'trial_over';
  return 'new';
}

export const STATE_LABEL: Record<MemberState, string> = {
  admin: 'প্রশাসক', unverified: 'ইমেইল যাচাই বাকি', hold: 'হোল্ড', active: 'চালু', soon: '৭ দিনের মধ্যে শেষ',
  trial: 'ট্রায়াল চলছে', expired: 'মেয়াদ শেষ', trial_over: 'ট্রায়াল শেষ · টাকা বাকি', new: 'নতুন আবেদন · টাকা বাকি',
};
export const STATE_TONE: Record<MemberState, 'ok' | 'warn' | 'danger' | 'muted'> = {
  admin: 'ok', unverified: 'warn', hold: 'danger', active: 'ok', soon: 'warn', trial: 'ok', expired: 'danger', trial_over: 'danger', new: 'warn',
};
/** Filter buttons on the members page, in the order the owner reads them. */
export const MEMBER_FILTERS: [string, string][] = [
  ['all', 'সবাই'], ['new', 'নতুন আবেদন'], ['unverified', 'ইমেইল যাচাই বাকি'], ['trial', 'ট্রায়াল চলছে'], ['trial_over', 'ট্রায়াল শেষ'],
  ['active', 'চালু'], ['soon', '৭ দিনের মধ্যে শেষ'], ['expired', 'মেয়াদ শেষ'], ['hold', 'হোল্ড'], ['admins', 'প্রশাসক'],
];

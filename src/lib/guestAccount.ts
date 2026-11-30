import type { User } from "@supabase/supabase-js";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export const GUEST_CRED_KEY = "pf-guest-cred";
export const GUEST_FRESH_KEY = "pf-guest-just-created";

export type GuestCredential = {
  email: string;
  password: string;
  createdAt: string;
  trialEndsAt?: string | null;
};

export function isGuestUser(user: User | null | undefined): boolean {
  if (!user) return false;
  const meta = user.app_metadata as { guest?: boolean | string } | undefined;
  if (meta?.guest === true || meta?.guest === "true") return true;
  return typeof user.email === "string" && user.email.endsWith("@guest.pressforma.app");
}

export function readSavedGuestCred(store: Pick<Storage, "getItem"> = localStorage): GuestCredential | null {
  try {
    const raw = store.getItem(GUEST_CRED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GuestCredential>;
    if (typeof parsed.email === "string" && parsed.email && typeof parsed.password === "string" && parsed.password) {
      return {
        email: parsed.email,
        password: parsed.password,
        createdAt: typeof parsed.createdAt === "string" ? parsed.createdAt : new Date().toISOString(),
        trialEndsAt: parsed.trialEndsAt ?? null,
      };
    }
  } catch {
    /* ignore corrupt storage */
  }
  return null;
}

export function saveGuestCred(cred: GuestCredential, store: Pick<Storage, "setItem"> = localStorage) {
  try {
    store.setItem(GUEST_CRED_KEY, JSON.stringify(cred));
  } catch {
    /* storage unavailable */
  }
}

export function updateSavedGuestPassword(email: string, nextPassword: string) {
  const cur = readSavedGuestCred();
  if (cur && cur.email.toLowerCase() === email.toLowerCase()) {
    saveGuestCred({ ...cur, password: nextPassword });
  }
}

export function formatGuestCopyText(cred: Pick<GuestCredential, "email" | "password">, bn: boolean): string {
  return bn
    ? `PressForma গেস্ট লগইন\nইমেইল: ${cred.email}\nপাসওয়ার্ড: ${cred.password}`
    : `PressForma Guest Login\nEmail: ${cred.email}\nPassword: ${cred.password}`;
}

export async function createAndSignInGuest(): Promise<GuestCredential> {
  const { data, error } = await supabase.functions.invoke("guest-account", {
    method: "POST",
    body: {},
  });
  if (error) {
    let msg = error.message;
    if (error instanceof FunctionsHttpError) {
      try {
        const detail = await error.context.json();
        if (detail?.error) msg = String(detail.error);
      } catch {
        /* keep default */
      }
    }
    throw new Error(msg);
  }
  const payload = data as { email?: string; password?: string; trial_ends_at?: string | null } | null;
  if (!payload?.email || !payload?.password) {
    throw new Error("Invalid guest account response");
  }
  const cred: GuestCredential = {
    email: payload.email,
    password: payload.password,
    createdAt: new Date().toISOString(),
    trialEndsAt: payload.trial_ends_at ?? null,
  };
  saveGuestCred(cred);
  try {
    sessionStorage.setItem(GUEST_FRESH_KEY, "1");
  } catch {
    /* ignore */
  }
  const { error: signErr } = await supabase.auth.signInWithPassword({
    email: cred.email,
    password: cred.password,
  });
  if (signErr) throw new Error(signErr.message);
  return cred;
}

export async function signInSavedGuest(cred: GuestCredential): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({
    email: cred.email,
    password: cred.password,
  });
  if (error) throw new Error(error.message);
}
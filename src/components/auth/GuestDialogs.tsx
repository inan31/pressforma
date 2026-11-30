import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, Copy, KeyRound, Loader2, LogIn, Sparkles, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/lib/i18n";
import { dhakaTime } from "@/lib/accessMessage";
import {
  createAndSignInGuest,
  formatGuestCopyText,
  GUEST_FRESH_KEY,
  readSavedGuestCred,
  signInSavedGuest,
  type GuestCredential,
} from "@/lib/guestAccount";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function GuestCredentialsCard({
  cred,
  compact = false,
}: {
  cred: GuestCredential;
  compact?: boolean;
}) {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const [copied, setCopied] = useState<"email" | "pass" | "all" | null>(null);

  const doCopy = async (kind: "email" | "pass" | "all", value: string) => {
    const ok = await copyText(value);
    if (!ok) {
      toast.error(bn ? "কপি করা যায়নি" : "Could not copy");
      return;
    }
    setCopied(kind);
    toast.success(bn ? "কপি হয়েছে" : "Copied");
    window.setTimeout(() => setCopied((c) => (c === kind ? null : c)), 2000);
  };

  return (
    <div className="space-y-3 rounded-2xl border-2 border-primary/40 bg-primary/5 p-4 text-left">
      <div className="flex items-start gap-2.5">
        <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div className="min-w-0">
          <p className="font-bold text-foreground">
            {bn ? "আপনার গেস্ট লগইন তথ্য" : "Your guest login details"}
          </p>
          <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
            {bn
              ? "এগুলো কপি করে রেখে দিন—পরে এগুলো দিয়ে ঢুকে আগের সব কাজ দেখতে পারবেন।"
              : "Save these details — use them anytime later to sign back in and see your previous work."}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2">
          <div className="min-w-0">
            <span className="block text-[11px] font-semibold text-muted-foreground">{bn ? "ইমেইল" : "Email"}</span>
            <span className="block break-all font-mono text-sm font-bold text-foreground" data-no-tx>
              {cred.email}
            </span>
          </div>
          <Button type="button" size="sm" variant="outline" className="shrink-0" onClick={() => void doCopy("email", cred.email)}>
            {copied === "email" ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
            {bn ? "কপি" : "Copy"}
          </Button>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2">
          <div className="min-w-0">
            <span className="block text-[11px] font-semibold text-muted-foreground">{bn ? "পাসওয়ার্ড" : "Password"}</span>
            <span className="block break-all font-mono text-sm font-bold text-foreground" data-no-tx>
              {cred.password}
            </span>
          </div>
          <Button type="button" size="sm" variant="outline" className="shrink-0" onClick={() => void doCopy("pass", cred.password)}>
            {copied === "pass" ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
            {bn ? "কপি" : "Copy"}
          </Button>
        </div>
      </div>

      <Button type="button" className="w-full" onClick={() => void doCopy("all", formatGuestCopyText(cred, bn))}>
        {copied === "all" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        {bn ? "সব একসাথে কপি করুন" : "Copy email & password"}
      </Button>

      {!compact && cred.trialEndsAt && (
        <p className="text-center text-xs text-muted-foreground">
          {bn
            ? `ফ্রি ট্রায়াল চালু: ${dhakaTime(cred.trialEndsAt)} পর্যন্ত`
            : `Free trial active until ${dhakaTime(cred.trialEndsAt)}`}
        </p>
      )}
    </div>
  );
}

type GateContextValue = {
  requireAccount: (reason?: string) => Promise<boolean>;
  showGuestCredModal: (cred: GuestCredential) => void;
};

const GateCtx = createContext<GateContextValue>({
  requireAccount: async () => true,
  showGuestCredModal: () => {},
});

export function useRequireAccount() {
  return useContext(GateCtx);
}

export function GuestGateProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { lang } = useI18n();
  const bn = lang === "bn";
  const navigate = useNavigate();
  const location = useLocation();

  const [gateOpen, setGateOpen] = useState(false);
  const [reason, setReason] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState<"new" | "saved" | null>(null);
  const [credModal, setCredModal] = useState<GuestCredential | null>(null);
  const resolverRef = useRef<((ok: boolean) => void) | null>(null);
  const userRef = useRef(user);
  userRef.current = user;

  // If device switch reloaded right after guest creation, still show the saved credentials modal.
  useEffect(() => {
    try {
      if (sessionStorage.getItem(GUEST_FRESH_KEY) === "1") {
        sessionStorage.removeItem(GUEST_FRESH_KEY);
        const saved = readSavedGuestCred();
        if (saved) setCredModal(saved);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const settle = useCallback((ok: boolean) => {
    const fn = resolverRef.current;
    resolverRef.current = null;
    if (fn) fn(ok);
  }, []);

  const requireAccount = useCallback(
    (actionReason?: string): Promise<boolean> => {
      if (userRef.current) return Promise.resolve(true);
      setReason(actionReason);
      setGateOpen(true);
      return new Promise<boolean>((resolve) => {
        resolverRef.current = resolve;
      });
    },
    [],
  );

  const showGuestCredModal = useCallback((cred: GuestCredential) => {
    try {
      sessionStorage.removeItem(GUEST_FRESH_KEY);
    } catch {
      /* ignore */
    }
    setCredModal(cred);
  }, []);

  const saved = readSavedGuestCred();

  const startNewGuest = async () => {
    setBusy("new");
    try {
      const cred = await createAndSignInGuest();
      try {
        sessionStorage.removeItem(GUEST_FRESH_KEY);
      } catch {
        /* ignore */
      }
      setGateOpen(false);
      setCredModal(cred);
      toast.success(bn ? "গেস্ট পরিচয় তৈরি হয়েছে" : "Guest account created");
    } catch (e) {
      toast.error((e as Error).message || (bn ? "গেস্ট পরিচয় তৈরি করা যায়নি" : "Could not create guest account"));
    } finally {
      setBusy(null);
    }
  };

  const resumeSavedGuest = async () => {
    if (!saved) return;
    setBusy("saved");
    try {
      await signInSavedGuest(saved);
      setGateOpen(false);
      toast.success(bn ? "আগের গেস্ট পরিচয়ে ঢোকা হয়েছে" : "Signed back in as guest");
      settle(true);
    } catch {
      toast.error(bn ? "আগের গেস্ট লগইন কাজ করেনি, নতুন গেস্ট তৈরি করুন" : "Saved guest login did not work; create a new guest");
    } finally {
      setBusy(null);
    }
  };

  return (
    <GateCtx.Provider value={{ requireAccount, showGuestCredModal }}>
      {children}

      <Dialog
        open={gateOpen}
        onOpenChange={(v) => {
          setGateOpen(v);
          if (!v) settle(false);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-5 w-5 text-accent" />
              {bn ? "সেভ করতে গেস্ট বা অ্যাকাউন্ট লাগবে" : "Quick guest account to save"}
            </DialogTitle>
            <DialogDescription className="text-left leading-6">
              {reason
                ? reason
                : bn
                  ? "এক ক্লিকে নিজের আলাদা গেস্ট পরিচয় তৈরি করুন (ফ্রি ট্রায়ালসহ)। ইমেইল ও পাসওয়ার্ড কপি করে রাখলে পরেও ঢুকে আগের সব কাজ দেখতে পারবেন।"
                  : "Create your own separate guest account in one click (with a free trial). Copy the email and password to sign back in later and view all your saved work."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2.5 pt-1">
            {saved && (
              <Button type="button" size="lg" className="w-full" disabled={busy !== null} onClick={() => void resumeSavedGuest()}>
                {busy === "saved" ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4" />}
                {bn ? "আগের গেস্ট পরিচয়ে আবার ঢুকুন" : "Sign back in as previous guest"}
              </Button>
            )}
            <Button
              type="button"
              size="lg"
              variant={saved ? "outline" : "default"}
              className="w-full"
              disabled={busy !== null}
              onClick={() => void startNewGuest()}
            >
              {busy === "new" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {bn ? "এক ক্লিকে গেস্ট হিসেবে শুরু করুন" : "Start as Guest (1-Click)"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={busy !== null}
              onClick={() => {
                setGateOpen(false);
                settle(false);
                navigate("/signin", { state: { from: location.pathname + location.search + location.hash } });
              }}
            >
              <LogIn className="h-4 w-4" />
              {bn ? "আমার অ্যাকাউন্টে সাইন ইন" : "Sign in to my account"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!credModal}
        onOpenChange={(v) => {
          if (!v) {
            setCredModal(null);
            settle(true);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{bn ? "আপনার গেস্ট পরিচয় তৈরি হয়েছে" : "Your guest account is ready"}</DialogTitle>
            <DialogDescription>
              {bn
                ? "নিচের ইমেইল ও পাসওয়ার্ড কপি করে রাখুন—পরে এগুলো দিয়ে লগইন করে আগের সব কাজ দেখতে পারবেন। মাই অ্যাকাউন্ট পাতাতেও এগুলো দেখা যাবে।"
                : "Copy the email and password below to sign in anytime later and see all your saved work. You can also view them in My Account."}
            </DialogDescription>
          </DialogHeader>
          {credModal && <GuestCredentialsCard cred={credModal} />}
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => {
              setCredModal(null);
              settle(true);
            }}
          >
            {bn ? "কাজ চালিয়ে যান" : "Continue working"}
          </Button>
        </DialogContent>
      </Dialog>
    </GateCtx.Provider>
  );
}

/** Inline card shown on cloud-only sections (Saved work, Orders, Notes, Account, etc.) when signed out. */
export function GuestStartCard({
  titleBn,
  titleEn,
  descBn,
  descEn,
}: {
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
}) {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const navigate = useNavigate();
  const location = useLocation();
  const { showGuestCredModal } = useRequireAccount();
  const [busy, setBusy] = useState<"new" | "saved" | null>(null);
  const saved = readSavedGuestCred();

  const startNew = async () => {
    setBusy("new");
    try {
      const cred = await createAndSignInGuest();
      showGuestCredModal(cred);
      toast.success(bn ? "গেস্ট পরিচয় তৈরি হয়েছে" : "Guest account created");
    } catch (e) {
      toast.error((e as Error).message || (bn ? "গেস্ট পরিচয় তৈরি করা যায়নি" : "Could not create guest account"));
    } finally {
      setBusy(null);
    }
  };

  const resume = async () => {
    if (!saved) return;
    setBusy("saved");
    try {
      await signInSavedGuest(saved);
      toast.success(bn ? "আগের গেস্ট পরিচয়ে ঢোকা হয়েছে" : "Signed back in as guest");
    } catch {
      toast.error(bn ? "আগের গেস্ট লগইন কাজ করেনি, নতুন গেস্ট তৈরি করুন" : "Saved guest login did not work; create a new guest");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto my-10 max-w-md space-y-4 rounded-2xl border-2 border-primary/40 bg-card p-6 text-center shadow-sm">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
        <Sparkles className="h-6 w-6" />
      </span>
      <h1 className="text-xl font-bold">{bn ? titleBn : titleEn}</h1>
      <p className="text-sm leading-6 text-muted-foreground">{bn ? descBn : descEn}</p>
      <div className="space-y-2.5 pt-1">
        {saved && (
          <Button type="button" size="lg" className="w-full" disabled={busy !== null} onClick={() => void resume()}>
            {busy === "saved" ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4" />}
            {bn ? "আগের গেস্ট পরিচয়ে আবার ঢুকুন" : "Sign back in as previous guest"}
          </Button>
        )}
        <Button
          type="button"
          size="lg"
          variant={saved ? "outline" : "default"}
          className="w-full"
          disabled={busy !== null}
          onClick={() => void startNew()}
        >
          {busy === "new" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {bn ? "এক ক্লিকে গেস্ট হিসেবে শুরু করুন" : "Start as Guest (1-Click)"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={busy !== null}
          onClick={() => navigate("/signin", { state: { from: location.pathname + location.search + location.hash } })}
        >
          <LogIn className="h-4 w-4" />
          {bn ? "আমার অ্যাকাউন্টে সাইন ইন" : "Sign in to my account"}
        </Button>
      </div>
    </div>
  );
}
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Member changes their sign-in email; it only switches after the link sent to the new address is opened. */
export default function EmailChangeBox({ email, pending }: { email: string; pending?: string | null }) {
  const [open, setOpen] = useState(false);
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(pending || null);
  const send = async () => {
    const em = next.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { toast.error("সঠিক ইমেইল লিখুন"); return; }
    if (em === email.toLowerCase()) { toast.error("এটাই এখনকার ইমেইল"); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ email: em }, { emailRedirectTo: `${window.location.origin}/verified` });
    setBusy(false);
    if (error) { toast.error(/already|registered|exists/i.test(error.message) ? "এই ইমেইলে আগে থেকেই একটি অ্যাকাউন্ট আছে" : "ইমেইল বদলানো যায়নি, একটু পরে চেষ্টা করুন"); return; }
    setSent(em); setOpen(false); setNext("");
    toast.success("নতুন ইমেইলে যাচাইয়ের লিংক পাঠানো হয়েছে (Spam ফোল্ডারও দেখুন)", { duration: 9000 });
  };
  return (
    <div className="space-y-2">
      {!open && <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setOpen(true)}>ইমেইল বদলান</Button>}
      {sent && <p className="rounded-lg border-2 border-warning/50 bg-warning/10 px-3 py-2 text-sm font-semibold">নতুন ইমেইল <span className="break-all" data-no-tx>{sent}</span> — সেখানে পাঠানো লিংকে চাপলে বদলে যাবে। ততক্ষণ পুরোনো ইমেইলেই প্রবেশ করুন।</p>}
      {open && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-primary/40 bg-primary/5 p-3">
          <Input type="email" aria-label="নতুন ইমেইল" placeholder="নতুন ইমেইল" className="h-10 max-w-xs" value={next} onChange={e => setNext(e.target.value)} />
          <Button type="button" disabled={busy} onClick={send}>{busy ? "পাঠানো হচ্ছে…" : "যাচাইয়ের লিংক পাঠান"}</Button>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>বাতিল</Button>
        </div>
      )}
    </div>
  );
}

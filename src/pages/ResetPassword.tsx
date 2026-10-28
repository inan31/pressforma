// The reset link screen is English only for every member (BD and abroad).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { AuthResultCard } from '@/components/auth/AuthResultCard';

/** Works with both link styles (?code=… and #access_token…&type=recovery). */
export default function ResetPassword() {
  const [state, setState] = useState<'checking' | 'ready' | 'bad' | 'done'>('checking');
  const [pass, setPass] = useState(''), [confirm, setConfirm] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => {
    let done = false;
    const ok = () => { done = true; setState('ready'); };
    const { data } = supabase.auth.onAuthStateChange((e, s) => { if (e === 'PASSWORD_RECOVERY' || (s && e === 'SIGNED_IN')) ok(); });
    (async () => {
      const url = new URL(window.location.href);
      const err = url.searchParams.get('error_description') || new URLSearchParams(url.hash.slice(1)).get('error_description');
      if (err) { setState('bad'); return; }
      const code = url.searchParams.get('code');
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        window.history.replaceState(null, '', '/reset-password');
        if (!error) { ok(); return; }
      }
      // Give the auth client a moment to read a #token link.
      for (let i = 0; i < 15 && !done; i++) {
        const { data: s } = await supabase.auth.getSession();
        if (s.session) { ok(); return; }
        await new Promise((r) => setTimeout(r, 200));
      }
      if (!done) setState('bad');
    })();
    return () => data.subscription.unsubscribe();
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pass.length < 8) { toast.error('Use at least 8 characters for your new password'); return; }
    if (pass !== confirm) { toast.error('The new passwords do not match'); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pass });
    setBusy(false);
    if (error) { toast.error(/same|different/i.test(error.message) ? 'Choose a password different from your previous password' : 'The password could not be changed. Please request a new link.'); return; }
    await (supabase as any).rpc('log_password_change').then(() => {}, () => {});
    await supabase.auth.signOut();
    setState('done');
  }
  if (state === 'done') return <AuthResultCard ok intl
    bn={{ title: 'আপনার পাসওয়ার্ড বদলানো হয়েছে', text: 'নিরাপত্তার জন্য লগআউট করা হয়েছে। নতুন পাসওয়ার্ড দিয়ে লগইন করুন।' }}
    en={{ title: 'Your password has been changed successfully', text: 'For your security you have been signed out. Please sign in with your new password.' }}
    action={{ bn: 'লগইন করুন', en: 'Sign in', to: '/signin' }} />;
  return <main className="container max-w-md py-16 space-y-5" data-no-tx>
    <h1 className="text-2xl font-bold">Set a new password</h1>
    {state === 'checking' ? <p className="text-muted-foreground">Verifying link…</p>
      : state === 'ready' ? <form className="space-y-4" onSubmit={submit}>
        <label className="block space-y-1"><span className="text-sm">New password</span><Input required type="password" minLength={8} maxLength={128} autoComplete="new-password" value={pass} onChange={e => setPass(e.target.value)} /></label>
        <label className="block space-y-1"><span className="text-sm">Confirm new password</span><Input required type="password" minLength={8} maxLength={128} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} /></label>
        <Button className="w-full" disabled={busy}>Save password</Button>
      </form>
      : <><p>This link is old or invalid. Open the sign-in page and tap "Forgot password?" to get a new link.</p><Button asChild variant="outline"><Link to="/signin">Go to sign in</Link></Button></>}
  </main>;
}

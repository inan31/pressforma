import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { AuthResultCard } from '@/components/auth/AuthResultCard';

/** Works with both link styles (?code=… and #access_token…&type=recovery). */
export default function ResetPassword() {
  const navigate = useNavigate();
  const [state, setState] = useState<'checking' | 'ready' | 'bad' | 'done'>('checking');
  const [pass, setPass] = useState(''), [confirm, setConfirm] = useState(''), [busy, setBusy] = useState(false), [intl, setIntl] = useState(false);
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
    if (pass.length < 8) { toast.error('অন্তত ৮ অক্ষরের পাসওয়ার্ড দিন'); return; }
    if (pass !== confirm) { toast.error('দুই পাসওয়ার্ড মিলছে না'); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pass });
    setBusy(false);
    if (error) { toast.error(/same|different/i.test(error.message) ? 'আগের পাসওয়ার্ড থেকে আলাদা পাসওয়ার্ড দিন' : 'পাসওয়ার্ড বদলায়নি; নতুন লিংক নিন'); return; }
    await (supabase as any).rpc('log_password_change').then(() => {}, () => {});
    const { data: u } = await supabase.auth.getUser();
    setIntl(u.user?.user_metadata?.signup === 'intl');
    await supabase.auth.signOut();
    setState('done');
  }
  if (state === 'done') return <AuthResultCard ok intl={intl}
    bn={{ title: 'আপনার পাসওয়ার্ড বদলানো হয়েছে', text: 'নিরাপত্তার জন্য লগআউট করা হয়েছে। নতুন পাসওয়ার্ড দিয়ে লগইন করুন।' }}
    en={{ title: 'Your password has been changed successfully', text: 'For your security you have been signed out. Please sign in with your new password.' }}
    action={{ bn: 'লগইন করুন', en: 'Sign in', to: '/signin' }} />;
  return <main className="container max-w-md py-16 space-y-5">
    <h1 className="text-2xl font-bold">নতুন পাসওয়ার্ড দিন</h1>
    {state === 'checking' ? <p className="text-muted-foreground">লিংক যাচাই হচ্ছে…</p>
      : state === 'ready' ? <form className="space-y-4" onSubmit={submit}>
        <label className="block space-y-1"><span className="text-sm">নতুন পাসওয়ার্ড</span><Input required type="password" minLength={8} maxLength={128} autoComplete="new-password" value={pass} onChange={e => setPass(e.target.value)} /></label>
        <label className="block space-y-1"><span className="text-sm">আবার দিন</span><Input required type="password" minLength={8} maxLength={128} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} /></label>
        <Button className="w-full" disabled={busy}>পাসওয়ার্ড সেভ করুন</Button>
      </form>
      : <><p>লিংকটা পুরোনো বা ভুল। লগইন পাতা থেকে "পাসওয়ার্ড ভুলে গেছেন?" চেপে নতুন লিংক নিন।</p><Button asChild variant="outline"><Link to="/signin">লগইন পাতায় যান</Link></Button></>}
  </main>;
}

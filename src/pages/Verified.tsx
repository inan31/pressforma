import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AuthResultCard } from '@/components/auth/AuthResultCard';

/** Landing page after clicking the email-verification link. Signs out so the user logs in fresh. */
export default function Verified() {
  const [state, setState] = useState<'wait' | 'ok' | 'bad'>('wait');
  const [intl, setIntl] = useState(false);
  useEffect(() => {
    (async () => {
      const url = new URL(window.location.href);
      const err = url.searchParams.get('error_description') || new URLSearchParams(url.hash.slice(1)).get('error_description');
      if (err) { setState('bad'); return; }
      const code = url.searchParams.get('code');
      if (code) await supabase.auth.exchangeCodeForSession(code).catch(() => null);
      let user = null;
      for (let i = 0; i < 15 && !user; i++) {
        user = (await supabase.auth.getSession()).data.session?.user ?? null;
        if (!user) await new Promise(r => setTimeout(r, 200));
      }
      window.history.replaceState(null, '', '/verified');
      if (!user) { setState(code || url.hash ? 'bad' : 'ok'); return; }
      setIntl(user.user_metadata?.signup === 'intl');
      await supabase.auth.signOut();
      setState('ok');
    })();
  }, []);
  if (state === 'wait') return <main className="py-24 text-center text-muted-foreground" data-no-tx>যাচাই হচ্ছে… / Verifying…</main>;
  return state === 'ok'
    ? <AuthResultCard ok intl={intl}
        bn={{ title: 'আপনার ইমেইল যাচাই সম্পন্ন হয়েছে', text: 'এখন ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।' }}
        en={{ title: 'Your email has been verified successfully', text: 'You can now sign in with your email and password.' }}
        action={{ bn: 'লগইন করুন', en: 'Sign in', to: '/signin' }} />
    : <AuthResultCard ok={false}
        bn={{ title: 'লিংকটি আর কাজ করছে না', text: 'লিংকের মেয়াদ শেষ বা আগেই ব্যবহার হয়েছে। লগইন করে "আবার পাঠান" চাপুন; আগে যাচাই হয়ে থাকলে সরাসরি লগইন করুন।' }}
        en={{ title: 'This link is no longer valid', text: 'The link has expired or was already used. Sign in and tap "Resend"; if already verified, just sign in.' }}
        action={{ bn: 'লগইন করুন', en: 'Sign in', to: '/signin' }} />;
}

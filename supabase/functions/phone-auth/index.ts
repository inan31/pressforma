import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';

// Mobile-number sign-in and SMS code actions. Emails never leave the server.
// SMS sending stays off until an SMS provider is connected (SMS_PROVIDER secret).
const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('login'), phone: z.string().min(6).max(30), password: z.string().min(1).max(200) }),
  z.object({ action: z.enum(['send_code', 'verify_code', 'reset_password']), phone: z.string().min(6).max(30), purpose: z.enum(['reset', 'verify', 'signup']).optional(), code: z.string().max(10).optional(), password: z.string().max(200).optional() }),
]);
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const key = (raw: string) => { const n = raw.replace(/\D/g, ''); return n.length >= 7 ? n.slice(-10) : ''; };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const p = Body.safeParse(await req.json());
    if (!p.success) return json({ error: 'bad' }, 400);
    const k = key(p.data.phone);
    if (!k) return json({ error: 'bad_phone' }, 400);
    if (p.data.action !== 'login') {
      if (!Deno.env.get('SMS_PROVIDER')) return json({ error: 'sms_not_ready' });
      return json({ error: 'sms_not_ready' });
    }
    const url = Deno.env.get('SUPABASE_URL')!, anon = Deno.env.get('SUPABASE_ANON_KEY')!, svc = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const db = createClient(url, svc, { auth: { persistSession: false } });
    const { data: emails } = await db.rpc('login_emails_for_phone', { p_key: k });
    const list = (emails as string[] | null) ?? [];
    for (const email of list) {
      const a = createClient(url, anon, { auth: { persistSession: false } });
      const { data, error } = await a.auth.signInWithPassword({ email, password: p.data.password });
      if (!error && data.session) return json({ session: { access_token: data.session.access_token, refresh_token: data.session.refresh_token } });
      if (error && /confirm/i.test(error.message)) return json({ error: 'unconfirmed' });
    }
    return json({ error: 'wrong' });
  } catch {
    return json({ error: 'server' }, 500);
  }
});

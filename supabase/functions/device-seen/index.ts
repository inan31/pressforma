import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';

const Body = z.object({ device_id: z.string().min(1).max(100) });
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

// Records the caller's current IP on their own device row (security info shown to admins).
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const header = req.headers.get('Authorization');
    if (!header?.startsWith('Bearer ')) return json({ error: 'auth' }, 401);
    const url = Deno.env.get('SUPABASE_URL')!, anon = Deno.env.get('SUPABASE_ANON_KEY')!, key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const auth = createClient(url, anon, { global: { headers: { Authorization: header } }, auth: { persistSession: false } });
    const { data: { user } } = await auth.auth.getUser();
    if (!user) return json({ error: 'auth' }, 401);
    const p = Body.safeParse(await req.json());
    if (!p.success) return json({ error: 'bad' }, 400);
    const ip = (req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || '').split(',')[0].trim().slice(0, 64);
    const place = [req.headers.get('cf-ipcity'), req.headers.get('cf-ipcountry') || req.headers.get('x-country')].filter(Boolean).join(', ').slice(0, 120);
    const db = createClient(url, key, { auth: { persistSession: false } });
    await db.from('user_devices').update({ last_ip: ip, last_place: place }).eq('user_id', user.id).eq('device_id', p.data.device_id);
    return json({ ok: true });
  } catch {
    return json({ error: 'fail' }, 500);
  }
});

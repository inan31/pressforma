import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';

// Mobile-number sign-in and SMS code actions. Emails never leave the server.
// SMS goes only to Bangladeshi numbers (24BulkSMSBD); other countries get sms_not_ready (use email).
const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('channels') }),
  z.object({ action: z.literal('login'), phone: z.string().min(6).max(30), password: z.string().min(1).max(200) }),
  z.object({ action: z.literal('claim_signup'), phone: z.string().min(6).max(30), user_id: z.string().uuid() }),
  z.object({ action: z.enum(['send_code', 'verify_code', 'reset_password']), phone: z.string().min(6).max(30), purpose: z.enum(['reset', 'verify', 'signup', 'change_old', 'change_new']).optional(), channel: z.enum(['sms', 'whatsapp', 'call']).optional(), code: z.string().max(10).optional(), password: z.string().max(200).optional() }),
]);
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const key = (raw: string) => { const n = raw.replace(/\D/g, ''); return n.length >= 7 ? n.slice(-10) : ''; };
// Bangladeshi mobile → local 01XXXXXXXXX, else null.
const bdLocal = (raw: string) => {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('880')) d = d.slice(3);
  if (d.length === 10 && d.startsWith('1')) d = '0' + d;
  return /^01[3-9]\d{8}$/.test(d) ? d : null;
};
const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).map(b => b.toString(16).padStart(2, '0')).join('');
const MIN = 60_000;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    if (new URL(req.url).searchParams.get('action') === 'voice-webhook') {
      // Telnyx call events: on answer, read the code twice slowly, then hang up.
      const ev = await req.json().catch(() => null);
      const type = ev?.data?.event_type, pl = ev?.data?.payload ?? {};
      const id = String(pl.call_control_id ?? ''), vKey = Deno.env.get('TELNYX_API_KEY');
      const act = (a: string, b: unknown = {}) => fetch(`https://api.telnyx.com/v2/calls/${encodeURIComponent(id)}/actions/${a}`, { method: 'POST', headers: { Authorization: `Bearer ${vKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
      if (id && vKey && type === 'call.answered') {
        let c = ''; try { c = atob(String(pl.client_state ?? '')); } catch { /* ignore */ }
        if (/^\d{6}$/.test(c)) {
          const d = c.split('').join(', ');
          await act('speak', { payload: `Hello. Your PressForma code is: ${d}. Again, your code is: ${d}. Goodbye.`, voice: 'female', language: 'en-US' });
        } else await act('hangup');
      } else if (id && vKey && type === 'call.speak.ended') await act('hangup');
      return json({ ok: true });
    }
    const p = Body.safeParse(await req.json());
    if (!p.success) return json({ error: 'bad' }, 400);
    const waFrom = Deno.env.get('TELNYX_WA_FROM'), waTpl = Deno.env.get('TELNYX_WA_TEMPLATE');
    // Tells the code box whether the WhatsApp button may show (only once the WhatsApp number and approved template are set).
    if (p.data.action === 'channels') return json({ whatsapp: !!(waFrom && waTpl && Deno.env.get('TELNYX_API_KEY')), call: !!(Deno.env.get('TELNYX_API_KEY') && Deno.env.get('TELNYX_FROM_NUMBER')) });
    const k = key(p.data.phone);
    if (!k) return json({ error: 'bad_phone' }, 400);
    const url = Deno.env.get('SUPABASE_URL')!, anon = Deno.env.get('SUPABASE_ANON_KEY')!, svc = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const db = createClient(url, svc, { auth: { persistSession: false } });

    if (p.data.action === 'login') {
      const { data: emails } = await db.rpc('login_emails_for_phone', { p_key: k });
      for (const email of (emails as string[] | null) ?? []) {
        const a = createClient(url, anon, { auth: { persistSession: false } });
        const { data, error } = await a.auth.signInWithPassword({ email, password: p.data.password });
        if (!error && data.session) return json({ session: { access_token: data.session.access_token, refresh_token: data.session.refresh_token } });
        if (error && /confirm/i.test(error.message)) return json({ error: 'unconfirmed' });
      }
      return json({ error: 'wrong' });
    }

    // Bangladesh → 24BulkSMSBD; every other country → Telnyx.
    const local = bdLocal(p.data.phone);
    const custId = Deno.env.get('BULKSMS_CUSTOMER_ID'), apiKey = Deno.env.get('BULKSMS_API_KEY');
    const tKey = Deno.env.get('TELNYX_API_KEY'), tFrom = Deno.env.get('TELNYX_FROM_NUMBER');
    const intlTo = '+' + p.data.phone.replace(/\D/g, '');
    if (local ? (!custId || !apiKey) : (!tKey || !tFrom || !/^\+[1-9]\d{7,14}$/.test(intlTo))) return json({ error: 'sms_not_ready' });
    const purpose = ('purpose' in p.data ? p.data.purpose : undefined) ?? 'verify';
    const ip = (req.headers.get('x-forwarded-for') ?? req.headers.get('cf-connecting-ip') ?? req.headers.get('x-real-ip') ?? '').split(',')[0].trim();

    if (p.data.action === 'claim_signup') {
      const uid = p.data.user_id;
      const { data: prof } = await db.from('profiles').select('id, phone, created_at, phone_verified_at').eq('id', uid).maybeSingle();
      if (!prof || prof.phone_verified_at || key(prof.phone ?? '') !== k || Date.now() - new Date(prof.created_at).getTime() > 15 * MIN) return json({ error: 'no' });
      const { data: otp } = await db.from('phone_otps').select('id, verified_at').eq('phone_key', k).eq('purpose', 'signup').is('used_at', null).not('verified_at', 'is', null).order('created_at', { ascending: false }).limit(1).maybeSingle();
      if (!otp || Date.now() - new Date(otp.verified_at).getTime() > 15 * MIN) return json({ error: 'no' });
      await db.from('profiles').update({ phone_verified_at: new Date().toISOString() }).eq('id', uid);
      // Mobile code proves the person; email confirmation becomes optional so they can sign in right away.
      await db.auth.admin.updateUserById(uid, { email_confirm: true });
      await db.from('phone_otps').update({ used_at: new Date().toISOString() }).eq('id', otp.id);
      return json({ ok: true });
    }
    if (p.data.action === 'send_code') {
      const since = new Date(Date.now() - 24 * 60 * MIN).toISOString();
      const { data: recent } = await db.from('phone_otps').select('created_at').eq('phone_key', k).gte('created_at', since).order('created_at', { ascending: false });
      if (recent?.[0] && Date.now() - new Date(recent[0].created_at).getTime() < MIN) return json({ error: 'wait' });
      if ((recent?.length ?? 0) >= 5) return json({ error: 'limit' });
      if (ip) { const { count } = await db.from('phone_otps').select('id', { count: 'exact', head: true }).eq('ip', ip).gte('created_at', since); if ((count ?? 0) >= 15) return json({ error: 'limit' }); }
      if (!local) {
        // International SMS costs real money: cap per IP and app-wide per day (admin-editable via site_pages 'sms-limits').
        if (!ip) return json({ error: 'intl_limit' });
        const { count: ipIntl } = await db.from('phone_otps').select('id', { count: 'exact', head: true }).eq('provider', 'intl').eq('ip', ip).gte('created_at', since);
        if ((ipIntl ?? 0) >= 3) return json({ error: 'intl_limit' });
        const { data: lim } = await db.from('site_pages').select('data').eq('slug', 'sms-limits').maybeSingle();
        const cap = Math.max(0, parseInt(String((lim?.data as Record<string, unknown> | null)?.intl_daily ?? '30'), 10) || 0);
        const { count: allIntl } = await db.from('phone_otps').select('id', { count: 'exact', head: true }).eq('provider', 'intl').gte('created_at', since);
        if ((allIntl ?? 0) >= cap) return json({ error: 'intl_limit' });
      }
      if (purpose === 'verify') {
        const { data: u } = await createClient(url, anon, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } }).auth.getUser();
        if (!u?.user) return json({ error: 'wrong' });
        const { data: me } = await db.from('profiles').select('phone').eq('id', u.user.id).maybeSingle();
        if (key(me?.phone ?? '') !== k) return json({ error: 'not_profile_phone' });
        const { data: other } = await db.from('profiles').select('id, phone').not('phone_verified_at', 'is', null).neq('id', u.user.id);
        if ((other ?? []).some(r => key(r.phone ?? '') === k)) return json({ error: 'used' });
      }
      if (purpose === 'change_old' || purpose === 'change_new') {
        const { data: u } = await createClient(url, anon, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } }).auth.getUser();
        if (!u?.user) return json({ error: 'wrong' });
        const { data: me } = await db.from('profiles').select('phone').eq('id', u.user.id).maybeSingle();
        if (purpose === 'change_old' && key(me?.phone ?? '') !== k) return json({ error: 'not_profile_phone' });
        if (purpose === 'change_new') {
          if (key(me?.phone ?? '') === k) return json({ error: 'same_phone' });
          const { data: other } = await db.from('profiles').select('id, phone, phones').neq('id', u.user.id);
          if ((other ?? []).some(r => key(r.phone ?? '') === k || (Array.isArray(r.phones) ? r.phones : []).some((x: { number?: string }) => key(String(x?.number ?? '')) === k))) return json({ error: 'used' });
        }
      }
      if (purpose === 'signup') {
        const { data: used } = await db.from('profiles').select('id, phone, phones').not('phone_verified_at', 'is', null);
        if ((used ?? []).some(r => key(r.phone ?? '') === k)) return json({ error: 'used' });
      }
      const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
      const text = local ? `Your PressForma OTP code is: ${code}. Valid for 5 minutes. Do not share. pressforma.online` : `PressForma code: ${code}. Valid 5 minutes. Do not share.`;
      const wa = !local && 'channel' in p.data && p.data.channel === 'whatsapp';
      const call = !local && 'channel' in p.data && p.data.channel === 'call';
      if (call) {
        // Telnyx Voice API call; the webhook speaks the code (carried in client_state) when answered.
        const appId = Deno.env.get('TELNYX_VOICE_APP_ID') || '3083451572424803770';
        const r = await fetch('https://api.telnyx.com/v2/calls', { method: 'POST', headers: { Authorization: `Bearer ${tKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ connection_id: appId, to: intlTo, from: tFrom, client_state: btoa(code), timeout_secs: 40 }) });
        const t = await r.text();
        let reason = '', mid = '';
        try { const j = JSON.parse(t); reason = String(j?.errors?.[0]?.code ?? ''); mid = String(j?.data?.call_control_id ?? ''); } catch { /* ignore */ }
        await db.from('sms_log').insert({ dial: intlTo.slice(0, 4), provider: 'telnyx-call', ok: r.ok, http_status: r.status, reason, detail: r.ok ? '' : t.slice(0, 400), message_id: mid });
        if (!r.ok) { console.error('call failed', r.status, t.slice(0, 400)); return json({ error: 'call_failed', reason }); }
      } else if (wa) {
        if (!waFrom || !waTpl) return json({ error: 'wa_not_ready' });
        // Meta authentication template: body {{1}} = code, plus the copy-code button carrying the same code.
        const lang = Deno.env.get('TELNYX_WA_LANG') || 'en_US';
        const r = await fetch('https://api.telnyx.com/v2/messages/whatsapp', { method: 'POST', headers: { Authorization: `Bearer ${tKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: waFrom, to: intlTo, whatsapp_message: { type: 'template', template: { name: waTpl, language: { policy: 'deterministic', code: lang }, components: [{ type: 'body', parameters: [{ type: 'text', text: code }] }, { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: code }] }] } } }) });
        const t = await r.text();
        let reason = '', mid = '';
        try { const j = JSON.parse(t); reason = String(j?.errors?.[0]?.code ?? ''); mid = String(j?.data?.id ?? ''); } catch { /* ignore */ }
        await db.from('sms_log').insert({ dial: intlTo.slice(0, 4), provider: 'telnyx-wa', ok: r.ok, http_status: r.status, reason, detail: r.ok ? '' : t.slice(0, 400), message_id: mid });
        if (!r.ok) { console.error('whatsapp failed', r.status, t.slice(0, 400)); return json({ error: 'wa_failed', reason }); }
      } else if (local) {
        const form = new URLSearchParams({ customer_id: custId!, api_key: apiKey!, message: text, mobile_no: local });
        const r = await fetch('https://www.24bulksmsbd.com/api/smsSendApi', { method: 'POST', body: form });
        const txt = await r.text();
        if (!r.ok || !/success/i.test(txt)) { console.error('sms failed', txt.slice(0, 200)); return json({ error: 'send_failed' }); }
      } else {
        const tH = { Authorization: `Bearer ${tKey}`, 'Content-Type': 'application/json' };
        const tx = (body: Record<string, string>) => fetch('https://api.telnyx.com/v2/messages', { method: 'POST', headers: tH, body: JSON.stringify({ ...body, to: intlTo, text }) });
        const dial = intlTo.slice(0, 4);
        let r = await tx({ from: tFrom! });
        let t = await r.text();
        // Some countries (Korea, Australia…) accept only a name sender (Telnyx 40306): retry with "PressForma" on the number's messaging profile.
        if (!r.ok && /40306|alpha/i.test(t)) {
          const alpha = Deno.env.get('TELNYX_ALPHA_SENDER') || 'PressForma';
          let prof = Deno.env.get('TELNYX_MESSAGING_PROFILE_ID') ?? '';
          if (!prof) {
            const pr = await fetch(`https://api.telnyx.com/v2/phone_numbers?filter[phone_number]=${encodeURIComponent(tFrom!)}`, { headers: tH });
            prof = (await pr.json().catch(() => null))?.data?.[0]?.messaging_profile_id ?? '';
          }
          if (prof) { r = await tx({ from: alpha, messaging_profile_id: prof }); t = await r.text(); }
        }
        let reason = '', mid = '';
        try { const j = JSON.parse(t); reason = String(j?.errors?.[0]?.code ?? ''); mid = String(j?.data?.id ?? ''); } catch { /* ignore */ }
        await db.from('sms_log').insert({ dial, provider: 'telnyx', ok: r.ok, http_status: r.status, reason, detail: r.ok ? '' : t.slice(0, 400), message_id: mid });
        if (!r.ok) { console.error('telnyx failed', r.status, t.slice(0, 400)); return json({ error: 'send_failed_intl', status: r.status, reason }); }
      }
      await db.from('phone_otps').insert({ phone_key: k, purpose, code_hash: await sha(`${k}:${code}`), expires_at: new Date(Date.now() + 5 * MIN).toISOString(), ip, provider: local ? 'bd' : 'intl' });
      return json({ ok: true });
    }

    // verify_code / reset_password both need the latest code for this number + purpose.
    const { data: row } = await db.from('phone_otps').select('*').eq('phone_key', k).eq('purpose', purpose).is('used_at', null).order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (!row) return json({ error: 'no_code' });
    const codeOk = /^\d{6}$/.test(p.data.code ?? '') && row.code_hash === await sha(`${k}:${p.data.code}`);

    if (p.data.action === 'verify_code') {
      if (new Date(row.expires_at).getTime() < Date.now() || row.attempts >= 5) return json({ error: 'expired' });
      if (!codeOk) { await db.from('phone_otps').update({ attempts: row.attempts + 1 }).eq('id', row.id); return json({ error: 'wrong_code' }); }
      await db.from('phone_otps').update({ verified_at: new Date().toISOString() }).eq('id', row.id);
      if (purpose === 'verify') {
        const auth = req.headers.get('Authorization') ?? '';
        const { data: u } = await createClient(url, anon, { global: { headers: { Authorization: auth } } }).auth.getUser();
        if (u?.user) {
          const { data: me } = await db.from('profiles').select('phone').eq('id', u.user.id).maybeSingle();
          if (key(me?.phone ?? '') !== k) return json({ error: 'not_profile_phone' });
          await db.from('profiles').update({ phone_verified_at: new Date().toISOString() }).eq('id', u.user.id);
        }
      }
      if (purpose === 'change_new') {
        // Main number change: the old (verified) number must have passed its own code in the last 15 minutes.
        const { data: u } = await createClient(url, anon, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } }).auth.getUser();
        if (!u?.user) return json({ error: 'wrong' });
        const { data: me } = await db.from('profiles').select('phone, phones, phone_verified_at').eq('id', u.user.id).maybeSingle();
        if (!me) return json({ error: 'wrong' });
        const oldK = key(me.phone ?? '');
        if (me.phone_verified_at && oldK) {
          const { data: o } = await db.from('phone_otps').select('id, verified_at').eq('phone_key', oldK).eq('purpose', 'change_old').is('used_at', null).not('verified_at', 'is', null).order('created_at', { ascending: false }).limit(1).maybeSingle();
          if (!o || Date.now() - new Date(o.verified_at).getTime() > 15 * MIN) return json({ error: 'old_not_verified' });
          await db.from('phone_otps').update({ used_at: new Date().toISOString() }).eq('id', o.id);
        }
        const newPhone = p.data.phone.trim();
        const rest = (Array.isArray(me.phones) ? me.phones : []).slice(1).filter((x: { number?: string }) => { const kk = key(String(x?.number ?? '')); return kk && kk !== oldK && kk !== k; });
        const { error: upErr } = await db.from('profiles').update({ phone: newPhone, phones: [{ label: 'WhatsApp', number: newPhone }, ...rest] }).eq('id', u.user.id);
        if (upErr) return json({ error: /PHONE_TAKEN/.test(upErr.message) ? 'used' : 'save_failed' });
        await db.from('profiles').update({ phone_verified_at: new Date().toISOString() }).eq('id', u.user.id);
        await db.from('phone_otps').update({ used_at: new Date().toISOString() }).eq('id', row.id);
      }
      return json({ ok: true });
    }

    // reset_password: code must be verified in the last 15 minutes.
    if (!codeOk || !row.verified_at || Date.now() - new Date(row.verified_at).getTime() > 15 * MIN) return json({ error: 'wrong_code' });
    const pw = p.data.password ?? '';
    if (pw.length < 6) return json({ error: 'weak' });
    const { data: emails } = await db.rpc('login_emails_for_phone', { p_key: k });
    const list = (emails as string[] | null) ?? [];
    if (!list.length) return json({ error: 'no_account' });
    if (list.length > 1) return json({ error: 'ambiguous' });
    const { data: profs } = await db.from('profiles').select('id').in('email', list);
    for (const pr of profs ?? []) await db.auth.admin.updateUserById(pr.id, { password: pw });
    await db.from('phone_otps').update({ used_at: new Date().toISOString() }).eq('id', row.id);
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: 'server' }, 500);
  }
});

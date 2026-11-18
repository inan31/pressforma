import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

// Re-translates one changed book block (Bangla -> simple English) for Book Studio 2. Admin only.
const headers = { ...corsHeaders, 'Content-Type': 'application/json' };
const SYS = `You translate a Bangla printing-press handbook into SIMPLE international English (plain words, short sentences, friendly teaching tone).
Rules: return exactly one translation per input string, same order. When Bangla has an English term in brackets, output the English once, never duplicated. Keep local trade words with a short English meaning, e.g. "Juri (Work and Turn)", "Forma (signature)", "Demai (18 × 23 in sheet)". Keep all numbers, sizes, units, section numbers and line breaks exactly; English digits. Write taka amounts as "Tk". Keep brand names. Do not add facts.`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const url = Deno.env.get('SUPABASE_URL')!, anon = Deno.env.get('SUPABASE_ANON_KEY')!, key = Deno.env.get('LOVABLE_API_KEY');
    const auth = req.headers.get('Authorization') ?? '';
    const db = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: u } = await db.auth.getUser(auth.replace('Bearer ', ''));
    if (!u.user) return new Response(JSON.stringify({ error: 'login' }), { status: 401, headers });
    const { data: isAdmin } = await db.rpc('has_role', { _user_id: u.user.id, _role: 'admin' });
    if (!isAdmin) return new Response(JSON.stringify({ error: 'admin only' }), { status: 403, headers });
    const body = await req.json().catch(() => null);
    const texts = Array.isArray(body?.texts) ? body.texts : null;
    if (!texts || !texts.length || texts.length > 80 || texts.some((t: unknown) => typeof t !== 'string' || t.length > 8000))
      return new Response(JSON.stringify({ error: 'texts must be 1-80 strings' }), { status: 400, headers });
    const r = await fetch('https://ai.gateway.lovable.dev/v1/responses', {
      method: 'POST', headers: { 'Lovable-API-Key': key ?? '', Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'X-Lovable-AIG-SDK': 'fetch' },
      body: JSON.stringify({ model: 'openai/gpt-6-astra', stream: true, store: false, reasoning: { effort: 'low' }, instructions: SYS,
        input: [{ role: 'user', content: JSON.stringify(texts) }],
        text: { format: { type: 'json_schema', name: 't', strict: true, schema: { type: 'object', additionalProperties: false, required: ['items'], properties: { items: { type: 'array', items: { type: 'string' } } } } } } }),
    });
    if (!r.ok || !r.body) {
      const msg = (await r.text().catch(() => '')).slice(0, 300);
      return new Response(JSON.stringify({ error: r.status === 402 ? 'credits' : r.status === 429 ? 'rate' : msg || 'ai failed' }), { status: r.status === 402 || r.status === 429 || r.status === 403 ? r.status : 502, headers });
    }
    let out = '', buf = '';
    const rd = r.body.pipeThrough(new TextDecoderStream()).getReader();
    for (;;) { const { value, done } = await rd.read(); if (done) break; buf += value;
      let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line.startsWith('data:')) continue; const d = line.slice(5).trim(); if (!d || d === '[DONE]') continue;
        try { const e = JSON.parse(d); if (e.type === 'response.output_text.delta') out += e.delta; } catch { /* skip */ } } }
    const items = JSON.parse(out).items;
    if (!Array.isArray(items) || items.length !== texts.length) throw new Error('count mismatch');
    return new Response(JSON.stringify({ items }), { headers });
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as Error).message ?? e).slice(0, 200) }), { status: 500, headers });
  }
});

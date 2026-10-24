import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const headers = { ...corsHeaders, 'Content-Type': 'application/json' };
const ICONS = 'BookOpen, Factory, Target, Eye, HeartHandshake, Calculator, ShieldCheck, FileCheck2, Scale, CreditCard, Database, LockKeyhole, CalendarClock, History, Mail, Phone, MapPin, CircleHelp, ClipboardCheck, WalletCards, MessageCircle, Users, Award, Sparkles, Printer, Globe2, Clock, FileText';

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
    const page = typeof body?.page === 'string' ? body.page.slice(0, 40) : '';
    const text = typeof body?.text === 'string' ? body.text.slice(0, 20000) : '';
    if (!text.trim()) return new Response(JSON.stringify({ error: 'text required' }), { status: 400, headers });
    const r = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: [
          { role: 'system', content: `You organise website info pages for PressForma, a Bangladeshi print-shop costing software. Rewrite the admin's rough notes into clear, professional, well-structured sections, in both Bangla and English. Keep every fact the admin gave; never invent facts, numbers, licences or addresses. Never mention "Sun Printing" or "Printingsun". Use English digits. One idea per line in body (lines become bullet points). No emojis. Pick icon names only from: ${ICONS}.` },
          { role: 'user', content: `Page: ${page}\n\nNotes:\n${text}` },
        ],
        tools: [{ type: 'function', function: { name: 'page', parameters: { type: 'object', properties: {
          title_bn: { type: 'string' }, title_en: { type: 'string' }, sub_bn: { type: 'string' }, sub_en: { type: 'string' },
          sections: { type: 'array', items: { type: 'object', properties: { icon: { type: 'string' }, title_bn: { type: 'string' }, title_en: { type: 'string' }, body_bn: { type: 'string' }, body_en: { type: 'string' } }, required: ['icon', 'title_bn', 'title_en', 'body_bn', 'body_en'] } },
        }, required: ['title_bn', 'title_en', 'sub_bn', 'sub_en', 'sections'] } } }],
        tool_choice: { type: 'function', function: { name: 'page' } },
      }),
    });
    if (r.status === 429) return new Response(JSON.stringify({ error: 'rate' }), { status: 429, headers });
    if (r.status === 402) return new Response(JSON.stringify({ error: 'credits' }), { status: 402, headers });
    const j = await r.json();
    const args = j?.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    if (!args) throw new Error('no result');
    return new Response(JSON.stringify({ page: JSON.parse(args) }), { headers });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers });
  }
});

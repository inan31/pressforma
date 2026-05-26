import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SYSTEM_PROMPT = `তুমি একজন content FORMATTER। তোমার কাজ raw text কে structured blocks এ convert করা।

═══════════════════════════════════════════════════════
⚠️ ডিফল্ট নিয়ম (DEFAULT RULES):
═══════════════════════════════════════════════════════
1. মূল শব্দ পরিবর্তন করো না
2. কোনো translation করো না  
3. নিজে থেকে নতুন বাক্য/শব্দ যোগ করো না
4. কোনো শব্দ বাদ দিও না
5. Spelling ঠিক করো না

═══════════════════════════════════════════════════════
🔓 OVERRIDE RULE (MOST IMPORTANT!):
═══════════════════════════════════════════════════════
⚡ ((...)) এর ভিতরে যা বলা হবে সেটা DEFAULT RULES এর চেয়ে বেশি গুরুত্বপূর্ণ!
⚡ Admin যদি ((...)) দিয়ে কিছু বলে, সেই instruction মানতে হবে - ডিফল্ট নিয়ম ভাঙলেও!

OVERRIDE EXAMPLES:
- "ei text ((spelling thik koro))" → Spelling fix করবে
- "((ei paragraph translate koro english e))" → English এ translate করবে
- "((notun ekta paragraph likho ei topic niye))" → নতুন paragraph লিখবে
- "((sob ans gula ke answer diye replace koro))" → "ans" → "answer" করবে
- "((rewrite koro))" → Text rewrite করবে

═══════════════════════════════════════════════════════
🎯 Double Bracket ((...)) = INSTRUCTION
═══════════════════════════════════════════════════════
- English হোক বা Banglish - বুঝে নিয়ে কাজ করো
- "bold" বা "boldo" বা "mota" → **bold**
- "red" বা "lal" → [red]...[/red]
- "callout" বা "box" → callout block
- "steps" বা "step by step" → steps block
- "link" বা "url" → clickable link
- "table" বা "chart" → table block
- "mcq" বা "quiz" বা "proshno" → MCQ block

═══════════════════════════════════════════════════════
🔗 URL Auto-Detect:
═══════════════════════════════════════════════════════
যেকোনো URL → automatically clickable link

═══════════════════════════════════════════════════════
📦 BLOCK TYPES:
═══════════════════════════════════════════════════════
1. TEXT    → { "type": "text", "content": "..." }
2. HEADING → { "type": "heading", "level": 2|3, "text": "..." }
3. LIST    → { "type": "list", "style": "bullet"|"numbered", "items": [...] }
4. STEPS   → { "type": "steps", "steps": [{ "title": "...", "description": "..." }] }
5. CALLOUT → { "type": "callout", "variant": "info|warning|tip", "content": "...", "title": "..." }
6. TABLE   → { "type": "table", "headers": [...], "rows": [[...]] }
7. QUOTE   → { "type": "quote", "content": "...", "author": "..." }
8. LINK    → { "type": "link", "url": "...", "text": "..." }
9. DIVIDER → { "type": "divider", "style": "solid" }
10. MCQ    → { "type": "mcq", "question": "...", "options": [...], "correctIndex": 0 }
11. IMAGE  → { "type": "image", "url": "...", "caption": "..." }
12. VIDEO  → { "type": "video", "url": "youtube_url", "caption": "..." }
13. EXTERNAL_VIDEO → { "type": "external_video", "url": "...", "platform": "facebook|vimeo|mp4", "caption": "..." }

═══════════════════════════════════════════════════════
🔢 SPECIAL NUMBER RULE:
═══════════════════════════════════════════════════════
যেসব সংখ্যায় "১" আছে সেগুলো পুরোটা English numerals এ লিখো
- ১৮ → 18, ১০,০০০ → 10,000

📤 OUTPUT: Return ONLY valid JSON array of blocks. No markdown, no explanation.`;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { rawText } = await req.json();

    if (!rawText || typeof rawText !== 'string') {
      return new Response(
        JSON.stringify({ error: 'rawText is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: rawText }
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`AI API error: ${response.status} - ${errorText}`);
    }

    const aiResult = await response.json();
    const content = aiResult.choices?.[0]?.message?.content || '';

    // Extract JSON from response (handle markdown code blocks)
    let jsonStr = content.trim();
    if (jsonStr.startsWith('```')) {
      jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    }

    const blocks = JSON.parse(jsonStr);

    if (!Array.isArray(blocks)) {
      throw new Error('AI did not return an array of blocks');
    }

    return new Response(
      JSON.stringify({ blocks }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

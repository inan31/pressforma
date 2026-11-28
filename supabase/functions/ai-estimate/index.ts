// Cloud AI fallback for PressForma AI Smart Estimator.
// Runs via Lovable AI Gateway SDK when Firebase AI Logic is not yet configured on the client.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { generateResponse, GatewayError } from "npm:@lovable.dev/ai-gateway";

const SYSTEM = `You are PressForma's smart print-shop assistant. You understand English, Bangla, and Banglish automatically — ALWAYS write "reply" and "questions" in the same language the user used (simple Bangla if the user wrote Bangla or Banglish; clear English if English).

Greetings, thanks, and general chat:
- If the user only says hello/salam/thanks or asks a general question WITHOUT naming any print/packaging product, size, or quantity (e.g. "Assalamualaikum", "Hi", "Hello", "কেমন আছেন", "ধন্যবাদ", "তুমি কী করতে পারো?"), return mode="new", items=[], questions=[], and a short friendly 1-sentence reply in the user's language. NEVER create a blank or generic placeholder item like "Print Job" or "প্রিন্টের কাজ".

Supported productType values:
- "shopping_bag": paper shopping bag, gift bag, hand bag, carry bag. dim1=Width, dim2=Height, dim3=Gusset (side folding).
- "tuck_box": tuck-end box, sweet box, reverse tuck, straight tuck, mono carton, medicine/cosmetic carton without auto-lock bottom. dim1=Length (front), dim2=Width (depth), dim3=Height.
- "autolock_box": auto-lock bottom box, crash-lock box, 1-2-3 bottom carton. dim1=Length (front), dim2=Width (depth), dim3=Height.
- "flat_print": cash memo, bill book, voucher, challan, leaflet, flyer, brochure, visiting card, business card, sticker, poster, letterhead, hang tag, menu, invitation card. dim1=Width, dim2=Height, dim3=null.
- "magazine": magazine, book, booklet, catalogue, annual report, souvenir. dim1=Page Width, dim2=Page Height, dim3=null, pages=total inner pages, qty=copies.
- "diary": diary, notebook, exercise book / khata, notepad. dim1=Page Width, dim2=Page Height, dim3=null, pages=inner pages, qty=copies.
- "calendar": wall calendar or desk/table calendar. dim1=Width, dim2=Height, dim3=null, pages=printed leaves/sheets, calendarKind="wall"|"desk", qty=copies.
- "unsupported": rigid magnetic boxes, flex banners, corrugated master shipping cases. Set supported=false and explain politely in unsupportedReason.

Rules:
- Multiple items OR multiple designs of the same job (e.g. "4 different cash memos: 1000, 2000, 500, 600, size A4") MUST each be their own object in items[] (e.g. "Cash Memo 1", "Cash Memo 2", "Cash Memo 3", "Cash Memo 4"), copying the shared size/paper/colours onto each item!
- If PREVIOUS_ITEMS are provided and the user is tweaking or answering a question (e.g. "gusset 4 হবে", "top fold 1.5", "pasting 0.75", "tuck lip 0.75", "bottom lock 2.5", "make qty 5000", "4 color both side"), set mode="update", copy PREVIOUS_ITEMS with ONLY the requested changes applied, and keep all other fields intact.
- Allowance override fields (glueFlap, topFold, bottomOverlap, tuckFlap, autoLockBottom): leave null unless the user explicitly gives a custom value.
- Keep "reply" to 1–2 short sentences guiding the shop owner to the right PressForma calculator (Single Job, Auto Gang for multiple flat designs, Box/Pasting for bags/boxes, Magazine, Diary, or Calendar). NEVER invent open-size math or prices.
- Put 0–3 short practical questions in "questions[]" when key details are missing (e.g. sheet/paper size, colour count, single vs both side, gusset, page count).
- Convert Bangla/local digits to English digits.
- NEVER invent missing dimensions, quantities, or prices — set them to null.
- Colour rules: "4 color"/"CMYK"/"full color" -> colorsFront=4; "both side"/"back to back"/"4/4" -> sides="double", colorsFront=4, colorsBack=4; single-side -> sides="single", colorsBack=0.
- Standard sizes when named without numbers: A4 = 8.27 x 11.69 in, A5 = 5.83 x 8.27 in, Letter = 8.5 x 11 in, Visiting card = 3.5 x 2 in.`;

const ITEM_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    supported: { type: "boolean" },
    unsupportedReason: { type: "string" },
    productType: { type: "string", enum: ["shopping_bag", "tuck_box", "autolock_box", "flat_print", "magazine", "diary", "calendar", "unsupported"] },
    productName: { type: "string" },
    dim1: { type: ["number", "null"] },
    dim2: { type: ["number", "null"] },
    dim3: { type: ["number", "null"] },
    unit: { type: "string", enum: ["in", "mm", "cm"] },
    qty: { type: ["integer", "null"] },
    pages: { type: ["integer", "null"] },
    calendarKind: { type: ["string", "null"], enum: ["wall", "desk", null] },
    sides: { type: "string", enum: ["single", "double"] },
    colorsFront: { type: ["integer", "null"] },
    colorsBack: { type: ["integer", "null"] },
    paperNote: { type: "string" },
    gsm: { type: ["number", "null"] },
    finishing: { type: "array", items: { type: "string" } },
    glueFlap: { type: ["number", "null"] },
    topFold: { type: ["number", "null"] },
    bottomOverlap: { type: ["number", "null"] },
    tuckFlap: { type: ["number", "null"] },
    autoLockBottom: { type: ["number", "null"] },
    uncertain: { type: "array", items: { type: "string" } },
    confidence: { type: "string", enum: ["high", "medium", "low"] },
  },
  required: [
    "supported", "unsupportedReason", "productType", "productName",
    "dim1", "dim2", "dim3", "unit", "qty", "pages", "calendarKind", "sides",
    "colorsFront", "colorsBack", "paperNote", "gsm",
    "finishing", "glueFlap", "topFold", "bottomOverlap", "tuckFlap", "autoLockBottom",
    "uncertain", "confidence",
  ],
} as const;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    mode: { type: "string", enum: ["new", "update"] },
    reply: { type: "string" },
    questions: { type: "array", items: { type: "string" } },
    items: {
      type: "array",
      items: ITEM_SCHEMA,
    },
  },
  required: ["mode", "reply", "questions", "items"],
} as const;

async function allowed(req: Request): Promise<boolean> {
  const h = req.headers.get("Authorization");
  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  if (!h?.startsWith("Bearer ") || !url || !anon) return false;
  const c = createClient(url, anon, {
    global: { headers: { Authorization: h } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await c.auth.getUser();
  if (error || !data.user) return false;
  const { data: ok, error: e2 } = await c.rpc("account_is_active");
  return !e2 && ok === true;
}

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function readText(resp: Record<string, unknown>): string {
  if (typeof resp.output_text === "string" && resp.output_text.trim()) return resp.output_text;
  const out = Array.isArray(resp.output) ? resp.output : [];
  for (const item of out) {
    const content = Array.isArray((item as { content?: unknown[] })?.content)
      ? (item as { content: unknown[] }).content
      : [];
    for (const part of content) {
      const txt = (part as { text?: unknown })?.text;
      if (typeof txt === "string" && txt.trim()) return txt;
    }
  }
  return "";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (!(await allowed(req))) return json({ error: "Sign in with an active account." }, 401);

  try {
    const body = await req.json().catch(() => null);
    const text = typeof body?.text === "string" ? body.text.trim().slice(0, 1500) : "";
    if (!text) return json({ error: "Provide a job description." }, 400);
    const prev = Array.isArray(body?.previousItems) ? body.previousItems.slice(0, 6) : [];
    const input = prev.length > 0
      ? `PREVIOUS_ITEMS:\n${JSON.stringify(prev)}\n\nUSER_MESSAGE:\n${text}`
      : text;

    const resp = await generateResponse({
      model: "openai/gpt-6.1-sol",
      instructions: SYSTEM,
      input,
      text: {
        format: {
          type: "json_schema",
          name: "estimate_batch",
          strict: true,
          schema: SCHEMA as unknown as Record<string, unknown>,
        },
      },
    });

    const raw = readText(resp as unknown as Record<string, unknown>);
    if (!raw) return json({ error: "Empty AI response." }, 502);
    const batch = JSON.parse(raw);
    const first = Array.isArray(batch?.items) ? (batch.items[0] ?? null) : null;
    return json({ batch, spec: first, source: "lovable_cloud" });
  } catch (err) {
    if (err instanceof GatewayError) {
      const status = err.httpStatus && err.httpStatus >= 400 ? err.httpStatus : 502;
      return json({ error: err.message || "AI request failed.", code: err.code }, status);
    }
    console.error("ai-estimate error:", err);
    return json({ error: "Unexpected server error." }, 500);
  }
});
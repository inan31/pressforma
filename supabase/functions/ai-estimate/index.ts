// Cloud AI fallback for PressForma AI Smart Estimator.
// Runs via Lovable AI Gateway SDK when Firebase AI Logic is not yet configured on the client.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { generateResponse, GatewayError } from "npm:@lovable.dev/ai-gateway";

const SYSTEM = `You parse natural-language print shop job requests (in English, Bangla, or mixed Banglish) into structured JSON items for PressForma's deterministic packaging & press calculator.

Supported productType values:
- "shopping_bag": paper shopping bag, gift bag, hand bag, carry bag. dim1=Width, dim2=Height, dim3=Gusset (side fold/folding).
- "tuck_box": tuck-end box, sweet box, reverse tuck, straight tuck, mono carton, medicine/cosmetic carton without auto-lock bottom. dim1=Length (front), dim2=Width (depth), dim3=Height.
- "autolock_box": auto-lock bottom box, crash-lock box, 1-2-3 bottom carton. dim1=Length (front), dim2=Width (depth), dim3=Height.
- "flat_print": leaflet, flyer, brochure, visiting card, business card, sticker, poster, letterhead, hang tag, menu, invitation card. dim1=Width, dim2=Height, dim3=null.
- "unsupported": anything else (books/magazines with spine/pages, diaries, calendars, rigid magnetic boxes, flex banners). Set supported=false and explain politely in unsupportedReason.

Rules:
- A single message can list ONE or MULTIPLE products. Put each product as its own object in items[].
- If PREVIOUS_ITEMS are provided and the user is correcting or updating a field (e.g. "gusset 4", "make qty 5000", "height 15"), set mode="update" and return the previous item(s) with ONLY the requested changes applied.
- Otherwise set mode="new" with the newly requested item(s).
- Keep reply to at most one brief friendly sentence (never invent open flat sizes or prices).
- Convert Bangla/local digits to English digits.
- NEVER invent open flat sizes, prices, or missing dimensions. If a dimension, qty, paper, or colour count is missing, set it to null and add a short helpful question in uncertain[].
- If user says "4 color"/"CMYK"/"full color" -> colorsFront=4. If "both side"/"back to back"/"4/4" -> sides="double", colorsFront=4, colorsBack=4. If single side -> sides="single", colorsBack=0.
- For standard flat_print sizes without numbers: A4 = 8.27 x 11.69 in, A5 = 5.83 x 8.27 in, Letter = 8.5 x 11 in, Visiting card = 3.5 x 2 in.`;

const ITEM_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    supported: { type: "boolean" },
    unsupportedReason: { type: "string" },
    productType: { type: "string", enum: ["shopping_bag", "tuck_box", "autolock_box", "flat_print", "unsupported"] },
    productName: { type: "string" },
    dim1: { type: ["number", "null"] },
    dim2: { type: ["number", "null"] },
    dim3: { type: ["number", "null"] },
    unit: { type: "string", enum: ["in", "mm", "cm"] },
    qty: { type: ["integer", "null"] },
    sides: { type: "string", enum: ["single", "double"] },
    colorsFront: { type: ["integer", "null"] },
    colorsBack: { type: ["integer", "null"] },
    paperNote: { type: "string" },
    gsm: { type: ["number", "null"] },
    finishing: { type: "array", items: { type: "string" } },
    uncertain: { type: "array", items: { type: "string" } },
    confidence: { type: "string", enum: ["high", "medium", "low"] },
  },
  required: [
    "supported", "unsupportedReason", "productType", "productName",
    "dim1", "dim2", "dim3", "unit", "qty", "sides",
    "colorsFront", "colorsBack", "paperNote", "gsm",
    "finishing", "uncertain", "confidence",
  ],
} as const;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    mode: { type: "string", enum: ["new", "update"] },
    reply: { type: "string" },
    items: {
      type: "array",
      minItems: 1,
      items: ITEM_SCHEMA,
    },
  },
  required: ["mode", "reply", "items"],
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
    const first = Array.isArray(batch?.items) ? batch.items[0] : batch;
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
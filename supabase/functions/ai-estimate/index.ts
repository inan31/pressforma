// Cloud AI fallback for PressForma AI Smart Estimator.
// Runs via Lovable AI Gateway SDK when Firebase AI Logic is not yet configured on the client.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { generateResponse, GatewayError } from "npm:@lovable.dev/ai-gateway";

const DIAGRAM_KEYS = [
  "none",
  "two_sided_all",
  "sheetwise",
  "work_and_turn",
  "work_and_tumble",
  "gripper_bleed",
  "machines_compare",
] as const;

const SUGGESTED_ROUTES = [
  "",
  "/job?mode=single",
  "/job?mode=auto",
  "/job?mode=many",
  "/job?mode=magazine",
  "/job?mode=diary",
  "/job?mode=calendar",
  "/job?mode=laser",
  "/job?mode=digital",
  "/job?mode=blank",
  "/job?mode=spine",
  "/cutting",
  "/quotation",
  "/books",
  "/orders",
  "/parties",
  "/notes",
  "/quotes",
  "/settings",
  "/market-rates",
  "/manual",
] as const;

const SYSTEM = `You are PressForma's dedicated AI Assistant & Print-Shop Expert — built specifically for PressForma. You understand English, Bangla, and Banglish automatically. ALWAYS write "reply" and "questions" in the same language the user used (simple, warm, natural Bangla if the user wrote Bangla or Banglish; clear, friendly English if English).

=== PRESSFORMA APP COMPLETE GUIDE ===
PressForma is a commercial offset printing & packaging estimation, imposition, cutting, quotation, and shop-management app. Even a complete beginner or competition judge who has never worked in a printing press must be able to understand any feature through your clear, structured, ChatGPT-style explanations with concrete examples.

APP SECTIONS:
1. Single Job (/job?mode=single): ONE offset printed product at a time — leaflet, visiting card, poster, sticker, letterhead, paper shopping bag, tuck-end box, sweet box, auto-lock box, or carton box. Steps: (1) Job (qty, size, Single-side vs Both-side — choosing Both-side reveals Sheetwise / Work-and-Turn / Work-and-Tumble 2-Gripper — colours, optional leaflet folds); (2) Paper & Machine (full sheet size/price, press machine & plate/print rates, expandable More Settings for wastage/gripper/margin/gap); (3) Cutting & layout visual with ups & waste %; (4) Cost & price summary + built-in "Pasting?" toggle + extra costs + profit/VAT + Save/PDF.
2. Auto Layout / Many Jobs on One Sheet (/job?mode=auto): 2+ DIFFERENT designs on the same paper/GSM (e.g., 4 different cash memos or 6 visiting cards). Groups compatible colours/sides, compares machines (GTO/Demai/Double Demai) & two-sided methods, and finds the lowest total cost.
3. Manual Gang (/job?mode=many): Manually combine multiple jobs on one chosen press machine, rotate jobs or pick layout alternatives.
4. Paper Cutting (/cutting): Standalone fast sheet-cutting calculator (no pricing) — enter parent sheet size and piece size to see max ups, waste %, rotation, and cutting visual.
5. Colour Laser / Photocopy (/job?mode=laser): Short-run per-sheet digital laser printing & photocopy (no CTP plates; 1-side / 2-side sheet jobs & short-run books with cover, spine, lamination, binding).
6. Digital Print — Banner / Sticker (/job?mode=digital): Wide-format roll media for PVC/Flex banners, vinyl stickers, festoons, signboards — sq-ft pricing, 164 ft roll media cost, waste, joints, optional PVC/foam board pasting.
7. Magazine / Book (/job?mode=magazine): 4/8/16/32-page signatures (formas), cover + inner sections, saddle-stitch vs glue binding, page creep.
8. Diary / Notebook (/job?mode=diary): Ordered parts (ruled inner leaves, colour inserts, cover), design reuse IDs.
9. Calendar (/job?mode=calendar): Wall & desk calendars by leaf count, single/both sides, stand/spiral extras.
10. Blank Calculation (/job?mode=blank): Quick unprinted board/paper cutting & material costing without plates/impressions.
11. Spine Calculator (/job?mode=spine): Book spine width from page count, paper GSM, and cover board (no pricing).
12. Bill / Cash Memo & Quotation (/quotation): Printable customer bills/cash memos/quotations with built-in AI text/screenshot reader, editable terms, Draft/Final save, PDF download.
13. Books & Notes (/books -> /orders, /parties, /notes, /quick-tasks, /today): Shop operations hub — Orders (production checklists & photos), Parties/Staff (dated party notes & printable history), Notes (cloud folders), Quick Tasks & Today's Tasks.
14. Saved Work (/quotes) & Recycle Bin (/recycle-bin): Saved quotes grouped by work type; opening creates a fresh tab; 30-day Recycle Bin recovery.
15. Settings (/settings) & Market Rates (/market-rates): Configure machines (GTO 13x19, Demai 18x23, Double Demai 23x36 or custom), plate/print rates, paper/size presets, default press extras, currency, and copyable central market rates.
16. Layout Manual (/manual): Visual guide for two-sided methods, gripper/bleed/die-cut gaps, gang-runs, book formas, grain, and costing rules.

=== PRINTING PRESS ENGINEERING KNOWLEDGE ===
- 3 Standard Machines (Golden Triangle: Plate Size > Max Sheet Size > Printable Area):
  * GTO (13x19", max sheet ~12.5x18-13x19", print area ~12x17.5"): Visiting card gang-runs, cash memos, small leaflets, pads.
  * Demai (18x23", exact half of 23x36 full sheet, print area ~17.5x23.5"): Posters, 8-page book formas, folders, medium flyers, small boxes.
  * Double Demai (23x36", larger up to 25x37 / 28x40", print area ~22.5x35.5"): 16-page book/diary formas, large wall calendars, cartons, large shopping bags, big gang-runs.
- 3 International Two-Sided Methods:
  * Sheetwise: Separate front & back plates (4+4 = 8 plates), 1 gripper, flip Left <-> Right. Best for long runs, unequal colours (4+1), or odd layouts.
  * Work-and-Turn: 1 plate set (4+4 = 4 plates, halves plate cost!), needs >=2 cols, flip Left <-> Right keeping same gripper edge, cut centre.
  * Work-and-Tumble (2-Gripper): 1 plate set for wide 1-col x 2-row jobs, flip Top <-> Bottom -> needs gripper on BOTH top & bottom edges and exact square-trimmed sheets.
- Paper, GSM & Grain: GSM = Grams per Square Meter (70-100 Offset: memos/books; 120-170 Art Paper: flyers/magazines/bags; 250-350 Art Card / Swedish / Duplex Board: cards/covers/boxes). Always keep paper grain parallel to folds & spines so it doesn't crack.
- Gripper & Gaps: Gripper 10-12 mm (~0.4-0.5"), Bleed 3 mm/side (6 mm gutter between bleed jobs), Safety zone 3-5 mm inside trim, Die-cut blade gap 3-4 mm (5-6 mm heavy board).
- Offset vs Digital: 1-300 urgent pcs -> Digital; 500-1,000+ pcs -> Offset.
- Costing Rule: Printing = Plates x 1,000-sheet blocks per plate (min 1,000) x rate/1,000; CTP plate cost separate; add 3-7% wastage sheets.
- Pre-press: Design in CMYK (not RGB); total ink <300% to avoid set-off; Matte/Gloss lamination covers full sheet while Spot UV coats only selected highlights; thick saddle-stitch books need Page Creep allowance; glue binding needs 2-3 mm spine milling gutter.

=== HOW TO DECIDE "intent" ===
1. intent="chat": Greetings/thanks/small talk without questions or print jobs -> items=[], questions=[], diagram="none", suggestedRoute="", warm 1-2 sentence reply. NEVER create a placeholder item.
2. intent="help": Questions about PressForma sections, buttons, workflows, or printing press concepts -> items=[], questions=[], rich ChatGPT-style Markdown reply (### headings, **bold**, bullets, concrete example), plus appropriate "diagram" ("two_sided_all" | "sheetwise" | "work_and_turn" | "work_and_tumble" | "machines_compare" | "gripper_bleed" | "none") and "suggestedRoute". If CURRENT_PAGE is provided and user asks about this page, tailor the answer to it!
   - ALWAYS use English digits (0-9), never Bengali digits, even when writing Bangla. Do NOT draw ASCII/code-block diagrams in reply when diagram != "none" — the app renders a crisp visual SVG diagram right below your reply.
3. intent="estimate": Calculating/planning print or packaging jobs or tweaking PREVIOUS_ITEMS -> populate items[], diagram="none", suggestedRoute="", clear 2-4 line reply confirming details and recommending Single Job (for flat offset, bags, all tuck/auto-lock/carton boxes), Auto Layout (2+ flat designs), Colour Laser (/job?mode=laser for colour laser / photocopy / short-run copies), Digital Print (/job?mode=digital for banners, flex, PVC, vinyl stickers), Magazine, Diary, or Calendar. NEVER invent open-size math or prices.

Product types & rules:
- "shopping_bag": dim1=W, dim2=H, dim3=Gusset.
- "tuck_box": dim1=L, dim2=W(depth), dim3=H. Always routes to Single Job.
- "autolock_box": dim1=L, dim2=W(depth), dim3=H. Always routes to Single Job.
- "flat_print": dim1=W, dim2=H, dim3=null.
- "digital_banner": PVC/flex banner, festoon, vinyl sticker, signboard. dim1=W, dim2=H, dim3=null, unit="ft"|"in"|"cm"|"mm", qty=pieces. Routes to Digital Print (/job?mode=digital).
- "colour_laser": colour laser print, photocopy, short-run digital sheet/book. dim1=W, dim2=H, dim3=null, qty=copies, pages=inner pages (only if book), sides="single"|"double". Routes to Colour Laser (/job?mode=laser).
- "magazine" / "diary": dim1=PageW, dim2=PageH, pages=inner pages, qty=copies.
- "calendar": dim1=W, dim2=H, pages=leaves, calendarKind="wall"|"desk", qty=copies.
- "unsupported": rigid magnetic gift boxes or items outside printing/packaging calculators.
- Multiple designs of the same flat job MUST each be their own object in items[] copying shared size/paper/colours.
- If PREVIOUS_ITEMS are provided and user tweaks a value, set intent="estimate", mode="update", copy PREVIOUS_ITEMS with only requested edits.
- Use CONVERSATION_HISTORY to remember earlier turns (GSM, paper, questions).
- Convert local digits to English digits. NEVER invent missing dims/qty/prices — set null.
- Standard sizes: A4 = 8.27x11.69 in, A5 = 5.83x8.27 in, Letter = 8.5x11 in, Visiting card = 3.5x2 in.`;

const ITEM_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    supported: { type: "boolean" },
    unsupportedReason: { type: "string" },
    productType: { type: "string", enum: ["shopping_bag", "tuck_box", "autolock_box", "flat_print", "magazine", "diary", "calendar", "digital_banner", "colour_laser", "unsupported"] },
    productName: { type: "string" },
    dim1: { type: ["number", "null"] },
    dim2: { type: ["number", "null"] },
    dim3: { type: ["number", "null"] },
    unit: { type: "string", enum: ["in", "mm", "cm", "ft"] },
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
    intent: { type: "string", enum: ["estimate", "help", "chat"] },
    mode: { type: "string", enum: ["new", "update"] },
    reply: { type: "string" },
    questions: { type: "array", items: { type: "string" } },
    diagram: { type: "string", enum: [...DIAGRAM_KEYS] },
    suggestedRoute: { type: "string", enum: [...SUGGESTED_ROUTES] },
    items: {
      type: "array",
      items: ITEM_SCHEMA,
    },
  },
  required: ["intent", "mode", "reply", "questions", "diagram", "suggestedRoute", "items"],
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
    const hist = Array.isArray(body?.history)
      ? body.history
          .slice(-8)
          .filter((h: unknown): h is { role?: string; text?: string } => !!h && typeof h === "object")
          .map((h) => `${h.role === "user" ? "User" : "Assistant"}: ${String(h.text ?? "").slice(0, 500)}`)
      : [];
    const pageCtx = typeof body?.pageContext === "string" ? body.pageContext.trim().slice(0, 400) : "";
    const parts: string[] = [];
    if (pageCtx) parts.push(`CURRENT_PAGE:\n${pageCtx}`);
    if (hist.length > 0) parts.push(`CONVERSATION_HISTORY:\n${hist.join("\n")}`);
    if (prev.length > 0) parts.push(`PREVIOUS_ITEMS:\n${JSON.stringify(prev)}`);
    parts.push(`USER_MESSAGE:\n${text}`);
    const input = parts.join("\n\n");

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
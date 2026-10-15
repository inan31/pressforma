// Extract quotation line items (description / qty / unit price) from
// screenshots and/or pasted text using Lovable AI Gateway (multimodal).
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

async function allowed(req: Request): Promise<boolean> {
  const h = req.headers.get("Authorization");
  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY");
  if (!h?.startsWith("Bearer ") || !url || !anon) return false;
  const c = createClient(url, anon, { global: { headers: { Authorization: h } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await c.auth.getUser();
  if (error || !data.user) return false;
  const { data: ok, error: e2 } = await c.rpc("account_is_active");
  return !e2 && ok === true;
}

type Body = { images?: string[]; text?: string };

const SYSTEM = `You extract order line items for a printing-press quotation form.
Return a list of items; each item has: description, qty, unitPrice, lineTotal.
Rules:
- Keep the original language exactly as written (Bangla stays Bangla, English stays English). Never translate.
- Convert Bangla digits to English digits. Numbers must be plain (no commas, no currency symbols).
- description = the product/job name with any spec mentioned (paper, size, colour, lamination) on one line.
- qty = number of pieces ordered. If not stated, use 1.
- PRICE INTERPRETATION is critical:
  * "1000 pcs 350 taka", "1000 = 350/-", "350 taka te 1000 piece", "১০০০ পিস ৩৫০ টাকা" → 350 is the TOTAL price of the whole lot. Then lineTotal = 350 and unitPrice = 350 / 1000 = 0.35.
  * "per piece 3 taka", "rate 3", "@3", "প্রতি পিস ৩ টাকা", "৩ টাকা করে" → 3 is the UNIT rate. Then unitPrice = 3 and lineTotal = qty * 3.
  * If it is ambiguous and the stated price is clearly smaller than what qty pieces would cost (e.g. 1000 pcs for 350), treat it as the TOTAL and divide.
- unitPrice may be a decimal (e.g. 0.35). Never round it to a whole number.
- lineTotal must always equal the money amount the customer will pay for that item.
- If no price is given at all, use 0 for both unitPrice and lineTotal.
- Never invent products or prices that are not in the input.
Respond with a compact JSON object only.`;


Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  if (!(await allowed(req))) return json({ error: "Sign in with an active account." }, 401);
  try {
    const key = Deno.env.get("LOVABLE_API_KEY");
    if (!key) return json({ error: "AI is not configured." }, 500);

    let body: Body;
    try {
      body = await req.json();
    } catch {
      return json({ error: "Invalid JSON body." }, 400);
    }

    const images = Array.isArray(body.images)
      ? body.images
          .filter((s) => typeof s === "string" && s.startsWith("data:image"))
          .slice(0, 4)
      : [];
    const text = typeof body.text === "string" ? body.text.trim().slice(0, 4000) : "";

    if (images.length === 0 && !text) {
      return json({ error: "Provide at least one screenshot or some text." }, 400);
    }

    const content: unknown[] = [
      {
        type: "text",
        text: text
          ? `Extract the order line items from the following message and any attached screenshots.\n\n${text}`
          : "Extract the order line items from the attached screenshot(s).",
      },
      ...images.map((url) => ({ type: "image_url", image_url: { url } })),
    ];

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Lovable-API-Key": key },
      body: JSON.stringify({
        model: "google/gemini-3.6-flash",
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "line_items",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              properties: {
                items: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    properties: {
                      description: { type: "string" },
                      qty: { type: "number" },
                      unitPrice: { type: "number" },
                      lineTotal: { type: "number" },
                    },
                    required: ["description", "qty", "unitPrice", "lineTotal"],

                  },
                },
              },
              required: ["items"],
            },
          },
        },
      }),
    });

    if (res.status === 429) {
      return json({ error: "Too many requests — please try again in a moment." }, 429);
    }
    if (res.status === 402) {
      return json({ error: "AI credits exhausted. Please add credits to continue." }, 402);
    }
    if (!res.ok) {
      const detail = await res.text();
      console.error("gateway error", res.status, detail);
      return json({ error: "AI request failed." }, 502);
    }

    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content ?? "";
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(typeof raw === "string" ? raw : JSON.stringify(raw));
    } catch {
      const m = typeof raw === "string" ? raw.match(/\{[\s\S]*\}/) : null;
      if (m) {
        try {
          parsed = JSON.parse(m[0]);
        } catch {
          /* ignore */
        }
      }
    }

    const list = Array.isArray(parsed.items) ? parsed.items : [];
    const items = list
      .map((it) => {
        const o = (it ?? {}) as Record<string, unknown>;
        const description = typeof o.description === "string" ? o.description.trim() : "";
        const rawQty = Number(o.qty);
        const qty = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 1;
        const rawRate = Number(o.unitPrice);
        let unitPrice = Number.isFinite(rawRate) && rawRate > 0 ? rawRate : 0;
        const total = Number(o.lineTotal);

        // Trust the money amount: derive the per-piece rate from it so the
        // line total always matches what the customer was quoted.
        if (Number.isFinite(total) && total > 0) {
          const derived = total / qty;
          // Only override when the model's rate disagrees meaningfully
          // (e.g. it put the lot price in unitPrice).
          if (!unitPrice || Math.abs(unitPrice * qty - total) > 0.5) {
            unitPrice = derived;
          }
        }
        unitPrice = Math.round(unitPrice * 10000) / 10000;

        return { description, qty, unitPrice };
      })
      .filter((i) => i.description)

      .slice(0, 25);

    return json({ items });
  } catch (e) {
    console.error(e);
    return json({ error: "Unexpected server error." }, 500);
  }
});

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

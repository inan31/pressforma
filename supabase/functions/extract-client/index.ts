// Extract quotation client fields (name/company/phone/email/address) from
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

const SYSTEM = `You extract customer contact details for a printing-press quotation form.
Return ONLY these fields: name, company, phone, email, address.
Rules:
- Keep the original language exactly as written (Bangla stays Bangla, English stays English). Never translate.
- Convert Bangla digits to English digits.
- Normalize Bangladeshi mobile numbers to 01XXXXXXXXX (strip +880 / 880 / spaces / dashes).
- name = person / recipient name. company = business or shop name (empty if none).
- address = full delivery or postal address on one line.
- If a field is not present, return an empty string. Never guess or invent data.
Respond with a compact JSON object only.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  if (!(await allowed(req))) return json({ error: "Sign in with an active account." }, 401);
  try {
    const key = Deno.env.get("LOVABLE_API_KEY");
    if (!key) {
      return json({ error: "AI is not configured." }, 500);
    }

    let body: Body;
    try {
      body = await req.json();
    } catch {
      return json({ error: "Invalid JSON body." }, 400);
    }

    const images = Array.isArray(body.images)
      ? body.images.filter((s) => typeof s === "string" && s.startsWith("data:image")).slice(0, 4)
      : [];
    const text = typeof body.text === "string" ? body.text.trim().slice(0, 4000) : "";

    if (images.length === 0 && !text) {
      return json({ error: "Provide at least one screenshot or some text." }, 400);
    }

    const content: unknown[] = [
      {
        type: "text",
        text: text
          ? `Extract the customer details from the following message and any attached screenshots.\n\n${text}`
          : "Extract the customer details from the attached screenshot(s).",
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
            name: "client_details",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              properties: {
                name: { type: "string" },
                company: { type: "string" },
                phone: { type: "string" },
                email: { type: "string" },
                address: { type: "string" },
              },
              required: ["name", "company", "phone", "email", "address"],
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

    const pick = (k: string) => (typeof parsed[k] === "string" ? (parsed[k] as string).trim() : "");

    return json({
      name: pick("name"),
      company: pick("company"),
      phone: pick("phone"),
      email: pick("email"),
      address: pick("address"),
    });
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

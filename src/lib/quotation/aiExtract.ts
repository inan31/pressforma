// Client-side helper for Cash Memo / Quotation AI extraction.
// Tries Firebase AI Logic Hybrid Inference (on-device Gemini Nano -> Firebase Gemini)
// first, then seamlessly falls back to Lovable Cloud edge functions.
import { supabase } from "@/integrations/supabase/client";
import { dataUrlToInlinePart, getHybridJsonModel } from "@/lib/ai/firebase";
import type { Part } from "firebase/ai";

export type ExtractedClient = {
  name: string;
  company: string;
  phone: string;
  email: string;
  address: string;
};

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

export function toEnglishDigits(s: string): string {
  return s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

/** Normalize BD mobile numbers to 01XXXXXXXXX when possible. */
export function normalizePhone(input: string): string {
  const s = toEnglishDigits(input || "").trim();
  const digits = s.replace(/[^\d]/g, "");
  if (/^8801\d{9}$/.test(digits)) return `0${digits.slice(3)}`;
  if (/^88001\d{9}$/.test(digits)) return digits.slice(3);
  if (/^880\d{10}$/.test(digits)) return digits.slice(3);
  if (/^0\d{10}$/.test(digits)) return digits;
  if (/^1\d{9}$/.test(digits)) return `0${digits}`;
  return s;
}

/** Downscale + compress an image file to a JPEG data URL. */
export function compressImage(file: File, maxSide = 1600, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("decode failed"));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("canvas unavailable"));
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

const CLIENT_SYSTEM = `You extract customer contact details for a printing-press quotation form.
Return ONLY these fields: name, company, phone, email, address.
Rules:
- Keep the original language exactly as written (Bangla stays Bangla, English stays English). Never translate.
- Convert Bangla digits to English digits.
- Normalize Bangladeshi mobile numbers to 01XXXXXXXXX (strip +880 / 880 / spaces / dashes).
- name = person / recipient name. company = business or shop name (empty if none).
- address = full delivery or postal address on one line.
- If a field is not present, return an empty string. Never guess or invent data.
Respond with a compact JSON object only.`;

const CLIENT_SCHEMA: Record<string, unknown> = {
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
};

const LINES_SYSTEM = `You extract order line items for a printing-press quotation form.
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

const LINES_SCHEMA: Record<string, unknown> = {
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
};

function parseJsonReply(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    const m = trimmed.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]) as Record<string, unknown>;
    throw new Error("Invalid JSON from AI");
  }
}

async function runFirebaseExtract(opts: {
  systemPrompt: string;
  jsonSchema: Record<string, unknown>;
  promptText: string;
  images: string[];
}): Promise<Record<string, unknown> | null> {
  const imageParts = opts.images
    .slice(0, 4)
    .map(dataUrlToInlinePart)
    .filter((p): p is NonNullable<typeof p> => p !== null);
  // Text-only uses PREFER_ON_DEVICE (Gemini Nano -> Cloud); screenshots use Firebase Cloud Gemini.
  const model = getHybridJsonModel({
    systemPrompt: opts.systemPrompt,
    jsonSchema: opts.jsonSchema,
    pref: imageParts.length > 0 ? "only_in_cloud" : "prefer_on_device",
    temperature: 0.1,
  });
  if (!model) return null;
  const parts: Part[] = [{ type: "text", text: opts.promptText }, ...imageParts];
  const res = await model.generateContent(parts);
  return parseJsonReply(res.response.text());
}

export function normalizeExtractedLines(list: unknown[]): ExtractedLine[] {
  return list
    .map((raw) => {
      const it = (raw ?? {}) as Record<string, unknown>;
      const description = String(it.description ?? "").trim();
      const rawQty = Number(toEnglishDigits(String(it.qty ?? "")).replace(/[^\d.]/g, ""));
      const qty = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 1;
      const rawRate = Number(toEnglishDigits(String(it.unitPrice ?? "")).replace(/[^\d.]/g, ""));
      let unitPrice = Number.isFinite(rawRate) && rawRate > 0 ? rawRate : 0;
      const rawTotal = Number(toEnglishDigits(String(it.lineTotal ?? "")).replace(/[^\d.]/g, ""));
      if (Number.isFinite(rawTotal) && rawTotal > 0) {
        const derived = rawTotal / qty;
        if (!unitPrice || Math.abs(unitPrice * qty - rawTotal) > 0.5) {
          unitPrice = derived;
        }
      }
      unitPrice = Math.round(unitPrice * 10000) / 10000;
      return { description, qty, unitPrice };
    })
    .filter((l) => l.description)
    .slice(0, 25);
}

export async function extractClient(args: {
  images: string[];
  text: string;
}): Promise<ExtractedClient> {
  // 1. Primary: Firebase AI Logic Hybrid Inference
  try {
    const promptText = args.text
      ? `Extract the customer details from the following message and any attached screenshots.\n\n${args.text}`
      : "Extract the customer details from the attached screenshot(s).";
    const parsed = await runFirebaseExtract({
      systemPrompt: CLIENT_SYSTEM,
      jsonSchema: CLIENT_SCHEMA,
      promptText,
      images: args.images,
    });
    if (parsed) {
      return {
        name: String(parsed.name ?? "").trim(),
        company: String(parsed.company ?? "").trim(),
        phone: normalizePhone(String(parsed.phone ?? "")),
        email: String(parsed.email ?? "").trim(),
        address: String(parsed.address ?? "").trim(),
      };
    }
  } catch {
    // Fall back seamlessly to Lovable Cloud edge function
  }

  // 2. Fallback: Lovable Cloud edge function
  const { data, error } = await supabase.functions.invoke("extract-client", {
    body: { images: args.images, text: args.text },
  });

  if (error) {
    // Try to surface the function's own message.
    let msg = error.message || "AI request failed.";
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.text === "function") {
      try {
        const body = await ctx.text();
        const parsed = JSON.parse(body);
        if (parsed?.error) msg = parsed.error;
      } catch {
        /* ignore */
      }
    }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);

  return {
    name: String(data?.name ?? "").trim(),
    company: String(data?.company ?? "").trim(),
    phone: normalizePhone(String(data?.phone ?? "")),
    email: String(data?.email ?? "").trim(),
    address: String(data?.address ?? "").trim(),
  };
}

export type ExtractedLine = {
  description: string;
  qty: number;
  unitPrice: number;
};

/** Extract quotation line items from screenshots and/or pasted text. */
export async function extractLines(args: {
  images: string[];
  text: string;
}): Promise<ExtractedLine[]> {
  // 1. Primary: Firebase AI Logic Hybrid Inference
  try {
    const promptText = args.text
      ? `Extract the order line items from the following message and any attached screenshots.\n\n${args.text}`
      : "Extract the order line items from the attached screenshot(s).";
    const parsed = await runFirebaseExtract({
      systemPrompt: LINES_SYSTEM,
      jsonSchema: LINES_SCHEMA,
      promptText,
      images: args.images,
    });
    if (parsed && Array.isArray(parsed.items)) {
      return normalizeExtractedLines(parsed.items);
    }
  } catch {
    // Fall back seamlessly to Lovable Cloud edge function
  }

  // 2. Fallback: Lovable Cloud edge function
  const { data, error } = await supabase.functions.invoke("extract-lines", {
    body: { images: args.images, text: args.text },
  });

  if (error) {
    let msg = error.message || "AI request failed.";
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.text === "function") {
      try {
        const parsed = JSON.parse(await ctx.text());
        if (parsed?.error) msg = parsed.error;
      } catch {
        /* ignore */
      }
    }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);

  const list = Array.isArray(data?.items) ? data.items : [];
  return normalizeExtractedLines(list);
}

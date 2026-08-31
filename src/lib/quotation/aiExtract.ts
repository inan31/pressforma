// Client-side helper for the `extract-client` AI function.
import { supabase } from "@/integrations/supabase/client";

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

export async function extractClient(args: {
  images: string[];
  text: string;
}): Promise<ExtractedClient> {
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
  return list
    .map((it: Record<string, unknown>) => {
      const qty = Number(toEnglishDigits(String(it?.qty ?? "")).replace(/[^\d.]/g, ""));
      const rate = Number(
        toEnglishDigits(String(it?.unitPrice ?? "")).replace(/[^\d.]/g, ""),
      );
      return {
        description: String(it?.description ?? "").trim(),
        qty: Number.isFinite(qty) && qty > 0 ? qty : 1,
        unitPrice: Number.isFinite(rate) && rate > 0 ? rate : 0,
      };
    })
    .filter((l: ExtractedLine) => l.description);
}

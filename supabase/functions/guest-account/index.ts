import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const EMAIL_CHARS = "abcdefghjkmnpqrstuvwxyz23456789";
const PASS_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
const MAX_PER_HOUR = 3;

function randomString(alphabet: string, len: number): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < len; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("cf-connecting-ip")?.trim() || req.headers.get("x-real-ip")?.trim() || "unknown";
}

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Server configuration missing" }, 500);

  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

  // Rate-limit per hashed IP to prevent automated account creation abuse.
  const ipHash = await sha256Hex(`pf-guest:${clientIp(req)}`);
  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count, error: countErr } = await admin
    .from("guest_signups")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", since);

  if (countErr) return json({ error: "Could not check rate limit" }, 500);
  if ((count ?? 0) >= MAX_PER_HOUR) {
    return json(
      { error: "Too many guest accounts created from this network. Please use your saved guest login or try again in an hour." },
      429,
    );
  }

  const password = `Pf-${randomString(PASS_CHARS, 10)}`;
  let createdEmail = "";
  let userId = "";

  for (let attempt = 0; attempt < 3; attempt++) {
    const candidate = `guest-${randomString(EMAIL_CHARS, 6)}@guest.pressforma.app`;
    const { data, error } = await admin.auth.admin.createUser({
      email: candidate,
      password,
      email_confirm: true,
      app_metadata: { guest: true },
      user_metadata: { full_name: "Guest User" },
    });
    if (!error && data.user) {
      createdEmail = candidate;
      userId = data.user.id;
      break;
    }
    if (error && !/already|exists|registered/i.test(error.message)) {
      return json({ error: "Could not create guest account" }, 500);
    }
  }

  if (!userId || !createdEmail) {
    return json({ error: "Could not allocate a unique guest account" }, 500);
  }

  // Ensure guest accounts never sit in the unpaid Applications queue and always get the live trial-rules duration.
  await admin.from("intl_signups").delete().eq("user_id", userId);
  const { data: rulesRow } = await admin.from("site_pages").select("data").eq("slug", "trial-rules").maybeSingle();
  const rules = (rulesRow?.data ?? {}) as Record<string, unknown>;
  const rawDays = String(rules.intl_days ?? rules.bd_days ?? "30").replace(/[^0-9]/g, "");
  const rawHours = String(rules.intl_hours ?? rules.bd_hours ?? "0").replace(/[^0-9]/g, "");
  let days = rawDays ? Number(rawDays) : 30;
  const hours = Math.min(rawHours ? Number(rawHours) : 0, 23);
  if (days === 0 && hours === 0) days = 30;
  const plan = String(rules.intl_plan || rules.bd_plan || "both");
  const now = new Date();
  const trialEnd = new Date(now.getTime() + days * 86400_000 + hours * 3600_000).toISOString();

  await admin
    .from("account_access")
    .upsert(
      {
        user_id: userId,
        status: "hold",
        hold_reason: "Self registration — guest trial",
        trial_starts_at: now.toISOString(),
        trial_ends_at: trialEnd,
        app_full: plan === "app" || plan === "both",
        addon_market: plan === "market" || plan === "both",
        updated_at: now.toISOString(),
      },
      { onConflict: "user_id" },
    );

  await admin.from("guest_signups").insert({ ip_hash: ipHash, user_id: userId });

  return json({
    email: createdEmail,
    password,
    trial_ends_at: trialEnd,
  });
});
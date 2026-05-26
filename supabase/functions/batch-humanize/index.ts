import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const HUMANIZE_SYSTEM_PROMPT = `You are a content rewriter. Your job is to take English product descriptions and rewrite them so they sound naturally human-written, NOT AI-generated.

RULES:
1. Use contractions naturally (don't, we'll, it's, you'll, that's, won't, can't)
2. Vary sentence lengths — mix short punchy sentences with longer ones
3. Use active voice mostly. Reduce passive voice.
4. Add occasional sentence fragments for emphasis (e.g. "Perfect for retail stores." or "Quick turnaround too.")
5. Break repetitive patterns — don't start consecutive sentences the same way
6. Use casual connectors sometimes (plus, also, so, and yeah)
7. Keep the EXACT same meaning, facts, keywords, product details — change NOTHING factual
8. Do NOT add new information or remove existing information
9. Do NOT use any emojis
10. Keep bullet point items concise but natural
11. Maintain professional tone — this is a business website, not a blog post
12. Do NOT over-humanize — subtle changes only
13. Output ONLY the rewritten text, no explanations

IMPORTANT: The text must pass AI detection tools as human-written. The key is varied rhythm, natural contractions, and breaking formulaic patterns.`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { action, batch_size, offset } = await req.json();
    
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    if (action === "full_emoji_cleanup") {
      // Clean ALL blocks (before AND after divider) — no section skipping
      const { data: products, error } = await supabase
        .from("products")
        .select("id, description_bn")
        .eq("is_active", true)
        .not("description_bn", "is", null)
        .order("sort_order")
        .order("id")
        .range(offset || 0, (offset || 0) + (batch_size || 50) - 1);

      if (error) throw error;

      const emojiRegex = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2702}-\u{27B0}\u{24C2}-\u{1F251}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{FE00}-\u{FE0F}\u{200D}\u{2B50}\u{2B55}\u{23CF}\u{23E9}-\u{23F3}\u{23F8}-\u{23FA}\u{200B}\u{2934}-\u{2935}\u{3030}\u{25AA}-\u{25FE}\u{2B1B}-\u{2B1C}]+/gu;
      const specialChars = /[✠■▏⟏⟓📌✅🔹💡]+/g;

      let updated = 0, skipped = 0;
      for (const prod of products || []) {
        let blocks;
        try {
          blocks = typeof prod.description_bn === "string" ? JSON.parse(prod.description_bn) : prod.description_bn;
        } catch { skipped++; continue; }

        let contentBlocks: any[], isWrapped = false;
        if (blocks && typeof blocks === "object" && !Array.isArray(blocks) && blocks.content_blocks) {
          contentBlocks = blocks.content_blocks; isWrapped = true;
        } else if (Array.isArray(blocks)) {
          contentBlocks = blocks;
        } else { skipped++; continue; }

        let changed = false;
        const cleanText = (text: string): string => {
          let cleaned = text.replace(emojiRegex, "").replace(specialChars, "");
          return cleaned.replace(/ {2,}/g, " ").trim();
        };

        // Process ALL blocks — no divider filtering
        for (let i = 0; i < contentBlocks.length; i++) {
          const b = contentBlocks[i];
          if (!b || typeof b !== "object") continue;
          if (b.type === "divider") continue;
          for (const key of ["content", "text", "title", "icon", "emoji"]) {
            if (typeof b[key] === "string") {
              const original = b[key];
              const cleaned = cleanText(original);
              if (cleaned !== original) { b[key] = cleaned; changed = true; }
            }
          }
          if (b.type === "list" && Array.isArray(b.items)) {
            for (let j = 0; j < b.items.length; j++) {
              if (typeof b.items[j] === "string") {
                const original = b.items[j];
                const cleaned = cleanText(original);
                if (cleaned !== original) { b.items[j] = cleaned; changed = true; }
              }
            }
          }
        }

        if (changed) {
          const newDesc = isWrapped
            ? (blocks.content_blocks = contentBlocks, JSON.stringify(blocks))
            : JSON.stringify(contentBlocks);
          const { error: updateError } = await supabase.from("products").update({ description_bn: newDesc }).eq("id", prod.id);
          if (!updateError) updated++;
        } else {
          skipped++;
        }
      }

      return new Response(JSON.stringify({ updated, skipped, total: products?.length || 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "bangla_emoji_cleanup") {
      // Fetch products with description_bn — targets blocks BEFORE the divider (Bangla section)
      const { data: products, error } = await supabase
        .from("products")
        .select("id, description_bn")
        .eq("is_active", true)
        .not("description_bn", "is", null)
        .order("sort_order")
        .range(offset || 0, (offset || 0) + (batch_size || 50) - 1);

      if (error) throw error;

      const emojiRegex = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2702}-\u{27B0}\u{24C2}-\u{1F251}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{FE00}-\u{FE0F}\u{200D}\u{2B50}\u{2B55}\u{23CF}\u{23E9}-\u{23F3}\u{23F8}-\u{23FA}\u{200B}\u{2934}-\u{2935}\u{3030}\u{25AA}-\u{25FE}\u{2B1B}-\u{2B1C}]+/gu;
      const specialChars = /[✠■▏⟏⟓]/g;

      let updated = 0, skipped = 0;
      for (const prod of products || []) {
        let blocks;
        try {
          blocks = typeof prod.description_bn === "string" ? JSON.parse(prod.description_bn) : prod.description_bn;
        } catch { skipped++; continue; }

        let contentBlocks: any[], isWrapped = false;
        if (blocks && typeof blocks === "object" && !Array.isArray(blocks) && blocks.content_blocks) {
          contentBlocks = blocks.content_blocks; isWrapped = true;
        } else if (Array.isArray(blocks)) {
          contentBlocks = blocks;
        } else { skipped++; continue; }

        // Find divider — clean only blocks BEFORE it (Bangla section)
        const dividerIdx = contentBlocks.findIndex((b: any) => b?.type === "divider");
        const endIdx = dividerIdx === -1 ? contentBlocks.length : dividerIdx;

        let changed = false;
        const cleanText = (text: string): string => {
          let cleaned = text.replace(emojiRegex, "").replace(specialChars, "");
          return cleaned.replace(/ {2,}/g, " ").trim();
        };

        for (let i = 0; i < endIdx; i++) {
          const b = contentBlocks[i];
          if (!b || typeof b !== "object") continue;
          for (const key of ["content", "text", "title", "icon", "emoji"]) {
            if (typeof b[key] === "string") {
              const original = b[key];
              const cleaned = cleanText(original);
              if (cleaned !== original) { b[key] = cleaned; changed = true; }
            }
          }
          if (b.type === "list" && Array.isArray(b.items)) {
            for (let j = 0; j < b.items.length; j++) {
              if (typeof b.items[j] === "string") {
                const original = b.items[j];
                const cleaned = cleanText(original);
                if (cleaned !== original) { b.items[j] = cleaned; changed = true; }
              }
            }
          }
        }

        if (changed) {
          const newDesc = isWrapped
            ? (blocks.content_blocks = contentBlocks, JSON.stringify(blocks))
            : JSON.stringify(contentBlocks);
          const { error: updateError } = await supabase.from("products").update({ description_bn: newDesc }).eq("id", prod.id);
          if (!updateError) updated++;
        } else {
          skipped++;
        }
      }

      return new Response(JSON.stringify({ updated, skipped, total: products?.length || 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "emoji_cleanup") {
      // Fetch products with description_bn
      const { data: products, error } = await supabase
        .from("products")
        .select("id, description_bn")
        .eq("is_active", true)
        .not("description_bn", "is", null)
        .order("sort_order")
        .range(offset || 0, (offset || 0) + (batch_size || 50) - 1);

      if (error) throw error;

      const emojiRegex = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2702}-\u{27B0}\u{24C2}-\u{1F251}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{FE00}-\u{FE0F}\u{200D}\u{2B50}\u{2B55}\u{23CF}\u{23E9}-\u{23F3}\u{23F8}-\u{23FA}\u{200B}\u{2934}-\u{2935}\u{3030}\u{25AA}-\u{25FE}\u{2B1B}-\u{2B1C}]+/gu;
      const specialChars = /[✠■▏⟏⟓]/g;

      let updated = 0, skipped = 0;
      for (const prod of products || []) {
        let blocks;
        try {
          blocks = typeof prod.description_bn === "string" ? JSON.parse(prod.description_bn) : prod.description_bn;
        } catch { skipped++; continue; }

        let contentBlocks: any[], isWrapped = false;
        if (blocks && typeof blocks === "object" && !Array.isArray(blocks) && blocks.content_blocks) {
          contentBlocks = blocks.content_blocks; isWrapped = true;
        } else if (Array.isArray(blocks)) {
          contentBlocks = blocks;
        } else { skipped++; continue; }

        const dividerIdx = contentBlocks.findIndex((b: any) => b?.type === "divider");
        if (dividerIdx === -1) { skipped++; continue; }

        let changed = false;
        const cleanText = (text: string): string => {
          let cleaned = text.replace(emojiRegex, "").replace(specialChars, "");
          return cleaned.replace(/ {2,}/g, " ").trim();
        };

        for (let i = dividerIdx + 1; i < contentBlocks.length; i++) {
          const b = contentBlocks[i];
          if (!b || typeof b !== "object") continue;
          for (const key of ["content", "text", "title", "icon", "emoji"]) {
            if (typeof b[key] === "string") {
              const original = b[key];
              const cleaned = cleanText(original);
              if (cleaned !== original) { b[key] = cleaned; changed = true; }
            }
          }
          if (b.type === "list" && Array.isArray(b.items)) {
            for (let j = 0; j < b.items.length; j++) {
              if (typeof b.items[j] === "string") {
                const original = b.items[j];
                const cleaned = cleanText(original);
                if (cleaned !== original) { b.items[j] = cleaned; changed = true; }
              }
            }
          }
        }

        if (changed) {
          const newDesc = isWrapped
            ? (blocks.content_blocks = contentBlocks, JSON.stringify(blocks))
            : JSON.stringify(contentBlocks);
          const { error: updateError } = await supabase.from("products").update({ description_bn: newDesc }).eq("id", prod.id);
          if (!updateError) updated++;
        }
      }

      return new Response(JSON.stringify({ updated, skipped, total: products?.length || 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "humanize") {
      // Fetch products
      const { data: products, error } = await supabase
        .from("products")
        .select("id, name, description_bn")
        .eq("is_active", true)
        .not("description_bn", "is", null)
        .order("sort_order")
        .range(offset || 0, (offset || 0) + (batch_size || 10) - 1);

      if (error) throw error;

      let updated = 0, skipped = 0, errors = 0;
      const results: any[] = [];

      for (const prod of products || []) {
        let blocks;
        try {
          blocks = typeof prod.description_bn === "string" ? JSON.parse(prod.description_bn) : prod.description_bn;
        } catch { skipped++; continue; }

        let contentBlocks: any[], isWrapped = false;
        if (blocks && typeof blocks === "object" && !Array.isArray(blocks) && blocks.content_blocks) {
          contentBlocks = blocks.content_blocks; isWrapped = true;
        } else if (Array.isArray(blocks)) {
          contentBlocks = blocks;
        } else { skipped++; continue; }

        const dividerIdx = contentBlocks.findIndex((b: any) => b?.type === "divider");
        if (dividerIdx === -1) { skipped++; continue; }

        // Collect all English text blocks (after divider, before tags)
        const englishTexts: { index: number; field: string; text: string; listIdx?: number }[] = [];
        
        for (let i = dividerIdx + 1; i < contentBlocks.length; i++) {
          const b = contentBlocks[i];
          if (!b || typeof b !== "object") continue;
          
          // Skip the Tags block and branding footer
          if (b.type === "text" && typeof b.content === "string" && 
              (b.content.startsWith("Tags:") || b.content.includes("Best Printing"))) {
            continue;
          }

          for (const key of ["content", "text"]) {
            if (typeof b[key] === "string" && b[key].trim().length > 20) {
              englishTexts.push({ index: i, field: key, text: b[key] });
            }
          }

          if (b.type === "list" && Array.isArray(b.items)) {
            // Combine list items into one text for context
            const combined = b.items.join("\n• ");
            if (combined.length > 20) {
              englishTexts.push({ index: i, field: "list_items", text: combined });
            }
          }
        }

        if (englishTexts.length === 0) { skipped++; continue; }

        // Build a single prompt with all English text
        const combinedText = englishTexts.map((et, idx) => {
          if (et.field === "list_items") {
            return `[BLOCK ${idx} - LIST]\n• ${et.text}\n[/BLOCK ${idx}]`;
          }
          return `[BLOCK ${idx} - ${et.field.toUpperCase()}]\n${et.text}\n[/BLOCK ${idx}]`;
        }).join("\n\n");

        const userPrompt = `Product: "${prod.name}"\n\nRewrite each block below. Keep the [BLOCK N] markers in your output so I can parse them back. Keep bullet format for LIST blocks.\n\n${combinedText}`;

        try {
          const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${lovableApiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "google/gemini-2.5-flash-lite",
              messages: [
                { role: "system", content: HUMANIZE_SYSTEM_PROMPT },
                { role: "user", content: userPrompt },
              ],
            }),
          });

          if (!aiResponse.ok) {
            const errText = await aiResponse.text();
            console.error(`AI error for ${prod.id}: ${aiResponse.status} ${errText}`);
            errors++;
            results.push({ id: prod.id, name: prod.name, status: "ai_error", code: aiResponse.status });
            continue;
          }

          const aiData = await aiResponse.json();
          const rewrittenFull = aiData.choices?.[0]?.message?.content || "";

          // Parse blocks back
          let anyChanged = false;
          for (let idx = 0; idx < englishTexts.length; idx++) {
            const blockRegex = new RegExp(`\\[BLOCK ${idx}[^\\]]*\\]\\n?([\\s\\S]*?)\\n?\\[/BLOCK ${idx}\\]`);
            const match = rewrittenFull.match(blockRegex);
            if (!match) continue;

            const rewritten = match[1].trim();
            const et = englishTexts[idx];

            if (et.field === "list_items") {
              // Parse back to list items
              const newItems = rewritten.split("\n")
                .map((line: string) => line.replace(/^[•\-\*]\s*/, "").trim())
                .filter((line: string) => line.length > 0);
              if (newItems.length > 0) {
                contentBlocks[et.index].items = newItems;
                anyChanged = true;
              }
            } else {
              contentBlocks[et.index][et.field] = rewritten;
              anyChanged = true;
            }
          }

          if (anyChanged) {
            const newDesc = isWrapped
              ? (blocks.content_blocks = contentBlocks, JSON.stringify(blocks))
              : JSON.stringify(contentBlocks);
            const { error: updateError } = await supabase.from("products").update({ description_bn: newDesc }).eq("id", prod.id);
            if (!updateError) {
              updated++;
              results.push({ id: prod.id, name: prod.name, status: "updated" });
            } else {
              errors++;
              results.push({ id: prod.id, name: prod.name, status: "db_error" });
            }
          } else {
            skipped++;
            results.push({ id: prod.id, name: prod.name, status: "no_change" });
          }
        } catch (e) {
          console.error(`Error processing ${prod.id}:`, e);
          errors++;
          results.push({ id: prod.id, name: prod.name, status: "exception" });
        }

        // Small delay to avoid rate limits
        await new Promise(r => setTimeout(r, 500));
      }

      return new Response(JSON.stringify({ 
        updated, skipped, errors, total: products?.length || 0,
        results
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

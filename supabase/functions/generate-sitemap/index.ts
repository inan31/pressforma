import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/xml; charset=utf-8",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const siteBaseUrl = Deno.env.get("SITE_BASE_URL") || "https://example.com";
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch products with images
    const { data: products } = await supabase
      .from("products")
      .select("slug, updated_at, name_bn, name, product_images(image_url, alt_text, is_primary, sort_order)")
      .eq("is_active", true);

    // Fetch all active categories (both parent and sub-categories)
    const { data: categories } = await supabase
      .from("product_categories")
      .select("slug, updated_at")
      .eq("is_active", true);

    // Fetch blog posts
    const { data: posts } = await supabase
      .from("blog_posts")
      .select("slug, updated_at")
      .eq("is_published", true);

    const now = new Date().toISOString();

    const escapeXml = (str: string) =>
      str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url><loc>${siteBaseUrl}/</loc><lastmod>${now}</lastmod><priority>1.0</priority></url>
  <url><loc>${siteBaseUrl}/printing-products-service-bd</loc><lastmod>${now}</lastmod><priority>0.8</priority></url>
  <url><loc>${siteBaseUrl}/about</loc><lastmod>${now}</lastmod><priority>0.5</priority></url>
  <url><loc>${siteBaseUrl}/contact</loc><lastmod>${now}</lastmod><priority>0.5</priority></url>
  <url><loc>${siteBaseUrl}/printing-service-blog</loc><lastmod>${now}</lastmod><priority>0.7</priority></url>
  <url><loc>${siteBaseUrl}/our-customers</loc><lastmod>${now}</lastmod><priority>0.6</priority></url>
  <url><loc>${siteBaseUrl}/menu</loc><lastmod>${now}</lastmod><priority>0.3</priority></url>
  <url><loc>${siteBaseUrl}/terms-privacy</loc><lastmod>${now}</lastmod><priority>0.3</priority></url>
  <url><loc>${siteBaseUrl}/refund-policy</loc><lastmod>${now}</lastmod><priority>0.3</priority></url>`;

    // Products with image tags
    if (products) {
      for (const p of products) {
        if (p.slug) {
          xml += `\n  <url>
    <loc>${siteBaseUrl}/product/${p.slug}</loc>
    <lastmod>${p.updated_at || now}</lastmod>
    <priority>0.9</priority>`;

          // Add image tags
          const imgs = (p.product_images || [])
            .sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0));
          for (const img of imgs) {
            const imageUrl = img.image_url.startsWith("http")
              ? img.image_url
              : `${siteBaseUrl}${img.image_url.startsWith("/") ? "" : "/"}${img.image_url}`;
            const title = escapeXml(img.alt_text || p.name_bn || p.name || "");
            xml += `
    <image:image>
      <image:loc>${escapeXml(imageUrl)}</image:loc>
      <image:title>${title}</image:title>
    </image:image>`;
          }

          xml += `\n  </url>`;
        }
      }
    }

    // Categories
    if (categories) {
      for (const c of categories) {
        if (c.slug) {
          xml += `\n  <url><loc>${siteBaseUrl}/category/${c.slug}</loc><lastmod>${c.updated_at || now}</lastmod><priority>0.7</priority></url>`;
        }
      }
    }

    // Blog posts
    if (posts) {
      for (const b of posts) {
        if (b.slug) {
          xml += `\n  <url><loc>${siteBaseUrl}/printing-service-blog/${b.slug}</loc><lastmod>${b.updated_at || now}</lastmod><priority>0.6</priority></url>`;
        }
      }
    }

    xml += `\n</urlset>`;

    return new Response(xml, { headers: corsHeaders });
  } catch (error) {
    return new Response(`<error>${error.message}</error>`, {
      status: 500,
      headers: { "Content-Type": "application/xml" },
    });
  }
});

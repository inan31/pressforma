import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { checkRateLimit, recordSubmission } from "@/utils/rateLimit";
import { usePrerenderReady } from "@/hooks/usePrerenderReady";
import { Helmet } from "react-helmet-async";
import AppLayout from "@/components/app/AppLayout";
import { useProductBySlug, useRelatedProducts } from "@/hooks/useProducts";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import FloatingWhatsApp from "@/components/marketplace/FloatingWhatsApp";
import ProductCard from "@/components/marketplace/ProductCard";
import ProductModal from "@/components/marketplace/ProductModal";
import ImageLightbox from "@/components/ui/image-lightbox";
import ContentRenderer from "@/components/blog/ContentRenderer";
import type { ContentBlock } from "@/types/contentBlocks";
import { useState, useMemo, useEffect } from "react";
import {
  MessageCircle, Phone, ChevronRight, Package as PackageIcon,
  Star, Copy, Check, Home,
  Share2, Mail, Link as LinkIcon, Upload } from
"lucide-react";
import { FacebookIcon, XTwitterIcon, LinkedInIcon, InstagramIcon, MessengerIcon, WhatsAppIcon } from "@/components/icons/SocialIcons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Product } from "@/hooks/useProducts";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import ProductReviewsTab from "@/components/marketplace/ProductReviewsTab";
import { ensureTaka } from "@/utils/priceUtils";

const ProductDetailPage = () => {
  const { productSlug } = useParams();
  const { data: product, isLoading } = useProductBySlug(productSlug);
  const { data: settings } = useSiteSettings();
  usePrerenderReady(isLoading);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [selectedThumb, setSelectedThumb] = useState(0);
  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const [activeTab, setActiveTab] = useState<"description" | "quote" | "reviews">("description");
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);
  const [hoverRating, setHoverRating] = useState(0);
  const [selectedRating, setSelectedRating] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [codeCopied, setCodeCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [quoteFile, setQuoteFile] = useState<File | null>(null);
  const [quoteFileUploading, setQuoteFileUploading] = useState(false);
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({});

  // Reset all state when navigating between products
  useEffect(() => {
    setSelectedThumb(0);
    setLightboxIndex(0);
    setActiveTab("description");
    setSelectedOptions({});
    setCustomInputs({});
    setCodeCopied(false);
    setLinkCopied(false);
    setQuoteFile(null);
  }, [productSlug]);

  const { data: relatedProducts } = useRelatedProducts(
    product?.category_id || null,
    product?.id || "",
    product?.category?.parent_category_id || null
  );

  const { data: reviewStats = { count: 0, average: 0 } } = useQuery({
    queryKey: ["product-review-stats", product?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_reviews")
        .select("rating")
        .eq("product_id", product!.id)
        .eq("is_approved", true);
      if (error) throw error;
      const count = data?.length || 0;
      const average = count > 0
        ? data.reduce((sum, r) => sum + (r.rating || 0), 0) / count
        : 0;
      return { count, average: Math.round(average * 10) / 10 };
    },
    enabled: !!product?.id,
  });

  // Group product options by option_group
  const optionGroups = useMemo(() => {
    if (!product?.product_options?.length) return [];
    const groups: Record<string, {group: string;groupEn: string | null;values: {value: string;valueBn: string | null;}[];}> = {};
    const sorted = [...product.product_options].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    sorted.forEach((opt) => {
      if (!groups[opt.option_group]) {
        groups[opt.option_group] = { group: opt.option_group, groupEn: opt.option_group_en, values: [] };
      }
      groups[opt.option_group].values.push({ value: opt.option_value, valueBn: opt.option_value_bn });
    });
    return Object.values(groups);
  }, [product?.product_options]);

  const features = useMemo(() => {
    if (!product?.product_features?.length) return [];
    return [...product.product_features].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  }, [product?.product_features]);

  if (isLoading) {
    return (
      <AppLayout>
        <div className="max-w-lg lg:max-w-[1400px] mx-auto px-4 py-6">
          <Skeleton className="h-64 rounded-xl mb-4" />
          <Skeleton className="h-8 w-3/4 mb-2" />
          <Skeleton className="h-6 w-1/2 mb-4" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      </AppLayout>);

  }

  if (!product) {
    return (
      <AppLayout>
        <div className="text-center py-20 text-muted-foreground">প্রোডাক্ট পাওয়া যায়নি</div>
      </AppLayout>);

  }

  const images = (product.product_images || []).
  sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)).
  map((i) => i.image_url);
  // Safety guard: clamp selectedThumb to valid range
  const safeThumb = Math.min(selectedThumb, Math.max(0, images.length - 1));
  const specs = (product.product_specifications || []).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  const whatsappNumber = settings?.whatsapp_number || "8801349241386";
  const phoneNumber = settings?.phone_number || "8801349241386";

  const getPriceDisplay = () => {
    if (product.price_text) return ensureTaka(product.price_text);
    const min = product.price_range_min;
    const max = product.price_range_max;
    if (!min && !max) return null;
    if (min && max && min !== max) return `৳${min.toLocaleString()} - ৳${max.toLocaleString()}`;
    return `৳${(min || max || 0).toLocaleString()}`;
  };

  const priceDisplay = getPriceDisplay();

  const buildWhatsAppMessage = () => {
    let msg = "\u0986\u09B8\u09B8\u09BE\u09B2\u09BE\u09AE\u09C1 \u0986\u09B2\u09BE\u0987\u0995\u09C1\u09AE,\n\u0986\u09AE\u09BF \u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u0995\u09B0\u09A4\u09C7 \u099A\u09BE\u0987 /\u099C\u09BE\u09A8\u09A4\u09C7 \u099A\u09BE\u0987:\n\n";
    msg += `\u09AA\u09CD\u09B0\u09CB\u09A1\u09BE\u0995\u09CD\u099F: ${product.name_bn || product.name}`;
    if (product.sku) msg += `\n\u0995\u09CB\u09A1: ${product.sku}`;
    if (priceDisplay) {
      const unitText = product.price_unit_text ? (product.price_unit_text.trim().startsWith("/") ? ` ${product.price_unit_text.trim()}` : ` / ${product.price_unit_text.trim()}`) : "";
      msg += `\n\u09AE\u09C2\u09B2\u09CD\u09AF: ${priceDisplay}${unitText}`;
    }
    if (product.category) {
      const catParts: string[] = [];
      if (product.category.parent) catParts.push(product.category.parent.name_bn);
      catParts.push(product.category.name_bn);
      msg += `\n\u0995\u09CD\u09AF\u09BE\u099F\u09BE\u0997\u09B0\u09BF: ${catParts.join(" > ")}`;
    }
    // Build selected options, replacing with custom inputs where provided
    const finalOptions = { ...selectedOptions };
    Object.entries(customInputs).forEach(([group, value]) => {
      if (value.trim()) {
        finalOptions[group] = value.trim();
      }
    });
    const selected = Object.entries(finalOptions).filter(([, v]) => v);
    if (selected.length > 0) {
      msg += "\n\n\u09B8\u09BF\u09B2\u09C7\u0995\u09CD\u099F\u09C7\u09A1 \u0985\u09AA\u09B6\u09A8:";
      selected.forEach(([group, value]) => { msg += `\n\u25BA ${group}: ${value}`; });
    }
    if (product.moq_bn || product.moq) {
      msg += `\n\n${product.moq_bn || product.moq}`;
    }
    msg += "\n\n\u09A7\u09A8\u09CD\u09AF\u09AC\u09BE\u09A6\u0964";
    return msg;
  };

  const handleWhatsApp = () => {
    // Always use dynamic builder so the exact product name, category, price
    // and selected options are included in the WhatsApp message.
    const msg = buildWhatsAppMessage();
    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const handleCopyCode = () => {
    if (product.sku) {
      navigator.clipboard.writeText(product.sku);
      setCodeCopied(true);
      toast.success("কোড কপি হয়েছে!");
      setTimeout(() => setCodeCopied(false), 2000);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setLinkCopied(true);
    toast.success("লিংক কপি হয়েছে!");
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleShareFacebook = () => {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`, "_blank");
  };

  const handleShareTwitter = () => {
    window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(product.name_bn || product.name)}`, "_blank");
  };

  const handleShareEmail = () => {
    const subject = encodeURIComponent(`${product.name_bn || product.name} - দেখুন!`);
    const body = encodeURIComponent(`এই প্রোডাক্টটি দেখুন:\n${product.name_bn}\n${window.location.href}`);
    window.open(`mailto:?subject=${subject}&body=${body}`);
  };

  const handleShareLinkedIn = () => {
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`, "_blank");
  };

  const handleShareInstagram = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success("লিংক কপি হয়েছে! Instagram এ পেস্ট করুন");
  };

  const handleShareMessenger = () => {
    window.location.href = `fb-messenger://share/?link=${encodeURIComponent(window.location.href)}`;
  };
  const handleShareWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${product.name_bn || product.name}\n${window.location.href}`)}`, "_blank");
  };

  const handleQuoteSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const remaining = checkRateLimit("quotation", 45);
    if (remaining > 0) {
      toast.error(`অনুগ্রহ করে ${remaining} সেকেন্ড অপেক্ষা করুন`);
      return;
    }
    setQuoteSubmitting(true);
    const form = e.currentTarget;
    const formData = new FormData(form);
    try {
      let fileUrl: string | null = null;
      if (quoteFile) {
        setQuoteFileUploading(true);
        const ext = quoteFile.name.split('.').pop();
        const filePath = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: uploadError } = await supabase.storage.from('quotation-files').upload(filePath, quoteFile);
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage.from('quotation-files').getPublicUrl(filePath);
        fileUrl = urlData.publicUrl;
        setQuoteFileUploading(false);
      }
      const { error } = await supabase.from('quotation_requests' as any).insert({
        product_id: product?.id,
        product_name: product?.name_bn || product?.name,
        name: formData.get('name') as string,
        email: formData.get('email') as string,
        phone: formData.get('phone') as string,
        quantity: formData.get('quantity') as string,
        description: formData.get('description') as string,
        ...(fileUrl ? { file_url: fileUrl } : {}),
      });
      if (error) throw error;
      recordSubmission("quotation");
      toast.success("কোটেশন রিকোয়েস্ট পাঠানো হয়েছে!");
      form.reset();
      setQuoteFile(null);
    } catch {
      toast.error("সমস্যা হয়েছে, আবার চেষ্টা করুন");
    } finally {
      setQuoteSubmitting(false);
      setQuoteFileUploading(false);
    }
  };

  const productUrl = `https://printingsun.com/product/${product.slug}`;
  const productImage = images[0] ? (images[0].startsWith("http") ? images[0] : `https://printingsun.com${images[0].startsWith("/") ? "" : "/"}${images[0]}`) : undefined;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name_bn || product.name,
    description: product.short_description || product.description,
    image: productImage,
    sku: product.sku,
    url: productUrl,
    brand: {
      "@type": "Brand",
      name: "Sun Printing & Packaging"
    },
    category: product.category?.name_bn || product.category?.name || undefined,
    offers: (() => {
      const min = product.price_range_min;
      const max = product.price_range_max;
      const sellerInfo = { "@type": "Organization" as const, name: "Sun Printing & Packaging" };

      if (min && min > 0 && max && max > 0) {
        return {
          "@type": "AggregateOffer" as const,
          lowPrice: min,
          highPrice: max,
          offerCount: 1,
          priceCurrency: "BDT",
          availability: "https://schema.org/InStock",
          url: productUrl,
          seller: sellerInfo
        };
      }

      if (min && min > 0) {
        return {
          "@type": "Offer" as const,
          price: min,
          priceCurrency: "BDT",
          availability: "https://schema.org/InStock",
          url: productUrl,
          seller: sellerInfo
        };
      }

      // Try parsing price from price_text (e.g. "৳500 - ৳2000")
      const priceText = product.price_text || '';
      const priceNumbers = priceText.match(/[\d.]+/g);
      if (priceNumbers && priceNumbers.length > 0) {
        const parsedMin = parseFloat(priceNumbers[0]);
        const parsedMax = priceNumbers.length > 1 ? parseFloat(priceNumbers[priceNumbers.length - 1]) : null;
        if (parsedMax && parsedMax > parsedMin) {
          return {
            "@type": "AggregateOffer" as const,
            lowPrice: parsedMin,
            highPrice: parsedMax,
            offerCount: 1,
            priceCurrency: "BDT",
            availability: "https://schema.org/InStock",
            url: productUrl,
            seller: sellerInfo
          };
        }
        if (parsedMin > 0) {
          return {
            "@type": "Offer" as const,
            price: parsedMin,
            priceCurrency: "BDT",
            availability: "https://schema.org/InStock",
            url: productUrl,
            seller: sellerInfo
          };
        }
      }

      // Fallback: always provide an offer
      return {
        "@type": "Offer" as const,
        price: 0,
        priceCurrency: "BDT",
        availability: "https://schema.org/InStock",
        url: productUrl,
        seller: sellerInfo
      };
    })(),
    ...(reviewStats.count > 0 ? {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: reviewStats.average,
        reviewCount: reviewStats.count,
        bestRating: 5,
        worstRating: 1
      }
    } : {})
  };

  const breadcrumbItems = [
    { name: "হোম", url: "https://printingsun.com/" },
    { name: "প্রোডাক্ট", url: "https://printingsun.com/printing-products-service-bd" },
  ];
  if (product.category?.parent) {
    breadcrumbItems.push({
      name: product.category.parent.name_bn,
      url: `https://printingsun.com/printing-products-service-bd?category=${product.category.parent.slug}`
    });
  }
  if (product.category) {
    breadcrumbItems.push({
      name: product.category.name_bn,
      url: `https://printingsun.com/printing-products-service-bd?category=${product.category.parent ? product.category.parent.slug : product.category.slug}${product.category.parent ? `&sub=${product.category.slug}` : ''}`
    });
  }
  breadcrumbItems.push({ name: product.name_bn, url: productUrl });

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbItems.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url
    }))
  };

  const toggleOption = (group: string, value: string) => {
    setSelectedOptions((prev) => ({
      ...prev,
      [group]: prev[group] === value ? "" : value
    }));
    // Clear custom input when a fixed option is selected
    setCustomInputs((prev) => ({ ...prev, [group]: "" }));
  };

  const tabs = [
  { key: "description" as const, label: "বিবরণ" },
  { key: "quote" as const, label: "কোটেশন নিন" },
  { key: "reviews" as const, label: `রিভিউ (${reviewStats.count})` }];


  return (
    <AppLayout>
      <Helmet>
        <title>{product.meta_title || `${product.name_bn} | Sun Printing & Packaging`}</title>
        <meta name="description" content={product.meta_description || product.short_description || ""} />
        {product.meta_keywords && <meta name="keywords" content={product.meta_keywords} />}
        <meta property="og:title" content={product.meta_title || product.name_bn} />
        <meta property="og:description" content={product.meta_description || product.short_description || ""} />
        {(() => {
          const raw = product.og_image || images?.[0] || "";
          if (!raw) return null;
          const url = raw.startsWith("http") ? raw : `https://printingsun.com${raw.startsWith("/") ? "" : "/"}${raw}`;
          return <>
            <meta property="og:image" content={url} />
            <meta property="og:image:alt" content={product.name_bn || product.name} />
          </>;
        })()}
        <meta property="og:url" content={`https://printingsun.com/product/${product.slug}`} />
        <meta property="og:type" content="product" />
        <meta property="og:site_name" content="Sun Printing & Packaging" />
        <link rel="canonical" href={`https://printingsun.com/product/${product.slug}`} />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbJsonLd)}</script>
        <meta name="robots" content="index, follow" />
      </Helmet>

      <div className="max-w-lg lg:max-w-[1400px] mx-auto px-4 py-4 lg:py-8 lg:px-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-muted-foreground mb-5 flex-wrap bg-white dark:bg-card border border-[hsl(210,40%,85%)] dark:border-zinc-600 rounded-lg px-4 py-2.5 shadow-sm">
          <Link to="/" className="hover:text-primary transition-colors flex items-center">
            <Home size={16} />
          </Link>
          <ChevronRight size={14} className="opacity-40" />
          <Link to="/printing-products-service-bd" className="text-[hsl(220,60%,50%)] hover:underline transition-colors font-medium">প্রোডাক্ট</Link>
          {product.category?.parent &&
          <>
              <ChevronRight size={14} className="opacity-40" />
              <Link to={`/printing-products-service-bd?category=${product.category.parent.slug}`} className="text-[hsl(220,60%,50%)] hover:underline transition-colors font-medium">
                {product.category.parent.name_bn}
              </Link>
            </>
          }
          {product.category &&
          <>
              <ChevronRight size={14} className="opacity-40" />
              <Link to={`/printing-products-service-bd?category=${product.category.parent ? product.category.parent.slug : product.category.slug}${product.category.parent ? `&sub=${product.category.slug}` : ''}`} className="text-[hsl(220,60%,50%)] hover:underline transition-colors font-medium">
                {product.category.name_bn}
              </Link>
            </>
          }
          <ChevronRight size={14} className="opacity-40" />
          <span className="text-foreground font-semibold truncate max-w-[150px]">{product.name_bn}</span>
        </nav>

        {/* Hero: 2-column on desktop (image + info), sidebar separate */}
        <div className="lg:grid lg:grid-cols-[1fr_1.2fr] lg:gap-8">
          {/* Col 1: Image Gallery */}
          <div>
            {images.length > 0 ?
            <div className="space-y-3">
                <div
                className="aspect-square bg-muted rounded-2xl overflow-hidden cursor-pointer border border-border shadow-sm hover:shadow-md transition-shadow relative"
                onClick={() => {setLightboxIndex(safeThumb);setLightboxOpen(true);}}>

                  <img src={images[safeThumb]} alt={product.product_images?.[safeThumb]?.alt_text || product.name_bn} className="w-full h-full object-contain bg-white" decoding="async" />
                  {product.discount_percentage != null && product.discount_percentage > 0 && (
                    <span className="absolute top-3 left-3 bg-red-500 text-white text-[11px] px-2 py-0.5 rounded-full font-bold shadow-md">
                      {product.discount_percentage}% ছাড়
                    </span>
                  )}
                  {product.is_featured &&
                <span className="absolute top-3 right-3 bg-amber-500 text-white text-[9px] px-1.5 py-0.5 rounded-full font-bold shadow-md">
                      ★ Featured
                    </span>
                }
                </div>
                {images.length > 1 &&
              <div className="flex gap-2 overflow-x-auto pb-1">
                    {images.map((img, i) =>
                <div
                  key={i}
                  className={`w-16 h-16 shrink-0 bg-muted rounded-xl overflow-hidden cursor-pointer border-2 transition-all hover:scale-105 ${safeThumb === i ? "border-primary ring-2 ring-primary/30 shadow-sm" : "border-border"}`}
                  onClick={() => setSelectedThumb(i)}>

                        <img src={img} alt={product.product_images?.[i]?.alt_text || `${product.name_bn} - ছবি ${i + 1}`} className="w-full h-full object-contain bg-white" loading="lazy" decoding="async" />
                      </div>
                )}
                  </div>
              }
              </div> :

            <div className="aspect-square bg-muted rounded-2xl flex items-center justify-center text-muted-foreground border border-border">
                <PackageIcon className="w-16 h-16 opacity-30" />
              </div>
            }
          </div>

          {/* Col 2: Product Info */}
          <div className="mt-5 lg:mt-0 space-y-4">
            {/* Name */}
            <div>
              <h1 className="text-lg lg:text-2xl font-bold text-foreground leading-tight">{product.name_bn}</h1>
              <p className="text-xs text-muted-foreground/70 mt-0.5">{product.name}</p>
            </div>

            {/* Price */}
            {priceDisplay ?
            <div className="flex items-baseline flex-wrap gap-2 bg-primary/5 rounded-lg px-3 py-2">
                <p className="text-2xl lg:text-3xl font-extrabold text-primary">{priceDisplay}</p>
                {(product as any).original_price_text && (
                  <span className="text-base text-muted-foreground line-through">{ensureTaka((product as any).original_price_text)}</span>
                )}
                {product.price_unit_text && <span className="text-sm text-muted-foreground">{product.price_unit_text.trim().startsWith("/") ? product.price_unit_text : ` / ${product.price_unit_text}`}</span>}
              </div> :

            <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-700 text-xs px-3 py-1">
                <Phone size={12} className="mr-1" /> মূল্য জানতে যোগাযোগ করুন
              </Badge>
            }

            {/* Key Features */}
            {features.length > 0 && (
              <div className="text-sm text-foreground/85 leading-[1.8] whitespace-pre-line">
                {features.map(f => f.feature_text_bn || f.feature_text).join("\n")}
              </div>
            )}

            {/* Product Options (selectable badges) */}
            {optionGroups.length > 0 &&
            <div className="space-y-3 pt-1">
                <p className="text-[11px] text-muted-foreground bg-muted/50 border border-border rounded-lg px-3 py-1.5">
                  👇 পছন্দের অপশন সিলেক্ট করুন — WhatsApp মেসেজে অটো যুক্ত হবে
                </p>
                {optionGroups.map((group) => (
                    <div key={group.group}>
                      <p className="text-xs font-bold text-foreground mb-1.5">{group.group}:</p>
                      <div className="flex flex-wrap gap-2">
                        {group.values.map((v, i) => {
                          const displayValue = v.valueBn || v.value;
                          const isSelected = selectedOptions[group.group] === displayValue;
                          return (
                            <button
                              key={i}
                              onClick={() => toggleOption(group.group, displayValue)}
                              className={`px-4 py-2 text-xs rounded-lg border-2 font-semibold transition-all ${
                              isSelected ?
                              "border-primary bg-primary/10 text-primary shadow-sm ring-1 ring-primary/20" :
                              "border-border bg-background text-foreground hover:border-primary/40 hover:bg-muted/50"}`
                              }>
                              {displayValue}
                            </button>);
                        })}
                      </div>
                      <div className="mt-2">
                        <Input
                          type="text"
                          placeholder={`অথবা আপনার ${group.group} লিখুন`}
                          value={customInputs[group.group] || ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCustomInputs(prev => ({ ...prev, [group.group]: val }));
                            if (val.trim()) {
                              setSelectedOptions(prev => ({ ...prev, [group.group]: "" }));
                            }
                          }}
                          className="h-9 text-xs rounded-lg max-w-[280px]"
                        />
                      </div>
                    </div>
                  ))}
              </div>
            }

            {/* MOQ */}
            {(product.moq_bn || product.moq) &&
            <div className="flex items-start gap-2.5 text-sm bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 rounded-lg px-3.5 py-2.5">
                <PackageIcon size={18} className="text-amber-600 shrink-0 mt-0.5" />
                <span className="text-amber-800 dark:text-amber-300 text-xs whitespace-pre-line font-medium"><strong>{product.moq_bn || product.moq}</strong></span>
              </div>
            }

            {/* Product Code */}
            {product.sku &&
            <div className="flex items-center gap-3 bg-muted/40 border border-border rounded-lg px-3 py-2">
                <span className="text-xs text-muted-foreground">প্রোডাক্ট কোড:</span>
                <span className="text-sm font-bold font-mono text-foreground">{product.sku}</span>
                <button
                onClick={handleCopyCode}
                className="ml-auto p-1 hover:bg-muted rounded transition-colors"
                title="কোড কপি করুন">

                  {codeCopied ? <Check size={14} className="text-green-600" /> : <Copy size={14} className="text-muted-foreground" />}
                </button>
              </div>
            }

            {/* CTA Buttons */}
            <div className="space-y-1.5 pt-1">
              <div className="flex gap-2">
                <Button
                  onClick={handleWhatsApp}
                  className="flex-1 bg-[#25D366] hover:bg-[#20bd5a] text-white h-10 lg:h-11 text-sm gap-2 rounded-xl font-bold shadow-md hover:shadow-lg transition-all">
                  <MessageCircle size={16} />
                  WhatsApp অর্ডার
                </Button>
                <Button
                  variant="outline"
                  className="h-10 lg:h-11 px-4 text-sm gap-2 rounded-xl font-bold border-2"
                  onClick={() => window.open(`tel:${phoneNumber}`)}>
                  <Phone size={16} />
                  কল
                </Button>
              </div>
              <p className="text-[10px] text-muted-foreground text-center">সিলেক্ট করা অপশনসহ মেসেজ পাঠাবে</p>
            </div>

            {/* Share Now */}
            <div className="flex items-center gap-3 pt-1">
              <span className="text-xs font-semibold text-muted-foreground">শেয়ার করুন:</span>
              <div className="flex gap-1.5">
                <button onClick={handleShareFacebook} className="w-7 h-7 rounded-full bg-[#1877F2] text-white flex items-center justify-center hover:opacity-80 transition-opacity" title="Facebook">
                  <FacebookIcon size={13} />
                </button>
                <button onClick={handleShareMessenger} className="w-7 h-7 rounded-full bg-[#0099FF] text-white flex items-center justify-center hover:opacity-80 transition-opacity" title="Messenger">
                  <MessengerIcon size={13} />
                </button>
                <button onClick={handleShareWhatsApp} className="w-7 h-7 rounded-full bg-[#25D366] text-white flex items-center justify-center hover:opacity-80 transition-opacity" title="WhatsApp">
                  <WhatsAppIcon size={13} />
                </button>
                <button onClick={handleShareTwitter} className="w-7 h-7 rounded-full bg-foreground text-background flex items-center justify-center hover:opacity-80 transition-opacity" title="X (Twitter)">
                  <XTwitterIcon size={13} />
                </button>
                <button onClick={handleShareLinkedIn} className="w-7 h-7 rounded-full bg-[#0A66C2] text-white flex items-center justify-center hover:opacity-80 transition-opacity" title="LinkedIn">
                  <LinkedInIcon size={13} />
                </button>
                <button onClick={handleShareInstagram} className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center hover:opacity-80 transition-opacity" title="Instagram">
                  <InstagramIcon size={13} />
                </button>
                <button onClick={handleShareEmail} className="w-7 h-7 rounded-full bg-red-500 text-white flex items-center justify-center hover:opacity-80 transition-opacity" title="Gmail">
                  <Mail size={13} />
                </button>
                <button onClick={handleCopyLink} className="w-7 h-7 rounded-full bg-muted border border-border text-foreground flex items-center justify-center hover:bg-muted/70 transition-colors" title="Copy Link">
                  {linkCopied ? <Check size={13} className="text-green-600" /> : <LinkIcon size={13} />}
                </button>
              </div>
            </div>

            {/* Meta: Category, Tags */}
            <div className="space-y-2 pt-2 border-t border-border">
              {product.category &&
              <div className="flex items-center gap-2 text-xs flex-wrap">
                  <span className="text-muted-foreground">ক্যাটাগরি:</span>
                  {product.category.parent && (
                    <>
                      <Link to={`/printing-products-service-bd?category=${product.category.parent.slug}`}>
                        <Badge variant="secondary" className="text-[10px] font-semibold hover:bg-secondary/60 cursor-pointer">{product.category.parent.name_bn}</Badge>
                      </Link>
                      <ChevronRight size={10} className="text-muted-foreground" />
                    </>
                  )}
                  <Link to={`/printing-products-service-bd?category=${product.category.parent ? product.category.parent.slug : product.category.slug}${product.category.parent ? `&sub=${product.category.slug}` : ''}`}>
                    <Badge variant="secondary" className="text-[10px] font-semibold hover:bg-secondary/60 cursor-pointer">{product.category.name_bn}</Badge>
                  </Link>
                </div>
              }
            </div>
          </div>
        </div>

        {/* ===== Tabs Section ===== */}
        <div className="mt-8 lg:mt-12">
          <div className="flex border-2 border-border rounded-xl overflow-hidden">
            {tabs.map((tab, idx) =>
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 py-3 text-xs lg:text-sm font-semibold text-center transition-all whitespace-nowrap ${
              idx > 0 ? "border-l-2 border-border" : ""} ${

              activeTab === tab.key ?
              "bg-primary text-primary-foreground shadow-inner" :
              "bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground"}`
              }>

                {tab.label}
              </button>
            )}
          </div>

          <div className="py-6 lg:py-8">
            {/* Description Tab */}
            {activeTab === "description" &&
            <div className="max-w-4xl">
                {(product.description_bn || product.description) ? (
                  <div className="bg-card border-2 border-gray-400 dark:border-zinc-500 rounded-2xl overflow-hidden shadow-sm">
                    <div className="px-5 py-3.5 border-b-2 border-gray-400 dark:border-zinc-500">
                      <h2 className="text-base font-bold text-foreground">বিবরণ</h2>
                    </div>
                    <div className="p-5">
                      {(() => {
                        // Try parsing description_bn as JSON ContentBlock[]
                        if (product.description_bn) {
                          try {
                            const parsed = JSON.parse(product.description_bn);
                            const blocks = Array.isArray(parsed) ? parsed : parsed?.content_blocks;
                            if (Array.isArray(blocks)) {
                              return <ContentRenderer blocks={blocks as ContentBlock[]} />;
                            }
                          } catch {
                            // Not JSON — render as plain text
                          }
                          return <div className="text-sm text-foreground/85 leading-[1.8] whitespace-pre-line">{product.description_bn}</div>;
                        }
                        if (product.description) {
                          return <div className="text-sm text-foreground/80 leading-[1.8] whitespace-pre-line">{product.description}</div>;
                        }
                        return null;
                      })()}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <PackageIcon className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    <p className="text-sm">এই প্রোডাক্টের কোনো বিবরণ নেই</p>
                  </div>
                )}
              </div>
            }

            {/* Quote Tab */}
            {activeTab === "quote" &&
            <div className="max-w-3xl">
                <div className="bg-card border-2 border-gray-400 dark:border-zinc-500 rounded-2xl overflow-hidden shadow-sm">
                  <div className="px-5 py-3.5 border-b-2 border-gray-400 dark:border-zinc-500">
                    <h2 className="text-base font-bold text-foreground">কোটেশন রিকোয়েস্ট ফর্ম</h2>
                  </div>
                  <form onSubmit={handleQuoteSubmit} className="p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <Label className="text-sm font-semibold mb-2 block">নাম *</Label>
                        <Input name="name" required placeholder="আপনার নাম" className="rounded-xl" />
                      </div>
                      <div>
                        <Label className="text-sm font-semibold mb-2 block">ইমেইল *</Label>
                        <Input name="email" type="email" required placeholder="আপনার ইমেইল" className="rounded-xl" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <Label className="text-sm font-semibold mb-2 block">ফোন নম্বর *</Label>
                        <Input name="phone" required placeholder="01XXXXXXXXX" className="rounded-xl" />
                      </div>
                      <div>
                        <Label className="text-sm font-semibold mb-2 block">পরিমাণ</Label>
                        <Input name="quantity" placeholder="যেমন: ১০০০ পিস" className="rounded-xl" />
                      </div>
                    </div>
                    <div>
                      <Label className="text-sm font-semibold mb-2 block">প্রজেক্ট বিবরণ</Label>
                      <Textarea name="description" placeholder="আপনার প্রজেক্ট সম্পর্কে বিস্তারিত লিখুন..." rows={4} className="rounded-xl resize-none" />
                    </div>
                    <div>
                      <Label className="text-sm font-semibold mb-2 block">ডিজাইন/ছবি আপলোড (ঐচ্ছিক)</Label>
                      <div className="relative">
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          onChange={(e) => setQuoteFile(e.target.files?.[0] || null)}
                          className="hidden"
                          id="quote-file-detail"
                        />
                        <label
                          htmlFor="quote-file-detail"
                          className="flex items-center gap-2 px-4 py-2.5 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary/40 hover:bg-muted/30 transition-all"
                        >
                          <Upload size={16} className="text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">
                            {quoteFile ? quoteFile.name : "ছবি বা PDF আপলোড করুন"}
                          </span>
                        </label>
                      </div>
                    </div>
                    <Button type="submit" disabled={quoteSubmitting} className="h-11 px-8 text-sm font-bold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-md">
                      {quoteSubmitting ? "পাঠানো হচ্ছে..." : "GET YOUR QUOTE"}
                    </Button>
                  </form>
                </div>
              </div>
            }

            {/* Reviews Tab */}
            {activeTab === "reviews" &&
            <div className="max-w-3xl">
                <ProductReviewsTab productId={product.id} productName={product.name_bn || product.name} />
              </div>
            }
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts && relatedProducts.length > 0 &&
        <div className="mt-10 lg:mt-14 border-t-[3px] border-gray-400 dark:border-zinc-500 pt-8">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl lg:text-2xl font-bold text-foreground">আপনি এটাও পছন্দ করতে পারেন</h2>
                <div className="w-20 h-1 bg-primary rounded-full mt-2" />
              </div>
              <Link to={`/printing-products-service-bd?category=${product.category?.parent?.slug || product.category?.slug || ''}${product.category?.parent ? `&sub=${product.category.slug}` : ''}`} className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground font-bold text-xs px-5 py-2 rounded-full shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all flex items-center gap-1">
                আরো দেখুন <ChevronRight size={14} />
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
              {relatedProducts.map((rp) =>
            <ProductCard key={rp.id} product={rp} onViewDetails={() => setModalProduct(rp)} />
            )}
            </div>
          </div>
        }
      </div>

      <ImageLightbox
        images={images}
        currentIndex={lightboxIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        onIndexChange={(i) => { setLightboxIndex(i); setSelectedThumb(i); }} />


      <ProductModal
        product={modalProduct}
        open={!!modalProduct}
        onOpenChange={(open) => {if (!open) setModalProduct(null);}}
        whatsappNumber={whatsappNumber}
        phoneNumber={phoneNumber} />


      <FloatingWhatsApp />
    </AppLayout>);

};

export default ProductDetailPage;
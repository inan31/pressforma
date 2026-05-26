import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { checkRateLimit, recordSubmission } from "@/utils/rateLimit";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { X, Share2, ChevronLeft, ChevronRight, MessageCircle, Phone, ExternalLink, Package, Star, Copy, Check, Upload, Mail, Link as LinkIcon } from "lucide-react";
import { FacebookIcon, XTwitterIcon, LinkedInIcon, InstagramIcon, MessengerIcon, WhatsAppIcon } from "@/components/icons/SocialIcons";
import { Product, useProductBySlug } from "@/hooks/useProducts";
import { supabase } from "@/integrations/supabase/client";
import ImageLightbox from "@/components/ui/image-lightbox";
import ContentRenderer from "@/components/blog/ContentRenderer";
import type { ContentBlock } from "@/types/contentBlocks";
import { toast } from "sonner";
import ProductReviewsTab from "@/components/marketplace/ProductReviewsTab";
import { ensureTaka } from "@/utils/priceUtils";

interface ProductModalProps {
  product: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  whatsappNumber?: string;
  phoneNumber?: string;
}

const ProductModal = ({ product: productProp, open, onOpenChange, whatsappNumber, phoneNumber }: ProductModalProps) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"description" | "quote" | "reviews">("description");
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [codeCopied, setCodeCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [quoteFile, setQuoteFile] = useState<File | null>(null);
  const [quoteFileUploading, setQuoteFileUploading] = useState(false);
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({});
  const historyPushedRef = useRef(false);

  // Stable close handler for lightbox — never recreated
  const handleLightboxClose = useCallback(() => setLightboxOpen(false), []);

  // Back button closes modal — uses e.state to decide
  const handlePopState = useCallback((e: PopStateEvent) => {
    // e.state?.modal === true means we're AT the modal's own history entry
    // (lightbox just went back) — don't close modal
    if (e.state?.modal === true) return;
    // Past the modal entry — close modal
    historyPushedRef.current = false;
    onOpenChange(false);
  }, [onOpenChange]);

  useEffect(() => {
    if (open) {
      window.history.pushState({ modal: true }, "");
      historyPushedRef.current = true;
      window.addEventListener("popstate", handlePopState);
    }
    return () => {
      window.removeEventListener("popstate", handlePopState);
      if (historyPushedRef.current) {
        historyPushedRef.current = false;
        window.history.back();
      }
    };
  }, [open, handlePopState]);

  // Reset all state when product changes OR modal reopens
  useEffect(() => {
    if (!open) return;
    setCurrentImageIndex(0);
    setActiveTab("description");
    setSelectedOptions({});
    setCustomInputs({});
    setCodeCopied(false);
    setLinkCopied(false);
    setQuoteFile(null);
    setLightboxOpen(false);
  }, [productProp?.id, open]);

  // Fetch full product data with options, features, sections
  const { data: fullProduct } = useProductBySlug(open && productProp?.slug ? productProp.slug : undefined);
  const product = fullProduct || productProp;

  const { data: reviewCount = 0 } = useQuery({
    queryKey: ["product-review-count", product?.id],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("product_reviews")
        .select("*", { count: "exact", head: true })
        .eq("product_id", product!.id)
        .eq("is_approved", true);
      if (error) throw error;
      return count || 0;
    },
    enabled: !!product?.id && open,
  });

  // Group product options
  const optionGroups = useMemo(() => {
    if (!product?.product_options?.length) return [];
    const groups: Record<string, { group: string; values: { value: string; valueBn: string | null }[] }> = {};
    const sorted = [...product.product_options].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    sorted.forEach((opt) => {
      if (!groups[opt.option_group]) {
        groups[opt.option_group] = { group: opt.option_group, values: [] };
      }
      groups[opt.option_group].values.push({ value: opt.option_value, valueBn: opt.option_value_bn });
    });
    return Object.values(groups);
  }, [product?.product_options]);

  const features = useMemo(() => {
    if (!product?.product_features?.length) return [];
    return [...product.product_features].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  }, [product?.product_features]);

  const toggleOption = (group: string, value: string) => {
    setSelectedOptions((prev) => ({ ...prev, [group]: prev[group] === value ? "" : value }));
    setCustomInputs((prev) => ({ ...prev, [group]: "" }));
  };

  if (!product) return null;

  const images = (product.product_images || []).
  sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)).
  map((i) => i.image_url);

  const specs = (product.product_specifications || []).
  sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

  const getPriceDisplay = () => {
    if (product.price_text) return ensureTaka(product.price_text);
    const min = product.price_range_min;
    const max = product.price_range_max;
    if (!min && !max) return "মূল্য জানতে যোগাযোগ করুন";
    if (min && max && min !== max) return `৳${min.toLocaleString()} - ৳${max.toLocaleString()}`;
    return `৳${(min || max || 0).toLocaleString()}`;
  };

  const getPriceDisplayText = () => {
    if (product.price_text) return ensureTaka(product.price_text);
    const min = product.price_range_min;
    const max = product.price_range_max;
    if (!min && !max) return null;
    if (min && max && min !== max) return `৳${min.toLocaleString()} - ৳${max.toLocaleString()}`;
    return `৳${(min || max || 0).toLocaleString()}`;
  };

  const buildWhatsAppMessage = () => {
    let msg = "\u0986\u09B8\u09B8\u09BE\u09B2\u09BE\u09AE\u09C1 \u0986\u09B2\u09BE\u0987\u0995\u09C1\u09AE,\n\u0986\u09AE\u09BF \u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u0995\u09B0\u09A4\u09C7 \u099A\u09BE\u0987 /\u099C\u09BE\u09A8\u09A4\u09C7 \u099A\u09BE\u0987:\n\n";
    msg += `\u09AA\u09CD\u09B0\u09CB\u09A1\u09BE\u0995\u09CD\u099F: ${product.name_bn || product.name}`;
    if (product.sku) msg += `\n\u0995\u09CB\u09A1: ${product.sku}`;
    const price = getPriceDisplayText();
    if (price) {
      const unitText = product.price_unit_text ? (product.price_unit_text.trim().startsWith("/") ? ` ${product.price_unit_text.trim()}` : ` / ${product.price_unit_text.trim()}`) : "";
      msg += `\n\u09AE\u09C2\u09B2\u09CD\u09AF: ${price}${unitText}`;
    }
    if (product.category) {
      const catParts: string[] = [];
      if (product.category.parent) catParts.push(product.category.parent.name_bn);
      catParts.push(product.category.name_bn);
      msg += `\n\u0995\u09CD\u09AF\u09BE\u099F\u09BE\u0997\u09B0\u09BF: ${catParts.join(" > ")}`;
    }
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
    window.open(`https://wa.me/${whatsappNumber || "8801349241386"}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const handleCopyCode = () => {
    if (product.sku) {
      navigator.clipboard.writeText(product.sku);
      setCodeCopied(true);
      toast.success("কোড কপি হয়েছে!");
      setTimeout(() => setCodeCopied(false), 2000);
    }
  };

  const handleCall = () => {
    window.open(`tel:${phoneNumber || whatsappNumber || "8801349241386"}`);
  };

  const handleShare = () => {
    const detailUrl = product.slug ? `${window.location.origin}/product/${product.slug}` : window.location.href;
    if (navigator.share) {
      navigator.share({
        title: product.name_bn || product.name,
        text: `${product.name_bn} - Sun Printing & Packaging`,
        url: detailUrl
      });
    }
  };

  const shareUrl = product.slug ? `${window.location.origin}/product/${product.slug}` : window.location.href;

  const handleShareFacebook = () => {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, "_blank");
  };
  const handleShareTwitter = () => {
    window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(product.name_bn || product.name)}`, "_blank");
  };
  const handleShareLinkedIn = () => {
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`, "_blank");
  };
  const handleShareMessenger = () => {
    window.location.href = `fb-messenger://share/?link=${encodeURIComponent(shareUrl)}`;
  };
  const handleShareWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${product.name_bn || product.name}\n${shareUrl}`)}`, "_blank");
  };
  const handleShareInstagram = () => {
    navigator.clipboard.writeText(shareUrl);
    toast.success("লিংক কপি হয়েছে! Instagram এ পেস্ট করুন");
  };
  const handleShareEmail = () => {
    const subject = encodeURIComponent(`${product.name_bn || product.name} - দেখুন!`);
    const body = encodeURIComponent(`এই প্রোডাক্টটি দেখুন:\n${product.name_bn}\n${shareUrl}`);
    window.open(`mailto:?subject=${subject}&body=${body}`);
  };
  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setLinkCopied(true);
    toast.success("লিংক কপি হয়েছে!");
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const handlePrevImage = () => {
    setCurrentImageIndex((prev) => prev > 0 ? prev - 1 : images.length - 1);
  };
  const handleNextImage = () => {
    setCurrentImageIndex((prev) => prev < images.length - 1 ? prev + 1 : 0);
  };

  const goToDetailPage = () => {
    historyPushedRef.current = false;
    window.removeEventListener("popstate", handlePopState);
    onOpenChange(false);
    if (product.slug) {
      navigate(`/product/${product.slug}`);
    }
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
        product_id: product.id,
        product_name: product.name_bn || product.name,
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

  const tabs = [
  { key: "description" as const, label: "বিবরণ" },
  { key: "quote" as const, label: "কোটেশন নিন" },
  { key: "reviews" as const, label: `রিভিউ (${reviewCount})` }];


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="w-full h-[100dvh] max-w-full max-h-full m-0 p-0 bg-background border-0 rounded-none overflow-hidden flex flex-col lg:w-[680px] lg:max-w-[680px] lg:h-auto lg:max-h-[90vh] lg:rounded-2xl lg:border lg:border-border lg:shadow-2xl"
        hideCloseButton>

        <DialogTitle className="sr-only">{product.name_bn || product.name}</DialogTitle>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-background shrink-0 lg:rounded-t-2xl">
          <button onClick={() => onOpenChange(false)} className="p-1 hover:bg-muted/50 rounded-lg transition-colors">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
          <h1 className="text-base font-bold text-foreground">প্রোডাক্ট বিবরণ</h1>
          <button onClick={handleShare} className="p-2 bg-muted/50 rounded-lg hover:bg-muted transition-colors">
            <Share2 className="w-5 h-5 text-foreground" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto pb-52">
          <div className="px-4 pt-1 pb-4 space-y-3">
            {/* Image Gallery -- proportional */}
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="relative aspect-[4/3] bg-muted">
                {images.length > 0 ?
                <img
                  src={images[currentImageIndex]}
                  alt={product.name}
                  className="absolute inset-0 w-full h-full object-contain bg-white cursor-pointer"
                  onClick={() => setLightboxOpen(true)} /> :

                <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                    <Package className="w-16 h-16 opacity-30" />
                  </div>
                }

                {/* Badges */}
                {product.discount_percentage != null && product.discount_percentage > 0 && (
                  <span className="absolute top-2 left-2 z-10 bg-red-500 text-white text-[11px] px-2 py-0.5 rounded-full font-bold shadow-sm">
                    {product.discount_percentage}% ছাড়
                  </span>
                )}
                {product.is_featured &&
                <span className="absolute top-2 right-2 z-10 bg-amber-500 text-white text-[9px] px-1.5 py-0.5 rounded-full font-bold">
                    ★ Featured
                  </span>
                }

                {images.length > 1 &&
                <>
                    <button onClick={handlePrevImage} className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-background/80 border border-border rounded-full flex items-center justify-center hover:bg-background z-10">
                      <ChevronLeft className="w-4 h-4 text-foreground" />
                    </button>
                    <button onClick={handleNextImage} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-background/80 border border-border rounded-full flex items-center justify-center hover:bg-background z-10">
                      <ChevronRight className="w-4 h-4 text-foreground" />
                    </button>
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 bg-black/50 backdrop-blur-sm rounded-full text-white text-xs font-medium">
                      {currentImageIndex + 1} / {images.length}
                    </div>
                  </>
                }
              </div>

              {/* Product Name & Price inside card */}
              <div className="p-3 bg-card border-t border-border">
                <h2 className="text-sm font-bold text-foreground leading-tight">{product.name_bn || product.name}</h2>
                {product.name_bn && <p className="text-[11px] text-muted-foreground mt-0.5">{product.name}</p>}
                <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5 mt-1.5">
                  <span className="text-base font-extrabold text-primary">{getPriceDisplay()}</span>
                  {(product as any).original_price_text && (
                    <span className="text-xs text-muted-foreground line-through">{ensureTaka((product as any).original_price_text)}</span>
                  )}
                  {product.price_unit_text && <span className="text-[10px] font-normal text-muted-foreground">{product.price_unit_text.trim().startsWith("/") ? product.price_unit_text : ` / ${product.price_unit_text}`}</span>}
                </div>
                {/* Key Features */}
                {features.length > 0 && (
                  <div className="mt-2 text-[11px] text-foreground/85 leading-[1.8] whitespace-pre-line">
                    {features.map(f => f.feature_text_bn || f.feature_text).join("\n")}
                  </div>
                )}

                {/* Product Options */}
                {optionGroups.length > 0 && (
                  <div className="mt-2 space-y-2">
                    <p className="text-[9px] text-muted-foreground bg-muted/50 border border-border rounded px-2 py-1">
                      👇 অপশন সিলেক্ট করুন — WhatsApp মেসেজে অটো যুক্ত হবে
                    </p>
                    {optionGroups.map((group) => (
                        <div key={group.group}>
                          <p className="text-[10px] font-bold text-foreground mb-1">{group.group}:</p>
                          <div className="flex flex-wrap gap-1.5">
                            {group.values.map((v, i) => {
                              const displayValue = v.valueBn || v.value;
                              const isSelected = selectedOptions[group.group] === displayValue;
                              return (
                                <button
                                  key={i}
                                  onClick={() => toggleOption(group.group, displayValue)}
                                  className={`px-2 py-1 text-[10px] rounded border font-medium transition-all ${
                                    isSelected
                                      ? "border-primary bg-primary/10 text-primary"
                                      : "border-border bg-background text-foreground hover:border-primary/40"
                                  }`}
                                >
                                  {displayValue}
                                </button>
                              );
                            })}
                          </div>
                          <div className="mt-1.5">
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
                              className="h-7 text-[10px] rounded max-w-[220px]"
                            />
                          </div>
                        </div>
                      ))}
                  </div>
                )}

                {/* MOQ */}
                {(product.moq_bn || product.moq) && (
                  <div className="flex items-center gap-2 mt-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 rounded-lg px-2 py-1.5">
                    <Package size={13} className="text-amber-600 shrink-0" />
                    <span className="text-amber-800 dark:text-amber-300 text-[10px] whitespace-pre-line"><strong>{product.moq_bn || product.moq}</strong></span>
                  </div>
                )}

                {/* Product Code */}
                {product.sku && (
                  <div className="flex items-center gap-2 mt-2 bg-muted/40 rounded-lg px-2 py-1.5">
                    <span className="text-[10px] text-muted-foreground">কোড:</span>
                    <span className="text-[11px] font-bold font-mono text-foreground">{product.sku}</span>
                    <button onClick={handleCopyCode} className="ml-auto p-0.5 hover:bg-muted rounded">
                      {codeCopied ? <Check size={12} className="text-green-600" /> : <Copy size={12} className="text-muted-foreground" />}
                    </button>
                  </div>
                )}

                {/* Meta: Category */}
                <div className="space-y-1.5 mt-2 pt-2 border-t border-border">
                  {product.category && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] text-muted-foreground">ক্যাটাগরি:</span>
                      {product.category.parent && (
                        <>
                          <Badge
                            variant="secondary"
                            className="text-[10px] px-2 py-0 cursor-pointer hover:bg-primary/10"
                            onClick={() => {
                              historyPushedRef.current = false;
                              window.removeEventListener("popstate", handlePopState);
                              onOpenChange(false);
                              if (product.category?.parent?.slug) navigate(`/printing-products-service-bd?category=${product.category.parent.slug}`);
                            }}
                          >
                            {product.category.parent.name_bn}
                          </Badge>
                          <ChevronRight size={10} className="text-muted-foreground" />
                        </>
                      )}
                      <Badge
                        variant="secondary"
                        className="text-[10px] px-2 py-0 cursor-pointer hover:bg-primary/10"
                        onClick={() => {
                          historyPushedRef.current = false;
                          window.removeEventListener("popstate", handlePopState);
                          onOpenChange(false);
                          if (product.category?.slug) {
                            const url = product.category.parent?.slug
                              ? `/printing-products-service-bd?category=${product.category.parent.slug}&sub=${product.category.slug}`
                              : `/printing-products-service-bd?category=${product.category.slug}`;
                            navigate(url);
                          }
                        }}
                      >
                        {product.category.name_bn}
                      </Badge>
                    </div>
                  )}
                </div>

                {/* Share Buttons */}
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-border flex-wrap">
                  <span className="text-[10px] font-semibold text-muted-foreground">শেয়ার করুন:</span>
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

              </div>
            </div>

            <ImageLightbox
              images={images}
              currentIndex={currentImageIndex}
              isOpen={lightboxOpen}
              onClose={handleLightboxClose}
              onIndexChange={setCurrentImageIndex} />


            {/* Tab Headers -- Clean minimal style */}
            <div className="flex border border-border rounded-lg overflow-hidden">
              {tabs.map((tab, idx) =>
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex-1 py-2.5 text-[11px] font-semibold text-center transition-all whitespace-nowrap ${
                idx > 0 ? "border-l border-border" : ""} ${

                activeTab === tab.key ?
                "bg-primary text-primary-foreground" :
                "bg-muted/30 text-muted-foreground hover:bg-muted/60"}`
                }>

                  {tab.label}
                </button>
              )}
            </div>

            {/* ---- Description Tab ---- */}
            {activeTab === "description" &&
            <div>
                {(product.description_bn || product.description || specs.length > 0) ? (
                  <div className="bg-card border-2 border-gray-400 dark:border-zinc-500 rounded-xl overflow-hidden">
                    <div className="px-3 py-2.5 border-b-2 border-gray-400 dark:border-zinc-500">
                      <span className="text-xs font-bold text-foreground">বিবরণ</span>
                    </div>

                    <div className="p-3">
                      {(() => {
                        if (product.description_bn) {
                          try {
                            const parsed = JSON.parse(product.description_bn);
                            if (Array.isArray(parsed)) {
                              return <ContentRenderer blocks={parsed as ContentBlock[]} />;
                            }
                          } catch {
                            // Not JSON — render as plain text
                          }
                          return <p className="text-xs text-foreground leading-relaxed whitespace-pre-line">{product.description_bn}</p>;
                        }
                        if (product.description) {
                          return <p className="text-xs text-foreground/80 leading-relaxed whitespace-pre-line">{product.description}</p>;
                        }
                        return null;
                      })()}
                    </div>

                    {specs.length > 0 && (
                      <div>
                        {specs.map((spec, idx) => (
                          <div
                            key={spec.id}
                            className={`flex justify-between items-center px-3 py-2.5 text-xs ${idx % 2 === 0 ? "bg-muted/40" : "bg-card"} ${idx < specs.length - 1 ? "border-b border-border/50" : ""}`}>
                            <span className="text-muted-foreground">{spec.spec_name_bn || spec.spec_name}</span>
                            <span className="font-semibold text-foreground">{spec.spec_value_bn || spec.spec_value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-muted/30 border border-border rounded-xl p-6 text-center">
                    <Package className="w-10 h-10 mx-auto mb-2 text-muted-foreground/30" />
                    <p className="text-xs text-muted-foreground font-medium">কোনো বিবরণ নেই</p>
                  </div>
                )}
              </div>
            }

            {/* ---- Quote Tab ---- */}
            {activeTab === "quote" &&
            <div className="space-y-3">
                <div className="bg-card border-2 border-gray-400 dark:border-zinc-500 rounded-xl overflow-hidden">
                  <div className="px-3 py-2.5 border-b-2 border-gray-400 dark:border-zinc-500">
                    <span className="text-xs font-bold text-foreground">কোটেশন রিকোয়েস্ট ফর্ম</span>
                  </div>
                  <form onSubmit={handleQuoteSubmit} className="p-3 space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-[10px] font-semibold mb-1 block">নাম *</Label>
                        <Input name="name" required placeholder="আপনার নাম" className="h-8 text-xs rounded-lg" />
                      </div>
                      <div>
                        <Label className="text-[10px] font-semibold mb-1 block">ইমেইল *</Label>
                        <Input name="email" type="email" required placeholder="ইমেইল" className="h-8 text-xs rounded-lg" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-[10px] font-semibold mb-1 block">ফোন নম্বর *</Label>
                        <Input name="phone" required placeholder="01XXXXXXXXX" className="h-8 text-xs rounded-lg" />
                      </div>
                      <div>
                        <Label className="text-[10px] font-semibold mb-1 block">পরিমাণ</Label>
                        <Input name="quantity" placeholder="যেমন: ১০০০ পিস" className="h-8 text-xs rounded-lg" />
                      </div>
                    </div>
                    <div>
                      <Label className="text-[10px] font-semibold mb-1 block">প্রজেক্ট বিবরণ</Label>
                      <Textarea name="description" placeholder="আপনার প্রজেক্ট সম্পর্কে বিস্তারিত লিখুন..." rows={3} className="text-xs rounded-lg resize-none" />
                    </div>
                    <div>
                      <Label className="text-[10px] font-semibold mb-1 block">ডিজাইন/ছবি আপলোড (ঐচ্ছিক)</Label>
                      <div className="relative">
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          onChange={(e) => setQuoteFile(e.target.files?.[0] || null)}
                          className="hidden"
                          id="quote-file-modal"
                        />
                        <label
                          htmlFor="quote-file-modal"
                          className="flex items-center gap-2 px-3 py-2 border border-dashed border-border rounded-lg cursor-pointer hover:border-primary/40 hover:bg-muted/30 transition-all"
                        >
                          <Upload size={13} className="text-muted-foreground" />
                          <span className="text-[10px] text-muted-foreground">
                            {quoteFile ? quoteFile.name : "ছবি বা PDF আপলোড করুন"}
                          </span>
                        </label>
                      </div>
                    </div>
                    <Button type="submit" disabled={quoteSubmitting} className="w-full h-9 text-xs font-bold rounded-lg bg-primary text-primary-foreground">
                      {quoteSubmitting ? "পাঠানো হচ্ছে..." : "GET YOUR QUOTE"}
                    </Button>
                  </form>
                </div>
              </div>
            }

            {/* ---- Reviews Tab ---- */}
            {activeTab === "reviews" && <ProductReviewsTab productId={product.id} productName={product.name_bn || product.name} compact />}
          </div>
        </div>

        {/* Fixed Bottom CTA */}
        <div className="absolute bottom-0 left-0 right-0 bg-background border-t border-border lg:rounded-b-2xl px-3 pt-2 pb-3 space-y-2">
          {/* View Details button with bg */}
          {product.slug &&
          <Button onClick={goToDetailPage} variant="outline" className="w-full h-8 text-[11px] font-semibold rounded-lg border-2 border-primary/30 bg-primary/5 gap-1.5 text-primary hover:bg-primary/10">
              <ExternalLink size={13} />
              বিস্তারিত পেজ দেখুন
            </Button>
          }
          {/* Order CTA Card with green gradient */}
          <div className="border-2 border-dashed border-[#25D366]/40 rounded-xl p-3 text-center space-y-2 bg-gradient-to-b from-[#25D366]/5 to-[#25D366]/15">
            <p className="text-[11px] font-bold text-foreground">এখনই অর্ডার করুন!</p>
            <p className="text-[9px] text-muted-foreground -mt-1">সিলেক্ট করা অপশনসহ WhatsApp এ মেসেজ পাঠাবে</p>
            <div className="flex items-center justify-center gap-2">
              <Button onClick={handleWhatsApp} className="h-9 px-5 text-xs font-bold rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-md gap-1.5">
                <MessageCircle size={15} />
                WhatsApp অর্ডার
              </Button>
              <Button onClick={handleCall} variant="outline" className="h-9 px-4 text-xs font-bold rounded-full border-2 border-red-400 text-red-500 hover:bg-red-50 hover:text-red-600 gap-1.5">
                <Phone size={14} />
                কল করুন
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>);

};

export default ProductModal;
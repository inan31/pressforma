import { WhatsAppIcon } from "@/components/icons/SocialIcons";
import { useSiteSettings } from "@/hooks/useSiteSettings";

const FloatingWhatsApp = () => {
  const { data: settings } = useSiteSettings();
  const whatsappNumber = settings?.whatsapp_number || "8801349241386";

  const handleClick = () => {
    window.open(
      `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("আসসালামু আলাইকুম, Sun Printing & Packaging-এ স্বাগতম।\nআমি একটি প্রিন্টিং সার্ভিস সম্পর্কে জানতে চাই —\n\n► প্রোডাক্ট/সার্ভিস: \n► পরিমাণ (Quantity): \n► ডেলিভারি এলাকা: \n\nঅনুগ্রহ করে বিস্তারিত জানাবেন।")}`,
      "_blank"
    );
  };

  return (
    <button
      onClick={handleClick}
      className="fixed z-40 bottom-24 lg:bottom-8 right-4 w-14 h-14 bg-[#25D366] hover:bg-[#20bd5a] rounded-full shadow-lg hidden lg:flex items-center justify-center transition-all duration-300 hover:scale-110 animate-pulse-glow press-effect"
      aria-label="WhatsApp"
      style={{ "--tw-shadow-color": "#25D366" } as any}
    >
      <WhatsAppIcon size={28} className="text-white" />
    </button>
  );
};

export default FloatingWhatsApp;

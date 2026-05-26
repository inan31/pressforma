import { Button } from "@/components/ui/button";
import { MessageCircle, Phone } from "lucide-react";

const CTABanner = () => {
  const whatsapp = "8801349241386";
  const phone = "+8801349241386";

  return (
    <section
      className="w-full px-6 py-12 lg:py-20 text-center relative overflow-hidden"
      style={{
        background: "linear-gradient(135deg, hsl(259 80% 25%) 0%, hsl(240 70% 35%) 40%, hsl(200 75% 30%) 100%)",
      }}
    >
      {/* Decorative dots */}
      <div className="absolute inset-0 opacity-[0.06]" style={{
        backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)",
        backgroundSize: "20px 20px",
      }} />
      {/* Glow effect */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-32 bg-white/5 rounded-full blur-3xl" />

      <div className="relative z-10">
        <h2 className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-white mb-3">
          প্রিন্টিং অর্ডার করুন — দ্রুত ডেলিভারি
        </h2>
        <p className="text-white/70 text-sm lg:text-base mb-8 max-w-md mx-auto">
          ভিজিটিং কার্ড, ব্যানার, প্যাকেজিং বা যেকোনো প্রিন্টিং প্রোডাক্ট — এখনই WhatsApp বা কলে অর্ডার করুন
        </p>
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <Button
            size="lg"
            className="rounded-full px-8 py-3 bg-green-500 hover:bg-green-600 text-white gap-2 text-base font-bold shadow-lg shadow-green-500/30"
            onClick={() => window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent("আসসালামু আলাইকুম, Sun Printing & Packaging-এ স্বাগতম।\nআমি একটি প্রিন্টিং সার্ভিস সম্পর্কে জানতে চাই —\n\n► প্রোডাক্ট/সার্ভিস: \n► পরিমাণ (Quantity): \n► ডেলিভারি এলাকা: \n\nঅনুগ্রহ করে বিস্তারিত জানাবেন।")}`, "_blank")}
          >
            <MessageCircle size={20} />
            WhatsApp
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="rounded-full px-8 py-3 border-white/40 text-white hover:bg-white/10 gap-2 text-base font-bold"
            onClick={() => window.open(`tel:${phone}`, "_self")}
          >
            <Phone size={20} />
            কল করুন
          </Button>
        </div>
      </div>
    </section>
  );
};

export default CTABanner;

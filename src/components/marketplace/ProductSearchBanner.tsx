import { Package, Truck } from "lucide-react";
import logoCircle from "@/assets/logo-circle.png";

const ProductSearchBanner = () => {
  return (
    <section>
      <div
        className="relative overflow-hidden py-8 lg:py-12 px-4 lg:px-8 text-center"
        style={{
          background:
            "linear-gradient(135deg, hsl(150 50% 8%) 0%, hsl(155 45% 12%) 30%, hsl(160 40% 16%) 60%, hsl(165 35% 20%) 100%)",
        }}
      >
        <div
          className="absolute inset-0 opacity-20"
          style={{
            background:
              "radial-gradient(ellipse at 30% 20%, hsl(145 70% 40% / 0.3) 0%, transparent 50%)",
          }}
        />

        <div className="relative z-10 max-w-3xl mx-auto">
          <img src={logoCircle} alt="Sun Printing & Packaging" className="w-16 h-16 lg:w-20 lg:h-20 rounded-full object-cover bg-white shadow-lg mx-auto mb-4" />

          <div className="flex items-center justify-center gap-3 mb-4">
            <span className="inline-flex items-center gap-1.5 bg-white/10 backdrop-blur px-3 py-1 rounded-full text-xs lg:text-sm text-white/90">
              <Package className="w-3.5 h-3.5" />
              অসংখ্য প্রোডাক্ট
            </span>
            <span className="inline-flex items-center gap-1.5 bg-white/10 backdrop-blur px-3 py-1 rounded-full text-xs lg:text-sm text-white/90">
              <Truck className="w-3.5 h-3.5" />
              দ্রুত ডেলিভারি
            </span>
          </div>

          <h2 className="text-lg lg:text-2xl font-bold text-white mb-2">
            প্রিন্টিং প্রোডাক্ট ক্যাটাগরি —{" "}
            <span className="text-amber-400">যা খুঁজছেন তা খুঁজে নিন</span>
          </h2>
          <p className="text-xs lg:text-sm text-white/60">
            ভিজিটিং কার্ড থেকে শুরু করে ব্যানার, প্যাকেজিং, স্টিকার — ক্যাটাগরি সিলেক্ট করুন, দাম দেখুন, WhatsApp এ অর্ডার দিন
          </p>
        </div>
      </div>
    </section>
  );
};

export default ProductSearchBanner;

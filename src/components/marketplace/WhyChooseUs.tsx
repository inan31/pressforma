import { Truck, Shield, BadgePercent } from "lucide-react";

const WhyChooseUs = () => {
  const features = [
    { icon: Truck, title: "সারাদেশে ডেলিভারি", desc: "ঢাকা ও সারাদেশে দ্রুততম প্রিন্টিং ডেলিভারি সার্ভিস", accent: "hsl(259 94% 51%)" },
    { icon: Shield, title: "প্রিমিয়াম প্রিন্ট কোয়ালিটি", desc: "আধুনিক মেশিনে উচ্চ মানের অফসেট ও ডিজিটাল প্রিন্টিং", accent: "hsl(145 70% 40%)" },
    { icon: BadgePercent, title: "সাশ্রয়ী মূল্য গ্যারান্টি", desc: "বাজারের সেরা দামে প্রফেশনাল প্রিন্টিং সার্ভিস", accent: "hsl(38 92% 50%)" },
  ];

  return (
    <section
      className="py-8 lg:py-12 border-y-2 border-border"
      style={{
        background: "linear-gradient(135deg, hsl(145 35% 78%) 0%, hsl(170 30% 77%) 50%, hsl(200 35% 79%) 100%)",
      }}
    >
      <div className="max-w-lg lg:max-w-[1400px] mx-auto px-4 lg:px-8">
        <h2 className="text-lg lg:text-2xl font-bold text-foreground text-center mb-8">
          কেন আমাদের বেছে নেবেন?
        </h2>
        <div className="grid grid-cols-3 gap-3 lg:gap-6">
          {features.map((f) => (
            <div
              key={f.title}
              className="text-center p-4 lg:p-6 bg-background rounded-xl shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1 border border-border/50 relative overflow-hidden group"
            >
              {/* Top accent line */}
              <div className="absolute top-0 left-0 right-0 h-1 rounded-t-xl" style={{ background: f.accent }} />
              <div
                className="w-14 h-14 lg:w-16 lg:h-16 mx-auto mb-3 lg:mb-4 rounded-full flex items-center justify-center transition-transform group-hover:scale-110"
                style={{ background: `${f.accent}15` }}
              >
                <f.icon size={24} className="lg:w-8 lg:h-8" style={{ color: f.accent }} />
              </div>
              <h3 className="text-xs lg:text-base font-bold text-foreground mb-1">{f.title}</h3>
              <p className="text-[10px] lg:text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default WhyChooseUs;

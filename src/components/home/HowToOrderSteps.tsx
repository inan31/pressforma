import { Search, MessageCircle, Truck } from "lucide-react";

const steps = [
{
  icon: <Search size={28} />,
  title: "প্রিন্টিং প্রোডাক্ট বা সার্ভিস বাছাই করুন",
  description: "ক্যাটাগরি ব্রাউজ করুন বা সার্চ করে আপনার প্রোডাক্ট খুঁজুন",
  color: "hsl(259 94% 51%)",
  glow: "hsl(259 94% 51% / 0.25)"
},
{
  icon: <MessageCircle size={28} />,
  title: "WhatsApp এ অর্ডার দিন",
  description: "প্রোডাক্ট পেজ থেকে সরাসরি WhatsApp এ অর্ডার ও কোটেশন নিন",
  color: "hsl(145 70% 40%)",
  glow: "hsl(145 70% 40% / 0.25)"
},
{
  icon: <Truck size={28} />,
  title: "দ্রুত ডেলিভারি পান",
  description: "প্রিন্টিং শেষে আপনার ঠিকানায় দ্রুত ডেলিভারি",
  color: "hsl(38 92% 50%)",
  glow: "hsl(38 92% 50% / 0.25)"
}];


const HowToOrderSteps = () => {
  return (
    <section
      className="border-y border-border/30"
      style={{
        background: "linear-gradient(135deg, hsl(259 40% 96%) 0%, hsl(240 30% 95%) 50%, hsl(220 35% 96%) 100%)"
      }}>

      <div className="max-w-lg lg:max-w-[1400px] mx-auto px-4 py-8 lg:py-14 lg:px-8 text-center">
        <h2 className="text-lg lg:text-2xl font-bold text-foreground mb-2 whitespace-nowrap">
          কীভাবে অর্ডার করবেন?
        </h2>
        <p className="text-muted-foreground text-sm mb-8">মাত্র ৩ টি সহজ ধাপে</p>

        <div className="grid grid-cols-3 gap-3 lg:gap-6 max-w-3xl mx-auto">
          {steps.map((step, i) =>
          <div key={i} className="text-center relative">
              {/* Icon circle */}
              <div
              className="w-14 h-14 lg:w-16 lg:h-16 mx-auto rounded-full flex items-center justify-center text-white mb-3 lg:mb-4 relative z-10 transition-transform group-hover:scale-110"
              style={{
                background: step.color,
                boxShadow: `0 8px 30px ${step.glow}, 0 0 0 4px ${step.glow}`
              }}>

                {step.icon}
              </div>
              {/* Step number badge */}
              





              <div className="bg-card/80 backdrop-blur-sm rounded-xl p-3 lg:p-4 shadow-sm border border-border/40">
                <h3 className="text-xs lg:text-base font-bold text-foreground mb-1">
                  {step.title}
                </h3>
                <p className="text-[10px] lg:text-sm text-muted-foreground leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>);

};

export default HowToOrderSteps;
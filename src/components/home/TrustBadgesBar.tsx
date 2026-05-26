import { ShieldCheck, Truck, Palette, Headphones } from "lucide-react";

const badges = [
  { icon: Palette, label: "ফ্রি ডিজাইন সাপোর্ট", color: "text-primary" },
  { icon: ShieldCheck, label: "নিরাপদ পেমেন্ট", color: "text-green-600" },
  { icon: Truck, label: "দ্রুত ডেলিভারি", color: "text-blue-600" },
  { icon: Headphones, label: "২৪/৭ সাপোর্ট", color: "text-amber-600" },
];

const TrustBadgesBar = () => {
  return (
    <section className="bg-muted/40">
      <div className="max-w-lg lg:max-w-[1400px] mx-auto px-4 py-3 lg:py-4 lg:px-8">
        <div className="flex items-center justify-between lg:justify-center lg:gap-12">
          {badges.map((badge, i) => (
            <div key={i} className="flex items-center gap-2 lg:gap-2.5">
              <div className={`shrink-0 ${badge.color}`}>
                <badge.icon size={22} strokeWidth={2.2} />
              </div>
              <span className="text-[10px] lg:text-sm font-semibold text-foreground leading-tight">{badge.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TrustBadgesBar;

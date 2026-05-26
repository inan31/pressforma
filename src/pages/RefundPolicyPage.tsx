import AppLayout from "@/components/app/AppLayout";
import { ShieldCheck, Heart, CheckCircle, ArrowRightCircle, Info, Phone, Mail, MessageCircle } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { usePrerenderReady } from "@/hooks/usePrerenderReady";
import { usePageSeo } from "@/hooks/usePageSeo";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import SectionDivider from "@/components/home/SectionDivider";

const SectionCard = ({ icon: Icon, iconColor, title, children }: { icon: any; iconColor: string; title: string; children: React.ReactNode }) => (
  <section className="bg-white/5 border border-white/10 rounded-2xl p-5 md:p-7">
    <div className="flex items-center gap-3 mb-4">
      <div className={`w-10 h-10 rounded-xl ${iconColor} flex items-center justify-center shrink-0`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <h2 className="text-white font-bold text-base md:text-lg">{title}</h2>
    </div>
    <div className="space-y-3">{children}</div>
  </section>
);

const BulletItem = ({ color = "emerald", children }: { color?: string; children: React.ReactNode }) => {
  const colorMap: Record<string, string> = {
    emerald: "border-emerald-500/40 text-emerald-400",
    blue: "border-blue-500/40 text-blue-400",
    amber: "border-amber-500/40 text-amber-400",
    red: "border-red-500/40 text-red-400",
    purple: "border-purple-500/40 text-purple-400",
  };
  const cls = colorMap[color] || colorMap.emerald;
  return (
    <div className={`border-l-2 ${cls.split(" ")[0]} pl-4`}>
      <p className="text-white/60 text-sm leading-relaxed">{children}</p>
    </div>
  );
};

const RefundPolicyPage = () => {
  const { data: seoData, isLoading: seoLoading } = usePageSeo("refund-policy");
  usePrerenderReady(seoLoading);
  const { data: settings } = useSiteSettings();

  const whatsappNumber = settings?.whatsapp_number || "+8801349241386";
  const phoneNumber = settings?.phone_number || whatsappNumber;
  const email = settings?.contact_email || "info@printingsun.com";

  return (
    <AppLayout>
      <Helmet>
        <title>{seoData?.meta_title || "রিফান্ড ও রিটার্ন পলিসি | Sun Printing & Packaging"}</title>
        <meta name="description" content={seoData?.meta_description || "Sun Printing & Packaging-এর রিফান্ড ও রিটার্ন পলিসি — গ্রাহক সন্তুষ্টি আমাদের অগ্রাধিকার। প্রিন্টিং ত্রুটি বা ভুল প্রোডাক্টে রিফান্ড বা রিপ্লেসমেন্ট নিশ্চিত।"} />
        {seoData?.meta_keywords && <meta name="keywords" content={seoData.meta_keywords} />}
        <meta property="og:title" content={seoData?.og_title || seoData?.meta_title || "রিফান্ড ও রিটার্ন পলিসি | Sun Printing & Packaging"} />
        <meta property="og:description" content={seoData?.og_description || seoData?.meta_description || ""} />
        <meta property="og:url" content="https://printingsun.com/refund-policy" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Sun Printing & Packaging" />
        {seoData?.og_image && <meta property="og:image" content={seoData.og_image} />}
        {seoData?.og_image_alt && <meta property="og:image:alt" content={seoData.og_image_alt} />}
        <link rel="canonical" href={seoData?.canonical_url || "https://printingsun.com/refund-policy"} />
        <meta name="robots" content="index, follow" />
      </Helmet>

      <div className="min-h-screen bg-[#1a1d2e]">
        {/* Hero Banner */}
        <div className="relative h-44 md:h-52 bg-gradient-to-br from-emerald-600/30 via-teal-600/20 to-blue-600/20 overflow-hidden">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDE4YzEuNjU3IDAgMy0xLjM0MyAzLTNzLTEuMzQzLTMtMy0zLTMgMS4zNDMtMyAzIDEuMzQzIDMgMyAzem0wIDM2YzEuNjU3IDAgMy0xLjM0MyAzLTNzLTEuMzQzLTMtMy0zLTMgMS4zNDMtMyAzIDEuMzQzIDMgMyAzem0tMTgtMThjMS42NTcgMCAzLTEuMzQzIDMtM3MtMS4zNDMtMy0zLTMtMyAxLjM0My0zIDMgMS4zNDMgMyAzIDN6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-50" />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center mb-3">
              <ShieldCheck className="w-8 h-8 text-emerald-400" />
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-white">রিফান্ড ও রিটার্ন পলিসি</h1>
            <p className="text-white/50 text-xs mt-1">Refund & Return Policy</p>
          </div>
        </div>

        <div className="max-w-3xl mx-auto px-4 py-8 space-y-5">

          {/* ============ বাংলা সেকশন ============ */}

          {/* ১. আমাদের প্রতিশ্রুতি */}
          <SectionCard icon={Heart} iconColor="bg-pink-600/80" title="আমাদের প্রতিশ্রুতি">
            <p className="text-white/60 text-sm leading-relaxed">
              Sun Printing & Packaging-এ গ্রাহক সন্তুষ্টি আমাদের সর্বোচ্চ অগ্রাধিকার। আমরা প্রতিটি অর্ডারে সেরা মান নিশ্চিত করার চেষ্টা করি। তবুও যদি কোনো সমস্যা হয়, আমরা দ্রুত এবং ন্যায্যভাবে সমাধান দিতে প্রতিশ্রুতিবদ্ধ।
            </p>
            <BulletItem color="emerald">আমাদের লক্ষ্য হলো প্রতিটি গ্রাহক যেন তার প্রোডাক্ট নিয়ে সন্তুষ্ট থাকেন</BulletItem>
            <BulletItem color="emerald">কোনো সমস্যা হলে আমরা সবসময় কথা বলে সমাধান খুঁজি — গ্রাহকের স্বার্থই আমাদের কাছে সবচেয়ে বড়</BulletItem>
          </SectionCard>

          {/* ২. কখন রিফান্ড/রিপ্লেসমেন্ট পাওয়া যায় */}
          <SectionCard icon={CheckCircle} iconColor="bg-emerald-600/80" title="কখন রিফান্ড বা রিপ্লেসমেন্ট পাওয়া যায়">
            <BulletItem color="emerald">প্রিন্টিং কোয়ালিটিতে স্পষ্ট ত্রুটি থাকলে (যেমন: ঝাপসা প্রিন্ট, রঙ মারাত্মকভাবে ভিন্ন, ভুল টেক্সট)</BulletItem>
            <BulletItem color="emerald">অর্ডার করা প্রোডাক্টের চেয়ে ভিন্ন প্রোডাক্ট ডেলিভারি হলে</BulletItem>
            <BulletItem color="emerald">সঠিক পরিমাণের চেয়ে কম প্রোডাক্ট পেলে</BulletItem>
            <BulletItem color="emerald">ডেলিভারির সময় প্রোডাক্ট ক্ষতিগ্রস্ত বা নষ্ট হলে</BulletItem>
            <BulletItem color="emerald">উপরের যেকোনো ক্ষেত্রে ছবি বা ভিডিও প্রমাণসহ যত দ্রুত সম্ভব আমাদের জানালে দ্রুত সমাধান করা সহজ হয়</BulletItem>
          </SectionCard>

          {/* ৩. রিফান্ড প্রক্রিয়া */}
          <SectionCard icon={ArrowRightCircle} iconColor="bg-blue-600/80" title="রিফান্ড প্রক্রিয়া কীভাবে কাজ করে">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">১</span>
                <div>
                  <p className="text-white/80 text-sm font-medium">সমস্যা জানান</p>
                  <p className="text-white/50 text-xs mt-0.5">WhatsApp, ফোন বা ইমেইলে সমস্যার বিবরণ ও ছবি/ভিডিও পাঠান</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">২</span>
                <div>
                  <p className="text-white/80 text-sm font-medium">আমরা যাচাই করি</p>
                  <p className="text-white/50 text-xs mt-0.5">আমাদের টিম দ্রুততম সময়ে সমস্যাটি পর্যালোচনা করবে এবং আপনাকে আপডেট জানাবে</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">৩</span>
                <div>
                  <p className="text-white/80 text-sm font-medium">সমাধান প্রদান</p>
                  <p className="text-white/50 text-xs mt-0.5">সমস্যা অনুমোদিত হলে রিপ্রিন্ট, রিপ্লেসমেন্ট অথবা রিফান্ড — যেটি প্রযোজ্য সেটি দ্রুত সম্পন্ন করা হবে</p>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* ৪. কিছু বিষয় জেনে রাখুন */}
          <SectionCard icon={Info} iconColor="bg-amber-600/80" title="কিছু বিষয় জেনে রাখুন">
            <BulletItem color="amber">মনিটরে দেখা রঙ এবং প্রিন্টেড রঙে সামান্য পার্থক্য থাকা স্বাভাবিক — এটি প্রিন্টিং ইন্ডাস্ট্রির সাধারণ বৈশিষ্ট্য এবং এই কারণে রিফান্ড প্রযোজ্য হয় না</BulletItem>
            <BulletItem color="amber">আপনার অ্যাপ্রুভ করা ডিজাইন ফাইলে যদি কোনো ভুল থাকে (যেমন: বানান ভুল, ভুল তথ্য), সেক্ষেত্রে প্রিন্টিংয়ের দায়িত্ব আমাদের পক্ষ থেকে নেওয়া কঠিন</BulletItem>
            <BulletItem color="amber">প্রোডাকশন শুরু হওয়ার পর অর্ডার ক্যান্সেলেশনে কিছু খরচ কাটা হতে পারে — কারণ উপকরণ ও শ্রম ইতোমধ্যে ব্যয় হয়ে যায়</BulletItem>
            <BulletItem color="amber">সমস্যা জানাতে ডেলিভারি পাওয়ার পর যত তাড়াতাড়ি সম্ভব যোগাযোগ করুন — এতে দ্রুত সমাধান পাওয়া সহজ হয়</BulletItem>
          </SectionCard>

          {/* ৫. যোগাযোগ */}
          <SectionCard icon={Phone} iconColor="bg-purple-600/80" title="রিফান্ড সংক্রান্ত যোগাযোগ">
            <p className="text-white/60 text-sm leading-relaxed mb-3">
              রিফান্ড বা রিপ্লেসমেন্ট সংক্রান্ত যেকোনো বিষয়ে নিচের যেকোনো মাধ্যমে আমাদের সাথে যোগাযোগ করুন:
            </p>
            <div className="grid gap-3">
              <a href={`https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-3 hover:bg-white/10 transition-colors">
                <MessageCircle className="w-5 h-5 text-green-400 shrink-0" />
                <div>
                  <p className="text-white/80 text-sm font-medium">WhatsApp</p>
                  <p className="text-white/50 text-xs">{whatsappNumber}</p>
                </div>
              </a>
              <a href={`tel:${phoneNumber}`} className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-3 hover:bg-white/10 transition-colors">
                <Phone className="w-5 h-5 text-blue-400 shrink-0" />
                <div>
                  <p className="text-white/80 text-sm font-medium">ফোন</p>
                  <p className="text-white/50 text-xs">{phoneNumber}</p>
                </div>
              </a>
              <a href={`mailto:${email}`} className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-3 hover:bg-white/10 transition-colors">
                <Mail className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <p className="text-white/80 text-sm font-medium">ইমেইল</p>
                  <p className="text-white/50 text-xs">{email}</p>
                </div>
              </a>
            </div>
          </SectionCard>

          {/* ============ ডিভাইডার ============ */}
          <div className="flex items-center gap-4 py-4">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
            <span className="text-white/40 text-xs font-medium tracking-wider uppercase">English Version</span>
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          </div>

          {/* ============ English Section ============ */}

          <SectionCard icon={Heart} iconColor="bg-pink-600/80" title="Our Commitment">
            <p className="text-white/60 text-sm leading-relaxed">
              At Sun Printing & Packaging, customer satisfaction is our highest priority. We strive to ensure the best quality in every order. However, if any issue arises, we are committed to resolving it quickly and fairly.
            </p>
            <BulletItem color="emerald">Our goal is to make every customer happy with their product</BulletItem>
            <BulletItem color="emerald">If there's a problem, we always prefer to talk it through and find a solution — your interest comes first</BulletItem>
          </SectionCard>

          <SectionCard icon={CheckCircle} iconColor="bg-emerald-600/80" title="When Refund or Replacement is Applicable">
            <BulletItem color="emerald">Clear printing quality defects (e.g., blurry prints, drastically different colors, incorrect text)</BulletItem>
            <BulletItem color="emerald">A different product was delivered than what was ordered</BulletItem>
            <BulletItem color="emerald">Fewer items received than the ordered quantity</BulletItem>
            <BulletItem color="emerald">Product damaged or destroyed during delivery</BulletItem>
            <BulletItem color="emerald">In any of the above cases, please inform us as soon as possible with photo or video evidence for faster resolution</BulletItem>
          </SectionCard>

          <SectionCard icon={ArrowRightCircle} iconColor="bg-blue-600/80" title="How the Refund Process Works">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">1</span>
                <div>
                  <p className="text-white/80 text-sm font-medium">Report the Issue</p>
                  <p className="text-white/50 text-xs mt-0.5">Send us the details and photos/videos of the issue via WhatsApp, phone, or email</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">2</span>
                <div>
                  <p className="text-white/80 text-sm font-medium">We Review</p>
                  <p className="text-white/50 text-xs mt-0.5">Our team will review the issue as quickly as possible and keep you updated</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">3</span>
                <div>
                  <p className="text-white/80 text-sm font-medium">Resolution</p>
                  <p className="text-white/50 text-xs mt-0.5">Once approved, we'll provide a reprint, replacement, or refund — whichever is applicable — as quickly as possible</p>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard icon={Info} iconColor="bg-amber-600/80" title="Important Things to Know">
            <BulletItem color="amber">Slight color differences between your monitor and the printed product are normal — this is a standard characteristic of the printing industry and is not eligible for refund</BulletItem>
            <BulletItem color="amber">If your approved design file contains errors (e.g., spelling mistakes, incorrect information), we cannot take responsibility for the printed output</BulletItem>
            <BulletItem color="amber">Cancellations after production has started may incur partial charges — as materials and labor have already been used</BulletItem>
            <BulletItem color="amber">Please contact us as soon as possible after receiving your delivery to report any issue — this helps us resolve it faster</BulletItem>
          </SectionCard>

          <SectionCard icon={Phone} iconColor="bg-purple-600/80" title="Contact Us for Refund Inquiries">
            <p className="text-white/60 text-sm leading-relaxed mb-3">
              For any refund or replacement related inquiries, please contact us through any of the following channels:
            </p>
            <div className="grid gap-3">
              <a href={`https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-3 hover:bg-white/10 transition-colors">
                <MessageCircle className="w-5 h-5 text-green-400 shrink-0" />
                <div>
                  <p className="text-white/80 text-sm font-medium">WhatsApp</p>
                  <p className="text-white/50 text-xs">{whatsappNumber}</p>
                </div>
              </a>
              <a href={`tel:${phoneNumber}`} className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-3 hover:bg-white/10 transition-colors">
                <Phone className="w-5 h-5 text-blue-400 shrink-0" />
                <div>
                  <p className="text-white/80 text-sm font-medium">Phone</p>
                  <p className="text-white/50 text-xs">{phoneNumber}</p>
                </div>
              </a>
              <a href={`mailto:${email}`} className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-3 hover:bg-white/10 transition-colors">
                <Mail className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <p className="text-white/80 text-sm font-medium">Email</p>
                  <p className="text-white/50 text-xs">{email}</p>
                </div>
              </a>
            </div>
          </SectionCard>

          {/* Footer */}
          <div className="text-center py-6">
            <p className="text-white/30 text-xs">© {new Date().getFullYear()} Sun Printing & Packaging. সর্বস্বত্ব সংরক্ষিত।</p>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default RefundPolicyPage;
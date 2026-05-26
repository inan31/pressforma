import AppLayout from "@/components/app/AppLayout";
import { Shield, FileText, CreditCard, Truck, Palette, Lock, RefreshCw, MapPin, Phone, Mail, CheckCircle2 } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { usePrerenderReady } from "@/hooks/usePrerenderReady";
import { usePageSeo } from "@/hooks/usePageSeo";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import logoImg from "@/assets/logo.png";

const SectionCard = ({ icon: Icon, title, children }: {icon: any;title: string;children: React.ReactNode;}) =>
<div className="bg-white/5 border border-white/10 rounded-2xl p-5 md:p-7">
    <div className="flex items-center gap-3 mb-4">
      <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <h3 className="text-white font-bold text-base md:text-lg">{title}</h3>
    </div>
    <div className="space-y-3">{children}</div>
  </div>;


const BulletItem = ({ children }: {children: React.ReactNode;}) =>
<div className="flex items-start gap-2.5 pl-1">
    <CheckCircle2 className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
    <p className="text-white/60 text-sm leading-relaxed">{children}</p>
  </div>;


const TermsPrivacyPage = () => {
  const { data: seoData, isLoading: seoLoading } = usePageSeo("terms-privacy");
  usePrerenderReady(seoLoading);
  const { data: settings } = useSiteSettings();

  const address = settings?.address || "R/A Mirpur Road, Dhaka 1209, Bangladesh";
  const email = settings?.contact_email || "info@printingsun.com";
  const phone = settings?.phone_number || settings?.whatsapp_number || "+8801349241386";

  return (
    <AppLayout>
      <Helmet>
        <title>{seoData?.meta_title || "শর্তাবলী ও গোপনীয়তা নীতি | Sun Printing & Packaging"}</title>
        <meta name="description" content={seoData?.meta_description || "Sun Printing & Packaging-এর ওয়েবসাইট ব্যবহারের শর্তাবলী, অর্ডার নীতি, ডেলিভারি নীতি এবং গোপনীয়তা নীতি। আমরা আপনার তথ্য সুরক্ষিত রাখি।"} />
        {seoData?.meta_keywords && <meta name="keywords" content={seoData.meta_keywords} />}
        <meta property="og:title" content={seoData?.og_title || seoData?.meta_title || "শর্তাবলী ও গোপনীয়তা নীতি | Sun Printing & Packaging"} />
        <meta property="og:description" content={seoData?.og_description || seoData?.meta_description || "Sun Printing & Packaging-এর শর্তাবলী ও গোপনীয়তা নীতি।"} />
        <meta property="og:url" content="https://printingsun.com/terms-privacy" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Sun Printing & Packaging" />
        {seoData?.og_image && <meta property="og:image" content={seoData.og_image} />}
        {seoData?.og_image_alt && <meta property="og:image:alt" content={seoData.og_image_alt} />}
        <link rel="canonical" href={seoData?.canonical_url || "https://printingsun.com/terms-privacy"} />
        <meta name="robots" content="index, follow" />
      </Helmet>

      <div className="min-h-screen bg-[#1a1d2e]">
        {/* Hero Banner */}
        <div className="relative h-52 md:h-60 bg-gradient-to-br from-primary/30 via-purple-600/20 to-blue-600/20 overflow-hidden">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djJoLTJ2LTJoMnptMC00djJoLTJ2LTJoMnptLTQgMHYyaC0ydi0yaDJ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-50" />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <div className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center mb-3 border border-white/20">
              <Shield className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white mb-1">শর্তাবলী ও গোপনীয়তা নীতি</h1>
            <p className="text-white/50 text-sm">Terms & Privacy Policy</p>
            
          </div>
        </div>

        <div className="max-w-3xl mx-auto px-4 py-8 md:py-12">

          {/* ===================== বাংলা সেকশন ===================== */}
          <div className="space-y-5">

            {/* ওয়েবসাইট ব্যবহারের শর্তাবলী */}
            <SectionCard icon={FileText} title="ওয়েবসাইট ব্যবহারের শর্তাবলী">
              <p className="text-white/60 text-sm leading-relaxed">
                Sun Printing & Packaging-এর ওয়েবসাইট ব্যবহার করার মাধ্যমে আপনি নিম্নলিখিত শর্তাবলী মেনে নিচ্ছেন। আমরা সর্বদা আমাদের গ্রাহকদের সন্তুষ্টি নিশ্চিত করতে সচেষ্ট থাকি।
              </p>
              <BulletItem>এই ওয়েবসাইটের সকল কনটেন্ট, ডিজাইন এবং তথ্য Sun Printing & Packaging-এর সম্পত্তি।</BulletItem>
              <BulletItem>ওয়েবসাইটে প্রদর্শিত প্রোডাক্টের ছবি ও বিবরণ যথাসম্ভব সঠিক রাখার চেষ্টা করা হয়। তবে স্ক্রিন সেটিংসের কারণে রঙে সামান্য পার্থক্য হতে পারে।</BulletItem>
              <BulletItem>প্রোডাক্টের মূল্য ও প্রাপ্যতা যেকোনো সময় পরিবর্তন হতে পারে। সর্বশেষ মূল্যের জন্য সংশ্লিষ্ট প্রোডাক্ট পেজ দেখুন অথবা আমাদের সাথে যোগাযোগ করুন।</BulletItem>
              <BulletItem>ওয়েবসাইটের কোনো তথ্য বাণিজ্যিক উদ্দেশ্যে অনুমতি ছাড়া ব্যবহার করা যাবে না।</BulletItem>
            </SectionCard>

            {/* অর্ডার ও পেমেন্ট নীতি */}
            <SectionCard icon={CreditCard} title="অর্ডার ও পেমেন্ট নীতি">
              <p className="text-white/60 text-sm leading-relaxed">
                আমরা সহজ ও স্বচ্ছ অর্ডার প্রক্রিয়া অনুসরণ করি যেন আমাদের গ্রাহকরা নিশ্চিন্তে অর্ডার করতে পারেন।
              </p>
              <BulletItem>অর্ডার নিশ্চিত করতে প্রোডাক্ট অনুযায়ী আংশিক বা সম্পূর্ণ অগ্রিম পেমেন্ট প্রয়োজন হতে পারে।</BulletItem>
              <BulletItem>পেমেন্ট বিকাশ, নগদ, রকেট বা ব্যাংক ট্রান্সফারের মাধ্যমে গ্রহণ করা হয়।</BulletItem>
              <BulletItem>অর্ডার কনফার্ম হওয়ার পর ও প্রোডাকশন শুরু হওয়ার আগে ক্যান্সেলেশনের অনুরোধ করা যায়। প্রোডাকশন শুরু হয়ে গেলে ক্যান্সেলেশন সম্ভব নাও হতে পারে।</BulletItem>
              <BulletItem>কাস্টম অর্ডারের ক্ষেত্রে চূড়ান্ত ডিজাইন অনুমোদনের পর প্রোডাকশন শুরু হয়।</BulletItem>
            </SectionCard>

            {/* ডেলিভারি নীতি */}
            <SectionCard icon={Truck} title="ডেলিভারি নীতি">
              <p className="text-white/60 text-sm leading-relaxed">
                আমরা সময়মতো ডেলিভারি নিশ্চিত করতে সর্বোচ্চ চেষ্টা করি।
              </p>
              <BulletItem>ডেলিভারির সময়সীমা প্রোডাক্টের ধরন ও পরিমাণের উপর নির্ভর করে। আনুমানিক সময় প্রতিটি প্রোডাক্ট পেজে উল্লেখ থাকে।</BulletItem>
              <BulletItem>ঢাকার ভিতরে কুরিয়ার বা সরাসরি ডেলিভারি এবং ঢাকার বাইরে কুরিয়ার সার্ভিসের মাধ্যমে ডেলিভারি দেওয়া হয়।</BulletItem>
              <BulletItem>প্রাকৃতিক দুর্যোগ, হরতাল বা অন্যান্য অনিবার্য কারণে ডেলিভারি বিলম্বিত হতে পারে।</BulletItem>
              <BulletItem>ডেলিভারির সময় প্রোডাক্ট গ্রহণকালে যেকোনো সমস্যা থাকলে অবিলম্বে আমাদের জানান।</BulletItem>
            </SectionCard>

            {/* প্রিন্টিং ও ডিজাইন সংক্রান্ত */}
            <SectionCard icon={Palette} title="প্রিন্টিং ও ডিজাইন সংক্রান্ত">
              <p className="text-white/60 text-sm leading-relaxed">
                সর্বোচ্চ মানের প্রিন্টিং আউটপুট নিশ্চিত করতে আমরা কিছু নির্দেশিকা অনুসরণ করি।
              </p>
              <BulletItem>প্রিন্টিং কোয়ালিটি সরবরাহকৃত ফাইলের রেজোলিউশন ও ফরম্যাটের উপর নির্ভর করে। উচ্চ রেজোলিউশনের ফাইল (৩০০ DPI বা তার বেশি) প্রদান করুন।</BulletItem>
              <BulletItem>স্ক্রিনে দেখা রঙ এবং প্রিন্টেড আউটপুটে রঙের সামান্য পার্থক্য হতে পারে — এটি প্রিন্টিং ইন্ডাস্ট্রিতে স্বাভাবিক।</BulletItem>
              <BulletItem>কাস্টম ডিজাইনের ক্ষেত্রে, চূড়ান্ত ডিজাইন অনুমোদন করার পর প্রিন্টিং শুরু হয়। অনুমোদনের পর পরিবর্তনের জন্য অতিরিক্ত চার্জ প্রযোজ্য হতে পারে।</BulletItem>
              <BulletItem>আমরা সর্বদা গ্রাহকের সন্তুষ্টি নিশ্চিত করতে প্রি-প্রেস প্রুফ প্রদান করি।</BulletItem>
            </SectionCard>

            {/* গোপনীয়তা নীতি */}
            <SectionCard icon={Lock} title="গোপনীয়তা নীতি">
              <p className="text-white/60 text-sm leading-relaxed">
                আমরা আপনার ব্যক্তিগত তথ্যের গোপনীয়তা ও সুরক্ষাকে অত্যন্ত গুরুত্ব দিই।
              </p>
              <BulletItem>আমরা শুধুমাত্র অর্ডার প্রক্রিয়াকরণ ও যোগাযোগের জন্য প্রয়োজনীয় তথ্য (নাম, ফোন নম্বর, ইমেইল, ঠিকানা) সংগ্রহ করি।</BulletItem>
              <BulletItem>আপনার ব্যক্তিগত তথ্য কোনো তৃতীয় পক্ষের কাছে বিক্রি, ভাড়া বা শেয়ার করা হয় না।</BulletItem>
              <BulletItem>আপনার ডিজাইন ফাইল ও ব্যবসায়িক তথ্য সম্পূর্ণ গোপনীয় রাখা হয় এবং শুধুমাত্র অর্ডার সম্পন্ন করতে ব্যবহৃত হয়।</BulletItem>
              <BulletItem>ওয়েবসাইটের অভিজ্ঞতা উন্নত করতে আমরা কুকিজ ব্যবহার করতে পারি।</BulletItem>
              <BulletItem>আমরা আপনার তথ্য সুরক্ষিত রাখতে যথাযথ প্রযুক্তিগত ব্যবস্থা গ্রহণ করি।</BulletItem>
            </SectionCard>

            {/* নীতিমালা পরিবর্তন */}
            <SectionCard icon={RefreshCw} title="নীতিমালা পরিবর্তন">
              <p className="text-white/60 text-sm leading-relaxed">
                Sun Printing & Packaging যেকোনো সময় এই শর্তাবলী ও গোপনীয়তা নীতি পরিবর্তন বা আপডেট করার অধিকার রাখে। পরিবর্তনগুলো এই পেজে প্রকাশ করা হবে। নিয়মিত এই পেজ দেখার অনুরোধ রইল।
              </p>
            </SectionCard>

            {/* যোগাযোগ */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 md:p-7">
              <h3 className="text-white font-bold text-base md:text-lg mb-4">প্রশ্ন বা জিজ্ঞাসা?</h3>
              <p className="text-white/60 text-sm leading-relaxed mb-4">
                এই শর্তাবলী বা গোপনীয়তা নীতি সম্পর্কে কোনো প্রশ্ন থাকলে আমাদের সাথে যোগাযোগ করুন:
              </p>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-white/60 text-sm">{address}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-amber-400 shrink-0" />
                  <a href={`mailto:${email}`} className="text-white/60 text-sm hover:text-white transition-colors">{email}</a>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-amber-400 shrink-0" />
                  <a href={`tel:${phone}`} className="text-white/60 text-sm hover:text-white transition-colors">{phone}</a>
                </div>
              </div>
            </div>
          </div>

          {/* ===================== ডিভাইডার ===================== */}
          <div className="my-10 flex items-center gap-4">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
            <span className="text-white/30 text-xs font-medium uppercase tracking-widest">English Version</span>
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          </div>

          {/* ===================== English Section ===================== */}
          <div className="space-y-5">

            <SectionCard icon={FileText} title="Website Terms of Use">
              <p className="text-white/60 text-sm leading-relaxed">
                By using the Sun Printing & Packaging website, you agree to the following terms and conditions. We always strive to ensure the satisfaction of our customers.
              </p>
              <BulletItem>All content, designs, and information on this website are the property of Sun Printing & Packaging.</BulletItem>
              <BulletItem>We make every effort to display product images and descriptions as accurately as possible. However, slight color variations may occur due to screen settings.</BulletItem>
              <BulletItem>Product prices and availability are subject to change at any time. Please check the respective product page or contact us for the latest pricing.</BulletItem>
              <BulletItem>No content from this website may be used for commercial purposes without prior permission.</BulletItem>
            </SectionCard>

            <SectionCard icon={CreditCard} title="Order & Payment Policy">
              <p className="text-white/60 text-sm leading-relaxed">
                We follow a simple and transparent ordering process so that our customers can place orders with confidence.
              </p>
              <BulletItem>Partial or full advance payment may be required to confirm an order, depending on the product type.</BulletItem>
              <BulletItem>Payments are accepted via bKash, Nagad, Rocket, or bank transfer.</BulletItem>
              <BulletItem>Cancellation requests can be made after order confirmation but before production begins. Cancellation may not be possible once production has started.</BulletItem>
              <BulletItem>For custom orders, production begins only after the final design is approved by the customer.</BulletItem>
            </SectionCard>

            <SectionCard icon={Truck} title="Delivery Policy">
              <p className="text-white/60 text-sm leading-relaxed">
                We make every effort to ensure timely delivery of your orders.
              </p>
              <BulletItem>Delivery timelines depend on product type and quantity. Estimated delivery times are mentioned on each product page.</BulletItem>
              <BulletItem>Inside Dhaka: delivery via courier or direct delivery. Outside Dhaka: delivery via courier service.</BulletItem>
              <BulletItem>Delivery may be delayed due to natural disasters, strikes, or other unavoidable circumstances.</BulletItem>
              <BulletItem>Please report any issues with the product immediately upon delivery.</BulletItem>
            </SectionCard>

            <SectionCard icon={Palette} title="Printing & Design Guidelines">
              <p className="text-white/60 text-sm leading-relaxed">
                We follow specific guidelines to ensure the highest quality printing output.
              </p>
              <BulletItem>Print quality depends on the resolution and format of the supplied files. Please provide high-resolution files (300 DPI or higher).</BulletItem>
              <BulletItem>Slight color differences between screen display and printed output are normal in the printing industry.</BulletItem>
              <BulletItem>For custom designs, printing begins after the final design is approved. Changes after approval may incur additional charges.</BulletItem>
              <BulletItem>We always provide pre-press proofs to ensure customer satisfaction.</BulletItem>
            </SectionCard>

            <SectionCard icon={Lock} title="Privacy Policy">
              <p className="text-white/60 text-sm leading-relaxed">
                We take the privacy and security of your personal information very seriously.
              </p>
              <BulletItem>We collect only the information necessary for order processing and communication (name, phone number, email, address).</BulletItem>
              <BulletItem>Your personal information is never sold, rented, or shared with any third party.</BulletItem>
              <BulletItem>Your design files and business information are kept strictly confidential and used only to complete your order.</BulletItem>
              <BulletItem>We may use cookies to improve your website experience.</BulletItem>
              <BulletItem>We employ appropriate technical measures to keep your information secure.</BulletItem>
            </SectionCard>

            <SectionCard icon={RefreshCw} title="Policy Changes">
              <p className="text-white/60 text-sm leading-relaxed">
                Sun Printing & Packaging reserves the right to modify or update these terms and privacy policy at any time. Any changes will be published on this page. We encourage you to review this page periodically.
              </p>
            </SectionCard>

            {/* Contact */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 md:p-7">
              <h3 className="text-white font-bold text-base md:text-lg mb-4">Questions or Concerns?</h3>
              <p className="text-white/60 text-sm leading-relaxed mb-4">
                If you have any questions regarding these terms or privacy policy, please contact us:
              </p>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-white/60 text-sm">{address}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-amber-400 shrink-0" />
                  <a href={`mailto:${email}`} className="text-white/60 text-sm hover:text-white transition-colors">{email}</a>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-amber-400 shrink-0" />
                  <a href={`tel:${phone}`} className="text-white/60 text-sm hover:text-white transition-colors">{phone}</a>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center py-8 mt-6">
            <div className="flex items-center justify-center gap-2 mb-2">
              <img src={logoImg} alt="Sun Printing & Packaging" className="w-6 h-6 rounded-full" />
              <span className="text-white/50 text-xs font-medium">Sun Printing & Packaging</span>
            </div>
            <p className="text-white/30 text-xs">© {new Date().getFullYear()} সর্বস্বত্ব সংরক্ষিত | All Rights Reserved</p>
          </div>
        </div>
      </div>
    </AppLayout>);

};

export default TermsPrivacyPage;
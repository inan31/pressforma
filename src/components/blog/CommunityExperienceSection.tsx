import { Users, MessageCircle, CheckCircle2, Send } from "lucide-react";

const CommunityExperienceSection = () => {
  return (
    <div className="my-6 rounded-xl overflow-hidden" style={{ border: '2px solid transparent', backgroundImage: 'linear-gradient(white, white), linear-gradient(135deg, hsl(145,55%,50%), hsl(185,60%,50%))', backgroundOrigin: 'border-box', backgroundClip: 'padding-box, border-box' }}>
      <div className="relative p-4 sm:p-5 overflow-hidden">
        <div className="absolute -top-4 -right-4 w-24 h-24 rounded-full bg-[hsl(145,50%,90%)] opacity-40 blur-xl" />
        <div className="absolute -bottom-4 -left-4 w-20 h-20 rounded-full bg-[hsl(185,50%,90%)] opacity-40 blur-xl" />

        <div className="relative z-10">
          {/* Header */}
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[hsl(145,55%,45%)] to-[hsl(165,45%,50%)] flex items-center justify-center shrink-0">
              <Users size={20} className="text-white" />
            </div>
            <p className="font-bold text-sm sm:text-base text-foreground">মাঠপর্যায়ের অভিজ্ঞতা ও যাচাইকৃত তথ্য</p>
          </div>

          {/* Paragraphs */}
          <div className="space-y-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
            <p>
              📌 এই লেখাটি নির্ভরযোগ্য উৎস ও তথ্য বিশ্লেষণের ভিত্তিতে প্রস্তুত করা হয়েছে। সর্বোচ্চ নির্ভুলতা বজায় রাখার চেষ্টা করা হলেও, বাস্তবে পার্থক্য থাকতে পারে।
            </p>
            <p>
              🔍 বাস্তব চিত্র আরও ভালোভাবে তুলে ধরতে আমরা মাঠপর্যায়ের অভিজ্ঞতা সংগ্রহ করছি। আপনার অভিজ্ঞতা এখানে যুক্ত হতে পারে।
            </p>
            <p>
              💬 আপনি যদি এই বিষয়ে কোনো বাস্তব অভিজ্ঞতা বা মতামত শেয়ার করতে চান, নিচের বাটনে ক্লিক করুন।
            </p>
          </div>

          {/* Share Button */}
          <button className="mt-3 inline-flex items-center gap-2 bg-gradient-to-r from-[hsl(145,55%,45%)] to-[hsl(165,45%,50%)] text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-lg hover:opacity-90 transition-opacity shadow-sm">
            <Send size={14} />
            আপনার অভিজ্ঞতা শেয়ার করুন
          </button>

          {/* Badges */}
          <div className="flex flex-wrap gap-2 mt-3">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[hsl(145,60%,30%)] bg-[hsl(145,50%,92%)] px-2 py-0.5 rounded-full">
              <CheckCircle2 size={11} />
              যাচাইকৃত তথ্য
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[hsl(185,60%,30%)] bg-[hsl(185,50%,92%)] px-2 py-0.5 rounded-full">
              <MessageCircle size={11} />
              বাস্তব অভিজ্ঞতা যুক্ত হচ্ছে
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommunityExperienceSection;

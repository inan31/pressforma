import { Calculator, Eye, Factory, Target } from "lucide-react";
import InfoPage from "@/components/info/InfoPage";

export default function About() {
  return (
    <InfoPage
      eyebrowBn="Est. 2025 · Trade License No: TRAD/DSCC/010646/2026"
      eyebrowEn="Est. 2025 · Trade License No: TRAD/DSCC/010646/2026"
      titleBn="Sun Printing & Packaging"
      titleEn="Sun Printing & Packaging"
      introBn="আমাদের বাস্তব প্রিন্টিং ব্যবসার অভিজ্ঞতা থেকে তৈরি PressForma—বাংলাদেশের প্রেস মালিক, দোকানদার ও অপারেটরদের হিসাব আরও সহজ, দ্রুত ও নির্ভরযোগ্য করার একটি পূর্ণাঙ্গ সফটওয়্যার।"
      introEn="PressForma grows from our real printing-business experience—a complete tool helping Bangladesh's press owners, shops and operators calculate with greater speed, clarity and confidence."
      sections={[
        {
          icon: Factory, titleBn: "আমাদের পরিচয়", titleEn: "Who we are",
          bodyBn: ["Sun Printing & Packaging আমাদের বর্তমান প্রিন্টিং ও প্যাকেজিং প্রতিষ্ঠান। সেই বাস্তব কাজের কাগজ, মেশিন, প্লেট, কাটিং, ইম্পোজিশন ও খরচের অভিজ্ঞতা থেকেই PressForma তৈরি হচ্ছে।", "আমরা শুধু একটি ক্যালকুলেটর নয়—প্রেসের দৈনন্দিন কাজ এক জায়গায় গুছিয়ে রাখার সহজ ব্যবস্থা তৈরি করছি।"],
          bodyEn: ["Sun Printing & Packaging is our active printing and packaging business. PressForma is being built from hands-on experience with paper, machines, plates, cutting, imposition and costing."]
        },
        {
          icon: Target, titleBn: "আমাদের উদ্দেশ্য", titleEn: "Our mission",
          bodyBn: ["বাংলাদেশের ছোট-বড় প্রতিটি প্রেস যেন কম সময়ে সঠিক হিসাব করতে পারে, ভুল ও অপচয় কমাতে পারে এবং আত্মবিশ্বাসের সঙ্গে ক্রেতাকে দাম দিতে পারে—এটাই আমাদের মূল উদ্দেশ্য।"],
          bodyEn: ["Our mission is to help every printing business in Bangladesh calculate faster, reduce mistakes and waste, and quote customers with confidence."]
        },
        {
          icon: Eye, titleBn: "আমাদের ভিশন", titleEn: "Our vision",
          bodyBn: ["বাংলাদেশের প্রেস ও প্যাকেজিং শিল্পের জন্য সবচেয়ে কার্যকর, সহজ এবং বড় ডিজিটাল কাজের প্ল্যাটফর্মগুলোর একটি হিসেবে PressForma-কে গড়ে তোলা।"],
          bodyEn: ["Our vision is to make PressForma one of Bangladesh's most useful and accessible digital work platforms for printing and packaging."]
        },
        {
          icon: Calculator, titleBn: "PressForma-তে যা করা যায়", titleEn: "What PressForma can do",
          bodyBn: ["একক জব, এক শিটে অনেক কাজ, Auto Gang, Magazine/Book, Notebook/Diary, Calendar, Box, paper cutting ও spine size-এর পরিকল্পনা করা যায়।", "কাগজ, প্লেট, ছাপা, কাটিং ও বাড়তি খরচ মিলিয়ে হিসাব; quotation, PDF, saved work, order, note ও কর্মচারীর কাজও গুছিয়ে রাখা যায়।", "PressForma সাবস্ক্রিপশনভিত্তিক সেবা হিসেবে ধাপে ধাপে চালু হবে। প্যাকেজ ও কেনার বিস্তারিত পরে জানানো হবে।"],
          bodyEn: ["Plan jobs, gang work, magazines, books, notebooks, diaries, calendars, boxes, cutting and spine sizes; calculate production costs and keep quotations, PDFs, saved work, orders and notes organised."]
        },
      ]}
    />
  );
}

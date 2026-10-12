import { Database, FileCheck2, LockKeyhole, Scale } from "lucide-react";
import InfoPage from "@/components/info/InfoPage";

export default function TermsPrivacy() {
  return (
    <InfoPage
      eyebrowBn="কার্যকর: 12 October 2026"
      eyebrowEn="Effective: 12 October 2026"
      titleBn="শর্তাবলী ও গোপনীয়তা"
      titleEn="Terms & Privacy"
      introBn="PressForma ব্যবহারের সাধারণ নিয়ম এবং আপনার তথ্য কীভাবে ব্যবহৃত হয়—এখানে সংক্ষেপে বলা হয়েছে।"
      introEn="These terms explain the general rules for using PressForma and how your information is handled."
      sections={[
        {
          icon: FileCheck2, titleBn: "ব্যবহারের নিয়ম", titleEn: "Use of the service",
          bodyBn: ["PressForma প্রিন্টিংয়ের হিসাব, কাটিং, ইম্পোজিশন, কোটেশন ও কাজের তথ্য গুছিয়ে রাখতে সাহায্য করে। বৈধ ব্যবসায়িক কাজে সফটওয়্যারটি ব্যবহার করুন।", "সাবস্ক্রিপশন, প্যাকেজ ও ব্যবহারের সীমা চালু হলে সংশ্লিষ্ট শর্ত আলাদাভাবে দেখানো হবে।"],
          bodyEn: ["PressForma helps with printing calculations, cutting, imposition, quotations and work records. Please use it only for lawful business purposes."]
        },
        {
          icon: Scale, titleBn: "হিসাব যাচাই", titleEn: "Checking calculations",
          bodyBn: ["আমরা হিসাব নির্ভুল রাখতে সর্বোচ্চ চেষ্টা করি। কাগজ, মেশিন, রেট ও কাজের বাস্তব অবস্থা ভিন্ন হতে পারে—চূড়ান্ত উৎপাদন বা দাম দেওয়ার আগে ব্যবহারকারীকে ফলাফল যাচাই করতে হবে।"],
          bodyEn: ["We make every effort to keep calculations accurate. Paper, machines, rates and production conditions vary, so users should verify results before production or final pricing."]
        },
        {
          icon: Database, titleBn: "তথ্যের ব্যবহার", titleEn: "How information is used",
          bodyBn: ["আপনার দেওয়া হিসাব, কোটেশন, নোট ও কাজের তথ্য সফটওয়্যারের সুবিধা দেওয়ার জন্য সংরক্ষিত হতে পারে। প্রয়োজন ছাড়া আমরা ব্যক্তিগত তথ্য প্রকাশ করি না।"],
          bodyEn: ["Calculations, quotations, notes and work information may be stored to provide the service. We do not disclose personal information unless necessary."]
        },
        {
          icon: LockKeyhole, titleBn: "অ্যাকাউন্ট নিরাপত্তা", titleEn: "Account security",
          bodyBn: ["নিজের পাসওয়ার্ড গোপন রাখুন এবং অন্য কাউকে দেবেন না। সন্দেহজনক ব্যবহার দেখলে দ্রুত আমাদের সঙ্গে যোগাযোগ করুন।"],
          bodyEn: ["Keep your password private and do not share it. Contact us promptly if you notice suspicious use of your account."]
        },
      ]}
    />
  );
}
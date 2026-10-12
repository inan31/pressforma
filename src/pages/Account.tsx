import { Clock3, Mail, UserRound } from "lucide-react";
import InfoPage from "@/components/info/InfoPage";
import { useAuth } from "@/hooks/useAuth";

export default function Account() {
  const { user } = useAuth();
  return (
    <InfoPage
      titleBn="My Account"
      titleEn="My Account"
      introBn="আপনার অ্যাকাউন্ট পরিচালনার পূর্ণ সুবিধা শিগগির আসছে।"
      introEn="Full account management is coming soon."
      sections={[
        { icon: UserRound, titleBn: "বর্তমান অ্যাকাউন্ট", titleEn: "Current account", bodyBn: [user?.email ?? "ই-মেইল পাওয়া যায়নি"] },
        { icon: Clock3, titleBn: "শিগগির আসছে", titleEn: "Coming soon", bodyBn: ["প্রোফাইল, সাবস্ক্রিপশন, প্যাকেজ ও অ্যাকাউন্টের অন্যান্য সুবিধা পরে এখানে যোগ হবে।"], bodyEn: ["Profile, subscription, plans and other account controls will be added here later."] },
        { icon: Mail, titleBn: "সহায়তা দরকার?", titleEn: "Need help?", bodyBn: ["info@printingsun.com অথবা +8801349241386 নম্বরে যোগাযোগ করুন।"] },
      ]}
    />
  );
}
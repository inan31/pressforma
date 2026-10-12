import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import InfoPage from "@/components/info/InfoPage";

const phone = "+8801349241386";

export default function Contact() {
  return (
    <InfoPage
      eyebrowBn="Sun Printing & Packaging"
      eyebrowEn="Sun Printing & Packaging"
      titleBn="যোগাযোগ ও সহায়তা"
      titleEn="Contact & Help"
      introBn="PressForma ব্যবহার, হিসাব বা প্রিন্টিং কাজ নিয়ে সহায়তা প্রয়োজন হলে সরাসরি আমাদের সঙ্গে যোগাযোগ করুন।"
      introEn="Contact us directly for help with PressForma, calculations, or printing work."
      sections={[
        { icon: Phone, titleBn: "ফোন", titleEn: "Phone", bodyBn: [phone] },
        { icon: MessageCircle, titleBn: "WhatsApp", titleEn: "Orders & support", bodyBn: [phone] },
        { icon: Mail, titleBn: "ই-মেইল", titleEn: "Email", bodyBn: ["info@printingsun.com"] },
        { icon: MapPin, titleBn: "ঠিকানা", titleEn: "Address", bodyBn: ["Mohammadia Super Market, Sobhanbagh, Dhanmondi 27, Dhaka 1209, Bangladesh"] },
      ]}
    >
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Button asChild><a href={`tel:${phone}`}><Phone />ফোন করুন</a></Button>
        <Button asChild variant="outline"><a href="https://wa.me/8801349241386" target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a></Button>
        <Button asChild variant="outline"><a href="mailto:info@printingsun.com"><Mail />ই-মেইল</a></Button>
      </div>
    </InfoPage>
  );
}
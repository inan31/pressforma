import { Share2 } from "lucide-react";
import { FacebookIcon, InstagramIcon, WhatsAppIcon, TelegramIcon, LinkedInIcon, XTwitterIcon } from "@/components/icons/SocialIcons";
import { toast } from "sonner";

interface ShareButtonsEndProps {
  title: string;
  url: string;
}

const ShareButtonsEnd = ({ title, url }: ShareButtonsEndProps) => {
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const links = [
    { name: "Facebook", icon: FacebookIcon, url: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, color: "bg-[#1877f2] hover:bg-[#166fe5]" },
    { name: "Instagram", icon: InstagramIcon, url: `https://www.instagram.com/`, color: "bg-gradient-to-br from-[#f09433] via-[#dc2743] to-[#bc1888] hover:opacity-90" },
    { name: "WhatsApp", icon: WhatsAppIcon, url: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`, color: "bg-[#25D366] hover:bg-[#1ebe5d]" },
    { name: "Telegram", icon: TelegramIcon, url: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`, color: "bg-[#0088cc] hover:bg-[#007ab8]" },
    { name: "LinkedIn", icon: LinkedInIcon, url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`, color: "bg-[#0077b5] hover:bg-[#006ba3]" },
    { name: "Twitter", icon: XTwitterIcon, url: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`, color: "bg-[#1da1f2] hover:bg-[#1a94da]" },
  ];

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        /* cancelled */
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        toast.success("লিংক কপি হয়েছে!");
      } catch {
        toast.error("কপি করতে সমস্যা হয়েছে");
      }
    }
  };

  return (
    <div className="my-6 p-5 bg-gradient-to-r from-[hsl(210,50%,95%)] to-[hsl(200,45%,93%)] rounded-xl border-2 border-[hsl(210,50%,78%)] shadow-md">
      <div className="text-center mb-3">
        <p className="font-bold text-foreground">শেয়ার করুন</p>
        <p className="text-xs text-muted-foreground">পোস্টটি শেয়ার করে অন্যদের জানান</p>
      </div>
      <div className="flex items-center justify-center gap-2.5 flex-wrap">
        {links.map((l) => (
          <a
            key={l.name}
            href={l.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${l.color} text-white w-11 h-11 sm:w-12 sm:h-12 rounded-xl shadow-md flex items-center justify-center hover:shadow-lg hover:scale-105 transition-all`}
          >
            <l.icon size={18} className="text-white" />
          </a>
        ))}
        <button
          onClick={handleNativeShare}
          className="bg-muted text-foreground w-11 h-11 sm:w-12 sm:h-12 rounded-xl shadow-md flex items-center justify-center hover:bg-muted/80 hover:shadow-lg hover:scale-105 transition-all"
        >
          <Share2 size={18} />
        </button>
      </div>
    </div>
  );
};

export default ShareButtonsEnd;

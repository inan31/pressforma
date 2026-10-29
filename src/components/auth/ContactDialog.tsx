import { Mail, Phone } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { WhatsAppIcon } from "@/components/icons/SocialIcons";
import { useBdSignup } from "@/lib/sitePages/bdSignup";
import { useBusinessInfo } from "@/lib/businessInfo";

/** "Open an account by talking to us" — admin-editable WhatsApp / email / phone, shown in place (no page change). */
export default function ContactDialog({ open, onOpenChange, bn, intl = false }: { open: boolean; onOpenChange: (v: boolean) => void; bn: boolean; intl?: boolean }) {
  const bd = useBdSignup();
  const biz = useBusinessInfo();
  const waNum = biz.whatsapp.replace(/[^0-9]/g, "");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader><DialogTitle>{intl ? (bn ? "কথা বলে অ্যাকাউন্ট খুলুন" : "Open an account by talking to us") : bn ? bd.title_bn : bd.title_en}</DialogTitle>
          <DialogDescription className="leading-7">{intl ? (bn ? "WhatsApp, ফোন বা ইমেইলে আপনার নাম, ব্যবসার নাম ও দেশ জানান। আমরা অ্যাকাউন্ট খুলে দেব।" : "Send your name, business name and country by WhatsApp, phone or email and we will set up your account.") : bn ? bd.body_bn : bd.body_en}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <a href={`https://wa.me/${waNum}?text=PressForma%20account`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl border-2 border-border p-3 hover:border-whatsapp"><span className="grid h-10 w-10 place-items-center rounded-full bg-whatsapp text-social-foreground"><WhatsAppIcon size={20} /></span><span><strong className="block">WhatsApp</strong><span className="text-sm text-muted-foreground" data-no-tx>{biz.whatsapp}</span></span></a>
          <a href={`mailto:${biz.email}`} className="flex items-center gap-3 rounded-xl border-2 border-border p-3 hover:border-navbar"><span className="grid h-10 w-10 place-items-center rounded-full bg-navbar text-navbar-foreground"><Mail className="h-5 w-5" /></span><span><strong className="block">{bn ? "ইমেইল" : "Email"}</strong><span className="text-sm text-muted-foreground" data-no-tx>{biz.email}</span></span></a>
          <a href={`tel:${biz.phone}`} className="flex items-center gap-3 rounded-xl border-2 border-border p-3 hover:border-accent"><span className="grid h-10 w-10 place-items-center rounded-full bg-accent text-accent-foreground"><Phone className="h-5 w-5" /></span><span><strong className="block">{bn ? "ফোন" : "Phone"}</strong><span className="text-sm text-muted-foreground" data-no-tx>{biz.phone}</span></span></a>
        </div>
      </DialogContent>
    </Dialog>
  );
}

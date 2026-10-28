import { useState } from "react";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/icons/SocialIcons";
import { useBusinessInfo, waDigits } from "@/lib/businessInfo";

/** "Contact" button that opens a small box with phone, WhatsApp and email (from admin business info). */
export default function ContactChooser({ bn = true, size = "sm" }: { bn?: boolean; size?: "sm" | "default" }) {
  const biz = useBusinessInfo();
  const [open, setOpen] = useState(false);
  const row = "flex items-center gap-3 rounded-xl border-2 border-border p-3 hover:border-primary";
  return <>
    <Button type="button" size={size} variant="outline" onClick={() => setOpen(true)}><MessageCircle />{bn ? "যোগাযোগ" : "Contact"}</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader><DialogTitle>{bn ? "আমাদের সাথে যোগাযোগ" : "Contact us"}</DialogTitle><DialogDescription>{bn ? "যেকোনো একটি মাধ্যম বেছে নিন।" : "Choose any option."}</DialogDescription></DialogHeader>
        <div className="grid gap-3">
          {biz.phone && <a href={`tel:${biz.phone.replace(/[^0-9+]/g, "")}`} className={row}><span className="grid h-10 w-10 place-items-center rounded-full bg-accent text-accent-foreground"><Phone className="h-5 w-5" /></span><span><strong className="block">{bn ? "ফোন" : "Phone"}</strong><span className="text-sm text-muted-foreground" data-no-tx>{biz.phone}</span></span></a>}
          {biz.whatsapp && <a href={`https://wa.me/${waDigits(biz.whatsapp)}`} target="_blank" rel="noopener noreferrer" className={row}><span className="grid h-10 w-10 place-items-center rounded-full bg-whatsapp text-social-foreground"><WhatsAppIcon size={20} /></span><span><strong className="block">WhatsApp</strong><span className="text-sm text-muted-foreground" data-no-tx>{biz.whatsapp}</span></span></a>}
          {biz.email && <a href={`mailto:${biz.email}`} className={row}><span className="grid h-10 w-10 place-items-center rounded-full bg-navbar text-navbar-foreground"><Mail className="h-5 w-5" /></span><span><strong className="block">{bn ? "ইমেইল" : "Email"}</strong><span className="break-all text-sm text-muted-foreground" data-no-tx>{biz.email}</span></span></a>}
        </div>
      </DialogContent>
    </Dialog>
  </>;
}

import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Share2, MessageCircle, Mail, Copy, Send } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  openWhatsApp,
  openMessenger,
  openEmail,
  copyText,
  getLastPhone,
  setLastPhone,
  getLastMessenger,
  setLastMessenger,
} from "@/utils/share";

interface Props {
  text: string;
  subject?: string;
  className?: string;
  buttonClassName?: string;
  size?: "sm" | "md";
  iconOnly?: boolean;
}

export default function ShareMenu({ text, subject, className, buttonClassName, size = "sm", iconOnly = false }: Props) {
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState(() => getLastPhone());
  const [msgr, setMsgr] = useState(() => getLastMessenger());

  const handleWA = () => {
    if (phone.trim()) setLastPhone(phone.trim());
    openWhatsApp(text, phone.trim() || undefined);
    setOpen(false);
  };
  const handleMsgr = () => {
    if (msgr.trim()) setLastMessenger(msgr.trim());
    openMessenger(text, msgr.trim() || undefined);
    setOpen(false);
  };
  const handleEmail = () => { openEmail(text, subject); setOpen(false); };
  const handleCopy = async () => {
    const ok = await copyText(text);
    toast({ title: ok ? "কপি হয়েছে" : "কপি ব্যর্থ", variant: ok ? "default" : "destructive" });
    setOpen(false);
  };

  const btnPad = size === "sm" ? "px-2 py-1 text-[11px]" : "px-3 py-1.5 text-xs";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={`flex items-center gap-1 font-medium rounded-md border bg-primary/10 border-primary/30 text-primary hover:bg-primary/20 transition-colors ${btnPad} ${buttonClassName || ""}`}
        >
          <Share2 className="h-3 w-3" />
          {!iconOnly && "Share"}
        </button>
      </PopoverTrigger>
      <PopoverContent className={`w-72 p-3 space-y-2.5 z-50 ${className || ""}`} align="end">
        <div className="space-y-1.5">
          <label className="text-[10px] font-semibold text-muted-foreground uppercase">WhatsApp number (optional)</label>
          <div className="flex gap-1.5">
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="h-8 text-xs"
            />
            <button
              onClick={handleWA}
              className="flex items-center gap-1 px-2.5 h-8 rounded-md bg-green-600 hover:bg-green-700 text-white text-xs font-medium"
            >
              <Send className="h-3 w-3" /> Send
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[10px] font-semibold text-muted-foreground uppercase">Messenger username (optional)</label>
          <div className="flex gap-1.5">
            <Input
              value={msgr}
              onChange={(e) => setMsgr(e.target.value)}
              placeholder="username"
              className="h-8 text-xs"
            />
            <button
              onClick={handleMsgr}
              className="flex items-center gap-1 px-2.5 h-8 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
            >
              <MessageCircle className="h-3 w-3" /> Open
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 pt-1 border-t">
          <button
            onClick={handleEmail}
            className="flex items-center justify-center gap-1 h-8 rounded-md bg-muted hover:bg-muted/70 text-xs font-medium"
          >
            <Mail className="h-3 w-3" /> Email
          </button>
          <button
            onClick={handleCopy}
            className="flex items-center justify-center gap-1 h-8 rounded-md bg-muted hover:bg-muted/70 text-xs font-medium"
          >
            <Copy className="h-3 w-3" /> Copy
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

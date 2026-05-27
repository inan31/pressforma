import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Save } from "lucide-react";
import { toast } from "@/hooks/use-toast";

const KEY_DESIGNER = "designer_whatsapp";
const KEY_MESSENGER = "default_messenger_username";

const upsertSetting = async (key: string, value: string) => {
  const { data: existing } = await supabase.from("site_settings").select("id").eq("key", key).maybeSingle();
  if (existing) {
    return supabase.from("site_settings").update({ value, updated_at: new Date().toISOString() }).eq("key", key);
  }
  return supabase.from("site_settings").insert({ key, value });
};

const SettingsAdmin = () => {
  const qc = useQueryClient();
  const { data: settings = {}, isLoading } = useSiteSettings();
  const [designer, setDesigner] = useState("");
  const [messenger, setMessenger] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDesigner(settings[KEY_DESIGNER] || "");
    setMessenger(settings[KEY_MESSENGER] || "");
  }, [settings]);

  const save = async () => {
    setSaving(true);
    const r1 = await upsertSetting(KEY_DESIGNER, designer.trim());
    const r2 = await upsertSetting(KEY_MESSENGER, messenger.trim());
    setSaving(false);
    if (r1.error || r2.error) {
      toast({ title: "সেভ হয়নি", description: r1.error?.message || r2.error?.message, variant: "destructive" });
    } else {
      toast({ title: "সেভ হয়েছে" });
      qc.invalidateQueries({ queryKey: ["site-settings"] });
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-4">
      <div>
        <h1 className="text-xl font-bold text-foreground">সেটিংস</h1>
        <p className="text-xs text-muted-foreground mt-0.5">Default shortcuts for sharing</p>
      </div>

      {isLoading ? (
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      ) : (
        <div className="bg-card border rounded-xl p-4 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Designer WhatsApp Number</label>
            <Input
              value={designer}
              onChange={(e) => setDesigner(e.target.value)}
              placeholder="01XXXXXXXXX (Source file পাঠানোর জন্য)"
              className="h-9"
            />
            <p className="text-[11px] text-muted-foreground">
              Source file এর পাশে "Send to Designer" বাটন থেকে সরাসরি এই নাম্বারে যাবে।
            </p>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Default Messenger Username (optional)</label>
            <Input
              value={messenger}
              onChange={(e) => setMessenger(e.target.value)}
              placeholder="m.me username"
              className="h-9"
            />
          </div>
          <div className="flex justify-end">
            <Button onClick={save} disabled={saving} size="sm">
              {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
              সেভ করুন
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsAdmin;

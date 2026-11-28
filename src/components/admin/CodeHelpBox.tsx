import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CODE_HELP_DEFAULT, normalizeCodeHelp, type CodeHelp } from "@/lib/codeHelp";

/** Admin edit for the note under the mobile code box. */
export default function CodeHelpBox() {
  const [h, setH] = useState<CodeHelp>(CODE_HELP_DEFAULT);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void supabase.from("site_pages").select("data").eq("slug", "code-help").maybeSingle().then(({ data }) => { if (data) setH(normalizeCodeHelp(data.data)); }); }, []);
  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from("site_pages").upsert({ slug: "code-help", data: h as never, updated_at: new Date().toISOString() });
    setBusy(false);
    toast[error ? "error" : "success"](error ? "Save failed" : "Note saved");
  };
  return (
    <div className="space-y-3 rounded-xl border-2 border-border bg-surface p-4">
      <h3 className="text-base font-extrabold">Mobile Code Help Note</h3>
      <p className="text-xs text-muted-foreground">Shown below the verification code box for international numbers. Leave empty to use the default text.</p>
      <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={h.enabled} onChange={e => setH({ ...h, enabled: e.target.checked })} />Show note</label>
      <label className="block space-y-1"><span className="text-sm font-bold">Bangla</span><Textarea data-no-tx rows={2} value={h.bn} onChange={e => setH({ ...h, bn: e.target.value })} /></label>
      <label className="block space-y-1"><span className="text-sm font-bold">English</span><Textarea data-no-tx rows={2} value={h.en} onChange={e => setH({ ...h, en: e.target.value })} /></label>
      <Button type="button" disabled={busy} onClick={save}>Save</Button>
    </div>
  );
}

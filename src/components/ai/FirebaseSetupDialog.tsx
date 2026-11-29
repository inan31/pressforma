import { useState } from "react";
import { CheckCircle2, Cloud, Cpu, Settings2, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  hasCustomFirebaseConfig,
  loadFirebaseConfig,
  saveFirebaseConfig,
  type OnDeviceReadiness,
} from "@/lib/ai/firebase";
import { toast } from "sonner";

type Props = {
  onDeviceStatus: OnDeviceReadiness;
  onSaved: () => void;
};

export default function FirebaseSetupDialog({ onDeviceStatus, onSaved }: Props) {
  const current = loadFirebaseConfig();
  const isCustom = hasCustomFirebaseConfig();
  const [open, setOpen] = useState(false);
  const [paste, setPaste] = useState("");
  const [apiKey, setApiKey] = useState(current?.apiKey ?? "");
  const [projectId, setProjectId] = useState(current?.projectId ?? "");
  const [appId, setAppId] = useState(current?.appId ?? "");
  const [authDomain, setAuthDomain] = useState(current?.authDomain ?? "");
  const [recaptchaSiteKey, setRecaptchaSiteKey] = useState(current?.recaptchaSiteKey ?? "");

  function parseSnippet(raw: string) {
    setPaste(raw);
    const pick = (key: string) => {
      const m = raw.match(new RegExp(`${key}\\s*[:=]\\s*["']([^"']+)["']`));
      return m ? m[1].trim() : "";
    };
    const k = pick("apiKey");
    const p = pick("projectId");
    const a = pick("appId");
    const d = pick("authDomain");
    if (k) setApiKey(k);
    if (p) setProjectId(p);
    if (a) setAppId(a);
    if (d) setAuthDomain(d);
  }

  function handleSave() {
    if (!apiKey.trim() || !projectId.trim() || !appId.trim()) {
      toast.error("Please fill API Key, Project ID, and App ID.");
      return;
    }
    saveFirebaseConfig({
      apiKey: apiKey.trim(),
      projectId: projectId.trim(),
      appId: appId.trim(),
      authDomain: authDomain.trim() || `${projectId.trim()}.firebaseapp.com`,
      ...(recaptchaSiteKey.trim() ? { recaptchaSiteKey: recaptchaSiteKey.trim() } : {}),
    });
    onSaved();
    setOpen(false);
    toast.success("Firebase AI Logic config saved on this browser.");
  }

  function handleClear() {
    saveFirebaseConfig(null);
    const fallback = loadFirebaseConfig();
    setApiKey(fallback?.apiKey ?? "");
    setProjectId(fallback?.projectId ?? "");
    setAppId(fallback?.appId ?? "");
    setAuthDomain(fallback?.authDomain ?? "");
    setRecaptchaSiteKey(fallback?.recaptchaSiteKey ?? "");
    setPaste("");
    onSaved();
    toast.success("Restored built-in PressForma Firebase config.");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 border border-border/70 bg-surface px-2.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Settings2 className="h-3.5 w-3.5" />
          {current ? "Firebase Connected" : "Connect Firebase AI"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Firebase AI Logic (Hybrid Inference) Setup</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 text-sm">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-muted/40 p-2.5">
              <div className="flex items-center gap-1.5 font-semibold">
                <Cpu className="h-4 w-4 text-primary" /> On-device (Gemini Nano)
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Status: <strong className="text-foreground">{onDeviceStatus}</strong> (Chrome desktop 139+ with Prompt API enabled)
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/40 p-2.5">
              <div className="flex items-center gap-1.5 font-semibold">
                <Cloud className="h-4 w-4 text-accent" /> Firebase Cloud Gemini
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {current ? `Firebase project: ${current.projectId}` : "Firebase is not linked yet"}
              </p>
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-muted-foreground">
              Quick paste firebaseConfig snippet from Firebase Console
            </span>
            <textarea
              rows={3}
              value={paste}
              onChange={(e) => parseSnippet(e.target.value)}
              placeholder='const firebaseConfig = { apiKey: "...", projectId: "...", appId: "..." };'
              className="w-full rounded-md border border-border bg-background p-2 font-mono text-xs outline-none focus:border-primary"
            />
          </label>

          <div className="grid gap-2 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="font-semibold">API Key</span>
              <input className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2 text-xs" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="AIza..." />
            </label>
            <label className="block text-xs">
              <span className="font-semibold">Project ID</span>
              <input className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2 text-xs" value={projectId} onChange={(e) => setProjectId(e.target.value)} placeholder="pressforma-ai" />
            </label>
            <label className="block text-xs">
              <span className="font-semibold">App ID</span>
              <input className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2 text-xs" value={appId} onChange={(e) => setAppId(e.target.value)} placeholder="1:...:web:..." />
            </label>
            <label className="block text-xs">
              <span className="font-semibold">Auth Domain</span>
              <input className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2 text-xs" value={authDomain} onChange={(e) => setAuthDomain(e.target.value)} placeholder="project.firebaseapp.com" />
            </label>
          </div>

          <label className="block text-xs">
            <span className="font-semibold">App Check reCAPTCHA v3 Site Key (optional)</span>
            <input className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2 text-xs" value={recaptchaSiteKey} onChange={(e) => setRecaptchaSiteKey(e.target.value)} placeholder="6Lc..." />
          </label>

          <div className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
            <strong className="text-foreground">App Check status:</strong>{" "}
            {current?.recaptchaSiteKey
              ? "reCAPTCHA v3 token verification enabled."
              : "No reCAPTCHA v3 site key set — keep App Check unenforced in Firebase Console for Firebase AI Logic, or add your site key above."}
          </div>

          <p className="text-xs text-muted-foreground">
            Built-in project <strong>pressforma-ai</strong> is pre-linked automatically. If Firebase App Check is enforced on your project, add your reCAPTCHA v3 site key above.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {isCustom ? (
              <Button type="button" variant="outline" size="sm" onClick={handleClear} className="text-destructive">
                <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Reset to default
              </Button>
            ) : <span />}
            <Button type="button" onClick={handleSave} className="gap-1.5">
              <CheckCircle2 className="h-4 w-4" /> Save Firebase Config
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
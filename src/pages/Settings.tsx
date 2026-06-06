import { useEffect, useRef, useState } from "react";
import { Settings as SettingsIcon, RotateCcw, Check } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { loadV2, saveV2, resetV2 } from "@/lib/settings/v2/store";
import { DEFAULT_SETTINGS_V2 } from "@/lib/settings/v2/defaults";
import type { AppSettingsV2 } from "@/lib/settings/v2/types";
import PaperTab from "@/components/settings/PaperTab";
import BoardTab from "@/components/settings/BoardTab";
import MachineTab from "@/components/settings/MachineTab";
import MiscTab from "@/components/settings/MiscTab";
import RestoreBackupBanner from "@/components/settings/RestoreBackupBanner";

export default function Settings() {
  const { lang } = useI18n();
  const bn = lang === "bn";
  const [s, setS] = useState<AppSettingsV2>(() => loadV2());
  const [saved, setSaved] = useState(false);
  const debounce = useRef<number | null>(null);
  const skipFirst = useRef(true);

  // Auto-save (debounced 500ms)
  useEffect(() => {
    if (skipFirst.current) { skipFirst.current = false; return; }
    if (debounce.current) window.clearTimeout(debounce.current);
    debounce.current = window.setTimeout(() => {
      saveV2(s);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1500);
    }, 500);
    return () => { if (debounce.current) window.clearTimeout(debounce.current); };
  }, [s]);

  const reset = () => {
    resetV2();
    setS(DEFAULT_SETTINGS_V2);
    toast.success(bn ? "Reset হয়েছে — default values ফিরে এসেছে।" : "Reset — defaults restored.");
  };

  return (
    <div className={cn("container py-6 max-w-5xl", bn && "font-bn")}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-primary mb-2">
            <SettingsIcon className="h-3 w-3" />
            {bn ? "সরল সেটিংস" : "Simplified settings"}
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
            {bn ? "সেটিংস" : "Settings"}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {bn
              ? "চারটি ভাগ — কাগজ, বোর্ড, মেশিন, অন্যান্য। সব auto-save।"
              : "Four sections — Paper, Board, Machine, Other. Everything auto-saves."}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs text-success">
              <Check className="h-3.5 w-3.5" /> {bn ? "Saved" : "Saved"}
            </span>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm">
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                {bn ? "Reset" : "Reset"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{bn ? "সব default-এ ফিরে যাবে?" : "Reset to defaults?"}</AlertDialogTitle>
                <AlertDialogDescription>
                  {bn
                    ? "এই page-এর সব edit মুছে যাবে। undo করা যাবে না।"
                    : "All edits on this page will be cleared. Cannot be undone."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{bn ? "বাতিল" : "Cancel"}</AlertDialogCancel>
                <AlertDialogAction onClick={reset}>{bn ? "হ্যাঁ" : "Reset"}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <RestoreBackupBanner bn={bn} />

      <Tabs defaultValue="paper" className="w-full">
        <TabsList className="grid w-full grid-cols-4 mb-4">
          <TabsTrigger value="paper">{bn ? "কাগজ" : "Paper"}</TabsTrigger>
          <TabsTrigger value="board">{bn ? "বোর্ড" : "Board"}</TabsTrigger>
          <TabsTrigger value="machine">{bn ? "মেশিন" : "Machine"}</TabsTrigger>
          <TabsTrigger value="misc">{bn ? "অন্যান্য" : "Other"}</TabsTrigger>
        </TabsList>

        <TabsContent value="paper" className="mt-0">
          <PaperTab papers={s.papers} onChange={(papers) => setS({ ...s, papers })} bn={bn} />
        </TabsContent>
        <TabsContent value="board" className="mt-0">
          <BoardTab boards={s.boards} onChange={(boards) => setS({ ...s, boards })} bn={bn} />
        </TabsContent>
        <TabsContent value="machine" className="mt-0">
          <MachineTab machines={s.machines} onChange={(machines) => setS({ ...s, machines })} bn={bn} />
        </TabsContent>
        <TabsContent value="misc" className="mt-0">
          <MiscTab misc={s.misc} onChange={(misc) => setS({ ...s, misc })} bn={bn} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

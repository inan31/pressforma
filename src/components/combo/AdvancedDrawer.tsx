// AdvancedDrawer — collapsible advanced settings for the Combo Plate page.
// Values are stored in mm in the UI; combo engine consumes inches (converted by caller).

import { Settings2, ChevronDown } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import NumField from "@/components/ui/NumField";

export interface AdvancedSettings {
  gripperMm: number;        // default 10mm  (~0.4")
  kerfMm: number;           // default 3mm
  bleedMm: number;          // default 3mm
  rotateAllowed: boolean;
  plateCostOverride: number | null;     // ৳ per plate
  impressionRateOverride: number | null; // ৳ per 1000 impressions
}

export const defaultAdvanced: AdvancedSettings = {
  gripperMm: 10,
  kerfMm: 3,
  bleedMm: 3,
  rotateAllowed: true,
  plateCostOverride: null,
  impressionRateOverride: null,
};

interface AdvancedDrawerProps {
  value: AdvancedSettings;
  onChange: (next: AdvancedSettings) => void;
  bn: boolean;
}

export function AdvancedDrawer({ value, onChange, bn }: AdvancedDrawerProps) {
  const set = <K extends keyof AdvancedSettings>(k: K, v: AdvancedSettings[K]) =>
    onChange({ ...value, [k]: v });

  return (
    <Collapsible className="rounded-2xl border-2 border-dashed border-border bg-surface/30">
      <CollapsibleTrigger className="w-full flex items-center justify-between gap-2 px-4 py-3 group">
        <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground group-hover:text-foreground transition">
          <Settings2 className="h-4 w-4" />
          {bn ? "অ্যাডভান্সড সেটিংস" : "Advanced settings"}
        </div>
        <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="px-4 pb-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <NumField
            label={bn ? "গ্রিপার (mm)" : "Gripper (mm)"}
            value={value.gripperMm}
            onChange={(v) => set("gripperMm", v)}
            min={0}
            max={30}
          />
          <NumField
            label={bn ? "কাটিং gap / Kerf (mm)" : "Cutting gap / Kerf (mm)"}
            value={value.kerfMm}
            onChange={(v) => set("kerfMm", v)}
            min={0}
            max={20}
          />
          <NumField
            label={bn ? "ব্লিড (mm)" : "Bleed (mm)"}
            value={value.bleedMm}
            onChange={(v) => set("bleedMm", v)}
            min={0}
            max={10}
          />
          <NumField
            label={bn ? "প্লেট প্রাইস ওভাররাইড (৳)" : "Plate price override (৳)"}
            value={value.plateCostOverride ?? 0}
            onChange={(v) => set("plateCostOverride", v > 0 ? v : null)}
            min={0}
            placeholder={bn ? "ডিফল্ট" : "Default"}
          />
          <NumField
            label={bn ? "ইম্প্রেশন রেট (৳/১০০০)" : "Impression rate (৳/1000)"}
            value={value.impressionRateOverride ?? 0}
            onChange={(v) => set("impressionRateOverride", v > 0 ? v : null)}
            min={0}
            placeholder={bn ? "ডিফল্ট" : "Default"}
          />
          <label className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2.5">
            <div>
              <div className="text-xs font-semibold">
                {bn ? "৯০° ঘোরানো allowed" : "Allow 90° rotation"}
              </div>
              <div className="text-[10px] text-muted-foreground">
                {bn ? "ভালো ফিটের জন্য" : "For better fitting"}
              </div>
            </div>
            <Switch
              checked={value.rotateAllowed}
              onCheckedChange={(v) => set("rotateAllowed", v)}
            />
          </label>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

function NumField({
  label,
  value,
  onChange,
  min,
  max,
  placeholder,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  placeholder?: string;
}) {
  return (
    <label className="block rounded-lg border border-border bg-background px-3 py-2">
      <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <NumField  value={value || ""}
        min={min}
        max={max}
        step={0.5}
        placeholder={placeholder}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className={cn(
          "mt-0.5 w-full bg-transparent text-sm font-mono font-semibold focus:outline-none"
        )}
      />
    </label>
  );
}

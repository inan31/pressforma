import { useEffect, useState } from "react";
import PressExtrasRow from "@/components/press/PressExtrasRow";
import { PRESETS_EVENT } from "@/lib/settings/presets";
import { loadPressExtras, savePressExtras, type PressExtras } from "@/lib/settings/pressExtras";

export default function PressExtrasSettings() {
  const [v, setV] = useState<PressExtras>(loadPressExtras);
  useEffect(() => {
    const on = () => setV(loadPressExtras());
    window.addEventListener(PRESETS_EVENT, on); window.addEventListener("storage", on);
    return () => { window.removeEventListener(PRESETS_EVENT, on); window.removeEventListener("storage", on); };
  }, []);
  return <PressExtrasRow {...v} onChange={(p) => { const nv = { ...v, ...p } as PressExtras; setV(nv); savePressExtras(nv); }} />;
}

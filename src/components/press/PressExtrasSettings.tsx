import { useState } from "react";
import PressExtrasRow from "@/components/press/PressExtrasRow";
import { loadPressExtras, savePressExtras, type PressExtras } from "@/lib/settings/pressExtras";

export default function PressExtrasSettings() {
  const [v, setV] = useState<PressExtras>(loadPressExtras);
  return <PressExtrasRow {...v} onChange={(p) => { const nv = { ...v, ...p } as PressExtras; setV(nv); savePressExtras(nv); }} />;
}

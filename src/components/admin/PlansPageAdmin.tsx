import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Region } from "@/lib/plans";
import TrialRulesBox from "./TrialRulesBox";
import SmsLogBox from "./SmsLogBox";
import CodeHelpBox from "./CodeHelpBox";
import PlanManager from "./PlanManager";
import PlansGuideBox from "./PlansGuideBox";
import BdSignupManager from "./BdSignupManager";

/** One admin place for everything on the public Plans page: texts, trial rules, plans, steps and questions. */
export default function PlansPageAdmin() {
  const [region, setRegion] = useState<Region>("bd");
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">প্ল্যান পাতায় যা যা দেখা যায় সব এখান থেকে বদলাবেন। আগে দেশ বাছুন, তারপর প্রতিটি অংশ বদলে সেই অংশের "সংরক্ষণ" চাপুন।</p>
      <div className="sticky top-0 z-10 flex gap-2 bg-background py-2">{(["bd", "intl"] as const).map(k => <Button key={k} size="lg" variant={region === k ? "default" : "outline"} onClick={() => setRegion(k)}>{k === "bd" ? "বাংলাদেশ" : "বিদেশ"}</Button>)}</div>
      <PlansGuideBox key={`g-${region}`} region={region} />
      <TrialRulesBox region={region} />
      <CodeHelpBox />
      <SmsLogBox />
      <section className="space-y-3 rounded-xl border-2 border-border bg-card p-4"><h2 className="text-lg font-bold">প্ল্যান ও দাম ({region === "bd" ? "বাংলাদেশ" : "বিদেশ"})</h2><PlanManager region={region} /></section>
      {region === "bd" && <BdSignupManager />}
    </div>
  );
}

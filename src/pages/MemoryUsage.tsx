import { Link } from "react-router-dom";
import { ArrowLeft, HardDrive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
export default function MemoryUsage() {
  const { lang } = useI18n(); const bn = lang !== "en";
  return <div className="container py-8"><Button asChild variant="outline"><Link to="/"><ArrowLeft />{bn ? "ফিরে যান" : "Back"}</Link></Button><div className="mx-auto flex max-w-xl flex-col items-center py-16 text-center"><HardDrive className="mb-5 h-12 w-12 text-primary" /><h1 className="text-2xl font-bold">{bn ? "মেমোরি ব্যবহার" : "Storage usage"}</h1><p className="mt-4 text-lg text-muted-foreground">{bn ? "শিগগির আসছে" : "Coming soon"}</p></div></div>;
}
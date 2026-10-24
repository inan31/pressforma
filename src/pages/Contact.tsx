import InfoPageShell from "@/components/info/InfoPageShell";
import { useSitePage } from "@/lib/sitePages/useSitePage";

export default function Contact() {
  return <InfoPageShell page={useSitePage("contact")} />;
}

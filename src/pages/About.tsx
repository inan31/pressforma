import InfoPageShell from "@/components/info/InfoPageShell";
import { useSitePage } from "@/lib/sitePages/useSitePage";

export default function About() {
  return <InfoPageShell page={useSitePage("about")} />;
}

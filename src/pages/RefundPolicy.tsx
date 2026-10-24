import InfoPageShell from "@/components/info/InfoPageShell";
import { useSitePage } from "@/lib/sitePages/useSitePage";

export default function RefundPolicy({ id }: { id?: string }) {
  return <InfoPageShell id={id} page={useSitePage("refund")} />;
}

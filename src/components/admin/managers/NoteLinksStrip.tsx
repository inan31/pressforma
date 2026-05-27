import { Link as LinkIcon } from "lucide-react";
import { extractLinks, hostnameOf } from "@/utils/extractLinks";

export default function NoteLinksStrip({ content }: { content: string }) {
  const links = extractLinks(content);
  if (links.length === 0) return null;
  return (
    <div className="flex items-center gap-1.5 flex-wrap pt-1">
      <LinkIcon className="h-3 w-3 text-muted-foreground shrink-0" />
      {links.map((u) => (
        <a
          key={u}
          href={u}
          target="_blank"
          rel="noopener noreferrer"
          title={u}
          className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 hover:underline max-w-[220px] truncate"
        >
          {hostnameOf(u)}
        </a>
      ))}
    </div>
  );
}

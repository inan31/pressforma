import { Fragment } from "react";
import { splitLinks } from "@/lib/linkify";

/** Shows text as-is, but web links (http, www, wa.me …) become tappable and open in a new tab. */
export default function Linkify({ text }: { text: string | null | undefined }) {
  if (!text) return null;
  return <>{splitLinks(text).map((p, i) => p.href
    ? <a key={i} href={p.href} target="_blank" rel="noopener noreferrer" data-no-tx onClick={e => e.stopPropagation()} className="break-all font-semibold text-primary underline underline-offset-2">{p.text}</a>
    : <Fragment key={i}>{p.text}</Fragment>)}</>;
}

/** Under an editable box: the links found in its text, as tappable chips. */
export function LinksIn({ text }: { text: string | null | undefined }) {
  const links = text ? splitLinks(text).filter(p => p.href) : [];
  if (!links.length) return null;
  return <div className="flex flex-wrap gap-1.5 pt-1">{links.map((l, i) => <a key={i} href={l.href} target="_blank" rel="noopener noreferrer" data-no-tx className="max-w-full truncate rounded-md border border-primary/40 bg-primary/5 px-2 py-1 text-xs font-semibold text-primary underline">{l.text}</a>)}</div>;
}

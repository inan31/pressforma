import { Fragment } from "react";
import { splitLinks } from "@/lib/linkify";

/** Shows text as-is, but web links (http, www, wa.me …) become tappable and open in a new tab. */
export default function Linkify({ text }: { text: string | null | undefined }) {
  if (!text) return null;
  return <>{splitLinks(text).map((p, i) => p.href
    ? <a key={i} href={p.href} target="_blank" rel="noopener noreferrer" data-no-tx onClick={e => e.stopPropagation()} className="break-all font-semibold text-primary underline underline-offset-2">{p.text}</a>
    : <Fragment key={i}>{p.text}</Fragment>)}</>;
}

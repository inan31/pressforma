import type { ReactNode } from "react";
import * as Icons from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { SitePageData } from "@/lib/sitePages";
import pressformaLogo from "@/assets/brand-logo.png";

export function sectionIcon(name: string): LucideIcon {
  const I = (Icons as unknown as Record<string, LucideIcon>)[name];
  return I ?? Icons.FileText;
}

const LINK_RE = /(https?:\/\/[^\s)>,]+|\S+@\S+\.[A-Za-z]{2,}|\+?\d[\d\s-]{7,}\d)/g;
const linkCls = "underline-offset-4 hover:text-accent hover:underline";
/** Each URL, phone number or email inside a line becomes its own tap target (lines may hold several). */
const linkify = (t: string) => {
  const parts = t.trim().split(LINK_RE);
  if (parts.length === 1) return parts[0];
  return parts.map((p, i) => i % 2 === 0 ? p : p.startsWith("http")
    ? <a key={i} href={p} target="_blank" rel="noopener noreferrer" className={linkCls}>{p}</a>
    : p.includes("@")
    ? <a key={i} href={`mailto:${p}`} className={linkCls}>{p}</a>
    : <a key={i} href={`tel:${p.replace(/[\s-]/g, "")}`} className={linkCls}>{p}</a>);
};

/** Dark-green info page: hero, side index and numbered section cards. */
export default function InfoPageShell({ page, id, children }: { page: SitePageData; id?: string; children?: ReactNode }) {
  const { lang } = useI18n();
  const bn = lang !== "en";
  const pre = id ? `${id}-` : "";
  return (
    <div id={id} className="info-dark-page scroll-mt-16 text-info-foreground">
      <section className="info-grid-hero relative overflow-hidden">
        <div className="relative mx-auto max-w-5xl px-4 py-14 text-center md:py-20">
          <img src={pressformaLogo} alt="PressForma" className="mx-auto h-20 w-20 rounded-full bg-info-foreground object-contain p-1 shadow-xl" />
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight md:text-5xl">{bn ? page.title_bn : page.title_en}</h1>
          {(bn ? page.sub_bn : page.sub_en) && <p className="mx-auto mt-4 max-w-2xl text-base leading-8 text-info-muted md:text-lg">{bn ? page.sub_bn : page.sub_en}</p>}
        </div>
      </section>
      <div className="mx-auto max-w-5xl px-4 py-10 md:py-14">
        <div className="space-y-5">
          {page.sections.map((s, i) => {
            const Icon = sectionIcon(s.icon);
            const body = (bn ? s.body_bn : s.body_en).split("\n").filter(Boolean);
            return (
              <section key={i} id={`${pre}s${i}`} className="scroll-mt-20 rounded-2xl border-2 border-info-foreground/20 bg-info-surface p-5 shadow-lg md:p-7">
                <div className="flex items-start gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground"><Icon className="h-6 w-6" /></span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-accent">{String(i + 1).padStart(2, "0")} · {bn ? s.title_en : s.title_bn}</p>
                    <h2 className="mt-0.5 text-xl font-bold md:text-2xl">{bn ? s.title_bn : s.title_en}</h2>
                  </div>
                </div>
                {body.length > 1
                  ? <ul className="mt-4 space-y-2.5 text-base leading-8 text-info-muted">{body.map((b, k) => <li key={k} className="flex gap-3"><span className="mt-3 h-2 w-2 shrink-0 rounded-full bg-accent" /><span>{linkify(b)}</span></li>)}</ul>
                  : <p className="mt-4 break-words text-base leading-8 text-info-muted">{body[0] ? linkify(body[0]) : null}</p>}
              </section>
            );
          })}
          {children}
        </div>
      </div>
    </div>
  );
}

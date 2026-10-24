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

const linkify = (t: string) => {
  const s = t.trim();
  if (/^\+?\d[\d\s-]{7,}$/.test(s)) return <a href={`tel:${s.replace(/\s/g, "")}`} className="underline-offset-4 hover:text-accent hover:underline">{s}</a>;
  if (/^\S+@\S+\.\S+$/.test(s)) return <a href={`mailto:${s}`} className="underline-offset-4 hover:text-accent hover:underline">{s}</a>;
  return s;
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
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[230px_1fr] md:py-14">
        <nav aria-label="Contents" className="hidden md:block">
          <div className="sticky top-20 rounded-2xl border-2 border-info-foreground/20 bg-info-surface p-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-accent">{bn ? "সূচি" : "Contents"}</p>
            <ol className="space-y-1.5 text-sm">{page.sections.map((s, i) => <li key={i}><a href={`#${pre}s${i}`} className="flex gap-2 rounded-lg px-2 py-1.5 text-info-muted transition hover:bg-info-foreground/10 hover:text-info-foreground"><span className="font-bold text-accent">{String(i + 1).padStart(2, "0")}</span>{bn ? s.title_bn : s.title_en}</a></li>)}</ol>
          </div>
        </nav>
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

import type { LucideIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type InfoSection = {
  icon?: LucideIcon;
  titleBn: string;
  titleEn: string;
  bodyBn: string[];
  bodyEn?: string[];
};

type InfoPageProps = {
  eyebrowBn?: string;
  eyebrowEn?: string;
  titleBn: string;
  titleEn: string;
  introBn: string;
  introEn: string;
  sections: InfoSection[];
  children?: React.ReactNode;
};

export default function InfoPage({
  eyebrowBn,
  eyebrowEn,
  titleBn,
  titleEn,
  introBn,
  introEn,
  sections,
  children,
}: InfoPageProps) {
  const { lang } = useI18n();
  const bn = lang === "bn";

  return (
    <div className={cn("pb-12", bn && "font-bn")}>
      <section className="border-b border-border bg-gradient-primary text-primary-foreground">
        <div className="container py-12 md:py-16">
          {(eyebrowBn || eyebrowEn) && (
            <p className="mb-2 text-sm font-semibold opacity-80">{bn ? eyebrowBn : eyebrowEn}</p>
          )}
          <h1 className="font-display text-3xl font-bold md:text-5xl">{bn ? titleBn : titleEn}</h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 opacity-90 md:text-base">
            {bn ? introBn : introEn}
          </p>
        </div>
      </section>

      <div className="container max-w-5xl py-8 md:py-12">
        <div className="grid gap-5 md:grid-cols-2">
          {sections.map((section) => {
            const Icon = section.icon;
            return (
              <section key={section.titleEn} className="rounded-lg border-2 border-border bg-surface p-5 shadow-[var(--shadow-card)] md:p-7">
                <div className="mb-4 flex items-center gap-3">
                  {Icon && (
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </span>
                  )}
                  <div>
                    <h2 className="text-xl font-bold">{section.titleBn}</h2>
                    <p className="text-sm text-muted-foreground">{section.titleEn}</p>
                  </div>
                </div>
                <div className="space-y-3 text-sm leading-7 text-muted-foreground">
                  {section.bodyBn.map((text) => <p key={text}>{text}</p>)}
                </div>
                {section.bodyEn && (
                  <div className="mt-5 border-t border-border pt-5 text-sm leading-7 text-muted-foreground">
                    {section.bodyEn.map((text) => <p key={text} className="mb-3 last:mb-0">{text}</p>)}
                  </div>
                )}
              </section>
            );
          })}
        </div>
        {children}
      </div>
    </div>
  );
}
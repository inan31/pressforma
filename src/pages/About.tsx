import { useI18n } from "@/lib/i18n";
export default function About() {
  const { t, lang } = useI18n();
  const bn = lang === "bn";
  return (
    <div className={`container py-16 max-w-3xl ${bn ? "font-bn" : ""}`}>
      <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight mb-6">
        {bn ? "PressForma সম্পর্কে" : "About PressForma"}
      </h1>
      <div className="prose prose-invert max-w-none text-muted-foreground leading-relaxed space-y-4">
        <p>
          {bn
            ? "PressForma হলো প্রিন্টিং প্রেস ব্যবসায়ী, দোকানদার, এবং অপারেটরদের জন্য তৈরি একটি স্মার্ট কাটিং ও ইম্পোজিশন ক্যালকুলেটর।"
            : "PressForma is a smart cutting & imposition calculator built for printing press owners, shop operators, and designers."}
        </p>
        <p>
          {bn
            ? "Bangladesh এর press floor এর বাস্তব workflow থেকে rules extract করে বানানো — gripper, bleed, plate margin, forma, spine, lock-bottom imposition — সব কিছু respected।"
            : "Rules extracted from real Bangladesh press floor workflow — gripper, bleed, plate margin, forma, spine, lock-bottom imposition — all respected."}
        </p>
        <p className="text-xs font-mono text-muted-foreground/70">
          Phase 1 · v0.1 · {t("footer.built")}
        </p>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { acceptDisclaimer, disclaimerAccepted, DISCLAIMER_DELAY_MS, disclaimerDue } from '@/lib/homeDisclaimer';
import logo from '@/assets/brand-logo.png';
import { supabase } from '@/integrations/supabase/client';
import Linkify from "@/components/Linkify";
import { DISCLAIMER_DEFAULT, normalizeDisclaimer, type DisclaimerContent } from '@/lib/disclaimerContent';

export default function HomeDisclaimer() {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState<DisclaimerContent>(DISCLAIMER_DEFAULT);
  useEffect(() => {
    let live = true;
    supabase.from('site_pages').select('data').eq('slug', 'disclaimer').maybeSingle().then(({ data }) => {
      if (live && data) setContent(normalizeDisclaimer(data.data));
    });
    return () => { live = false; };
  }, []);
  const notices = [{ lang: 'bn', ...content.bn }, { lang: 'en', ...content.en }];
  useEffect(() => {
    if (disclaimerAccepted(window.sessionStorage)) return;
    const timer = window.setTimeout(() => {
      if (disclaimerDue(disclaimerAccepted(window.sessionStorage), DISCLAIMER_DELAY_MS)) setOpen(true);
    }, DISCLAIMER_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <Dialog open={open && content.enabled}>
      <DialogContent hideCloseButton aria-describedby={undefined}
        onEscapeKeyDown={event => event.preventDefault()}
        onInteractOutside={event => event.preventDefault()}
        className="flex max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-5xl flex-col gap-0 overflow-hidden border-2 border-primary/20 p-0 text-foreground shadow-[var(--shadow-card)]">
        <header className="flex shrink-0 items-center justify-center gap-3 border-b border-border bg-primary/5 px-5 py-3 md:py-4">
          <img src={logo} alt="PressForma" className="h-12 w-12 shrink-0 rounded-full object-contain md:h-14 md:w-14" />
          <DialogTitle className="text-xl font-bold tracking-normal"><span className="text-primary">Press</span><span className="text-accent">Forma</span></DialogTitle>
          <ShieldCheck aria-hidden="true" className="h-5 w-5 text-primary" />
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain" tabIndex={0} aria-label="বিজ্ঞপ্তির সম্পূর্ণ লেখা / Full notice">
          <div className="grid divide-y divide-border md:grid-cols-2 md:divide-x md:divide-y-0">
            {notices.map(notice => (
              <section key={notice.lang} lang={notice.lang} data-no-tx className="min-w-0 p-5 font-bn md:p-7">
                <h2 className="mb-4 text-xl font-bold leading-8 text-primary">{notice.title}</h2>
                <p className="text-sm leading-7 text-muted-foreground">{notice.intro}</p>
                <p className="mt-4 text-sm font-semibold leading-7">{notice.lead}</p>
                <ul className="mt-3 space-y-4 text-sm leading-7">
                  {notice.items.map(([title, body], i) => <li key={i} className="flex gap-2"><span aria-hidden="true" className="text-accent">•</span><p><strong className="font-semibold">{title}</strong>{' '}<span className="text-muted-foreground"><Linkify text={body} /></span></p></li>)}
                </ul>
                <p className="mt-5 border-t border-border pt-4 text-sm font-semibold leading-7">{notice.agreement}</p>
              </section>
            ))}
          </div>
        </div>
        <footer className="flex shrink-0 justify-center border-t border-border bg-primary/5 px-5 py-4">
          <Button size="lg" className="w-full gap-3 font-bn text-base sm:w-auto sm:min-w-64" onClick={() => { acceptDisclaimer(window.sessionStorage); setOpen(false); }}>
            <span data-no-tx>{content.button}</span><ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Button>
        </footer>
      </DialogContent>
    </Dialog>
  );
}
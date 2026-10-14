import { useEffect, useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { acceptDisclaimer, disclaimerAccepted, DISCLAIMER_DELAY_MS, disclaimerDue } from '@/lib/homeDisclaimer';
import logo from '@/assets/brand-logo.png';

const notices = [
  {
    lang: 'bn', title: 'গুরুত্বপূর্ণ বিজ্ঞপ্তি ও দায়বদ্ধতা',
    intro: 'PressForma একটি প্রিন্টিং ক্যালকুলেশন ও কোটেশন সহায়ক সফটওয়্যার। এটি কাজের হিসাব ও পরিকল্পনায় দ্রুত সহায়তা করে, তবে ফলাফলের শতভাগ নির্ভুলতার নিশ্চয়তা দেয় না।',
    lead: 'ব্যবহারের আগে নিচের বিষয়গুলো যাচাই করুন:',
    items: [
      ['হিসাব ও কোটেশন:', 'সব হিসাবের সঠিকতা নিজে যাচাই করুন।'],
      ['ডিজাইন ও ফর্মা:', 'লেআউট বাস্তব কাজের সঙ্গে মিলিয়ে নিন। প্রয়োজনে Adobe Illustrator-এ পরীক্ষা করুন।'],
      ['খরচ ও বাজারদর:', 'কাগজ, মেশিন সাইজ, প্লেটের দাম, প্রিন্টিং রেট ও বর্তমান বাজারদর মিলিয়ে নিন।'],
      ['চূড়ান্ত সিদ্ধান্ত:', 'যাচাই না করে উৎপাদন শুরু করবেন না।'],
      ['দায়বদ্ধতা:', 'ভুল হিসাব, আর্থিক ক্ষতি বা উৎপাদনসংক্রান্ত সমস্যার জন্য PressForma দায়ী থাকবে না। চূড়ান্ত যাচাই, সিদ্ধান্ত ও কাজের সম্পূর্ণ দায়িত্ব ব্যবহারকারীর।'],
    ],
    agreement: 'PressForma ব্যবহার করার মাধ্যমে আপনি উপরোক্ত বিষয়গুলো মেনে নিচ্ছেন।',
  },
  {
    lang: 'en', title: 'Important Notice & Disclaimer',
    intro: 'PressForma is a printing calculation and quotation assistance software. It helps with job calculations and planning, but does not guarantee 100% accuracy of the results.',
    lead: 'Please verify the following before use:',
    items: [
      ['Calculations & Quotations:', 'Independently verify the accuracy of all calculations.'],
      ['Design & Imposition:', 'Ensure that the layout matches the actual job requirements. Check it in Adobe Illustrator if necessary.'],
      ['Costs & Market Rates:', 'Verify paper specifications, machine size, plate prices, printing rates, and current market prices.'],
      ['Final Decision:', 'Do not begin production without proper verification.'],
      ['Liability:', 'PressForma shall not be held responsible for calculation errors, financial losses, or production-related issues. The user bears full responsibility for final verification, decisions, and execution.'],
    ],
    agreement: 'By using PressForma, you acknowledge and agree to the above terms.',
  },
];

export default function HomeDisclaimer() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (disclaimerAccepted(window.sessionStorage)) return;
    const timer = window.setTimeout(() => {
      if (disclaimerDue(disclaimerAccepted(window.sessionStorage), DISCLAIMER_DELAY_MS)) setOpen(true);
    }, DISCLAIMER_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <Dialog open={open}>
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
              <section key={notice.lang} lang={notice.lang} className="min-w-0 p-5 font-bn md:p-7">
                <h2 className="mb-4 text-xl font-bold leading-8 text-primary">{notice.title}</h2>
                <p className="text-sm leading-7 text-muted-foreground">{notice.intro}</p>
                <p className="mt-4 text-sm font-semibold leading-7">{notice.lead}</p>
                <ul className="mt-3 space-y-4 text-sm leading-7">
                  {notice.items.map(([title, body]) => <li key={title} className="flex gap-2"><span aria-hidden="true" className="text-accent">•</span><p><strong className="font-semibold">{title}</strong>{' '}<span className="text-muted-foreground">{body}</span></p></li>)}
                </ul>
                <p className="mt-5 border-t border-border pt-4 text-sm font-semibold leading-7">{notice.agreement}</p>
              </section>
            ))}
          </div>
        </div>
        <footer className="flex shrink-0 justify-center border-t border-border bg-primary/5 px-5 py-4">
          <Button size="lg" className="w-full gap-3 font-bn text-base sm:w-auto sm:min-w-64" onClick={() => { acceptDisclaimer(window.sessionStorage); setOpen(false); }}>
            প্রবেশ করুন (Enter)<ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Button>
        </footer>
      </DialogContent>
    </Dialog>
  );
}
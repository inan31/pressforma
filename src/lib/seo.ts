import { SEO_TOOLS } from './seoTools';
export const SITE_URL = 'https://sunprinting.lovable.app';
const HOME_KW = 'printing press software, print estimating software, printing calculator, printing cost calculator, printing quotation software, imposition software, offset printing, Heidelberg GTO, printing press in Bangladesh, প্রিন্টিং প্রেস সফটওয়্যার, ছাপার খরচ হিসাব, প্রেসের কোটেশন';
type Page = { route: string; label: string; title: string; description: string; keywords: string };
export const PUBLIC_PAGES: Page[] = [
  { route: '/', label: 'হোম', title: 'PressForma — Printing Press Software & Print Estimating Calculator', description: 'Print estimating software for printing presses: cost calculator, gang & imposition layout, book forma, quotation and orders. Made in Bangladesh, works worldwide.', keywords: HOME_KW },
  { route: '/about', label: 'About', title: 'About PressForma — Printing Press Software from Bangladesh', description: 'PressForma helps printing presses in Bangladesh and abroad calculate cost, cutting, layouts and quotations quickly and accurately.', keywords: HOME_KW },
  { route: '/our-customers', label: 'আমাদের কাস্টমার', title: 'Our Customers — Printing Presses Using PressForma', description: 'Printing presses and print businesses that use PressForma for costing, layouts and quotations.', keywords: HOME_KW },
  { route: '/contact', label: 'যোগাযোগ', title: 'Contact PressForma — Printing Software Support', description: 'Contact PressForma in Dhanmondi, Dhaka by phone or WhatsApp for printing calculation software support and subscription.', keywords: HOME_KW },
  { route: '/terms-privacy', label: 'Terms ও Privacy', title: 'Terms & Privacy — PressForma', description: 'Terms of use and privacy policy for the PressForma printing press costing and quotation software.', keywords: '' },
  { route: '/refund-policy', label: 'Refund Policy', title: 'Refund Policy — PressForma', description: 'Refund policy for PressForma printing software subscriptions, with clear claim steps and timelines.', keywords: '' },
  ...SEO_TOOLS.map(t => ({ route: t.slug, label: t.label, title: t.title, description: t.description, keywords: t.keywords })),
];
export const SITE_KEY = '_site';
export type SeoRow = { route: string; title: string; description: string; keywords: string; og_image: string; noindex: boolean; extra: Record<string, unknown> };

/** Google shows about 30–60 title chars and 70–160 description chars. */
export function seoWarnings(title: string, description: string) {
  const w: string[] = [];
  const t = title.trim().length, d = description.trim().length;
  if (t === 0) w.push('শিরোনাম খালি');
  else if (t < 30) w.push('শিরোনাম একটু ছোট (30+ অক্ষর ভালো)');
  else if (t > 60) w.push('শিরোনাম বড় (60 অক্ষরের মধ্যে রাখুন)');
  if (d === 0) w.push('বিবরণ খালি');
  else if (d < 70) w.push('বিবরণ ছোট (70+ অক্ষর ভালো)');
  else if (d > 160) w.push('বিবরণ বড় (160 অক্ষরের মধ্যে রাখুন)');
  return w;
}
/** Only listed public pages may be indexed; everything else is private. */
export function isPublicRoute(path: string) {
  return PUBLIC_PAGES.some(p => p.route === path);
}

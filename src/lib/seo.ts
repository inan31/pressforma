import { SEO_TOOLS } from './seoTools';
export const SITE_URL = 'https://sunprinting.lovable.app';
const HOME_KW = 'PressForma, প্রিন্টিং প্রেসের হিসাব, প্রিন্টিং প্রেস সফটওয়্যার, ছাপার খরচ হিসাব, প্রেসের কোটেশন, printing press software, printing cost calculator, printing quotation software, Bangladesh';
type Page = { route: string; label: string; title: string; description: string; keywords: string };
export const SEO_PAGES: Page[] = [
  { route: '/', label: 'হোম', title: 'PressForma | প্রিন্টিং প্রেসের হিসাব ও কোটেশন', description: 'PressForma-তে প্রিন্টিং প্রেসের হিসাব, কাগজ কাটিং, বই, ব্যানার ও কালার লেজারের খরচ এবং কোটেশন তৈরি করুন। Printing cost calculator for Bangladesh & worldwide.', keywords: HOME_KW },
  { route: '/about', label: 'আমাদের সম্পর্কে', title: 'PressForma পরিচিতি | Printing Press Software', description: 'PressForma সম্পর্কে জানুন—প্রিন্টিং প্রেসের হিসাব, কাটিং ও কোটেশনের কাজ সহজ করার সফটওয়্যার। Printing press software from Bangladesh for print shops worldwide.', keywords: 'PressForma, প্রিন্টিং প্রেস সফটওয়্যার, printing press software, print shop software, Bangladesh' },
  { route: '/our-customers', label: 'আমাদের কাস্টমার', title: 'PressForma কাস্টমার | Print Shops', description: 'PressForma ব্যবহারকারী প্রেস ও দোকানের পরিচিতি। Print shops using PressForma for costing and quotations.', keywords: 'PressForma customers, প্রিন্টিং প্রেস' },
  { route: '/contact', label: 'যোগাযোগ', title: 'PressForma যোগাযোগ | Printing Software Support', description: 'PressForma সাবস্ক্রিপশন ও সহায়তার জন্য WhatsApp বা ইমেইলে যোগাযোগ করুন। Printing software support in Bangladesh.', keywords: 'PressForma subscription, PressForma support, প্রেস সফটওয়্যার' },
  { route: '/terms-privacy', label: 'শর্ত ও গোপনীয়তা', title: 'PressForma শর্ত ও গোপনীয়তা | Terms & Privacy', description: 'PressForma ব্যবহারের শর্ত এবং আপনার তথ্যের গোপনীয়তা সম্পর্কে জানুন। Read the terms of use and privacy policy for our printing press software.', keywords: 'PressForma terms, PressForma privacy, ব্যবহারের শর্ত, গোপনীয়তা নীতি' },
  { route: '/refund-policy', label: 'ফেরত নীতিমালা', title: 'PressForma ফেরত নীতিমালা | Refund Policy', description: 'PressForma সাবস্ক্রিপশনের টাকা ফেরতের শর্ত ও আবেদন করার নিয়ম জানুন। Read the refund policy and claim process for PressForma printing software.', keywords: 'PressForma refund policy, সাবস্ক্রিপশন ফেরত, ফেরত নীতিমালা' },
  ...SEO_TOOLS.map(t => ({ route: t.slug, label: t.label, title: t.title, description: t.description, keywords: t.keywords })),
];
export const PUBLIC_PAGES = SEO_PAGES.filter(p => ['/', '/about', '/terms-privacy', '/refund-policy'].includes(p.route));
export const SITE_KEY = '_site';
export const SEO_TITLE_MAX = 60;
export const SEO_DESCRIPTION_MAX = 160;
export function seoWithinLimits(title: string, description: string) {
  return title.trim().length <= SEO_TITLE_MAX && description.trim().length <= SEO_DESCRIPTION_MAX;
}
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

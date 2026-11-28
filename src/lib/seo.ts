import { SEO_TOOLS } from './seoTools';
export const SITE_URL = 'https://pressforma.online';
const HOME_KW = 'PressForma, printing press cost calculator, printing shop quotation software, quotation generator, layout, printing and packaging, printing job costing, paper cutting calculator, printing imposition calculator, offset printing calculator, book printing cost calculator, box printing cost calculator, packaging design Bangladesh, প্রিন্টিং কস্ট ক্যালকুলেটর, প্রিন্টিং কোটেশন সফটওয়্যার, কাগজ কাটিং হিসাব, বই ছাপার খরচ, বক্স ছাপার খরচ';
type Page = { route: string; label: string; title: string; description: string; keywords: string };
export const SEO_PAGES: Page[] = [
  { route: '/', label: 'হোম', title: 'PressForma | Printing Press Costing & Quotation Calculator', description: 'প্রিন্টিং প্রেসের কাগজ, প্লেট, ছাপা, কাটিং ও কোটেশন হিসাব ক্যালকুলেটর। Printing cost calculator, paper costing, quotation software for printing press business.', keywords: HOME_KW },
  { route: '/about', label: 'আমাদের সম্পর্কে', title: 'About PressForma – Printing Press Costing & Quotation', description: 'প্রিন্টিং প্রেসের কাগজ, প্লেট, ছাপা, কাটিং ও কোটেশন হিসাব ক্যালকুলেটর। Printing cost calculator, quotation software for printing press, packaging design, layout', keywords: HOME_KW },
  { route: '/our-customers', label: 'আমাদের কাস্টমার', title: 'PressForma কাস্টমার | Print Shops', description: 'PressForma ব্যবহারকারী প্রেস ও দোকানের পরিচিতি। Print shops using PressForma for costing and quotations.', keywords: 'PressForma customers, প্রিন্টিং প্রেস' },
  { route: '/contact', label: 'যোগাযোগ', title: 'PressForma যোগাযোগ | Printing Software Support', description: 'PressForma সাবস্ক্রিপশন ও সহায়তার জন্য WhatsApp বা ইমেইলে যোগাযোগ করুন। Printing software support in Bangladesh.', keywords: 'PressForma subscription, PressForma support, প্রেস সফটওয়্যার' },
  { route: '/manual', label: 'লেআউট ম্যানুয়াল', title: 'PressForma Layout Manual | Imposition & Costing Guide', description: 'Learn Sheetwise, Work-and-Turn, Work-and-Tumble (2-Gripper), bleed, gripper, die-cutting gap, gang-run and book signatures in PressForma.', keywords: 'Sheetwise, Work-and-Turn, Work-and-Tumble, 2-Gripper, printing imposition guide, PressForma manual' },
  { route: '/terms-privacy', label: 'শর্ত ও গোপনীয়তা', title: 'PressForma – Terms of Use, Privacy & Refund Policy', description: 'PressForma-এর ব্যবহারবিধি, তথ্যের গোপনীয়তা, সাবস্ক্রিপশন ও রিফান্ড নীতি। Read the terms of use, privacy policy, subscription and refund policy for PressForma.', keywords: HOME_KW },
  { route: '/refund-policy', label: 'ফেরত নীতিমালা', title: 'PressForma ফেরত নীতিমালা | Refund Policy', description: 'PressForma সাবস্ক্রিপশনের টাকা ফেরতের শর্ত ও আবেদন করার নিয়ম জানুন। Read the refund policy and claim process for PressForma printing software.', keywords: 'PressForma refund policy, সাবস্ক্রিপশন ফেরত, ফেরত নীতিমালা' },
  ...SEO_TOOLS.map(t => ({ route: t.slug, label: t.label, title: t.title, description: t.description, keywords: t.keywords })),
];
export const PUBLIC_PAGES = SEO_PAGES.filter(p => ['/', '/about', '/terms-privacy', '/contact', '/manual'].includes(p.route));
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
  if (t === 0) w.push('Title is empty');
  else if (t < 30) w.push('Title is a bit short (30+ characters recommended)');
  else if (t > 60) w.push('Title is too long (keep within 60 characters)');
  if (d === 0) w.push('Description is empty');
  else if (d < 70) w.push('Description is short (70+ characters recommended)');
  else if (d > 160) w.push('Description is too long (keep within 160 characters)');
  return w;
}
/** Only listed public pages may be indexed; everything else is private. */
export function isPublicRoute(path: string) {
  return PUBLIC_PAGES.some(p => p.route === path);
}

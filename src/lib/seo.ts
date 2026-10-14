export const SITE_URL = 'https://sunprinting.lovable.app';
export const PUBLIC_PAGES = [
  { route: '/', label: 'হোম', title: 'PressForma — Printing Costing & Production Software', description: "Printing costing, cutting, imposition, quotation and production planning software for Bangladesh's printing presses." },
  { route: '/about', label: 'About', title: 'About PressForma', description: 'PressForma helps Bangladeshi printing presses calculate cost, cutting and quotations quickly and accurately.' },
  { route: '/our-customers', label: 'আমাদের কাস্টমার', title: 'Our Customers — PressForma', description: 'Printing businesses and customers who use PressForma services.' },
  { route: '/contact', label: 'যোগাযোগ', title: 'Contact PressForma', description: 'Contact PressForma by phone or WhatsApp for printing calculation software support and subscription.' },
  { route: '/terms-privacy', label: 'Terms ও Privacy', title: 'Terms & Privacy — PressForma', description: 'Terms of use and privacy policy for the PressForma printing calculation software.' },
  { route: '/refund-policy', label: 'Refund Policy', title: 'Refund Policy — PressForma', description: 'Refund policy for PressForma subscriptions.' },
] as const;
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

/** বাজারদর page disclaimer, admin-editable via site_pages slug 'market-disclaimer'; defaults apply when fields are empty. */
export type MarketDisclaimer = { enabled: boolean; bnTitle: string; bnBody: string; enTitle: string; enBody: string };

export const MARKET_DISCLAIMER_DEFAULT: MarketDisclaimer = {
  enabled: true,
  bnTitle: 'বাজারদর সম্পর্কে জরুরি কথা',
  bnBody: 'এই বাজারদর বিভিন্ন সময়ে ফকিরাপুল, গাউসুল আজম, বাবুবাজারসহ বিভিন্ন এলাকার প্রেস, কাগজের দোকান ও ছাপাখানা থেকে সংগ্রহ করা। এলাকা, দোকান ও সময়ভেদে দাম আলাদা হতে পারে। এটি শুধু একটি ধারণা দেওয়ার জন্য — কেনাবেচা বা কোটেশনের আগে নিজে দাম যাচাই করুন। এই দামের কারণে কোনো ক্ষতির জন্য PressForma দায়ী নয়।',
  enTitle: 'Important note about market rates',
  enBody: 'These rates are collected at different times from presses, paper shops and printing houses in various areas such as Fakirapool, Gausul Azam and Babubazar. Prices may vary by area, shop and time. They are only meant to give an idea — please verify prices yourself before buying, selling or quoting. PressForma is not responsible for any loss arising from these prices.',
};

const str = (v: unknown, d: string) => (typeof v === 'string' && v.trim() ? v : d);
export function normalizeMarketDisclaimer(raw: unknown): MarketDisclaimer {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = MARKET_DISCLAIMER_DEFAULT;
  return { enabled: r.enabled !== false, bnTitle: str(r.bnTitle, d.bnTitle), bnBody: str(r.bnBody, d.bnBody), enTitle: str(r.enTitle, d.enTitle), enBody: str(r.enBody, d.enBody) };
}

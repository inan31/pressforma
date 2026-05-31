// Advisor product presets — same as plan presets but with multi-size variants
// for products that ship in several common sizes (cash memo, money receipt…).

import type { PaperKey } from "@/lib/brain/rates";
import type { Colors, Sides } from "@/lib/brain/scenarios";

export type AdvisorVariant = {
  id: string;
  label: string;          // e.g. "5.5 × 8.5"
  wIn: number;
  hIn: number;
};

export type AdvisorPreset = {
  id: string;
  nameBn: string;
  nameEn: string;
  emoji: string;
  variants: AdvisorVariant[];
  defaultQty: number;
  paper: PaperKey;
  colors: Colors;
  sides: Sides;
  /** Free-form size? (e.g. for "custom" product) */
  freeSize?: boolean;
};

export const ADVISOR_PRESETS: AdvisorPreset[] = [
  {
    id: "cash-memo",
    nameBn: "ক্যাশ মেমো",
    nameEn: "Cash Memo",
    emoji: "🧾",
    variants: [
      { id: "5.5x8.5", label: "5.5 × 8.5″", wIn: 5.5, hIn: 8.5 },
      { id: "4x7",     label: "4 × 7″",     wIn: 4,   hIn: 7   },
      { id: "7.5x10",  label: "7.5 × 10″",  wIn: 7.5, hIn: 10  },
    ],
    defaultQty: 1000,
    paper: "offset-80",
    colors: "1/0",
    sides: "single",
  },
  {
    id: "money-receipt",
    nameBn: "মানি রিসিট",
    nameEn: "Money Receipt",
    emoji: "🧮",
    variants: [
      { id: "4x6", label: "4 × 6″", wIn: 4, hIn: 6 },
      { id: "4x7", label: "4 × 7″", wIn: 4, hIn: 7 },
      { id: "5.5x8.5", label: "5.5 × 8.5″", wIn: 5.5, hIn: 8.5 },
    ],
    defaultQty: 500,
    paper: "offset-80",
    colors: "1/0",
    sides: "single",
  },
  {
    id: "visiting-card",
    nameBn: "ভিজিটিং কার্ড",
    nameEn: "Visiting Card",
    emoji: "💳",
    variants: [{ id: "3.5x2", label: "3.5 × 2″", wIn: 3.5, hIn: 2 }],
    defaultQty: 1000,
    paper: "art-card-300",
    colors: "4/0",
    sides: "single",
  },
  {
    id: "letterhead",
    nameBn: "লেটারহেড",
    nameEn: "Letterhead",
    emoji: "✉️",
    variants: [{ id: "8.5x11", label: "8.5 × 11″ (A4)", wIn: 8.5, hIn: 11 }],
    defaultQty: 500,
    paper: "offset-80",
    colors: "1/0",
    sides: "single",
  },
  {
    id: "leaflet",
    nameBn: "লিফলেট",
    nameEn: "Leaflet",
    emoji: "📄",
    variants: [
      { id: "5.5x8.5", label: "5.5 × 8.5″ (A5)", wIn: 5.5, hIn: 8.5 },
      { id: "8.5x11",  label: "8.5 × 11″ (A4)",  wIn: 8.5, hIn: 11 },
    ],
    defaultQty: 1000,
    paper: "art-100",
    colors: "4/0",
    sides: "single",
  },
  {
    id: "sticker",
    nameBn: "স্টিকার",
    nameEn: "Sticker",
    emoji: "🏷️",
    variants: [
      { id: "3x3", label: "3 × 3″", wIn: 3, hIn: 3 },
      { id: "2x2", label: "2 × 2″", wIn: 2, hIn: 2 },
      { id: "4x6", label: "4 × 6″", wIn: 4, hIn: 6 },
    ],
    defaultQty: 1000,
    paper: "art-card-230", // sticker family is its own paperKey-less catalog;
                           // we still use art-card-230 pricing as proxy
    colors: "4/0",
    sides: "single",
  },
  {
    id: "invitation",
    nameBn: "ইনভাইটেশন কার্ড",
    nameEn: "Invitation Card",
    emoji: "💌",
    variants: [
      { id: "5x7", label: "5 × 7″", wIn: 5, hIn: 7 },
      { id: "4x6", label: "4 × 6″", wIn: 4, hIn: 6 },
    ],
    defaultQty: 500,
    paper: "art-card-300",
    colors: "4/0",
    sides: "single",
  },
  {
    id: "id-card",
    nameBn: "আইডি কার্ড",
    nameEn: "ID Card",
    emoji: "🪪",
    variants: [{ id: "3.4x2.1", label: "3.4 × 2.1″", wIn: 3.4, hIn: 2.1 }],
    defaultQty: 200,
    paper: "art-card-300",
    colors: "4/4",
    sides: "both",
  },
  {
    id: "custom",
    nameBn: "কাস্টম সাইজ",
    nameEn: "Custom Size",
    emoji: "✨",
    variants: [{ id: "custom", label: "Custom", wIn: 5, hIn: 7 }],
    defaultQty: 1000,
    paper: "offset-80",
    colors: "1/0",
    sides: "single",
    freeSize: true,
  },
];

export function getAdvisorPreset(id: string): AdvisorPreset | undefined {
  return ADVISOR_PRESETS.find((p) => p.id === id);
}

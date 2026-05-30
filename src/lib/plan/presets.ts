// Smart Job Planner — 12 product presets with complete defaults.
// Sizes stored in inches in the table for readability, converted to mm at export.

import type { Colors, Sides } from "@/lib/brain/scenarios";
import type { PaperKey } from "@/lib/brain/rates";
import type { Finishing } from "./types";

const IN_TO_MM = 25.4;

export type PlanPreset = {
  id: string;
  nameBn: string;
  nameEn: string;
  emoji: string;
  pieceWMm: number;
  pieceHMm: number;
  defaultQty: number;
  bleed: number; // mm
  paper: PaperKey;
  colors: Colors;
  sides: Sides;
  rotate: boolean;
  finishing: Finishing;
  hintBn: string;
  hintEn: string;
  /** true = open advanced panel by default. */
  customMode?: boolean;
};

type Row = {
  id: string;
  nameBn: string;
  nameEn: string;
  emoji: string;
  wIn: number;
  hIn: number;
  qty: number;
  paper: PaperKey;
  colors: Colors;
  sides: Sides;
  finishing: Finishing;
  rotate?: boolean;
  bleed?: number;
  custom?: boolean;
};

const ROWS: Row[] = [
  { id: "cash-memo",     nameBn: "ক্যাশ মেমো",        nameEn: "Cash Memo",        emoji: "🧾", wIn: 5.5, hIn: 8.5,  qty: 1000, paper: "offset-80",     colors: "1/0", sides: "single", finishing: { binding: "cashmemo-book", perBook: 50 } },
  { id: "prescription",  nameBn: "প্রেসক্রিপশন প্যাড", nameEn: "Prescription Pad", emoji: "📝", wIn: 5.5, hIn: 8.5,  qty: 500,  paper: "offset-80",     colors: "1/0", sides: "single", finishing: { binding: "stitched",      perBook: 100 } },
  { id: "visiting-card", nameBn: "ভিজিটিং কার্ড",     nameEn: "Visiting Card",    emoji: "💳", wIn: 3.5, hIn: 2,    qty: 1000, paper: "art-card-300", colors: "4/0", sides: "single", finishing: { lamination: "matte" } },
  { id: "letterhead",    nameBn: "লেটারহেড",          nameEn: "Letterhead",       emoji: "✉️", wIn: 8.5, hIn: 11,   qty: 500,  paper: "offset-80",     colors: "1/0", sides: "single", finishing: {} },
  { id: "money-receipt", nameBn: "মানি রিসিট",        nameEn: "Money Receipt",    emoji: "🧮", wIn: 4,   hIn: 6,    qty: 500,  paper: "offset-80",     colors: "1/0", sides: "single", finishing: { binding: "stitched", perBook: 100 } },
  { id: "leaflet",       nameBn: "লিফলেট",            nameEn: "Leaflet",          emoji: "📄", wIn: 5.5, hIn: 8.5,  qty: 1000, paper: "art-100",       colors: "4/0", sides: "single", finishing: {} },
  { id: "sticker",       nameBn: "স্টিকার",            nameEn: "Sticker",          emoji: "🏷️", wIn: 3,   hIn: 3,    qty: 1000, paper: "art-card-230", colors: "4/0", sides: "single", finishing: {} },
  { id: "brochure",      nameBn: "ব্রোশিওর",          nameEn: "Brochure",         emoji: "📰", wIn: 8.5, hIn: 11,   qty: 500,  paper: "art-120",       colors: "4/4", sides: "both",   finishing: {} },
  { id: "invitation",    nameBn: "ইনভাইটেশন কার্ড",   nameEn: "Invitation Card",  emoji: "💌", wIn: 5,   hIn: 7,    qty: 500,  paper: "art-card-300", colors: "4/0", sides: "single", finishing: {} },
  { id: "envelope",      nameBn: "খাম",               nameEn: "Envelope",         emoji: "📩", wIn: 9,   hIn: 4,    qty: 500,  paper: "offset-80",     colors: "1/0", sides: "single", finishing: {} },
  { id: "id-card",       nameBn: "আইডি কার্ড",        nameEn: "ID Card",          emoji: "🪪", wIn: 3.4, hIn: 2.1,  qty: 200,  paper: "art-card-300", colors: "4/4", sides: "both",   finishing: { lamination: "gloss" } },
  { id: "custom",        nameBn: "কাস্টম",            nameEn: "Custom",           emoji: "✨", wIn: 5,   hIn: 7,    qty: 1000, paper: "offset-80",     colors: "1/0", sides: "single", finishing: {}, custom: true },
];

function hint(r: Row, lang: "bn" | "en"): string {
  return lang === "bn"
    ? `${r.wIn}×${r.hIn}″ · ${r.colors}`
    : `${r.wIn}×${r.hIn}in · ${r.colors}`;
}

export const PLAN_PRESETS: PlanPreset[] = ROWS.map((r) => ({
  id: r.id,
  nameBn: r.nameBn,
  nameEn: r.nameEn,
  emoji: r.emoji,
  pieceWMm: Math.round(r.wIn * IN_TO_MM * 10) / 10,
  pieceHMm: Math.round(r.hIn * IN_TO_MM * 10) / 10,
  defaultQty: r.qty,
  bleed: r.bleed ?? 3,
  paper: r.paper,
  colors: r.colors,
  sides: r.sides,
  rotate: r.rotate ?? true,
  finishing: r.finishing,
  hintBn: hint(r, "bn"),
  hintEn: hint(r, "en"),
  customMode: r.custom,
}));

export function getPreset(id: string): PlanPreset | undefined {
  return PLAN_PRESETS.find((p) => p.id === id);
}

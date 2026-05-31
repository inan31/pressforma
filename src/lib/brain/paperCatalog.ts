// Bangladesh paper market reference catalog — sizes + GSM options.
// Used as a read-only reference in /settings; does NOT drive pricing.

export type PaperSize = {
  wIn: number;
  hIn: number;
  label?: string;
  /** Per-GSM price (৳ per sheet). Key = gsm number. Optional — falls back to area-scaled legacy rate. */
  prices?: Record<number, number>;
};

export type PaperCatalogEntry = {
  id: string;
  name_en: string;
  name_bn: string;
  sizes: PaperSize[];
  gsm: number[]; // empty = NA
  note_en?: string;
  note_bn?: string;
};

export const PAPER_CATALOG: PaperCatalogEntry[] = [
  {
    id: "offset",
    name_en: "Offset Paper",
    name_bn: "অফসেট পেপার",
    sizes: [
      { wIn: 23, hIn: 36, label: "DD" },
      { wIn: 25, hIn: 37 },
      { wIn: 20, hIn: 30, label: "DC" },
      { wIn: 25, hIn: 35.5 },
    ],
    gsm: [55, 61, 70, 80, 100, 120, 150],
  },
  {
    id: "art-paper",
    name_en: "Art Paper",
    name_bn: "আর্ট পেপার",
    sizes: [
      { wIn: 23, hIn: 36, label: "DD" },
      { wIn: 25, hIn: 37 },
      { wIn: 20, hIn: 30, label: "DC" },
      { wIn: 25, hIn: 35.5 },
    ],
    gsm: [80, 100, 120, 150, 170],
  },
  {
    id: "art-card",
    name_en: "Art Card",
    name_bn: "আর্ট কার্ড",
    sizes: [
      { wIn: 22, hIn: 28 },
      { wIn: 22, hIn: 34 },
    ],
    gsm: [250, 300, 350],
  },
  {
    id: "glossy-matt",
    name_en: "Glossy Matt Paper",
    name_bn: "গ্লসি ম্যাট পেপার",
    sizes: [
      { wIn: 23, hIn: 36, label: "DD" },
      { wIn: 25, hIn: 37 },
      { wIn: 20, hIn: 30, label: "DC" },
      { wIn: 25, hIn: 35.5 },
    ],
    gsm: [80, 100, 120, 150, 170],
  },
  {
    id: "sticker",
    name_en: "Sticker",
    name_bn: "স্টিকার",
    sizes: [{ wIn: 20, hIn: 30 }],
    gsm: [],
  },
  {
    id: "plastic-sticker",
    name_en: "Plastic Sticker",
    name_bn: "প্লাস্টিক স্টিকার",
    sizes: [{ wIn: 20, hIn: 30 }],
    gsm: [],
  },
  {
    id: "color-paper",
    name_en: "Color Paper",
    name_bn: "কালার পেপার",
    sizes: [{ wIn: 18, hIn: 23, label: "Regular" }],
    gsm: [48, 55, 70],
  },
  {
    id: "leadger",
    name_en: "Leadger Paper",
    name_bn: "লেজার পেপার",
    sizes: [
      { wIn: 17, hIn: 27 },
      { wIn: 26, hIn: 32 },
    ],
    gsm: [58, 68],
  },
  {
    id: "carbon",
    name_en: "Carbon Paper",
    name_bn: "কার্বন পেপার",
    sizes: [
      { wIn: 23, hIn: 36 },
      { wIn: 20, hIn: 30 },
    ],
    gsm: [],
  },
  {
    id: "solid-card",
    name_en: "Solid Card",
    name_bn: "সলিড কার্ড",
    sizes: [{ wIn: 22, hIn: 28 }],
    gsm: [],
  },
  {
    id: "amboss-card",
    name_en: "Amboss Card",
    name_bn: "এম্বস কার্ড",
    sizes: [{ wIn: 22, hIn: 28 }],
    gsm: [],
  },
  {
    id: "swedish-board",
    name_en: "Swedish Board",
    name_bn: "সুইডিশ বোর্ড",
    sizes: [
      { wIn: 28, hIn: 44 },
      { wIn: 35, hIn: 47 },
    ],
    gsm: [230, 250, 280, 300, 350],
  },
  {
    id: "duplex-board",
    name_en: "Duplex Board",
    name_bn: "ডুপ্লেক্স বোর্ড",
    sizes: [
      { wIn: 31.5, hIn: 41.5 },
      { wIn: 29, hIn: 41 },
    ],
    gsm: [250, 300, 350, 400],
  },
  {
    id: "linar-paper",
    name_en: "Linar Paper",
    name_bn: "লিনার পেপার",
    sizes: [
      { wIn: 31, hIn: 47 },
      { wIn: 28, hIn: 44 },
    ],
    gsm: [],
  },
];

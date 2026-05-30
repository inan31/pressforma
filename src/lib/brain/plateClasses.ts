// Bangladesh standard CTP/CTCP plate classes.
// Sizes sourced from local industry reference (Design Bangla IT chart) +
// samity-issued price list. Prices are user-editable in /settings.

export type PlateClassId =
  | "mini-baby"
  | "gto"
  | "hashi"
  | "short-demai"
  | "demai"
  | "over-demai"
  | "short-dd"
  | "dd-short"
  | "dd"
  | "odd"
  | "ex-odd-1020"
  | "ex-odd-1030";

export type PressTier = "small" | "medium" | "big";

export type PlateClass = {
  id: PlateClassId;
  name_en: string;
  name_bn: string;
  widthIn: number;
  heightIn: number;
  widthMm: number;
  heightMm: number;
  pressTier: PressTier;
  defaultPrice: number; // BDT, samity rate
};

export const PLATE_CLASSES: PlateClass[] = [
  { id: "mini-baby",   name_en: "Mini / Baby",            name_bn: "মিনি / বেবি",         widthIn: 14.5, heightIn: 18,    widthMm: 458,  heightMm: 370, pressTier: "small",  defaultPrice: 100 },
  { id: "gto",         name_en: "GTO",                    name_bn: "জিটিও",                widthIn: 15,   heightIn: 19,    widthMm: 483,  heightMm: 380, pressTier: "small",  defaultPrice: 120 },
  { id: "hashi",       name_en: "Hashi",                  name_bn: "হাশি",                 widthIn: 16,   heightIn: 20,    widthMm: 510,  heightMm: 400, pressTier: "small",  defaultPrice: 150 },
  { id: "short-demai", name_en: "Short Demai",            name_bn: "শর্ট ডিমাই",           widthIn: 20,   heightIn: 22.5,  widthMm: 570,  heightMm: 508, pressTier: "medium", defaultPrice: 180 },
  { id: "demai",       name_en: "Demai",                  name_bn: "ডিমাই",                widthIn: 21.5, heightIn: 25.5,  widthMm: 650,  heightMm: 550, pressTier: "medium", defaultPrice: 200 },
  { id: "over-demai",  name_en: "Over Demai",             name_bn: "ওভার ডিমাই",          widthIn: 24,   heightIn: 28.7,  widthMm: 730,  heightMm: 608, pressTier: "medium", defaultPrice: 260 },
  { id: "short-dd",    name_en: "Short Double Demai",     name_bn: "শর্ট ডিডি (27×33)",    widthIn: 27,   heightIn: 33,    widthMm: 840,  heightMm: 690, pressTier: "big",    defaultPrice: 350 },
  { id: "dd-short",    name_en: "DD Short (28×36)",       name_bn: "ডিডি শর্ট (28×36)",    widthIn: 28,   heightIn: 36,    widthMm: 870,  heightMm: 720, pressTier: "big",    defaultPrice: 370 },
  { id: "dd",          name_en: "Double Demai (29×36)",   name_bn: "ডিডি (29×36)",         widthIn: 29,   heightIn: 36,    widthMm: 925,  heightMm: 740, pressTier: "big",    defaultPrice: 380 },
  { id: "odd",         name_en: "Over Double Demai",      name_bn: "ওডিডি (30×38)",        widthIn: 30,   heightIn: 38,    widthMm: 975,  heightMm: 755, pressTier: "big",    defaultPrice: 450 },
  { id: "ex-odd-1020", name_en: "Ex. ODD (1020×800)",     name_bn: "এক্স.ওডিডি (1020×800)", widthIn: 40.2, heightIn: 31.5,  widthMm: 1020, heightMm: 800, pressTier: "big",    defaultPrice: 480 },
  { id: "ex-odd-1030", name_en: "Large DD (1030×825)",    name_bn: "লার্জ ডিডি (1030×825)", widthIn: 40.5, heightIn: 32.5,  widthMm: 1030, heightMm: 825, pressTier: "big",    defaultPrice: 500 },
];

export const PLATE_CLASS_MAP: Record<PlateClassId, PlateClass> = Object.fromEntries(
  PLATE_CLASSES.map((p) => [p.id, p]),
) as Record<PlateClassId, PlateClass>;

export const DEFAULT_PLATE_PRICES: Record<PlateClassId, number> = Object.fromEntries(
  PLATE_CLASSES.map((p) => [p.id, p.defaultPrice]),
) as Record<PlateClassId, number>;

// 7 ready-made product presets for the Press Tray.
// Sizes in INCHES (industry standard locally).

export type Preset = {
  id: string;
  nameBn: string;
  nameEn: string;
  emoji: string;
  pieceW: number;
  pieceH: number;
  defaultQty: number;
  color: string;
};

export const PRESETS: Preset[] = [
  { id: "vcard",  nameBn: "ভিজিটিং কার্ড",   nameEn: "Visiting Card",   emoji: "💳", pieceW: 3.5, pieceH: 2,    defaultQty: 1000, color: "#7c3aed" },
  { id: "memo",   nameBn: "ক্যাশ মেমো",       nameEn: "Cash Memo",        emoji: "🧾", pieceW: 5.5, pieceH: 8.5,  defaultQty: 500,  color: "#f59e0b" },
  { id: "pad",    nameBn: "প্রেসক্রিপশন প্যাড", nameEn: "Prescription Pad", emoji: "📝", pieceW: 5.5, pieceH: 8.5,  defaultQty: 500,  color: "#06b6d4" },
  { id: "letter", nameBn: "লেটারহেড",          nameEn: "Letterhead",       emoji: "✉️", pieceW: 8.5, pieceH: 11,   defaultQty: 500,  color: "#ec4899" },
  { id: "receipt",nameBn: "মানি রিসিট",        nameEn: "Money Receipt",    emoji: "🧾", pieceW: 4,   pieceH: 6,    defaultQty: 500,  color: "#10b981" },
  { id: "sticker",nameBn: "স্টিকার",            nameEn: "Sticker",          emoji: "🏷️", pieceW: 3,   pieceH: 3,    defaultQty: 1000, color: "#ef4444" },
  { id: "leaflet",nameBn: "লিফলেট",            nameEn: "Leaflet",          emoji: "📄", pieceW: 5.5, pieceH: 8.5,  defaultQty: 1000, color: "#3b82f6" },
];

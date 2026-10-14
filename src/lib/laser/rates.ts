// Shop-owned colour laser / photocopy rate list (localStorage, like other presets).
import type { LaserPaper, LaserRates } from "./compute";

const KEY = "pf.laser.rates.v1";
const id = () => Math.random().toString(36).slice(2, 10);
const A4: [number, number] = [8.27, 11.69], A3: [number, number] = [11.69, 16.54];
const p = (name: string, kind: LaserPaper["kind"], [w, h]: [number, number], one: number, two: number): LaserPaper => ({ id: id(), name, kind, w, h, one, two });

/** Starting sample from a Dhaka colour-laser shop's rate board (owner edits everything). */
export function defaultRates(): LaserRates {
  return {
    papers: [
      p("অফসেট A4", "offset", A4, 10, 15),
      p("অফসেট A3", "offset", A3, 20, 30),
      p("অফসেট 11.5×18", "offset", [11.5, 18], 20, 30),
      p("অফসেট 13×19", "offset", [13, 19], 30, 40),
      p("আর্ট পেপার/কার্ড A4", "art", A4, 20, 30),
      p("আর্ট পেপার/কার্ড 11×14", "art", [11, 14], 25, 35),
      p("আর্ট পেপার 11.5×18", "art", [11.5, 18], 30, 40),
      p("আর্ট পেপার/কার্ড 12×18", "art", [12, 18], 40, 50),
      p("আর্ট পেপার/কার্ড 13×19", "art", [13, 19], 45, 55),
      p("আর্ট পেপার/কার্ড 13×20", "art", [13, 20], 55, 65),
      p("আর্ট কার্ড 13×28", "art", [13, 28], 80, 100),
      p("আর্ট পেপার/কার্ড 13×36", "art", [13, 36], 100, 130),
      p("স্টিকার A4", "sticker", A4, 20, 0),
      p("স্টিকার 10×15", "sticker", [10, 15], 35, 0),
      p("স্টিকার 13×19", "sticker", [13, 19], 50, 0),
    ],
    bwOne: 2, bwTwo: 3, lamPerSheet: 10,
    bindings: [
      { id: id(), name: "বাঁধাই নেই", rate: 0 },
      { id: id(), name: "পিন / স্ট্যাপল", rate: 5 },
      { id: id(), name: "স্পাইরাল", rate: 40 },
      { id: id(), name: "আঠা / থার্মাল বাঁধাই", rate: 30 },
      { id: id(), name: "হার্ড কভার", rate: 150 },
    ],
  };
}

export function loadRates(): LaserRates {
  try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v && Array.isArray(v.papers)) return { ...defaultRates(), ...v }; } catch { /* ignore */ }
  const d = defaultRates();
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* ignore */ }
  return d;
}
export function saveRates(r: LaserRates) { localStorage.setItem(KEY, JSON.stringify(r)); window.dispatchEvent(new Event("pf-laser-rates")); }
export const newRateId = id;

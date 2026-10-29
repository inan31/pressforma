import { firstRun, startEditingDefaults, stopEditingDefaults, isEditingDefaults, editedSnapshot, withSamples } from "../defaults";
const mk = (init: Record<string,string> = {}) => { const m = new Map(Object.entries(init)); return { getItem:(k:string)=>m.get(k)??null, setItem:(k:string,v:string)=>void m.set(k,v), removeItem:(k:string)=>void m.delete(k), m }; };
const snap = { "pf.presets.papers.v1": "[1]" };
const a = mk(); if (!firstRun("u1", snap, a) || a.m.get("pf.presets.papers.v1") !== "[1]") throw new Error("new user should get defaults");
if (firstRun("u1", { "pf.presets.papers.v1": "[2]" }, a)) throw new Error("only once");
const b = mk({ "pf.presets.papers.v1": "[own]" }); firstRun("u2", snap, b); if (b.m.get("pf.presets.papers.v1") !== "[own]") throw new Error("never overwrite own");
const c = mk(); if (firstRun("u3", {}, c) || c.m.get("pf.defaults.applied.v1")) throw new Error("empty defaults retried later");
const nb = mk({ "pf.presets.papers.v1": "[leftover]" }); if (!firstRun("u9", snap, nb, true) || nb.m.get("pf.presets.papers.v1") !== "[1]") throw new Error("brand-new account (no online settings) gets admin defaults over leftovers");
// Admin arranging defaults: first time starts from all old samples, own settings come back afterwards.
const d = mk({ "pf.presets.papers.v1": "[\"mine\"]" });
startEditingDefaults(null, d);
if (!isEditingDefaults(d)) throw new Error("edit mode on");
const papers = JSON.parse(d.m.get("pf.presets.papers.v1")!); if (papers.length !== 0) throw new Error("new members start with no paper samples");
if (JSON.parse(d.m.get("pf.presets.plates.v1")!).length !== 3) throw new Error("samples: 3 plates");
if (JSON.parse(d.m.get("mag-machines-v1")!).length !== 3) throw new Error("samples: 3 machines");
d.m.set("pf.presets.papers.v1", "[\"edited\"]");
const pub = editedSnapshot(d); if (pub["pf.presets.papers.v1"] !== "[\"edited\"]") throw new Error("publish edited list");
stopEditingDefaults(d);
if (d.m.get("pf.presets.papers.v1") !== "[\"mine\"]" || d.m.has("pf.presets.plates.v1") || isEditingDefaults(d)) throw new Error("own settings restored");
// Re-editing opens the last published defaults, not samples.
const e = mk(); startEditingDefaults({ "pf.presets.papers.v1": "[\"pub\"]" }, e); if (e.m.get("pf.presets.papers.v1") !== "[\"pub\"]") throw new Error("reopen published");
if (withSamples({ "pf.presets.costs.v1": "[]" })["pf.presets.costGroups.v1"]) throw new Error("legacy flat costs kept");
console.log("defaults ok");

// Leaving the defaults page (app opened elsewhere) restores the admin's own settings.
{
  const { recoverOwnSettings } = await import("../defaults");
  const m = new Map<string, string>(); const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  st.setItem("pf.presets.papers.v1", "[\"own\"]");
  startEditingDefaults({ "pf.presets.papers.v1": "[\"def\"]" }, st);
  recoverOwnSettings("/badmin?tab=defaults", st);
  if (st.getItem("pf.presets.papers.v1") !== "[\"def\"]") throw new Error("stays on defaults page");
  recoverOwnSettings("/job", st);
  if (st.getItem("pf.presets.papers.v1") !== "[\"own\"]" || isEditingDefaults(st)) throw new Error("own settings restored");
}

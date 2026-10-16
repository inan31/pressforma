import { firstRun } from "../defaults";
const mk = (init: Record<string,string> = {}) => { const m = new Map(Object.entries(init)); return { getItem:(k:string)=>m.get(k)??null, setItem:(k:string,v:string)=>void m.set(k,v), removeItem:(k:string)=>void m.delete(k), m }; };
const snap = { "pf.presets.papers.v1": "[1]" };
const a = mk(); if (!firstRun("u1", snap, a) || a.m.get("pf.presets.papers.v1") !== "[1]") throw new Error("new user should get defaults");
if (firstRun("u1", { "pf.presets.papers.v1": "[2]" }, a)) throw new Error("only once");
const b = mk({ "pf.presets.papers.v1": "[own]" }); firstRun("u2", snap, b); if (b.m.get("pf.presets.papers.v1") !== "[own]") throw new Error("never overwrite own");
const c = mk(); if (firstRun("u3", {}, c) || c.m.get("pf.defaults.applied.v1")) throw new Error("empty defaults retried later");
console.log("defaults ok");

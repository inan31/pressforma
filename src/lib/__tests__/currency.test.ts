// Currency: default is taka (৳ on screen, Tk in PDF); chosen currency changes only the sign.
const mem: Record<string, string> = {};
(globalThis as any).localStorage = { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = v; }, removeItem: (k: string) => { delete mem[k]; } };
(globalThis as any).window = { dispatchEvent() {}, addEventListener() {}, removeEventListener() {} };
const { getCurrency, setCurrency, pdfCur, CURRENCIES } = await import("../currency");
const { formatBDT } = await import("../cost");
const eq = (a: unknown, b: unknown) => { if (a !== b) throw new Error(`${a} !== ${b}`); };
eq(getCurrency().sym, "৳");
eq(pdfCur(), "Tk");
eq(formatBDT(1250.5), "Tk 1,250.5");
setCurrency(CURRENCIES.find((c) => c.id === "USD")!);
eq(getCurrency().sym, "$");
eq(formatBDT(1250.5), "$ 1,250.5");
console.log("currency tests passed");

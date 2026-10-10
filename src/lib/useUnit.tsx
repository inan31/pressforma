import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { readUnit, type Unit } from "./units";

const KEY = "pf.unit";

type Ctx = { unit: Unit; setUnit: (u: Unit) => void };
const UnitContext = createContext<Ctx | null>(null);

const getInitial = readUnit;

export function UnitProvider({ children }: { children: ReactNode }) {
  const [unit, setUnitState] = useState<Unit>(getInitial);

  const setUnit = useCallback((u: Unit) => setUnitState(u), []);

  useEffect(() => {
    try { localStorage.setItem(KEY, unit); } catch { /* ignore */ }
  }, [unit]);

  return <UnitContext.Provider value={{ unit, setUnit }}>{children}</UnitContext.Provider>;
}

export function useUnit(): Ctx {
  const ctx = useContext(UnitContext);
  if (!ctx) throw new Error("useUnit must be used inside <UnitProvider>");
  return ctx;
}

/** Read the active unit outside React (PDF generators, engines). */
export function readUnit(): Unit {
  return getInitial();
}

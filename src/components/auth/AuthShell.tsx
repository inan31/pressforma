import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import pressformaLogo from "@/assets/brand-logo.png";

/** Minimal frame for sign-in, plans, registration and payment pages. */
export default function AuthShell({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="min-h-dvh overflow-x-clip bg-surface-2 text-foreground">
      <header className="border-b border-border bg-surface/95 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link to="/" className="flex items-center gap-2.5">
            <img src={pressformaLogo} alt="PressForma" className="h-9 w-9 rounded-xl object-contain" />
            <span className="text-lg font-extrabold tracking-tight text-foreground">Press<span className="text-navbar">Forma</span></span>
          </Link>
          {right}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:py-12">{children}</main>
    </div>
  );
}

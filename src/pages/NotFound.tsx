import { Link } from "react-router-dom";
import { Calculator, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="container py-24 text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-primary mb-2">404</p>
      <h1 className="font-display text-3xl md:text-4xl font-bold mb-3 tracking-tight">Page not found</h1>
      <p className="text-muted-foreground mb-8 max-w-md mx-auto">
        This page doesn't exist on PressForma. Try the cutting calculator instead.
      </p>
      <div className="flex items-center justify-center gap-2 flex-wrap">
        <Link
          to="/calculator"
          className="inline-flex items-center gap-2 rounded-lg bg-gradient-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-95 transition"
        >
          <Calculator className="h-4 w-4" />
          Go to Calculator
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-medium hover:bg-muted transition"
        >
          <Home className="h-4 w-4" />
          Back to Home
        </Link>
      </div>
    </div>
  );
}

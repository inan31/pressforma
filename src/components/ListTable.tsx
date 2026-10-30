// Shared numbered list (BekarJobs style): rank, up/down order, title, extra columns, badges, star/edit/delete.
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, Pencil, Search, Star, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type Badge = { text: string; tone?: "danger" | "warn" | "ok" | "info" | "muted" | "star" };
const TONE: Record<NonNullable<Badge["tone"]>, string> = {
  danger: "bg-destructive text-destructive-foreground",
  warn: "bg-warning/20 text-warning border border-warning/40",
  ok: "bg-success/15 text-success border border-success/30",
  info: "bg-primary text-primary-foreground",
  muted: "bg-muted text-muted-foreground border border-border",
  star: "bg-accent text-accent-foreground",
};

export function ListToolbar({ q, setQ, placeholder, filter, setFilter, options }: {
  q: string; setQ: (v: string) => void; placeholder: string;
  filter: string; setFilter: (v: string) => void; options: { value: string; label: string; count?: number }[];
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="h-11 pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} />
      </div>
      <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-11 rounded-md border border-input bg-background px-3 text-sm sm:w-56">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}{o.count != null ? ` (${o.count})` : ""}</option>)}
      </select>
    </div>
  );
}

export function ListTable({ heads, children }: { heads: string[]; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="hidden md:grid grid-cols-[3rem_2.5rem_minmax(0,2.4fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1.3fr)_9rem] items-center gap-3 border-b border-border px-4 py-3 text-xs font-semibold text-muted-foreground">
        <span>{heads[0]}</span><span className="text-center">↑↓</span>{heads.slice(1).map((h, i) => <span key={i} className={i === heads.length - 2 ? "text-right" : ""}>{h}</span>)}
      </div>
      <div className="divide-y divide-border">{children}</div>
    </div>
  );
}

export function ListRow({ rank, to, icon, title, sub, col1, col2, badges = [], favorite, onFav, onUp, onDown, onEdit, onDelete, extra, wrap = true }: {
  rank: number; to?: string; icon?: ReactNode; title: ReactNode; sub?: ReactNode; col1?: ReactNode; col2?: ReactNode;
  badges?: Badge[]; favorite?: boolean; onFav?: () => void; onUp?: () => void; onDown?: () => void; onEdit?: () => void; onDelete?: () => void; extra?: ReactNode; /** Show full title/sub text (wraps instead of '...'); on mobile the text gets its own full-width line. */ wrap?: boolean;
}) {
  const main = (
    <div className="flex min-w-0 items-center gap-3">
      {icon && <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary", wrap && "hidden sm:grid")}>{icon}</span>}
      <div className="min-w-0">
        <div className={cn("font-semibold", wrap ? "break-words" : "truncate")}>{favorite && <Star className="mr-1 inline h-4 w-4 fill-current text-warning" />}{title}</div>
        {sub && <div className={cn("text-xs text-muted-foreground", wrap ? "break-words" : "truncate")}>{sub}</div>}
      </div>
    </div>
  );
  const btn = "grid h-8 w-8 place-items-center rounded-md hover:bg-muted";
  return (
    <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-3 py-3 md:grid-cols-[3rem_2.5rem_minmax(0,2.4fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1.3fr)_9rem] md:px-4">
      <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">#{rank}</span>
      <div className="hidden md:flex flex-col items-center text-muted-foreground">
        <button className="hover:text-foreground disabled:opacity-30" disabled={!onUp} onClick={onUp} aria-label="Up"><ArrowUp className="h-4 w-4" /></button>
        <button className="hover:text-foreground disabled:opacity-30" disabled={!onDown} onClick={onDown} aria-label="Down"><ArrowDown className="h-4 w-4" /></button>
      </div>
      {(() => { const pos = wrap ? "col-span-2 col-start-2 row-start-2 md:col-span-1 md:col-start-auto md:row-auto" : ""; return to ? <Link to={to} className={cn("min-w-0 hover:text-primary", pos)}>{main}</Link> : <div className={cn("min-w-0", pos)}>{main}</div>; })()}
      <div className="col-start-2 text-sm md:col-start-auto md:row-auto">{col1}</div>
      <div className="col-start-2 text-sm md:col-start-auto">{col2}</div>
      <div className="col-start-2 flex flex-wrap gap-1 md:col-start-auto">
        {badges.map((b, i) => <span key={i} className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold", TONE[b.tone ?? "muted"])}>{b.text}</span>)}
      </div>
      <div className="col-start-3 row-start-1 flex items-center justify-end gap-0.5 md:col-start-auto md:row-auto">
        {onUp !== undefined && <button className={cn(btn, "md:hidden")} onClick={onUp} aria-label="Up"><ArrowUp className="h-4 w-4" /></button>}
        {onDown !== undefined && <button className={cn(btn, "md:hidden")} onClick={onDown} aria-label="Down"><ArrowDown className="h-4 w-4" /></button>}
        {extra}
        {onFav && <button className={btn} onClick={onFav} aria-label="Favorite"><Star className={cn("h-4 w-4", favorite ? "fill-current text-warning" : "text-muted-foreground")} /></button>}
        {onEdit && <button data-ro-ok className={btn} onClick={onEdit} aria-label="Edit"><Pencil className="h-4 w-4" /></button>}
        {onDelete && <button className={cn(btn, "text-destructive")} onClick={onDelete} aria-label="Delete"><Trash2 className="h-4 w-4" /></button>}
      </div>
    </div>
  );
}

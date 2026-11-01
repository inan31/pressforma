import { Search } from "lucide-react";

/** Small search box placed above a country list; typing a name or code narrows the list. */
export default function CountrySearch({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <span className="relative mb-2 block">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className="h-10 w-full rounded-xl border-2 border-input bg-background pl-9 pr-3 text-sm focus-visible:border-primary focus-visible:outline-none" />
    </span>
  );
}

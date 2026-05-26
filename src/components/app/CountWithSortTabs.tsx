interface SortOption {
  value: string;
  label: string;
  indicator?: "dot";
}

interface CountWithSortTabsProps {
  count: number;
  countLabel: string;
  sortOptions: SortOption[];
  sortValue: string;
  onSortChange: (value: string) => void;
  borderColor?: "green" | "orange" | "blue" | "gray";
  disabled?: boolean;
}

const borderColorClasses = {
  green: {
    gradient: "from-green-500/40 via-green-500/70 to-green-500/40",
    border: "lg:border-gray-400"
  },
  orange: {
    gradient: "from-orange-500/40 via-orange-500/70 to-orange-500/40",
    border: "lg:border-gray-400"
  },
  blue: {
    gradient: "from-blue-500/40 via-blue-500/70 to-blue-500/40",
    border: "lg:border-gray-400"
  },
  gray: {
    gradient: "from-gray-400/40 via-gray-400/70 to-gray-400/40",
    border: "lg:border-gray-400"
  }
};

const CountWithSortTabs = ({
  count,
  countLabel,
  sortOptions,
  sortValue,
  onSortChange,
  borderColor = "gray",
  disabled = false,
}: CountWithSortTabsProps) => {
  const colors = borderColorClasses[borderColor];
  
  return (
    <section className="w-full border-y-2 border-border bg-gradient-to-r from-slate-50 to-slate-100 relative">
      {/* Left border line - Desktop only */}
      <div className="hidden lg:block absolute left-0 top-0 bottom-0 w-px bg-gray-400" />
      
      {/* Right border line - Desktop only */}
      <div className="hidden lg:block absolute right-0 top-0 bottom-0 w-px bg-gray-400" />
      
      <div className="mx-auto max-w-[1400px] px-4 lg:px-8 py-3 lg:border-l lg:border-r lg:border-gray-400">
        <div className="flex items-center justify-between gap-3">
          {/* Count Badge */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="bg-primary text-primary-foreground text-sm font-bold w-8 h-8 rounded-full flex items-center justify-center shadow-sm">
              {count}
            </span>
            <span className="text-foreground text-sm font-medium">{countLabel}</span>
          </div>

          {/* Sort Tabs */}
          <nav className="flex gap-2 overflow-x-auto scrollbar-hide">
            {sortOptions.map((option) => {
              const isActive = sortValue === option.value;

              return (
                <button
                  key={option.value}
                  onClick={() => !disabled && onSortChange(option.value)}
                  disabled={disabled}
                  className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all border ${
                    isActive
                      ? "bg-primary text-primary-foreground border-primary shadow-sm"
                      : "bg-white text-foreground border-primary/40 hover:border-primary/60 hover:bg-primary/5"
                  } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
                >
                  {option.indicator === "dot" && (
                    <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                  )}
                  {option.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </section>
  );
};

export default CountWithSortTabs;

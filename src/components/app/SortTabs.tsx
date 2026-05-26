interface SortOption {
  value: string;
  label: string;
  indicator?: "dot" | "badge";
  indicatorColor?: string;
}

interface SortTabsProps {
  options: SortOption[];
  value: string;
  onChange: (value: string) => void;
}

const SortTabs = ({ options, value, onChange }: SortTabsProps) => {
  return (
    <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
      {options.map((option) => {
        const isActive = value === option.value;
        
        return (
          <button
            key={option.value}
            onClick={() => onChange(option.value)}
            className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
              isActive
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            {option.indicator === "dot" && (
              <span className={`w-2 h-2 rounded-full ${option.indicatorColor || "bg-destructive"}`} />
            )}
            {option.label}
          </button>
        );
      })}
    </div>
  );
};

export default SortTabs;

interface SectionDividerProps {
  variant?: "simple" | "gradient" | "decorated" | "line" | "strong";
  height?: "sm" | "md" | "lg" | "xl";
  className?: string;
}
const SectionDivider = ({
  variant = "gradient",
  height = "md",
  className = ""
}: SectionDividerProps) => {
  const heightClasses = {
    sm: "h-4 lg:h-6",
    md: "h-8 lg:h-12",
    lg: "h-12 lg:h-20",
    xl: "h-20 lg:h-32"
  };

  if (variant === "line" || variant === "strong") {
    return (
      <div className={`${heightClasses[height]} bg-background flex items-center justify-center ${className}`}>
        <div className="w-full max-w-lg lg:max-w-[1400px] mx-auto px-8">
          <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />
        </div>
      </div>
    );
  }

  if (variant === "simple") {
    return <div className={`${heightClasses[height]} bg-muted/30 ${className}`} />;
  }

  if (variant === "decorated") {
    return (
      <div className={`${heightClasses[height]} bg-background flex items-center justify-center ${className}`}>
        <div className="flex items-center gap-2">
          <div className="w-16 lg:w-24 h-0.5 bg-gradient-to-r from-transparent to-primary/30 rounded-full" />
          <div className="w-2 h-2 rounded-full bg-primary/30" />
          <div className="w-16 lg:w-24 h-0.5 bg-gradient-to-l from-transparent to-primary/30 rounded-full" />
        </div>
      </div>
    );
  }

  // Default gradient
  return <div className={`${heightClasses[height]} bg-gradient-to-b from-muted/30 to-background ${className}`} />;
};
export default SectionDivider;

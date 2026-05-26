import { LucideIcon } from "lucide-react";

type Variant = "title" | "author" | "content" | "source" | "related";

interface SectionHeaderProps {
  variant: Variant;
  icon: LucideIcon;
  title: string;
}

const variantStyles: Record<Variant, { gradient: string; iconColor: string }> = {
  title: {
    gradient: "from-[hsl(220,75%,25%)] to-[hsl(230,65%,35%)]",
    iconColor: "text-[hsl(220,70%,35%)]",
  },
  author: {
    gradient: "from-[hsl(0,80%,50%)] to-[hsl(15,85%,55%)]",
    iconColor: "text-[hsl(0,75%,55%)]",
  },
  content: {
    gradient: "from-[hsl(217,95%,45%)] to-[hsl(200,90%,50%)]",
    iconColor: "text-[hsl(217,90%,50%)]",
  },
  source: {
    gradient: "from-[hsl(142,75%,35%)] to-[hsl(160,70%,40%)]",
    iconColor: "text-[hsl(142,70%,40%)]",
  },
  related: {
    gradient: "from-[hsl(25,95%,50%)] to-[hsl(35,90%,55%)]",
    iconColor: "text-[hsl(25,90%,50%)]",
  },
};

const SectionHeader = ({ variant, icon: Icon, title }: SectionHeaderProps) => {
  const style = variantStyles[variant];
  return (
    <div className={`bg-gradient-to-r ${style.gradient} rounded-t-lg px-3 sm:px-4 py-2.5 sm:py-3 shadow-md flex items-center gap-2.5`}>
      <div className="w-7 h-7 sm:w-9 sm:h-9 bg-white rounded-lg shadow-sm flex items-center justify-center shrink-0">
        <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${style.iconColor}`} />
      </div>
      <span className="text-white font-bold text-xs sm:text-sm tracking-wide drop-shadow-sm">{title}</span>
    </div>
  );
};

export default SectionHeader;

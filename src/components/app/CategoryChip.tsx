import { LucideIcon } from "lucide-react";

interface CategoryChipProps {
  icon: LucideIcon;
  title: string;
  jobCount: number;
  color: string;
  onClick?: () => void;
}

const CategoryChip = ({ icon: Icon, title, jobCount, color, onClick }: CategoryChipProps) => {
  return (
    <button
      onClick={onClick}
      className="flex-shrink-0 bg-card border border-border rounded-2xl p-4 w-36 shadow-soft active:scale-95 transition-transform"
    >
      <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center mb-2`}>
        <Icon size={20} className="text-white" />
      </div>
      <p className="text-foreground text-sm font-semibold truncate">{title}</p>
      <p className="text-muted-foreground text-xs">{jobCount}+ চাকরি</p>
    </button>
  );
};

export default CategoryChip;

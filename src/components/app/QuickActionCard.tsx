import { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

interface QuickActionCardProps {
  icon: LucideIcon;
  title: string;
  titleBn: string;
  href: string;
  gradient: string;
}

const QuickActionCard = ({ icon: Icon, title, titleBn, href, gradient }: QuickActionCardProps) => {
  return (
    <Link
      to={href}
      className={`${gradient} rounded-2xl p-4 flex flex-col items-center justify-center aspect-square shadow-soft active:scale-95 transition-transform`}
    >
      <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-2">
        <Icon size={24} className="text-white" />
      </div>
      <span className="text-white text-xs font-bold text-center leading-tight">{titleBn}</span>
      <span className="text-white/80 text-[10px] text-center">{title}</span>
    </Link>
  );
};

export default QuickActionCard;

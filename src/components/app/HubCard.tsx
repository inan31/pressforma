import { ChevronRight, LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

interface HubCardProps {
  icon: LucideIcon;
  title: string;
  titleBn: string;
  description: string;
  href: string;
  gradient: string;
}

const HubCard = ({ icon: Icon, title, titleBn, description, href, gradient }: HubCardProps) => {
  return (
    <Link
      to={href}
      className={`${gradient} rounded-2xl p-4 shadow-soft flex items-center gap-4 active:scale-[0.98] transition-transform`}
    >
      <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
        <Icon size={24} className="text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="text-white font-bold text-sm leading-tight">{titleBn}</h3>
        <p className="text-white/70 text-xs truncate">{description}</p>
      </div>
      <ChevronRight size={20} className="text-white/60 flex-shrink-0" />
    </Link>
  );
};

export default HubCard;

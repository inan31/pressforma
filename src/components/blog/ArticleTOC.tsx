import { List, ChevronDown, MessageSquare } from "lucide-react";

interface TOCItem {
  id: string;
  title: string;
}

interface ArticleTOCProps {
  items: TOCItem[];
}

const ArticleTOC = ({ items }: ArticleTOCProps) => {
  if (!items || items.length === 0) return null;

  return (
    <div className="rounded-xl overflow-hidden border-2 border-[hsl(220,70%,55%)] mb-5">
      {/* মূল কন্টেন্ট Header */}
      <div className="bg-gradient-to-r from-[hsl(220,65%,45%)] via-[hsl(230,60%,50%)] to-[hsl(240,55%,55%)] px-3 sm:px-4 py-2.5 sm:py-3 flex items-center gap-2.5">
        <div className="w-6 h-6 sm:w-7 sm:h-7 bg-white/20 rounded-lg flex items-center justify-center shrink-0">
          <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
        </div>
        <span className="text-white font-bold text-sm sm:text-base tracking-wide drop-shadow-sm">মূল কন্টেন্ট</span>
      </div>

      {/* সূচিপত্র Bar (static, no expand) */}
      <div className="flex items-center justify-between bg-gradient-to-r from-[hsl(210,40%,96%)] to-[hsl(200,35%,97%)] px-3 sm:px-4 py-2.5 sm:py-3">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-gradient-to-br from-[hsl(220,70%,50%)] to-[hsl(230,65%,55%)] shadow-sm flex items-center justify-center shrink-0">
            <List className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white" />
          </div>
          <span className="font-bold text-[hsl(220,60%,35%)] text-xs sm:text-sm">সূচিপত্র</span>
        </div>
        <div className="flex items-center gap-1 text-[10px] sm:text-xs text-[hsl(220,50%,45%)]">
          <span>বিস্তারিত দেখুন</span>
          <ChevronDown size={14} />
        </div>
      </div>
    </div>
  );
};

export default ArticleTOC;

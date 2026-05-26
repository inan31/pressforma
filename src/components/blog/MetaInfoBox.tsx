import { User, Calendar, RefreshCw } from "lucide-react";

interface MetaInfoBoxProps {
  authorName: string;
  authorBio?: string;
  authorAvatar?: string;
  publishedAt?: string;
  updatedAt?: string;
}

const formatBnDate = (dateStr?: string): string => {
  if (!dateStr) return "";
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return "";
    const d = date.getDate();
    const m = date.getMonth() + 1;
    const y = String(date.getFullYear()).slice(-2);
    return `${d}/${m}/${y}`;
  } catch {
    return "";
  }
};

const MetaInfoBox = ({ authorName, authorBio, authorAvatar, publishedAt, updatedAt }: MetaInfoBoxProps) => {
  return (
    <div className="my-5 rounded-xl overflow-hidden shadow-md border border-[hsl(15,80%,70%)]">
      {/* Header Bar */}
      <div className="bg-gradient-to-r from-[hsl(12,90%,55%)] to-[hsl(25,85%,55%)] px-3 sm:px-4 py-2 flex items-center gap-2">
        <div className="w-5 h-5 sm:w-6 sm:h-6 bg-white rounded-lg shadow-sm flex items-center justify-center shrink-0">
          <User className="w-3 h-3 text-[hsl(12,90%,55%)]" />
        </div>
        <span className="text-white font-bold text-xs sm:text-sm">আপডেটকারীর তথ্য</span>
      </div>

      {/* Content Box */}
      <div className="bg-white px-3 sm:px-4 py-2.5 sm:py-3">
        <div className="flex items-start gap-3">
          {/* Avatar */}
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-br from-[hsl(12,90%,55%)] to-[hsl(25,85%,55%)] flex items-center justify-center shrink-0 overflow-hidden">
            {authorAvatar ? (
              <img src={authorAvatar} alt={authorName} className="w-full h-full object-cover border-2 border-white shadow-sm rounded-full" />
            ) : (
              <span className="text-white font-bold text-lg">{authorName.charAt(0).toUpperCase()}</span>
            )}
          </div>

          <div>
            <p className="font-bold text-foreground text-sm sm:text-base">{authorName}</p>
            {authorBio && <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">{authorBio}</p>}
            <div className="flex flex-wrap gap-3 mt-2 text-[10px] sm:text-xs text-muted-foreground">
              {publishedAt && (
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-[hsl(12,90%,55%)]" /> প্রকাশ: {formatBnDate(publishedAt)}
                </span>
              )}
              {updatedAt && (
                <span className="flex items-center gap-1">
                  <RefreshCw className="w-3 h-3 text-[hsl(12,90%,55%)]" /> আপডেট: {formatBnDate(updatedAt)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MetaInfoBox;

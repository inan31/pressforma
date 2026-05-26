import { ExternalLink, TrendingUp } from "lucide-react";

interface Source {
  title: string;
  description?: string;
  url: string;
}

interface SourcesSectionProps {
  sources: Source[];
}

const SourcesSection = ({ sources }: SourcesSectionProps) => {
  if (!sources || sources.length === 0) return null;

  return (
    <div className="my-6 rounded-xl overflow-hidden border-2 border-[hsl(145,55%,50%)]">
      {/* Green gradient header */}
      <div className="bg-gradient-to-r from-[hsl(145,55%,40%)] to-[hsl(165,45%,45%)] px-4 py-2.5 flex items-center gap-2">
        <div className="bg-white/20 rounded-lg p-1.5">
          <TrendingUp size={14} className="text-white" />
        </div>
        <span className="text-white font-bold text-sm">তথ্যসূত্র</span>
      </div>

      {/* Sources list */}
      <div className="bg-card p-4 space-y-2">
        <div className="space-y-2">
          {sources.map((source, index) => {
            const hasLink = source.url && source.url.trim() !== "";

            const content = (
              <>
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-gradient-to-br from-[hsl(145,55%,45%)] to-[hsl(165,45%,50%)] flex items-center justify-center shrink-0">
                  <ExternalLink size={14} className="text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-primary hover:underline font-medium text-sm">
                    {source.title}
                  </p>
                  {source.description && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {source.description}
                    </p>
                  )}
                  {hasLink && (
                    <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                      {source.url}
                    </p>
                  )}
                </div>
              </>
            );

            if (hasLink) {
              return (
                <a
                  key={index}
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-3 rounded-lg p-3 hover:bg-[hsl(145,40%,97%)] border border-border/30 transition-colors"
                >
                  {content}
                </a>
              );
            }

            return (
              <div
                key={index}
                className="flex items-start gap-3 rounded-lg p-3 hover:bg-[hsl(145,40%,97%)] border border-border/30 transition-colors"
              >
                {content}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SourcesSection;

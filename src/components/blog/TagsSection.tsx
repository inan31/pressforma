import { Tag } from "lucide-react";

interface TagsSectionProps {
  tags: string[];
}

const TagsSection = ({ tags }: TagsSectionProps) => {
  if (!tags || tags.length === 0) return null;

  return (
    <div className="my-6 bg-gradient-to-r from-[hsl(220,30%,97%)] to-[hsl(200,30%,96%)] border border-[hsl(210,40%,88%)] rounded-lg p-4">
      <div className="flex items-center gap-2 mb-3">
        <Tag size={14} className="text-muted-foreground" />
        <p className="text-xs font-semibold text-muted-foreground">ট্যাগ সমূহ</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tags.map((tag, index) => (
          <span
            key={index}
            className="bg-white border border-[hsl(210,40%,85%)] text-[hsl(220,50%,35%)] rounded-full text-xs px-2.5 py-1 font-medium"
          >
            #{tag}
          </span>
        ))}
      </div>
    </div>
  );
};

export default TagsSection;

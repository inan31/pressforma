import { ExternalLink, Info, AlertTriangle, Lightbulb } from "lucide-react";
import { useState } from "react";
import type {
  ContentBlock,
  TextBlock,
  HeadingBlock,
  ListBlock,
  TableBlock,
  StepsBlock,
  LinkBlock,
  ImageBlock,
  VideoBlock,
  CalloutBlock,
  QuoteBlock,
  MCQBlock,
  ExternalVideoBlock,
  SpecsBlock,
} from "@/types/contentBlocks";

const renderInlineFormatting = (text: string) => {
  const parts: (string | JSX.Element)[] = [];
  let keyIndex = 0;
  const regex = /(\*\*[^*]+\*\*|\[red\][^\[]+\[\/red\]|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const matched = match[0];
    if (matched.startsWith("**") && matched.endsWith("**")) {
      parts.push(<strong key={keyIndex++} className="font-semibold text-foreground">{matched.slice(2, -2)}</strong>);
    } else if (matched.startsWith("[red]")) {
      parts.push(<span key={keyIndex++} className="text-red-500 font-medium">{matched.replace("[red]", "").replace("[/red]", "")}</span>);
    } else if (matched.includes("](")) {
      const linkMatch = matched.match(/\[([^\]]+)\]\(([^)]+)\)/);
      if (linkMatch) {
        let linkUrl = linkMatch[2];
        if (!linkUrl.startsWith("http://") && !linkUrl.startsWith("https://")) linkUrl = "https://" + linkUrl;
        parts.push(<a key={keyIndex++} href={linkUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline font-medium hover:text-primary/80">{linkMatch[1]}</a>);
      }
    }
    lastIndex = match.index + matched.length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts.length > 0 ? parts : text;
};

const TextBlockRenderer = ({ block }: { block: TextBlock }) => (
  <p className="text-muted-foreground leading-relaxed text-sm whitespace-pre-line">{renderInlineFormatting(block.content || "")}</p>
);

const HeadingBlockRenderer = ({ block }: { block: HeadingBlock }) => {
  const text = block.text || (block as any).content || "";
  const id = text.replace(/\s+/g, "-").toLowerCase();
  if (block.level === 2) return <h2 id={id} className="text-base lg:text-lg font-bold text-foreground mt-4 mb-3 scroll-mt-20">{text}</h2>;
  return <h3 id={id} className="text-sm lg:text-base font-semibold text-foreground mt-3 mb-2 scroll-mt-20">{text}</h3>;
};

const renderListItem = (item: any, idx: number, isNumbered: boolean) => {
  if (typeof item === "string") {
    return (
      <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
        {!isNumbered && <span className="text-foreground mt-0.5 shrink-0">•</span>}
        <span>{renderInlineFormatting(item)}</span>
      </li>
    );
  }
  if (item && typeof item === "object") {
    if (item.type === "text" && typeof item.content === "string") {
      return (
        <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
          {!isNumbered && <span className="text-foreground mt-0.5 shrink-0">•</span>}
          <span>{renderInlineFormatting(item.content)}</span>
        </li>
      );
    }
    if (item.type === "list" && Array.isArray(item.items)) {
      return <ListBlockRenderer key={idx} block={item as ListBlock} />;
    }
  }
  return null;
};

const ListBlockRenderer = ({ block }: { block: ListBlock }) => {
  const isNumbered = block.style === "numbered";
  const Tag = isNumbered ? "ol" : "ul";
  return (
    <Tag className={`my-3 space-y-1.5 pl-4 ${isNumbered ? "list-decimal" : "list-none"}`}>
      {(block.items || []).map((item, idx) => renderListItem(item, idx, isNumbered))}
    </Tag>
  );
};

const TableBlockRenderer = ({ block }: { block: TableBlock }) => {
  if (!block.headers?.length && !block.rows?.length) return null;
  return (
    <div className="my-3 overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-muted/50">
            {(block.headers || []).map((h, i) => (
              <th key={i} className="px-3 py-2 text-left font-semibold text-foreground border-b border-border">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(block.rows || []).map((row, ri) => (
            <tr key={ri} className={ri % 2 === 0 ? "bg-background" : "bg-muted/30"}>
              {(row || []).map((cell, ci) => (
                <td key={ci} className="px-3 py-2 text-muted-foreground border-b border-border/50 last:border-0">{renderInlineFormatting(cell || "")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const StepsBlockRenderer = ({ block }: { block: StepsBlock }) => (
  <div className="my-3 space-y-3">
    {(block.steps || []).map((step, idx) => (
      <div key={idx} className="flex items-start gap-3">
        <div className="bg-primary/10 text-primary text-xs font-bold rounded-full w-7 h-7 flex items-center justify-center shrink-0 mt-0.5">{idx + 1}</div>
        <div>
          <p className="font-medium text-foreground">{step?.title || ""}</p>
          {step?.description && <p className="text-sm text-muted-foreground mt-0.5">{renderInlineFormatting(step.description)}</p>}
        </div>
      </div>
    ))}
  </div>
);

const LinkBlockRenderer = ({ block }: { block: LinkBlock }) => (
  <a href={block.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-primary font-medium hover:text-primary/80 hover:underline my-2">
    {block.text} <ExternalLink className="w-3.5 h-3.5" />
  </a>
);

const ImageBlockRenderer = ({ block }: { block: ImageBlock }) => (
  <figure className="my-4">
    <img src={block.url} alt={block.alt || block.caption || ""} className="w-full rounded-lg border border-border object-cover" loading="lazy" />
    {block.caption && <figcaption className="text-xs text-center mt-2 text-muted-foreground">{block.caption}</figcaption>}
  </figure>
);

const VideoBlockRenderer = ({ block }: { block: VideoBlock }) => {
  const getYouTubeId = (url: string) => url?.match(/(?:youtu\.be\/|v=)([^#&?]*)/)?.[1] || null;
  const videoId = getYouTubeId(block.url);
  if (!videoId) return <p className="text-destructive">Invalid YouTube URL</p>;
  return (
    <figure className="my-4">
      <div className="aspect-video rounded-lg overflow-hidden border border-border bg-muted">
        <iframe src={`https://www.youtube.com/embed/${videoId}`} title="Video" className="w-full h-full" allowFullScreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" />
      </div>
      {block.caption && <figcaption className="text-xs text-center mt-2 text-muted-foreground">{block.caption}</figcaption>}
    </figure>
  );
};

const CalloutBlockRenderer = ({ block }: { block: CalloutBlock }) => {
  const variants = {
    info: { icon: Info, bg: "bg-blue-50 dark:bg-blue-950/30", border: "border-l-4 border-blue-500", iconColor: "text-blue-600" },
    warning: { icon: AlertTriangle, bg: "bg-amber-50 dark:bg-amber-950/30", border: "border-l-4 border-amber-500", iconColor: "text-amber-600" },
    tip: { icon: Lightbulb, bg: "bg-green-50 dark:bg-green-950/30", border: "border-l-4 border-green-500", iconColor: "text-green-600" },
  };
  const v = variants[block.variant] || variants.info;
  const Icon = v.icon;
  return (
    <div className={`${v.bg} ${v.border} rounded-r-lg p-4 my-4`}>
      <div className="flex items-start gap-3">
        <Icon className={`w-5 h-5 ${v.iconColor} shrink-0 mt-0.5`} />
        <div>
          {block.title && <p className="font-semibold mb-1 text-foreground">{block.title}</p>}
          <p className="text-xs text-foreground/80">{renderInlineFormatting(block.content || "")}</p>
        </div>
      </div>
    </div>
  );
};

const QuoteBlockRenderer = ({ block }: { block: QuoteBlock }) => (
  <blockquote className="border-l-4 border-primary/50 pl-4 py-2 my-4 bg-muted/30 rounded-r-lg">
    <p className="text-sm italic text-foreground">"{renderInlineFormatting(block.content || "")}"</p>
    {block.author && <footer className="text-sm mt-2 text-muted-foreground">— {block.author}</footer>}
  </blockquote>
);

const DividerBlockRenderer = () => <hr className="my-6 border-t-2 border-gray-400 dark:border-zinc-500 -mx-3 lg:-mx-5" />;

const MCQBlockRenderer = ({ block }: { block: MCQBlock }) => {
  const [selected, setSelected] = useState<number | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const labels = ["ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ"];

  const handleClick = (i: number) => { setSelected(i); setShowAnswer(true); };

  return (
    <div className="my-4 p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
      <p className="font-semibold text-lg mb-3 text-foreground">{block.question}</p>
      <div className="space-y-2">
        {block.options.map((opt, i) => (
          <button key={i} onClick={() => handleClick(i)} className={`w-full text-left p-3 rounded-md border transition-colors text-sm ${
            showAnswer
              ? i === block.correctIndex ? "bg-green-100 dark:bg-green-900/40 border-green-500 text-green-800 dark:text-green-200"
                : selected === i ? "bg-red-100 dark:bg-red-900/40 border-red-500 text-red-800 dark:text-red-200"
                : "bg-white border-gray-200"
              : selected === i ? "bg-blue-100 dark:bg-blue-900/40 border-blue-500"
              : "bg-white border-gray-200 hover:bg-gray-50"
          }`}>
            <span className="font-medium mr-2">{labels[i] || i + 1})</span>{opt}
          </button>
        ))}
      </div>
      {showAnswer && (
        <p className="mt-3 text-sm text-green-700 dark:text-green-400 font-medium">
          ✅ সঠিক উত্তর: {labels[block.correctIndex] || block.correctIndex + 1}) {block.options[block.correctIndex]}
        </p>
      )}
    </div>
  );
};

const SpecsBlockRenderer = ({ block }: { block: SpecsBlock }) => {
  if (!block.items?.length) return null;
  return (
    <div className="my-4">
      {block.title && <h3 className="text-sm lg:text-base font-semibold text-foreground mb-3">{block.title}</h3>}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <tbody>
            {block.items.map((item, i) => (
              <tr key={i} className={i % 2 === 0 ? "bg-muted/30" : "bg-background"}>
                <td className="px-4 py-2.5 font-semibold text-foreground border-b border-border/50 w-2/5">{item.name}</td>
                <td className="px-4 py-2.5 text-muted-foreground border-b border-border/50">{renderInlineFormatting(item.value || "")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const ExternalVideoBlockRenderer = ({ block }: { block: ExternalVideoBlock }) => {
  const renderVideo = () => {
    if (block.platform === "facebook" || block.url.includes("facebook.com") || block.url.includes("fb.watch")) {
      return <iframe src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(block.url)}&show_text=false`} className="w-full h-full" allowFullScreen />;
    }
    if (block.platform === "vimeo" || block.url.includes("vimeo.com")) {
      const id = block.url.match(/vimeo\.com\/(\d+)/)?.[1];
      if (id) return <iframe src={`https://player.vimeo.com/video/${id}`} className="w-full h-full" allowFullScreen />;
    }
    return <video controls className="w-full h-full" src={block.url} />;
  };
  return (
    <figure className="my-4">
      <div className="aspect-video rounded-lg overflow-hidden border border-border bg-muted">{renderVideo()}</div>
      {block.caption && <figcaption className="text-xs text-center mt-2 text-muted-foreground">{block.caption}</figcaption>}
    </figure>
  );
};

interface ContentRendererProps {
  blocks: ContentBlock[];
}

const ContentRenderer = ({ blocks }: ContentRendererProps) => {
  if (!blocks || !Array.isArray(blocks)) return null;
  return (
    <div className="space-y-3">
      {blocks.map((block, idx) => {
        if (!block || !block.type) return null;
        switch (block.type) {
          case "text": return <TextBlockRenderer key={idx} block={block} />;
          case "heading": return <HeadingBlockRenderer key={idx} block={block} />;
          case "list": return <ListBlockRenderer key={idx} block={block} />;
          case "table": return <TableBlockRenderer key={idx} block={block} />;
          case "steps": return <StepsBlockRenderer key={idx} block={block} />;
          case "link": return <LinkBlockRenderer key={idx} block={block} />;
          case "image": return <ImageBlockRenderer key={idx} block={block} />;
          case "video": return <VideoBlockRenderer key={idx} block={block} />;
          case "callout": return <CalloutBlockRenderer key={idx} block={block} />;
          case "quote": return <QuoteBlockRenderer key={idx} block={block} />;
          case "divider": return <DividerBlockRenderer key={idx} />;
          case "mcq": return <MCQBlockRenderer key={idx} block={block} />;
          case "external_video": return <ExternalVideoBlockRenderer key={idx} block={block} />;
          case "specs": return <SpecsBlockRenderer key={idx} block={block as SpecsBlock} />;
          default: return null;
        }
      })}
    </div>
  );
};

export default ContentRenderer;

export type TextBlock = {
  type: 'text';
  content: string;
};

export type ListBlock = {
  type: 'list';
  style: 'bullet' | 'numbered';
  items: string[];
};

export type HeadingBlock = {
  type: 'heading';
  level: 2 | 3;
  text: string;
};

export type TableBlock = {
  type: 'table';
  headers: string[];
  rows: string[][];
};

export type StepsBlock = {
  type: 'steps';
  steps: Array<{
    title: string;
    description?: string;
  }>;
};

export type LinkBlock = {
  type: 'link';
  url: string;
  text: string;
};

export type ImageBlock = {
  type: 'image';
  url: string;
  caption?: string;
  alt?: string;
};

export type VideoBlock = {
  type: 'video';
  url: string;
  caption?: string;
};

export type CalloutBlock = {
  type: 'callout';
  variant: 'info' | 'warning' | 'tip';
  title?: string;
  content: string;
};

export type QuoteBlock = {
  type: 'quote';
  content: string;
  author?: string;
  source?: string;
};

export type DividerBlock = {
  type: 'divider';
  style?: 'solid' | 'dashed' | 'dotted';
};

export type MCQBlock = {
  type: 'mcq';
  question: string;
  options: string[];
  correctIndex: number;
};

export type ExternalVideoBlock = {
  type: 'external_video';
  url: string;
  platform: 'mp4' | 'facebook' | 'vimeo' | 'other';
  caption?: string;
};

export type SpecsBlock = {
  type: 'specs';
  title?: string;
  items: Array<{ name: string; value: string }>;
};

export type ContentBlock =
  | TextBlock
  | ListBlock
  | HeadingBlock
  | TableBlock
  | StepsBlock
  | LinkBlock
  | ImageBlock
  | VideoBlock
  | CalloutBlock
  | QuoteBlock
  | DividerBlock
  | MCQBlock
  | ExternalVideoBlock
  | SpecsBlock;

// JSON structure stored in content_bn column
export interface BlogContentData {
  subtitle?: string;
  filter_tags?: string[];
  author_bio?: string;
  featured_image_caption?: string;
  table_of_contents?: Array<{ id: string; title: string }>;
  sources?: Array<{ title: string; description?: string; url: string }>;
  content_blocks: ContentBlock[];
}

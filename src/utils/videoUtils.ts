export const ytId = (url: string): string | undefined =>
  url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/)?.[1];

export const ytThumb = (url: string): string | null => {
  const id = ytId(url);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
};

export const isFacebookVideo = (url: string): boolean =>
  /(?:facebook\.com\/(?:[^/]+\/videos\/|watch\/?\?v=|reel\/|share\/v\/)|fb\.watch\/)/i.test(url);

export const fbEmbed = (url: string): string =>
  `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&width=560`;

export type VideoKind = "youtube" | "facebook" | "link" | "mp4";

export const detectVideoType = (url: string): Exclude<VideoKind, "mp4"> => {
  if (ytId(url)) return "youtube";
  if (isFacebookVideo(url)) return "facebook";
  return "link";
};

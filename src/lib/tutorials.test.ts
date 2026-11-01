import { describe, it, expect } from "vitest";
import { youtubeId, placeFor, normalizeTutorials } from "./tutorials";

describe("tutorials", () => {
  it("reads YouTube ids from common links", () => {
    expect(youtubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://youtu.be/dQw4w9WgXcQ?t=3")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://youtube.com/shorts/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://example.com/x")).toBeNull();
  });
  it("maps job modes to separate places", () => {
    expect(placeFor("/job", "?mode=many")).toBe("job-many");
    expect(placeFor("/job", "")).toBe("job-single");
    expect(placeFor("/cutting", "")).toBe("cutting");
    expect(placeFor("/", "")).toBeNull();
  });
  it("drops invalid links", () => {
    expect(normalizeTutorials({ cutting: { videos: [{ url: "bad", title: "" }] } }).cutting.videos).toHaveLength(0);
  });
});

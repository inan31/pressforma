import { describe, it, expect } from "vitest";
import { joinNotes, splitNotes } from "./writtenNotes";

describe("written notes", () => {
  it("keeps an old single note as the first note", () => {
    expect(splitNotes("পুরোনো বিবরণ\nদ্বিতীয় লাইন")).toEqual(["পুরোনো বিবরণ\nদ্বিতীয় লাইন"]);
  });
  it("round-trips several notes", () => {
    const list = ["এক", "দুই\nলাইন", "তিন"];
    expect(splitNotes(joinNotes(list))).toEqual(list);
  });
  it("empty text has no notes", () => {
    expect(splitNotes("")).toEqual([]);
  });
});

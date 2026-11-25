import { describe, it, expect } from "vitest";
import { parseVideoSource } from "@/lib/video";
describe("video box also takes picture links", () => {
  it("detects pictures, keeps videos", () => {
    expect(parseVideoSource("https://cdn.example.com/a/b.PNG?x=1")).toEqual({ kind: "image", src: "https://cdn.example.com/a/b.PNG?x=1" });
    expect(parseVideoSource("/img/x.webp")).toEqual({ kind: "image", src: "/img/x.webp" });
    expect(parseVideoSource("https://cdn.example.com/a.mp4")?.kind).toBe("file");
    expect(parseVideoSource("https://youtu.be/dQw4w9WgXcQ")?.kind).toBe("youtube");
    expect(parseVideoSource("javascript:alert(1)")).toBeNull();
  });
});

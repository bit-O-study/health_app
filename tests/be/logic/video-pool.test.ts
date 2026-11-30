import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { videoPool } from "@/features/exercises/video-pool";

describe("화면에 올려 둘 영상", () => {
  it("지금 영상이 맨 앞, 다음 영상이 뒤", () => {
    expect(videoPool("/a.mp4", "/b.mp4")).toEqual(["/a.mp4", "/b.mp4"]);
  });
  it("다음이 없거나 같은 파일이면 하나만", () => {
    expect(videoPool("/a.mp4", null)).toEqual(["/a.mp4"]);
    expect(videoPool("/a.mp4", "/a.mp4")).toEqual(["/a.mp4"]);
  });
  it("지금 주소를 모르면 비운다", () => {
    expect(videoPool(undefined, "/b.mp4")).toEqual([]);
  });
  it("영상 요소는 파일별 key 라 넘길 때 같은 요소가 남는다", () => {
    const embed = fs.readFileSync(path.join(process.cwd(), "src/features/exercises/components/media-embed.tsx"), "utf8");
    expect(embed).toContain('key={src ? `${src}#${retries[src] ?? 0}` : "pending"}');
    expect(embed).toContain("active={index === 0}");
  });
});

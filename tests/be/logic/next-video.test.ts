import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { nextVideoUrl, RUNNING_MEDIA } from "@/features/workout-timer/next-video";

const main = (url: string, darkUrl?: string) => ({ kind: "main" as const, media: { url, darkUrl, kind: "video" as const } });

describe("다음 운동 영상 미리 받기", () => {
  it("테마에 맞는 파일을 고른다", () => {
    expect(nextVideoUrl(main("/a.mp4", "/a-dark.mp4"), false)).toBe("/a.mp4");
    expect(nextVideoUrl(main("/a.mp4", "/a-dark.mp4"), true)).toBe("/a-dark.mp4");
  });
  it("테마를 아직 모르면 받지 않는다", () => {
    expect(nextVideoUrl(main("/a.mp4", "/a-dark.mp4"), null)).toBeNull();
  });
  it("런닝 항목은 런닝 영상을 받는다", () => {
    expect(nextVideoUrl({ kind: "warmup", itemId: "running" }, false)).toBe(RUNNING_MEDIA.url);
  });
  it("받을 영상이 없으면 null", () => {
    expect(nextVideoUrl(undefined, false)).toBeNull();
    expect(nextVideoUrl({ kind: "main", media: null }, false)).toBeNull();
    expect(nextVideoUrl({ kind: "cooldown", itemId: "stretch" }, false)).toBeNull();
    expect(nextVideoUrl(main("https://youtu.be/abc"), false)).toBeNull();
    expect(nextVideoUrl({ kind: "main", media: { url: "/a.gif", kind: "image" } }, false)).toBeNull();
  });
});

describe("앱의 기본 재생 아이콘", () => {
  it("투명한 포스터를 돌려준다(네이티브 코드라 소스로 지킨다)", () => {
    const activity = fs.readFileSync(path.join(process.cwd(), "android/app/src/main/java/app/helssu/twa/MainActivity.java"), "utf8");
    expect(activity).toContain("public Bitmap getDefaultVideoPoster()");
  });
});

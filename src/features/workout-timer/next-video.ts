/**
 * 다음 운동 영상 미리 받기 — 어떤 파일을 받을지 정하는 순수 모듈.
 * 차례가 되어서야 받기 시작하면 빈 화면이 길어진다. 지금 영상이 먼저 뜨도록 조금 늦춰서 받는다.
 */
import type { MediaKind } from "@/features/exercises/exercise-media";
import { pickMotionSource } from "@/features/exercises/motion-variant";

/** 런닝 항목에 쓰는 검수된 연속 동작 영상. */
export const RUNNING_MEDIA = {
  url: "/exercise-guides/ai-v3/running.mp4?v=20261110",
  darkUrl: "/exercise-guides/ai-v3/running-dark.mp4?v=20261110",
  kind: "video" as const,
};

export const PRELOAD_DELAY_MS = 1500;

type Upcoming =
  | { kind: "main"; media: { url: string; kind: MediaKind; darkUrl?: string } | null }
  | { kind: "warmup" | "cooldown"; itemId: string };

const EMBED_HOSTS = /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be|vimeo\.com)\//i;

/** 다음 항목에서 미리 받을 영상 주소. 받을 직접 영상이 없거나 테마를 모르면 null. */
export function nextVideoUrl(item: Upcoming | undefined, isDark: boolean | null): string | null {
  if (!item) return null;
  const media = item.kind === "main" ? item.media : item.itemId === "running" ? RUNNING_MEDIA : null;
  if (!media || media.kind !== "video" || EMBED_HOSTS.test(media.url)) return null;
  return pickMotionSource(media.url, media.darkUrl, isDark) ?? null;
}

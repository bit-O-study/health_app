import { isNativeAppFrom } from "@/lib/platform/is-native-app";

export type StorePlatform = "ios" | "android";

/**
 * 스토어로 배포한 앱 안인지 — 앱이면 어느 스토어인지, 웹이면 null.
 * 스토어 규정(외부 결제·광고)은 앱 안에서만 적용된다.
 */
export function storePlatformFrom(userAgent: string): StorePlatform | null {
  if (!isNativeAppFrom(userAgent, undefined)) return null;
  return /iPhone|iPad|iPod|Macintosh/.test(userAgent) ? "ios" : "android";
}

import { randomBytes } from "node:crypto";

/**
 * 앱(안드로이드 WebView)에서 그림일기 다운로드 — 잠깐 맡겨 두는 곳.
 *
 * 앱의 다운로드 관리자는 https 주소만 받는다(blob: 은 "이 파일은 앱에서 받을 수 없습니다").
 * 그래서 화면이 만든 PNG 를 서버에 POST 로 맡기고, 돌려받은 https 주소를 다운로드 관리자가
 * GET 으로 받아 가게 한다. **파일로 저장하지 않고 서버 메모리에 10분만** 둔다 —
 * 지울 파일도, 링크를 아는 남이 받을 일도 없다(토큰 + 맡긴 사람 본인만).
 */
export const DRAWING_TTL_MS = 10 * 60 * 1000;
export const DRAWING_MAX_BYTES = 8 * 1024 * 1024;
const MAX_ENTRIES = 60;

type Entry = { userId: string; bytes: Uint8Array; name: string; expires: number };
const store = new Map<string, Entry>();

/** PNG 파일 머리(8바이트)인지 — 이미지 말고 다른 것을 맡기지 못하게. */
export function isPng(bytes: Uint8Array): boolean {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  return bytes.length > sig.length && sig.every((b, i) => bytes[i] === b);
}

/** 파일 이름 — 그림일기/식단그림-YYYY-MM-DD.png 만 허용, 나머지는 기본 이름. */
export function safeDrawingName(name: string | null | undefined): string {
  return name && /^(그림일기|식단그림)-\d{4}-\d{2}-\d{2}\.png$/.test(name) ? name : "그림일기.png";
}

export function drawingDisposition(name: string): string {
  const ascii = name.replace(/^그림일기/, "drawing-diary").replace(/^식단그림/, "meal-drawing").replace(/[^\x20-\x7e]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

function sweep(now: number) {
  for (const [k, v] of store) if (v.expires <= now) store.delete(k);
  while (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value as string);
}

export function putDrawing(userId: string, bytes: Uint8Array, name: string, now = Date.now()): string {
  sweep(now);
  // 한 사람당 하나만 — 다시 누르면 앞의 것을 버린다.
  for (const [k, v] of store) if (v.userId === userId) store.delete(k);
  const token = randomBytes(24).toString("hex");
  store.set(token, { userId, bytes, name, expires: now + DRAWING_TTL_MS });
  return token;
}

/** 다운로드 관리자가 다시 시도할 수 있어 10분 동안은 여러 번 받을 수 있다. */
export function getDrawing(token: string, userId: string, now = Date.now()): { bytes: Uint8Array; name: string } | null {
  const e = store.get(token);
  if (!e || e.expires <= now) { if (e) store.delete(token); return null; }
  return e.userId === userId ? { bytes: e.bytes, name: e.name } : null;
}

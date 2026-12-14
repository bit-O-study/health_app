/**
 * 실외 런닝 지도 제공처 고르기 (2026-12-15).
 *
 * 1순위 카카오맵(국내 지도, 길 모양 정확). 키(NEXT_PUBLIC_KAKAO_JS_KEY)가 없거나,
 * SDK·지도 그림을 못 받으면(무료 한도 초과·도메인 미등록·네트워크) 오픈소스 지도(OpenStreetMap)로 넘어간다.
 * 한 번 넘어가면 그날 자정(한국 시간)까지는 카카오를 다시 부르지 않는다 —
 * 카카오 무료 한도는 날마다 다시 채워지고, 막힌 상태에서 매번 기다리게 하면 지도가 늦게 뜬다.
 */
import type { GeoPoint } from "./geo";

export type MapProvider = "kakao" | "osm";

/** localStorage 키 — 값은 "이 시각(ms)까지 오픈소스 지도 사용". */
export const KAKAO_FALLBACK_KEY = "run-map-kakao-fallback-until";
/** SDK 받기·첫 지도 그림이 이 안에 안 오면 막힌 것으로 본다. */
export const KAKAO_LOAD_TIMEOUT_MS = 8_000;

const DAY_MS = 86_400_000;
const KST_OFFSET_MS = 9 * 3_600_000;
const GAP_BREAK_MS = 10_000;

export function kakaoMapSdkUrl(key: string): string {
  return `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false`;
}

/** 다음 날 0시(한국 시간)의 시각(ms). */
export function fallbackUntil(now: number): number {
  const day = Math.floor((now + KST_OFFSET_MS) / DAY_MS);
  return (day + 1) * DAY_MS - KST_OFFSET_MS;
}

export function parseFallbackUntil(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function chooseMapProvider(o: { key: string | null | undefined; fallbackUntil: number | null; now: number }): MapProvider {
  if (!o.key || !o.key.trim()) return "osm";
  if (o.fallbackUntil !== null && o.now < o.fallbackUntil) return "osm";
  return "kakao";
}

/**
 * 오픈소스 지도 확대 단계(13~18) → 카카오 지도 레벨(작을수록 확대).
 * 카카오 레벨 4 ≈ 1픽셀 2m, 오픈소스 16 ≈ 1픽셀 1.9m(위도 37°) — 그래서 16 → 4.
 */
export function osmZoomToKakaoLevel(zoom: number): number {
  return Math.min(14, Math.max(1, 20 - Math.round(zoom)));
}

/** 경로를 끊긴 곳(일시정지·신호 끊김·10초 넘는 공백)마다 나눈다 — 끊긴 곳을 직선으로 잇지 않게. */
export function routeSegments(points: readonly GeoPoint[]): GeoPoint[][] {
  const out: GeoPoint[][] = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const prev = points[i - 1];
    if (!prev || p.breakBefore || p.t - prev.t > GAP_BREAK_MS) out.push([p]);
    else out[out.length - 1].push(p);
  }
  return out;
}

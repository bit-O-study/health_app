import { haversineMeters, type GeoPoint } from "./geo";

export function mapPixel(p: Pick<GeoPoint, "lat" | "lng">, zoom: number) {
  const size = 256 * 2 ** zoom;
  const lat = Math.max(-85.05112878, Math.min(85.05112878, p.lat)) * Math.PI / 180;
  return { x: ((p.lng + 180) / 360) * size, y: (1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * size };
}

export function nearbyPixel(p: Pick<GeoPoint, "lat" | "lng">, center: Pick<GeoPoint, "lat" | "lng">, zoom: number) {
  const a = mapPixel(p, zoom), b = mapPixel(center, zoom), size = 256 * 2 ** zoom;
  return { x: ((a.x - b.x + size * 1.5) % size) - size / 2, y: a.y - b.y };
}

const GAP_BREAK_MS = 10_000;

/**
 * 경로 위 1km 지점들 — 화면의 "1·2·3" 표시용. 끊긴 구간(일시정지·신호 끊김)은 이어 세지 않는다.
 * 기록상 총 거리와는 미세하게 다를 수 있어 표시에만 쓴다.
 */
export function kmMarkers(points: readonly GeoPoint[]): { km: number; lat: number; lng: number }[] {
  const out: { km: number; lat: number; lng: number }[] = [];
  let walked = 0;
  let next = 1_000;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (b.breakBefore || b.t - a.t > GAP_BREAK_MS) continue;
    const d = haversineMeters(a, b);
    if (d <= 0) continue;
    while (walked + d >= next) {
      const f = (next - walked) / d;
      out.push({ km: next / 1_000, lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f });
      next += 1_000;
    }
    walked += d;
  }
  return out;
}

/** 진행 방향(북쪽 0°, 시계방향) — 마지막 위치에서 minMeters 이상 떨어진 지난 위치를 향해. 없으면 null. */
export function headingOf(points: readonly GeoPoint[], minMeters = 8): number | null {
  const last = points.at(-1);
  if (!last) return null;
  for (let i = points.length - 2; i >= 0; i--) {
    const p = points[i];
    if (points[i + 1].breakBefore) return null;
    if (haversineMeters(p, last) < minMeters) continue;
    const lat1 = (p.lat * Math.PI) / 180;
    const lat2 = (last.lat * Math.PI) / 180;
    const dLng = ((last.lng - p.lng) * Math.PI) / 180;
    const y = Math.sin(dLng) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  }
  return null;
}

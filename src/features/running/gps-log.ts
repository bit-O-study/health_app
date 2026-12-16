/**
 * GPS 원본 기록(2026-12-16) — 실제로 달린 좌표를 그대로 남겨, 시험 장치(tests/be/logic/helpers/gps-sim.ts)에
 * 다시 넣어 고치기 전·후를 비교한다. 평소엔 꺼져 있고 /running?gpslog=1 로 한 번 켜면 이 휴대폰에서 계속 켜진다
 * (?gpslog=0 으로 끈다). 이 휴대폰 안(localStorage)에만 남고 서버로 보내지 않는다.
 */
export const GPS_LOG_ON_KEY = "run-gps-log-on";
export const GPS_LOG_LAST_KEY = "run-gps-log-last";
/** 2시간(1초마다) 넘으면 앞부분은 버린다 — 휴대폰 저장 공간(5MB 안팎)을 넘지 않게. */
export const GPS_LOG_MAX = 7_200;

export type GpsLogFix = { lat: number; lng: number; t: number; acc: number | null; speedMps: number | null };

/** 주소의 ?gpslog=1/0 을 반영하고, 지금 켜져 있는지 돌려준다. */
export function syncGpsLogSwitch(search: string, store: Pick<Storage, "getItem" | "setItem" | "removeItem">): boolean {
  const v = new URLSearchParams(search).get("gpslog");
  if (v === "1") store.setItem(GPS_LOG_ON_KEY, "1");
  if (v === "0") store.removeItem(GPS_LOG_ON_KEY);
  return store.getItem(GPS_LOG_ON_KEY) === "1";
}

export function pushGpsLog(log: GpsLogFix[], fix: GpsLogFix): GpsLogFix[] {
  const next = log.length >= GPS_LOG_MAX ? log.slice(log.length - GPS_LOG_MAX + 1) : log.slice();
  next.push({
    lat: Math.round(fix.lat * 1e7) / 1e7,
    lng: Math.round(fix.lng * 1e7) / 1e7,
    t: fix.t,
    acc: fix.acc == null ? null : Math.round(fix.acc * 10) / 10,
    speedMps: fix.speedMps == null ? null : Math.round(fix.speedMps * 100) / 100,
  });
  return next;
}

/** 내려받을 파일 내용 — 시험 장치가 바로 읽는 모양. */
export function gpsLogFile(log: readonly GpsLogFix[], savedAt: number): string {
  return JSON.stringify({ kind: "helthssu-gps-log", version: 1, savedAt, fixes: log });
}

export function parseGpsLogFile(text: string): GpsLogFix[] | null {
  try {
    const v = JSON.parse(text) as { kind?: string; fixes?: unknown };
    if (v.kind !== "helthssu-gps-log" || !Array.isArray(v.fixes)) return null;
    return v.fixes.filter(
      (f): f is GpsLogFix =>
        !!f && typeof f === "object" && Number.isFinite((f as GpsLogFix).lat) && Number.isFinite((f as GpsLogFix).lng) && Number.isFinite((f as GpsLogFix).t),
    );
  } catch {
    return null;
  }
}

/**
 * 실외 런닝 GPS 거르기·부드럽게(2026-12-16) — 지도 위 내 위치·달린 선이 실제와 어긋나던 문제.
 *
 * 원래는 정확도 30m 까지 받고 받은 좌표를 그대로 썼다. 그래서
 *  - 처음 잡힌 대충 위치(수십 m 어긋남)가 출발점이 되고,
 *  - 건물 반사로 튄 점이 선에 그대로 꺾여 들어갔다.
 * 여기서는 좌표를 받아 ① 출발 전엔 정확한 위치를 기다리고 ② 튄 점은 버리고(같은 쪽으로 계속 오면
 * 진짜 이동으로 보고 따라감) ③ 칼만 필터로 정확도만큼 가중해 흔들림을 줄인다. 순수 함수라 시험할 수 있다.
 */
import { haversineMeters, type GeoPoint } from "./geo";

export const GPS_FILTER = {
  /** 이보다 흐린(정확도 숫자가 큰) 좌표는 쓰지 않는다. */
  MAX_ACC_M: 20,
  /** 첫 좌표는 이만큼 정확해야 출발점으로 삼는다. */
  START_ACC_M: 15,
  /** 정확한 첫 좌표가 이 시간 안에 안 오면, 그때까지 가장 정확했던(MAX_ACC_M 이하) 것으로 출발. */
  START_WAIT_MS: 20_000,
  /** 사람이 낼 수 없는 속도(약 32km/h) — 이보다 빠르게 옮겨 간 좌표는 튄 점. */
  MAX_SPEED_MPS: 9,
  /**
   * 튄 점이 JUMP_CONFIRM 개 넘게, JUMP_CONFIRM_MS 넘게 같은 쪽에서 계속 오면 진짜 이동으로 보고 그리로 옮긴다.
   * 빌딩 반사는 1~3초 같은 쪽으로 몰려 오므로, 3개만 보고 옮기면 엉뚱한 데로 끌려갔다(시험에서 확인).
   */
  JUMP_CONFIRM: 4,
  JUMP_CONFIRM_MS: 6_000,
  /** 칼만 필터 — 1초에 이만큼(m/s) 움직일 수 있다고 본다(달리기). 작을수록 더 부드럽고 더 늦게 따라온다. */
  PROCESS_MPS: 3,
  /** 좌표 이동이 (잰 속도 + 이만큼) 보다 빠르면 남는 만큼을 의심한다. */
  SPEED_SLACK_MPS: 1.5,
  /** 의심하는 정도 — 남는 거리(m) × 이 값이 측정 오차에 더해진다. */
  SPEED_DISTRUST: 10,
  /** 이보다 느리면 멈춰 있는 것으로 본다. */
  STILL_MPS: 0.5,
} as const;

type Kalman = { lat: number; lng: number; varM2: number; t: number };

export type GpsFilterState = {
  kf: Kalman | null;
  /** 출발 전 — 기다린 시각과 그동안 가장 정확했던 좌표. */
  waitSince: number | null;
  best: GeoPoint | null;
  /** 튄 점 후보 — JUMP_CONFIRM 개가 서로 말이 되면 그리로 옮긴다. */
  pending: GeoPoint[];
  /** 바로 앞에 받은 좌표(거르기 전) — '잰 속도보다 빨리 옮겨 갔나'는 이것과 비교한다. */
  lastRaw: GeoPoint | null;
};

export type GpsFilterReason = "ok" | "start" | "warming" | "inaccurate" | "jump" | "relocated" | "stale";

export const emptyGpsFilter = (): GpsFilterState => ({ kf: null, waitSince: null, best: null, pending: [], lastRaw: null });


function startAt(p: GeoPoint): Kalman {
  const acc = p.acc ?? GPS_FILTER.START_ACC_M;
  return { lat: p.lat, lng: p.lng, varM2: acc * acc, t: p.t };
}

const out = (k: Kalman, acc: number | undefined): GeoPoint => ({
  lat: k.lat,
  lng: k.lng,
  t: k.t,
  acc: acc === undefined ? undefined : Math.round(Math.sqrt(k.varM2) * 10) / 10,
});

/** 앞 점들끼리 사람 속도로 이어지는지 — 튄 점 후보가 '진짜 이동'인지 본다. */
function consistent(points: readonly GeoPoint[]): boolean {
  for (let i = 1; i < points.length; i++) {
    const dt = (points[i].t - points[i - 1].t) / 1000;
    if (dt <= 0) return false;
    const slack = (points[i].acc ?? 0) + (points[i - 1].acc ?? 0);
    if (haversineMeters(points[i - 1], points[i]) > GPS_FILTER.MAX_SPEED_MPS * dt + slack) return false;
  }
  return true;
}

/**
 * 좌표 하나를 받아 쓸 좌표(부드럽게 한 것)를 돌려준다. point 가 null 이면 이번 좌표는 쓰지 않는다.
 * reason: start(출발점 잡음) · ok · relocated(튄 게 아니라 진짜 이동 — 선을 끊고 이어 그림) ·
 * warming(정확한 위치 기다리는 중) · inaccurate · jump · stale(시간이 거꾸로).
 */
export function filterFix(
  state: GpsFilterState,
  fix: GeoPoint,
  /** 휴대폰이 알려 준 속도(m/s) — 도플러로 재서 빌딩 반사에 거의 안 흔들린다. 모르면 null. */
  speedMps: number | null = null,
): { state: GpsFilterState; point: GeoPoint | null; reason: GpsFilterReason } {
  const acc = fix.acc;
  if (acc != null && (!Number.isFinite(acc) || acc < 0)) return { state, point: null, reason: "inaccurate" };

  // ① 출발 전 — 정확한 첫 좌표를 기다린다.
  if (!state.kf) {
    const waitSince = state.waitSince ?? fix.t;
    const usable = acc == null || acc <= GPS_FILTER.MAX_ACC_M;
    const best = usable && (!state.best || (acc ?? 0) < (state.best.acc ?? 0)) ? fix : state.best;
    const goodEnough = acc == null || acc <= GPS_FILTER.START_ACC_M;
    const waitedOut = fix.t - waitSince >= GPS_FILTER.START_WAIT_MS && best;
    const chosen = goodEnough ? fix : waitedOut ? best : null;
    if (!chosen) return { state: { ...state, waitSince, best }, point: null, reason: "warming" };
    const kf = startAt({ ...chosen, t: fix.t });
    return { state: { kf, waitSince: null, best: null, pending: [], lastRaw: fix }, point: out(kf, chosen.acc), reason: "start" };
  }

  const kf = state.kf;
  if (fix.t <= kf.t) return { state, point: null, reason: "stale" };
  if (acc != null && acc > GPS_FILTER.MAX_ACC_M) return { state, point: null, reason: "inaccurate" };

  // ② 튄 점 — 지금 위치에서 사람 속도로 못 가는 곳.
  const dt = (fix.t - kf.t) / 1000;
  const d = haversineMeters({ lat: kf.lat, lng: kf.lng, t: kf.t }, fix);
  const reach = GPS_FILTER.MAX_SPEED_MPS * dt + Math.sqrt(kf.varM2) + (acc ?? 0);
  if (d > reach) {
    const pending = [...state.pending, fix];
    const span = fix.t - pending[0].t;
    if (pending.length >= GPS_FILTER.JUMP_CONFIRM && span >= GPS_FILTER.JUMP_CONFIRM_MS && consistent(pending)) {
      const moved = startAt(fix);
      return { state: { ...state, kf: moved, pending: [], lastRaw: fix }, point: { ...out(moved, acc), breakBefore: true }, reason: "relocated" };
    }
    // 서로 말이 안 되면 오래된 후보부터 버린다(튄 점 두 개가 섞여도 다음 셋으로 다시 본다).
    return { state: { ...state, pending: consistent(pending) ? pending : pending.slice(-1) }, point: null, reason: "jump" };
  }

  // ③ 칼만 필터 — 위치 분산이 시간만큼 커졌다가, 정확도만큼 가중해 새 좌표 쪽으로 옮긴다.
  const varM2 = kf.varM2 + dt * GPS_FILTER.PROCESS_MPS ** 2;
  let measVar = (acc ?? GPS_FILTER.START_ACC_M) ** 2;
  // 좌표가 휴대폰이 잰 속도보다 훨씬 빨리 옮겨 가면 반사로 끌려가는 중 — 그만큼 덜 믿는다.
  // 비교는 바로 앞 '받은' 좌표와 한다. 거른 위치와 비교하면, 거른 위치가 뒤처질수록 더 의심해
  // 점점 더 뒤처지는 악순환이 생겼다(시험에서 거리 -86%).
  // 멈춰 있다고(속도 0) 하면 떠도는 좌표는 거의 무시한다(제자리 흔들림이 선·거리에 안 들어가게).
  const known = speedMps != null && Number.isFinite(speedMps) && speedMps >= 0;
  if (known && state.lastRaw && fix.t > state.lastRaw.t) {
    const rawDt = (fix.t - state.lastRaw.t) / 1000;
    const excessM = Math.max(0, haversineMeters(state.lastRaw, fix) - (speedMps + GPS_FILTER.SPEED_SLACK_MPS) * rawDt);
    measVar += (excessM * GPS_FILTER.SPEED_DISTRUST) ** 2;
  }
  if (known && speedMps < GPS_FILTER.STILL_MPS) measVar *= 25;
  const k = varM2 / (varM2 + measVar);
  // 경도 차는 위도에 따라 길이가 달라도 같은 비율로 옮기면 되므로 도 단위 그대로 계산한다.
  let step = k;
  // 잰 속도를 알면, 한 번에 (속도 + 여유)·시간 + 2m 보다 멀리는 옮기지 않는다 — 옆으로 끌려가는 것을 늦춘다.
  if (known) {
    const maxM = (speedMps + GPS_FILTER.SPEED_SLACK_MPS) * dt + 2;
    if (k * d > maxM && d > 0) step = maxM / d;
  }
  const lat = kf.lat + step * (fix.lat - kf.lat);
  const lng = kf.lng + step * (fix.lng - kf.lng);
  const next: Kalman = { lat, lng, varM2: (1 - k) * varM2, t: fix.t };
  return { state: { ...state, kf: next, pending: [], lastRaw: fix }, point: out(next, acc), reason: "ok" };
}

/**
 * 카메라 보행 추정.
 * - 다리까지 보이면: 몸통 크기 대비 좌우 다리의 교대 움직임(legs).
 * - 다리가 가려지면(런닝머신 계기판 앞): 어깨 높이의 흔들림(upper, 2026-12-22).
 *   걷거나 뛰면 한 걸음마다 상체가 한 번 오르내린다. 어깨 너비로 나눠 거리 차이를 없애고,
 *   천천히 움직이는 기준선을 빼서 자세·각도 변화는 걸음으로 세지 않는다.
 */
export type GaitPoint = { x: number; y: number; visibility?: number };
export type GaitQuality = "ready" | "no-body" | "out-of-frame" | "uncertain";
export type GaitMode = "legs" | "upper";
export type GaitObservation = { quality: GaitQuality; signal: number | null; mode?: GaitMode };
const REQUIRED = [11, 12, 23, 24, 25, 26, 27, 28];
const SHOULDERS = [11, 12];
/** 상체 흔들림 — 기준선(느린 평균) 반감기, 걸음으로 볼 최소 흔들림(어깨 너비 대비). */
const UPPER_BASE_HALF_MS = 600;
const UPPER_MIN = 0.025;
export const GAIT_STOP_MS = 1_600;
// 10Hz 분석에서 빠른 걸음 간격이 200/300ms로 나뉘는 경우도 허용한다.
const MIN_STEP_MS = 180;
const MAX_STEP_MS = 1_200;
const SWING_MIN = 0.07;

const finite = (p: GaitPoint | undefined): p is GaitPoint =>
  !!p && Number.isFinite(p.x) && Number.isFinite(p.y);
const inFrame = (p: GaitPoint) => p.x >= 0.02 && p.x <= 0.98 && p.y >= 0.02 && p.y <= 0.98;
const visible = (p: GaitPoint) => Number.isFinite(p.visibility) && p.visibility! >= 0.6;

export function observeGait(pose: GaitPoint[] | undefined): GaitObservation {
  if (!pose?.length) return { quality: "no-body", signal: null };
  const legs = observeLegs(pose);
  if (legs.quality === "ready") return legs;
  return observeUpper(pose) ?? legs;
}

/** 다리가 안 보일 때 — 어깨가 보이면 어깨 높이(어깨 너비 대비)를 그대로 넘기고, 흔들림은 feedGait 가 기준선을 빼서 본다. */
function observeUpper(pose: GaitPoint[]): GaitObservation | null {
  const [l, r] = SHOULDERS.map((i) => pose[i]);
  if (!finite(l) || !finite(r)) return null;
  if (!inFrame(l) || !inFrame(r)) return { quality: "out-of-frame", signal: null };
  if (!visible(l) || !visible(r)) return null;
  const width = Math.hypot(l.x - r.x, l.y - r.y);
  if (width < 0.06) return { quality: "uncertain", signal: null };
  return { quality: "ready", signal: (l.y + r.y) / 2 / width, mode: "upper" };
}

function observeLegs(pose: GaitPoint[]): GaitObservation {
  if (
    REQUIRED.some(
      (i) =>
        !pose[i] || !Number.isFinite(pose[i].x) || !Number.isFinite(pose[i].y)
    )
  ) {
    return { quality: "uncertain", signal: null };
  }
  if (
    REQUIRED.some(
      (i) =>
        pose[i].x < 0.02 ||
        pose[i].x > 0.98 ||
        pose[i].y < 0.02 ||
        pose[i].y > 0.98
    )
  ) {
    return { quality: "out-of-frame", signal: null };
  }
  if (
    REQUIRED.some(
      (i) => !Number.isFinite(pose[i].visibility) || pose[i].visibility! < 0.6
    )
  ) {
    return { quality: "uncertain", signal: null };
  }
  const shoulderY = (pose[11].y + pose[12].y) / 2;
  const hipY = (pose[23].y + pose[24].y) / 2;
  const torso = hipY - shoulderY;
  if (torso < 0.08 || Math.min(pose[25].y, pose[26].y) < hipY) {
    return { quality: "uncertain", signal: null };
  }
  // 공통 상하 이동은 상쇄하고, 무릎·발목으로 좌우 다리의 교대 움직임을 본다.
  const left = pose[23].y - (pose[25].y + pose[27].y) / 2;
  const right = pose[24].y - (pose[26].y + pose[28].y) / 2;
  return { quality: "ready", signal: (left - right) / torso, mode: "legs" };
}

export type GaitState = {
  sampleAt: number | null;
  validAt: number | null;
  smooth: number | null;
  side: -1 | 0 | 1;
  lastStepAt: number | null;
  candidateAt: number | null;
  candidateSteps: number;
  segmentAt: number | null;
  lastInterval: number;
  doneMs: number;
  steps: number;
  intervals: number[];
  quality: GaitQuality;
  mode: GaitMode | null;
  /** 상체 모드 기준선(어깨 높이의 느린 평균). */
  base: number | null;
};

export function initialGait(): GaitState {
  return {
    sampleAt: null,
    validAt: null,
    smooth: null,
    side: 0,
    lastStepAt: null,
    candidateAt: null,
    candidateSteps: 0,
    segmentAt: null,
    lastInterval: 0,
    doneMs: 0,
    steps: 0,
    intervals: [],
    quality: "no-body",
    mode: null,
    base: null,
  };
}

function closeSegment(s: GaitState): GaitState {
  return {
    ...s,
    doneMs:
      s.doneMs +
      (s.segmentAt != null && s.lastStepAt != null
        ? s.lastStepAt - s.segmentAt
        : 0),
    segmentAt: null,
    candidateAt: null,
    candidateSteps: 0,
    lastStepAt: null,
    intervals: [],
    side: 0,
    smooth: null,
  };
}

export function feedGait(
  s: GaitState,
  t: number,
  observation: GaitObservation
): GaitState {
  if (!Number.isFinite(t) || (s.sampleAt != null && t <= s.sampleAt)) return s;
  let next = s;
  if (
    (s.validAt != null && t - s.validAt > 500) ||
    (s.lastStepAt != null && t - s.lastStepAt > GAIT_STOP_MS)
  ) {
    next = closeSegment(s);
  }
  next = { ...next, sampleAt: t, quality: observation.quality };
  if (
    observation.signal == null ||
    !Number.isFinite(observation.signal) ||
    observation.quality !== "ready"
  ) {
    // 몸을 놓친 전후 좌표 차이를 걸음으로 세지 않는다.
    return { ...closeSegment(next), validAt: null, base: null };
  }
  const mode = observation.mode ?? "legs";
  if (next.mode !== mode) {
    // 다리 ↔ 상체로 바뀌면 신호 크기가 달라 이어서 세지 않는다.
    next = { ...closeSegment(next), mode, base: null };
  }
  const dt = s.sampleAt == null ? 0 : t - s.sampleAt;
  let raw = observation.signal;
  if (mode === "upper") {
    const base =
      next.base == null
        ? raw
        : next.base + (1 - Math.pow(0.5, dt / UPPER_BASE_HALF_MS)) * (raw - next.base);
    next = { ...next, base };
    raw -= base;
  }
  const alpha = 1 - Math.pow(0.5, dt / 35);
  const value = next.smooth == null ? raw : next.smooth + alpha * (raw - next.smooth);
  next = { ...next, smooth: value, validAt: t };
  const min = mode === "upper" ? UPPER_MIN : SWING_MIN;
  const side = value > min ? 1 : value < -min ? -1 : 0;
  if (!side || side === next.side) return next;
  // 상체는 한 걸음에 한 번 오르내리므로 내려갈 때(+1)만 한 걸음으로 센다.
  if (mode === "upper" && side === -1) return { ...next, side };
  const interval = next.lastStepAt == null ? Infinity : t - next.lastStepAt;
  if (interval < MIN_STEP_MS) return next;
  if (interval > MAX_STEP_MS) {
    next = closeSegment(next);
    return {
      ...next,
      smooth: value,
      side,
      candidateAt: t,
      candidateSteps: 1,
      lastStepAt: t,
    };
  }
  next = {
    ...next,
    side,
    lastStepAt: t,
    lastInterval: interval,
    intervals: [...next.intervals, interval].slice(-6),
  };
  if (next.segmentAt != null) return { ...next, steps: next.steps + 1 };
  next.candidateSteps += 1;
  if (next.candidateSteps >= 3) {
    next.segmentAt = next.candidateAt;
    next.steps += next.candidateSteps;
  }
  return next;
}

export function gaitSnapshot(s: GaitState, now: number) {
  const active =
    s.segmentAt != null &&
    s.lastStepAt != null &&
    now - s.lastStepAt <= GAIT_STOP_MS &&
    s.validAt != null &&
    now - s.validAt <= 500 &&
    s.quality === "ready";
  const seconds =
    (s.doneMs +
      (s.segmentAt != null && s.lastStepAt != null
        ? s.lastStepAt - s.segmentAt
        : 0)) /
    1000;
  const cadence =
    active && s.intervals.length
      ? Math.round(
          60_000 / (s.intervals.reduce((a, b) => a + b, 0) / s.intervals.length)
        )
      : 0;
  // 걷기/뛰기 표시는 최근 걸음 박자에 따른 추정이며 정확한 보행 분류가 아니다.
  return {
    seconds,
    steps: s.steps,
    cadence,
    active,
    movement: active
      ? cadence >= 140
        ? ("running" as const)
        : ("walking" as const)
      : ("stopped" as const),
    quality:
      s.validAt != null && now - s.validAt > 500
        ? ("uncertain" as const)
        : s.quality,
  };
}

export function gaitHint(quality: GaitQuality): string {
  return quality === "no-body"
    ? "카메라에 상체가 잘 보이도록 휴대폰을 세워 주세요"
    : quality === "out-of-frame"
    ? "어깨가 화면 안에 들어오도록 휴대폰 위치를 맞춰 주세요"
    : quality === "uncertain"
    ? "상체가 잘 보이지 않아요 · 밝기와 카메라 위치를 확인해 주세요"
    : "인식됨 · 걷거나 뛰어 주세요";
}


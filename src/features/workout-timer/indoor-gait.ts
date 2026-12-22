/** 카메라 보행 추정. 머리 움직임 대신 몸통 크기 대비 좌우 다리의 교대 움직임을 센다. */
export type GaitPoint = { x: number; y: number; visibility?: number };
export type GaitQuality = "ready" | "no-body" | "out-of-frame" | "uncertain";
export type GaitObservation = { quality: GaitQuality; signal: number | null };
const REQUIRED = [11, 12, 23, 24, 25, 26, 27, 28];
export const GAIT_STOP_MS = 1_600;
// 10Hz 분석에서 빠른 걸음 간격이 200/300ms로 나뉘는 경우도 허용한다.
const MIN_STEP_MS = 180;
const MAX_STEP_MS = 1_200;
const SWING_MIN = 0.07;

export function observeGait(pose: GaitPoint[] | undefined): GaitObservation {
  if (!pose?.length) return { quality: "no-body", signal: null };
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
  return { quality: "ready", signal: (left - right) / torso };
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
    return { ...closeSegment(next), validAt: null };
  }
  const dt = s.sampleAt == null ? 0 : t - s.sampleAt;
  const alpha = 1 - Math.pow(0.5, dt / 35);
  const value =
    next.smooth == null
      ? observation.signal
      : next.smooth + alpha * (observation.signal - next.smooth);
  next = { ...next, smooth: value, validAt: t };
  const side = value > SWING_MIN ? 1 : value < -SWING_MIN ? -1 : 0;
  if (!side || side === next.side) return next;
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
    ? "카메라에 몸이 잘 보이도록 휴대폰을 세워 주세요"
    : quality === "out-of-frame"
    ? "몸이 화면 안에 들어오도록 휴대폰 위치를 맞춰 주세요"
    : quality === "uncertain"
    ? "몸이 잘 보이지 않아요 · 밝기와 카메라 위치를 확인해 주세요"
    : "몸 인식됨 · 제자리에서 걷거나 뛰어 주세요";
}

/**
 * 카메라에 몸이 어디까지 보이는지(2026-12-22) — 위치 맞추기 화면 안내용.
 * 런닝머신 앞에 휴대폰을 두면 계기판 때문에 상체만 보이는 일이 많다. 지금 판정은 다리가 보여야
 * 시간이 쌓이므로, 그때는 '상체만 보여요'라고 분명히 알려 준다.
 */
export type FrameView = "full" | "upper" | "none";
export function frameView(pose: GaitPoint[] | undefined): FrameView {
  const seen = (i: number) => {
    const p = pose?.[i];
    return (
      !!p &&
      Number.isFinite(p.x) &&
      Number.isFinite(p.y) &&
      p.x >= 0.02 &&
      p.x <= 0.98 &&
      p.y >= 0.02 &&
      p.y <= 0.98 &&
      (p.visibility ?? 0) >= 0.6
    );
  };
  if (!seen(11) || !seen(12)) return "none";
  return [23, 24, 25, 26, 27, 28].every(seen) ? "full" : "upper";
}

/**
 * 운동 모드 실내 런닝 — 걸음 박자로 '뛰는 시간'을 재는 판정기(2026-12-17 개편).
 *
 * 예전(indoor-run-progress.ts 의 isRunningNow)은 코끝 위아래 흔들림의 **크기**만 봐서
 *  - 카메라에서 멀리 서면 뛰어도 '멈춤', 가까우면 고개만 끄덕여도 '달림',
 *  - 말하기·고개 돌리기도 시간이 찼고,
 *  - 얼굴을 한 순간 놓치면 바로 멈춰 스톱워치보다 덜 찼다.
 *
 * 이제는
 *  1) 코끝 높이를 **얼굴 크기(이마~턱)로 나눠** 카메라 거리와 상관없게 하고,
 *  2) 오르내림 한 번 = 한 걸음으로 **걸음을 세어**, 걸음 사이가 0.22~0.52초(분당 115~272걸음)일 때만
 *     달리는 걸음으로 친다(걷기·끄덕임·말하기는 박자가 느리거나 흔들림이 작다),
 *  3) 달리는 걸음이 **3번 이어지면 그 첫 걸음부터** 달림, **1.5초 넘게** 달리는 걸음이 없으면 멈춤으로 본다.
 *
 * 순수 함수(상태를 받아 새 상태를 돌려줌) — 화면(indoor-run-panel)과 시험(가짜 움직임 기록)이 같은 코드를 쓴다.
 */

/** 오르내림으로 칠 최소 높이 차(얼굴 크기 대비). 제자리 달리기 ≈0.2~0.4, 제자리 걷기·말하기 ≈0.02~0.08. */
export const BOUNCE_MIN = 0.1;
/** 달리는 걸음 간격(ms) — 분당 272걸음 ~ 115걸음(카메라 장면 간격만큼 흔들려도 놓치지 않게 위쪽은 넉넉히). */
export const STEP_MIN_MS = 220;
export const STEP_MAX_MS = 520;
/** 이만큼 달리는 걸음이 이어져야 '달림'으로 본다(그 첫 걸음부터 시간을 센다). */
export const START_STEPS = 3;
/** 마지막 달리는 걸음 뒤 이 시간이 지나면 멈춤. */
export const STOP_GAP_MS = 1_500;
/** 흔들림 잡음 줄이기(지수 평균 계수). */
const SMOOTH = 0.5;

export type RunDetectState = {
  /** 마지막으로 본 (얼굴 크기로 나눈) 코끝 높이 — 평활값. */
  smooth: number | null;
  /** 지금 찾는 극값 방향. */
  dir: "up" | "down";
  extremeV: number;
  extremeT: number;
  /** 마지막 걸음(오르내림 꼭대기) 시각. */
  lastStepAt: number | null;
  /** 지금 이어지는 달리는 걸음 줄 — 첫 걸음 시각과 걸음 수. */
  streakStart: number | null;
  streakSteps: number;
  /** 달리는 중이면 이번 구간 시작 시각. */
  segStart: number | null;
  /** 이번 구간 마지막 달리는 걸음 시각과 그 걸음 간격. */
  lastRunStepAt: number | null;
  lastInterval: number;
  /** 끝난 구간들의 합(ms)과 센 걸음. */
  doneMs: number;
  steps: number;
  /** 최근 걸음 간격들(분당 걸음 표시용). */
  intervals: number[];
};

export function initialRunDetect(): RunDetectState {
  return {
    smooth: null,
    dir: "up",
    extremeV: 0,
    extremeT: 0,
    lastStepAt: null,
    streakStart: null,
    streakSteps: 0,
    segStart: null,
    lastRunStepAt: null,
    lastInterval: 0,
    doneMs: 0,
    steps: 0,
    intervals: [],
  };
}

/** 얼굴 랜드마크(0..1 화면 좌표)에서 코끝 높이를 얼굴 크기로 나눈 값. 얼굴이 너무 작거나 없으면 null. */
export function normalizedNose(
  nose: { y: number } | undefined,
  forehead: { y: number } | undefined,
  chin: { y: number } | undefined,
): number | null {
  if (!nose || !forehead || !chin) return null;
  const faceH = Math.abs(chin.y - forehead.y);
  if (!(faceH > 0.02)) return null;
  return nose.y / faceH;
}

function isRunStep(interval: number): boolean {
  return interval >= STEP_MIN_MS && interval <= STEP_MAX_MS;
}

function onStep(s: RunDetectState, t: number): RunDetectState {
  const prev = s.lastStepAt;
  const interval = prev == null ? Infinity : t - prev;
  const next: RunDetectState = { ...s, lastStepAt: t };
  if (!isRunStep(interval)) {
    // 박자가 끊긴 걸음 — 새 줄의 첫 걸음 후보로 둔다.
    next.streakStart = t;
    next.streakSteps = 1;
    return next;
  }
  next.intervals = [...s.intervals, interval].slice(-6);
  if (s.segStart != null) {
    // 달리는 중 — 구간을 이 걸음까지 늘린다.
    next.lastRunStepAt = t;
    next.lastInterval = interval;
    next.steps = s.steps + 1;
    return next;
  }
  next.streakStart = s.streakStart ?? prev;
  next.streakSteps = s.streakSteps + 1;
  if (next.streakSteps >= START_STEPS && next.streakStart != null) {
    // 이어진 걸음이 충분 — 그 첫 걸음부터 달린 것으로(늦게 붙어 덜 차던 문제).
    next.segStart = next.streakStart;
    next.lastRunStepAt = t;
    next.lastInterval = interval;
    next.steps = s.steps + next.streakSteps;
    next.streakStart = null;
    next.streakSteps = 0;
  }
  return next;
}

/** 구간이 끝났으면 닫는다 — 마지막 걸음 + 그 걸음 간격까지가 뛴 시간. */
function closeIfStopped(s: RunDetectState, now: number): RunDetectState {
  if (s.segStart == null || s.lastRunStepAt == null) return s;
  if (now - s.lastRunStepAt <= STOP_GAP_MS) return s;
  return {
    ...s,
    doneMs: s.doneMs + (s.lastRunStepAt + s.lastInterval - s.segStart),
    segStart: null,
    lastRunStepAt: null,
    streakStart: null,
    streakSteps: 0,
  };
}

/**
 * 카메라 한 장면. `nose` 는 normalizedNose 값(얼굴을 못 찾았으면 null).
 * 얼굴이 없으면 걸음이 안 생기므로, 1.5초가 지나면 저절로 멈춤이 된다.
 */
export function feedRunDetect(s: RunDetectState, t: number, nose: number | null): RunDetectState {
  let next = closeIfStopped(s, t);
  if (nose == null) return { ...next, smooth: null };
  const v = next.smooth == null ? nose : next.smooth + SMOOTH * (nose - next.smooth);
  if (next.smooth == null) return { ...next, smooth: v, dir: "up", extremeV: v, extremeT: t };
  next = { ...next, smooth: v };
  if (next.dir === "up") {
    if (v > next.extremeV) return { ...next, extremeV: v, extremeT: t };
    if (next.extremeV - v >= BOUNCE_MIN) {
      // 꼭대기를 지났다 — 한 걸음.
      const stepAt = next.extremeT;
      return { ...onStep(next, stepAt), dir: "down", extremeV: v, extremeT: t };
    }
    return next;
  }
  if (v < next.extremeV) return { ...next, extremeV: v, extremeT: t };
  if (v - next.extremeV >= BOUNCE_MIN) return { ...next, dir: "up", extremeV: v, extremeT: t };
  return next;
}

/** 지금 달리는 중인지(화면 '달리는 중' 표시). */
export function isRunningDetect(s: RunDetectState, now: number): boolean {
  return s.segStart != null && s.lastRunStepAt != null && now - s.lastRunStepAt <= STOP_GAP_MS;
}

/** 지금까지 뛴 시간(초). 진행 중 구간은 마지막 걸음까지만 — 멈출 때 숫자가 뒤로 가지 않게. */
export function runSecondsDetect(s: RunDetectState, now: number): number {
  const closed = closeIfStopped(s, now);
  const live =
    closed.segStart != null && closed.lastRunStepAt != null
      ? closed.lastRunStepAt + closed.lastInterval - closed.segStart
      : 0;
  return (closed.doneMs + live) / 1000;
}

/** 분당 걸음(최근 걸음 간격 평균). 달리는 중이 아니면 0. */
export function cadenceDetect(s: RunDetectState, now: number): number {
  if (!isRunningDetect(s, now) || s.intervals.length === 0) return 0;
  const avg = s.intervals.reduce((a, b) => a + b, 0) / s.intervals.length;
  return Math.round(60_000 / avg);
}

/** 걸음으로 환산한 대략 거리(m) — 화면에만 '약'으로 보인다(기록 거리엔 넣지 않음, 사용자 결정 2026-12-17). */
export function approxMetersFromSteps(steps: number, heightCm: number | null | undefined): number {
  const h = heightCm != null && heightCm >= 120 && heightCm <= 220 ? heightCm : 170;
  // 제자리 달리기를 실제 달리기로 옮겨 본 보폭 ≈ 키 × 0.5.
  return Math.round(Math.max(0, steps) * h * 0.005);
}

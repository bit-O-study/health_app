export type TreadmillSettings = {
  speedKmh: number;
  incline: number;
  minutes: number;
};
export type IndoorRunResult = {
  runSec: number;
  steps: number | null;
  startedAt: string;
  endedAt: string;
  distanceM: number;
  avgKmh: number | null;
  incline: number | null;
  tracking: "camera" | "manual";
};

/** 런닝 경사 범위(정수 0~15%)와 운동 항목 시간 상한(300분)에 맞춘 검증. */
export function treadmillError(v: TreadmillSettings): string | null {
  if (
    !Number.isFinite(v.incline) ||
    !Number.isInteger(v.incline) ||
    v.incline < 0 ||
    v.incline > 15
  )
    return "높이(경사도)는 0~15% 사이의 정수로 입력해 주세요.";
  if (!Number.isFinite(v.speedKmh) || v.speedKmh <= 0 || v.speedKmh > 30)
    return "속도는 0보다 크고 30km/h 이하로 입력해 주세요.";
  if (!Number.isFinite(v.minutes) || v.minutes < 1 || v.minutes > 300)
    return "시간은 1~300분 사이로 입력해 주세요.";
  return null;
}

export function treadmillResult(
  v: TreadmillSettings,
  endedMs = Date.now()
): IndoorRunResult {
  const error = treadmillError(v);
  if (error) throw new Error(error);
  const runSec = Math.round(v.minutes * 60);
  return {
    runSec,
    steps: null,
    startedAt: new Date(endedMs - runSec * 1000).toISOString(),
    endedAt: new Date(endedMs).toISOString(),
    distanceM: Math.round((v.speedKmh * runSec) / 3.6),
    avgKmh: v.speedKmh,
    incline: v.incline,
    tracking: "manual",
  };
}

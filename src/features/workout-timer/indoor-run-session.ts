/**
 * 런닝머신 기록 계산(2026-12-29) — 센서 없이 사용자가 맞춘 속도·경사 × 실제 흐른 시간.
 * 속도를 바꾸면 그때까지는 예전 값으로, 그 뒤는 새 값으로 쌓는다. 화면과 시험이 같은 함수를 쓴다.
 */
import { cardioDoneKcal } from "@/features/routine/burn";

export type SceneryKey = "sunset" | "snow" | "spring" | "night";
export type RunTotals = { sec: number; distanceM: number; kcal: number; inclineSec: number };
export type RunSettings = { speedKmh: number; incline: number };
export type SettingKind = "speed" | "incline";

export type IndoorRunResult = {
  clientSessionId: string;
  runSec: number;
  startedAt: string;
  endedAt: string;
  distanceM: number;
  /** 거리 ÷ 시간(소수 1자리). 시간이 0이면 null. */
  avgKmh: number | null;
  /** 시간 가중 평균 경사(소수 1자리). */
  incline: number;
  caloriesKcal: number;
};

export const EMPTY_TOTALS: RunTotals = { sec: 0, distanceM: 0, kcal: 0, inclineSec: 0 };

export const SETTING_RANGE: Record<SettingKind, { min: number; max: number; step: number }> = {
  speed: { min: 1, max: 20, step: 0.5 },
  incline: { min: 0, max: 15, step: 0.5 },
};

export const SCENERY_ORDER: readonly SceneryKey[] = ["sunset", "snow", "spring", "night"];
export const SCENERY_NAME: Record<SceneryKey, string> = {
  sunset: "노을 호숫가",
  snow: "눈 내리는 숲",
  spring: "벚꽃 강변",
  night: "달밤 호수",
};

const round1 = (v: number) => Math.round(v * 10) / 10;

/** 소모 kcal — 저장·캘린더와 같은 규칙(burn.ts). */
export function kcalForSegment(s: RunSettings, dtSec: number, weightKg: number): number {
  return cardioDoneKcal(weightKg, {
    item_id: "running",
    duration_min: dtSec / 60,
    speed: s.speedKmh,
    incline: s.incline,
  });
}

/** 흐른 시간만큼 더한다. 시계가 거꾸로 가면(기기 시각 변경) 더하지 않는다. */
export function addRunTime(t: RunTotals, s: RunSettings, dtSec: number, weightKg: number): RunTotals {
  if (!(dtSec > 0) || !Number.isFinite(dtSec)) return t;
  return {
    sec: t.sec + dtSec,
    distanceM: t.distanceM + (s.speedKmh / 3.6) * dtSec,
    kcal: t.kcal + kcalForSegment(s, dtSec, weightKg),
    inclineSec: t.inclineSec + s.incline * dtSec,
  };
}

export const NOTICE_GAP_SEC = 60;
export const ABANDON_GAP_SEC = 2 * 60 * 60;

/**
 * 화면이 꺼져 있던 시간 — 런닝머신은 계속 돌고 있으니 세되, 1분부터는 알리고(빼기 가능),
 * 2시간을 넘으면 켜 두고 잊은 것으로 보고 세지 않는다.
 */
export function hiddenGap(dtSec: number): "count" | "notice" | "abandon" {
  if (dtSec > ABANDON_GAP_SEC) return "abandon";
  return dtSec >= NOTICE_GAP_SEC ? "notice" : "count";
}

/** 1km 페이스 — 6'40". */
export function paceLabel(secPerKm: number | null): string {
  if (secPerKm == null || !Number.isFinite(secPerKm) || secPerKm <= 0) return "-";
  const t = Math.round(secPerKm);
  return `${Math.floor(t / 60)}'${String(t % 60).padStart(2, "0")}"`;
}

/** 1km 마다 다음 풍경, 네 곳을 돌면 처음으로. */
export function sceneryForDistance(distanceM: number): SceneryKey {
  const km = Math.max(0, Math.floor((Number.isFinite(distanceM) ? distanceM : 0) / 1000));
  return SCENERY_ORDER[km % SCENERY_ORDER.length];
}

/** 달린 거리 표시 — 아직 못 채운 거리를 반올림해 보여 주지 않는다. */
export function kmLabel(distanceM: number): string {
  return (Math.floor(Math.max(0, distanceM) / 10) / 100).toFixed(2);
}

export function clampSetting(kind: SettingKind, v: number): number {
  const { min, max } = SETTING_RANGE[kind];
  return round1(Math.max(min, Math.min(max, Number.isFinite(v) ? v : min)));
}

/** 직접 입력 — 0.1 단위, 쉼표도 소수점으로 받는다. */
export function parseSetting(kind: SettingKind, text: string): { value: number } | { error: string } {
  const t = text.trim();
  if (!/^\d{1,2}([.,]\d)?$/.test(t)) return { error: "숫자로 넣어 주세요 (예: 8.5)" };
  const value = Number(t.replace(",", "."));
  const { min, max } = SETTING_RANGE[kind];
  if (value < min || value > max) return { error: `${min}부터 ${max}까지 넣을 수 있어요` };
  return { value };
}

export function averageIncline(t: RunTotals): number {
  return t.sec > 0 ? round1(t.inclineSec / t.sec) : 0;
}

/** 끝낸 순간의 결과. 끝 시각은 시작 + 달린 시간이라 쉰 시간이 섞이지 않는다. */
export function runResult(t: RunTotals, startedMs: number, clientSessionId: string): IndoorRunResult {
  const runSec = Math.round(t.sec);
  return {
    clientSessionId,
    runSec,
    startedAt: new Date(startedMs).toISOString(),
    endedAt: new Date(startedMs + Math.max(1, runSec) * 1000).toISOString(),
    distanceM: Math.round(t.distanceM),
    avgKmh: t.sec > 0 ? round1((t.distanceM / t.sec) * 3.6) : null,
    incline: averageIncline(t),
    caloriesKcal: Math.round(t.kcal),
  };
}

/* ── 이어하기 — 새로고침·앱 재시작 뒤 멈춘 상태로 되살린다 ── */
export const INDOOR_CHECKPOINT_KEY = "heltch.workout.indoorRun.v1";

export type IndoorCheckpoint = {
  version: 1;
  rowId: string;
  forDate: string;
  clientSessionId: string;
  startedMs: number;
  totals: RunTotals;
  settings: RunSettings;
  /** 아직 '빼기'로 되돌릴 수 있는, 화면이 꺼져 있던 동안의 몫. */
  gap?: RunTotals | null;
};

const nonNegative = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;

/** 같은 운동·같은 날의 온전한 값만 받는다. */
export function parseIndoorCheckpoint(raw: string | null, rowId: string, forDate: string): IndoorCheckpoint | null {
  if (!raw) return null;
  try {
    const c = JSON.parse(raw) as Partial<IndoorCheckpoint> | null;
    if (!c || c.version !== 1 || c.rowId !== rowId || c.forDate !== forDate) return null;
    if (typeof c.clientSessionId !== "string" || !nonNegative(c.startedMs)) return null;
    const { totals: t, settings: s } = c;
    if (!t || !s || ![t.sec, t.distanceM, t.kcal, t.inclineSec, s.speedKmh, s.incline].every(nonNegative)) return null;
    if (t.sec <= 0) return null;
    const g = c.gap;
    const gapOk = !!g && [g.sec, g.distanceM, g.kcal, g.inclineSec].every(nonNegative) && g.sec <= t.sec;
    return {
      ...(c as IndoorCheckpoint),
      gap: gapOk ? g : null,
      settings: { speedKmh: clampSetting("speed", s.speedKmh), incline: clampSetting("incline", s.incline) },
    };
  } catch {
    return null;
  }
}

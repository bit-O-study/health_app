/** 운동 모드 속 런닝머신 — 목표 시간·진행률·시간 글자(쌓는 계산은 indoor-run-session.ts). */

/** 루틴에 시간이 없을 때 기본 목표(분). */
export const DEFAULT_RUN_MIN = 10;

export function isIndoorRunItem(item: { kind: string; itemId?: string | null } | null | undefined): boolean {
  return !!item && (item.kind === "warmup" || item.kind === "cooldown") && item.itemId === "running";
}

export function targetSeconds(durationMin: number | null | undefined): number {
  const min = durationMin != null && durationMin > 0 ? durationMin : DEFAULT_RUN_MIN;
  return Math.round(min * 60);
}

export function runProgress(runSec: number, targetSec: number): number {
  if (!(targetSec > 0)) return 0;
  return Math.max(0, Math.min(1, runSec / targetSec));
}

/** 6:12 처럼 — 분:초. */
export function clockLabel(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** '6분 12초' — 결과 카드 한 줄(2026-12-17). */
export function recordedLabel(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m === 0) return `${r}초`;
  return r === 0 ? `${m}분` : `${m}분 ${r}초`;
}

/** 뛴 시간 → 운동 기록의 분(1분 미만도 1분). 런닝 기록(run_sessions)은 60초 이상만. */
export function recordedMinutes(sec: number): number {
  return Math.max(1, Math.round(Math.max(0, sec) / 60));
}

export const MIN_RUN_RECORD_SEC = 60;

/**
 * 운동 모드 속 실내 런닝(2026-12-15) — 런닝 차례에 카메라로 제자리 달리기를 보고,
 * **실제로 뛰는 동안만** 루틴에 적힌 시간이 찬다. 다 차면 그 항목을 완료한다.
 *
 * 달리기 판정은 예전 실내 런닝과 같다: 얼굴(코끝)의 위아래 흔들림 → 강도(runIntensityFromBounce).
 * 3D 게임·캐릭터는 쓰지 않는다(사용자 결정 — 가볍게, 튕김 위험 줄이기).
 */

/** 이 강도(0..1) 이상이면 '뛰는 중'. 가만히 서 있으면 ≈0, 가볍게 뛰어도 0.2 를 넘는다. */
export const RUNNING_INTENSITY_MIN = 0.15;
/** 얼굴을 이 시간 넘게 못 보면 멈춘 것으로 본다(카메라 밖으로 나감). */
export const FACE_MAX_AGE_MS = 1_000;
/** 한 번에 더하는 최대 시간 — 화면이 잠깐 멈췄다 돌아와도 시간이 한꺼번에 뛰지 않게. */
const MAX_STEP_MS = 2_000;
/** 루틴에 시간이 없을 때 기본 목표(분). */
export const DEFAULT_RUN_MIN = 10;

export function isIndoorRunItem(item: { kind: string; itemId?: string | null } | null | undefined): boolean {
  return !!item && (item.kind === "warmup" || item.kind === "cooldown") && item.itemId === "running";
}

export function isRunningNow(intensity: number, lastFaceAt: number, now: number): boolean {
  return lastFaceAt > 0 && now - lastFaceAt <= FACE_MAX_AGE_MS && intensity >= RUNNING_INTENSITY_MIN;
}

/** 뛰는 중이면 지난 확인 뒤 흐른 시간만큼 더한다. */
export function accrueRunSeconds(runSec: number, running: boolean, dtMs: number): number {
  if (!running || !(dtMs > 0)) return runSec;
  return runSec + Math.min(dtMs, MAX_STEP_MS) / 1000;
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

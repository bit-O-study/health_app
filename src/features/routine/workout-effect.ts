/**
 * 운동 완료 연출용 — 오늘 끝낸 운동을 부위별 점수로 나눈다(2026-12-02).
 *
 * 점수 산식은 운동 점수(`computeScore`)와 같다: 운동량(세트×횟수×무게) ÷ 200. 오늘 한 운동은
 * 감점(반감기)이 없으니 그대로 더한다 — **부위 점수의 합 = 오늘 총점에 더해지는 값**이어야 한다.
 *
 * 운동 하나가 여러 부위를 쓰면 주로 쓰는 부위(세부근육 매핑의 첫 항목)에 70%, 나머지는
 * 보조 부위들에 균등하게 나눈다. 보조 부위가 없으면 주 부위에 100%.
 */

import { subMusclesForExercise } from "@/features/routine/muscle-detail";
import { regionOfSubMuscle } from "@/features/routine/training-volume";
import { FOCUS_TO_REGIONS, REGION_LIST, type Region } from "@/features/routine/score";
import type { SetDetail } from "@/features/routine/set-details";
import type { WorkoutEffectData } from "@/features/workout-effect/types";

export type { WorkoutEffectData };

const VOLUME_PER_POINT = 200;
/** 주로 쓰는 부위에 가는 몫. */
export const PRIMARY_SHARE = 0.7;

export type EffectRecord = {
  exerciseId: string | null;
  focus: string | null;
  sets: number | null;
  reps: number | null;
  weightKg: number | null;
  setDetails: SetDetail[] | null;
};

/** 한 기록의 운동량(kg·reps) — 점수 계산(score.ts)과 같은 규칙. 무게가 없으면 맨몸 = 체중. */
export function volumeOfRecord(r: EffectRecord, userWeightKg: number): number {
  if (Array.isArray(r.setDetails) && r.setDetails.length > 0) {
    return r.setDetails.reduce((sum, d) => sum + d.reps * Math.max(0, d.weightKg ?? userWeightKg), 0);
  }
  return (r.sets ?? 1) * (r.reps ?? 10) * Math.max(0, r.weightKg ?? userWeightKg);
}

function setCountOf(r: EffectRecord): number {
  return Array.isArray(r.setDetails) && r.setDetails.length > 0 ? r.setDetails.length : (r.sets ?? 1);
}

/** 그 운동이 쓰는 부위와 몫(합 1). 알 수 없으면 빈 배열. */
export function regionShares(r: Pick<EffectRecord, "exerciseId" | "focus">): { region: Region; share: number }[] {
  const regions: Region[] = [];
  if (r.exerciseId) {
    for (const s of subMusclesForExercise(r.exerciseId)) {
      const region = regionOfSubMuscle(s.id);
      if (region && !regions.includes(region)) regions.push(region);
    }
  }
  if (regions.length === 0 && r.focus) {
    const byFocus = FOCUS_TO_REGIONS[r.focus];
    if (byFocus) return byFocus.map((region) => ({ region, share: 1 / byFocus.length }));
    return [];
  }
  if (regions.length === 0) return [];
  if (regions.length === 1) return [{ region: regions[0], share: 1 }];
  const rest = (1 - PRIMARY_SHARE) / (regions.length - 1);
  return regions.map((region, i) => ({ region, share: i === 0 ? PRIMARY_SHARE : rest }));
}

/** 부위별 실수 점수(반올림 전). 합 = 운동량/200 의 합(부위를 알 수 없는 운동은 빠진다). */
export function rawRegionPoints(records: readonly EffectRecord[], userWeightKg: number): Record<Region, number> {
  const out = Object.fromEntries(REGION_LIST.map((r) => [r, 0])) as Record<Region, number>;
  for (const r of records) {
    const pts = volumeOfRecord(r, userWeightKg) / VOLUME_PER_POINT;
    for (const { region, share } of regionShares(r)) out[region] += pts * share;
  }
  return out;
}

/** 정수로 나눈다 — 합이 반올림한 총점과 같도록 큰 소수부부터 1씩 올린다. */
export function roundKeepingSum(raw: Record<Region, number>): { regions: Record<Region, number>; total: number } {
  const total = Math.round(REGION_LIST.reduce((sum, r) => sum + raw[r], 0));
  const floors = REGION_LIST.map((r) => ({ r, base: Math.floor(raw[r]), frac: raw[r] - Math.floor(raw[r]) }));
  let left = total - floors.reduce((sum, f) => sum + f.base, 0);
  const order = [...floors].sort((a, b) => b.frac - a.frac);
  for (const f of order) {
    if (left <= 0) break;
    f.base += 1;
    left -= 1;
  }
  const regions = Object.fromEntries(floors.map((f) => [f.r, f.base])) as Record<Region, number>;
  return { regions, total };
}

export function workoutEffectOf(
  records: readonly EffectRecord[],
  userWeightKg: number,
  minutes: number,
): WorkoutEffectData {
  const { regions, total } = roundKeepingSum(rawRegionPoints(records, userWeightKg));
  return {
    regions,
    total,
    exercises: records.length,
    sets: records.reduce((sum, r) => sum + setCountOf(r), 0),
    minutes: Math.max(0, Math.round(minutes)),
  };
}

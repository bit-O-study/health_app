/**
 * 운동 완료 연출이 쓰는 값 — **아주 작은 모듈**로 둔다.
 * 화면(클라이언트)이 import 하므로 점수 모듈(score.ts)처럼 운동 카탈로그를 끌고 오는 파일을 가리키면
 * 그 화면에 카탈로그 청크가 통째로 실린다(client-catalog-weight 가드).
 * 값은 `routine/score.ts` 의 Region 과 같다.
 */
export type EffectRegion = "chest" | "back" | "shoulder" | "arm" | "leg" | "core";

export const EFFECT_REGIONS: EffectRegion[] = ["chest", "back", "shoulder", "arm", "leg", "core"];

export type WorkoutEffectData = {
  regions: Record<EffectRegion, number>;
  total: number;
  exercises: number;
  sets: number;
  minutes: number;
};

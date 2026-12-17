import "server-only";

import { cache } from "react";

import {
  createSupabaseServerClient,
  getCurrentUser,
} from "@/lib/supabase/server";
import {
  isBodyType,
  isExperienceLevel,
  isGender,
  type BodyType,
  type ExperienceLevel,
  type Gender,
} from "@/features/profile/data";
import { isGoal, type Goal } from "@/features/profile/goal";
import {
  cleanSurveyExtra,
  type AgeGroup,
  type BodyStyleChoice,
  type SessionMinutes,
} from "@/features/profile/survey-extra";
import { parseWeightSteps } from "@/features/routine/weight-steps";
import { EMPTY_STRENGTH_RECORDS, type StrengthRecords } from "@/features/profile/strength-records";

export async function getStrengthRecords(): Promise<StrengthRecords | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("big_three_records")
    .select("squat_1rm_kg, bench_press_1rm_kg, deadlift_1rm_kg, ohp_1rm_kg, pull_up_reps")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) return null;
  return data ?? EMPTY_STRENGTH_RECORDS;
}

export type UserProfile = {
  gender: Gender;
  experience: ExperienceLevel;
  heightCm: number | null;
  weightKg: number | null;
  bodyType: BodyType | null;
  bodyFatPct: number | null;
  muscleMassKg: number | null;
  /** 운동 목표(회원가입 설문). 없으면 null. */
  goal: Goal | null;
  targetWeightKg: number | null;
  targetBodyFatPct: number | null;
  targetMuscleKg: number | null;
  /** 이름(성명) — 가입 필수 */
  name: string | null;
  /** 닉네임 — 선택, 그룹·마이페이지 공개 표시 이름 */
  nickname: string | null;
  /** 전화번호 — 선택 입력 */
  phone: string | null;
  /** 개인설정: 운동영상(가이드) 안 보기. true 면 운동 시작 시 영상 대신 타이머만. */
  hideExerciseVideos: boolean;
  /** 자세 잡기·자극 부위·핵심 포인트·초보 팁 상세 가이드 카드 표시. 기본 true. */
  showExerciseGuide: boolean;
  /** 운동 모드의 런닝 차례를 실내 런닝 모드(카메라)로. 기본 true. 끄면 영상 + 밀어서 완료(2026-12-17). */
  indoorRunMode: boolean;
  /** 휴식 종료 시 비프음. 기본 true. */
  restSound: boolean;
  /** 휴식 종료 시 진동(햅틱). 기본 true. */
  restHaptic: boolean;
  /** 무게·횟수를 미리 '고정'으로 정할지. 기본 false(끔) = 메인·편집·등록에서 숨기고
   *  운동모드에서 그때그때 설정. true 면 미리 정해 메인에 표시/수정(운동모드 조절 X). */
  lockWeightReps: boolean;
  /**
   * 종목별 증량 단위(kg) — `{"pec-deck": 1}`. 비어 있으면 기구·종목 크기로 정한
   * 기본값(`weightStepKg`)을 쓴다. 헬스장마다 스택이 달라 필요한 덮어쓰기다.
   */
  weightSteps: Record<string, number>;
  /** 가입일(프로필 생성 시각, ISO). 잔디 그래프 시작 기준 등에 사용. */
  createdAt: string;
  /** 가입 설문 3문항(2026-10-01) — 나이대·몸 목표 스타일·1회 운동 시간. 안 골랐으면 null. */
  ageGroup: AgeGroup | null;
  bodyStyle: BodyStyleChoice | null;
  sessionMinutes: SessionMinutes | null;
};

type ProfileRow = {
  gender: unknown;
  experience: unknown;
  height_cm: unknown;
  weight_kg: unknown;
  body_type: unknown;
  body_fat_pct: unknown;
  muscle_mass_kg: unknown;
  goal: unknown;
  target_weight_kg: unknown;
  target_body_fat_pct: unknown;
  target_muscle_kg: unknown;
  name: unknown;
  nickname: unknown;
  phone: unknown;
  hide_exercise_videos: unknown;
  show_exercise_guide: unknown;
  indoor_run_mode: unknown;
  rest_sound: unknown;
  rest_haptic: unknown;
  lock_weight_reps: unknown;
  weight_steps: unknown;
  created_at: unknown;
  age_group: unknown;
  body_style: unknown;
  session_minutes: unknown;
};

/**
 * 현재 로그인 사용자의 온보딩 프로필을 반환합니다. 없으면 null.
 *
 * React.cache 로 한 요청 내 단 1회만 쿼리. 여러 server component 에서
 * 동시에 불러도 DB 콜은 1번.
 */
export const getUserProfile = cache(async (): Promise<UserProfile | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("profiles")
    .select(
      "gender, experience, height_cm, weight_kg, body_type, body_fat_pct, muscle_mass_kg, goal, target_weight_kg, target_body_fat_pct, target_muscle_kg, name, nickname, phone, hide_exercise_videos, show_exercise_guide, indoor_run_mode, rest_sound, rest_haptic, lock_weight_reps, weight_steps, created_at, age_group, body_style, session_minutes",
    )
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  const row = data as ProfileRow;

  if (!isGender(row.gender) || !isExperienceLevel(row.experience)) {
    return null;
  }

  const n = (v: unknown): number | null => {
    if (v === null || v === undefined || v === "") return null;
    const x = Number(v);
    return Number.isFinite(x) ? x : null;
  };

  return {
    gender: row.gender,
    experience: row.experience,
    heightCm: n(row.height_cm),
    weightKg: n(row.weight_kg),
    bodyType: isBodyType(row.body_type) ? row.body_type : null,
    bodyFatPct: n(row.body_fat_pct),
    muscleMassKg: n(row.muscle_mass_kg),
    goal: isGoal(row.goal) ? row.goal : null,
    targetWeightKg: n(row.target_weight_kg),
    targetBodyFatPct: n(row.target_body_fat_pct),
    targetMuscleKg: n(row.target_muscle_kg),
    name: typeof row.name === "string" && row.name.trim() !== "" ? row.name : null,
    nickname:
      typeof row.nickname === "string" && row.nickname.trim() !== ""
        ? row.nickname.trim()
        : null,
    phone:
      typeof row.phone === "string" && row.phone.trim() !== "" ? row.phone : null,
    hideExerciseVideos: row.hide_exercise_videos === true,
    // 기본 true(컬럼 default) — 명시적으로 false 일 때만 끈다.
    showExerciseGuide: row.show_exercise_guide !== false,
    indoorRunMode: row.indoor_run_mode !== false,
    restSound: row.rest_sound !== false,
    restHaptic: row.rest_haptic !== false,
    // 기본 false(컬럼 default) — 명시적으로 true 일 때만 고정.
    lockWeightReps: row.lock_weight_reps === true,
    weightSteps: parseWeightSteps(row.weight_steps),
    createdAt:
      typeof row.created_at === "string" ? row.created_at : new Date(0).toISOString(),
    ...cleanSurveyExtra({
      ageGroup: row.age_group,
      bodyStyle: row.body_style,
      sessionMinutes: row.session_minutes == null ? null : Number(row.session_minutes),
    }),
  };
});

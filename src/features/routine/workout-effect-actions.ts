"use server";

import { getCurrentUser } from "@/lib/supabase/server";
import { getUserProfile } from "@/features/profile/data-access";
import { getRecentExerciseCompletions } from "@/features/routine/exercise-completions";
import { seoulYmd } from "@/features/routine/data";
import { weightOrDefault } from "@/features/routine/default-weight";
import { workoutEffectOf, type WorkoutEffectData } from "@/features/routine/workout-effect";

/**
 * 운동을 마친 직후 보여 줄 오늘의 부위별 점수. 오늘 **완료**한 운동만 센다(휴식·진행 중 제외).
 * 점수가 0이면 null — 보여 줄 연출이 없다.
 */
export async function getWorkoutEffectAction(minutes: number): Promise<WorkoutEffectData | null> {
  try {
    if (!(await getCurrentUser())) return null;
    const today = seoulYmd();
    const [rows, profile] = await Promise.all([getRecentExerciseCompletions(2), getUserProfile()]);
    const done = rows.filter((r) => r.forDate === today && r.status === "done");
    if (done.length === 0) return null;
    const data = workoutEffectOf(done, weightOrDefault(profile?.weightKg), Number.isFinite(minutes) ? minutes : 0);
    return data.total > 0 ? data : null;
  } catch {
    // 연출이 없다고 운동 종료가 실패하면 안 된다.
    return null;
  }
}

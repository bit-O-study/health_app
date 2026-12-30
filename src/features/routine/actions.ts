"use server";

import { DEFAULT_WEIGHT_KG } from "@/features/routine/default-weight";
import { getRecommendationContext } from "./recommendation-data";
import { getPainAreas } from "./checkin-data";
import { emptiedByPain, withoutPainExercises } from "./checkin";
import { personalizeExercises } from "./recommend-personalization";

import { revalidatePath } from "next/cache";

import {
  createSupabaseServerClient,
  getCurrentUser,
} from "@/lib/supabase/server";
import {
  addDaysYmd,
  CUSTOM_SPLITS,
  CUSTOM_VARIANT_ID,
  isDayBlockId,
  isValidRoutine,
  normalizeCustomWeek,
  routineDayOffset,
  routineDaySlots,
  seoulYmd,
  type DayBlockId,
} from "@/features/routine/data";
import { prescribe } from "@/features/routine/exercise-catalog";
import {
  allExercisesForSlot,
  focusExercisesForSlot,
  focusVariantIndex,
  sideExercisesForSlot,
} from "@/features/routine/recommend";
import { getCurrentGym } from "@/features/gym/gym-data-access";
import {
  pickAvailableEquipment,
  toGymEquipmentSet,
} from "@/features/gym/gym-equipment-mapping";
import { getUserProfile } from "@/features/profile/data-access";
import { getRecommendSignals } from "@/features/routine/recommend-signals";
import { getUserRoutine } from "@/features/routine/data-access";
import { registerRecommendedConditioningAction } from "@/features/routine/conditioning-actions";
import {
  syncRoutineExerciseDays,
} from "@/features/routine/day-index-migration";
import { replaceRoutineExerciseGroups } from "@/features/routine/routine-exercise-writes";
import { shouldAdvanceStartDate } from "@/features/routine/defer-carry";
import { toUserError } from "@/lib/user-error";

export type SaveRoutineResult = { ok: true } | { ok: false; error: string };

/**
 * 루틴 저장 시 본운동/워밍업/마무리 자동 채우기 방식.
 * -"recommend": 추천 운동으로 일괄 채움
 * -"manual": 자동으로 안 채움 → /plan 에서 부위별 직접 등록
 * -"byMuscle": 자동으로 안 채움 → /plan/muscle 3D 마네킹에서 근육별 선택
 */
export type RoutineFillMode = "recommend" | "manual" | "byMuscle";

/**
 * 현재 사용자의 루틴을 저장(없으면 생성, 있으면 갱신)합니다.
 * variantId 가"custom" 이면 customWeek(블록 id 배열 ×7)를 함께 저장합니다.
 * 멀티 부위 일자 지원: customWeek 는`DayBlockId[][]` (각 요일에 1개 이상 블록).
 * 구 포맷`DayBlockId[]` 도 받아 자동 정규화.
 * start_date 는 최초 생성 시에만 기록되고 변경 시 유지됩니다.
 */
export async function saveRoutineAction(
  splits: number,
  variantId: string,
  customWeek?: DayBlockId[][] | DayBlockId[] | null,
  /**
   * 운동/워밍업/마무리 자동 채우기 방식.
   * -"recommend": 비어 있는 부위는 추천 운동으로, 워밍업/마무리는 기본 추천으로 일괄 채움.
   * -"manual" (기본): 자동으로 아무것도 채우지 않음. 사용자가 /plan 에서 직접 등록.
   */
  fillMode: RoutineFillMode = "manual",
): Promise<SaveRoutineResult> {
  const isCustom = variantId === CUSTOM_VARIANT_ID;

  let normalized: DayBlockId[][] | null = null;
  if (isCustom) {
    normalized = normalizeCustomWeek(customWeek);
    if (!normalized) {
      return { ok: false, error: "커스텀 루틴 구성이 올바르지 않습니다." };
    }
  } else if (!isValidRoutine(splits, variantId)) {
    return { ok: false, error: "선택한 루틴이 올바르지 않습니다." };
  }

  const supabase = await createSupabaseServerClient();

  const user = await getCurrentUser();

  if (!user) {
    return { ok: false, error: "로그인이 필요합니다." };
  }

  const previousRoutine = await getUserRoutine();
  const previousSlots = previousRoutine
    ? routineDaySlots(
        previousRoutine.splits,
        previousRoutine.variantId,
        previousRoutine.customWeek,
      )
    : [];

  // 루틴을 바꾸면 오늘만 변경/휴식 오버라이드는 의미가 없어지므로 함께 클리어.
  // '설정>루틴 설정' 저장은 곧 기준 루틴이므로 baseline_routine 도 함께 기록한다
  // ('오늘부터 다시 시작하기'가 이 기준으로 복원).
  const effSplits = isCustom ? CUSTOM_SPLITS : splits;
  const effCustomWeek = isCustom ? normalized : null;
  const { data: savedRoutine, error } = await supabase
    .from("user_routines")
    .upsert(
      {
        user_id: user.id,
        splits: effSplits,
        variant_id: variantId,
        custom_week: effCustomWeek,
        baseline_routine: {
          splits: effSplits,
          variant_id: variantId,
          custom_week: effCustomWeek,
        },
        rest_date: null,
        override_date: null,
        override_block: null,
        last_deferred_date: null,
        deferred_target: null,
      },
      { onConflict: "user_id" },
    )
    .select("updated_at")
    .single();

  if (error) {
    return { ok: false, error: toUserError(error) };
  }

  // 새 루틴으로 바꾸면 오늘 / 미래의"오늘만 변경" 오버라이드도 모두 무효화해야 한다.
  // (그렇지 않으면 이전 daily_plan 이 새 루틴의 오늘 부위를 가려서 변경이 안 보임)
  const today = seoulYmd();
  await Promise.all([
    supabase
      .from("daily_plan")
      .delete()
      .eq("user_id", user.id)
      .gte("for_date", today),
    supabase
      .from("daily_conditioning")
      .delete()
      .eq("user_id", user.id)
      .gte("for_date", today),
  ]);

  const savedRevision = (savedRoutine as { updated_at: string }).updated_at;

  // 의미 슬롯 리맵과 day_index 정렬을 한 revision-checked RPC로 적용한다.
  const synced = await syncRoutineExerciseDays(
    user.id,
    savedRevision,
    effSplits,
    variantId,
    normalized,
    { previousSlots },
  );
  if (!synced.ok) return synced;

  //"추천으로 채우기" 선택 시에만 자동 채우기 실행."직접 등록"이면 건드리지 않음.
  if (fillMode === "recommend") {
    const filled = await fillMissingFocusesAction(
      user.id,
      synced.routineUpdatedAt,
      effSplits,
      variantId,
      normalized,
    );
    if (!filled.ok) return filled;
    // 워밍업·마무리 재설정이 실패하면 알린다(예전엔 조용히 비거나 옛 것이 남았다).
    try {
      await registerRecommendedConditioningAction();
    } catch {
      return { ok: false, error: "워밍업·마무리를 채우지 못했어요. 다시 시도해 주세요." };
    }
  }

  revalidatePath("/routine");
  revalidatePath("/settings/routine");
  revalidatePath("/plan");
  revalidatePath("/plan/today");
  return { ok: true };
}

/**
 * 새 루틴의 (일차, 부위) 슬롯 중 등록된 운동이 없는 슬롯에만 추천 운동을 자동 등록.
 * 기존에 운동이 있는 일차·부위는 건드리지 않음 (사용자 커스터마이즈 보존).
 * 보조(사이드) 슬롯은 2개만 채운다.
 */
async function fillMissingFocusesAction(
  userId: string,
  expectedRoutineUpdatedAt: string,
  splits: number,
  variantId: string,
  customWeek: DayBlockId[][] | null,
): Promise<SaveRoutineResult> {
  const [profile, gym, recommendationContext, signals, pain] = await Promise.all([getUserProfile(), getCurrentGym(), getRecommendationContext(), getRecommendSignals(), getPainAreas()]);
  if (!profile) return { ok: true };
  // 추천 운동도, 그 운동에 붙일 기구도 내 헬스장 보유 기구를 본다.
  const gymSet = toGymEquipmentSet(gym?.equipmentIds ?? null);

  const slots = routineDaySlots(splits, variantId, customWeek);
  if (slots.length === 0) return { ok: true };

  const supabase = await createSupabaseServerClient();
  // 기존 행의 (day_index, focus) 쌍 조회
  const { data: existing } = await supabase
    .from("routine_exercises")
    .select("day_index, focus")
    .eq("user_id", userId);
  const existingPairs = new Set(
    (existing ?? []).map(
      (r: { day_index: number | null; focus: string }) =>
        `${r.day_index}:${r.focus}`,
    ),
  );

  // 비어 있는 슬롯만 추천으로 채움
  const missing = slots.filter(
    (s) => !existingPairs.has(`${s.dayIndex}:${s.focus}`),
  );
  if (missing.length === 0) return { ok: true };

  const opts = {
    gender: profile.gender,
    experience: profile.experience,
    bodyType: profile.bodyType ?? ("average" as const),
    weightKg: profile.weightKg ?? DEFAULT_WEIGHT_KG,
  };
  const groups = missing.map((slot) => {
    const base = slot.isSide
      ? sideExercisesForSlot(slot.focus, slot.blockIds, profile.gender, gymSet)
      : focusExercisesForSlot(slot.focus, slot.blockIds, profile.gender, gymSet, {
          experience: profile.experience,
          // 같은 주에 같은 부위가 또 나오면 A/B 로 번갈아 — 전체 주(slots) 기준으로 센다.
          variant: focusVariantIndex(slots, slot.dayIndex, slot.focus),
          ...signals,
        });
    // 아픈 부위 운동은 추천 후보에서 뺀다(설정 › 아픈 부위, 2026-10-01).
    const before = personalizeExercises(base, allExercisesForSlot(slot.focus, slot.blockIds), gymSet, recommendationContext, slot.isSide, slot.focus);
    const list = withoutPainExercises(personalizeExercises(withoutPainExercises(base, pain), withoutPainExercises(allExercisesForSlot(slot.focus, slot.blockIds), pain), gymSet, recommendationContext, slot.isSide, slot.focus), pain);
    const skipped = emptiedByPain(before.length, list.length);
    return {
      dayIndex: slot.dayIndex,
      focus: slot.focus,
      skipped,
      rows: list.map((ex, index) => {
        const equipment = pickAvailableEquipment(ex, gymSet);
        const p = prescribe(ex.id, { ...opts, equipment });
        return {
          position: index,
          exerciseId: ex.id,
          equipment,
          sets: p.sets,
          reps: p.reps,
          weightKg: p.weightKg,
          setDetails: null,
          memo: null,
        };
      }),
    };
  });
  // 아픈 부위 때문에 빈 칸은 쉬는 칸 — 실패가 아니라 그냥 비워 둔다.
  const toWrite = groups.filter((g) => !g.skipped).map((g) => ({ dayIndex: g.dayIndex, focus: g.focus, rows: g.rows }));
  if (toWrite.some(group => group.rows.length === 0)) return {ok:false,error:"보유 기구로 추천할 수 없는 부위가 있어요. 기구 설정을 확인하거나 운동을 직접 선택해 주세요."};
  const replacement = await replaceRoutineExerciseGroups(
    supabase,
    expectedRoutineUpdatedAt,
    false,
    toWrite,
  );
  return replacement.ok ? { ok: true } : replacement;
}

/**
 * "다가오는 7일"의 오늘부터 시작하는 카드와 원래 일차를 함께 루틴 1일차 순으로 저장한다.
 * 시작일은 유지한다. 같은 부위가 반복돼도 운동은 카드를 따라간다.
 * - 오늘 이후의 daily_plan / daily_conditioning 오버라이드는 새 루틴과 맞지 않을 수 있어 정리
 */
export async function reorderUpcomingSevenDaysAction(
  blocks: DayBlockId[][],
  order?: number[],
): Promise<SaveRoutineResult> {
  if (!Array.isArray(blocks) || blocks.length !== 7) {
    return { ok: false, error: "7일치 데이터가 필요합니다." };
  }
  for (const day of blocks) {
    if (!Array.isArray(day) || day.length === 0) {
      return { ok: false, error: "각 일자에 최소 1개 부위가 필요합니다." };
    }
    for (const b of day) {
      if (!isDayBlockId(b)) {
        return { ok: false, error: "부위 값이 올바르지 않습니다." };
      }
    }
  }

  const supabase = await createSupabaseServerClient();
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "로그인이 필요합니다." };

  const routine = await getUserRoutine();
  if (!routine) return { ok: false, error: "루틴을 다시 불러와 주세요." };
  const today = seoulYmd();
  const offset = routineDayOffset(routine.startDate, today);
  // 오늘이 2일차라면 화면 마지막 카드가 루틴 1일차다.
  const toCycle = <T>(items: T[]) =>
    items.slice(7 - offset).concat(items.slice(0, 7 - offset));
  const customWeek = toCycle(blocks);
  const dayOrder = Array.isArray(order) ? toCycle(order) : undefined;

  const { data: savedRoutine, error } = await supabase
    .from("user_routines")
    .upsert(
      {
        user_id: user.id,
        splits: CUSTOM_SPLITS,
        variant_id: CUSTOM_VARIANT_ID,
        custom_week: customWeek,
        rest_date: null,
        override_date: null,
        override_block: null,
        last_deferred_date: null,
        deferred_target: null,
      },
      { onConflict: "user_id" },
    )
    .select("updated_at")
    .single();
  if (error) return { ok: false, error: toUserError(error) };

  await Promise.all([
    supabase
      .from("daily_plan")
      .delete()
      .eq("user_id", user.id)
      .gte("for_date", today),
    supabase
      .from("daily_conditioning")
      .delete()
      .eq("user_id", user.id)
      .gte("for_date", today),
  ]);

  const synced = await syncRoutineExerciseDays(
    user.id,
    (savedRoutine as { updated_at: string }).updated_at,
    CUSTOM_SPLITS,
    CUSTOM_VARIANT_ID,
    customWeek,
    { dayOrder },
  );
  if (!synced.ok) return synced;

  revalidatePath("/routine");
  revalidatePath("/settings/routine");
  revalidatePath("/plan");
  return { ok: true };
}

/**
 * "오늘부터 다시 시작하기" — 처음 설정한 루틴으로 되돌린다.
 * 오늘의 주기 위치는 유지하고, 그동안 쌓인 임시 변경
 * (오늘만 운동 변경=daily_plan / daily_conditioning, 오늘 휴식, 오늘만 부위 변경)을
 * 오늘 이후 범위에서 모두 지워 기본 루틴이 그대로 보이게 한다. (지난 기록은 보존)
 */
async function restartRoutineFromTodayActionImpl(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const user = await getCurrentUser();
  if (!user) return;

  const today = seoulYmd();

  // 기준(설정) 루틴 스냅샷을 읽어, 그동안 '다가오는 7일' 드래그 등으로 바뀐
  // 현재 루틴을 기준 루틴으로 복원한다. (스냅샷 없으면 현재 일차만 유지)
  const { data: cur } = await supabase
    .from("user_routines")
    .select("baseline_routine, custom_week, start_date, rest_date")
    .eq("user_id", user.id)
    .maybeSingle();
  const row = cur as {
    baseline_routine?: unknown;
    custom_week?: unknown;
    start_date?: string | null;
    rest_date?: string | null;
  } | null;
  const baseline = row?.baseline_routine as
    | { splits?: number; variant_id?: string; custom_week?: unknown }
    | null
    | undefined;
  const activeStartDate = row?.start_date ?? today;
  const cycleStartDate =
    row?.rest_date === today ? addDaysYmd(activeStartDate, -1) : activeStartDate;
  const todayOffset = routineDayOffset(cycleStartDate, today);

  const update: Record<string, unknown> = {
    start_date: addDaysYmd(today, -todayOffset),
    rest_date: null,
    override_date: null,
    override_block: null,
    last_deferred_date: null,
    deferred_target: null,
  };
  const restoredBaseline =
    baseline &&
    typeof baseline.splits === "number" &&
    typeof baseline.variant_id === "string";
  if (restoredBaseline) {
    update.splits = baseline!.splits;
    update.variant_id = baseline!.variant_id;
    update.custom_week = baseline!.custom_week ?? null;
  }

  const { data: restoredRoutine } = must(await supabase
    .from("user_routines")
    .update(update)
    .eq("user_id", user.id)
    .select("updated_at")
    .maybeSingle());

  // 오늘 이후의 '오늘만 변경' 오버라이드 제거 → 기본(처음 설정한) 루틴으로 복귀.
  (await Promise.all([
    supabase
      .from("daily_plan")
      .delete()
      .eq("user_id", user.id)
      .gte("for_date", today),
    supabase
      .from("daily_conditioning")
      .delete()
      .eq("user_id", user.id)
      .gte("for_date", today),
  ])).forEach(must);

  // 기준 루틴으로 구조가 바뀌었으면 day_index 도 그 루틴에 맞춰 재정렬.
  if (restoredBaseline && restoredRoutine) {
    // 주간 순서만 달라졌다면 같은 팔 부위도 원래 가슴·등·어깨 일차와 함께 옮긴다.
    // 중복 일차는 등장 순서대로 한 번씩만 사용한다. 완전한 순열만 재매핑한다.
    const current = normalizeCustomWeek(row?.custom_week);
    const original = normalizeCustomWeek(baseline!.custom_week);
    const remaining = current?.map((day) => day.join(","));
    const dayOrder = remaining && original ? original.map((day) => {
      const index = remaining.indexOf(day.join(","));
      if (index >= 0) remaining[index] = "";
      return index;
    }) : undefined;
    const synced = await syncRoutineExerciseDays(
      user.id,
      (restoredRoutine as { updated_at: string }).updated_at,
      baseline!.splits as number,
      baseline!.variant_id as string,
      (baseline!.custom_week ?? null) as DayBlockId[][] | null,
      { dayOrder: dayOrder?.includes(-1) ? undefined : dayOrder },
    );
    if (!synced.ok) throw new Error(synced.error);
  }

  revalidatePath("/routine");
}

/**
 * 오늘을 휴식으로 전환하고 루틴을 하루 미룬다.
 * 기준일 +1일 → 오늘 예정이던 운동이 내일로 이동, 오늘은 휴식 표시.
 */
/**
 * "오늘만 변경(전체 바꾸기/직접 담기)" 용 — **오늘 원래 운동을 내일로 미룬다(전체 루틴 하루 밀기).**
 * start_date +1 로 오늘 예정이던 운동이 내일로, 그 뒤 스케줄도 하루씩 뒤로 밀린다.
 * ('오늘 휴식 전환'(convertTodayToRestAction)과 동일한 방식 — 오늘 하려던 걸 못 했으니
 * 사라지지 않고 내일로.) 사용자가 원한 동작. (예전엔 밀지 않고 오늘만 숨겼다가 원래
 * 운동이 그냥 사라지는 버그가 있었다.)
 *
 * 오늘 표시: last_deferred_date 마커로 '변경된 날'로 표시 → page 가 오늘 원래 루틴 운동을
 * 숨겨(routineTones=[]) 사용자가 담은 새 운동(daily_plan)만 보이게 한다(완료 기록은 보존).
 * deferred_target(직접/부위)을 기억해 '운동 등록하기' 링크를 그 흐름으로 보낸다. 오늘
 * 워밍업/마무리 오버라이드도 비운다(본운동 daily_plan 은 호출측 clearDailyPlanForDateAction).
 *
 * ⚠ 같은 날 이 액션이 두 번 불려도(예: 담기 → 다시 바꾸기) start_date 를 두 번 밀지 않는다
 * (last_deferred_date 가 이미 오늘이면 이미 민 상태 → 스킵). 아니면 원래 운동이 모레로
 * 더 밀려 하루가 빈다.
 */
async function deferRoutineOneDayActionImpl(
  target?: string,
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const user = await getCurrentUser();
  if (!user) return;

  const today = seoulYmd();

  const { data } = await supabase
    .from("user_routines")
    .select("start_date, last_deferred_date")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!data) return;
  const row = data as { start_date: string; last_deferred_date: string | null };
  // 오늘 아직 안 밀렸을 때만 +1 (같은 날 재호출 시 이중 밀기 방지).
  const nextStartDate = shouldAdvanceStartDate(row.last_deferred_date, today)
    ? addDaysYmd(row.start_date, 1)
    : row.start_date;

  // 오늘 워밍업/마무리 오버라이드 비우기.
  must(await supabase
    .from("daily_conditioning")
    .delete()
    .eq("user_id", user.id)
    .eq("for_date", today));

  // 오늘을 '변경된 날'로 마킹 + 루틴 하루 밀기(start_date +1).
  must(await supabase
    .from("user_routines")
    .update({
      start_date: nextStartDate,
      last_deferred_date: today,
      deferred_target: target ?? null,
      rest_date: null,
      override_date: null,
      override_block: null,
    })
    .eq("user_id", user.id));
  revalidatePath("/routine");
  revalidatePath("/plan/today");
}

async function convertTodayToRestActionImpl(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const user = await getCurrentUser();
  if (!user) return;

  const { data } = await supabase
    .from("user_routines")
    .select("start_date")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!data) return;

  const today = seoulYmd();
  must(await supabase
    .from("user_routines")
    .update({
      start_date: addDaysYmd((data as { start_date: string }).start_date, 1),
      rest_date: today,
      override_date: null,
      override_block: null,
    })
    .eq("user_id", user.id));

  revalidatePath("/routine");
}

/**
 *"다시 운동하기" — convertTodayToRest 의 반대.
 * 오늘이 휴식 상태(rest_date == 오늘)인 경우에만:
 * start_date 를 -1 일 되돌리고 rest_date 를 null 로.
 * 직전에 표시되던 운동 데이터가 다시 오늘로 돌아온다.
 */
async function undoTodayRestActionImpl(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const user = await getCurrentUser();
  if (!user) return;

  const today = seoulYmd();
  const { data } = await supabase
    .from("user_routines")
    .select("start_date, rest_date")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!data) return;
  const row = data as { start_date: string; rest_date: string | null };
  if (row.rest_date !== today) return;

  must(await supabase
    .from("user_routines")
    .update({
      start_date: addDaysYmd(row.start_date, -1),
      rest_date: null,
    })
    .eq("user_id", user.id));

  revalidatePath("/routine");
}

/**
 * 오늘 하루만 다른 부위로 변경한다(루틴은 밀지 않음).
 * override_date=오늘, override_block=선택 부위. 내일부터는 원래 루틴 유지.
 */
async function setTodayFocusActionImpl(blockId: DayBlockId): Promise<void> {
  if (!isDayBlockId(blockId)) return;

  const supabase = await createSupabaseServerClient();
  const user = await getCurrentUser();
  if (!user) return;

  must(await supabase
    .from("user_routines")
    .update({
      override_date: seoulYmd(),
      override_block: blockId,
      rest_date: null,
    })
    .eq("user_id", user.id));

  revalidatePath("/routine");
}

/* ─── 오늘만 바꾸기 동작 — 실패를 알린다(2026-10-14) ─────────────────────────
 * 예전엔 저장 결과를 확인하지 않고 void 를 돌려줘서, 실패해도 화면은 아무 말 없이 다시 읽혔다
 * ("눌렀는데 안 바뀐다"). 쓰기마다 결과를 확인하고(must) 실패하면 { ok: false } 로 알린다.
 */
export type TodayActionResult = { ok: true } | { ok: false; error: string };

function must<T extends { error: unknown }>(r: T): T {
  if (r.error) throw new Error("today action write failed");
  return r;
}

async function guarded(run: () => Promise<unknown>): Promise<TodayActionResult> {
  try {
    await run();
    return { ok: true };
  } catch {
    return { ok: false, error: "바꾸지 못했어요. 연결을 확인하고 다시 시도해 주세요." };
  }
}

export async function restartRoutineFromTodayAction(): Promise<TodayActionResult> {
  return guarded(() => restartRoutineFromTodayActionImpl());
}

export async function deferRoutineOneDayAction(
  target?: string,
): Promise<TodayActionResult> {
  return guarded(() => deferRoutineOneDayActionImpl(target));
}

export async function convertTodayToRestAction(): Promise<TodayActionResult> {
  return guarded(() => convertTodayToRestActionImpl());
}

export async function undoTodayRestAction(): Promise<TodayActionResult> {
  return guarded(() => undoTodayRestActionImpl());
}

export async function setTodayFocusAction(blockId: DayBlockId): Promise<TodayActionResult> {
  return guarded(() => setTodayFocusActionImpl(blockId));
}

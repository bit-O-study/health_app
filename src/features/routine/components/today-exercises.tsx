import { DEFAULT_WEIGHT_KG, weightOrDefault } from "@/features/routine/default-weight";
import Link from "next/link";
import { Plus } from "lucide-react";

import { seoulYmd } from "@/features/routine/data";
import type { FocusTone } from "@/features/routine/data";
import {
  EQUIPMENT_LABELS,
  allExercisesForFocus,
  getCatalogExercise,
  type FocusKey,
} from "@/features/routine/exercise-catalog";
import { methodSteps } from "@/features/routine/exercise-methods";
import {
  cautionFor,
  introStepsFor,
  isFirstTimeExercise,
} from "@/features/workout-timer/exercise-caution-line";
import { exerciseSummary } from "@/features/workout-timer/exercise-guides";
import { getPlanForDayTones } from "@/features/routine/plan";
import type { DailyPlanRow } from "@/features/routine/daily-plan";
import { isAiFeatureEnabled } from "@/features/coach/ai-access.server";
import { getConditioningForFocus } from "@/features/routine/conditioning";
import { getDailyConditioning } from "@/features/routine/daily-conditioning";
import { showsDailyCooldownBadge } from "@/features/routine/daily-override";
import {
  conditioningDefaults,
  getConditioningItem,
  PARAM_UNIT,
  type ConditioningItem,
  type ConditioningParam,
} from "@/features/routine/conditioning-catalog";
import type { ConditioningRow } from "@/features/routine/conditioning";
import { estimateConditioningKcal, strengthKcalForCompletion } from "@/features/routine/calories";
import { todayKcal } from "@/features/routine/today-kcal";
import {
  getTodayCompletedItems,
  getLastExerciseValues,
  getRecentDoneRecords,
  recentDoneLoadFailed,
} from "@/features/routine/exercise-completions";
import { getUserProfile } from "@/features/profile/data-access";
import { buildAdviceMap } from "@/features/routine/overload-advice";
import {
  assignCompletions,
  exerciseCompletionKey,
} from "@/features/routine/completion-match";
import { orderMainPlan } from "@/features/routine/plan-order";
import { normalizeGroups } from "@/features/workout-timer/superset";
import { isTimedExercise } from "@/features/routine/timed-exercises";
import { getExerciseMediaMapAll, selectExerciseMedia } from "@/features/exercises/exercise-media";
import { summarizeSetDetails } from "@/features/routine/set-details";
import { stepOverrideFor } from "@/features/routine/weight-steps";
import { weightGridKg } from "@/features/routine/progress";
import { prefillFromLast } from "@/features/routine/pyramid";
import { getTodayOrder } from "@/features/routine/today-order";
import { getFitAccess } from "@/features/routine/fit-access";
import { applyTodayOrder, longestSamePartRun, orderLookups, suggestOrder, type OrderReason } from "@/features/routine/order-organizer";
import { BODY_PART_LABEL } from "@/features/routine/exercise-catalog-labels";
import { OrderOrganizer, type OrderPreview } from "@/features/routine/components/order-organizer";
import {
  conditioningCompletionKey,
  getRecentConditioningRecords,
  getTodayCompletedConditioning,
} from "@/features/routine/conditioning-completions";
import { buildCarryIndex, carryConditioning } from "@/features/routine/conditioning-carry";
import { lastValuesByExercise, sameRoutineDates } from "@/features/routine/same-routine";
import {
  TodayPlanList,
  type TodayPlanItem,
} from "@/features/routine/components/today-plan-list";
import {
  TodayConditioningList,
  type TodayConditioningItem,
} from "@/features/routine/components/today-conditioning-list";
import { MarkAllDoneButton } from "@/features/routine/components/mark-all-done-button";
import { TodayEditBar } from "@/features/routine/components/today-edit-scope";
import { TodayOrderScope } from "@/features/routine/components/today-order-scope";
import { WorkoutSessionTimer } from "@/features/workout-timer/workout-session-timer";
import { todayProgress } from "@/features/routine/today-progress";
import { SwipeHint } from "@/features/routine/components/swipe-hint";
import { EquipmentScanButton } from "@/features/equipment/components/equipment-scan-button";
import { RestTimerProvider } from "@/features/workout-timer/rest-timer";
import type { GuidedItem } from "@/features/workout-timer/guided-workout";
import { getCurrentGym } from "@/features/gym/gym-data-access";
import { recommendExerciseSubstitutes } from "@/features/routine/exercise-substitutes";

/** DB row 의 값이 비어 있으면 카탈로그 기본값을 대신 사용(파라미터별, 시간/속도/경사/세트/횟수) */
function effectiveValues(row: ConditioningRow) {
  const d = conditioningDefaults(row.itemId);
  return {
    duration: row.durationMin ?? d.durationMin,
    speed: row.speed ?? d.speed,
    incline: row.incline ?? d.incline,
    sets: row.sets ?? d.sets,
    reps: row.reps ?? d.reps,
  };
}

function formatDetail(
  row: ConditioningRow,
  item: ConditioningItem | undefined,
): string {
  const v = effectiveValues(row);
  const params = item?.params ?? [];
  const valOf = (p: ConditioningParam): number | null =>
    p === "duration"
      ? v.duration
      : p === "speed"
        ? v.speed
        : p === "incline"
          ? v.incline
          : p === "sets"
            ? v.sets
            : v.reps;
  const parts: string[] = [];
  for (const p of params) {
    const x = valOf(p);
    if (x !== null) parts.push(`${x}${PARAM_UNIT[p]}`);
  }
  return parts.join(" · ");
}

export async function TodayExercises({
  tones,
  dayIndex,
  weightKg,
  hideVideos = false,
  showGuide = true,
  indoorRun = true,
  restSound = true,
  restHaptic = true,
  lockWeightReps = false,
  weightSteps = {},
  dailyPlan,
  blankDefaults = false,
  registerHref = "/plan",
  selectedBlocks,
}: {
  /** 오늘의 부위 1개 이상 (멀티 부위 일자 지원). 첫 부위가 워밍업·마무리 기준 */
  tones: FocusKey[];
  /** 오늘의 주기 일차(0~6). 본운동을 이 일차에서 읽고, 오늘 운동 추가도 여기로. */
  dayIndex: number;
  weightKg: number | null;
  /** 개인설정 '운동영상 안 보기' — 운동 시작 시 영상 가이드 대신 타이머만. */
  hideVideos?: boolean;
  /** 개인설정: 상세 가이드 카드 표시. */
  showGuide?: boolean;
  /** 개인설정: 런닝 차례를 실내 런닝 모드(카메라)로. 기본 true(2026-12-17). */
  indoorRun?: boolean;
  /** 개인설정: 휴식 종료 소리 / 진동. */
  restSound?: boolean;
  restHaptic?: boolean;
  /** 개인설정: 무게·횟수 고정. false 면 메인에 무게/횟수 숨기고 운동모드에서 설정. */
  lockWeightReps?: boolean;
  /** 종목별 증량 단위(kg) — 운동모드 ± 폭과 '증량 단위' 바꾸기에 쓴다. */
  weightSteps?: Record<string, number>;
  /** 오늘의 daily_plan 행 — 상위(page)가 이미 읽은 것을 그대로 받는다(중복 조회 방지). */
  dailyPlan: DailyPlanRow[];
  /** '오늘만 변경'으로 하루 밀린 날 — 담지 않은 본운동/워밍업/마무리 기본값(러닝 등)을
   *  자동으로 채우지 않는다. 사용자가 직접 담은 것만 보인다. */
  blankDefaults?: boolean;
  /** 빈 상태 '운동 등록하기' 링크. 밀린 빈 날은 그날을 만든 흐름(직접/부위)으로. */
  registerHref?: string;
  /** 오늘 고른 블록(부위 + 세부근육). 인라인 '운동 추가'를 그 세부근육으로 좁힌다. */
  selectedBlocks?: readonly string[];
}) {
  const todayYmd = seoulYmd();
  const primaryTone = tones[0];
  const [
    defaultPlansPerTone,
    defaults,
    daily,
    completedItems,
    completedCond,
    lastValues,
    doneRecords,
    historyFailed,
    profile,
    postureEnabled,
    equipmentScan,
    gym,
    todayOrder,
    fitAccess,
    recentCond,
  ] = await Promise.all([
    // 일차별 독립 — 오늘 일차의 부위 운동만 읽는다. 다른 일차(부위 전체)로 폴백하면
    // 같은 부위가 여러 일차에 있을 때 행을 공유해, 한 일차에서 삭제하면 다른 일차에서도
    // 사라지는 누수가 생긴다. 그 일차에 운동이 없으면 빈 화면(등록 안내)을 보여준다.
    getPlanForDayTones(dayIndex, tones),
    getConditioningForFocus(primaryTone),
    getDailyConditioning(todayYmd),
    getTodayCompletedItems(todayYmd),
    getTodayCompletedConditioning(todayYmd),
    getLastExerciseValues(),
    // 과부하 추천의 근거. `getLastExerciseValues` 와 **같은 조회**(cache)라 왕복이 안 는다.
    getRecentDoneRecords(),
    // 그 조회가 실패했나(같은 cache — 왕복 0). 실패하면 아래에서 "계획값으로 보인다"고 알린다.
    recentDoneLoadFailed(),
    // 목표 횟수 기준(경력)을 처방과 맞추기 위해. 상위 page 가 이미 부른 cache() 라 왕복 0.
    getUserProfile(),
    isAiFeatureEnabled("helssu-coach"), // 운동 모드 안 'AI 자세 분석'(디버그 계정)
    isAiFeatureEnabled("equipment-scan"), // '운동 시작' 왼쪽 기구 스캔(디버그 계정)
    getCurrentGym(),
    // 운동 순서 정리(라이트, 2026-10-28) — 오늘만 정한 순서와 라이트 여부.
    getTodayOrder(todayYmd),
    getFitAccess(),
    // 런닝 이어하기(2026-10-28) — 워밍업·마무리를 지난번 실제 값으로 채울 근거(180일).
    getRecentConditioningRecords(todayYmd),
  ]);

  // 본운동: 부위별로 daily_plan override 있으면 그것, 없으면 기본 plan
  // 멀티 부위 일자에서도 부위마다 독립적으로 판단하여 합친다.
  const dailyByFocus = new Map<string, typeof dailyPlan>();
  for (const row of dailyPlan) {
    const arr = dailyByFocus.get(row.focus) ?? [];
    arr.push(row);
    dailyByFocus.set(row.focus, arr);
  }
  // 부위별 plan 을 tones 순서로 이어 붙임(부위 그룹 순서).
  const groupedPlan = tones.flatMap((t, idx) => {
    const overrides = dailyByFocus.get(t);
    if (overrides && overrides.length > 0) {
      return overrides.map((d) => ({
        id: d.id,
        focus: d.focus,
        position: d.position,
        exerciseId: d.exerciseId,
        equipment: d.equipment,
        sets: d.sets,
        reps: d.reps,
        weightKg: d.weightKg,
        setDetails: d.setDetails,
        memo: d.memo,
        supersetGroup: d.supersetGroup,
      }));
    }
    // 밀린 날은 담지 않은 부위의 기본 본운동을 자동으로 채우지 않는다.
    return blankDefaults ? [] : defaultPlansPerTone[idx];
  });
  // 부위 경계를 넘어 드래그하면 전역 position 으로 재정렬돼 있으므로 그 순서를 따른다.
  // (기본 상태는 그룹 순서 유지 — orderMainPlan 참고)
  // 순서 정리로 '오늘만' 정한 순서가 있으면 그 순서(루틴 position 은 그대로 — 원칙 #2).
  const orderedPlan = applyTodayOrder(orderMainPlan(groupedPlan), todayOrder);
  // 같은 루틴(오늘과 부위 묶음이 같은 날, 예: 가슴+팔)이 돌아온 지난 날짜들 — 그날 값으로 운동모드를 채운다
  // (2026-10-28 사용자: "저번에도 가슴 팔 루틴이 있을거잖아 … 나머지 운동들도 마찬가지야").
  const sameDates = sameRoutineDates(doneRecords, tones, todayYmd);
  const lastSame = lastValuesByExercise(doneRecords, sameDates);
  // A: 비고정 모드면 운동별 '마지막 실제값'(가장 최근 완료 스냅샷)으로 미리 채운다 —
  // 루틴이 다시 돌아오거나 운동모드에 다시 들어가도 지난번 무게/횟수/세트로 시작한다.
  // (고정 모드는 사용자가 등록한 값을 그대로 유지.)
  const activePlan = lockWeightReps
    ? orderedPlan
    : orderedPlan.map((p) => {
        // 🔴 무조건 같은 루틴(부위 묶음이 같은 날)의 값만(2026-10-28 사용자 "무조건 같은 루틴꺼 가져와야돼").
        //    같은 루틴을 처음 하는 날은 다른 루틴 값을 끌어오지 않고 루틴에 정한 값으로 시작한다.
        const last = lastSame.get(p.exerciseId);
        if (!last) return p;
        // 세트별(피라미드 등)까지 지난번 그대로 — 추천 피라미드는 내 지난번 무게로 다시 만든다(pyramid.ts).
        const grid = weightGridKg(p.exerciseId, p.equipment, stepOverrideFor(weightSteps, p.exerciseId)) ?? 1;
        return { ...p, ...prefillFromLast({ sets: p.sets, reps: p.reps, weightKg: p.weightKg, setDetails: p.setDetails ?? null }, last, grid) };
      });

  /**
   * 종목별 과부하 추천 — 무게를 정하는 그 순간(운동모드)에 보이게 서버에서 미리 만든다.
   *
   * ⚠ 목표 횟수는 **미리채움 전(`orderedPlan`)** 의 계획값을 쓴다. `activePlan` 은 지난번
   * 실제 횟수로 덮여 있어서, 그걸 목표로 넘기면 "지난번 = 목표" 가 되어 매번 '목표 달성 →
   * 증량' 이 걸린다(스스로를 만족시키는 목표).
   */
  const adviceByExercise = buildAdviceMap(
    doneRecords,
    orderedPlan.map((p) => ({
      exerciseId: p.exerciseId,
      equipment: p.equipment,
      targetReps: lockWeightReps ? p.reps : null,
    })),
    profile?.experience ?? "beginner",
    weightSteps,
  );

  // 완료 판정 + 완료 보존(고스트) — 완료 기록을 행에 1:1 배정해 과매칭을 막는다.
  // (같은 운동이 한 부위에 2개 있어도 완료 기록 수만큼만 done. 1개만 완료하면 1개만 done.)
  const mainRecords = completedItems.map((c) => ({
    id: c.exerciseRowId,
    key: exerciseCompletionKey(c.focus, c.exerciseId),
    status: c.status,
  }));
  const {
    statusById: mainStatusById,
    usedRecord,
    recordIndexById: mainRecordIndexById,
  } = assignCompletions(
    activePlan.map((p) => ({
      id: p.id,
      key: exerciseCompletionKey(p.focus, p.exerciseId),
    })),
    mainRecords,
  );

  /**
   * 칼로리용 '유효 세트수'. 완료된 본운동은 계획 기본 세트가 아니라 '실제로 한 세트수'
   * (완료 스냅샷)로 계산해, 운동모드·캘린더와 값이 일치하게 한다(비고정 모드에서 세트를
   * 바꿔 완료해도 바깥 칼로리가 운동모드와 같아진다). 완료 전엔 계획값(예상)을 쓴다.
   */
  const effMainSets = (rowId: string, planSets: number): number => {
    if (mainStatusById.get(rowId) !== "done") return planSets;
    const idx = mainRecordIndexById.get(rowId);
    const snap = idx != null ? completedItems[idx]?.sets : null;
    return typeof snap === "number" && snap > 0 ? snap : planSets;
  };
  // 활성 행에 배정되지 않은 완료 기록 → 고스트(부위를 '오늘만 바꾸기'로 바꿔 빠졌지만
  // 오늘 완료한 운동). 렌더 가능(exerciseId 있음)·키 중복 제거.
  const seenGhost = new Set<string>();
  const ghostPlan = completedItems
    .filter((c, i) => {
      if (usedRecord[i] || !c.exerciseId) return false;
      const key = exerciseCompletionKey(c.focus, c.exerciseId);
      if (seenGhost.has(key)) return false;
      seenGhost.add(key);
      return true;
    })
    .map((c, i) => {
      // 고스트 행 상태도 등록(자기 행 id = 완료 기록 row id).
      mainStatusById.set(c.exerciseRowId, c.status);
      return {
        id: c.exerciseRowId,
        focus: c.focus ?? primaryTone,
        position: 1_000_000 + i, // 항상 맨 뒤(완료 묶음)
        exerciseId: c.exerciseId as string,
        equipment: c.equipment,
        sets: c.sets,
        reps: c.reps,
        weightKg: c.weightKg,
        setDetails: c.setDetails,
        memo: null as string | null,
        // 이미 완료해 아래로 내려간 운동 — 묶음 진행은 끝났으니 단독으로 둔다.
        supersetGroup: null as number | null,
      };
    });
  // 활성 운동(위) + 완료로 남은 운동(아래) 순. 이후 계산은 이 합본을 기준으로 한다.
  const plan = [...activePlan, ...ghostPlan];
  const usingDailyPlan = tones.some((t) => dailyByFocus.has(t));

  // 본운동 시범 미디어(관리자 등록) — 가이드 큐에서 표출.
  // 오늘 목록이 정해진 뒤 id 로 조회하면 왕복이 한 번 더 붙어 '오늘 할 운동'이 늦게 뜬다.
  // 전량 맵은 페이지가 첫 왕복과 함께 미리 시작해 두므로(page.tsx) 여기선 기다림이 없다.
  const mediaMap = await getExerciseMediaMapAll();

  const baseWarmupRows =
    daily.warmup.length > 0
      ? daily.warmup
      : blankDefaults
        ? []
        : defaults.warmup;
  const baseCooldownRows =
    daily.cooldown.length > 0
      ? daily.cooldown
      : blankDefaults
        ? []
        : defaults.cooldown;
  const isDailyWarmup = daily.warmup.length > 0;
  // 마무리운동: 러닝 자동기록만 얹힌 경우(기본값 + 러닝)는 '오늘만'으로 표시하지 않는다.
  // (러닝을 기록만 했는데 마무리운동을 바꾼 것처럼 보이던 문제 수정.)
  const isDailyCooldown = showsDailyCooldownBadge(daily.cooldown, defaults.cooldown);

  // 워밍업/마무리 완료도 본운동과 똑같이 '행에 1:1 배정'한다(과매칭 방지). 같은 항목이
  // 여러 개(예: 경사·속도만 다른 쿨다운 러닝 3개)여도 완료 기록 수만큼만 done — 하나를
  // 완료해도 나머지 형제 행은 미완료로 남는다. (예전엔 (종류:항목) 키 폴백을 행마다
  // 독립으로 봐서, 러닝 1개만 완료해도 같은 러닝 전부 완료로 떴다.)
  const condRecords = completedCond.map((c) => ({
    id: c.sourceRowId,
    key: conditioningCompletionKey(c.kind, c.itemId),
    status: c.status,
  }));
  const activeCondRows = [...baseWarmupRows, ...baseCooldownRows];
  const {
    statusById: condStatusById,
    usedRecord: condUsed,
    recordIndexById: condRecordIndexById,
  } = assignCompletions(
    activeCondRows.map((r) => ({
      id: r.id,
      key: conditioningCompletionKey(r.kind, r.itemId),
    })),
    condRecords,
  );

  /** 완료된 컨디셔닝의 '실제 한 값'(스냅샷) — 운동모드에서 시간·속도를 바꿔 완료했으면
   *  그 값으로 칼로리를 계산해 운동모드·캘린더와 일치시킨다. 완료 전엔 행 기본값. */
  const condDoneSnap = (rowId: string) => {
    if (condStatusById.get(rowId) !== "done") return null;
    const idx = condRecordIndexById.get(rowId);
    return idx != null ? (completedCond[idx] ?? null) : null;
  };

  // 완료 보존(본운동과 동일): 활성 행에 배정되지 않은 완료 기록(루틴을 바꿔 오늘 목록에서
  // 빠졌지만 오늘 완료한 종목)을 완료 행으로 함께 보여준다. (종류:항목) 키 중복은 제외.
  const condGhostSeen = new Set<string>();
  function withCondGhosts(
    kind: "warmup" | "cooldown",
    baseRows: ConditioningRow[],
  ): ConditioningRow[] {
    const ghosts = completedCond
      .filter((c, i) => {
        if (c.kind !== kind || condUsed[i]) return false;
        // 런닝모드 기록(마무리 러닝)은 목록에 표시하지 않는다 — 캘린더·운동점수에만 남긴다.
        // 런닝모드 런닝은 '플랜 행' 없이 완료기록만 있어 여기서 고스트로 되살아나던 것(#17)을
        // 막는다. 루틴/오늘만 편집으로 추가한 마무리 러닝은 base 행이라 그대로 보인다. (#16/18)
        if (c.itemId === "running") return false;
        const key = conditioningCompletionKey(c.kind, c.itemId);
        if (condGhostSeen.has(key)) return false;
        condGhostSeen.add(key);
        return true;
      })
      .map((c, i) => {
        // 고스트 자기 행 상태 등록(자기 행 id = 완료 기록 source_row_id).
        condStatusById.set(c.sourceRowId, c.status);
        return {
          id: c.sourceRowId,
          focus: primaryTone,
          kind: c.kind,
          position: 1_000_000 + i, // 항상 맨 뒤(완료 묶음)
          itemId: c.itemId,
          durationMin: c.durationMin,
          speed: c.speed,
          incline: c.incline,
          sets: c.sets,
          reps: c.reps,
          memo: null,
        };
      });
    return [...baseRows, ...ghosts];
  }
  // 런닝 이어하기(2026-10-28) — 루틴 행(오늘만 편집이 아닌 행)은 지난번 실제 시간·속도·경사로 채운다.
  // 고정 모드(lockWeightReps)는 근력처럼 루틴 값 그대로. 오늘만 편집한 행은 사용자가 정한 값이라 그대로.
  // routine_conditioning 은 바꾸지 않는다(원칙 #2) — 오늘 뛴 값이 다음 번 '지난번'이 된다.
  // 🔴 무조건 같은 루틴 날의 기록만(가슴+팔 날엔 지난 가슴+팔 날 뛴 값). 없으면 루틴 값 그대로.
  const carrySame = buildCarryIndex(recentCond.filter((r) => sameDates.has(r.forDate)));
  function carryRows(kind: "warmup" | "cooldown", rows: ConditioningRow[], isDaily: boolean): ConditioningRow[] {
    if (lockWeightReps || isDaily) return rows;
    return rows.map((r) => {
      const eff = effectiveValues(r);
      const input = { id: r.id, kind, itemId: r.itemId, durationMin: eff.duration, speed: eff.speed, incline: eff.incline };
      const params = getConditioningItem(r.itemId)?.params ?? [];
      const c = carryConditioning(input, params, carrySame);
      if (!c.carriedFrom) return r;
      return { ...r, durationMin: c.durationMin, speed: c.speed, incline: c.incline };
    });
  }
  const warmupRows = withCondGhosts("warmup", carryRows("warmup", baseWarmupRows, isDailyWarmup));
  // 런닝모드 기록은 목록에 안 뜬다(완료기록만 → 위 고스트 필터에서 제외). 루틴/오늘만 편집으로
  // 추가한 마무리 러닝은 base 행이라 그대로 보인다. (#16/17/18)
  const cooldownRows = withCondGhosts("cooldown", carryRows("cooldown", baseCooldownRows, daily.cooldown.length > 0));

  const w = weightKg ?? DEFAULT_WEIGHT_KG;

  // Main 행 변환
  const items: TodayPlanItem[] = plan.map((item) => {
    const catalog = getCatalogExercise(item.exerciseId);
    return {
    id: item.id,
    exerciseId: item.exerciseId,
    equipment: item.equipment,
    name: catalog?.name ?? item.exerciseId,
    // 세부근육 배지를 클라이언트가 카탈로그 없이 뽑게 — 여기서 같이 내려준다.
    target: catalog?.target ?? "",
    equipmentLabel: EQUIPMENT_LABELS[item.equipment],
    // 완료된 운동은 실제 한 세트수로 표시(칼로리도 그 값으로 계산됨).
    sets: effMainSets(item.id, item.sets),
    reps: item.reps,
    weightKg: item.weightKg,
    setDetails: item.setDetails,
    focus: item.focus,
    memo: item.memo,
    };
  });
  // 완료 상태 — assignCompletions 로 행에 1:1 배정된 결과(과매칭 없음).
  const mainDoneIds = plan
    .filter((p) => mainStatusById.get(p.id) === "done")
    .map((p) => p.id);
  const mainSkippedIds = plan
    .filter((p) => mainStatusById.get(p.id) === "skipped")
    .map((p) => p.id);
  const mainSkipSet = new Set(mainSkippedIds);
  const mainDoneSet = new Set(mainDoneIds);

  // 운동 순서 정리(라이트, 2026-10-28) — 남은 운동만 다시 짠다. 끝낸·건너뛴 운동은 자리를 지킨다.
  // 무료 회원도 계산은 한다(잠금 화면에 "연속 3 → 0" 까지 보여 준다). 계산은 카탈로그 표만 — AI 없음.
  const lookups = orderLookups();
  const orderSuggestion = suggestOrder(
    activePlan.map((p) => ({
      id: p.id,
      exerciseId: p.exerciseId,
      supersetGroup: (p as { supersetGroup?: number | null }).supersetGroup ?? null,
      locked: mainDoneSet.has(p.id) || mainSkipSet.has(p.id),
    })),
    lookups,
  );
  const REASON_TEXT: Record<OrderReason, string> = { "heavy-first": "무거운 운동 먼저", spread: "부위 띄우기", "small-last": "작은 근육 끝에" };
  const orderPreview: OrderPreview | null = orderSuggestion
    ? {
        ids: orderSuggestion.ids,
        rows: orderSuggestion.ids.map((id, to) => {
          const row = activePlan.find((p) => p.id === id)!;
          const part = lookups.bodyPartOf(row.exerciseId);
          const move = orderSuggestion.moves.find((m) => m.id === id);
          return {
            id,
            name: getCatalogExercise(row.exerciseId)?.name ?? row.exerciseId,
            part,
            partLabel: BODY_PART_LABEL[part],
            moved: move ? to - move.from : 0,
            reason: move ? REASON_TEXT[move.reason] : null,
          };
        }),
        streaksBefore: orderSuggestion.streaksBefore,
        streaksAfter: orderSuggestion.streaksAfter,
        costBefore: orderSuggestion.costBefore,
        costAfter: orderSuggestion.costAfter,
        singlePart: orderSuggestion.singlePart,
      }
    : null;
  const sameRun = longestSamePartRun(
    activePlan.filter((p) => !mainDoneSet.has(p.id) && !mainSkipSet.has(p.id)).map((p) => p.exerciseId),
    lookups.bodyPartOf,
  );
  const orderWarn = sameRun && sameRun.length >= 3 ? { partLabel: BODY_PART_LABEL[sameRun.part], length: sameRun.length } : null;

  // Conditioning 행 변환 (warmup/cooldown 공용 빌더) — rowId 기준
  function buildCondItems(rows: ConditioningRow[]) {
    const doneIds: string[] = [];
    const skippedIds: string[] = [];
    // 완료는 assignCompletions 로 행에 1:1 배정된 결과(condStatusById)로만 판정한다.
    // 행 id 로 직접 조회 — 키 폴백/배정은 위에서 이미 끝났다(과매칭 없음).
    const items: TodayConditioningItem[] = rows.map((r) => {
      const item = getConditioningItem(r.itemId);
      const name = item?.name ?? r.itemId;
      const detail = formatDetail(r, item) || "—";
      const eff = effectiveValues(r);
      const st = condStatusById.get(r.id);
      // 완료된 컨디셔닝은 운동모드에서 실제 한 시간·속도(스냅샷)로 칼로리 계산(값 일치).
      const snap = condDoneSnap(r.id);
      // 이 행을 완료로 만든 '기록'의 id. 런닝모드 기록처럼 행 id 가 아닌 기록이 키로
      // 배정됐을 수 있어, 완료취소 때 그 기록 1건만 지우도록 함께 내려보낸다.
      const recIdx = condRecordIndexById.get(r.id);
      const completionRowId =
        st === undefined
          ? null
          : recIdx != null
            ? (completedCond[recIdx]?.sourceRowId ?? r.id)
            : r.id;
      const kDur = snap?.durationMin ?? eff.duration;
      const kSpeed = snap?.speed ?? eff.speed;
      // 경사도 넣는다 — 캘린더·다짐·그룹(burn.ts)과 같은 kcal 이 나오게.
      const kIncline = snap?.incline ?? eff.incline;
      const kcal = Math.round(
        estimateConditioningKcal(w, r.itemId, kDur, kSpeed, kIncline),
      );
      if (st === "done") doneIds.push(r.id);
      else if (st === "skipped") skippedIds.push(r.id);
      return {
        rowId: r.id,
        itemId: r.itemId,
        name,
        detail,
        kcal,
        durationMin: eff.duration,
        speed: eff.speed,
        incline: eff.incline,
        sets: eff.sets,
        reps: eff.reps,
        memo: r.memo,
        completionRowId,
      };
    });
    return { items, doneIds, skippedIds };
  }
  const warm = buildCondItems(warmupRows);
  const cool = buildCondItems(cooldownRows);
  const warmSkipSet = new Set(warm.skippedIds);
  const coolSkipSet = new Set(cool.skippedIds);
  const warmDoneSet = new Set(warm.doneIds);
  const coolDoneSet = new Set(cool.doneIds);

  // 오늘 진행률(개수 기준). kcal 은 종목마다 무게가 달라 "몇 개 남았나"를 못 말한다 —
  // 사람이 보는 값은 개수다. 세는 규칙은 순수 모듈(today-progress)에만 둔다.
  const progress = todayProgress({
    total: warm.items.length + plan.length + cool.items.length,
    done:
      warm.items.filter((i) => warmDoneSet.has(i.rowId)).length +
      plan.filter((pp) => mainDoneSet.has(pp.id)).length +
      cool.items.filter((i) => coolDoneSet.has(i.rowId)).length,
    skipped:
      warm.items.filter((i) => warmSkipSet.has(i.rowId)).length +
      plan.filter((pp) => mainSkipSet.has(pp.id)).length +
      cool.items.filter((i) => coolSkipSet.has(i.rowId)).length,
  });

  // 소모 칼로리 — 진행 카드에 작게(2026-10-07 다시). 본운동은 끝낸 건 실제 세트, 아니면 계획 세트.
  const kcal = todayKcal([
    ...warm.items.map((i) => ({ kcal: i.kcal, done: warmDoneSet.has(i.rowId), skipped: warmSkipSet.has(i.rowId) })),
    ...plan.map((pp) => ({
      kcal: strengthKcalForCompletion(w, pp.exerciseId, effMainSets(pp.id, pp.sets)),
      done: mainDoneSet.has(pp.id),
      skipped: mainSkipSet.has(pp.id),
    })),
    ...cool.items.map((i) => ({ kcal: i.kcal, done: coolDoneSet.has(i.rowId), skipped: coolSkipSet.has(i.rowId) })),
  ]);

  // 가이드 운동 큐 — 워밍업 → 본운동 → 마무리 순서로 '모든' 항목을 담는다.
  // (완료/스킵 제외는 클라이언트 타이머가 서버 상태 + 로컬 오버라이드로 필터한다.
  //  서버에서 미리 빼면, 휴식 취소 후 바로 시작 시 그 운동이 큐에 없어서 안 뜬다.)
  const doneOrSkippedIds: string[] = [];
  const queueItems: GuidedItem[] = [];
  for (const wi of warm.items) {
    if (warmDoneSet.has(wi.rowId) || warmSkipSet.has(wi.rowId))
      doneOrSkippedIds.push(wi.rowId);
    const ci = getConditioningItem(wi.itemId);
    queueItems.push({
      kind: "warmup",
      rowId: wi.rowId,
      itemId: wi.itemId,
      name: wi.name,
      subtitle: wi.detail,
      method: ci?.method ?? [],
      durationMin: wi.durationMin,
      speed: wi.speed,
      incline: wi.incline,
      sets: wi.sets,
      reps: wi.reps,
      memo: wi.memo,
    });
  }
  // 🔴 묶음 번호는 편집기에서 부위별로 매겨진다 — 저장된 번호를 그대로 믿으면
  //    가슴 1번과 등 1번이 큐에서 맞닿았을 때 한 묶음으로 보인다. 여기서 다시 매긴다.
  const supersetIds = normalizeGroups(plan);
  for (const [planIndex, p] of plan.entries()) {
    if (mainDoneSet.has(p.id) || mainSkipSet.has(p.id))
      doneOrSkippedIds.push(p.id);
    const ex = getCatalogExercise(p.exerciseId);
    const repUnit = isTimedExercise(p.exerciseId) ? "초" : "회";
    const subtitle =
      p.setDetails && p.setDetails.length > 0
        ? `${EQUIPMENT_LABELS[p.equipment]} · ${summarizeSetDetails(p.setDetails)}`
        : `${EQUIPMENT_LABELS[p.equipment]} · ${p.sets}세트 × ${p.reps}${repUnit}${
            p.weightKg !== null ? ` · ${p.weightKg}kg` : " · 맨몸"
          }`;
    queueItems.push({
      kind: "main",
      rowId: p.id,
      exerciseId: p.exerciseId,
      equipment: p.equipment,
      focus: p.focus,
      name: ex?.name ?? p.exerciseId,
      target: ex?.target ?? "",
      subtitle,
      // 확장 카탈로그(1,237개)의 운동법은 클라 번들에서 뺐다 — 서버에서 붙여 내려보낸다.
      method: methodSteps(p.exerciseId, p.equipment),
      // 휴식 카드의 '조심' 한 줄(한 줄 코치) — 운동별 주의 사항, 없으면 동작 유형별 초보 팁.
      caution: cautionFor(p.exerciseId),
      // 음성 코치가 세트마다 읽는 요령(최대 3개) — 운동별 꿀팁, 없으면 동작 큐.
      cues: exerciseSummary(p.exerciseId).cues,
      // 처음 하는 운동이면 첫 세트 전 '준비 3가지' 카드(한 줄 코치 2단계). 해 본 운동은 null.
      intro: isFirstTimeExercise(doneRecords, p.exerciseId, todayYmd)
        ? introStepsFor(p.exerciseId, methodSteps(p.exerciseId, p.equipment))
        : null,
      sets: p.sets,
      reps: p.reps,
      weightKg: p.weightKg,
      // 세트별 무게 — 드롭세트면 운동모드가 휴식을 건너뛴다.
      setDetails: p.setDetails,
      memo: p.memo,
      // 다음 세션 추천(2.2). 기록이 없는 종목은 null — 붙일 말이 없다.
      advice: adviceByExercise[p.exerciseId] ?? null,
      substitutes:
        adviceByExercise[p.exerciseId]?.action === "rest"
          ? recommendExerciseSubstitutes(
              p.exerciseId,
              p.equipment,
              allExercisesForFocus(p.focus as FocusTone),
              gym ? new Set(gym.equipmentIds) : null,
            )
          : [],
      media: selectExerciseMedia(mediaMap.get(p.exerciseId), p.equipment),
      supersetGroup: supersetIds[planIndex],
    });
  }
  for (const ci2 of cool.items) {
    if (coolDoneSet.has(ci2.rowId) || coolSkipSet.has(ci2.rowId))
      doneOrSkippedIds.push(ci2.rowId);
    const cat = getConditioningItem(ci2.itemId);
    queueItems.push({
      kind: "cooldown",
      rowId: ci2.rowId,
      itemId: ci2.itemId,
      name: ci2.name,
      subtitle: ci2.detail,
      method: cat?.method ?? [],
      durationMin: ci2.durationMin,
      speed: ci2.speed,
      incline: ci2.incline,
      sets: ci2.sets,
      reps: ci2.reps,
      memo: ci2.memo,
    });
  }

  return (
    // 편집모드(TodayEditScope)는 부모(page.tsx)가 7일 그리드까지 함께 감싼다 →
    // '편집하기' 하나로 본운동·컨디셔닝·하단 7일 순서변경을 모두 제어.
    <RestTimerProvider sound={restSound} haptic={restHaptic}>
      <TodayOrderScope>
        <section className="space-y-3">
          {historyFailed && !lockWeightReps ? (
            <p role="status" className="rounded-xl bg-warn/10 px-3 py-2 text-xs font-semibold text-warn" data-testid="history-load-failed">
              지난 기록을 불러오지 못해 무게·횟수가 계획값으로 보여요. 잠시 뒤 새로고침해 주세요.
            </p>
          ) : null}
          {/* 섹션 제목 위계: h2(아이콘칩 + 굵게) → 하위 섹션 h3(같은 모양, 한 단계 작게).
              예전엔 여기만 회색 대문자 라벨이라 아래 '본운동/워밍업' 과 규칙이 달랐다. */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex flex-wrap items-center gap-2 text-base font-bold text-zinc-950 dark:text-zinc-100">
              오늘 할 운동
              {usingDailyPlan ? (
                <span className="whitespace-nowrap rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-white/[0.08] dark:text-zinc-300">
                  오늘만 변경됨
                </span>
              ) : null}
            </h2>
            <div className="flex flex-wrap items-center justify-end gap-2">
              {equipmentScan ? <EquipmentScanButton /> : null}
              <TodayEditBar />
            </div>
        </div>

        {/* 오늘 진행 + 운동 시작을 **한 장**에 — 진행 링이 주인공, 시작 버튼이 바로 아래.
            (2026-09-15 "싹 바꿔 달라": 진행 카드와 시작 버튼이 따로 떨어져 있던 구조를 합쳤다.) */}
        <div className="app-card space-y-2.5 p-3">
          <div className="flex items-center gap-3">
            <ProgressRing
              pct={progress.donePct}
              skippedPct={progress.skippedPct}
              label={`${progress.label}${progress.skippedLabel ? ` · ${progress.skippedLabel}` : ""}`}
            />
            {/* 진행은 숫자 한 줄 + 소모 칼로리 작은 한 줄(2026-10-07 사용자 요청으로 다시). */}
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold tabular-nums text-zinc-950 dark:text-zinc-50">{progress.label}</p>
              {progress.skippedLabel ? (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">{progress.skippedLabel}</p>
              ) : null}
              {kcal.total > 0 ? (
                <p className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400" data-testid="today-kcal">
                  {kcal.done.toLocaleString()} / 약 {kcal.total.toLocaleString()}kcal
                </p>
              ) : null}
            </div>
            <MarkAllDoneButton
              planRows={plan
                .filter((p) => !mainSkipSet.has(p.id) && !mainDoneSet.has(p.id))
                .map((p) => ({
                  rowId: p.id,
                  snapshot: {
                    exerciseId: p.exerciseId,
                    equipment: p.equipment,
                    sets: p.sets,
                    reps: p.reps,
                    weightKg: p.weightKg,
                    setDetails: p.setDetails,
                    focus: p.focus,
                  },
                }))}
              warmup={warm.items
                .filter(
                  (i) => !warmSkipSet.has(i.rowId) && !warmDoneSet.has(i.rowId),
                )
                .map((i) => ({
                  rowId: i.rowId,
                  itemId: i.itemId,
                  snapshot: {
                    durationMin: i.durationMin,
                    speed: i.speed,
                    incline: i.incline,
                  },
                }))}
              cooldown={cool.items
                .filter(
                  (i) => !coolSkipSet.has(i.rowId) && !coolDoneSet.has(i.rowId),
                )
                .map((i) => ({
                  rowId: i.rowId,
                  itemId: i.itemId,
                  snapshot: {
                    durationMin: i.durationMin,
                    speed: i.speed,
                    incline: i.incline,
                  },
                }))}
            />
          </div>

          {/* 운동 시작 — 이 탭의 주 행동. 진행 카드 안 맨 아래, 폭을 다 쓴다. */}
          <WorkoutSessionTimer
            queueItems={queueItems}
            doneOrSkippedIds={doneOrSkippedIds}
            hideVideos={hideVideos}
            showGuide={showGuide}
            indoorRun={indoorRun}
            weightKg={weightOrDefault(weightKg)}
            lockWeightReps={lockWeightReps}
            weightSteps={weightSteps}
            postureEnabled={postureEnabled}
          />
        </div>

        {/* 워밍업 */}
        <ConditioningSection
          kind="warmup"
          rowsCount={warmupRows.length}
          isDailyOverride={isDailyWarmup}
          items={warm.items}
          doneIds={warm.doneIds}
          skippedIds={warm.skippedIds}
          focus={primaryTone}
          dateYmd={todayYmd}
          lockWeightReps={lockWeightReps}
        />

        {/* 본운동 */}
        {/* 섹션 제목은 아이폰 그룹 목록처럼 작은 회색 글자 — 색 아이콘 칩은 뺐다. */}
        <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
          <h3 className="text-sm font-medium text-zinc-500 dark:text-zinc-400">본운동</h3>
          {plan.length > 0 ? (
            <OrderOrganizer preview={orderPreview} full={fitAccess.full} applied={todayOrder !== null} warn={null} />
          ) : null}
        </div>
        {plan.length > 0 && orderWarn && orderPreview && todayOrder === null ? (
          <OrderOrganizer preview={orderPreview} full={fitAccess.full} applied={false} warn={orderWarn} />
        ) : null}
        {plan.length === 0 ? (
          <div className="app-card p-3 text-center">
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              등록된 본운동이 없습니다
            </p>
            <Link
              href={registerHref}
              className="app-press mt-3 inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-brand px-5 text-sm font-semibold text-white dark:text-zinc-950"
            >
              <Plus aria-hidden="true" size={16} />
              운동 등록하기
            </Link>
          </div>
        ) : (
          <div>
            <SwipeHint />
            <TodayPlanList
              key={`plan-${plan.map((p) => p.id).join("|")}-${mainDoneIds.join(",")}-${mainSkippedIds.join(",")}`}
              focus={primaryTone}
              tones={tones}
              dayIndex={dayIndex}
              items={items}
              weightKg={weightKg}
              doneIds={mainDoneIds}
              skippedIds={mainSkippedIds}
              lockWeightReps={lockWeightReps}
              // 인라인 '운동 추가'의 부위 선택지 = **오늘 부위**(부위추가로 더한 것 포함).
              // 전체 부위를 여는 건 '직접 담기'(부위 제한 없음)이거나 오늘 부위가 아예
              // 없을 때뿐 — 안 고른 부위(등 등)가 선택지에 뜨면 안 된다.
              allowAllParts={
                registerHref.includes("direct=1") || tones.length === 0
              }
              selectedBlocks={selectedBlocks}
            />
          </div>
        )}

        {/* 마무리 */}
        <ConditioningSection
          kind="cooldown"
          rowsCount={cooldownRows.length}
          isDailyOverride={isDailyCooldown}
          items={cool.items}
          doneIds={cool.doneIds}
          skippedIds={cool.skippedIds}
          focus={primaryTone}
          dateYmd={todayYmd}
          lockWeightReps={lockWeightReps}
        />
        </section>
      </TodayOrderScope>
    </RestTimerProvider>
  );
}

/**
 * 오늘 진행 링(아이폰 활동 링 느낌) — 완료(브랜드) 위에 오늘 안 함(회색)을 이어 그린다.
 * 가운데 큰 숫자는 완료 비율(%).
 */
function ProgressRing({
  pct,
  skippedPct,
  label,
}: {
  pct: number;
  skippedPct: number;
  label: string;
}) {
  const size = 64;
  const stroke = 8;
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  const donePart = (len * Math.min(100, Math.max(0, pct))) / 100;
  const skipPart = (len * Math.min(100 - pct, Math.max(0, skippedPct))) / 100;
  return (
    <div className="relative shrink-0" role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--brand)" strokeOpacity={0.15} strokeWidth={stroke} />
        {skipPart > 0 ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="currentColor"
            className="text-zinc-400 dark:text-zinc-600"
            strokeWidth={stroke}
            strokeDasharray={`0 ${donePart} ${skipPart} ${len}`}
          />
        ) : null}
        {donePart > 0 ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--brand)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${donePart} ${len}`}
            className="transition-[stroke-dasharray] duration-500"
          />
        ) : null}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
        {Math.round(pct)}%
      </span>
    </div>
  );
}

function ConditioningSection({
  kind,
  rowsCount,
  isDailyOverride,
  items,
  doneIds,
  skippedIds,
  focus,
  dateYmd,
  lockWeightReps,
}: {
  kind: "warmup" | "cooldown";
  rowsCount: number;
  isDailyOverride: boolean;
  items: TodayConditioningItem[];
  doneIds: string[];
  skippedIds: string[];
  focus: string;
  dateYmd: string;
  lockWeightReps: boolean;
}) {
  const isWarm = kind === "warmup";
  const label = isWarm ? "워밍업" : "마무리 운동";

  return (
    <section>
      <div className="mb-1.5 flex items-center gap-2 px-1">
        <h3 className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
          {label}
        </h3>
        {isDailyOverride ? (
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-white/[0.08] dark:text-zinc-300">
            오늘만
          </span>
        ) : null}
      </div>

      {rowsCount === 0 ? (
        <p className="flex min-h-12 items-center justify-between border-t border-line px-1 text-sm text-zinc-500 dark:text-zinc-400">
          비어 있어요
          {/* 오늘 데이터 갱신과 SPA 이동의 경합을 피하고 전용 편집 화면을 새로 연다. */}
          <a href={`/plan/today?section=${kind}`} className="font-semibold text-brand">
            {label} 추가하기
          </a>
        </p>
      ) : (
        <TodayConditioningList
          key={`${kind}-${items.map((i) => i.rowId).join("|")}-${doneIds.join(",")}-${skippedIds.join(",")}`}
          kind={kind}
          items={items}
          doneIds={doneIds}
          skippedIds={skippedIds}
          iconTone={isWarm ? "amber" : "sky"}
          source={isDailyOverride ? "daily" : "default"}
          focus={focus}
          dateYmd={dateYmd}
          lockWeightReps={lockWeightReps}
        />
      )}
    </section>
  );
}

"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { useBackClose } from "@/lib/platform/use-back-close";
import { useRouter } from "next/navigation";
import { conditionSets, WORKOUT_CONDITIONS, type WorkoutCondition } from "./condition-volume";
import {
  Check,
  ChevronRight,
  Camera,
  Gauge,
  Link2,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  ScanLine,
  StickyNote,
  Timer,
  TrendingUp,
  Video,
  Volume2,
  VolumeX,
  X,
  History,
} from "lucide-react";

import { setExerciseStatusAction } from "@/features/routine/exercise-completion-actions";
import { updateExerciseMemoAction } from "@/features/routine/plan-actions";
import { setConditioningStatusAction } from "@/features/routine/conditioning-completion-actions";
import { updateConditioningMemoAction } from "@/features/routine/conditioning-actions";
import {
  getConditioningItem,
  PARAM_LABEL,
  PARAM_UNIT,
} from "@/features/routine/conditioning-catalog";
import {
  activeProgress,
  adjacentActiveIndex,
} from "@/features/workout-timer/queue-filter";
import {
  nextInSuperset,
  restReturnIndex,
  supersetLabel,
} from "@/features/workout-timer/superset";
import { useTodayOrder } from "@/features/routine/components/today-order-scope";
import { useRestActive, useRestTimer } from "@/features/workout-timer/rest-timer";
import {
  REST_PRESETS,
  formatRest,
  isLastSet,
  setProgressLabel,
  minSelectableSets,
  clampTotalSets,
} from "@/features/workout-timer/rest-logic";
import { restSecAfterSet } from "@/features/routine/set-scheme";
import type { SetDetail } from "@/features/routine/set-details";
import { stepOverrideFor } from "@/features/routine/weight-steps";
import { WeightStepPicker } from "@/features/routine/components/weight-step-picker";
import {
  ExercisePhotoDemo,
  ExerciseTutorial,
} from "@/features/workout-timer/exercise-photo-demo";
import {
  MuscleBodyInset,
  MuscleBodyModal,
} from "@/features/workout-timer/muscle-body-view";
import { PostureAnalyzer } from "@/features/coach/components/posture-analyzer";
import { TeachingComposeModal } from "@/features/teaching/components/teaching-compose";
import {
  getMainEdit,
  syncMainEdit,
  type MainEdit,
  setMainEdit,
  getCondEdit,
  setCondEdit,
  getSetsDone as loadSetsDone,
  setSetsDone as saveSetsDone,
  getActiveRow,
  setActiveRow,
  clearActiveRow,
} from "@/features/workout-timer/workout-edit-store";
import { exerciseCompletionKey } from "@/features/routine/completion-match";
import {
  conditioningPhotoFrames,
  exercisePhotoFrames,
} from "@/features/workout-timer/exercise-photo-map";
import {
  isTimedExercise,
  holdSecondsFromReps,
  formatHold,
} from "@/features/routine/timed-exercises";
import { DEFAULT_WEIGHT_KG } from "@/features/routine/default-weight";
import { SlideToConfirm } from "@/features/workout-timer/slide-to-confirm";
import { IndoorRunPanel, type IndoorRunHandle, type IndoorRunResult } from "@/features/workout-timer/indoor-run-panel";
import { isIndoorRunItem, MIN_RUN_RECORD_SEC, recordedMinutes } from "@/features/workout-timer/indoor-run-progress";
import { saveFinishedRun } from "@/features/running/run-save";
import { MediaEmbed } from "@/features/exercises/components/media-embed";
import { useIsDark } from "@/features/theme/use-is-dark";
import { nextVideoUrl, RUNNING_MEDIA } from "@/features/workout-timer/next-video";
import { NextVideoPreload, useDelayedPreload } from "@/features/workout-timer/next-video-preload";
import type { MediaKind } from "@/features/exercises/exercise-media";
import { OverloadHint } from "@/features/routine/components/overload-hint";
import type { OverloadAdvice } from "@/features/routine/overload-advice";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { callIdempotentAction } from "@/lib/actions/resilient-action";
import { seoulYmd } from "@/features/routine/data";
import { enqueuePending } from "@/lib/offline/pending-queue";
import type { PendingWrite } from "@/lib/offline/pending-writes";
import { reportAppEvent } from "@/lib/observability/report-client";
import { implementFor, weightGridKg, weightStepKg } from "@/features/routine/progress";
import { implementInfo, perHandKg } from "@/features/routine/load-implement";
import {
  motionPhaseAt,
  motionSpecForUrl,
  nextSetHint,
  slotOfPhase,
  type CaptionSlot,
} from "@/features/workout-timer/motion-caption";
import {
  MotionCaptionLine,
  usePhotoSlot,
  useTimedSlot,
} from "@/features/workout-timer/motion-caption-line";
import {
  cueForSet,
  readWorkoutVoice,
  speechForNextExercise,
  speechForNextSet,
  speechForSetStart,
  writeWorkoutVoice,
} from "@/features/workout-timer/workout-voice";
import { recordedSetDetails, replaceRemainingSets, scrubSteps, setValueAt, type SetValue } from "@/features/workout-timer/set-target";
import { RemainingSetsEditor } from "@/features/workout-timer/remaining-sets-editor";
import { progressSnapshot, withSetDone } from "@/features/workout-timer/set-progress";
import { recordSetProgressAction } from "@/features/routine/set-progress-actions";
import { speak, stopSpeaking } from "@/features/workout-timer/speech";
import { RepCameraSheet } from "@/features/workout-timer/rep-camera-sheet";
import { checkNewRecord, newRecordMessage } from "@/features/routine/personal-record";
import { getPersonalBestsAction } from "@/features/routine/personal-record-actions";
import { repKindFor } from "@/features/workout-timer/rep-counter";
import { PlateHint } from "@/features/routine/components/plate-hint";
import { replaceExerciseTodayOnlyAction } from "@/features/routine/daily-plan-actions";
import type { ExerciseSubstitute } from "@/features/routine/exercise-substitutes";

/**
 * 무게를 **눈금**(`weightGridKg`)에 맞춘다 — 증량 단위(step)가 아니다.
 * 덤벨 2개는 4kg 씩 오르내리지만 10kg(한 손 5kg)도 들 수 있는 무게라, 단위 격자로
 * 맞추면 계획해 둔 무게가 조용히 12kg 로 바뀐다.
 */
function normalizeWeightKg(value: number | null, grid: number): number | null {
  if (value === null) return null;
  return Math.max(grid, Math.round((Math.round(value / grid) * grid) * 100) / 100);
}

/** 가이드 큐의 한 항목. 본운동·워밍업·마무리 통합 표현. */
export type GuidedItem =
  | {
      kind: "main";
      rowId: string;
      exerciseId: string;
      equipment: string;
      focus: string;
      name: string;
      /** 자극 부위 문구 — '자극 부위' 인체 그림이 카탈로그 없이 근육을 찾는 데 쓴다. */
      target: string;
      subtitle: string;
      method: string[];
      /** 휴식 중 '조심' 한 줄(한 줄 코치). 없으면 안 보인다. */
      caution?: string | null;
      /** 처음 하는 운동의 '준비 3가지'(한 줄 코치 2단계). 해 본 운동이면 null. */
      intro?: string[] | null;
      /** 음성 코치가 세트 시작 때 읽는 요령(한 줄 코치 3단계). */
      cues?: string[];
      sets: number;
      reps: number;
      weightKg: number | null;
      /**
       * 세트별 무게·횟수(드롭세트·피라미드 등). null = 균일 세트.
       * 휴식 판단에 쓴다 — 드롭세트는 쉬지 않고 이어 가야 한다.
       */
      setDetails?: SetDetail[] | null;
      /** 개인 메모. null = 없음. */
      memo: string | null;
      /**
       * 다음 세션 과부하 추천(로드맵 2.2). 서버가 완료 기록을 보고 미리 만들어 준다.
       * null = 아직 이 운동 기록이 없어 판단할 게 없다.
       */
      advice: OverloadAdvice | null;
      /** 장기 정체 시 같은 부위에서 고른 오늘만 대체 후보. */
      substitutes?: ExerciseSubstitute[];
      /** 관리자 등록 시범 미디어. null = 없음(기본 일러스트 사용). */
      media: { url: string; kind: MediaKind; darkUrl?: string } | null;
      /**
       * 슈퍼세트 묶음 번호(큐 기준으로 정규화된 값). 같은 값이 **붙어 있으면** 한 묶음.
       * null = 단독 운동.
       */
      supersetGroup: number | null;
    }
  | {
      kind: "warmup" | "cooldown";
      rowId: string;
      itemId: string;
      name: string;
      subtitle: string;
      method: string[];
      durationMin: number | null;
      speed: number | null;
      incline: number | null;
      sets: number | null;
      reps: number | null;
      /** 개인 메모. null = 없음. */
      memo: string | null;
    };

/** 저장 실패 항목 — 배너 표시 + 재시도용. */
type SaveFailure = {
  key: string;
  name: string;
  status: "done" | "skipped";
  captured: GuidedItem;
  error: string;
};

/** 항목별 안정 키 — 같은 행의 실패는 하나로 합쳐 중복 배너 방지. */
function failureKey(item: GuidedItem): string {
  return item.kind === "main"
    ? `main:${item.rowId}`
    : `${item.kind}:${item.rowId}:${item.itemId}`;
}

/**
 * 오프라인 대기 큐에 담을 모양으로 바꾼다.
 *
 * 🔴 `forDate` 를 **여기서** 박는다. 큐는 나중에 올라가는데 날짜를 서버에 맡기면
 * 자정 넘겨 동기화된 세트가 하루 밀린다(주간 세트·부위 밸런스가 통째로 어긋난다).
 * 지금 누른 순간의 서울 날짜가 맞는 날짜다.
 */
function toPendingWrite(
  item: GuidedItem,
  status: "done" | "skipped",
): PendingWrite {
  const base = {
    key: failureKey(item),
    name: item.name,
    status,
    forDate: seoulYmd(),
    queuedAt: Date.now(),
  };
  if (item.kind === "main") {
    return {
      ...base,
      kind: "main",
      rowId: item.rowId,
      snapshot: {
        exerciseId: item.exerciseId,
        equipment: item.equipment,
        sets: item.sets,
        reps: item.reps,
        weightKg: item.weightKg,
        focus: item.focus,
      },
    };
  }
  return {
    ...base,
    kind: "conditioning",
    condKind: item.kind,
    rowId: item.rowId,
    itemId: item.itemId,
    snapshot: {
      durationMin: item.durationMin,
      speed: item.speed,
      incline: item.incline,
      sets: item.sets,
      reps: item.reps,
    },
  };
}

/** 항목의 실사 시연 사진(2프레임). 본운동=기구별 매핑, 워밍업·마무리=컨디셔닝 매핑. */
function framesForItem(item: GuidedItem): [string, string] | null {
  return item.kind === "main"
    ? exercisePhotoFrames(item.exerciseId, item.equipment)
    : conditioningPhotoFrames(item.itemId);
}

/**
 * 무게/횟수/세트 스크러버 — 타일 한 칸: 라벨 · 값 · [− +]. (2026-09-25 몰입형: 세 칸 가로 배치)
 * 값은 좌우로 밀거나 ±로 조절하고, **탭하면 직접 숫자 입력**도 된다(2026-09-28 더블클릭 → 탭 — 운동 중엔 더블클릭을 몰라서 못 썼다).
 * (예전엔 3개를 가로로 나란히 둬서 모바일 폭에서 넘쳐 레이아웃이 깨졌다 → 세로 스택.)
 * 손가락을 가로로 끌면 값이 오르내린다(맨몸 허용 시 최소 아래로 더 내리면 '맨몸').
 */
function NumberScrubber({
  label,
  value,
  unit,
  min,
  max,
  step,
  snap,
  allowBodyweight = false,
  onChange,
}: {
  label: string;
  value: number | null;
  unit: string;
  min: number;
  max: number;
  step: number;
  /** 직접 입력·끌기에서 맞출 눈금. 없으면 step. (덤벨 2개: step 4kg · 눈금 2kg) */
  snap?: number;
  allowBodyweight?: boolean;
  onChange: (v: number | null) => void;
}) {
  const startRef = useRef<{ x: number; y: number; base: number; engaged: boolean } | null>(null);
  // 끌어서 값이 바뀐 손짓이면 true — 그 뒤의 click 은 '탭'이 아니므로 입력창을 열지 않는다.
  const movedRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const grid = snap ?? step;
  const round = (v: number) => Math.round((Math.round(v / grid) * grid) * 100) / 100;

  function applyDelta(base: number, dxSteps: number) {
    const nv = round(base + dxSteps * step);
    if (allowBodyweight && nv < min) onChange(null);
    else onChange(clamp(nv));
  }
  function onDown(e: PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
    startRef.current = { x: e.clientX, y: e.clientY, base: value ?? min, engaged: false };
    movedRef.current = false;
  }
  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (!startRef.current) return;
    e.stopPropagation();
    const st = startRef.current;
    // 스친 손짓으로 값이 튀지 않게 — 옆으로 충분히 끌었을 때만 바꾸기 시작한다(set-target.ts).
    const steps = scrubSteps(e.clientX - st.x, e.clientY - st.y, st.engaged);
    if (steps === "wait") return;
    if (steps === "cancel") {
      startRef.current = null;
      movedRef.current = true; // 위아래로 민 손짓 — 입력창도 열지 않는다
      return;
    }
    if (!st.engaged) {
      // 여기서부터 끌기 — 지금 자리를 기준으로 삼아 값이 한꺼번에 튀지 않게.
      st.engaged = true;
      st.x = e.clientX;
      movedRef.current = true;
      return;
    }
    applyDelta(st.base, steps);
  }
  function onUp(e: PointerEvent<HTMLDivElement>) {
    startRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
  }
  function dec() {
    if (value === null) return onChange(min);
    const nv = value - step;
    if (allowBodyweight && nv < min) onChange(null);
    else onChange(clamp(nv));
  }
  function inc() {
    onChange(value === null ? min : clamp(value + step));
  }
  // 탭 직접 입력 — 빈칸은 (맨몸 허용 시) 맨몸, 아니면 변경 없음. step 단위로 스냅.
  function commitInput() {
    const raw = inputRef.current?.value.trim() ?? "";
    setEditing(false);
    if (raw === "") {
      if (allowBodyweight) onChange(null);
      return;
    }
    const n = Number(raw);
    if (!Number.isFinite(n)) return;
    if (allowBodyweight && n < min) return onChange(null);
    onChange(clamp(round(n)));
  }
  const display = value === null ? "맨몸" : String(value);

  const btn =
    "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-lg text-zinc-600 transition hover:bg-zinc-200 dark:bg-white/10 dark:text-zinc-200 dark:hover:bg-white/15";

  // 타일 한 칸 — 라벨 · 값(끌기/탭) · ± . 세 칸을 가로로 나란히 둔다(영상 자리를 넓게).
  return (
    <div className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border border-zinc-200 bg-zinc-50 px-2 pb-2.5 pt-2 dark:border-white/10 dark:bg-white/5">
      <span className="text-xs text-zinc-500 dark:text-zinc-400">{label}</span>
      {editing ? (
        <input
          ref={inputRef}
          type="number"
          inputMode="decimal"
          aria-label={`${label} 직접 입력`}
          autoFocus
          defaultValue={value ?? ""}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={commitInput}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commitInput();
            } else if (e.key === "Escape") {
              // 입력만 취소 — 운동모드의 Esc(닫기 → '운동 끝내기' 확인)까지 올라가지 않게 막는다.
              e.preventDefault();
              e.stopPropagation();
              setEditing(false);
            }
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="h-9 w-full rounded-xl border border-brand/40 bg-white px-1 text-center text-xl font-semibold tabular-nums text-brand outline-none focus:border-brand/40 dark:bg-zinc-900"
        />
      ) : (
        <div
          role="slider"
          aria-label={label}
          aria-valuenow={value ?? 0}
          title="좌우로 끌거나 탭해서 직접 입력"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onClick={(e) => {
            e.stopPropagation();
            if (movedRef.current) return;
            setEditing(true);
          }}
          style={{ touchAction: "none" }}
          className="flex h-9 w-full cursor-ew-resize select-none items-baseline justify-center gap-0.5 pt-0.5"
        >
          <span className="text-2xl font-semibold tabular-nums tracking-tight text-zinc-900 dark:text-zinc-50">
            {display}
          </span>
          {value !== null ? (
            <span className="text-xs text-zinc-500 dark:text-zinc-400">{unit}</span>
          ) : null}
        </div>
      )}
      <div className="flex items-center gap-2">
        <button type="button" aria-label={`${label} 줄이기`} onClick={dec} className={btn}>
          −
        </button>
        <button type="button" aria-label={`${label} 늘리기`} onClick={inc} className={btn}>
          +
        </button>
      </div>
    </div>
  );
}

/**
 * 무게 보조 줄 — 스크러버(±단위) 밑.
 *  - 바벨·원판·기구: 추천·± 는 5kg 이지만 2.5kg 원판·보조추로 **2.5kg 도** 올리고 내린다.
 *  - 덤벨 2개: 기록은 **양손 합계**라 한 손 무게를 같이 보여 준다(랙에서 집을 덤벨).
 * 보여 줄 게 없으면 아무것도 안 그린다.
 */
function WeightAssistRow({
  weightKg,
  fineKg,
  perHandKg,
  onFine,
}: {
  weightKg: number | null;
  /** 미세 조정 폭. null 이면 버튼 없음(고정 모드·덤벨 등). */
  fineKg: number | null;
  /** 한 손 무게. null 이면 안내 없음(한 손 도구가 아님). */
  perHandKg: number | null;
  onFine: (deltaKg: number) => void;
}) {
  const showFine = fineKg !== null && weightKg !== null;
  if (!showFine && perHandKg === null) return null;
  const chip =
    "inline-flex relative h-8 after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] items-center rounded-full bg-zinc-100 px-3 text-xs font-semibold tabular-nums text-zinc-700 transition hover:bg-zinc-200 disabled:opacity-40 dark:bg-white/10 dark:text-zinc-200 dark:hover:bg-white/15";
  return (
    <div
      data-testid="weight-assist"
      className="mt-2 flex w-full flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs text-zinc-500 dark:text-zinc-400"
    >
      {perHandKg !== null ? (
        <span data-testid="per-hand" className="font-semibold tabular-nums">
          양손 합계 · 한 손 {perHandKg}kg
        </span>
      ) : null}
      {showFine ? (
        <span className="flex items-center gap-1.5">
          <span>미세 조정</span>
          <button
            type="button"
            aria-label={`무게 ${fineKg}kg 줄이기`}
            disabled={(weightKg ?? 0) - fineKg < 0}
            onClick={() => onFine(-fineKg)}
            className={chip}
          >
            −{fineKg}
          </button>
          <button
            type="button"
            aria-label={`무게 ${fineKg}kg 늘리기`}
            onClick={() => onFine(fineKg)}
            className={chip}
          >
            +{fineKg}
          </button>
        </span>
      ) : null}
    </div>
  );
}

/**
 * 가이드 운동 오버레이. `items` 큐를 처음부터 끝까지 진행하며 한 번에 한 운동을
 * 풀스크린으로 보여준다. 운동 방법 단계는 3초마다 자동 강조 순환.
 */
function withSessionPlan(item: Extract<GuidedItem, { kind: "main" }>, details: SetDetail[]): GuidedItem {
  return { ...item, sets: details.length, weightKg: details[0].weightKg, reps: details[0].reps,
    setDetails: details, subtitle: `오늘 운동 · ${details.length}세트` };
}

export function GuidedOverlay({
  items,
  onClose,
  onAllComplete,
  elapsedLabel,
  running = true,
  onPauseResume,
  showGuide = true,
  lockWeightReps = false,
  postureEnabled = false,
  weightSteps = {},
  indoorRun = true,
  weightKg = DEFAULT_WEIGHT_KG,
}: {
  items: GuidedItem[];
  onClose: () => void;
  /** 마지막 항목까지 완료/넘기기 처리되면 호출. 부모가 운동시간 저장 등 후처리. */
  onAllComplete?: () => Promise<boolean>;
  /** 세션 경과 시간(mm:ss). 운동 페이지 안에 표시. undefined 면 표시 안 함. */
  elapsedLabel?: ReactNode;
  /** 타이머가 흐르는 중인지 — 버튼이 '일시정지'/'다시 시작'으로 토글. */
  running?: boolean;
  /** 일시정지/다시 시작 토글. */
  onPauseResume?: () => void;
  /** 개인설정: 상세 가이드 카드 표시. 기본 true. */
  showGuide?: boolean;
  /** 무게·횟수 고정. false 면 운동모드에서 무게·횟수·세트를 그때그때 설정(스크러버). */
  lockWeightReps?: boolean;
  /** 'AI 자세 분석' 버튼 노출(디버그 계정). 현재 운동 영상을 찍어 자세 코칭. */
  postureEnabled?: boolean;
  /**
   * 종목별 증량 단위(kg). 비어 있으면 기구·종목 크기로 정한 기본값을 쓴다.
   * 헬스장마다 스택이 달라(1kg 씩 올라가는 머신 등) 사용자가 덮어쓸 수 있다.
   */
  weightSteps?: Record<string, number>;
  /** 개인설정: 런닝 차례를 런닝머신 기록 화면으로. 끄면 영상 + 밀어서 완료(2026-12-17). 기본 true. */
  indoorRun?: boolean;
  /** 런닝머신 칼로리 계산용 체중(kg). */
  weightKg?: number;
}) {
  const router = useRouter();
  const rest = useRestTimer();
  const resting = useRestActive();
  const orderScope = useTodayOrder();
  // 마지막으로 보던 항목(rowId) 복원 — '운동법 보기'로 route 를 나갔다 오거나(오버레이
  // 재마운트) 앱이 백그라운드에서 리로드돼도 그 운동에서 이어보게. 없거나 매칭 안 되면 0.
  const [index, setIndex] = useState(() => {
    const active = getActiveRow();
    if (!active) return 0;
    const i = items.findIndex((it) => it.rowId === active);
    return i >= 0 ? i : 0;
  });
  const workingRef = useRef(false);
  const [working, setWorking] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);
  const failedSavesRef = useRef(new Map<string, SaveFailure>());
  const dirtyRef = useRef(false);
  /** 진행 중인 완료/넘기기 저장들 — 화면을 닫고 새로고침하기 전에 모두 끝났는지 기다린다.
   * (백그라운드로 쏘고 곧바로 refresh 하면 저장 전 stale 데이터를 읽어 일부가 반영 안 됨.) */
  const pendingRef = useRef<Promise<unknown>[]>([]);
  /** 드래그(스와이프) 네비게이션 — 시작 좌표 + 현재 가로 이동량(px).
   * dragDxRef 는 onPointerUp 이 리렌더 전이라도 최신 이동량을 동기적으로 읽기 위함. */
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const dragDxRef = useRef(0);
  const [dragDx, setDragDx] = useState(0);
  const [closeAsk, setCloseAsk] = useState(false);
  /** 저장 실패한 항목들 — 사용자에게 배너로 알리고 재시도 제공. */
  const [failures, setFailures] = useState<SaveFailure[]>([]);
  const [substituteApplying, setSubstituteApplying] = useState<string | null>(null);
  const [substituteError, setSubstituteError] = useState<string | null>(null);
  /** 워밍업·마무리 운동법(방법) 보기 다이얼로그. */
  const [tipsOpen, setTipsOpen] = useState(false);
  /** 자극 부위 3D 보기 모달. */
  const [muscle3dOpen, setMuscle3dOpen] = useState(false);
  /** AI 자세 분석 다이얼로그(현재 운동 영상 → 자세 코칭). */
  const [postureOpen, setPostureOpen] = useState(false);
  useBackClose(postureOpen, () => setPostureOpen(false));
  // 카메라로 횟수 세기(스쿼트·푸시업) — 뒤로가기 닫기는 시트 안에서 건다.
  const [repCamOpen, setRepCamOpen] = useState(false);
  /** 운동 티칭 영상 올리기 다이얼로그(현재 운동으로 태그). */
  const [teachOpen, setTeachOpen] = useState(false);
  /** 메모 작성 다이얼로그. */
  const [memoOpen, setMemoOpen] = useState(false);
  /** 운동모드에서 수정한 메모(행 id→메모). 저장 후 화면 즉시 반영용(refresh 대기 X). */
  const [memoOverrides, setMemoOverrides] = useState<Map<string, string | null>>(
    () => new Map(),
  );

  /**
   * ⚠ 중요: items 를 시작 시점에 스냅샷으로 잡아둠. 서버 액션의 revalidatePath('/')
   * 가 Next.js 자동 RSC 재요청을 유발 → items prop 이 새로 와서 이미 처리한 항목이
   * 배열에서 빠짐 → 우리 index 가 다음 항목을 가리키는데 prop 의 같은 인덱스는
   * 그 다음 항목이라 한 칸 더 건너뛰는 버그. 세션 동안은 lazy init useState 의
   * 초기값(고정 배열) 만 사용. items prop 의 변화는 무시.
   */
  const [sessionItems, setSessionItems] = useState(() => items.map(it => {
    if (it.kind !== "main") return it;
    const plan = syncMainEdit(it).sessionPlan;
    return plan && plan.exerciseId === it.exerciseId ? withSessionPlan(it, plan.details) : it;
  }));
  const previousItems = useRef(items);
  useEffect(() => {
    const previous = previousItems.current;
    previousItems.current = items;
    const changes = new Map<string, GuidedItem>();
    for (const incoming of items) {
      if (incoming.kind !== "main") continue;
      const before = previous.find(row => row.rowId === incoming.rowId);
      if (!before || before.kind !== "main") continue;
      const values = (row: typeof incoming) => JSON.stringify([
        row.exerciseId, row.sets, row.reps, row.weightKg, row.setDetails ?? null,
      ]);
      if (values(before) === values(incoming)) continue;
      syncMainEdit(incoming);
      changes.set(incoming.rowId, incoming);
    }
    if (changes.size > 0) {
      setSessionItems(current => current.map(row => changes.get(row.rowId) ?? row));
    }
  }, [items]);
  // 개인 신기록(무료, 2026-09-30) — 오늘 전까지 운동별 최고 예상 1RM. 세트를 끝낼 때 넘으면 축하.
  const [bests, setBests] = useState<Record<string, number>>({});
  const [prToast, setPrToast] = useState<string | null>(null);
  useEffect(() => {
    const ids = sessionItems.flatMap((i) => (i.kind === "main" ? [i.exerciseId] : []));
    let alive = true;
    getPersonalBestsAction(ids)
      .then((b) => {
        if (alive) setBests(b);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [sessionItems]);
  useEffect(() => {
    if (!prToast) return;
    const t = setTimeout(() => setPrToast(null), 4000);
    return () => clearTimeout(t);
  }, [prToast]);
  // 처음 하는 운동의 준비 카드를 넘긴 운동(한 줄 코치 2단계). 기기에 기억해 다시 안 띄운다.
  const [introSeen, setIntroSeen] = useState<ReadonlySet<string>>(() => readIntroSeen());
  // 음성 코치(한 줄 코치 3단계) — 기본 꺼짐. 켜면 세트 시작 요령·휴식 끝 10초 전 다음 세트를 읽는다.
  const [voiceOn, setVoiceOn] = useState<boolean>(() =>
    typeof window === "undefined" ? false : readWorkoutVoice(),
  );
  const toggleVoice = useCallback(() => {
    const next = !voiceOn;
    setVoiceOn(next);
    writeWorkoutVoice(next);
    if (next) speak("음성 코치를 켰어요. 세트 시작과 휴식 종료를 안내할게요.");
    else stopSpeaking();
  }, [voiceOn]);
  useEffect(() => () => stopSpeaking(), []);
  const markIntroSeen = useCallback((exerciseId: string) => {
    setIntroSeen((prev) => {
      const next = new Set(prev).add(exerciseId);
      writeIntroSeen(next);
      return next;
    });
  }, []);

  // 운동모드 동안 화면 켜짐 유지(한 줄 코치) — 예전엔 휴식 중에만 잡아서, 세트 중 영상·자막을
  // 보다가 화면이 꺼졌다. 다른 앱에 갔다 오면 잠금이 풀리므로 돌아올 때 다시 잡는다.
  useEffect(() => {
    const nav = navigator as Navigator & {
      wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> };
    };
    if (!nav.wakeLock) return;
    let lock: { release: () => Promise<void> } | null = null;
    let alive = true;
    const acquire = () => {
      if (document.visibilityState !== "visible") return;
      nav.wakeLock
        ?.request("screen")
        .then((l) => {
          if (alive) lock = l;
          else void l.release().catch(() => {});
        })
        .catch(() => {
          /* 권한·지원 안 됨 — 무시 */
        });
    };
    acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release().catch(() => {});
    };
  }, []);
  const rowIds = useMemo(() => sessionItems.map((i) => i.rowId), [sessionItems]);
  // 묶음 판정 입력 — 큐 스냅샷에서 rowId·묶음번호만 뽑는다(컨디셔닝은 묶음이 없다).
  const supersetItems = useMemo(
    () =>
      sessionItems.map((i) => ({
        rowId: i.rowId,
        supersetGroup: i.kind === "main" ? i.supersetGroup : null,
      })),
    [sessionItems],
  );

  /**
   * 이번 세션에 완료/스킵 처리한 항목들(rowId). 가이드 큐는 시작 스냅샷이라 처리해도
   * 배열엔 남는데, 완료한 운동은 운동모드에 다시 안 떠야 하므로 ‹ › / 스와이프 이동
   * 시 이 항목들을 건너뛴다. (예전엔 ‹ 로 되돌아가면 방금 완료한 운동이 다시 보였음.)
   */
  const [processed, setProcessed] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  const item = sessionItems[index];
  // 상단 "n / m" 은 남은 운동 기준 — 완료한 운동은 ‹ 로도 못 가니 세지 않는다.
  const progress = activeProgress(rowIds, processed, index);
  // '마지막'은 배열 끝이 아니라 "앞에 남은 활성(미처리) 항목이 없을 때".
  const isLast = rowIds.filter((id) => !processed.has(id)).length === 1;
  // 런닝 차례 + 개인설정 켬 → 운동 영상 대신 런닝머신 화면(3D 풍경·속도·경사)이 그 자리를 맡는다.
  const indoorRunActive = indoorRun && !!item && item.kind !== "main" && isIndoorRunItem(item);
  // 끝내기는 아래 '밀어서 런닝 끝내기' 하나. 쌓인 기록이 있으면 스와이프를 막고, 넘기기 전에 묻는다.
  const indoorRef = useRef<IndoorRunHandle>(null);
  const [indoorBusy, setIndoorBusy] = useState(false);
  const [skipRunAsk, setSkipRunAsk] = useState(false);
  // 다음 차례 영상은 미리 받아 둔다.
  const isDark = useIsDark();
  const upcomingIndex = adjacentActiveIndex(rowIds, processed, index, 1);
  const preloadSrc = nextVideoUrl(upcomingIndex === null ? undefined : sessionItems[upcomingIndex], isDark);
  // 지금이 영상이면 다음 영상을 숨긴 채 재생 준비하고, 아니면 파일만 받아 둔다.
  const hasCurrentVideo = nextVideoUrl(item, isDark) !== null;
  const preparedSrc = useDelayedPreload(hasCurrentVideo ? preloadSrc : null);

  // 현재 위치(항목 rowId)를 그날 저장 — '운동법 보기'로 나갔다 오거나 앱 리로드 후에도
  // 이 운동에서 이어보게(위 index 초기화가 복원). 정상 종료 시 clearActiveRow 로 지운다.
  useEffect(() => {
    const it = sessionItems[index];
    if (it) setActiveRow(it.rowId);
  }, [index, sessionItems]);

  // 현재 본운동에서 완료한 세트 수(0-base). 항목이 바뀌면 0으로 리셋.
  const [setsDone, setSetsDone] = useState(0);
  const [initializedRowId, setInitializedRowId] = useState<string | null>(null);
  const showIntro =
    item?.kind === "main" &&
    (item.intro?.length ?? 0) > 0 &&
    setsDone === 0 &&
    !introSeen.has(item.exerciseId);

  /**
   * 이 운동의 i 번째 세트 값 — 화면 · 음성 · 휴식 안내 · 기록이 같이 쓴다.
   * 고정 끔이면 운동모드에서 정한 값(그날 보관소), 세트별 계획이 있으면 그 세트의 값.
   */
  function valueOfSet(it: Extract<GuidedItem, { kind: "main" }>, i: number): SetValue {
    const saved = lockWeightReps ? null : getMainEdit(it.rowId);
    const flat = saved ? { w: saved.w, reps: saved.reps } : { w: it.weightKg, reps: it.reps };
    return setValueAt(i, it.setDetails, flat, saved?.bySet);
  }

  // 시간(초) 기반 운동(플랭크 등) — 현재 세트의 경과 홀드 시간(초, 카운트업).
  // 진입 즉시 자동시작하지 않고 사용자가 '시작' 버튼을 눌러야 흐른다(요청 #29).
  const timed = item?.kind === "main" && isTimedExercise(item.exerciseId);
  // 사용자가 그 종목의 단위를 정해 뒀으면 그 값이 기본 규칙을 이긴다(내 헬스장 기준).
  const weightStepOverride =
    item?.kind === "main" ? stepOverrideFor(weightSteps, item.exerciseId) : null;
  const weightStep =
    item?.kind === "main"
      ? (weightStepKg(item.exerciseId, item.equipment, weightStepOverride) ?? 1)
      : 1;
  const weightGrid =
    item?.kind === "main"
      ? (weightGridKg(item.exerciseId, item.equipment, weightStepOverride) ?? weightStep)
      : 1;
  // 무엇을 드는지("덤벨 2개(양손)") — 단위 버튼 옆에 같이 보여 준다.
  const implement = item?.kind === "main" ? implementFor(item.exerciseId, item.equipment) : "none";
  const implementLabel = item?.kind === "main" ? implementInfo(implement).label : "";
  // 바벨·원판·기구는 추천은 5kg 이지만 운동모드에선 2.5kg 도 올리고 내릴 수 있다.
  // 사용자가 단위를 직접 정해 뒀으면 그 단위가 곧 헬스장 눈금이라 미세 조정은 따로 안 둔다.
  const fineKg =
    weightStepOverride === null && implementInfo(implement).fineKg !== null
      ? implementInfo(implement).fineKg
      : null;
  const [holdSec, setHoldSec] = useState(0);
  const [holdRunning, setHoldRunning] = useState(false);
  // 운동/세트가 바뀌면 홀드 타이머를 멈추고 0으로. (완료 세트 수·현재 운동 인덱스 기준)
  const holdSetKey = `${index}:${setsDone}`;
  const [previousHoldSet, setPreviousHoldSet] = useState(holdSetKey);
  if (previousHoldSet !== holdSetKey) {
    setPreviousHoldSet(holdSetKey);
    setHoldSec(0);
    setHoldRunning(false);
  }
  // 시간 운동이고 '시작'을 눌러 실행 중일 때만 1초마다 카운트업.
  useEffect(() => {
    if (!timed || !holdRunning) return;
    const id = setInterval(() => setHoldSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timed, holdRunning]);

  // 무게·횟수 고정 끔(unlocked) → 운동모드에서 무게/횟수/세트를 그때그때 설정.
  const editable = !lockWeightReps && item?.kind === "main";
  const [editW, setEditW] = useState<number | null>(null);
  const [editReps, setEditReps] = useState(10);
  const [editSets, setEditSets] = useState(3);

  // 컨디셔닝(워밍업/마무리) 고정 끔 → 운동모드에서 시간/속도/경사를 그때그때 설정.
  const condEditable =
    !lockWeightReps && (item?.kind === "warmup" || item?.kind === "cooldown");
  const [editDuration, setEditDuration] = useState<number | null>(null);
  const [editSpeed, setEditSpeed] = useState<number | null>(null);
  const [editIncline, setEditIncline] = useState<number | null>(null);
  const [editCondSets, setEditCondSets] = useState<number | null>(null);
  const [editCondReps, setEditCondReps] = useState<number | null>(null);

  // 운동별로 정한 값은 그날 localStorage 에 보관 — 운동모드를 나갔다 다시 와도 유지되고
  // 날짜가 바뀌면 초기화돼 편집기(등록)의 초기 데이터부터 다시 시작한다. (직전값 우선)
  useEffect(() => {
    const it = sessionItems[index];
    if (it && it.kind === "main") {
      const saved = getMainEdit(it.rowId);
      const init = saved
        ? { ...saved, w: normalizeWeightKg(saved.w, weightGridKg(it.exerciseId, it.equipment) ?? 1) }
        : {
            w: normalizeWeightKg(it.weightKg, weightGridKg(it.exerciseId, it.equipment) ?? 1),
            reps: it.reps > 0 ? it.reps : 10,
            sets: it.sets > 0 ? it.sets : 3,
          };
      if (!saved) setMainEdit(it.rowId, init);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEditW(init.w);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEditReps(init.reps);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEditSets(init.sets);
      // 나갔다 와도 완료한 세트 수 복원(그날 저장). 세트수보다 크면 클램프(자동완료 방지).
      // 행 id 가 바뀌었어도(부위 추가·루틴 편집) (부위:운동) 키로 이어받는다.
      const savedDone = loadSetsDone(
        it.rowId,
        exerciseCompletionKey(it.focus, it.exerciseId),
      );
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSetsDone(Math.min(savedDone, Math.max(0, init.sets - 1)));
    } else if (it) {
      // 컨디셔닝은 세트 완료 UI 없음 — 0.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSetsDone(0);
      // 컨디셔닝: 그 항목이 가진 파라미터만 값 보유(없는 건 null → 기록 안 됨).
      const saved = getCondEdit(it.rowId);
      const p = getConditioningItem(it.itemId)?.params ?? [];
      const init = saved ?? {
        duration: p.includes("duration") ? (it.durationMin ?? 5) : null,
        speed: p.includes("speed") ? (it.speed ?? 1) : null,
        incline: p.includes("incline") ? (it.incline ?? 0) : null,
        sets: p.includes("sets") ? (it.sets ?? 1) : null,
        reps: p.includes("reps") ? (it.reps ?? 12) : null,
      };
      if (!saved) setCondEdit(it.rowId, init);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEditDuration(init.duration);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEditSpeed(init.speed);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEditIncline(init.incline);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEditCondSets(init.sets);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEditCondReps(init.reps);
    }
    setInitializedRowId(it?.rowId ?? null);
  }, [index, sessionItems]);

  // 세트마다 값이 다른 운동(피라미드 등) — 세트가 바뀔 때마다 칸을 그 세트의 값으로 맞춘다.
  // 🔴 예전엔 칸 하나를 모든 세트에 써서 피라미드도 "10회 고정"으로 보이고 그렇게 기록됐다.
  useEffect(() => {
    const it = sessionItems[index];
    if (!it || it.kind !== "main" || !it.setDetails || it.setDetails.length === 0) return;
    const v = valueOfSet(it, setsDone);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEditW(v.w);
    setEditReps(v.reps);
    // valueOfSet 은 보관소·계획만 읽는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, sessionItems, setsDone]);

  const [conditionMessage, setConditionMessage] = useState("");
  function applyCondition(condition: WorkoutCondition) {
    if (lockWeightReps || working || resting) return;
    let changed = 0;
    for (const row of sessionItems) {
      if (row.kind !== "main" || processed.has(row.rowId)) continue;
      const done = row.rowId === item?.rowId ? setsDone : loadSetsDone(row.rowId, exerciseCompletionKey(row.focus, row.exerciseId));
      const current = getMainEdit(row.rowId) ?? { w: row.weightKg, reps: row.reps, sets: row.sets };
      const sets = conditionSets(row.sets, done, condition);
      setMainEdit(row.rowId, { ...current, sets });
      if (row.rowId === item?.rowId) setEditSets(sets);
      changed += 1;
    }
    setConditionMessage("남은 운동 " + changed + "개에 적용했어요. 오늘 운동모드에만 반영돼요.");
  }

  // 스크러버 값 변경 — 화면 state + 그날 보관소(localStorage)를 함께 갱신.
  function putEdit(patch: { w?: number | null; reps?: number; sets?: number }) {
    const it = sessionItems[index];
    if (!it) return;
    const cur = getMainEdit(it.rowId) ?? {
      w: editW,
      reps: editReps,
      sets: editSets,
    };
    // 총 세트는 이미 완료한 세트(setsDone) 아래로 못 내린다 — 세트 완료를 취소해야 줄일 수 있음.
    if (patch.sets !== undefined) patch = { ...patch, sets: clampTotalSets(patch.sets, setsDone) };
    const perSet = it.kind === "main" && !!it.setDetails && it.setDetails.length > 0;
    let next: MainEdit;
    if (perSet && (patch.w !== undefined || patch.reps !== undefined)) {
      // 세트별 계획이 있는 운동 — 무게·횟수는 **지금 세트만** 바꾼다(다른 세트의 계획은 그대로).
      const now = setValueAt(setsDone, it.setDetails, { w: cur.w, reps: cur.reps }, cur.bySet);
      next = {
        ...cur,
        ...(patch.sets !== undefined ? { sets: patch.sets } : {}),
        bySet: {
          ...(cur.bySet ?? {}),
          [String(setsDone)]: { w: patch.w !== undefined ? patch.w : now.w, reps: patch.reps ?? now.reps },
        },
      };
    } else {
      next = { ...cur, ...patch };
    }
    setMainEdit(it.rowId, next);
    if (patch.w !== undefined) setEditW(patch.w);
    if (patch.reps !== undefined) setEditReps(patch.reps);
    if (patch.sets !== undefined) setEditSets(patch.sets);
  }

  /**
   * 추천값을 스크러버에 넣는다. 사용자가 '적용'을 눌렀을 때만 — 제안이 값을 몰래 바꾸면
   * 그건 추천이 아니다. 스크러버 범위 밖 값은 잘라 넣는다(입력란이 못 받는 값은 무의미).
   */
  function applyAdvice(v: { weightKg: number | null; reps: number | null }) {
    const patch: { w?: number | null; reps?: number } = {};
    if (v.weightKg !== null) {
      patch.w = Math.min(500, normalizeWeightKg(v.weightKg, weightGrid) ?? 0);
    }
    if (v.reps !== null) {
      patch.reps = timed
        ? Math.min(600, Math.max(5, v.reps))
        : Math.min(100, Math.max(1, v.reps));
    }
    if (patch.w !== undefined || patch.reps !== undefined) putEdit(patch);
  }

  async function applySubstitute(substitute: ExerciseSubstitute) {
    if (item.kind !== "main" || substituteApplying) return;
    setSubstituteError(null);
    setSubstituteApplying(substitute.exerciseId);
    const result = await replaceExerciseTodayOnlyAction({
      rowId: item.rowId,
      exerciseId: item.exerciseId,
      focus: item.focus,
      replacementExerciseId: substitute.exerciseId,
      equipment: substitute.equipment,
    });
    if (!result.ok) {
      setSubstituteError(result.error);
      setSubstituteApplying(null);
      return;
    }
    onClose();
    router.refresh();
  }

  // 컨디셔닝 스크러버 값 변경 — 화면 state + 그날 보관소 함께 갱신.
  function putCondEdit(patch: {
    duration?: number | null;
    speed?: number | null;
    incline?: number | null;
    sets?: number | null;
    reps?: number | null;
  }) {
    const it = sessionItems[index];
    if (!it) return;
    const cur = getCondEdit(it.rowId) ?? {
      duration: editDuration,
      speed: editSpeed,
      incline: editIncline,
      sets: editCondSets,
      reps: editCondReps,
    };
    const next = { ...cur, ...patch };
    setCondEdit(it.rowId, next);
    if (patch.duration !== undefined) setEditDuration(patch.duration);
    if (patch.speed !== undefined) setEditSpeed(patch.speed);
    if (patch.incline !== undefined) setEditIncline(patch.incline);
    if (patch.sets !== undefined) setEditCondSets(patch.sets);
    if (patch.reps !== undefined) setEditCondReps(patch.reps);
  }

  // 유효 세트 수 — 고정 끔이면 스크러버 값, 켜짐이면 계획값.
  const effSets =
    item && item.kind === "main"
      ? editable
        ? editSets
        : item.sets
      : 0;
  const activeSetValue = item?.kind === "main" ? currentSetValue(item) : null;
  // 시간 운동의 유효 횟수(=목표 초). 고정 끔이면 스크러버(초), 켜짐이면 계획값.
  const effReps =
    item && item.kind === "main" ? (editable ? editReps : item.reps) : 0;
  const targetHoldSec = timed ? holdSecondsFromReps(effReps) : 0;

  // 음성 코치 — 세트를 시작할 차례가 되면(운동에 들어오거나 휴식이 끝나면) 요령 한 줄.
  // 같은 운동·같은 세트에서는 한 번만 말한다(화면이 다시 그려져도 반복하지 않게).
  const spokenSetRef = useRef<string | null>(null);
  const speakRowId = item?.kind === "main" ? item.rowId : null;
  const speakText =
    item?.kind === "main"
      ? speechForSetStart({
          setNo: setsDone + 1,
          totalSets: effSets,
          // 🔴 화면에 맞춘 값 — 예전엔 계획값(item)을 읽어, 45kg 로 바꿔도 "80킬로"라고 말했다.
          reps: valueOfSet(item, setsDone).reps,
          timed: isTimedExercise(item.exerciseId),
          weightKg: valueOfSet(item, setsDone).w,
          cue: cueForSet(item.cues ?? [], setsDone),
          introFirst: showIntro ? (item.intro?.[0] ?? null) : null,
        })
      : null;
  useEffect(() => {
    if (!voiceOn || resting || !speakRowId || !speakText || initializedRowId !== speakRowId) return;
    const key = `${speakRowId}:${setsDone}`;
    if (spokenSetRef.current === key) return;
    spokenSetRef.current = key;
    speak(speakText);
  }, [voiceOn, resting, speakRowId, setsDone, speakText, initializedRowId]);

  // 다음 1~2개 운동의 시연 사진을 미리 받아둔다 → '다음 운동'으로 넘길 때
  // 빈 화면/지연 없이 즉시 표시(브라우저 캐시 워밍). 현재 항목이 바뀔 때마다.
  useEffect(() => {
    for (let k = 1; k <= 2; k++) {
      const next = sessionItems[index + k];
      if (!next) break;
      const frames = framesForItem(next);
      if (!frames) continue;
      for (const src of frames) {
        const img = new Image();
        img.decoding = "async";
        img.src = src;
      }
    }
  }, [index, sessionItems]);

  // 본운동이고 세트가 2개 이상이면 세트별 휴식 안내 노출. (고정 끔이면 스크러버 세트수 기준)
  const mainSets = item && item.kind === "main" && effSets > 1 ? effSets : 0;
  const onLastSet = mainSets > 0 ? isLastSet(setsDone, mainSets) : true;
  // 이번 세트를 끝내면 쉬지 않고 갈 짝(슈퍼세트). null 이면 여기서 쉰다.
  const partnerIndex =
    mainSets > 0 && !onLastSet
      ? nextInSuperset(supersetItems, processed, index)
      : null;
  const supersetTag = supersetLabel(supersetItems, index);

  /**
   * 세트 완료 — 세트 카운트 +1 저장 후 휴식 시작. 마지막 세트까지 채우면 운동 자동 완료.
   * (완료 수는 그날 localStorage 에 저장 — 운동모드를 나갔다 와도 유지.)
   */
  function completeSet() {
    if (mainSets <= 0 || !item || item.kind !== "main") return;
    const next = setsDone + 1;
    // 방금 끝낸 세트가 신기록인가 — 세트별 무게가 있으면 그 세트, 없으면 지금 칸의 값.
    if (!isTimedExercise(item.exerciseId)) {
      const doneSet = item.setDetails?.[setsDone];
      const pr = checkNewRecord(
        bests[item.exerciseId],
        doneSet ? valueOfSet(item, setsDone).w : editable ? editW : item.weightKg,
        doneSet ? valueOfSet(item, setsDone).reps : editable ? editReps : item.reps,
      );
      if (pr) {
        setPrToast(newRecordMessage(item.name, pr));
        // 다음 세트는 방금 세운 기록을 넘어야 또 축하한다.
        setBests((b) => ({ ...b, [item.exerciseId]: pr.oneRmKg }));
      }
    }
    saveSetsDone(
      item.rowId,
      next,
      exerciseCompletionKey(item.focus, item.exerciseId),
    );
    setSetsDone(next);
    // 방금 끝낸 세트의 실제 값을 쌓는다 — 기록은 마지막 칸 값이 아니라 세트마다 한 값으로 남는다.
    const stored = storedEdit(item);
    const done = withSetDone(stored.doneSets, setsDone, currentSetValue(item));
    setMainEdit(item.rowId, { ...stored, doneSets: done });
    if (next >= mainSets) {
      // 세트를 다 채우면 자동으로 '완료' 처리(운동 넘어감).
      // 묶음이어도 마찬가지 — 다음 활성 항목이 곧 남은 짝이라 흐름이 그대로 이어진다.
      dispatch("done", next);
      return;
    }
    // 세트 완료마다 서버에 남긴다(진행 중 기록) — 여기서 넘기거나 운동을 끝내도 한 세트는 남는다.
    sendProgress(item, done, next);

    // 슈퍼세트: 짝이 남아 있으면 **쉬지 않고** 바로 넘어간다. 그게 슈퍼세트다.
    const partner = nextInSuperset(supersetItems, processed, index);
    if (partner !== null) {
      setIndex(partner);
      return;
    }

    // 드롭세트는 무게만 내리고 **곧바로** 이어 간다 — 여기서 쉬면 그냥 가벼운 세트를
    // 하나 더 한 것이 된다(위 슈퍼세트와 같은 이유). 세트별 무게 흐름으로 판단한다.
    const restSec = restSecAfterSet(item.setDetails, next, rest.defaultSec);
    if (restSec === null) return;

    rest.trigger(restSec, {
      next: nextSetHint({
        nextSet: next + 1,
        totalSets: mainSets,
        reps: item.setDetails?.length ? valueOfSet(item, next).reps : editable ? editReps : item.reps,
        timed: isTimedExercise(item.exerciseId),
        weightKg: item.setDetails?.length ? valueOfSet(item, next).w : editable ? editW : item.weightKg,
      }),
      caution: item.caution ?? null,
      voice: voiceOn
        ? speechForNextSet({
            nextSet: next + 1,
            totalSets: mainSets,
            reps: item.setDetails?.length ? valueOfSet(item, next).reps : editable ? editReps : item.reps,
            timed: isTimedExercise(item.exerciseId),
            weightKg: item.setDetails?.length ? valueOfSet(item, next).w : editable ? editW : item.weightKg,
          })
        : null,
    });
    // 한 바퀴를 돌았으면 쉬는 동안 묶음의 첫 운동으로 되돌려 둔다 —
    // 휴식이 끝나고 눈을 들었을 때 다음에 할 운동이 떠 있어야 한다.
    const back = restReturnIndex(supersetItems, processed, index);
    if (back !== null) setIndex(back);
  }

  /** 세트 완료 취소 — 마지막으로 완료한 세트를 하나 되돌린다(그날 저장에도 반영). */
  function cancelSet() {
    if (!item || item.kind !== "main") return;
    const next = Math.max(0, setsDone - 1);
    saveSetsDone(
      item.rowId,
      next,
      exerciseCompletionKey(item.focus, item.exerciseId),
    );
    setSetsDone(next);
    // 세트 완료를 취소하면 그 기록도 취소한다 — 한 세트 줄이고, 0세트면 진행 기록을 지운다.
    const stored = storedEdit(item);
    const done = (stored.doneSets ?? []).slice(0, next);
    setMainEdit(item.rowId, { ...stored, doneSets: done });
    sendProgress(item, done, next);
  }

  /** 그날 보관소의 이 운동 값(없으면 계획값). */
  function storedEdit(it: Extract<GuidedItem, { kind: "main" }>): MainEdit {
    return getMainEdit(it.rowId) ?? { w: it.weightKg, reps: it.reps, sets: it.sets };
  }

  /** 지금 하고 있는 세트의 실제 값 — 화면의 칸에 있는 값. */
  function currentSetValue(it: Extract<GuidedItem, { kind: "main" }>): SetValue {
    if (it.setDetails && it.setDetails.length > 0) return valueOfSet(it, setsDone);
    return editable ? { w: editW, reps: editReps } : { w: it.weightKg, reps: it.reps };
  }

  /**
   * 끝낸 세트 `count` 개를 서버에 진행 기록으로 남긴다(0이면 지운다). 화면은 기다리지 않는다 —
   * 오프라인이라 못 보내도 끝낼 때 전체 기록을 다시 보내므로 잃는 것은 없다.
   */
  function sendProgress(it: Extract<GuidedItem, { kind: "main" }>, done: readonly SetValue[], count: number) {
    const snap = progressSnapshot(done, count, currentSetValue(it));
    void recordSetProgressAction(
      it.rowId,
      snap ? { exerciseId: it.exerciseId, equipment: it.equipment, focus: it.focus, ...snap } : null,
    ).catch(() => {});
  }

  /* ── 드래그(스와이프) 네비게이션 — 왼쪽으로 밀면 다음, 오른쪽으로 밀면 이전.
   *    완료·스킵 없이 운동 사이만 이동(상태 안 바뀜). 세로 스크롤과 구분. ── */
  function onSwipeDown(e: PointerEvent<HTMLDivElement>) {
    if (indoorBusy || (e.pointerType === "mouse" && e.button !== 0)) return;
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  }
  function onSwipeMove(e: PointerEvent<HTMLDivElement>) {
    const s = swipeStartRef.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    // 가로 제스처가 세로보다 우세하고 일정 이상일 때만 카드가 손가락을 따라온다.
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 6) {
      const clamped = Math.max(-120, Math.min(120, dx));
      dragDxRef.current = clamped;
      setDragDx(clamped);
    }
  }
  /** ‹ › / 스와이프 공용 이동 — 완료/스킵한 항목은 건너뛴다. 갈 곳 없으면 무동작. */
  function goTo(dir: 1 | -1) {
    const ni = adjacentActiveIndex(rowIds, processed, index, dir);
    if (ni !== null) setIndex(ni);
  }

  function onSwipeEnd() {
    const dx = dragDxRef.current; // 리렌더 전이라도 최신 이동량(stale state 회피)
    swipeStartRef.current = null;
    dragDxRef.current = 0;
    setDragDx(0);
    const THRESHOLD = 60;
    if (dx <= -THRESHOLD) goTo(1); // ← 다음
    else if (dx >= THRESHOLD) goTo(-1); // → 이전
  }

  /** 고정 끔 — 운동모드에서 정한 값으로 완료 기록을 만든다. 세트별 계획이 있으면 세트별로. */
  function capturedMain(it: Extract<GuidedItem, { kind: "main" }>): GuidedItem {
    if (!it.setDetails || it.setDetails.length === 0) {
      return { ...it, weightKg: editW, reps: editReps, sets: editSets };
    }
    const saved = getMainEdit(it.rowId);
    const flat = saved ? { w: saved.w, reps: saved.reps } : { w: it.weightKg, reps: it.reps };
    const details = recordedSetDetails(editSets, it.setDetails, flat, saved?.bySet);
    return {
      ...it,
      sets: details?.length ?? editSets,
      weightKg: details?.[0]?.weightKg ?? editW,
      reps: details?.[0]?.reps ?? editReps,
      setDetails: details,
    };
  }

  /**
   * 다음 활성(미처리) 항목으로 진행. processedSet 은 방금 처리한 항목까지 포함한
   * 최신 집합(setState 비동기라 직접 전달). 남은 활성 항목이 없으면 세션 종료.
   */
  function advance(processedSet: ReadonlySet<string>) {
    const ni = adjacentActiveIndex(rowIds, processedSet, index, 1)
      ?? rowIds.findIndex((id) => !processedSet.has(id));
    if (ni < 0) {
      void finishWorkout();
      return;
    }
    setIndex(ni);
  }

  async function finishWorkout() {
    setFinishing(true);
    setFinishError(null);
    try {
      await Promise.allSettled(pendingRef.current);
      pendingRef.current = [];
      if (failedSavesRef.current.size > 0) {
        setFinishError("운동 기록을 저장하지 못했어요. 다시 시도해 주세요.");
        return;
      }
      if (await onAllComplete?.() === false) {
        // 🔴 오프라인이면 "다시 시도해 주세요" 가 거짓말이다 — 세트 기록은 이미
        //   기기에 담겨 자동으로 올라가고, 지금 사용자가 할 수 있는 건 없다.
        //   (운동 '시간' 만 못 남는다. 세트가 남으면 기록·통계는 온전하다.)
        setFinishError(
          typeof navigator !== "undefined" && navigator.onLine === false
            ? "오프라인이라 운동 시간은 못 남겼어요. 세트 기록은 저장돼 연결되면 올라갑니다."
            : "운동 시간을 저장하지 못했어요. 다시 시도해 주세요.",
        );
        return;
      }
      clearActiveRow();
      router.refresh();
    } catch {
      setFinishError("저장 연결이 끊겼어요. 다시 시도해 주세요.");
    }
  }

  /** 해당 항목의 서버 액션 호출. 성공/실패 결과를 반환. */
  function runAction(captured: GuidedItem, status: "done" | "skipped") {
    if (captured.kind === "main") {
      return setExerciseStatusAction(captured.rowId, status, {
        exerciseId: captured.exerciseId,
        equipment: captured.equipment,
        sets: captured.sets,
        reps: captured.reps,
        weightKg: captured.weightKg,
        focus: captured.focus,
        // 세트마다 다른 운동은 세트별로 남긴다 — 빼면 피라미드가 "첫 세트 무게 × 같은 횟수"로 기록된다.
        setDetails: captured.setDetails ?? null,
        // 운동모드는 화면을 직접 바꾸고 닫을 때 한 번 새로고침한다 — 저장마다 다시 그리지 않는다.
      }, undefined, undefined, true);
    }
    return setConditioningStatusAction(captured.kind, captured.rowId, captured.itemId, status, {
      durationMin: captured.durationMin,
      speed: captured.speed,
      incline: captured.incline,
      sets: captured.sets,
      reps: captured.reps,
    }, undefined, true);
  }

  /**
   * 액션을 background 로 fire 하고 결과를 추적.
   * 실패(서버가 ok:false 반환 또는 네트워크 예외) 시 failures 배너에 기록,
   * 성공 시 같은 항목의 기존 실패 기록을 제거.
   */
  function fireAndTrack(captured: GuidedItem, status: "done" | "skipped") {
    const key = failureKey(captured);
    /** 운동 기록이 안 남는 건 사용자가 제일 크게 손해 보는 실패다 — 관측에 남긴다. */
    function noteFailure(error: string) {
      // 🔴 **오프라인이면 '실패' 가 아니라 '대기' 다.** 헬스장 지하에서 세트를 치면
      //   여기로 떨어지는데, 예전엔 빨간 배너로 "다시 시도" 를 시키고 그 기록을
      //   이 화면 메모리에만 뒀다 — 화면을 벗어나거나 앱이 죽으면 그대로 사라졌다.
      //   이제 기기에 적어 두고(전역 배너가 비춘다) 연결되면 알아서 올라간다.
      //   사용자가 할 일이 없는 상태에 빨간 재시도 버튼을 띄우지 않는다.
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        enqueuePending(toPendingWrite(captured, status));
        failedSavesRef.current.delete(key);
        setFailures((f) => f.filter((x) => x.key !== key));
        return;
      }
      failedSavesRef.current.set(key, { key, name: captured.name, status, captured, error });
      setFailures((f) => [
        ...f.filter((x) => x.key !== key),
        { key, name: captured.name, status, captured, error },
      ]);
      reportAppEvent("save_failure", {
        message: `운동모드 ${status === "done" ? "완료" : "넘기기"} 저장 실패: ${error}`,
      });
    }
    // 🔴 서버 액션 응답이 스트리밍 도중 끊기면 **await 가 영원히 안 끝난다**
    // (2026-09-02 측정: `/routine` 에서 약 30%). 그러면 실패 배너도 안 뜨고,
    // `refreshAfterPending` 이 이 promise 를 기다리다 새로고침도 영영 안 한다 —
    // 사용자에겐 "완료를 눌렀는데 아무 일도 안 일어남" 이 된다.
    // done/skipped 저장은 행 단위 upsert(본운동)·행 지우고 넣기(컨디셔닝)라 다시
    // 보내도 결과가 같다(멱등) → 안전하게 재시도하고, 그래도 안 되면 실패로 처리한다.
    const p = callIdempotentAction(() => runAction(captured, status))
      .then((r) => {
        if (!r.ok) return noteFailure("응답이 오지 않았어요(연결 끊김)");
        const res = r.value;
        if (res && res.ok === false) noteFailure(res.error);
        else {
          failedSavesRef.current.delete(key);
          setFailures((f) => f.filter((x) => x.key !== key));
          window.dispatchEvent(new Event("workout-score-refresh"));
        }
      })
      .catch((e: unknown) => {
        noteFailure(e instanceof Error ? e.message : "알 수 없는 오류");
      });
    // 닫기/새로고침 전에 이 저장이 끝났는지 기다릴 수 있게 모아둔다.
    pendingRef.current.push(p);
  }

  /**
   * 진행 중인 모든 완료/넘기기 저장이 끝난 뒤에 화면을 새로고침한다.
   * 저장 전에 refresh 하면 서버가 옛 데이터를 읽어 일부 항목이 홈에 반영되지 않는다
   * (= 새로고침하면 그제서야 보이던 버그). 저장 완료를 기다린 뒤 한 번만 refresh.
   */
  function refreshAfterPending() {
    const pend = pendingRef.current;
    pendingRef.current = [];
    void (async () => {
      await Promise.allSettled(pend);
      router.refresh();
    })();
  }

  /** 현재 항목의 메모(운동모드에서 수정한 값 우선). */
  function currentMemo(it: GuidedItem): string | null {
    return memoOverrides.has(it.rowId)
      ? (memoOverrides.get(it.rowId) ?? null)
      : it.memo;
  }

  /** 운동모드에서 메모 저장 — 본운동/컨디셔닝 각 액션으로. 화면은 즉시 반영. */
  function saveMemo(text: string) {
    if (!item) return;
    const value = text.trim() === "" ? null : text.trim();
    const rowId = item.rowId;
    setMemoOverrides((m) => new Map(m).set(rowId, value));
    setMemoOpen(false);
    const p =
      item.kind === "main"
        ? updateExerciseMemoAction(rowId, value)
        : updateConditioningMemoAction(rowId, value);
    pendingRef.current.push(Promise.resolve(p));
    dirtyRef.current = true;
  }

  /**
   * 완료·넘기기 — 낙관적 업데이트.
   * 서버 응답을 기다리지 않고 advance + 휴식 타이머 즉시 트리거.
   * 액션 실패 시 상단 배너로 알리고 재시도 가능(fireAndTrack).
   * 더블 탭은 workingRef 로 300ms 차단.
   */
  function dispatch(
    requested: "done" | "skipped",
    doneCount?: number,
    /** 실내 런닝 — 계획 시간 대신 실제로 뛴 시간(분)으로 기록. */
    override?: { durationMin: number; speed?: number | null; incline?: number | null },
  ) {
    if (workingRef.current || finishing || !item) return;
    workingRef.current = true;
    setWorking(true);

    // 고정 끔이면 운동모드에서 정한 값을 완료 기록에 반영(계획은 불변).
    // 본운동=무게/횟수/세트, 컨디셔닝=시간/속도/경사.
    const base: GuidedItem =
      item.kind === "main" && !lockWeightReps
        ? capturedMain(item)
        : item.kind !== "main" && !lockWeightReps
          ? {
              ...item,
              durationMin: editDuration,
              speed: editSpeed,
              incline: editIncline,
              sets: editCondSets,
              reps: editCondReps,
            }
          : item; // advance 직전에 캡쳐
    const based: GuidedItem = override && base.kind !== "main" ? { ...base, ...override } : base;
    // 끝낸 세트의 실제 값으로 기록한다. 세트를 몇 개 하고 넘기면 '건너뜀'이 아니라 **한 만큼 완료**다.
    const doneN = based.kind === "main" ? (doneCount ?? (requested === "skipped" ? setsDone : 0)) : 0;
    const snap =
      based.kind === "main" && doneN > 0
        ? progressSnapshot(getMainEdit(based.rowId)?.doneSets, doneN, { w: based.weightKg, reps: based.reps })
        : null;
    const captured: GuidedItem = based.kind === "main" && snap ? { ...based, ...snap } : based;
    const status: "done" | "skipped" = snap ? "done" : requested;
    const isMain = captured.kind === "main";

    // 0) 공유 오버라이드 즉시 갱신 — 운동 끝나고 바로 다시 시작해도(서버 새로고침 전)
    //    완료/넘긴 운동이 큐에 다시 안 뜨게. (리스트 스킵/완료와 동일한 경로.)
    orderScope?.setCompletion(captured.rowId, status);

    // 1) 서버 액션은 background — await 없음, 결과는 fireAndTrack 이 추적
    fireAndTrack(captured, status);

    // 2) 완료 면 휴식 타이머 즉시(사용자 설정 휴식 시간)
    if (requested === "done" && isMain && !isLast) {
      // 쉬는 동안 다음 운동을 미리 알려 준다(한 줄 코치) — 이름과 그 운동의 조심 한 줄.
      const afterSet = new Set(processed).add(captured.rowId);
      const ni =
        adjacentActiveIndex(rowIds, afterSet, index, 1) ?? rowIds.findIndex((id) => !afterSet.has(id));
      const upcoming = ni >= 0 ? sessionItems[ni] : undefined;
      rest.trigger(
        undefined,
        upcoming
          ? {
              next: `다음 운동 · ${upcoming.name}`,
              caution: upcoming.kind === "main" ? upcoming.caution ?? null : null,
              voice: voiceOn ? speechForNextExercise(upcoming.name) : null,
            }
          : undefined,
      );
    }

    // 3) UI 즉시 advance — 방금 처리한 항목은 이번 세션 동안 건너뛴다(‹ 로도 안 보임).
    dirtyRef.current = true;
    const nextProcessed = new Set(processed).add(captured.rowId);
    setProcessed(nextProcessed);
    advance(nextProcessed);

    // 4) 더블 탭 가드 짧게 — 300ms 후 다시 활성화
    window.setTimeout(() => {
      workingRef.current = false;
      setWorking(false);
    }, 300);
  }

  /** 배너에서 실패 항목 재시도. */
  function retryFailure(f: SaveFailure) {
    fireAndTrack(f.captured, f.status);
  }
  function dismissFailure(key: string) {
    setFailures((list) => list.filter((x) => x.key !== key));
  }

  function complete() {
    dispatch("done");
  }
  /** 런닝머신 끝내기 — 뛴 만큼 운동 기록(그 항목), 1분 이상이면 런닝 기록에도 '실내' 한 줄. 루틴은 그대로. */
  function completeIndoorRun(result: IndoorRunResult) {
    if (result.runSec >= MIN_RUN_RECORD_SEC) {
      void saveFinishedRun(
        {
          clientSessionId: result.clientSessionId,
          mode: "indoor",
          startedAt: result.startedAt,
          endedAt: result.endedAt,
          distanceM: result.distanceM,
          avgKmh: result.avgKmh,
          incline: result.incline,
          caloriesKcal: result.caloriesKcal,
          context: null,
          fromWorkout: true,
        },
        `런닝머신 ${Math.round(result.runSec / 60)}분`,
      ).catch(() => {});
    }
    dispatch("done", undefined, {
      durationMin: recordedMinutes(result.runSec),
      speed: result.avgKmh,
      incline: result.incline,
    });
  }
  function skip() {
    if (indoorBusy) setSkipRunAsk(true);
    else dispatch("skipped");
  }

  // 닫기 — 완료/넘기기 누르기 전엔 confirm 으로 우발적 종료 방지.
  function requestClose() {
    setCloseAsk(true);
  }
  function confirmClose() {
    clearActiveRow(); // 사용자가 X 로 종료 — 다음에 새로 열면 처음부터
    onClose();
    setCloseAsk(false);
    if (dirtyRef.current) {
      // 중간에 닫아도, 그동안의 완료/넘기기 저장이 끝난 뒤 새로고침해 stale 방지.
      refreshAfterPending();
    }
  }

  // ESC 로 닫기 — 동일하게 confirm 거침
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") requestClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // 뒤로가기(안드로이드 하드웨어 back / 브라우저 뒤로) 로 실수로 운동모드가 닫히지 않게
  // 히스토리 항목을 하나 쌓고, popstate 가 오면 다시 쌓아 화면을 유지한다.
  // 운동모드 종료는 오직 X(닫기) 버튼(→ confirm)으로만. 강제종료 전까지 안 꺼짐.
  useEffect(() => {
    function keepOpen() {
      window.history.pushState({ heltchWorkout: true }, "");
    }
    window.history.pushState({ heltchWorkout: true }, "");
    window.addEventListener("popstate", keepOpen);
    return () => window.removeEventListener("popstate", keepOpen);
  }, []);

  // 오버레이가 떠 있는 동안 휴식 알약을 하단 버튼 바 위로 올려, 알약이 완료/넘기기 탭을 가리지 않게 한다.
  useEffect(() => {
    rest.setLifted(true);
    return () => rest.setLifted(false);
  }, [rest]);

  if (finishing) {
    return (
      <div className="dark fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 bg-zinc-950 px-6 text-center text-zinc-100" data-testid="workout-finishing">
        <p role={finishError ? "alert" : "status"} className="text-lg font-bold">
          {finishError ?? "운동 기록 저장 중…"}
        </p>
        {finishError && (
          <button type="button" className="rounded-xl bg-brand px-6 py-3 font-bold text-white dark:text-zinc-950" onClick={() => {
            for (const failure of failedSavesRef.current.values()) {
              fireAndTrack(failure.captured, failure.status);
            }
            void finishWorkout();
          }}>다시 저장</button>
        )}
      </div>
    );
  }

  if (!item) return null;

  // 운동모드에선 꿀팁·운동방법 텍스트를 빼고, 자세히 보려면 상세 페이지로 이동한다.
  // 상세에서 돌아오면(브라우저 뒤로/홈) 운동모드가 자동으로 다시 열리도록 플래그를 남긴다.
  function viewDetail() {
    if (!item || item.kind !== "main") return;
    try {
      sessionStorage.setItem("heltch.resumeWorkout", "1");
    } catch {
      /* noop */
    }
    router.push(`/exercises/${item.exerciseId}?eq=${item.equipment}&from=workout`);
  }

  // 이 종목의 지난 기록(2026-10-14) — 세트 사이에 지난번 세트·최대 무게 추이를 본다.
  // 종목별 기록 화면은 있었는데 리포트 한 곳에서만 들어갈 수 있었다. 돌아오면 운동모드가 다시 열린다.
  function viewHistory() {
    if (!item || item.kind !== "main") return;
    try {
      sessionStorage.setItem("heltch.resumeWorkout", "1");
    } catch {
      /* noop */
    }
    router.push(`/fit/records?ex=${encodeURIComponent(item.exerciseId)}`);
  }

  // 몰입형(2026-09-25 사용자 선택 '몰입') — 운동모드는 항상 어두운 무대.
  // `dark` 를 루트에 걸어 안쪽 컴포넌트(스크러버·원판·추천·다이얼로그)가 전부 다크 토큰을 쓴다.
  const glass =
    "border border-white/10 bg-white/5 backdrop-blur-md";
  return (
    <div className="dark fixed inset-0 z-40 flex flex-col bg-zinc-950 text-zinc-100">
      {/* 상단 — 닫기 · 운동별 진행 칸 · 남은 운동 n/m */}
      <div className="flex items-center gap-3 px-4 pb-2 pt-[max(env(safe-area-inset-top),0.875rem)]">
        <button
          type="button"
          aria-label="닫기"
          onClick={requestClose}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-zinc-200 transition hover:bg-white/15"
        >
          <X aria-hidden="true" size={18} />
        </button>
        {/* 진행 칸은 옆 숫자(n / m, 남은 운동 기준)와 같은 것을 센다 — 끝낸 운동은 칸에서도 빠진다.
            (2026-09-28: 예전엔 칸은 오늘 전체 11칸, 숫자는 남은 7개라 서로 다른 걸 셌다.) */}
        <div aria-hidden="true" className="flex h-1.5 flex-1 gap-1">
          {progress.count <= 24 ? (
            sessionItems.map((it, i) =>
              processed.has(it.rowId) ? null : (
                <span
                  key={it.rowId}
                  className={`min-w-0 flex-1 rounded-full transition-colors duration-300 ${
                    i === index ? "bg-brand" : i < index ? "bg-brand/40" : "bg-white/15"
                  }`}
                />
              ),
            )
          ) : (
            <span className="relative flex-1 overflow-hidden rounded-full bg-white/15">
              <span
                className="absolute inset-y-0 left-0 bg-brand transition-all duration-300"
                style={{ width: `${(progress.position / progress.count) * 100}%` }}
              />
            </span>
          )}
        </div>
        <span
          data-testid="guided-progress"
          className="shrink-0 font-mono text-xs font-medium tabular-nums text-zinc-400"
        >
          {progress.position} / {progress.count}
        </span>
      </div>

      {/* 세션 운동 시간 + 일시정지/다시 시작 + 음성 코치 — 조용한 한 줄 */}
      {elapsedLabel !== undefined ? (
        // 런닝머신은 작은 휴대폰에서도 조작이 한 화면에 들어오게 이 줄을 접는다.
        <div className={`flex flex-wrap items-center justify-center gap-2 px-4 pb-2 ${indoorRunActive ? "[@media(max-height:739px)]:hidden" : ""}`}>
          <VoiceToggle on={voiceOn} onToggle={toggleVoice} />
          <span className="inline-flex items-center gap-1.5 text-sm font-medium tabular-nums text-zinc-300">
            <Timer
              aria-hidden="true"
              size={14}
              className={running ? "text-brand" : "text-zinc-500"}
            />
            {elapsedLabel}
          </span>
          {onPauseResume ? (
            <button
              type="button"
              onClick={onPauseResume}
              className="inline-flex min-h-11 items-center gap-1 rounded-full bg-white/10 px-4 text-xs font-medium text-zinc-200 transition hover:bg-white/15"
            >
              {/* 되돌릴 수 없는 '운동 끝내기'와 헷갈리지 않게 가벼운 쪽은 '일시정지'(2026-09-28). */}
              {running ? (
                <>
                  <Pause aria-hidden="true" size={13} />
                  일시정지
                </>
              ) : (
                <>
                  <Play aria-hidden="true" size={13} />
                  다시 시작
                </>
              )}
            </button>
          ) : null}
        </div>
      ) : null}

      {!lockWeightReps && !indoorRunActive ? (
        <details className="mx-4 mb-2 rounded-xl bg-white/5 px-3 py-2 text-sm text-zinc-200" data-testid="workout-condition">
          <summary className="cursor-pointer py-1 font-semibold">오늘 컨디션으로 운동량 조절</summary>
          <p className="my-2 text-xs text-zinc-400">원래 계획 기준으로 남은 운동의 세트를 바꿔요.<br />완료한 세트와 무게는 유지해요.</p>
          <div className="flex flex-wrap gap-2">
            {WORKOUT_CONDITIONS.map((option) => (
              <button key={option.id} type="button" disabled={working || resting} onClick={() => applyCondition(option.id)} className="min-h-11 flex-1 rounded-xl bg-white/10 px-2 text-xs disabled:opacity-40">{option.label}</button>
            ))}
          </div>
          <p role="status" className="mt-2 text-xs text-zinc-300">{conditionMessage}</p>
        </details>
      ) : null}

      {/* 저장 실패 배너 — 액션이 실패하면(예: RLS/네트워크) 알리고 재시도 */}
      {failures.length > 0 && (
        <div
          role="alert"
          className="mx-4 mb-2 space-y-1.5 rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-sm"
        >
          {failures.map((f) => (
            <div key={f.key} className="flex items-center gap-2">
              <span className="flex-1 text-red-200">
                <strong className="font-semibold">{f.name}</strong> 저장 실패 —{" "}
                {f.status === "done" ? "완료" : "넘기기"}가 기록되지 않았습니다.
              </span>
              <button
                type="button"
                onClick={() => retryFailure(f)}
                className="shrink-0 rounded-lg bg-red-500 px-3 py-1 text-xs font-semibold text-white transition hover:bg-red-400"
              >
                다시 시도
              </button>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => dismissFailure(f.key)}
                className="shrink-0 rounded-lg p-1 text-red-300 transition hover:bg-red-500/20"
              >
                <X aria-hidden="true" size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 본문 — 영상이 주인공. 스크롤 가능(길면 위부터 끝까지). */}
      <div
        data-testid="guided-scroll"
        onPointerDown={onSwipeDown}
        onPointerMove={onSwipeMove}
        onPointerUp={onSwipeEnd}
        onPointerCancel={onSwipeEnd}
        style={{ touchAction: "pan-y" }}
        className="flex flex-1 flex-col overflow-y-auto"
      >
        <div
          className="flex w-full flex-col items-center"
          style={{
            transform: dragDx ? `translateX(${dragDx}px)` : undefined,
            transition: dragDx ? "none" : "transform 200ms ease-out",
          }}
        >
          {/* 운동 이동은 스와이프와 하단 넘기기를 사용한다. */}
          {/* 운동 영상 — 화면 끝까지(시연 컴포넌트의 둥근 모서리·테두리는 여기서만 지운다). */}
          <div className="w-full max-w-lg sm:px-3">
          <div className="relative w-full [&_.border]:border-0 [&_.rounded-2xl]:rounded-none sm:[&_.rounded-2xl]:rounded-2xl">
            {/* 자극 부위·좌우 화살표는 영상·사진 위에만 얹는다 — 아래 한 줄 자막을 가리지 않게. */}
            {indoorRunActive ? (
              <IndoorRunPanel
                key={item.rowId}
                sessionPaused={!running}
                onSessionResume={onPauseResume}
                rowId={item.rowId}
                durationMin={item.durationMin}
                onRecord={completeIndoorRun}
                initialSpeed={item.speed}
                initialIncline={item.incline}
                disabled={working}
                weightKg={weightKg}
                isLast={isLast}
                onActiveChange={setIndoorBusy}
                handleRef={indoorRef}
                // 런닝머신 차례엔 운동 영상을 띄우지 않는다(2026-12-22 사용자) — 다음 운동 영상만 미리 받아 둔다.
                idle={<NextVideoPreload src={hasCurrentVideo ? null : preloadSrc} />}
              />
            ) : (
            <>
            <NextVideoPreload src={hasCurrentVideo ? null : preloadSrc} />
            <ItemVisual
              item={item}
              hideCaption={showIntro}
              overlay={
                <>
                {item.kind === "main" ? (
                  <MuscleBodyInset
                    exerciseId={item.exerciseId}
                    name={item.name}
                    target={item.target}
                    onOpen={() => setMuscle3dOpen(true)}
                  />
                ) : null}

                </>
              }
              nextSrc={preparedSrc}
            />
            </>
            )}
          </div>
          </div>

          <div className="flex w-full max-w-lg flex-col items-center px-5">
            <div className="flex w-full justify-end pt-2">
            {item.kind === "main" && !timed && !working && initializedRowId === item.rowId && setsDone < effSets && (
              <RemainingSetsEditor key={item.rowId + ":" + setsDone} completed={setsDone}
                getRemaining={() => Array.from({ length: effSets - setsDone }, (_, i) => {
                  const value = valueOfSet(item, setsDone + i);
                  return { weightKg: value.w, reps: value.reps };
                })}
                onApply={(remaining) => {
                  const stored = storedEdit(item);
                  const prefix = Array.from({ length: setsDone }, (_, i) => {
                    const v = valueOfSet(item, i);
                    return { weightKg: v.w, reps: v.reps };
                  });
                  const details = replaceRemainingSets(prefix, setsDone, stored.doneSets ?? [], remaining);
                  setMainEdit(item.rowId, { ...stored, w: remaining[0].weightKg, reps: remaining[0].reps,
                    sets: details.length, bySet: {}, sessionPlan: { exerciseId: item.exerciseId, details } });
                  setEditW(remaining[0].weightKg);
                  setEditReps(remaining[0].reps);
                  setEditSets(details.length);
                  setSessionItems(rows => rows.map(row => row.rowId === item.rowId ? withSessionPlan(item, details) : row));
                }} />
            )}

            </div>
            {/* 처음 하는 운동 — 첫 세트 전에만 '준비 3가지'(한 줄 코치 2단계). 해 본 운동은 한 줄 자막만. */}
            {showIntro && item.kind === "main" && item.intro ? (
              <IntroCard steps={item.intro} onReady={() => markIntroSeen(item.exerciseId)} />
            ) : null}
            {/* 이름 줄 — 왼쪽: 종류·슈퍼세트 + 이름, 오른쪽: 지금 세트 (런닝머신은 패널이 이름을 보인다) */}
            {indoorRunActive ? null : (
            <div className="mt-2 flex w-full min-w-0 items-end justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <KindBadge kind={item.kind} />
                  {/* 슈퍼세트 표시 — 지금 묶음의 몇 번째인지. 이게 없으면 "왜 휴식이 안 오지" 가 된다. */}
                  {supersetTag ? (
                    <span
                      data-testid="superset-tag"
                      data-label={supersetTag}
                      className="inline-flex items-center gap-1 rounded-full border border-brand/40 px-2 py-0.5 text-xs font-medium text-brand"
                    >
                      <Link2 aria-hidden="true" size={12} />
                      슈퍼세트 {supersetTag}
                    </span>
                  ) : null}
                </div>
                {/* 이름은 링크가 아니다 — 상세는 오직 아래 '운동법·꿀팁 보기' 버튼으로만. */}
                <h2 className="mt-1.5 break-words text-xl font-semibold tracking-tight text-zinc-50">
                  {item.name}
                </h2>
              </div>
              {/* 지금 몇 세트째 — 운동 중 가장 자주 보는 값이라 이름 옆에 크게(20px).
                  예전엔 하단 구석 14px 알약이었고, 더 큰 '세트 3' 타일을 지금 세트로 잘못 읽었다. */}
              {mainSets > 0 ? (
                <p data-testid="current-set" className="shrink-0 text-xl font-semibold tabular-nums text-brand">
                  {setProgressLabel(setsDone, mainSets)}
                </p>
              ) : null}
            </div>
            )}
            {/* 무게/횟수 표기: 고정 끔(스크러버)이면 숨김. 워밍업·마무리는 고정 켬이면
                설정값 칩, 고정 끔이면 아래 스크러버에서 설정(칩 숨김). 본운동(고정 켬)은 subtitle. */}
            {editable || condEditable || indoorRunActive ? null : item.kind === "main" ? (
              <p className="mt-1 w-full text-sm text-zinc-400">{item.subtitle}</p>
            ) : (
              <ConditioningSettings item={item} />
            )}
            {/* 세트마다 다른 운동(피라미드·드롭 등) — 세트별 무게×횟수, 지금 세트를 강조. */}
            {item.kind === "main" && item.setDetails && item.setDetails.length > 0 && !timed ? (
              <ol className="mt-2 flex w-full flex-wrap gap-1.5" data-testid="set-plan" aria-label="세트별 계획">
                {Array.from({ length: Math.max(effSets, 1) }, (_, i) => {
                  const v = valueOfSet(item, i);
                  const now = i === setsDone;
                  return (
                    <li
                      key={i}
                      data-testid={now ? "set-plan-now" : undefined}
                      aria-current={now ? "step" : undefined}
                      className={`rounded-full px-2.5 py-1 text-xs tabular-nums ${
                        now ? "bg-brand font-semibold text-zinc-950" : i < setsDone ? "bg-white/5 text-zinc-500 line-through" : "bg-white/10 text-zinc-200"
                      }`}
                    >
                      {v.w !== null && v.w > 0 ? `${v.w}kg` : "맨몸"} × {v.reps}회
                    </li>
                  );
                })}
              </ol>
            ) : null}

            {/* 시간(초) 기반 운동(플랭크 등) — 카운트업. 진입 시 자동시작하지 않고 '시작'을
                눌러야 흐른다(요청 #29). 세트마다 0부터. 목표 시간을 넘기면 브랜드색. */}
            {timed ? (
              <div className={`mt-4 flex w-full flex-col items-center gap-2 rounded-3xl px-4 py-4 ${glass}`}>
                <div
                  className={`text-5xl font-medium tabular-nums tracking-tight ${
                    holdSec >= targetHoldSec ? "text-brand" : "text-zinc-50"
                  }`}
                  aria-label={`경과 ${holdSec}초`}
                >
                  {formatHold(holdSec)}
                </div>
                <p className="text-xs text-zinc-400">
                  목표 {targetHoldSec}초 버티기 · 완료를 누르면 이 세트 완료
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHoldRunning((r) => !r)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
                  >
                    {holdRunning ? (
                      <>
                        <Pause aria-hidden="true" size={15} />
                        중지
                      </>
                    ) : (
                      <>
                        <Play aria-hidden="true" size={15} />
                        {holdSec > 0 ? "계속" : "시작"}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHoldRunning(false);
                      setHoldSec(0);
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 text-sm font-medium text-zinc-200 transition hover:bg-white/15"
                  >
                    <RotateCcw aria-hidden="true" size={15} />
                    초기화
                  </button>
                </div>
              </div>
            ) : null}

            {/* 컨디셔닝 시간·속도·경사 스크러버 (고정 끔, 워밍업/마무리) */}
            {condEditable && !indoorRunActive ? (
              <CondScrubbers
                itemId={item.itemId}
                duration={editDuration}
                speed={editSpeed}
                incline={editIncline}
                sets={editCondSets}
                reps={editCondReps}
                onChange={putCondEdit}
              />
            ) : null}

            {/* 무게·횟수·세트 스크러버 (고정 끔, 본운동) — 좌우로 밀거나 ±, 탭하면 직접 입력. */}
            {editable ? (
              <div className="mt-3 w-full">
                <div className="grid grid-cols-3 gap-2">
                  <NumberScrubber
                    label="무게"
                    value={editW}
                    unit="kg"
                    min={0}
                    max={500}
                    step={weightStep}
                    snap={weightGrid}
                    allowBodyweight
                    onChange={(v) => putEdit({ w: v })}
                  />
                  {/* 시간 운동(플랭크 등)은 '횟수' 대신 '목표 시간(초)'로 다룬다 — reps 칸 재사용. */}
                  <NumberScrubber
                    label={timed ? "시간" : "횟수"}
                    value={activeSetValue?.reps ?? editReps}
                    unit={timed ? "초" : "회"}
                    min={timed ? 5 : 1}
                    max={timed ? 600 : 100}
                    step={timed ? 5 : 1}
                    onChange={(v) => putEdit({ reps: v ?? (timed ? 30 : 1) })}
                  />
                  <NumberScrubber
                    label="총 세트"
                    value={editSets}
                    unit="세트"
                    min={minSelectableSets(setsDone)}
                    max={20}
                    step={1}
                    onChange={(v) => putEdit({ sets: v ?? 1 })}
                  />
                </div>
              </div>
            ) : null}

            {/* 메모·지난 기록·남은 세트 편집 — 무게·횟수가 한 화면에 보이도록 그 아래에 둔다. */}
            <div className="flex w-full flex-wrap items-center gap-1.5 pt-3 [&>button]:shrink-0">
              <button
                type="button"
                onClick={() => setMemoOpen(true)}
                className="inline-flex h-9 items-center gap-1 rounded-full bg-white/10 px-3 text-xs font-medium text-zinc-200 transition hover:bg-white/15"
              >
                <StickyNote aria-hidden="true" size={13} />
                {currentMemo(item) ? "메모 수정" : "메모"}
              </button>
              {item.kind === "main" ? (
                <button
                  type="button"
                  onClick={viewHistory}
                  data-testid="workout-history-open"
                  className="inline-flex h-9 items-center gap-1 rounded-full bg-white/10 px-3 text-xs font-medium text-zinc-200 transition hover:bg-white/15"
                >
                  <History aria-hidden="true" size={13} />
                  지난 기록
                </button>
              ) : null}
              {postureEnabled && item.kind === "main" ? (
                <button
                  type="button"
                  onClick={() => setPostureOpen(true)}
                  className="inline-flex h-9 items-center gap-1 rounded-full bg-white/10 px-3 text-xs font-medium text-zinc-200 transition hover:bg-white/15"
                >
                  <ScanLine aria-hidden="true" size={13} />
                  AI 자세
                </button>
              ) : null}
              {/* 센 횟수는 횟수 칸에 넣는다 — 칸이 없는 '고정 켬'에선 넣을 곳이 없어 숨긴다. */}
              {editable && item.kind === "main" && !timed && repKindFor(item.exerciseId) ? (
                <button
                  type="button"
                  data-testid="rep-camera-open"
                  onClick={() => setRepCamOpen(true)}
                  className="inline-flex h-9 items-center gap-1 rounded-full bg-white/10 px-3 text-xs font-medium text-zinc-200 transition hover:bg-white/15"
                >
                  <Camera aria-hidden="true" size={13} />
                  카메라로 세기
                </button>
              ) : null}
            </div>

            {/* 무게 보조 줄 — 바벨·원판·기구는 2.5kg 미세 조정, 덤벨 2개는 양손 합계의 한 손 무게. */}
            {item.kind === "main" && !timed ? (
              <WeightAssistRow
                weightKg={activeSetValue?.w ?? null}
                fineKg={editable ? fineKg : null}
                perHandKg={perHandKg(activeSetValue?.w ?? null, implement)}
                onFine={(delta) => {
                  if (editW === null) return;
                  const next = Math.round((editW + delta) * 100) / 100;
                  putEdit({ w: Math.min(500, Math.max(0, next)) });
                }}
              />
            ) : null}

            {editable && item.kind === "main" && !timed ? (
              <div className="mt-2 w-full">
                <WeightStepPicker exerciseId={item.exerciseId} currentStepKg={weightStep} implementLabel={implementLabel} isOverridden={weightStepOverride !== null} onSaved={() => router.refresh()} />
              </div>
            ) : null}

            {/* 원판 구성 — 무게를 정하는 **그 자리**에 붙인다(고정 모드에서도 계획 무게로). */}
            {item.kind === "main" ? (
              <div className="mt-2 w-full">
                <PlateHint
                  weightKg={activeSetValue?.w ?? null}
                  equipment={item.equipment}
                  compact
                />
              </div>
            ) : null}

            {/* 다음 세션 추천(로드맵 2.2) — 무게를 정하는 그 자리. 고정 모드에선 읽기 전용. */}
            {item.kind === "main" && item.advice ? (
              <div className="mt-2 w-full">
                <OverloadHint
                  advice={item.advice}
                  onApply={editable ? applyAdvice : undefined}
                />
              </div>
            ) : null}

            {item.kind === "main" && (item.substitutes?.length ?? 0) > 0 ? (
              <section
                aria-label="추천 대체운동"
                className={`mt-3 w-full rounded-3xl p-4 text-left ${glass}`}
              >
                <p className="text-sm font-semibold text-zinc-100">추천 대체운동</p>
                <p className="mt-0.5 text-xs text-zinc-400">
                  적용해도 오늘 계획만 바뀌고 영구 루틴은 유지돼요.
                </p>
                <div className="mt-3 space-y-2">
                  {item.substitutes?.map((substitute) => (
                    <div
                      key={`${substitute.exerciseId}:${substitute.equipment}`}
                      data-testid={`substitute-option-${substitute.exerciseId}`}
                      className="rounded-2xl bg-white/5 p-3"
                    >
                      <p className="text-sm font-medium text-zinc-100">{substitute.name}</p>
                      <p className="mt-0.5 text-xs leading-5 text-zinc-400">{substitute.reason}</p>
                      <button
                        type="button"
                        data-testid={`substitute-apply-${substitute.exerciseId}`}
                        disabled={substituteApplying !== null}
                        onClick={() => void applySubstitute(substitute)}
                        className="mt-2 h-10 w-full rounded-xl bg-white/10 px-3 text-sm font-medium text-zinc-100 transition hover:bg-white/15 disabled:cursor-wait disabled:opacity-60"
                      >
                        {substituteApplying === substitute.exerciseId
                          ? "오늘 계획 변경 중…"
                          : "오늘만 이 운동으로 변경"}
                      </button>
                    </div>
                  ))}
                </div>
                {substituteError ? (
                  <p role="alert" className="mt-2 text-xs font-medium text-red-300">
                    {substituteError}
                  </p>
                ) : null}
              </section>
            ) : null}

            {/* 운동법·꿀팁(개인설정 가능) · 티칭 영상 — 조용한 보조 버튼 */}
            <div className="mt-4 flex w-full min-w-0 items-center justify-center gap-2">
              {showGuide && item.kind === "main" ? (
                <button
                  type="button"
                  onClick={viewDetail}
                  aria-label="운동법·꿀팁 보기"
                  className="inline-flex h-9 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-full bg-white/10 px-3 text-xs font-medium text-zinc-200 transition hover:bg-white/15"
                >
                  <ListChecks aria-hidden="true" size={15} />
                  꿀팁 보기
                </button>
              ) : showGuide && item.method.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setTipsOpen(true)}
                  className="inline-flex h-9 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-full bg-white/10 px-3 text-xs font-medium text-zinc-200 transition hover:bg-white/15"
                >
                  <ListChecks aria-hidden="true" size={15} />
                  운동법 보기
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setTeachOpen(true)}
                aria-label="영상 올리고 티칭받기"
                className="inline-flex h-9 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-full bg-white/10 px-3 text-xs font-medium text-zinc-200 transition hover:bg-white/15"
              >
                <Video aria-hidden="true" size={15} />
                티칭받기
              </button>
            </div>

            {/* 개인 메모 — 있으면 표시 */}
            {currentMemo(item) ? (
              <div className={`mt-4 w-full rounded-2xl px-4 py-3 ${glass}`}>
                <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                  <StickyNote aria-hidden="true" size={13} />
                  메모
                </p>
                <p className="whitespace-pre-wrap text-sm leading-6 text-zinc-200">
                  {currentMemo(item)}
                </p>
              </div>
            ) : null}
            <div className="h-4 shrink-0" />
          </div>
        </div>
      </div>

      {/* 하단 유리 패널 — 휴식 · 넘기기/운동 완료 · 세트(밀어서 완료) / 쉬는 중엔 '휴식 끝내기' */}
      <div className="space-y-2.5 rounded-t-3xl border-t border-white/10 bg-zinc-900/80 p-4 pb-[max(env(safe-area-inset-bottom),1rem)] backdrop-blur-xl">
        {/* 휴식 시간 — 운동 화면에서 바로 조절. 쉬는 동안엔 숨긴다(지금 휴식은 위 카드의 +30초로). */}
        {resting || indoorRunActive ? null : (
        <div className="flex items-center gap-2">
          <span className="flex shrink-0 items-center gap-1 text-xs text-zinc-500">
            <Timer aria-hidden="true" size={13} />
            휴식
          </span>
          <div className="flex flex-1 rounded-full bg-white/5 p-1">
            {REST_PRESETS.map((sec) => {
              const active = rest.defaultSec === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => rest.setDefaultSec(sec)}
                  aria-pressed={active}
                  className={`relative h-8 after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] flex-1 rounded-full text-xs font-medium tabular-nums transition ${
                    active
                      ? "bg-white/15 text-zinc-50"
                      : "text-zinc-500 hover:text-zinc-200"
                  }`}
                >
                  {formatRest(sec)}
                </button>
              );
            })}
          </div>
        </div>
        )}

        {/* 넘기기 / 운동 완료 — 작게. 세트가 없는 운동(워밍업 등)은 아래 밀어서 '완료'. */}
        {indoorRunActive ? null : (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={skip}
            disabled={working}
            className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-medium text-zinc-400 transition hover:bg-white/5 hover:text-zinc-100 disabled:opacity-50 ${
              mainSets > 0 ? "" : "col-span-2"
            }`}
          >
            <ChevronRight aria-hidden="true" size={15} />
            넘기기
          </button>
          {mainSets > 0 ? (
            <button
              type="button"
              onClick={complete}
              disabled={working}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-medium text-zinc-400 transition hover:bg-white/5 hover:text-zinc-100 disabled:opacity-50"
            >
              <Check aria-hidden="true" size={15} />
              {isLast ? "완료하고 종료" : "운동 완료"}
            </button>
          ) : null}
        </div>
        )}

        {/* 본운동 세트 진행 + 밀어서 세트 완료(휴식) — 세트가 여러 개일 때만 */}
        {/* 지금 세트 표시는 이름 아래(current-set)로 옮겼다 — 여기엔 되돌리기와 주 버튼만. */}
        {mainSets > 0 ? (
          <div className="flex items-center gap-2">
            {setsDone > 0 ? (
              <button
                type="button"
                onClick={cancelSet}
                disabled={working}
                aria-label="세트 완료 취소"
                className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/5 text-zinc-300 transition hover:bg-white/10 disabled:opacity-40"
              >
                <RotateCcw aria-hidden="true" size={18} />
              </button>
            ) : null}
            {resting ? (
              // 쉬는 동안엔 세트 완료가 없다(2026-09-28) — 쉬다 밀어서 다음 세트가 기록되던 문제.
              // 주 버튼은 '휴식 끝내기' 하나. 휴식이 끝나면(자동·버튼) 다시 세트 완료로 돌아온다.
              <button
                type="button"
                onClick={rest.skip}
                className="inline-flex h-14 flex-1 items-center justify-center rounded-full bg-brand text-base font-semibold text-zinc-950 transition active:scale-[0.99]"
              >
                휴식 끝내기
              </button>
            ) : (
            <SlideToConfirm
              onClick={completeSet}
              disabled={working}
              className="inline-flex h-14 flex-1 items-center bg-white/10 text-zinc-50"
            >
              {onLastSet ? (
                "마지막 세트 완료"
              ) : partnerIndex !== null ? (
                /* 슈퍼세트 — 여기서 안 쉬고 바로 짝으로 넘어간다. 버튼이 '세트 완료'
                   라고만 하면 휴식이 올 줄 알고 기다리게 된다. */
                "세트 완료 · 바로 다음"
              ) : (
                "세트 완료"
              )}
            </SlideToConfirm>
            )}
          </div>
        ) : indoorRunActive ? (
          // 런닝머신 — 밀면 기록을 보여 주는 시트가 열리고, 거기서 저장한다.
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={skip}
              disabled={working}
              className="h-14 w-[72px] shrink-0 rounded-full bg-white/5 text-sm font-medium text-zinc-200 transition hover:bg-white/10 disabled:opacity-50"
            >
              넘기기
            </button>
            <SlideToConfirm
              onClick={() => indoorRef.current?.complete()}
              disabled={working}
              className="inline-flex h-14 min-w-0 flex-1 items-center bg-white/10 text-zinc-50"
            >
              런닝 끝내기
            </SlideToConfirm>
          </div>
        ) : (
          <SlideToConfirm
            onClick={complete}
            disabled={working}
            className="inline-flex h-14 w-full items-center bg-white/10 text-zinc-50"
          >
            {isLast ? "완료하고 종료" : "완료"}
          </SlideToConfirm>
        )}
      </div>
      <ConfirmDialog
        open={closeAsk}
        title="운동 끝내기"
        message="운동을 끝낼까요? 완료하지 않은 운동은 다음에 다시 보입니다."
        confirmLabel="끝내기"
        tone="danger"
        onConfirm={confirmClose}
        onCancel={() => setCloseAsk(false)}
      />
      <ConfirmDialog
        open={skipRunAsk}
        title="런닝 넘기기"
        message="넘기면 지금까지 달린 기록은 남지 않아요."
        confirmLabel="넘기기"
        tone="danger"
        onConfirm={() => {
          setSkipRunAsk(false);
          indoorRef.current?.discard();
          dispatch("skipped");
        }}
        onCancel={() => setSkipRunAsk(false)}
      />
      {tipsOpen && item.kind !== "main" ? (
        <TipsDialog
          name={item.name}
          steps={item.method}
          onClose={() => setTipsOpen(false)}
        />
      ) : null}
      {memoOpen ? (
        <MemoEditDialog
          initial={currentMemo(item) ?? ""}
          onSave={saveMemo}
          onCancel={() => setMemoOpen(false)}
        />
      ) : null}
      {muscle3dOpen && item.kind === "main" ? (
        <MuscleBodyModal
          exerciseId={item.exerciseId}
          name={item.name}
          target={item.target}
          onClose={() => setMuscle3dOpen(false)}
        />
      ) : null}
      {prToast ? (
        <div className="pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),0.75rem)] z-[75] flex justify-center px-4">
          <p
            role="status"
            data-testid="pr-toast"
            className="rounded-full bg-brand px-4 py-2 text-sm font-bold text-zinc-950 shadow-lg"
          >
            {prToast}
          </p>
        </div>
      ) : null}
      {repCamOpen && item.kind === "main" && repKindFor(item.exerciseId) ? (
        <RepCameraSheet
          key={item.rowId}
          kind={repKindFor(item.exerciseId)!}
          exerciseName={item.name}
          voiceOn={voiceOn}
          onApply={(reps) => {
            putEdit({ reps });
            setRepCamOpen(false);
          }}
          onClose={() => setRepCamOpen(false)}
        />
      ) : null}
      {postureOpen && item.kind === "main" ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 sm:items-center">
          <div className="max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-zinc-50 p-4 pb-[max(env(safe-area-inset-bottom),1.25rem)] shadow-xl dark:bg-zinc-950 sm:max-h-[85dvh] sm:rounded-2xl sm:pb-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-base font-bold text-zinc-900 dark:text-zinc-100">
                <ScanLine aria-hidden="true" size={18} />
                {item.name} 자세 분석
              </h3>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => setPostureOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                <X aria-hidden="true" size={18} />
              </button>
            </div>
            <PostureAnalyzer defaultExerciseName={item.name} />
          </div>
        </div>
      ) : null}
      {teachOpen ? (
        <TeachingComposeModal
          defaultTag={item.name}
          defaultSlug={item.kind === "main" ? item.exerciseId : null}
          onClose={() => setTeachOpen(false)}
          onDone={() => setTeachOpen(false)}
        />
      ) : null}
    </div>
  );
}

/** 워밍업·마무리 운동법(방법 단계) 보기 — 상세 라우트가 없는 컨디셔닝용 다이얼로그. */
function TipsDialog({
  name,
  steps,
  onClose,
}: {
  name: string;
  steps: string[];
  onClose: () => void;
}) {
  useBackClose(true, onClose);
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center pb-[env(safe-area-inset-bottom)] sm:items-center sm:pb-0">
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/40"
      />
      <div className="relative m-3 max-h-[80vh] w-[min(28rem,94vw)] overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xl dark:border-zinc-700 dark:bg-zinc-900">
        <h3 className="mb-3 text-lg font-bold text-zinc-950 dark:text-zinc-50">
          {name} · 운동법
        </h3>
        <ol className="space-y-2.5">
          {steps.map((s, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white dark:text-zinc-950">
                {i + 1}
              </span>
              <span className="text-sm leading-6 text-zinc-700 dark:text-zinc-200">
                {s.replace(/^(🧭|🔑|💡)\s*/, "")}
              </span>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={onClose}
          className="mt-4 h-10 w-full rounded-xl bg-zinc-900 text-sm font-bold text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          닫기
        </button>
      </div>
    </div>
  );
}

/** 운동모드 메모 작성/수정 다이얼로그. */
function MemoEditDialog({
  initial,
  onSave,
  onCancel,
}: {
  initial: string;
  onSave: (text: string) => void;
  onCancel: () => void;
}) {
  const [text, setText] = useState(initial);
  useBackClose(true, onCancel);
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center pb-[env(safe-area-inset-bottom)] sm:items-center sm:pb-0">
      <button
        type="button"
        aria-label="닫기"
        onClick={onCancel}
        className="absolute inset-0 cursor-default bg-black/40"
      />
      <div className="relative m-3 w-[min(28rem,94vw)] rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xl dark:border-zinc-700 dark:bg-zinc-900">
        <h3 className="mb-3 flex items-center gap-1.5 text-lg font-bold text-zinc-950 dark:text-zinc-50">
          <StickyNote aria-hidden="true" size={18} />
          메모
        </h3>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoFocus
          rows={4}
          maxLength={1000}
          placeholder="예: 마지막 세트 천천히, 무릎 안쪽으로 모이지 않게"
          className="w-full resize-none rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-800 outline-none focus:border-brand/40 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
        />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-xl border border-zinc-300 bg-white text-sm font-bold text-zinc-700 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200"
          >
            취소
          </button>
          <button
            type="button"
            onClick={() => onSave(text)}
            className="h-10 rounded-xl bg-brand text-sm font-bold text-white dark:text-zinc-950"
          >
            저장
          </button>
        </div>
      </div>
    </div>
  );
}

function KindBadge({ kind }: { kind: GuidedItem["kind"] }) {
  const label =
    kind === "warmup" ? "워밍업" : kind === "cooldown" ? "마무리" : "본운동";
  return (
    <span className="inline-flex items-center rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-white/10 dark:text-zinc-300">
      {label}
    </span>
  );
}

/**
 * 워밍업·마무리 설정값 칩 — 운동마다 다른 파라미터를 그 운동의 것만 보여준다.
 * 런닝/유산소: 시간·속도·경사 / 스트레칭·모빌리티: 시간만. (방법 문구 대신 핵심 수치만.)
 */
function ConditioningSettings({
  item,
}: {
  item: Extract<GuidedItem, { kind: "warmup" | "cooldown" }>;
}) {
  const params = getConditioningItem(item.itemId)?.params ?? [];
  const chips: { key: string; icon: ReactNode; label: string; value: string }[] =
    [];
  if (params.includes("duration") && item.durationMin != null)
    chips.push({
      key: "duration",
      icon: <Timer size={15} aria-hidden="true" />,
      label: PARAM_LABEL.duration,
      value: `${item.durationMin}${PARAM_UNIT.duration}`,
    });
  if (params.includes("speed") && item.speed != null)
    chips.push({
      key: "speed",
      icon: <Gauge size={15} aria-hidden="true" />,
      label: PARAM_LABEL.speed,
      value: `${item.speed}${PARAM_UNIT.speed}`,
    });
  if (params.includes("incline") && item.incline != null)
    chips.push({
      key: "incline",
      icon: <TrendingUp size={15} aria-hidden="true" />,
      label: PARAM_LABEL.incline,
      value: `${item.incline}${PARAM_UNIT.incline}`,
    });
  if (params.includes("sets") && item.sets != null)
    chips.push({
      key: "sets",
      icon: <ListChecks size={15} aria-hidden="true" />,
      label: PARAM_LABEL.sets,
      value: `${item.sets}${PARAM_UNIT.sets}`,
    });
  if (params.includes("reps") && item.reps != null)
    chips.push({
      key: "reps",
      icon: <Check size={15} aria-hidden="true" />,
      label: PARAM_LABEL.reps,
      value: `${item.reps}${PARAM_UNIT.reps}`,
    });
  if (chips.length === 0) return null;
  return (
    <div
      data-testid="cond-settings"
      className="mt-3 flex flex-wrap items-center justify-center gap-2"
    >
      {chips.map((c) => (
        <span
          key={c.key}
          className="inline-flex items-center gap-1.5 rounded-full border border-brand/40 bg-brand-soft px-3 py-1.5"
        >
          <span className="text-brand">{c.icon}</span>
          <span className="text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            {c.label}
          </span>
          <span className="text-sm font-bold tabular-nums text-brand">
            {c.value}
          </span>
        </span>
      ))}
    </div>
  );
}

/**
 * 컨디셔닝 시간/속도/경사 스크러버 (고정 끔) — 그 항목이 가진 파라미터만 보여준다.
 * 본운동 스크러버와 동일 UX(좌우 드래그·± ·탭 입력). 완료 시 값이 기록된다.
 */
function CondScrubbers({
  itemId,
  duration,
  speed,
  incline,
  sets,
  reps,
  onChange,
}: {
  itemId: string;
  duration: number | null;
  speed: number | null;
  incline: number | null;
  sets: number | null;
  reps: number | null;
  onChange: (patch: {
    duration?: number | null;
    speed?: number | null;
    incline?: number | null;
    sets?: number | null;
    reps?: number | null;
  }) => void;
}) {
  const params = getConditioningItem(itemId)?.params ?? [];
  if (params.length === 0) return null;
  return (
    <div className="mt-4 w-full">
      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${Math.min(3, params.length)}, minmax(0, 1fr))` }}
      >
        {params.includes("duration") ? (
          <NumberScrubber
            label={PARAM_LABEL.duration}
            value={duration}
            unit={PARAM_UNIT.duration}
            min={1}
            max={120}
            step={1}
            onChange={(v) => onChange({ duration: v ?? 1 })}
          />
        ) : null}
        {params.includes("speed") ? (
          <NumberScrubber
            label={PARAM_LABEL.speed}
            value={speed}
            unit={PARAM_UNIT.speed}
            min={1}
            max={30}
            step={1}
            onChange={(v) => onChange({ speed: v ?? 1 })}
          />
        ) : null}
        {params.includes("incline") ? (
          <NumberScrubber
            label={PARAM_LABEL.incline}
            value={incline}
            unit={PARAM_UNIT.incline}
            min={0}
            max={30}
            step={1}
            onChange={(v) => onChange({ incline: v ?? 0 })}
          />
        ) : null}
        {params.includes("sets") ? (
          <NumberScrubber
            label={PARAM_LABEL.sets}
            value={sets}
            unit={PARAM_UNIT.sets}
            min={1}
            max={20}
            step={1}
            onChange={(v) => onChange({ sets: v ?? 1 })}
          />
        ) : null}
        {params.includes("reps") ? (
          <NumberScrubber
            label={PARAM_LABEL.reps}
            value={reps}
            unit={PARAM_UNIT.reps}
            min={1}
            max={100}
            step={1}
            onChange={(v) => onChange({ reps: v ?? 1 })}
          />
        ) : null}
      </div>
    </div>
  );
}

/** 음성 코치 켜고 끄기 — 스피커 아이콘 하나(한 줄 코치 3단계). */
function VoiceToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      aria-label={on ? "음성 코치 끄기" : "음성 코치 켜기"}
      data-testid="voice-toggle"
      className={`inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-xs font-medium transition ${
        on ? "bg-brand/20 text-brand" : "bg-white/10 text-zinc-300 hover:bg-white/15"
      }`}
    >
      {on ? <Volume2 aria-hidden="true" size={14} /> : <VolumeX aria-hidden="true" size={14} />}
      음성 코치 {on ? "켜짐" : "꺼짐"}
    </button>
  );
}

const INTRO_SEEN_KEY = "jimkkun:intro-seen";

/** 준비 카드를 넘긴 운동 id — 기기에만(보조 편의). 못 읽으면 빈 목록(카드가 한 번 더 뜰 뿐). */
function readIntroSeen(): ReadonlySet<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(INTRO_SEEN_KEY);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === "string").slice(-500) : []);
  } catch {
    return new Set();
  }
}
function writeIntroSeen(ids: ReadonlySet<string>) {
  try {
    window.localStorage.setItem(INTRO_SEEN_KEY, JSON.stringify([...ids].slice(-500)));
  } catch {
    /* 저장 못 해도 이번 화면에서는 닫힌다 */
  }
}

/**
 * 처음 하는 운동 — 첫 세트 전 '준비 3가지'(한 줄 코치 2단계).
 * 목록 한 번, 버튼 하나. 첫 세트를 끝내거나 '준비됐어요' 를 누르면 사라지고 한 줄 자막으로 돌아간다.
 */
function IntroCard({ steps, onReady }: { steps: string[]; onReady: () => void }) {
  return (
    <section
      data-testid="intro-card"
      aria-label="처음 해 보는 운동 준비"
      className="mt-3 w-full rounded-2xl border border-brand/30 bg-brand-soft px-4 py-3"
    >
      <p className="text-sm font-bold text-brand">처음 해 보는 운동이에요 · 준비 {steps.length}가지</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-snug text-zinc-900 dark:text-zinc-100">
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <button
        type="button"
        onClick={onReady}
        className="app-press mt-3 flex h-10 w-full items-center justify-center rounded-xl bg-brand text-sm font-semibold text-white dark:text-zinc-950"
      >
        준비됐어요
      </button>
    </section>
  );
}

/** 사진 두 장(시작·끝) 교차 재생과 같은 주기 — exercise-photo-demo 기본값. */
const PHOTO_CYCLE_MS = 2600;

/**
 * 영상 + 한 줄 자막(한 줄 코치). AI 동작 영상(ai-v3)은 재생 시각으로 지금 동작 구간을 계산해
 * **영상 동작에 맞춰** 준비·동작·돌아오기 문구를 바꾼다. 사양을 모르는 영상(유튜브·관리자 영상)은
 * 시간 순서로만 넘긴다.
 */
function VideoWithCaption({
  media,
  steps,
  overlay,
  nextSrc,
}: {
  nextSrc?: string | null;
  media: NonNullable<Extract<GuidedItem, { kind: "main" }>["media"]>;
  steps: string[];
  overlay?: ReactNode;
}) {
  const spec = motionSpecForUrl(media.url);
  const [videoSlot, setVideoSlot] = useState<CaptionSlot>(0);
  const timedSlot = useTimedSlot();
  const slot = spec ? videoSlot : timedSlot;
  return (
    <div className="w-full max-w-md">
      {/* 운동 차례가 되면 자동 재생(음소거). 버튼 안 눌러도 실행됨. */}
      <div className="relative">
        <MediaEmbed
          url={media.url}
          darkUrl={media.darkUrl}
          kind={media.kind}
          autoPlay
          compact
          nextSrc={nextSrc}
          onTime={spec ? (t) => setVideoSlot(slotOfPhase(motionPhaseAt(t, spec))) : undefined}
        />
        {overlay}
      </div>
      <MotionCaptionLine steps={steps} slot={slot} synced={spec !== null} />
    </div>
  );
}

/** 사진 두 장 + 한 줄 자막 — 시작 사진엔 준비, 끝 사진엔 동작·돌아오기 문구. */
function PhotoWithCaption({
  frames,
  steps,
  overlay,
}: {
  frames: [string, string];
  steps: string[];
  overlay?: ReactNode;
}) {
  const slot = usePhotoSlot(PHOTO_CYCLE_MS);
  return (
    <div className="w-full max-w-md">
      <div className="relative">
        <ExercisePhotoDemo frames={frames} cycleMs={PHOTO_CYCLE_MS} poseLabels compact />
        {overlay}
      </div>
      <MotionCaptionLine steps={steps} slot={slot} synced />
    </div>
  );
}

/**
 * 방법 문구가 없는 항목(튜토리얼이 아닌 경우)의 시각 자료.
 * 막대인간(SVG) 일러스트는 쓰지 않는다 — 실사 사진이 있으면 사진, 없으면 빈 그라데이션.
 * - main: 관리자 영상 > 실사 사진
 * - warmup/cooldown: 컨디셔닝 실사 사진(없으면 그라데이션)
 */
function ItemVisual({
  item,
  hideCaption = false,
  overlay,
  nextSrc,
}: {
  item: GuidedItem;
  /** 숨긴 채 준비해 둘 다음 영상. */
  nextSrc?: string | null;
  hideCaption?: boolean;
  /** 미디어 위에 얹을 것(자극 부위 그림·좌우 화살표). 자막 줄 위로는 올라가지 않는다. */
  overlay?: ReactNode;
}) {
  // 글 튜토리얼·빈 시각 자료 — 자막 줄이 없으니 전체를 기준으로 얹는다.
  const tutorial = (steps: string[]) => (
    <div className="relative w-full max-w-md">
      <ExerciseTutorial frames={null} steps={steps} />
      {overlay}
    </div>
  );
  const bare = overlay ? <div className="relative w-full">{overlay}</div> : null;
  if (item.kind === "main") {
    const captionSteps = hideCaption ? [] : item.method;
    if (item.media) {
      return <VideoWithCaption media={item.media} steps={captionSteps} overlay={overlay} nextSrc={nextSrc} />;
    }
    const frames = exercisePhotoFrames(item.exerciseId, item.equipment);
    if (frames) return <PhotoWithCaption frames={frames} steps={captionSteps} overlay={overlay} />;
    // 실사 사진·영상이 없는 운동(예: 신규 1,200여 종)은 운동법 단계를
    // 튜토리얼(그라데이션 위 단계 자막, 자동 전환)로 보여준다 — 빈 화면 방지.
    if (item.method.length > 0) return tutorial(item.method);
    return bare;
  }
  // 런닝은 검수된 연속 동작 영상으로, 나머지는 실사 시연을 유지한다.
  if (item.itemId === "running") {
    return (
      <VideoWithCaption
        media={RUNNING_MEDIA}
        nextSrc={nextSrc}
        steps={hideCaption ? [] : item.method}
        overlay={overlay}
      />
    );
  }
  // 나머지 워밍업·마무리: 실사 시연 2프레임, 없으면 방법 문구 튜토리얼.
  const condFrames = conditioningPhotoFrames(item.itemId);
  if (condFrames) return <PhotoWithCaption frames={condFrames} steps={item.method} overlay={overlay} />;
  if (item.method.length > 0) return tutorial(item.method);
  return bare;
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createWorkoutSessionId } from "./session-id";
import dynamic from "next/dynamic";
import Link from "next/link";
import { CheckCircle2, Pause, Play, Plus, RotateCcw, Save, Timer } from "lucide-react";

import { useTodayOrder } from "@/features/routine/components/today-order-scope";
import {
  isQueueItemActive,
  shouldAutoEndSession,
  shouldShowSessionFinished,
} from "@/features/workout-timer/queue-filter";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { addWorkoutDurationAction } from "@/features/workout-timer/workout-session-actions";
import {
  clearSavedMark,
  elapsedMs,
  formatElapsed,
  readTimer,
  readFinished,
  reconcileResume,
  resetSessionTimer,
  seoulTodayYmd,
  setSavedMark,
  startSessionState,
  takeUnsavedDelta,
  writeFinished,
  writeTimer,
  type TimerState,
} from "@/features/workout-timer/timer-store";
import type { GuidedItem } from "@/features/workout-timer/guided-workout";
import { useNotificationCenter } from "@/features/notifications/notification-center";
import { shouldPrompt } from "@/features/workout-timer/inactivity";
import { queueToRestInputs } from "@/features/routine/rest-remaining";
import { restRemainingTodayAction } from "@/features/routine/rest-remaining-actions";
import { ensurePushSubscribed } from "@/features/notifications/push-client";
import {
  startActiveSessionAction,
  updateActiveActivityAction,
  snoozeActiveAction,
  endActiveSessionAction,
} from "@/features/workout-timer/active-state-actions";
import { writeWorkoutSession } from "@/features/health/workout-write";
import { getWorkoutEffectAction } from "@/features/routine/workout-effect-actions";
import type { WorkoutEffectData } from "@/features/workout-effect/types";
import { WorkoutCompleteEffect } from "@/features/workout-effect/components/workout-complete-effect";

// 가이드 오버레이(일러스트/플립북 등 ~1.5k줄)는 "운동 시작" 탭 전까지 필요 없으므로
// 동적 로드해 홈 화면 초기 번들에서 제외한다.
const GuidedOverlay = dynamic(
  () =>
    import("@/features/workout-timer/guided-workout").then(
      (m) => m.GuidedOverlay,
    ),
  { ssr: false },
);

/** 폰/앱 로컬 알림 — 권한이 있을 때만. 서비스워커가 있으면 액션(예/아니오) 버튼 포함. */
function showLocalNotification(title: string, body: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  const opts: NotificationOptions = {
    body,
    tag: "workout-end",
    requireInteraction: true,
    // 일부 타입 정의엔 actions 가 없지만 SW showNotification 에선 동작.
    actions: [
      { action: "yes", title: "예" },
      { action: "no", title: "아니오" },
    ],
  } as NotificationOptions;
  try {
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker
        .getRegistration()
        .then((reg) => {
          if (reg) reg.showNotification(title, opts);
          else new Notification(title, { body });
        })
        .catch(() => {
          try {
            new Notification(title, { body });
          } catch {
            /* noop */
          }
        });
    } else {
      new Notification(title, { body });
    }
  } catch {
    /* noop */
  }
}

/**
 * 경과 시간 표시 — 자체 1초 틱으로 갱신해, 부모(WorkoutSessionTimer/GuidedOverlay)가
 * 매초 리렌더되지 않게 격리한다. 정지 상태(pausedAt!=null)면 틱하지 않음.
 */
function LiveElapsed({
  state,
  className,
}: {
  state: TimerState;
  className?: string;
}) {
  const [, setT] = useState(0);
  useEffect(() => {
    if (state.pausedAt !== null) return;
    const id = window.setInterval(() => setT((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [state]);
  return <span className={className}>{formatElapsed(elapsedMs(state))}</span>;
}

/**
 * "오늘 할 운동" 상단 세션 스톱워치 + 가이드 트리거.
 *
 * 동작
 * - 운동 시작: 새 세션. forDate = 오늘
 * - 일시정지/재개: 누적 시간 freeze/unfreeze
 * - 정지(Save): 그때까지 누적된 시간을 DB 에 더하고 타이머 reset (캘린더에 반영)
 * - 자정 롤오버: forDate 와 오늘이 다르면 자동으로 어제 분 저장 + 새 세션 시작
 *   (사용자가 자정 넘긴 후 앱을 켜도 어제분이 캘린더에 정확히 기록됨)
 */
type TimerBodyProps = Parameters<typeof WorkoutSessionTimerBody>[0];

/** 운동 타이머 + 운동을 다 마치면 부위별 점수 연출(전체 화면)을 띄운다. */
export function WorkoutSessionTimer(props: Omit<TimerBodyProps, "onWorkoutDone">) {
  const [effect, setEffect] = useState<WorkoutEffectData | null>(null);
  return (
    <>
      <WorkoutSessionTimerBody {...props} onWorkoutDone={setEffect} />
      {effect ? <WorkoutCompleteEffect data={effect} onClose={() => setEffect(null)} /> : null}
    </>
  );
}

function WorkoutSessionTimerBody({
  queueItems = [],
  doneOrSkippedIds = [],
  hideVideos = false,
  showGuide = true,
  indoorRun = true,
  weightKg,
  lockWeightReps = false,
  postureEnabled = false,
  weightSteps = {},
  onWorkoutDone,
}: {
  /** 운동을 끝까지 마쳤을 때 오늘의 부위별 점수를 알린다(연출용). */
  onWorkoutDone?: (data: WorkoutEffectData) => void;
  /** 워밍업·본운동·마무리 '모든' 항목(완료/스킵 포함). 필터는 아래에서. */
  queueItems?: GuidedItem[];
  /** 서버 기준 완료/스킵된 row id. 로컬 오버라이드가 없으면 이걸로 큐에서 제외. */
  doneOrSkippedIds?: string[];
  /** 개인설정 '운동영상 안 보기'. true 면 영상 가이드 없이 타이머(중지/시작/저장)만. */
  hideVideos?: boolean;
  /** 개인설정: 상세 가이드 카드 표시. */
  showGuide?: boolean;
  /** 개인설정: 런닝 차례를 실내 런닝 모드(카메라)로. 기본 true(2026-12-17). */
  indoorRun?: boolean;
  /** 런닝머신 칼로리 계산용 체중(kg). */
  weightKg?: number;
  /** 무게·횟수 고정. false 면 운동모드에서 무게·횟수·세트를 그때그때 설정. */
  lockWeightReps?: boolean;
  /** 운동 모드 안 'AI 자세 분석' 노출(디버그 계정). */
  postureEnabled?: boolean;
  /** 종목별 증량 단위(kg). 운동모드의 ± 폭과 '증량 단위' 바꾸기에 쓴다. */
  weightSteps?: Record<string, number>;
}) {
  const router = useRouter();
  const { showPrompt, clearPrompt } = useNotificationCenter();
  const orderScope = useTodayOrder();
  // 드래그로 순서를 바꿨으면(공유 컨텍스트) 가이드 큐의 해당 종류 항목들을 그 순서로
  // 재정렬한다. 워밍업 → 본운동 → 마무리 블록 위치는 그대로 두고, 각 블록 안에서만
  // 정렬한다. 해당 종류 order 가 null(정렬 안 함)이면 서버가 내려준 순서를 쓴다.
  const mainOrder = orderScope?.order.main ?? null;
  const warmupOrder = orderScope?.order.warmup ?? null;
  const cooldownOrder = orderScope?.order.cooldown ?? null;
  const completion = orderScope?.completion ?? null;
  const queue = useMemo(() => {
    // 1) 완료/스킵 항목 제외 — 로컬 오버라이드 우선, 없으면 서버 상태.
    //    (휴식 취소 후 바로 시작해도 그 운동이 뜨고, 방금 스킵한 건 빠진다.)
    const serverInactive = new Set(doneOrSkippedIds);
    const active = queueItems.filter((it) =>
      isQueueItemActive(it.rowId, serverInactive, completion),
    );
    const result = [...active];
    const byKind: { kind: GuidedItem["kind"]; ord: string[] | null }[] = [
      { kind: "warmup", ord: warmupOrder },
      { kind: "main", ord: mainOrder },
      { kind: "cooldown", ord: cooldownOrder },
    ];
    for (const { kind, ord } of byKind) {
      if (!ord) continue;
      const rank = new Map(ord.map((id, i) => [id, i]));
      const idxs: number[] = [];
      active.forEach((q, i) => {
        if (q.kind === kind) idxs.push(i);
      });
      const sorted = idxs
        .map((i) => active[i])
        .sort((a, b) => (rank.get(a.rowId) ?? 0) - (rank.get(b.rowId) ?? 0));
      idxs.forEach((i, j) => {
        result[i] = sorted[j];
      });
    }
    return result;
  }, [queueItems, doneOrSkippedIds, completion, mainOrder, warmupOrder, cooldownOrder]);
  const [state, setState] = useState<TimerState | null>(null);
  const [guided, setGuided] = useState(false);
  const [sessionFinished, setSessionFinished] = useState(false);
  const [saveAsk, setSaveAsk] = useState(false);
  const [resetAsk, setResetAsk] = useState(false);
  const [savingErr, setSavingErr] = useState<string | null>(null);
  // 자정 롤오버 중복 방지 — 한 번 처리한 forDate 는 다시 처리 안 함
  const rolledOverRef = useRef<string | null>(null);
  // ── 무활동 종료 감지용 refs (콜백에서 최신값을 읽기 위해 ref 로 동기화) ──
  const queueRef = useRef<GuidedItem[]>([]);
  const stateRef = useRef<TimerState | null>(null);
  const lastActivityRef = useRef<number>(0); // 마운트 시 effect 에서 now 로 설정
  const promptedRef = useRef(false); // 종료 알림이 떠 있는지
  const prevQueueLenRef = useRef(0);
  const hadItemsRef = useRef(false); // 한 번이라도 남은 운동이 있었는지(자동 종료 판정)
  const pendingDurationRef = useRef<{ forDate: string; deltaSec: number } | null>(null);
  const endingRef = useRef(false); // 자동 종료와 버튼 종료가 겹쳐 이중 내보내는 것 방지
  const handlersRef = useRef<{
    endWithRest: () => void;
    snooze: () => void;
    endTimerOnly: () => void;
  }>({ endWithRest: () => {}, snooze: () => {}, endTimerOnly: () => {} });
  // 콜백/인터벌에서 최신 값을 읽도록 ref 동기화(렌더 중 직접 대입 금지 → effect).
  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  /** 서버 액션 호출 + 결과 처리. 실패 시 사용자에게 알림. */
  async function saveDuration(forDate: string, sec: number): Promise<boolean> {
    if (sec <= 0) return true;
    try {
      const res = await addWorkoutDurationAction(forDate, sec);
      if (!res.ok) {
        setSavingErr(res.error);
        // 콘솔에도 — 실패 원인이 schema 미적용일 가능성 높음
        // eslint-disable-next-line no-console
        console.error("[workout] 저장 실패:", res.error);
        return false;
      }
      // 캘린더·히스토리 화면 즉시 반영
      router.refresh();
      return true;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setSavingErr(msg);
      // eslint-disable-next-line no-console
      console.error("[workout] 저장 예외:", e);
      return false;
    }
  }

  // 운동모드에서 운동상세로 갔다가 돌아오면(세션 플래그) 운동모드를 자동 재오픈.
  // (상세 → 뒤로/홈 → /routine 재마운트 시 1회 소비.)
  useEffect(() => {
      try {
        if (sessionStorage.getItem("heltch.resumeWorkout") === "1") {
          sessionStorage.removeItem("heltch.resumeWorkout");
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setGuided(true);
      }
    } catch {
      /* noop */
    }
  }, []);

  // 운동모드 화면은 따로 받는 묶음이다 — 연결돼 있을 때 미리 받아 둔다(2026-10-14).
  // 🔴 안 받아 둔 채 지하(오프라인)에서 '운동 시작·다시 운동하기'를 누르면 화면을 못 받아
  //    오류 → 새로고침 → '오프라인이에요'로 떨어졌다("오프라인일 때 눌러도 안 된다").
  //    한 번 받으면 service worker 가 간직해 다음부터는 연결 없이도 열린다.
  useEffect(() => {
    void import("@/features/workout-timer/guided-workout").catch(() => {
      /* 지금 오프라인 — 예전에 받아 둔 것이 있으면 그걸로 열린다 */
    });
  }, []);

  // 운동모드가 열려 있는데 시간이 멈춰 있으면 다시 흐르게 한다 — 운동모드 안에는
  // '다시 시작' 버튼이 없어서, 운동법 보기에서 돌아오면 시간이 멈춘 채로 남았다.
  useEffect(() => {
    if (guided && state && state.pausedAt !== null) resume();
    // resume 은 state 만 본다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guided, state]);

  // 1) localStorage 복원 + 자정 롤오버 체크
  useEffect(() => {
    lastActivityRef.current = Date.now(); // 무활동 기준 시각 초기화
    const raw = readTimer();
    // 화면 잠금·백그라운드·앱 재생성 여부와 무관하게 실행 중이던 시간을 유지한다.
    const restored = reconcileResume(raw, Date.now());
    if (restored) {
      // forDate 와 오늘이 다르면: 어제까지의 (실제 운동)시간을 저장하고 타이머는 reset
      const today = seoulTodayYmd();
      if (restored.forDate !== today && rolledOverRef.current !== restored.forDate) {
        rolledOverRef.current = restored.forDate;
        const d = takeUnsavedDelta(restored);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (d) void saveDuration(d.forDate, d.deltaSec);
        clearSavedMark();
        // 새 세션 시작 (계속 운동 중이라고 가정 — 일시정지 상태였으면 유지)
        const fresh: TimerState = {
          sessionId: createWorkoutSessionId(),
          startedAt: Date.now(),
          pausedAt: restored.pausedAt !== null ? Date.now() : null,
          accumulated: 0,
          forDate: today,
          lastSeenAt: Date.now(),
        };
        writeTimer(fresh);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setState(fresh);
        return;
      }
    }
    // 같은 날의 상태를 복원하고, 세션이 없으면 남은 라이브 알림도 정리한다.
    writeTimer(restored);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(restored);
    // saveDuration 은 closure 로 고정 — deps 에 넣을 필요 없음
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2) 1초마다 리렌더 + 자정 체크
  useEffect(() => {
    if (!state) return;
    const id = window.setInterval(() => {
      // 자정 체크 — 실행 중일 때만 (일시정지면 시간 흐르지 않으니 굳이 X)
      if (state.pausedAt === null) {
        const today = seoulTodayYmd();
        if (state.forDate !== today && rolledOverRef.current !== state.forDate) {
          rolledOverRef.current = state.forDate;
          const d = takeUnsavedDelta(state);
          if (d) void saveDuration(d.forDate, d.deltaSec);
          clearSavedMark();
          const fresh: TimerState = {
            sessionId: createWorkoutSessionId(),
            startedAt: Date.now(),
            pausedAt: null,
            accumulated: 0,
            forDate: today,
          };
          writeTimer(fresh);
          setState(fresh);
          return;
        }
        // 저장된 실행 상태를 갱신한다. 공백 길이로 운동 여부를 판정하지 않는다.
        // setState 없이 localStorage 만 갱신(startedAt/accumulated 불변).
        writeTimer({ ...state, lastSeenAt: Date.now() }, { syncNotification: false });
      }
      // 경과 시간 표시는 LiveElapsed 가 자체 틱으로 갱신 → 여기선 리렌더 불필요.
    }, 1000);
    return () => window.clearInterval(id);
    // saveDuration 은 closure 로 고정 — state 만 deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // 3) 백그라운드 복귀 즉시 실제 시각 기준 경과를 다시 표시한다.
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState !== "visible") return;
      const cur = readTimer();
      if (!cur || cur.pausedAt !== null) return;
      const rec = reconcileResume(cur, Date.now());
      if (rec) {
        writeTimer(rec, { syncNotification: false });
        setState(rec);
      }
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  function start() {
    setSessionFinished(false);
    endingRef.current = false;
    pendingDurationRef.current = null;
    // 같은 날 전체 완료 후 완료를 취소하고 다시 시작하면, 끝낸 시간에서 이어 간다
    // (예전엔 00:00 부터 다시 흘러 "운동시간이 초기화"된 것처럼 보였다).
    // 이미 DB 에 올린 초는 저장 마크로 맞춰 두어 두 번 더하지 않는다.
    const { state: s, savedMark } = startSessionState(
      readFinished(),
      seoulTodayYmd(),
      Date.now(),
      createWorkoutSessionId(),
    );
    clearSavedMark();
    if (savedMark) setSavedMark(savedMark);
    writeTimer(s);
    setState(s);
    lastActivityRef.current = Date.now();
    promptedRef.current = false;
    // 폰 알림(30분 무활동 종료 확인)용 권한 요청 + 웹푸시 구독(닫힌 앱 대응).
    try {
      if ("Notification" in window) {
        if (Notification.permission === "default") {
          void Notification.requestPermission().then(() => void ensurePushSubscribed());
        } else if (Notification.permission === "granted") {
          void ensurePushSubscribed();
        }
      }
    } catch {
      /* noop */
    }
    // 서버에 활성 세션 등록(닫힌 앱에서도 cron 이 무활동 감지).
    void startActiveSessionAction(queueToRestInputs(queue));
    // 영상 보기 모드에서만 가이드 오버레이를 연다. '안 보기'면 타이머만.
    if (!hideVideos && queue.length > 0) setGuided(true);
  }
  function pause() {
    if (!state || state.pausedAt !== null) return;
    const now = Date.now();
    const s: TimerState = {
      sessionId: state.sessionId,
      startedAt: state.startedAt,
      pausedAt: now,
      accumulated: state.accumulated + (now - state.startedAt),
      forDate: state.forDate,
      baseSec: state.baseSec,
    };
    writeTimer(s);
    setState(s);
  }
  function resume() {
    if (!state || state.pausedAt === null) return;
    const s: TimerState = {
      sessionId: state.sessionId,
      startedAt: Date.now(),
      pausedAt: null,
      accumulated: state.accumulated,
      forDate: state.forDate,
      lastSeenAt: Date.now(),
      baseSec: state.baseSec,
    };
    writeTimer(s);
    setState(s);
    lastActivityRef.current = Date.now();
    // 돌아와서 이어서 운동 — 서버 활성 세션 재활성화(닫힌 앱 감지 재개).
    void updateActiveActivityAction(queueToRestInputs(queue));
    // 영상 보기 모드: '운동 다시 시작하기'가 가이드도 다시 연다.
    if (!hideVideos && queue.length > 0) setGuided(true);
  }
  function requestSave() {
    setSaveAsk(true);
  }
  function confirmReset() {
    setResetAsk(false);
    const current = stateRef.current;
    if (!current || endingRef.current) return;
    const fresh = resetSessionTimer(
      current,
      seoulTodayYmd(),
      Date.now(),
      createWorkoutSessionId(),
    );
    pendingDurationRef.current = null;
    stateRef.current = fresh;
    setState(fresh);
    setSavingErr(null);
    lastActivityRef.current = Date.now();
    promptedRef.current = false;
    clearPrompt();
    void updateActiveActivityAction(queueToRestInputs(queueRef.current));
  }
  /**
   * 타이머 종료 공통 — '아직 안 올린' 누적 시간을 DB 에 더하고(=기록) 타이머 reset.
   * 종료 알림도 정리한다. 다시 운동을 시작하면 그날 누적에 이어 더해진다.
   */
  async function endSession(): Promise<boolean> {
    const s = stateRef.current;
    if (!s) return true;
    if (endingRef.current) return false;
    endingRef.current = true;
    const totalSec = Math.floor(elapsedMs(s) / 1_000);
    // Health Connect 에는 이번 세션 길이만 — 같은 날 이어받은 초는 이미 앞 세션으로 기록됐다.
    const durationSec = Math.max(0, totalSec - (s.baseSec ?? 0));
    const endedAtMs = Date.now();
    // 운동 완료마다 이미 누적했을 수 있으니 '아직 안 올린 만큼'만 더한다(이중 가산 방지).
    const d = pendingDurationRef.current ?? takeUnsavedDelta(s);
    pendingDurationRef.current = d;
    if (d) {
      const ok = await saveDuration(d.forDate, d.deltaSec);
      if (!ok) {
        endingRef.current = false;
        return false; // 실패 시 상태 유지해 재시도 가능
      }
    }
    pendingDurationRef.current = null;
    clearSavedMark();
    // 같은 날 다시 시작하면 여기서 이어 가도록 그날 누적 초를 남긴다.
    writeFinished({ forDate: s.forDate, totalSec });
    writeTimer(null);
    stateRef.current = null;
    setState(null);
    promptedRef.current = false;
    clearPrompt();
    void endActiveSessionAction(); // 서버 활성 세션 종료(더 이상 푸시 안 함)
    // Health Connect 실패는 앱의 운동 기록 저장을 막지 않는다. 사용자가 설정에서
    // ExerciseSession 쓰기 권한을 연결한 경우에만 네이티브 브리지가 실제로 기록한다.
    const sessionId = s.sessionId ?? `${s.forDate}-${s.startedAt}`;
    void writeWorkoutSession(endedAtMs, durationSec, sessionId);
    return true;
  }

  /** 정지(Save) = 누적 시간을 캘린더에 올리고 타이머 reset. */
  async function confirmSave() {
    setSaveAsk(false);
    await endSession();
  }

  /** 가이드 완주(마지막 항목까지 처리) 시 자동 종료(기록). */
  async function handleGuidedAllComplete() {
    const current = stateRef.current;
    const minutes = current ? elapsedMs(current) / 60_000 : 0;
    const ended = await endSession();
    if (ended) {
      setSessionFinished(true);
      setGuided(false);
      void getWorkoutEffectAction(minutes).then((data) => {
        if (data) onWorkoutDone?.(data);
      });
    }
    return ended;
  }

  // '예' — 완료 외 남은 운동을 휴식(skip) 처리하고 타이머 종료(기록).
  async function endWithRest() {
    promptedRef.current = false;
    clearPrompt();
    const inputs = queueToRestInputs(queueRef.current);
    if (inputs.planRows.length || inputs.warmup.length || inputs.cooldown.length) {
      try {
        await restRemainingTodayAction(inputs);
      } catch {
        /* 휴식 처리 실패해도 타이머는 종료 */
      }
    }
    await endSession();
    router.refresh();
  }

  // '아니오' — 닫고 다시 30분 무활동 감지(타이머는 계속).
  function snooze() {
    promptedRef.current = false;
    clearPrompt();
    lastActivityRef.current = Date.now();
    void snoozeActiveAction(); // 서버: 다시 30분 무활동 감지
  }

  // 모든 운동 완료 시 타이머 종료(기록).
  async function endTimerOnly() {
    await endSession();
  }

  // 종료 여부만 묻는다. 응답하지 않아도 운동시간은 계속 흐른다.
  function raiseEndPrompt() {
    if (promptedRef.current) return;
    promptedRef.current = true;
    showPrompt({
      id: `end-${Date.now()}`,
      title: "운동을 종료하시겠습니까?",
      body: "30분 동안 완료된 운동이 없어요. ‘예’를 누르면 남은 운동을 휴식 처리하고 타이머를 종료합니다.",
      onYes: () => void handlersRef.current.endWithRest(),
      onNo: () => handlersRef.current.snooze(),
    });
    showLocalNotification(
      "운동을 종료하시겠습니까?",
      "30분 동안 완료된 운동이 없어요. 예/아니오를 눌러주세요.",
    );
  }

  // 콜백(앱 내 벨/SW 알림)에서 최신 핸들러를 부르도록 ref 동기화(매 렌더).
  useEffect(() => {
    handlersRef.current = { endWithRest, snooze, endTimerOnly };
  });

  // 4) 무활동 감지 — 30초마다 점검. 실행 중 30분간 완료가 없으면 종료 알림.
  useEffect(() => {
    const id = window.setInterval(() => {
      const s = stateRef.current;
      if (!s || s.pausedAt !== null) return;
      if (
        shouldPrompt({
          running: true,
          alreadyPrompted: promptedRef.current,
          remainingCount: queueRef.current.length,
          lastActivityMs: lastActivityRef.current,
          nowMs: Date.now(),
        })
      ) {
        raiseEndPrompt();
      }
    }, 30_000);
    return () => window.clearInterval(id);
    // raiseEndPrompt 는 ref 기반 — deps 불필요
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 5) 완료/스킵으로 남은 큐가 줄면 = 활동 → 무활동 카운트 리셋(+알림 떠 있으면 닫기).
  useEffect(() => {
    if (queue.length < prevQueueLenRef.current) {
      lastActivityRef.current = Date.now();
      // 서버 활성 상태도 갱신(남은 운동 스냅샷 + 무활동 카운트 리셋).
      void updateActiveActivityAction(queueToRestInputs(queue));
      if (promptedRef.current) {
        promptedRef.current = false;
        clearPrompt();
      }
    }
    prevQueueLenRef.current = queue.length;
    if (queue.length > 0) hadItemsRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue.length]);

  // 6) 오늘 운동을 전부 끝내면(완료/스킵으로 큐가 0) 타이머 자동 종료(기록).
  useEffect(() => {
    if (!stateRef.current || guided) return;
    if (shouldAutoEndSession(hadItemsRef.current, queue.length, queueItems.length)) {
      hadItemsRef.current = false;
      void handlersRef.current.endTimerOnly();
    }
  }, [queue.length, queueItems.length, guided]);

  // 7) 서비스워커 알림(예/아니오) 클릭 → 앱 내와 동일 처리.
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }
    function onMsg(e: MessageEvent) {
      const d = e.data as { type?: string; action?: string } | null;
      if (!d || d.type !== "workout-end-response") return;
      if (!promptedRef.current) return;
      if (d.action === "yes") handlersRef.current.endWithRest();
      else handlersRef.current.snooze();
    }
    navigator.serviceWorker.addEventListener("message", onMsg);
    return () => navigator.serviceWorker.removeEventListener("message", onMsg);
  }, []);

  if (!state) {
    // 오늘 할 운동이 있었는데 전부 완료/스킵돼 남은 게 없으면 '수고하셨습니다'(비활성).
    // queue 는 로컬 오버라이드(완료/휴식 취소)로 즉시 갱신 → 미완료가 다시 생기면 바로 '운동 시작' 복귀.
    const allDone = shouldShowSessionFinished(
      sessionFinished,
      queue.length,
      queueItems.length,
    );
    if (allDone) {
      return (
        <div className="w-full">
        <span className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand-soft px-4 text-base font-bold text-brand">
          <CheckCircle2 aria-hidden="true" size={16} />
          수고하셨습니다
        </span>
        <Link href="/community?view=compose" className="mt-1 flex min-h-11 items-center justify-center text-sm font-semibold text-brand">운동 기록 공유하기</Link>
        </div>
      );
    }
    // 오늘 담긴 운동이 하나도 없으면 '운동 시작' 대신 '운동을 추가하세요' 안내.
    if (queueItems.length === 0) {
      return (
        <span className="app-field flex h-12 w-full items-center justify-center gap-2 rounded-2xl border px-4 text-base font-bold text-zinc-500 dark:text-zinc-400">
          <Plus aria-hidden="true" size={16} />
          운동을 추가하세요
        </span>
      );
    }
    return (
      <button
        type="button"
        onClick={start}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 text-base font-bold text-white dark:text-zinc-950 shadow-lg shadow-brand/20 transition hover:bg-brand/90 active:scale-[0.99]"
      >
        <Play aria-hidden="true" size={18} />
        운동 시작
      </button>
    );
  }

  const running = state.pausedAt === null;

  const overlay =
    guided ? (
      <GuidedOverlay
        items={queue}
        // 운동모드에서 나오면(X→중단) 시간 정지. '다시 운동하기'로 들어오면 재개.
        onClose={() => {
          pause();
          setGuided(false);
        }}
        onAllComplete={handleGuidedAllComplete}
        elapsedLabel={
          <>
            <LiveElapsed state={state} />
            <button
              type="button"
              aria-label="운동시간 초기화"
              title="운동시간 초기화"
              onClick={() => setResetAsk(true)}
              className="relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-500 transition hover:bg-white/5 hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand after:absolute after:-inset-2 after:content-['']"
            >
              <RotateCcw aria-hidden="true" size={13} />
            </button>
          </>
        }
        running={running}
        showGuide={showGuide}
        indoorRun={indoorRun}
        weightKg={weightKg}
        lockWeightReps={lockWeightReps}
        postureEnabled={postureEnabled}
        weightSteps={weightSteps}
      />
    ) : null;

  return (
    <>
      {hideVideos ? (
        /* 영상 끄기 모드: 운동모드(가이드)가 없으니 시간 + 중지/시작/저장을 밖에 표시. */
        <div className="flex w-full items-center gap-2 rounded-2xl border border-brand/40 bg-brand-soft px-4 py-3 shadow-sm">
          <Timer
            aria-hidden="true"
            size={16}
            className={`text-brand ${running ? "animate-pulse" : ""}`}
          />
          <LiveElapsed
            state={state}
            className="flex-1 font-mono text-base font-bold tabular-nums text-brand"
          />
          {running ? (
            <button
              type="button"
              aria-label="일시정지"
              title="일시정지"
              onClick={pause}
              className="flex relative h-7 w-7 after:absolute after:-inset-2 after:content-[''] items-center justify-center rounded-full text-brand transition hover:bg-brand-soft"
            >
              <Pause aria-hidden="true" size={14} />
            </button>
          ) : (
            <button
              type="button"
              aria-label="재개"
              title="재개"
              onClick={resume}
              className="flex relative h-7 w-7 after:absolute after:-inset-2 after:content-[''] items-center justify-center rounded-full text-brand transition hover:bg-brand-soft"
            >
              <Play aria-hidden="true" size={14} />
            </button>
          )}
          <button
            type="button"
            aria-label="운동시간 초기화"
            title="운동시간 초기화"
            onClick={() => setResetAsk(true)}
            className="relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-400 transition hover:bg-brand-soft hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand after:absolute after:-inset-2 after:content-['']"
          >
            <RotateCcw aria-hidden="true" size={14} />
          </button>
          <button
            type="button"
            aria-label="정지하고 시간 저장"
            title="정지하고 시간 저장"
            onClick={requestSave}
            className="flex relative h-7 w-7 after:absolute after:-inset-2 after:content-[''] items-center justify-center rounded-full text-brand transition hover:bg-brand-soft"
          >
            <Save aria-hidden="true" size={13} />
          </button>
        </div>
      ) : (
        /* 영상 보기 모드: 시간·중단/다시시작은 운동모드(오버레이) 안에만.
           밖(홈)에선 운동모드로 다시 들어가는 '다시 운동하기'. (런닝은 부위 배지 메뉴로) */
        <button
          type="button"
          onClick={() => {
            resume();
            setGuided(true);
          }}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 text-base font-bold text-white dark:text-zinc-950 shadow-lg shadow-brand/20 transition hover:bg-brand/90 active:scale-[0.99]"
        >
          <Play aria-hidden="true" size={18} />
          다시 운동하기
        </button>
      )}
      {overlay}
      <ConfirmDialog
        open={resetAsk}
        title="운동시간 초기화"
        message="전체 운동시간을 00:00으로 되돌릴까요? 아직 저장하지 않은 시간은 사라집니다. 완료한 운동과 캘린더에 이미 저장된 기록은 유지됩니다."
        confirmLabel="초기화"
        tone="danger"
        onConfirm={confirmReset}
        onCancel={() => setResetAsk(false)}
      />
      <ConfirmDialog
        open={saveAsk}
        title="운동 정지 + 저장"
        message={`운동 시간을 캘린더에 저장합니다 (${state.forDate} · ${formatElapsed(elapsedMs(state))}).`}
        confirmLabel="저장"
        tone="default"
        onConfirm={confirmSave}
        onCancel={() => setSaveAsk(false)}
      />
      <ConfirmDialog
        open={savingErr !== null}
        title="저장 실패"
        message="운동 시간을 저장하지 못했어요. 연결 상태를 확인한 뒤 다시 저장해 주세요."
        confirmLabel="확인"
        cancelLabel=""
        tone="danger"
        onConfirm={() => setSavingErr(null)}
        onCancel={() => setSavingErr(null)}
      />
    </>
  );
}

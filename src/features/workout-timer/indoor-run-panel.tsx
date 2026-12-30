"use client";

import { useEffect, useImperativeHandle, useRef, useState, type PointerEvent, type ReactNode, type Ref } from "react";
import { Eye, Pause, Play, Users } from "lucide-react";
import { seoulYmd } from "@/features/routine/data";
import { clockLabel, runProgress, targetSeconds } from "./indoor-run-progress";
import {
  addRunTime,
  clampSetting,
  EMPTY_TOTALS,
  hiddenGap,
  INDOOR_CHECKPOINT_KEY,
  kmLabel,
  paceLabel,
  parseIndoorCheckpoint,
  runResult,
  SCENERY_NAME,
  sceneryForDistance,
  SETTING_RANGE,
  type IndoorCheckpoint,
  type IndoorRunResult,
  type RunSettings,
  type RunTotals,
  type SettingKind,
} from "./indoor-run-session";
import { CompanionSheet, FinishSheet, SettingSheet } from "./indoor-run-sheets";
import { COMPANIONS, TreadmillSceneView, type CompanionKey, type SceneView } from "./treadmill-scene-view";
export type { IndoorRunResult } from "./indoor-run-session";

const COMPANION_KEY = "heltch.treadmill.companion";
const TICK_MS = 250;
const SAVE_EVERY_MS = 5_000;
const CHEER_EVERY_SEC = 180;
const TOAST_MS = 3_500;
const GAP_NOTICE_MS = 60_000;

type Phase = "ready" | "running" | "paused";
type OpenSheet = "finish" | "companion" | SettingKind | null;

/** 운동 모드 아래 버튼이 부른다 — 끝내기 시트 열기 · 넘길 때 이어하기 기록 지우기. */
export type IndoorRunHandle = { complete: () => void; discard: () => void };

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeStorage(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* 저장소가 막힌 기기 — 이어하기만 안 된다 */
  }
}
function savedCompanion(): CompanionKey {
  const saved = readStorage(COMPANION_KEY);
  return COMPANIONS.find((c) => c.key === saved)?.key ?? "Mina";
}

/** 한 번 누르면 한 칸, 길게 누르면 계속. */
function StepButton({ label, disabled, onStep, children }: {
  label: string;
  disabled: boolean;
  onStep: () => void;
  children: ReactNode;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeated = useRef(false);
  const step = useRef(onStep);
  useEffect(() => {
    step.current = onStep;
  });
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  function repeat() {
    repeated.current = true;
    step.current();
    timer.current = setTimeout(repeat, 120);
  }
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        if (e.button !== 0) return;
        repeated.current = false;
        stop();
        timer.current = setTimeout(repeat, 400);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        stop();
        // 길게 누른 뒤 따라오는 클릭만 무시한다. 키보드 클릭(detail 0)은 늘 한 칸.
        const held = repeated.current && e.detail !== 0;
        repeated.current = false;
        if (!held) onStep();
      }}
      className="flex h-12 w-12 shrink-0 touch-manipulation select-none items-center justify-center rounded-full bg-white/10 text-2xl font-bold text-zinc-50 active:bg-brand/40 disabled:opacity-30"
    >
      {children}
    </button>
  );
}

/**
 * 런닝머신(2026-12-29) — 센서 없이 속도·경사를 직접 맞추고, 실제 흐른 시간 × 그 속도로 거리·칼로리가 쌓인다.
 * 위는 3D 풍경(1km 마다 바뀜)과 같이 뛰는 친구, 끝내기는 운동 모드 아래 '밀어서 런닝 끝내기' 하나.
 * 속도·경사를 바꿔도 루틴은 바뀌지 않는다(오늘 완료 기록에만 남는다).
 */
export function IndoorRunPanel({
  rowId,
  durationMin,
  initialSpeed,
  initialIncline,
  weightKg,
  isLast,
  sessionPaused,
  onSessionResume,
  onRecord,
  onActiveChange,
  disabled,
  idle,
  handleRef,
}: {
  rowId: string;
  durationMin: number | null;
  initialSpeed?: number | null;
  initialIncline?: number | null;
  weightKg: number;
  isLast: boolean;
  /** 위쪽 운동 '일시정지' — 누르면 런닝도 같이 멈춘다(다시 달리기는 직접). */
  sessionPaused?: boolean;
  /** 운동이 멈춘 채 달리기를 시작하면 운동 시간도 같이 돌린다. */
  onSessionResume?: () => void;
  onRecord: (result: IndoorRunResult) => void;
  /** 쌓인 기록이 있는지 — 있으면 운동 모드가 스와이프를 막고 넘기기 전에 묻는다. */
  onActiveChange: (active: boolean) => void;
  disabled?: boolean;
  /** 다음 운동 영상 미리 받기. */
  idle?: ReactNode;
  handleRef?: Ref<IndoorRunHandle>;
}) {
  const [restored] = useState<IndoorCheckpoint | null>(() =>
    parseIndoorCheckpoint(readStorage(INDOOR_CHECKPOINT_KEY), rowId, seoulYmd()),
  );
  const [phase, setPhase] = useState<Phase>(restored ? "paused" : "ready");
  const [totals, setTotals] = useState<RunTotals>(restored?.totals ?? EMPTY_TOTALS);
  const [settings, setSettings] = useState<RunSettings>(
    () => restored?.settings ?? {
      speedKmh: clampSetting("speed", initialSpeed || 6),
      incline: clampSetting("incline", initialIncline ?? 0),
    },
  );
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const [view, setView] = useState<SceneView>("fp");
  const [companion, setCompanion] = useState<CompanionKey>(savedCompanion);
  const [cheerCount, setCheerCount] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(restored ? "달리던 기록을 불러왔어요" : null);
  /** 화면이 꺼져 있던 동안 더한 몫 — '빼기'가 이만큼만 되돌린다. */
  const [gap, setGapState] = useState<RunTotals | null>(restored?.gap ?? null);
  const [sceneReady, setSceneReady] = useState(false);

  const phaseRef = useRef(phase);
  const totalsRef = useRef(totals);
  const settingsRef = useRef(settings);
  const lastAt = useRef(0);
  const savedAt = useRef(0);
  const startedMs = useRef(restored?.startedMs ?? 0);
  const sessionId = useRef(restored?.clientSessionId ?? "");
  const closed = useRef(false);
  const gapRef = useRef(gap);

  const target = targetSeconds(durationMin);
  const scenery = sceneryForDistance(totals.distanceM);
  const active = totals.sec > 0;

  function setGap(next: RunTotals | null) {
    gapRef.current = next;
    setGapState(next);
  }
  function save() {
    if (closed.current || totalsRef.current.sec <= 0) return;
    savedAt.current = Date.now();
    const checkpoint: IndoorCheckpoint = {
      version: 1,
      rowId,
      forDate: seoulYmd(),
      clientSessionId: sessionId.current,
      startedMs: startedMs.current,
      totals: totalsRef.current,
      settings: settingsRef.current,
      gap: gapRef.current,
    };
    writeStorage(INDOOR_CHECKPOINT_KEY, JSON.stringify(checkpoint));
  }
  function changePhase(next: Phase) {
    phaseRef.current = next;
    setPhase(next);
  }
  /** 지금까지 흐른 시간을 그때 속도·경사로 더한다. 값을 바꾸기 전에 항상 먼저 부른다. */
  function advance() {
    const now = Date.now();
    const dt = (now - lastAt.current) / 1000;
    lastAt.current = now;
    if (phaseRef.current !== "running" || closed.current || !(dt > 0)) return;
    const kind = hiddenGap(dt);
    if (kind === "abandon") {
      changePhase("paused");
      setGap(null);
      setNotice("오래 꺼져 있어서 멈춰 뒀어요");
      save();
      return;
    }
    const before = totalsRef.current;
    const after = addRunTime(before, settingsRef.current, dt, weightKg);
    totalsRef.current = after;
    setTotals(after);
    if (kind === "notice") setGap(addRunTime(EMPTY_TOTALS, settingsRef.current, dt, weightKg));
    const km = Math.floor(after.distanceM / 1000);
    if (km > Math.floor(before.distanceM / 1000)) {
      setToast(`${km}km 달렸어요! 이제 ${SCENERY_NAME[sceneryForDistance(after.distanceM)]}이에요`);
      setCheerCount((n) => n + 1);
    } else if (before.sec < target && after.sec >= target) {
      setToast("목표 달성! 더 뛰어도 좋아요");
      setCheerCount((n) => n + 1);
    } else if (Math.floor(after.sec / CHEER_EVERY_SEC) > Math.floor(before.sec / CHEER_EVERY_SEC)) {
      setCheerCount((n) => n + 1);
    }
    if (now - savedAt.current >= SAVE_EVERY_MS) save();
  }

  // 타이머·화면 이벤트가 늘 최신 함수를 부르게.
  const latest = useRef({ advance, save, toggleRun, setGap });
  useEffect(() => {
    latest.current = { advance, save, toggleRun, setGap };
  });
  useEffect(() => {
    if (sessionPaused && phaseRef.current === "running") latest.current.toggleRun();
  }, [sessionPaused]);
  useEffect(() => {
    if (!gap) return;
    const timer = setTimeout(() => latest.current.setGap(null), GAP_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [gap]);
  useEffect(() => {
    if (phase !== "running") return;
    // 숨은 화면에선 타이머가 띄엄띄엄 돌아 공백을 잘게 쪼갠다 — 돌아왔을 때 한 번에 더한다.
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") latest.current.advance();
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [phase]);
  useEffect(() => {
    function onVisibility() {
      latest.current.advance();
      if (document.visibilityState === "hidden") latest.current.save();
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      // 운동 모드를 닫아도 달린 만큼은 이어하기로 남긴다.
      latest.current.advance();
      latest.current.save();
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);
  const notifyActive = useRef(onActiveChange);
  useEffect(() => {
    notifyActive.current = onActiveChange;
  });
  useEffect(() => {
    notifyActive.current(active);
    return () => notifyActive.current(false);
  }, [active]);

  function toggleRun() {
    if (disabled || closed.current) return;
    setNotice(null);
    if (phaseRef.current === "running") {
      advance();
      changePhase("paused");
      save();
      return;
    }
    if (!sessionId.current) {
      sessionId.current = crypto.randomUUID();
      startedMs.current = Date.now();
    }
    lastAt.current = Date.now();
    changePhase("running");
    if (sessionPaused) onSessionResume?.();
  }
  function changeSetting(kind: SettingKind, value: number) {
    advance();
    const next = clampSetting(kind, value);
    const updated = kind === "speed"
      ? { ...settingsRef.current, speedKmh: next }
      : { ...settingsRef.current, incline: next };
    settingsRef.current = updated;
    setSettings(updated);
  }
  function undoGap() {
    if (!gap) return;
    const t = totalsRef.current;
    const back: RunTotals = {
      sec: Math.max(0, t.sec - gap.sec),
      distanceM: Math.max(0, t.distanceM - gap.distanceM),
      kcal: Math.max(0, t.kcal - gap.kcal),
      inclineSec: Math.max(0, t.inclineSec - gap.inclineSec),
    };
    totalsRef.current = back;
    setTotals(back);
    setGap(null);
    save();
  }
  function confirmFinish() {
    if (disabled || closed.current) return;
    advance();
    closed.current = true;
    writeStorage(INDOOR_CHECKPOINT_KEY, null);
    setSheet(null);
    changePhase("paused");
    onRecord(runResult(totalsRef.current, startedMs.current, sessionId.current));
  }
  useImperativeHandle(handleRef, () => ({
    complete() {
      if (disabled || closed.current) return;
      advance();
      if (totalsRef.current.sec <= 0) setNotice("먼저 '달리기 시작'을 눌러 주세요");
      else setSheet("finish");
    },
    discard() {
      closed.current = true;
      writeStorage(INDOOR_CHECKPOINT_KEY, null);
    },
  }));

  const left = target - totals.sec;
  const status = notice
    ?? (phase === "ready"
      ? `목표 ${clockLabel(target)} · 런닝머신에 맞춰 속도를 정해요`
      : left <= 0
        ? `목표 달성 · +${clockLabel(-left)} 더 달렸어요`
        : `${phase === "paused" ? "멈춤" : `목표 ${clockLabel(target)}`} · ${Math.ceil(left / 60)}분 남았어요`);
  const chip = "rounded-full bg-black/60 px-3 text-xs font-semibold text-white";
  const dials: { kind: SettingKind; name: string; unit: string; value: number; note: string }[] = [
    { kind: "speed", name: "속도", unit: "km/h", value: settings.speedKmh, note: `${paceLabel(3600 / settings.speedKmh)}/km` },
    { kind: "incline", name: "경사", unit: "%", value: settings.incline, note: settings.incline >= 3 ? "오르막" : settings.incline > 0 ? "완만" : "평지" },
  ];

  return (
    <section data-testid="indoor-run-panel" data-phase={phase} aria-label="런닝머신" className="w-full">
      {idle}
      <div data-testid="indoor-run-stage" className="relative h-[clamp(150px,calc(100dvh-490px),300px)] w-full overflow-hidden bg-black">
        <TreadmillSceneView
          scenery={scenery}
          companion={companion}
          view={view}
          running={phase === "running"}
          speedKmh={settings.speedKmh}
          distanceM={totals.distanceM}
          cheerCount={cheerCount}
          onReadyChange={setSceneReady}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/60 to-transparent" />
        <div className="pointer-events-none absolute left-4 top-3 flex items-center gap-2">
          <h2 className="text-lg font-bold text-white">런닝머신</h2>
          <span data-testid="indoor-run-scenery" className={`${chip} py-1`}>{SCENERY_NAME[scenery]}</span>
        </div>
        {sceneReady ? <>
        <button
          type="button"
          aria-label={`시점 바꾸기, 지금 ${view === "fp" ? "1인칭" : "3인칭"}`}
          onClick={() => setView(view === "fp" ? "tp" : "fp")}
          className={`${chip} absolute right-3 top-2 inline-flex h-11 items-center gap-1.5`}
        >
          <Eye aria-hidden="true" size={15} />
          {view === "fp" ? "1인칭" : "3인칭"}
        </button>
        <button
          type="button"
          aria-label={`같이 뛰는 친구 바꾸기, 지금 ${COMPANIONS.find((c) => c.key === companion)?.name}`}
          onClick={() => setSheet("companion")}
          className={`${chip} absolute bottom-2 right-3 inline-flex h-11 items-center gap-1.5`}
        >
          <Users aria-hidden="true" size={15} />
          {COMPANIONS.find((c) => c.key === companion)?.name}
        </button>
        </> : null}
        <p
          role="status"
          className={`pointer-events-none absolute inset-x-4 top-1/2 mx-auto w-fit -translate-y-1/2 rounded-2xl bg-zinc-950/85 px-4 py-2.5 text-center text-sm font-bold text-white transition-opacity motion-reduce:transition-none ${toast ? "opacity-100" : "opacity-0"}`}
        >
          {toast}
        </p>
      </div>

      <div className="flex flex-col gap-2 px-4 pt-2">
        <div
          data-testid="indoor-run-card"
          className="flex h-[148px] flex-col items-center justify-between overflow-hidden rounded-3xl ring-1 ring-inset ring-white/10 bg-white/5 px-4 py-2.5"
        >
          <b
            data-testid="indoor-run-time"
            className={`text-5xl font-bold leading-none tabular-nums tracking-tight ${phase === "paused" ? "text-zinc-400" : "text-zinc-50"}`}
          >
            {clockLabel(totals.sec)}
          </b>
          <div
            role="progressbar"
            aria-label="운동 목표 진행률"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(runProgress(totals.sec, target) * 100)}
            className="h-1.5 w-full overflow-hidden rounded-full bg-white/10"
          >
            <div className="h-full rounded-full bg-brand" style={{ width: `${runProgress(totals.sec, target) * 100}%` }} />
          </div>
          <dl className="grid w-full grid-cols-2 text-center">
            <div>
              <dt className="sr-only">달린 거리</dt>
              <dd data-testid="indoor-run-km" className="text-3xl font-bold leading-none tabular-nums">
                {kmLabel(totals.distanceM)}<small className="ml-1 text-sm font-semibold text-zinc-300">km</small>
              </dd>
            </div>
            <div>
              <dt className="sr-only">칼로리</dt>
              <dd data-testid="indoor-run-kcal" className="text-3xl font-bold leading-none tabular-nums">
                {Math.floor(totals.kcal)}<small className="ml-1 text-sm font-semibold text-zinc-300">kcal</small>
              </dd>
            </div>
          </dl>
          {gap ? (
            <p className="flex h-6 items-center gap-1 text-xs text-zinc-200">
              화면이 꺼져 있던 {Math.round(gap.sec / 60)}분도 기록했어요
              <button type="button" onClick={undoGap} className="relative h-6 px-2 font-bold text-brand after:absolute after:-inset-x-1 after:-inset-y-2.5 after:content-['']">
                빼기
              </button>
            </p>
          ) : (
            <p data-testid="indoor-run-state" role={notice ? "status" : undefined} className="h-6 truncate text-xs leading-6 text-zinc-300">{status}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {dials.map((d) => {
            const { min, max, step } = SETTING_RANGE[d.kind];
            return (
              <div key={d.kind} className="flex h-[84px] flex-col items-center justify-center gap-1 rounded-3xl ring-1 ring-inset ring-white/10 bg-white/5 px-1.5">
                <span className="text-xs font-semibold leading-none text-zinc-300">{d.name} {d.unit}</span>
                <div className="flex w-full items-center justify-between">
                  <StepButton label={`${d.name} 0.5 내리기`} disabled={d.value <= min} onStep={() => changeSetting(d.kind, settingsRef.current[d.kind === "speed" ? "speedKmh" : "incline"] - step)}>−</StepButton>
                  <button
                    type="button"
                    data-testid={`indoor-run-${d.kind}`}
                    aria-label={`${d.name} ${d.value.toFixed(1)} ${d.unit}, 눌러서 직접 입력`}
                    onClick={() => setSheet(d.kind)}
                    className="flex h-12 min-w-11 flex-1 flex-col items-center justify-center"
                  >
                    <b className="text-2xl font-bold leading-none tabular-nums underline decoration-white/40 decoration-dotted underline-offset-4">{d.value.toFixed(1)}</b>
                    <small className="mt-1.5 whitespace-nowrap text-xs leading-none text-zinc-300">{d.note}</small>
                  </button>
                  <StepButton label={`${d.name} 0.5 올리기`} disabled={d.value >= max} onStep={() => changeSetting(d.kind, settingsRef.current[d.kind === "speed" ? "speedKmh" : "incline"] + step)}>+</StepButton>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          data-testid="indoor-run-toggle"
          onClick={toggleRun}
          disabled={disabled}
          className={`flex h-12 w-full items-center justify-center gap-2 rounded-full text-base font-bold disabled:opacity-40 ${phase === "running" ? "bg-white/10 text-zinc-50" : "bg-brand text-zinc-950"}`}
        >
          {phase === "running" ? <Pause aria-hidden="true" size={18} /> : <Play aria-hidden="true" size={18} />}
          {phase === "running" ? "런닝 멈추기" : phase === "paused" ? "이어 달리기" : "달리기 시작"}
        </button>
      </div>

      {sheet === "finish" ? (
        <FinishSheet totals={totals} isLast={isLast} onConfirm={confirmFinish} onClose={() => setSheet(null)} />
      ) : sheet === "companion" ? (
        <CompanionSheet
          value={companion}
          onPick={(key) => {
            setCompanion(key);
            writeStorage(COMPANION_KEY, key);
            setSheet(null);
          }}
          onClose={() => setSheet(null)}
        />
      ) : sheet ? (
        <SettingSheet
          key={sheet}
          kind={sheet}
          value={sheet === "speed" ? settings.speedKmh : settings.incline}
          onApply={(v) => {
            changeSetting(sheet, v);
            setSheet(null);
          }}
          onClose={() => setSheet(null)}
        />
      ) : null}
    </section>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Check, Pause, Play } from "lucide-react";
import {
  clockLabel,
  recordedLabel,
  runProgress,
  targetSeconds,
} from "./indoor-run-progress";
import {
  feedGait,
  gaitHint,
  gaitSnapshot,
  initialGait,
  observeGait,
  type GaitPoint,
} from "./indoor-gait";
import { IndoorRunManualForm } from "./indoor-run-manual-form";
import {
  treadmillResult,
  type IndoorRunResult,
  type TreadmillSettings,
} from "./indoor-run-manual";
export type { IndoorRunResult } from "./indoor-run-manual";

const VISION_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.20/vision_bundle.mjs";
const WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.20/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const nativeImport = new Function("u", "return import(u)") as (
  u: string
) => Promise<unknown>;
type Landmarker = {
  detectForVideo: (
    v: HTMLVideoElement,
    ts: number
  ) => { landmarks?: GaitPoint[][] };
  close: () => void;
};
type WakeLock = { release: () => Promise<void> };
type Phase = "ready" | "loading" | "running" | "paused" | "done" | "error";

export function IndoorRunPanel({
  durationMin,
  initialSpeed,
  initialIncline,
  onRecord,
  disabled,
  isLast,
}: {
  durationMin: number | null;
  initialSpeed?: number | null;
  initialIncline?: number | null;
  onRecord: (result: IndoorRunResult) => void;
  disabled?: boolean;
  isLast?: boolean;
}) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [error, setError] = useState<string | null>(null);
  const [runSec, setRunSec] = useState(0);
  const [steps, setSteps] = useState(0);
  const [cadence, setCadence] = useState(0);
  const [moving, setMoving] = useState(false);
  const [hint, setHint] = useState(gaitHint("no-body"));
  const [manual, setManual] = useState<TreadmillSettings | null>(null);
  const [showManual, setShowManual] = useState(false);
  const target = manual ? manual.minutes * 60 : targetSeconds(durationMin);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<Landmarker | null>(null);
  const wakeRef = useRef<WakeLock | null>(null);
  const rafRef = useRef(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const loadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generation = useRef(0);
  const lastDetect = useRef(0);
  const lastVideoTime = useRef(-1);
  const gait = useRef(initialGait());
  const baseSec = useRef(0);
  const baseSteps = useRef(0);
  const manualAt = useRef<number | null>(null);
  const manualRef = useRef<TreadmillSettings | null>(null);
  const startedAt = useRef<number | null>(null);
  const phaseRef = useRef<Phase>("ready");
  const recorded = useRef(false);

  function changePhase(value: Phase) {
    phaseRef.current = value;
    setPhase(value);
  }
  function stopCamera() {
    generation.current += 1;
    cancelAnimationFrame(rafRef.current);
    if (tickRef.current) clearInterval(tickRef.current);
    if (loadTimer.current) clearTimeout(loadTimer.current);
    tickRef.current = null;
    loadTimer.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    void wakeRef.current?.release().catch(() => {});
    wakeRef.current = null;
  }
  function totals() {
    // 이벤트·타이머에서만 호출하며 렌더 중에는 실행하지 않는다.
    // eslint-disable-next-line react-hooks/purity
    const now = performance.now();
    const camera = gaitSnapshot(gait.current, now);
    return {
      ...camera,
      seconds:
        baseSec.current +
        (manualAt.current != null
          ? Math.max(0, now - manualAt.current) / 1000
          : camera.seconds),
      steps: baseSteps.current + camera.steps,
    };
  }
  function foldSegment() {
    const s = totals();
    baseSec.current = s.seconds;
    baseSteps.current = s.steps;
    manualAt.current = null;
    gait.current = initialGait();
    setRunSec(s.seconds);
    setSteps(s.steps);
    setMoving(false);
    setCadence(0);
  }
  function fail(message: string) {
    stopCamera();
    foldSegment();
    setError(message);
    changePhase("error");
  }
  function loop(ts: number) {
    const v = videoRef.current;
    const lm = landmarkerRef.current;
    if (
      v &&
      lm &&
      v.readyState >= 2 &&
      v.currentTime !== lastVideoTime.current &&
      ts - lastDetect.current >= 50
    ) {
      lastDetect.current = ts;
      lastVideoTime.current = v.currentTime;
      try {
        gait.current = feedGait(
          gait.current,
          ts,
          observeGait(lm.detectForVideo(v, ts).landmarks?.[0])
        );
      } catch {
        fail(
          "움직임 인식이 멈췄어요. 다시 시도하거나 수동으로 완료해 주세요. 누적 기록은 유지돼요."
        );
        return;
      }
    }
    if (landmarkerRef.current) rafRef.current = requestAnimationFrame(loop);
  }
  function finish() {
    stopCamera();
    foldSegment();
    changePhase("done");
  }
  function pause() {
    stopCamera();
    foldSegment();
    changePhase("paused");
  }
  useEffect(() => stopCamera, []);
  useEffect(() => {
    function onHide() {
      if (
        document.visibilityState === "hidden" &&
        (phaseRef.current === "running" || phaseRef.current === "loading")
      )
        pause();
    }
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function beginTicker(goal: number) {
    // 시작 버튼/모델 준비 완료 콜백에서만 세션 시각을 정한다.
    // eslint-disable-next-line react-hooks/purity
    if (startedAt.current == null) startedAt.current = Date.now();
    changePhase("running");
    tickRef.current = setInterval(() => {
      const s = totals();
      setRunSec(s.seconds);
      setSteps(s.steps);
      setMoving(s.active);
      setCadence(s.cadence);
      setHint(
        s.active
          ? s.movement === "walking"
            ? "걷는 중 · 추정"
            : "뛰는 중 · 추정"
          : gaitHint(s.quality)
      );
      if (s.seconds >= goal) finish();
    }, 250);
    const token = generation.current;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (t: "screen") => Promise<WakeLock> };
    };
    void nav.wakeLock
      ?.request("screen")
      .then((lock) => {
        if (token !== generation.current) void lock.release().catch(() => {});
        else wakeRef.current = lock;
      })
      .catch(() => {});
  }
  function startManual(settings: TreadmillSettings) {
    if (disabled || recorded.current) return;
    stopCamera();
    foldSegment();
    manualRef.current = settings;
    setManual(settings);
    setShowManual(false);
    setError(null);
    // 사용자가 수동 타이머 시작을 누른 시각.
    // eslint-disable-next-line react-hooks/purity
    manualAt.current = performance.now();
    beginTicker(settings.minutes * 60);
  }
  async function start() {
    if (
      disabled ||
      recorded.current ||
      phaseRef.current === "loading" ||
      phaseRef.current === "running"
    )
      return;
    if (manualRef.current) {
      startManual(manualRef.current);
      return;
    }
    stopCamera();
    setError(null);
    changePhase("loading");
    const token = generation.current;
    loadTimer.current = setTimeout(() => {
      if (token === generation.current)
        fail("준비가 지연되고 있어요. 다시 시도하거나 수동으로 완료해 주세요.");
    }, 25_000);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
      if (token !== generation.current || !videoRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      const vision = (await nativeImport(VISION_URL)) as {
        FilesetResolver: { forVisionTasks: (p: string) => Promise<unknown> };
        PoseLandmarker: {
          createFromOptions: (f: unknown, o: unknown) => Promise<Landmarker>;
        };
      };
      if (token !== generation.current) return;
      const fileset = await vision.FilesetResolver.forVisionTasks(WASM_URL);
      if (token !== generation.current) return;
      const make = (delegate: "GPU" | "CPU") =>
        vision.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate },
          runningMode: "VIDEO",
          numPoses: 1,
        });
      let lm: Landmarker;
      try {
        lm = await make("GPU");
      } catch {
        if (token !== generation.current) return;
        lm = await make("CPU");
      }
      if (token !== generation.current) {
        lm.close();
        return;
      }
      if (loadTimer.current) clearTimeout(loadTimer.current);
      loadTimer.current = null;
      landmarkerRef.current = lm;
      gait.current = initialGait();
      lastDetect.current = 0;
      lastVideoTime.current = -1;
      setHint(gaitHint("no-body"));
      beginTicker(target);
      rafRef.current = requestAnimationFrame(loop);
    } catch (e) {
      if (token !== generation.current) return;
      const name = e instanceof Error ? `${e.name} ${e.message}` : "";
      fail(
        /denied|permission|NotAllowed/i.test(name)
          ? "카메라 권한이 꺼져 있어요. 권한을 허용하거나 수동으로 완료해 주세요."
          : "카메라를 준비하지 못했어요. 인터넷 연결을 확인하거나 수동으로 완료해 주세요."
      );
    }
  }
  function submitResult(result: IndoorRunResult) {
    if (disabled || recorded.current) return;
    recorded.current = true;
    stopCamera();
    onRecord(result);
  }
  function record() {
    const sec = Math.round(runSec);
    // 완료 버튼 이벤트에서만 읽는 대체 시작 시각.
    // eslint-disable-next-line react-hooks/purity
    const begin = startedAt.current ?? Date.now() - sec * 1000;
    const settings = manualRef.current;
    submitResult({
      runSec: sec,
      steps: settings ? null : steps,
      tracking: settings ? "manual" : "camera",
      distanceM: settings ? Math.round((settings.speedKmh * sec) / 3.6) : 0,
      avgKmh: settings?.speedKmh ?? null,
      incline: settings?.incline ?? null,
      startedAt: new Date(begin).toISOString(),
      endedAt: new Date(begin + Math.max(1, sec) * 1000).toISOString(),
    });
  }
  function openManual() {
    if (phaseRef.current === "running" || phaseRef.current === "loading")
      pause();
    setShowManual(true);
  }
  const button =
    "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold disabled:opacity-40";
  const showCamera = !manual && (phase === "running" || phase === "loading");
  if (showManual)
    return (
      <IndoorRunManualForm
        initial={
          manual ?? {
            incline: initialIncline ?? 0,
            speedKmh: initialSpeed ?? 6,
            minutes: runSec >= 60 ? Math.round(runSec / 6) / 10 : target / 60,
          }
        }
        disabled={disabled}
        onComplete={(v) => submitResult(treadmillResult(v))}
        onTimer={(v) => startManual(v)}
        onCancel={() => setShowManual(false)}
      />
    );
  return (
    <div data-testid="indoor-run-panel" data-phase={phase} className="w-full">
      <div className="relative aspect-[4/5] max-h-[46vh] w-full overflow-hidden bg-zinc-950 sm:rounded-2xl">
        <video
          ref={videoRef}
          playsInline
          muted
          aria-label="실내 런닝 카메라"
          className={`h-full w-full object-contain [transform:scaleX(-1)] ${
            showCamera ? "" : "hidden"
          }`}
        />
        <span className="absolute right-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs text-zinc-100">
          {manual ? "수동 타이머" : "실내 걷기 · 런닝"}
        </span>
        {phase === "running" ? (
          <div
            role="status"
            data-testid="indoor-run-state"
            data-moving={moving ? "1" : "0"}
            className="absolute inset-x-3 bottom-3 rounded-xl bg-black/80 px-4 py-3 text-center text-sm text-zinc-100"
          >
            {manual ? "타이머 기록 중 · 쉴 때는 일시정지를 눌러 주세요" : hint}
          </div>
        ) : null}
        {phase !== "running" && phase !== "loading" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center text-zinc-100">
            {phase === "done" ? (
              <>
                <Check aria-hidden="true" size={32} />
                <p
                  data-testid="indoor-run-result"
                  className="text-xl font-semibold"
                >
                  {recordedLabel(runSec)} 운동했어요
                </p>
                <p className="text-sm text-zinc-400">
                  {manual
                    ? `수동 · ${manual.speedKmh}km/h · 경사 ${manual.incline}%`
                    : `카메라 추정 ${steps.toLocaleString("ko-KR")}걸음`}
                </p>
                <p className="text-xs text-zinc-400">
                  아래 완료 버튼을 누르면 기록돼요.
                </p>
              </>
            ) : phase === "error" ? (
              <p
                role="status"
                data-testid="indoor-run-error"
                className="text-sm leading-6"
              >
                {error}
              </p>
            ) : phase === "paused" ? (
              <>
                <Pause aria-hidden="true" size={30} />
                <p>일시정지 · {clockLabel(runSec)}</p>
                <p className="text-sm text-zinc-400">누적 기록은 유지돼요.</p>
              </>
            ) : (
              <>
                <Camera aria-hidden="true" size={30} />
                <p className="text-sm leading-6">
                  휴대폰을 고정하고
                  <br />
                  어깨부터 발끝까지 보이게 서 주세요.
                  <br />
                  제자리 걷기와 뛰기를 함께 인식해요.
                </p>
                <p className="text-xs text-zinc-400">
                  카메라 기록은 추정값이에요.
                  <br />
                  인식이 어려우면 수동으로 완료할 수 있어요.
                </p>
              </>
            )}
          </div>
        ) : null}
        {phase === "loading" ? (
          <p
            role="status"
            className="absolute inset-x-3 bottom-3 rounded-xl bg-black/80 p-3 text-center text-sm text-zinc-100"
          >
            카메라·움직임 인식 준비 중…
          </p>
        ) : null}
      </div>
      <div className="space-y-3 px-4 pt-3">
        {phase !== "done" ? (
          <>
            <div className="flex items-end justify-between gap-3 text-zinc-100">
              <div>
                <p className="text-xs text-zinc-400">
                  {manual ? "타이머 시간" : "인식된 운동 시간"}
                </p>
                <b
                  data-testid="indoor-run-time"
                  className="text-2xl tabular-nums"
                >
                  {clockLabel(runSec)}
                </b>
                <span className="ml-2 text-xs text-zinc-400">
                  / {clockLabel(target)}
                </span>
              </div>
              <div className="text-right">
                <p
                  data-testid="indoor-run-steps"
                  className="font-semibold tabular-nums"
                >
                  {manual ? "–" : steps.toLocaleString("ko-KR")}
                </p>
                <p className="text-xs text-zinc-400">
                  {manual ? "걸음 미측정" : "추정 걸음"}
                </p>
              </div>
              {!manual ? (
                <div className="text-right">
                  <p className="font-semibold tabular-nums">{cadence || "–"}</p>
                  <p className="text-xs text-zinc-400">걸음/분</p>
                </div>
              ) : null}
            </div>
            <progress
              aria-label="운동 목표 진행률"
              value={runProgress(runSec, target)}
              max={1}
              className="h-2 w-full accent-brand"
            />
          </>
        ) : null}
        <div className="flex gap-2">
          {phase === "running" ? (
            <>
              <button
                type="button"
                onClick={pause}
                className={`${button} bg-white/10 text-zinc-100`}
              >
                <Pause size={16} aria-hidden="true" />
                일시정지
              </button>
              <button
                type="button"
                data-testid="indoor-run-finish"
                onClick={finish}
                disabled={runSec < 1}
                className={`${button} bg-brand text-zinc-950`}
              >
                여기까지 기록
              </button>
            </>
          ) : phase === "done" ? (
            <button
              type="button"
              data-testid="indoor-run-next"
              onClick={record}
              disabled={disabled}
              className={`${button} bg-brand text-zinc-950`}
            >
              {isLast ? "완료하고 종료" : "다음 운동으로"}
            </button>
          ) : (
            <>
              <button
                type="button"
                data-testid="indoor-run-start"
                onClick={() => void start()}
                disabled={disabled || phase === "loading"}
                className={`${button} bg-brand text-zinc-950`}
              >
                <Play size={16} aria-hidden="true" />
                {phase === "loading"
                  ? "준비 중…"
                  : phase === "paused"
                  ? "이어서 시작"
                  : phase === "error"
                  ? "다시 시도"
                  : "카메라로 시작"}
              </button>
              {(phase === "paused" || phase === "error") && runSec >= 1 ? (
                <button
                  type="button"
                  onClick={finish}
                  className={`${button} bg-white/10 text-zinc-100`}
                >
                  여기까지 기록
                </button>
              ) : null}
            </>
          )}
        </div>
        <button
          type="button"
          data-testid="indoor-run-direct"
          onClick={openManual}
          disabled={disabled}
          className="min-h-12 w-full rounded-full border border-white/20 px-4 text-sm font-semibold text-zinc-200 disabled:opacity-40"
        >
          높이 · 속도 · 시간으로 수동 완료
        </button>
      </div>
    </div>
  );
}

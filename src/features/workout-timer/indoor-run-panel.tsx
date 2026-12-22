"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { Camera, Pause, PersonStanding, Play, SlidersHorizontal, Smartphone } from "lucide-react";
import {
  clockLabel,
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
const LOST_AFTER_MS = 1500;
/** 영상 자리·시간 카드 크기 고정 — 단계가 바뀌어도 화면이 밀리지 않게. */
const STAGE = "h-[min(40vh,340px)]";
const CARD = "h-[232px]";
/** framing = 카메라·인식은 켜졌고 사용자가 위치를 맞추는 중(시간은 아직 안 쌓인다). */
type Phase = "ready" | "loading" | "framing" | "running" | "paused" | "done" | "error";

/** 화면에 그릴 몸 선 — 어깨·팔·몸통·다리(MediaPipe Pose 번호). */
const BONES: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28],
];

/** 인식된 몸 선을 카메라 위에 그린다 — 사용자가 '내가 어떻게 잡히는지' 보며 휴대폰을 맞추게. */
function drawPose(canvas: HTMLCanvasElement | null, video: HTMLVideoElement, pose: GaitPoint[] | undefined) {
  if (!canvas) return;
  const w = video.videoWidth || 640;
  const h = video.videoHeight || 480;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);
  if (!pose?.length) return;
  const seen = (i: number) => {
    const p = pose[i];
    return !!p && Number.isFinite(p.x) && Number.isFinite(p.y) && (p.visibility ?? 0) >= 0.6;
  };
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(4, w / 110);
  ctx.strokeStyle = "#45d6a0";
  for (const [a, b] of BONES) {
    if (!seen(a) || !seen(b)) continue;
    ctx.beginPath();
    ctx.moveTo(pose[a].x * w, pose[a].y * h);
    ctx.lineTo(pose[b].x * w, pose[b].y * h);
    ctx.stroke();
  }
  ctx.fillStyle = "#ffffff";
  for (const [a, b] of BONES) {
    for (const i of [a, b]) {
      if (!seen(i)) continue;
      ctx.beginPath();
      ctx.arc(pose[i].x * w, pose[i].y * h, Math.max(5, w / 90), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** 운동 모드 아래 '밀어서 완료'가 부른다 — 지금까지 쌓인 시간으로 기록. */
export type IndoorRunHandle = { complete: () => void };

export function IndoorRunPanel({
  durationMin,
  initialSpeed,
  initialIncline,
  onRecord,
  disabled,
  idle,
  cardSlot,
  handleRef,
}: {
  durationMin: number | null;
  initialSpeed?: number | null;
  initialIncline?: number | null;
  onRecord: (result: IndoorRunResult) => void;
  disabled?: boolean;
  /** 카메라를 켜기 전 영상 자리에 보일 것 — 운동 모드의 원래 운동 영상. */
  idle?: ReactNode;
  /** 시간 카드를 놓을 자리(운동 모드의 이름·속도·경사 줄 아래). */
  cardSlot: HTMLElement | null;
  handleRef?: Ref<IndoorRunHandle>;
}) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [error, setError] = useState<string | null>(null);
  const [runSec, setRunSec] = useState(0);
  const [moving, setMoving] = useState(false);
  const [hint, setHint] = useState(gaitHint("no-body"));
  const [manual, setManual] = useState<TreadmillSettings | null>(null);
  const [showManual, setShowManual] = useState(false);
  const target = manual ? manual.minutes * 60 : targetSeconds(durationMin);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  // 인식 실패 — 몸이 1.5초 넘게 안 잡힐 때만 작게 띄운다(잠깐 끊기는 건 깜빡이지 않게).
  const [lost, setLost] = useState(false);
  const lostRef = useRef(false);
  const lostSince = useRef<number | null>(null);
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
    setMoving(false);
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
        const pose = lm.detectForVideo(v, ts).landmarks?.[0];
        const observation = observeGait(pose);
        drawPose(overlayRef.current, v, pose);
        const ok = observation.quality === "ready";
        if (ok) lostSince.current = null;
        else if (lostSince.current == null) lostSince.current = ts;
        const nowLost = !ok && ts - (lostSince.current ?? ts) >= LOST_AFTER_MS;
        if (nowLost !== lostRef.current) {
          lostRef.current = nowLost;
          setLost(nowLost);
        }
        // 위치 맞추는 동안(framing)은 보여 주기만 하고 시간은 쌓지 않는다.
        if (phaseRef.current === "running")
          gait.current = feedGait(gait.current, ts, observation);
      } catch {
        fail(
          "움직임 인식이 멈췄어요. 다시 시도하거나 '수동 입력'으로 기록해 주세요. 누적 기록은 유지돼요."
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
        (phaseRef.current === "running" ||
          phaseRef.current === "loading" ||
          phaseRef.current === "framing")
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
      setMoving(s.active);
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
      phaseRef.current === "framing" ||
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
        fail("준비가 지연되고 있어요. 다시 시도하거나 '수동 입력'으로 기록해 주세요.");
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
      lostSince.current = null;
      lostRef.current = false;
      setLost(false);
      // ② 위치 맞추기 — 내 모습과 몸 선을 보여 주고, '이대로 시작'을 누르면 기록을 시작한다.
      changePhase("framing");
      rafRef.current = requestAnimationFrame(loop);
    } catch (e) {
      if (token !== generation.current) return;
      const name = e instanceof Error ? `${e.name} ${e.message}` : "";
      fail(
        /denied|permission|NotAllowed/i.test(name)
          ? "카메라 권한이 꺼져 있어요. 권한을 허용하거나 '수동 입력'으로 기록해 주세요."
          : "카메라를 준비하지 못했어요. 인터넷 연결을 확인하거나 '수동 입력'으로 기록해 주세요."
      );
    }
  }
  function submitResult(result: IndoorRunResult) {
    if (disabled || recorded.current) return;
    recorded.current = true;
    stopCamera();
    onRecord(result);
  }
  function complete() {
    if (disabled || recorded.current) return;
    const s = totals();
    stopCamera();
    record(s.seconds, s.steps);
  }
  function record(seconds: number, stepCount: number) {
    const sec = Math.round(seconds);
    // 완료 버튼 이벤트에서만 읽는 대체 시작 시각.
    // eslint-disable-next-line react-hooks/purity
    const begin = startedAt.current ?? Date.now() - sec * 1000;
    const settings = manualRef.current;
    submitResult({
      runSec: sec,
      steps: settings ? null : stepCount,
      tracking: settings ? "manual" : "camera",
      distanceM: settings ? Math.round((settings.speedKmh * sec) / 3.6) : 0,
      avgKmh: settings?.speedKmh ?? null,
      incline: settings?.incline ?? null,
      startedAt: new Date(begin).toISOString(),
      endedAt: new Date(begin + Math.max(1, sec) * 1000).toISOString(),
    });
  }
  function confirmStart() {
    if (disabled || recorded.current || phaseRef.current !== "framing") return;
    gait.current = initialGait();
    beginTicker(target);
  }
  function openManual() {
    if (
      phaseRef.current === "running" ||
      phaseRef.current === "loading" ||
      phaseRef.current === "framing"
    )
      pause();
    setShowManual(true);
  }
  useImperativeHandle(handleRef, () => ({ complete }));
  const pill =
    "inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-5 text-sm font-semibold transition disabled:opacity-40";
  const showCamera = !manual && (phase === "running" || phase === "loading" || phase === "framing");
  const progress = runProgress(runSec, target);
  // 🔴 런닝머신(2026-12-22) — 운동 모드 구조를 그대로 쓴다.
  //    영상 자리 = 운동 영상(카메라를 켜면 내 모습 + 인식된 몸 선), 이름·속도·경사 줄은 운동 모드 것,
  //    시간 카드 = 플랭크 타이머 자리, 완료 = 아래 '밀어서 완료'. 순서: 카메라 켜기 → 위치 맞추기 → 이대로 시작.
  const card = showManual ? (
    <div data-testid="indoor-run-card" className="mt-4 w-full">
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
    </div>
  ) : (
    <div
      data-testid="indoor-run-card"
      data-phase={phase}
      className={`${CARD} mt-4 flex w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-3xl border border-white/10 bg-white/5 px-4 py-4 backdrop-blur-md`}
    >
      <p className="text-xs font-medium text-zinc-400">
        {manual
          ? "수동 타이머"
          : phase === "framing"
          ? "2단계 · 위치 맞추기"
          : phase === "running" || phase === "paused" || phase === "done"
          ? "3단계 · 기록"
          : "1단계 · 카메라 켜기"}
      </p>
      <b
        data-testid="indoor-run-time"
        className={`text-5xl font-medium tabular-nums tracking-tight ${
          phase === "done" ? "text-brand" : "text-zinc-50"
        }`}
      >
        {clockLabel(runSec)}
      </b>
      <div
        role="progressbar"
        aria-label="운동 목표 진행률"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/10"
      >
        <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${progress * 100}%` }} />
      </div>
      <p
        role="status"
        data-testid={phase === "running" ? "indoor-run-state" : phase === "error" ? "indoor-run-error" : undefined}
        data-moving={phase === "running" ? (moving ? "1" : "0") : undefined}
        className={`line-clamp-2 flex h-10 items-center justify-center text-center text-xs leading-5 ${
          phase === "error" ? "text-amber-300" : "text-zinc-400"
        }`}
      >
        {phase === "error"
          ? error
          : phase === "running"
          ? manual
            ? `목표 ${clockLabel(target)} · 쉴 때는 중지를 눌러 주세요`
            : `${hint} · 걷거나 뛰는 동안만 쌓여요`
          : phase === "framing"
          ? "위 화면 속 상체에 초록 선이 그려지면 '이대로 시작'을 눌러요"
          : phase === "loading"
          ? "카메라·움직임 인식 준비 중…"
          : phase === "paused"
          ? "중지됨 · 누적 기록은 유지돼요"
          : phase === "done"
          ? `목표 ${clockLabel(target)} 달성 · 아래를 밀어 완료해요`
          : `목표 ${clockLabel(target)} · 카메라를 켜면 위에 내 모습이 보여요`}
      </p>
      {/* 버튼 줄은 끝난 뒤에도 자리를 지킨다(숨김만) — 카드 크기가 변하지 않게. */}
      <div
        aria-hidden={phase === "done" ? true : undefined}
        className={`mt-1 flex h-10 items-center justify-center gap-2 ${phase === "done" ? "invisible" : ""}`}
      >
          {phase === "running" ? (
            <button type="button" onClick={pause} className={`${pill} bg-white text-zinc-950 hover:bg-zinc-200`}>
              <Pause aria-hidden="true" size={15} />
              중지
            </button>
          ) : phase === "framing" ? (
            <button
              type="button"
              data-testid="indoor-run-begin"
              onClick={confirmStart}
              disabled={disabled}
              className={`${pill} bg-brand text-zinc-950`}
            >
              <Play aria-hidden="true" size={15} />
              이대로 시작
            </button>
          ) : (
            <button
              type="button"
              data-testid="indoor-run-start"
              onClick={() => void start()}
              disabled={disabled || phase === "loading"}
              className={`${pill} bg-white text-zinc-950 hover:bg-zinc-200`}
            >
              {manual ? <Play aria-hidden="true" size={15} /> : <Camera aria-hidden="true" size={15} />}
              {phase === "loading"
                ? "준비 중…"
                : manual
                ? "계속"
                : phase === "paused"
                ? "카메라 다시 켜기"
                : phase === "error"
                ? "다시 시도"
                : "카메라 켜기"}
            </button>
          )}
          <button
            type="button"
            data-testid="indoor-run-direct"
            onClick={openManual}
            disabled={disabled}
            className={`${pill} bg-white/10 px-4 font-medium text-zinc-200 hover:bg-white/15`}
          >
            <SlidersHorizontal aria-hidden="true" size={15} />
            수동 입력
          </button>
      </div>
    </div>
  );
  return (
    <>
      {/* 🔴 영상 자리 — 크기 고정(2026-12-22 사용자: 시작해도 UI 가 바뀌지 않게).
          안내 문구 · 준비 중 · 카메라가 모두 같은 상자 안에서 바뀐다. video 는 늘 붙어 있어야 ref 로 스트림을 건다. */}
      <div data-testid="indoor-run-panel" data-phase={phase} className="w-full">
        {idle}
        <div
          data-testid="indoor-run-stage"
          className={`${STAGE} relative mx-auto w-full max-w-md overflow-hidden bg-black`}
        >
          <video
            ref={videoRef}
            playsInline
            muted
            aria-label="런닝머신 카메라"
            className={`absolute inset-0 h-full w-full object-contain [transform:scaleX(-1)] ${showCamera ? "" : "invisible"}`}
          />
          <canvas
            ref={overlayRef}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 h-full w-full object-contain [transform:scaleX(-1)] ${showCamera ? "" : "invisible"}`}
          />
          {/* 카메라를 켜기 전 — 어떻게 세워 두면 되는지와 무엇으로 기록되는지(같은 상자 안). */}
          {showCamera ? null : (
            <div
              data-testid="indoor-run-guide"
              className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-zinc-900 px-6 text-center"
            >
              <span className="flex items-center gap-1 text-brand" aria-hidden="true">
                <Smartphone size={26} />
                <PersonStanding size={30} />
              </span>
              {manual ? (
                <>
                  <p className="text-lg font-semibold text-zinc-50">수동 타이머로 기록해요</p>
                  <p className="text-sm leading-6 text-zinc-300">
                    {manual.speedKmh}km/h · 경사 {manual.incline}%
                  </p>
                </>
              ) : (
                <>
                  <p className="text-lg font-semibold text-zinc-50">상체가 잘 보이게 휴대폰을 세워 주세요</p>
                  <p className="text-sm leading-6 text-zinc-300">
                    걷거나 뛸 때 상체가 흔들리는 것으로 시간이 기록돼요.
                    <br />
                    다리는 안 보여도 괜찮아요.
                  </p>
                </>
              )}
            </div>
          )}
          {phase === "loading" ? (
            <p role="status" className="absolute inset-0 flex items-center justify-center text-sm text-zinc-300">
              카메라 준비 중…
            </p>
          ) : null}
          {/* 잘 잡히면 아무것도 띄우지 않고, 안 잡힐 때만 작게 '인식 실패'. */}
          {lost && showCamera && phase !== "loading" ? (
            <p
              role="status"
              data-testid="indoor-run-lost"
              className="absolute left-1/2 top-3 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/75 px-3 py-1.5 text-xs font-semibold text-amber-300 ring-1 ring-amber-300/40"
            >
              <PersonStanding size={14} aria-hidden="true" />
              인식 실패
            </p>
          ) : null}
          {/* 위치를 맞추는 동안엔 화면을 보면서 바로 누를 수 있게 카메라 위에도 둔다. */}
          {phase === "framing" ? (
            <button
              type="button"
              data-testid="indoor-run-begin-overlay"
              onClick={confirmStart}
              disabled={disabled}
              className={`${pill} absolute bottom-3 left-1/2 h-12 -translate-x-1/2 bg-brand px-6 text-base text-zinc-950 shadow-lg`}
            >
              <Play aria-hidden="true" size={17} />
              이대로 시작
            </button>
          ) : null}
        </div>
      </div>
      {cardSlot ? createPortal(card, cardSlot) : null}
    </>
  );
}

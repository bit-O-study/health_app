"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Check, Footprints, Pause, PersonStanding, Play, SlidersHorizontal, Smartphone } from "lucide-react";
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
  frameView,
  initialGait,
  observeGait,
  type FrameView,
  type GaitPoint,
  type GaitQuality,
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
  const [moving, setMoving] = useState(false);
  const [hint, setHint] = useState(gaitHint("no-body"));
  const [manual, setManual] = useState<TreadmillSettings | null>(null);
  const [showManual, setShowManual] = useState(false);
  const target = manual ? manual.minutes * 60 : targetSeconds(durationMin);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const [frameQuality, setFrameQuality] = useState<GaitQuality>("no-body");
  const frameQualityRef = useRef<GaitQuality>("no-body");
  const [view, setView] = useState<FrameView>("none");
  const viewRef = useRef<FrameView>("none");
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
        const seenView = frameView(pose);
        if (seenView !== viewRef.current) {
          viewRef.current = seenView;
          setView(seenView);
        }
        if (observation.quality !== frameQualityRef.current) {
          frameQualityRef.current = observation.quality;
          setFrameQuality(observation.quality);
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
      setSteps(s.steps);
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
      frameQualityRef.current = "no-body";
      setFrameQuality("no-body");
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
  const button =
    "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold disabled:opacity-40";
  const showCamera = !manual && (phase === "running" || phase === "loading" || phase === "framing");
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
  // 🔴 런닝머신 화면(2026-12-22) — 순서대로 한 단계씩:
  //    ① 준비(카메라 켜기 / 수동 입력) → ② 위치 맞추기(내 모습 + 인식된 몸 선을 보며 휴대폰을 맞추고 '이대로 시작')
  //    → ③ 기록(시간 카드) → ④ 완료. 시간은 ②에서 '이대로 시작'을 누른 뒤부터만 쌓인다.
  //    전신 자세를 요구하지 않고 휴대폰을 잘 보이게 세워 달라고만 안내한다. 걸음 수는 보이지 않는다.
  const goalParts = [
    `목표 ${Math.max(1, Math.round(target / 60))}분`,
    (manual?.speedKmh ?? initialSpeed) ? `${manual?.speedKmh ?? initialSpeed}km/h` : null,
    (manual?.incline ?? initialIncline) != null ? `경사 ${manual?.incline ?? initialIncline}%` : null,
  ].filter(Boolean);
  const progress = runProgress(runSec, target);
  const stepLabels = manual ? ["값 입력", "기록", "완료"] : ["위치 맞추기", "기록", "완료"];
  const stepAt = phase === "done" ? 2 : phase === "running" || phase === "paused" ? 1 : 0;
  const bodyOk = frameQuality === "ready";
  const showTime = phase === "running" || phase === "paused" || ((phase === "ready" || phase === "error") && runSec >= 1);
  const status =
    phase === "running"
      ? manual
        ? "타이머 기록 중 · 쉴 때는 일시정지를 눌러 주세요"
        : hint
      : phase === "paused"
      ? "일시정지 · 누적 기록은 유지돼요"
      : null;
  return (
    <div
      data-testid="indoor-run-panel"
      data-phase={phase}
      className="w-full space-y-3 px-4 pb-4 pt-3 text-zinc-100"
    >
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-zinc-400">
            {manual ? "수동 타이머" : "카메라 자동 인식"}
          </p>
          <h2 className="text-xl font-bold">런닝머신</h2>
        </div>
        <p className="shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-zinc-200">
          {goalParts.join(" · ")}
        </p>
      </div>

      {/* 지금 몇 번째 단계인지 */}
      <ol aria-label="진행 단계" data-testid="indoor-run-stepper" className="grid grid-cols-3 gap-1.5">
        {stepLabels.map((label, i) => (
          <li
            key={label}
            aria-current={i === stepAt ? "step" : undefined}
            className={`rounded-full px-2 py-1.5 text-center text-xs font-semibold ${
              i === stepAt
                ? "bg-brand text-zinc-950"
                : i < stepAt
                ? "bg-brand/20 text-brand"
                : "bg-white/[0.06] text-zinc-400"
            }`}
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>

      {/* 카메라 — 위치 맞추기·기록 중에 내 모습과 인식된 몸 선을 그대로 보여 준다.
          video 는 늘 붙어 있어야 ref 로 스트림을 건다. */}
      <div
        data-testid="indoor-run-camera"
        className={`relative w-full overflow-hidden rounded-3xl bg-black ${
          phase === "running" ? "aspect-[4/3] max-h-[34vh]" : "aspect-[3/4] max-h-[52vh]"
        } ${showCamera ? "" : "hidden"}`}
      >
        <video
          ref={videoRef}
          playsInline
          muted
          aria-label="런닝머신 카메라"
          className="h-full w-full object-contain [transform:scaleX(-1)]"
        />
        <canvas
          ref={overlayRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-contain [transform:scaleX(-1)]"
        />
        {phase === "loading" ? (
          <p
            role="status"
            className="absolute inset-x-3 bottom-3 rounded-xl bg-black/80 p-3 text-center text-sm text-zinc-100"
          >
            카메라·움직임 인식 준비 중…
          </p>
        ) : (
          <p
            role="status"
            data-testid="indoor-run-frame"
            data-ok={bodyOk ? "1" : "0"}
            className={`absolute left-3 right-3 top-3 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${
              bodyOk ? "bg-brand text-zinc-950" : "bg-amber-400 text-zinc-950"
            }`}
          >
            {bodyOk ? <Check size={16} aria-hidden="true" /> : <PersonStanding size={16} aria-hidden="true" />}
            {bodyOk
              ? "몸이 잘 보여요"
              : view === "upper"
              ? "상체만 보여요 · 지금은 다리까지 보여야 시간이 쌓여요"
              : gaitHint(frameQuality)}
          </p>
        )}
      </div>

      {phase === "framing" ? (
        <p className="rounded-2xl bg-white/[0.06] p-4 text-sm leading-6 text-zinc-200 ring-1 ring-white/10">
          화면 속 초록 선이 몸에 맞게 그려지면 준비가 된 거예요. 휴대폰 각도와 거리를 바꿔 가며 맞춘 뒤 &lsquo;이대로 시작&rsquo;을 눌러 주세요.
        </p>
      ) : null}

      {showTime ? (
        <div className="rounded-3xl bg-white/[0.06] p-4 ring-1 ring-white/10">
          <p className="text-xs text-zinc-400">
            {manual ? "타이머 시간" : "인식된 운동 시간"}
          </p>
          <div className="mt-0.5 flex items-baseline gap-2">
            <b data-testid="indoor-run-time" className="text-4xl font-bold tabular-nums">
              {clockLabel(runSec)}
            </b>
            <span className="text-sm text-zinc-400">/ {clockLabel(target)}</span>
          </div>
          <div
            role="progressbar"
            aria-label="운동 목표 진행률"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white/10"
          >
            <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${progress * 100}%` }} />
          </div>
          {status ? (
            <p
              role="status"
              data-testid={phase === "running" ? "indoor-run-state" : undefined}
              data-moving={phase === "running" ? (moving ? "1" : "0") : undefined}
              className="mt-3 flex items-center gap-2 text-sm text-zinc-200"
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 rounded-full ${
                  phase === "running" && (manual || moving) ? "bg-brand" : "bg-zinc-500"
                }`}
              />
              {status}
            </p>
          ) : null}
        </div>
      ) : null}

      {phase === "ready" && !manual && runSec < 1 ? (
        <div className="rounded-3xl bg-white/[0.06] p-4 ring-1 ring-white/10">
          <p className="mb-3 text-base font-semibold">카메라로 기록하는 순서</p>
          <ol className="space-y-3 text-sm text-zinc-200">
            {[
              { icon: <Smartphone size={18} aria-hidden="true" />, text: "휴대폰을 거치대나 계기판에 움직이지 않게 세워요." },
              { icon: <PersonStanding size={18} aria-hidden="true" />, text: "카메라를 켜고, 화면 속 내 모습을 보며 몸이 잘 보이게 맞춰요." },
              { icon: <Footprints size={18} aria-hidden="true" />, text: "'이대로 시작'을 누르면 걷거나 뛰는 동안만 시간이 쌓여요." },
            ].map((tip) => (
              <li key={tip.text} className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brand">
                  {tip.icon}
                </span>
                <span className="pt-1.5">{tip.text}</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-zinc-400">
            카메라 기록은 추정값이에요. 인식이 어려우면 &lsquo;수동 입력&rsquo;으로 기록하세요.
          </p>
        </div>
      ) : null}

      {phase === "error" ? (
        <p
          role="status"
          data-testid="indoor-run-error"
          className="rounded-2xl bg-amber-500/10 p-4 text-sm leading-6 text-amber-100 ring-1 ring-amber-400/30"
        >
          {error}
        </p>
      ) : null}

      {phase === "done" ? (
        <div className="flex flex-col items-center gap-2 rounded-3xl bg-white/[0.06] px-4 py-8 text-center ring-1 ring-white/10">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand text-zinc-950">
            <Check aria-hidden="true" size={28} />
          </span>
          <p data-testid="indoor-run-result" className="mt-2 text-2xl font-bold">
            {recordedLabel(runSec)} 운동했어요
          </p>
          <p className="text-sm text-zinc-300">
            {manual
              ? `수동 · ${manual.speedKmh}km/h · 경사 ${manual.incline}%`
              : "카메라로 인식한 운동 시간"}
          </p>
          <p className="text-xs text-zinc-400">
            아래 버튼을 누르면 기록돼요.
          </p>
        </div>
      ) : null}

      {phase === "running" ? (
        <div className="flex gap-2">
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
        </div>
      ) : phase === "done" ? (
        <button
          type="button"
          data-testid="indoor-run-next"
          onClick={record}
          disabled={disabled}
          className={`${button} w-full bg-brand text-zinc-950`}
        >
          {isLast ? "완료하고 종료" : "다음 운동으로"}
        </button>
      ) : phase === "framing" ? (
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-2">
          <button
            type="button"
            data-testid="indoor-run-begin"
            onClick={confirmStart}
            disabled={disabled}
            className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-brand px-4 text-base font-semibold text-zinc-950 disabled:opacity-40"
          >
            <Play size={18} aria-hidden="true" />
            이대로 시작
          </button>
          <button
            type="button"
            data-testid="indoor-run-direct"
            onClick={openManual}
            disabled={disabled}
            className="flex min-h-14 items-center justify-center gap-1.5 rounded-2xl bg-white/[0.14] px-3 text-sm font-semibold text-zinc-50 ring-1 ring-white/25 disabled:opacity-40"
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
            수동 입력
          </button>
        </div>
      ) : (
        <>
          {/* 시작 방법 두 가지를 나란히 같은 크기로 — 수동이 시작 버튼 밑에 깔려 있으면 불편했다. */}
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="기록 방법">
            <button
              type="button"
              data-testid="indoor-run-start"
              onClick={() => void start()}
              disabled={disabled || phase === "loading"}
              className="flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-2xl bg-brand px-3 py-3 text-zinc-950 transition active:brightness-95 disabled:opacity-40"
            >
              <Camera size={22} aria-hidden="true" />
              <span className="text-base font-semibold">
                {phase === "loading"
                  ? "준비 중…"
                  : phase === "paused"
                  ? "이어서 하기"
                  : phase === "error"
                  ? "다시 시도"
                  : "카메라 켜기"}
              </span>
              <span className="text-xs opacity-75">내 모습 보며 위치 맞추기</span>
            </button>
            <button
              type="button"
              data-testid="indoor-run-direct"
              onClick={openManual}
              disabled={disabled}
              className="flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-2xl bg-white/[0.14] px-3 py-3 text-zinc-50 ring-1 ring-white/25 transition active:bg-white/20 disabled:opacity-40"
            >
              <SlidersHorizontal size={22} aria-hidden="true" />
              <span className="text-base font-semibold">수동 입력</span>
              <span className="text-xs text-zinc-300">경사 · 속도 · 시간</span>
            </button>
          </div>
          {(phase === "paused" || phase === "error") && runSec >= 1 ? (
            <button
              type="button"
              onClick={finish}
              className={`${button} w-full bg-white/10 text-zinc-100`}
            >
              여기까지 기록
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}

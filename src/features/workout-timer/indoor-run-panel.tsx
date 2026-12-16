"use client";

/**
 * 운동 모드 속 실내 런닝 패널(2026-12-15). 런닝 차례에만 보인다.
 * 카메라 앞에서 제자리로 뛰면 시간이 차고, 다 차면 onFinished(그 항목 완료 → 다음 운동).
 * 카메라를 못 쓰면 안내만 하고, 아래 '완료' 밀기로 예전처럼 끝낼 수 있다.
 *
 * 🔴 카메라·MediaPipe(WASM+GPU)는 끝나거나 화면을 떠나면 꼭 놓는다 — 안 놓으면 재진입마다
 *   메모리가 쌓여 튕긴다(예전 실내 런닝에서 겪음).
 */
import { useEffect, useRef, useState } from "react";
import { Camera, Square } from "lucide-react";
import { runIntensityFromBounce } from "@/features/running/controls";
import {
  accrueRunSeconds,
  clockLabel,
  isRunningNow,
  runProgress,
  targetSeconds,
} from "./indoor-run-progress";

/* MediaPipe(tasks-vision) — 실내 런닝·횟수 세기 카메라와 같은 버전·같은 방식(CDN ESM, 번들러가 못 보게). */
const VISION_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.20/vision_bundle.mjs";
const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.20/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
// eslint-disable-next-line @typescript-eslint/no-implied-eval, no-new-func
const nativeImport = new Function("u", "return import(u)") as (u: string) => Promise<Record<string, unknown>>;

const HEAD_Y_HISTORY = 18;
const DETECT_INTERVAL_MS = 50;
const TICK_MS = 500;

type Landmarker = {
  detectForVideo: (v: HTMLVideoElement, ts: number) => { faceLandmarks?: { x: number; y: number }[][] };
  close?: () => void;
};

type Phase = "idle" | "loading" | "running" | "error";

export function IndoorRunPanel({ durationMin, onFinished, disabled }: {
  durationMin: number | null;
  onFinished: () => void;
  disabled?: boolean;
}) {
  const target = targetSeconds(durationMin);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [runSec, setRunSec] = useState(0);
  const [moving, setMoving] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const landmarkerRef = useRef<Landmarker | null>(null);
  const rafRef = useRef(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const headY = useRef<number[]>([]);
  const intensity = useRef(0);
  const lastFaceAt = useRef(0);
  const lastDetect = useRef(0);
  const lastTick = useRef(0);
  const runSecRef = useRef(0);
  const finishedRef = useRef(onFinished);
  finishedRef.current = onFinished;

  function stopCamera() {
    cancelAnimationFrame(rafRef.current);
    if (tickRef.current) { clearInterval(tickRef.current); tickRef.current = null; }
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    landmarkerRef.current?.close?.();
    landmarkerRef.current = null;
  }

  // 화면을 떠나면(다음 운동·닫기) 카메라를 놓는다.
  useEffect(() => stopCamera, []);

  function loop(ts: number) {
    const v = videoRef.current;
    const lm = landmarkerRef.current;
    if (v && lm && v.readyState >= 2 && ts - lastDetect.current >= DETECT_INTERVAL_MS) {
      lastDetect.current = ts;
      const noseY = lm.detectForVideo(v, ts).faceLandmarks?.[0]?.[1]?.y;
      if (typeof noseY === "number") {
        lastFaceAt.current = Date.now();
        headY.current.push(noseY);
        if (headY.current.length > HEAD_Y_HISTORY) headY.current.shift();
        intensity.current = runIntensityFromBounce(headY.current);
      } else {
        intensity.current = 0;
        headY.current = [];
      }
    }
    if (landmarkerRef.current) rafRef.current = requestAnimationFrame(loop);
  }

  async function start() {
    setError(null);
    setPhase("loading");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640, height: 480 }, audio: false });
      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play();
      const vision = (await nativeImport(VISION_URL)) as {
        FilesetResolver: { forVisionTasks: (p: string) => Promise<unknown> };
        FaceLandmarker: { createFromOptions: (f: unknown, o: unknown) => Promise<unknown> };
      };
      const fileset = await vision.FilesetResolver.forVisionTasks(WASM_URL);
      const make = (delegate: "GPU" | "CPU") =>
        vision.FaceLandmarker.createFromOptions(fileset, { baseOptions: { modelAssetPath: MODEL_URL, delegate }, runningMode: "VIDEO", numFaces: 1 });
      let landmarker: unknown;
      try { landmarker = await make("GPU"); } catch { landmarker = await make("CPU"); }
      landmarkerRef.current = landmarker as Landmarker;
      headY.current = [];
      intensity.current = 0;
      lastFaceAt.current = 0;
      lastTick.current = Date.now();
      setPhase("running");
      rafRef.current = requestAnimationFrame(loop);
      tickRef.current = setInterval(() => {
        const now = Date.now();
        const running = isRunningNow(intensity.current, lastFaceAt.current, now);
        runSecRef.current = accrueRunSeconds(runSecRef.current, running, now - lastTick.current);
        lastTick.current = now;
        setRunSec(runSecRef.current);
        setMoving(running);
        if (runSecRef.current >= target) {
          stopCamera();
          setPhase("idle");
          finishedRef.current();
        }
      }, TICK_MS);
    } catch (e) {
      stopCamera();
      const msg = e instanceof Error ? e.message : "";
      setError(/denied|permission|NotAllowed/i.test(msg)
        ? "카메라 권한이 꺼져 있어요. 설정에서 허용하거나, 아래 '완료'를 밀어 끝내 주세요."
        : "카메라를 켜지 못했어요. 아래 '완료'를 밀어 끝내 주세요.");
      setPhase("error");
    }
  }

  function stop() {
    stopCamera();
    setMoving(false);
    setPhase("idle");
  }

  const pct = runProgress(runSec, target);
  const R = 34;
  const L = 2 * Math.PI * R;

  return (
    <div data-testid="indoor-run-panel" className="mt-3 w-full rounded-2xl bg-white/5 p-3">
      {/* video 는 늘 그려 둔다 — start() 가 바로 붙일 수 있게. 뛰는 중에만 보인다. */}
      <div className={phase === "running" ? "flex items-center gap-3" : "hidden"}>
        <video
          ref={videoRef}
          playsInline
          muted
          aria-label="실내 런닝 카메라"
          className="h-28 w-20 shrink-0 rounded-xl bg-black object-cover [transform:scaleX(-1)]"
        />
        <div className="relative h-20 w-20 shrink-0">
          <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" aria-hidden="true">
            <circle cx="40" cy="40" r={R} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="8" />
            <circle cx="40" cy="40" r={R} fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round"
              className="text-brand" strokeDasharray={`${(L * pct).toFixed(1)} ${L.toFixed(1)}`} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
            <b data-testid="indoor-run-time" className="text-base tabular-nums text-zinc-50">{clockLabel(runSec)}</b>
            <span className="text-xs tabular-nums text-zinc-400">/ {clockLabel(target)}</span>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <span
            data-testid="indoor-run-state"
            data-moving={moving ? "1" : "0"}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${moving ? "bg-[#b9f678] text-[#06241a]" : "bg-white/10 text-zinc-300"}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${moving ? "bg-[#06241a]" : "bg-zinc-400"}`} />
            {moving ? "달리는 중" : "멈춰 있어요"}
          </span>
          <p className="mt-1.5 text-xs leading-5 text-zinc-400">뛰는 동안만 시간이 차요. 다 차면 다음 운동으로 넘어가요.</p>
          <button type="button" onClick={stop} className="mt-1.5 inline-flex h-9 items-center gap-1 rounded-full bg-white/10 px-3 text-xs font-semibold text-zinc-200">
            <Square aria-hidden="true" size={12} /> 카메라 끄기
          </button>
        </div>
      </div>

      {phase === "idle" || phase === "loading" ? (
        <button
          type="button"
          data-testid="indoor-run-start"
          onClick={start}
          disabled={disabled || phase === "loading"}
          className="flex w-full items-center gap-3 rounded-xl text-left disabled:opacity-60"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-zinc-950">
            <Camera aria-hidden="true" size={20} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-zinc-50">
              {phase === "loading" ? "카메라 준비 중…" : runSec > 0 ? `실내 런닝 이어서 (${clockLabel(runSec)} / ${clockLabel(target)})` : "실내 런닝 시작"}
            </span>
            <span className="block text-xs text-zinc-400">카메라 앞에서 제자리로 뛰면 시간이 차요</span>
          </span>
        </button>
      ) : null}

      {phase === "error" && error ? (
        <p role="status" data-testid="indoor-run-error" className="text-sm leading-5 text-zinc-300">{error}</p>
      ) : null}
    </div>
  );
}

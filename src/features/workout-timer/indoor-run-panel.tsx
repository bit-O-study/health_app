"use client";

/**
 * 운동 모드 속 실내 런닝 모드(2026-12-15 → 2026-12-17 개편, 보고서 '운동 모드 실내 런닝 개편안').
 * 런닝 차례에 **운동 영상 자리**를 대신한다. 카메라 앞에서 제자리로 뛰면 걸음 박자로 뛴 시간만 차고,
 * 목표를 채우거나 '여기까지 완료'를 누르면 결과 한 장 → '다음 운동으로'에서 뛴 만큼 기록한다.
 *
 * 판정은 indoor-run-detect.ts(얼굴 크기로 나눈 코끝 높이 · 분당 115~272걸음 · 3걸음 시작 · 1.5초 멈춤).
 * 화면이 꺼지거나 다른 앱으로 가면 저절로 일시정지(그동안 시간이 차지 않는다). 뛰는 동안 화면 꺼짐 방지.
 *
 * 🔴 카메라·MediaPipe(WASM+GPU)는 멈추거나 화면을 떠나면 꼭 놓는다 — 안 놓으면 재진입마다
 *   메모리가 쌓여 튕긴다(예전 실내 런닝에서 겪음).
 */
import { useEffect, useRef, useState } from "react";
import { Camera, Check, Pause, Play } from "lucide-react";
import { clockLabel, recordedLabel, runProgress, targetSeconds } from "./indoor-run-progress";
import {
  approxMetersFromSteps,
  cadenceDetect,
  feedRunDetect,
  initialRunDetect,
  isRunningDetect,
  normalizedNose,
  runSecondsDetect,
  STOP_GAP_MS,
  type RunDetectState,
} from "./indoor-run-detect";

/* MediaPipe(tasks-vision) — 실내 런닝·횟수 세기 카메라와 같은 버전·같은 방식(CDN ESM, 번들러가 못 보게). */
const VISION_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.20/vision_bundle.mjs";
const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.20/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
// eslint-disable-next-line @typescript-eslint/no-implied-eval, no-new-func
const nativeImport = new Function("u", "return import(u)") as (u: string) => Promise<Record<string, unknown>>;

const DETECT_INTERVAL_MS = 40;
const TICK_MS = 250;
/* 얼굴 랜드마크 번호 — 1 코끝, 10 이마 위, 152 턱 끝. */
const NOSE = 1;
const FOREHEAD = 10;
const CHIN = 152;

type Landmarker = {
  detectForVideo: (v: HTMLVideoElement, ts: number) => { faceLandmarks?: { x: number; y: number }[][] };
  close?: () => void;
};
type WakeLock = { release: () => Promise<void> };

type Phase = "ready" | "loading" | "running" | "paused" | "done" | "error";

/** 뛴 결과 — 부모가 운동 기록(그 항목 완료)과 런닝 기록(1분 이상)에 남긴다. */
export type IndoorRunResult = { runSec: number; steps: number; startedAt: string; endedAt: string };

export function IndoorRunPanel({ durationMin, onRecord, onWithoutCamera, disabled, isLast }: {
  durationMin: number | null;
  /** 결과 카드의 '다음 운동으로' — 뛴 만큼 기록하고 넘어간다. */
  onRecord: (result: IndoorRunResult) => void;
  /** 카메라를 못 쓸 때 '카메라 없이 완료'(예전 밀어서 완료와 같다). */
  onWithoutCamera: () => void;
  disabled?: boolean;
  isLast?: boolean;
}) {
  const target = targetSeconds(durationMin);
  const [phase, setPhase] = useState<Phase>("ready");
  const [error, setError] = useState<string | null>(null);
  const [runSec, setRunSec] = useState(0);
  const [steps, setSteps] = useState(0);
  const [cadence, setCadence] = useState(0);
  const [moving, setMoving] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const landmarkerRef = useRef<Landmarker | null>(null);
  const wakeRef = useRef<WakeLock | null>(null);
  const rafRef = useRef(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastDetect = useRef(0);
  const detect = useRef<RunDetectState>(initialRunDetect());
  /** 앞선 구간(일시정지 전)까지 뛴 시간·걸음. */
  const baseSec = useRef(0);
  const baseSteps = useRef(0);
  const startedAt = useRef<number | null>(null);
  const phaseRef = useRef<Phase>("ready");
  phaseRef.current = phase;

  function stopCamera() {
    cancelAnimationFrame(rafRef.current);
    if (tickRef.current) { clearInterval(tickRef.current); tickRef.current = null; }
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    landmarkerRef.current?.close?.();
    landmarkerRef.current = null;
    void wakeRef.current?.release().catch(() => {});
    wakeRef.current = null;
  }

  /** 지금 구간을 닫아 앞선 합계에 더한다(일시정지·완료). 마지막 걸음까지만 센다. */
  function foldSegment() {
    const far = performance.now() + STOP_GAP_MS * 4;
    baseSec.current += runSecondsDetect(detect.current, far);
    baseSteps.current += detect.current.steps;
    detect.current = initialRunDetect();
    setRunSec(baseSec.current);
    setSteps(baseSteps.current);
    setMoving(false);
    setCadence(0);
  }

  // 화면을 떠나면(다음 운동·닫기) 카메라를 놓는다.
  useEffect(() => stopCamera, []);

  // 화면이 꺼지거나 다른 앱으로 가면 일시정지 — 돌아와도 그동안 시간은 차지 않는다.
  useEffect(() => {
    function onHide() {
      if (document.visibilityState === "hidden" && phaseRef.current === "running") pause();
    }
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function loop(ts: number) {
    const v = videoRef.current;
    const lm = landmarkerRef.current;
    if (v && lm && v.readyState >= 2 && ts - lastDetect.current >= DETECT_INTERVAL_MS) {
      lastDetect.current = ts;
      const face = lm.detectForVideo(v, ts).faceLandmarks?.[0];
      const nose = normalizedNose(face?.[NOSE], face?.[FOREHEAD], face?.[CHIN]);
      detect.current = feedRunDetect(detect.current, performance.now(), nose);
    }
    if (landmarkerRef.current) rafRef.current = requestAnimationFrame(loop);
  }

  function finish() {
    stopCamera();
    foldSegment();
    setPhase("done");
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
      try {
        const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<WakeLock> } };
        wakeRef.current = (await nav.wakeLock?.request("screen")) ?? null;
      } catch {
        wakeRef.current = null;
      }
      detect.current = initialRunDetect();
      if (startedAt.current == null) startedAt.current = Date.now();
      setPhase("running");
      rafRef.current = requestAnimationFrame(loop);
      tickRef.current = setInterval(() => {
        const now = performance.now();
        const s = detect.current;
        const total = baseSec.current + runSecondsDetect(s, now);
        setRunSec(total);
        setSteps(baseSteps.current + s.steps);
        setMoving(isRunningDetect(s, now));
        setCadence(cadenceDetect(s, now));
        if (total >= target) finish();
      }, TICK_MS);
    } catch (e) {
      stopCamera();
      const msg = e instanceof Error ? e.message : "";
      setError(/denied|permission|NotAllowed/i.test(msg)
        ? "카메라 권한이 꺼져 있어요. 휴대폰 설정에서 허용하거나, 카메라 없이 완료해 주세요."
        : "카메라를 켜지 못했어요. 다시 시도하거나, 카메라 없이 완료해 주세요.");
      setPhase("error");
    }
  }

  function pause() {
    stopCamera();
    foldSegment();
    setPhase("paused");
  }

  function record() {
    const sec = Math.round(runSec);
    const begin = startedAt.current ?? Date.now() - sec * 1000;
    onRecord({
      runSec: sec,
      steps,
      startedAt: new Date(begin).toISOString(),
      // 런닝 기록의 시간은 '뛴 시간' — 시작 + 뛴 초로 끝 시각을 맞춘다(쉰 시간은 넣지 않는다).
      endedAt: new Date(begin + Math.max(1, sec) * 1000).toISOString(),
    });
  }

  const pct = runProgress(runSec, target);
  const R = 34;
  const L = 2 * Math.PI * R;
  const km = approxMetersFromSteps(steps, null) / 1000;
  const showCamera = phase === "running" || phase === "loading";

  return (
    <div data-testid="indoor-run-panel" data-phase={phase} className="w-full">
      {/* 영상 자리 — 카메라를 크게. video 는 늘 그려 둔다(start() 가 바로 붙일 수 있게). */}
      <div className="relative aspect-[4/5] max-h-[52vh] w-full overflow-hidden bg-zinc-950 sm:rounded-2xl">
        <video
          ref={videoRef}
          playsInline
          muted
          aria-label="실내 런닝 카메라"
          className={`h-full w-full object-cover [transform:scaleX(-1)] ${showCamera ? "" : "hidden"}`}
        />
        <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold text-zinc-100 backdrop-blur">
          실내 런닝 모드
        </span>
        {phase === "running" ? (
          <span
            data-testid="indoor-run-state"
            data-moving={moving ? "1" : "0"}
            className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${moving ? "bg-[#b9f678] text-[#06241a]" : "bg-black/55 text-zinc-200 backdrop-blur"}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${moving ? "bg-[#06241a]" : "bg-zinc-400"}`} />
            {moving ? "달리는 중" : "제자리에서 뛰어 주세요"}
          </span>
        ) : null}

        {phase === "ready" || phase === "paused" || phase === "error" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-8 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-zinc-100">
              <Camera aria-hidden="true" size={26} />
            </span>
            {phase === "paused" ? (
              <p className="text-sm text-zinc-300">
                멈춤 · <b className="tabular-nums text-zinc-50">{clockLabel(runSec)}</b> / {clockLabel(target)}
              </p>
            ) : phase === "error" ? (
              <p role="status" data-testid="indoor-run-error" className="text-sm leading-6 text-zinc-300">{error}</p>
            ) : (
              <p className="text-sm leading-6 text-zinc-300">
                휴대폰을 1.5~2m 앞에 세워 두고<br />얼굴이 보이게 제자리에서 뛰어요.<br />
                <span className="text-zinc-500">뛰는 동안만 시간이 차요.</span>
              </p>
            )}
          </div>
        ) : null}

        {phase === "done" ? (
          <div data-testid="indoor-run-result" className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-zinc-950">
              <Check aria-hidden="true" size={24} />
            </span>
            <p className="text-lg font-semibold text-zinc-50">{recordedLabel(runSec)} 기록했어요</p>
            <p className="text-sm tabular-nums text-zinc-400">
              {steps.toLocaleString("ko-KR")}걸음 · 약 {km.toFixed(1)}km
            </p>
            <p className="text-xs leading-5 text-zinc-500">
              {runSec >= 60 ? "런닝 기록에 '실내'로 남겨요. 거리는 걸음으로 어림한 값이라 기록엔 넣지 않아요." : "1분이 안 돼 운동 기록에만 남겨요."}
            </p>
          </div>
        ) : null}
      </div>

      {/* 시간 링 · 걸음 · 버튼 */}
      <div className="px-4 pt-3 sm:px-3">
        {phase !== "done" ? (
          <div className="flex items-center gap-4">
            <div className="relative h-20 w-20 shrink-0">
              <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" aria-hidden="true">
                <circle cx="40" cy="40" r={R} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="8" />
                {/* 0 일 때 둥근 끝이 점으로 남지 않게 — 찬 만큼만 그린다. */}
                {pct > 0 ? (
                  <circle cx="40" cy="40" r={R} fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round"
                    className="text-brand" strokeDasharray={`${(L * pct).toFixed(1)} ${L.toFixed(1)}`} />
                ) : null}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
                <b data-testid="indoor-run-time" className="text-base tabular-nums text-zinc-50">{clockLabel(runSec)}</b>
                <span className="text-xs tabular-nums text-zinc-400">/ {clockLabel(target)}</span>
              </div>
            </div>
            <dl className="grid min-w-0 flex-1 grid-cols-2 gap-x-3 gap-y-1 text-zinc-400">
              <div>
                <dt className="text-xs">걸음</dt>
                <dd data-testid="indoor-run-steps" className="text-lg font-semibold tabular-nums text-zinc-50">{steps.toLocaleString("ko-KR")}</dd>
              </div>
              <div>
                <dt className="text-xs">분당 걸음</dt>
                <dd className="text-lg font-semibold tabular-nums text-zinc-50">{cadence > 0 ? cadence : "–"}</dd>
              </div>
              <p className="col-span-2 text-xs">약 {km.toFixed(1)}km · 걸음으로 어림</p>
            </dl>
          </div>
        ) : null}

        <div className="mt-3 flex gap-2">
          {phase === "running" ? (
            <>
              <button type="button" onClick={pause} className="inline-flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-white/10 text-sm font-semibold text-zinc-100">
                <Pause aria-hidden="true" size={16} /> 일시정지
              </button>
              <button type="button" data-testid="indoor-run-finish" onClick={finish} disabled={runSec < 1} className="inline-flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-white/10 text-sm font-semibold text-zinc-100 disabled:opacity-40">
                <Check aria-hidden="true" size={16} /> 여기까지 완료
              </button>
            </>
          ) : phase === "done" ? (
            <button type="button" data-testid="indoor-run-next" onClick={record} disabled={disabled} className="inline-flex h-14 flex-1 items-center justify-center rounded-full bg-brand text-base font-semibold text-zinc-950 disabled:opacity-60">
              {isLast ? "완료하고 종료" : "다음 운동으로"}
            </button>
          ) : (
            <>
              <button
                type="button"
                data-testid="indoor-run-start"
                onClick={start}
                disabled={disabled || phase === "loading"}
                className="inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-brand text-base font-semibold text-zinc-950 disabled:opacity-60"
              >
                <Play aria-hidden="true" size={18} />
                {phase === "loading" ? "카메라 준비 중…" : phase === "paused" ? "이어서 뛰기" : phase === "error" ? "다시 시도" : "실내 런닝 시작"}
              </button>
              {phase === "paused" ? (
                <button type="button" onClick={() => setPhase("done")} disabled={runSec < 1} className="inline-flex h-14 items-center justify-center rounded-full bg-white/10 px-5 text-sm font-semibold text-zinc-100 disabled:opacity-40">
                  여기까지 완료
                </button>
              ) : phase === "error" ? (
                <button type="button" data-testid="indoor-run-no-camera" onClick={onWithoutCamera} disabled={disabled} className="inline-flex h-14 items-center justify-center rounded-full bg-white/10 px-5 text-sm font-semibold text-zinc-100">
                  카메라 없이 완료
                </button>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}


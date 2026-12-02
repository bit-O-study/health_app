"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

import {
  runIntensityFromBounce,
} from "@/features/running/controls";
import { indoorAverageKmh, indoorDistanceDelta, indoorMilestone, INDOOR_SIGNAL_MAX_AGE_MS } from "./indoor-metrics";
import { formatDuration } from "@/features/running/geo";
import { openAppSettings } from "@/features/running/native";
import { RunLeaderboard } from "@/features/running/components/run-leaderboard";
import { MIN_RUN_DURATION_SEC } from "@/features/running/run-session";
import {
  newRunCheckpoint,
  readRunCheckpoint,
  writeRunCheckpoint,
  type RunCheckpoint,
} from "@/features/running/run-checkpoint";
import { saveFinishedRun, type RunSaveOutcome, type RunSaveResult } from "@/features/running/run-save";
import { RunFinishSummary } from "@/features/running/components/run-finish-summary";
import { activeElapsedMs, resumedStart } from "@/features/running/run-pause";
import { HoldToEnd } from "@/features/running/components/hold-to-end";
import { RunCountdown } from "@/features/running/components/run-countdown";
import { useWakeLock } from "@/features/running/use-wake-lock";

/* 무거운 3D 씬(힐링과 동일)은 '시작하기' 후에만 지연 로드(PWA 안전). */
const ZenScene = dynamic(() => import("@/features/running/zen-scene"), {
  ssr: false,
  loading: () => null,
});

/* MediaPipe(tasks-vision) 런타임 CDN ESM 로드 — 번들러가 정적분석 못 하게 native import. */
// 이 시간(초) 미만이면 '실제로 뛰지 않음'으로 보고 기록하지 않는다(잠깐 들어왔다 나간 경우).
const VISION_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.20/vision_bundle.mjs";
const WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.20/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

// eslint-disable-next-line @typescript-eslint/no-implied-eval, no-new-func
const nativeImport = new Function("u", "return import(u)") as (
  u: string,
) => Promise<Record<string, unknown>>;

const HEAD_Y_HISTORY = 18;

/**
 * 얼굴 감지 최소 간격(ms). 예전엔 **매 프레임(60Hz)** 마다 MediaPipe 추론을 돌려,
 * 3D 씬(그림자 포함)과 GPU 를 초당 60번씩 나눠 쓰느라 중저가 폰에서 발열·메모리
 * 압박으로 앱이 튕겼다. 머리 흔들림은 20Hz 로도 충분히 잡힌다(히스토리 18개 ≈ 0.9초).
 * 씬 애니메이션은 그대로 60fps — 감지만 솎아낸다.
 */
const DETECT_INTERVAL_MS = 50; // 20Hz

type Phase = "intro" | "loading" | "playing" | "done" | "error";

/**
 * 실내 런닝 — 카메라로 '제자리 달리기'를 감지해 힐링 풍경(ZenScene) 속 캐릭터가 달린다.
 * (힐링 모드와 같은 예쁜 씬·맵 전환. 실내는 입력만 카메라.) 하단에서 속도·경사 설정.
 */
export function RunningGame({ onExit }: { onExit?: () => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [phase, setPhase] = useState<Phase>("intro");
  const [error, setError] = useState<string | null>(null);
  const [speed, setSpeed] = useState(8);
  const [incline, setIncline] = useState(1);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [estimatedMeters, setEstimatedMeters] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const soundRef = useRef(false);
  const audioRef = useRef<AudioContext | null>(null);
  const milestoneRef = useRef(0);
  // 종료 시 실제로 기록했는지(너무 짧으면 기록 안 함) — 완료 문구 분기용.
  const [recorded, setRecorded] = useState(true);
  // 종료 뒤 저장 상태 — 저장됨 / 기기에 보관(연결되면 자동 저장). (2026-09-28 런닝 1단계)
  const [saveState, setSaveState] = useState<RunSaveResult | "saving" | null>(null);
  // 3단계(2026-09-29): 종료 한 줄 요약 + 개인 최고 + 기록 링크
  const [outcome, setOutcome] = useState<RunSaveOutcome | null>(null);
  const [finalStats, setFinalStats] = useState({ meters: 0, sec: 0 });
  const [checkpoint, setCheckpoint] = useState<RunCheckpoint | null>(null);
  // ── 2단계(2026-09-28): 카메라·모델 준비가 끝나면 3초 카운트다운 뒤 시작 · 일시정지 · 화면 켜짐 유지
  const [countdown, setCountdown] = useState<{ restored?: RunCheckpoint } | null>(null);
  const [paused, setPaused] = useState(false);
  const pausedAtRef = useRef<number | null>(null);
  useWakeLock(phase === "playing" || countdown !== null);
  const speedRef = useRef(8);
  const inclineRef = useRef(1);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // 이번 세션 달린 거리(m) — 매초 (속도 m/s × 달리기 강도)로 누적. 그룹 순위·거리 저장용.
  const sessionMetersRef = useRef(0);
  const lastDistanceTickRef = useRef(0);
  const lastFaceAtRef = useRef(0);
  async function toggleSound() {
    const enabled = !soundRef.current;
    if (enabled) {
      try {
        audioRef.current ??= new AudioContext();
        await audioRef.current.resume();
      } catch { return; }
    }
    soundRef.current = enabled;
    setSoundOn(enabled);
  }
  function playMilestone() {
    const audio = audioRef.current;
    if (!soundRef.current || !audio || audio.state !== "running") return;
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    oscillator.connect(gain); gain.connect(audio.destination);
    oscillator.frequency.setValueAtTime(660, audio.currentTime);
    oscillator.frequency.setValueAtTime(880, audio.currentTime + .1);
    gain.gain.setValueAtTime(.06, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .25);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    oscillator.start(); oscillator.stop(audio.currentTime + .26);
  }
  useEffect(() => () => { void audioRef.current?.close(); }, []);
  function changeSpeed(d: number) {
    setSpeed((s) => {
      const n = Math.round(Math.min(20, Math.max(1, s + d)) * 10) / 10;
      speedRef.current = n;
      return n;
    });
  }
  function changeIncline(d: number) {
    setIncline((s) => {
      const n = Math.min(15, Math.max(0, s + d));
      inclineRef.current = n;
      return n;
    });
  }

  const landmarkerRef = useRef<unknown>(null);
  const headYRef = useRef<number[]>([]);
  const runRef = useRef(0); // 0..1 — ZenScene 이 매 프레임 읽어 캐릭터/풍경 구동
  const targetRef = useRef(0);
  const rafRef = useRef(0);
  const lastDetectRef = useRef(0); // 얼굴 감지 마지막 시각(ms) — 20Hz 로 솎기
  const phaseRef = useRef<Phase>("intro");
  const playStartRef = useRef(0);
  const sessionIdRef = useRef("");
  const distRef = useRef<HTMLSpanElement | null>(null);
  const mapRef = useRef<HTMLSpanElement | null>(null);

  /** 비전 루프 — 머리 수직 흔들림으로 달리기 강도. 풍경/캐릭터 전진은 ZenScene 이 runRef 로. */
  function visionLoop(ts: number) {
    const v = videoRef.current;
    const landmarker = landmarkerRef.current as {
      detectForVideo: (
        v: HTMLVideoElement,
        ts: number,
      ) => { faceLandmarks?: { x: number; y: number }[][] };
    } | null;
    // 추론은 20Hz 로 솎아낸다(팅김 완화). 보간은 아래에서 매 프레임 계속 → 움직임은 그대로 부드럽다.
    if (
      v &&
      landmarker &&
      v.readyState >= 2 &&
      ts - lastDetectRef.current >= DETECT_INTERVAL_MS
    ) {
      lastDetectRef.current = ts;
      const res = landmarker.detectForVideo(v, ts);
      const lm = res.faceLandmarks?.[0];
      const noseY = lm?.[1]?.y;
      if (typeof noseY === "number") {
        lastFaceAtRef.current = Date.now();
        const hist = headYRef.current;
        hist.push(noseY);
        if (hist.length > HEAD_Y_HISTORY) hist.shift();
        targetRef.current = runIntensityFromBounce(hist);
      } else {
        targetRef.current = 0;
        headYRef.current = [];
      }
    }
    if (pausedAtRef.current !== null || Date.now() - lastFaceAtRef.current > INDOOR_SIGNAL_MAX_AGE_MS) {
      targetRef.current = 0;
      runRef.current = 0;
      headYRef.current = [];
    }
    // 부드럽게 보간 — 달리면 캐릭터가 달리고 멈추면 같이 멈춘다.
    runRef.current += (targetRef.current - runRef.current) * 0.15;
    if (phaseRef.current !== "done") {
      rafRef.current = requestAnimationFrame(visionLoop);
    }
  }

  /** 복귀 시 카메라 스트림이 죽었으면 다시 획득하고 감지 루프를 재개(세션은 유지). */
  async function resumeCamera() {
    const v = videoRef.current;
    if (!v) return;
    try {
      const cur = v.srcObject as MediaStream | null;
      const alive = cur?.getTracks().some((t) => t.readyState === "live");
      if (!alive) {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: 640, height: 480 },
          audio: false,
        });
        v.srcObject = s;
      }
      await v.play().catch(() => {});
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(visionLoop);
    } catch {
      /* 재획득 실패 — 시간은 계속 흐르고, 사용자가 다시 눌러 복구 가능 */
    }
  }

  function stopCamera() {
    cancelAnimationFrame(rafRef.current);
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    // MediaPipe FaceLandmarker(WASM+GPU) 해제 — 안 하면 재진입마다 네이티브 메모리 누적(팅김).
    (landmarkerRef.current as { close?: () => void } | null)?.close?.();
    landmarkerRef.current = null;
  }

  // 🔴 phaseRef 는 **렌더 중이 아니라 커밋 후에** 맞춘다.
  //   이 ref 를 읽는 두 곳은 모두 "지금 화면이 정말 그 상태인가"에 의존한다 —
  //   visionLoop 는 매 프레임 `phaseRef.current !== "done"` 일 때만 다음 RAF 를 예약하고,
  //   visibilitychange 는 `"playing"` 일 때만 카메라를 다시 잡는다.
  //   예전엔 렌더 도중에 대입했는데, 그러면 **버려지는 렌더**(동시성 렌더에서 중단되거나
  //   StrictMode 가 두 번 호출하는 렌더)의 phase 가 ref 에 남아 커밋된 화면과 어긋난다.
  //   그 순간 루프가 멈춰야 하는데 안 멈추면 RAF 가 계속 돌아 카메라·WASM 을 붙잡는다
  //   (재진입마다 쌓이는 그 누수가 '팅김'으로 나타난다).
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCheckpoint(readRunCheckpoint("indoor"));
    // 진입 시 카메라 권한이 '거부'면 실내 런닝을 못 들어오게 막는다(에러 화면).
    (async () => {
      try {
        const perms = (
          navigator as unknown as {
            permissions?: {
              query?: (d: { name: string }) => Promise<{ state: string }>;
            };
          }
        ).permissions;
        const st = await perms?.query?.({ name: "camera" });
        if (st?.state === "denied") {
          setError(
            "카메라 권한이 꺼져 있어요. 권한을 허용해야 실내 런닝을 할 수 있어요.",
          );
          setPhase("error");
        }
      } catch {
        /* permissions API 미지원 — intro 유지, 시작 시 getUserMedia 가 처리 */
      }
    })();
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 백그라운드 갔다 오면(딴 앱 → 복귀) 세션을 잃지 않고 카메라를 다시 살린다.
  // (안드로이드는 백그라운드에서 카메라를 강제 종료 → 복귀 시 재획득. 시간은 계속 흐른다.)
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState !== "visible") return;
      if (phaseRef.current !== "playing") return;
      void resumeCamera();
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function start(restored?: RunCheckpoint) {
    setError(null);
    setPhase("loading");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 },
        audio: false,
      });
      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play();

      const vision = (await nativeImport(VISION_URL)) as {
        FilesetResolver: { forVisionTasks: (p: string) => Promise<unknown> };
        FaceLandmarker: {
          createFromOptions: (f: unknown, o: unknown) => Promise<unknown>;
        };
      };
      const fileset = await vision.FilesetResolver.forVisionTasks(WASM_URL);
      const make = (delegate: "GPU" | "CPU") =>
        vision.FaceLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate },
          runningMode: "VIDEO",
          numFaces: 1,
        });
      let landmarker: unknown;
      try {
        landmarker = await make("GPU");
      } catch {
        landmarker = await make("CPU");
      }
      landmarkerRef.current = landmarker;
      // 준비 끝 — 3초 세고 시작(카메라 앞에 설 시간). 시간은 카운트다운이 끝난 뒤부터 잰다.
      setCountdown({ restored });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "알 수 없는 오류";
      setError(
        /denied|permission/i.test(msg)
          ? "카메라 권한이 필요합니다. 권한을 허용해 주세요."
          : `시작 실패: ${msg}`,
      );
      setPhase("error");
    }
  }

  /** 카운트다운이 끝난 뒤 실제로 달리기 시작 — 시간·거리 누적과 감지 루프. */
  function beginPlaying(restored?: RunCheckpoint) {
      headYRef.current = [];
      runRef.current = 0;
      targetRef.current = 0;
      sessionMetersRef.current = restored?.distanceM ?? 0;
      setEstimatedMeters(sessionMetersRef.current);
      milestoneRef.current = indoorMilestone(sessionMetersRef.current).reached;
      lastFaceAtRef.current = 0;
      lastDistanceTickRef.current = Date.now();
      // eslint-disable-next-line react-hooks/purity
      playStartRef.current = Date.now() - (restored?.elapsedSec ?? 0) * 1_000;
      sessionIdRef.current = restored?.sessionId ?? crypto.randomUUID();
      speedRef.current = restored?.speedKmh ?? speedRef.current;
      inclineRef.current = restored?.incline ?? inclineRef.current;
      setSpeed(speedRef.current);
      setIncline(inclineRef.current);
      setElapsedSec(restored?.elapsedSec ?? 0);
      setCheckpoint(null);
      pausedAtRef.current = null;
      setPaused(false);
      setPhase("playing");
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(visionLoop);
      tickRef.current = setInterval(() => {
        const now = Date.now();
        // 일시정지 중엔 시간·거리 모두 멈춘다.
        setElapsedSec(activeElapsedMs(playStartRef.current, now, pausedAtRef.current) / 1000);
        // 매초 거리 누적(단일 소스): 속도(m/s) × 달리기 강도(0..1). 가만히 있으면 안 늘어난다.
        if (pausedAtRef.current === null) {
          sessionMetersRef.current += indoorDistanceDelta(
            speedRef.current,
            runRef.current,
            lastDistanceTickRef.current,
            now,
            lastFaceAtRef.current,
          );
        }
        lastDistanceTickRef.current = now;
        setEstimatedMeters(sessionMetersRef.current);
        const reached = indoorMilestone(sessionMetersRef.current).reached;
        if (reached > milestoneRef.current) playMilestone();
        milestoneRef.current = reached;
        writeRunCheckpoint({
          ...newRunCheckpoint("indoor", sessionIdRef.current),
          elapsedSec: activeElapsedMs(playStartRef.current, now, pausedAtRef.current) / 1000,
          distanceM: sessionMetersRef.current,
          speedKmh: speedRef.current,
          incline: inclineRef.current,
          updatedAt: Date.now(),
        });
        // 왼쪽 HUD 도 같은 값으로 갱신 → 순위 오버레이·기록과 항상 일치.
        if (distRef.current)
          distRef.current.textContent = `${Math.round(sessionMetersRef.current)} m`;
      }, 1000);
  }

  /** 일시정지/다시 시작 — 다시 시작하면 멈춘 시간만큼 시작을 민다(저장 시간에서도 빠짐). */
  function togglePause() {
    lastDistanceTickRef.current = Date.now();
    lastFaceAtRef.current = 0;
    headYRef.current = [];
    runRef.current = 0;
    if (pausedAtRef.current === null) {
      pausedAtRef.current = Date.now();
      targetRef.current = 0;
      setPaused(true);
    } else {
      playStartRef.current = resumedStart(playStartRef.current, pausedAtRef.current, Date.now());
      pausedAtRef.current = null;
      setPaused(false);
    }
  }

  function finish() {
    stopCamera();
    const endedAt = Date.now();
    // 달린 시간 — 멈춘 시간은 빼고. 서버엔 '끝 − 달린 시간'을 시작으로 보내 저장 시간에서도 빠지게.
    const activeMs = activeElapsedMs(playStartRef.current, endedAt, pausedAtRef.current);
    const sec = activeMs / 1000;
    pausedAtRef.current = null;
    setPaused(false);
    setOutcome(null);
    setFinalStats({ meters: sessionMetersRef.current, sec });
    // 실제로 뛰지 않고 잠깐 들어왔다 나간 경우(짧은 세션)엔 기록하지 않는다.
    // (예전엔 최소 1분으로 강제 기록돼 안 뛰어도 ~14kcal 가 잡혔다.)
    if (sec < MIN_RUN_DURATION_SEC) {
      writeRunCheckpoint(null);
      setRecorded(false);
      setSaveState(null);
      setPhase("done");
      return;
    }
    setRecorded(true);
    setPhase("done");
    // 저장은 한 곳(run_sessions) — 서버가 운동 시간·마무리 완료·순위 거리까지 맞춘다.
    // 기기 대기 큐에 먼저 적고 보내므로, 신호가 없어도 기록이 사라지지 않는다.
    setSaveState("saving");
    void saveFinishedRun(
      {
        clientSessionId: sessionIdRef.current,
        mode: "indoor",
        startedAt: new Date(endedAt - activeMs).toISOString(),
        endedAt: new Date(endedAt).toISOString(),
        distanceM: sessionMetersRef.current,
        avgKmh: indoorAverageKmh(sessionMetersRef.current, sec),
        incline: inclineRef.current,
      },
      `실내 런닝 ${(sessionMetersRef.current / 1000).toFixed(2)}km`,
    ).then((result) => {
      setOutcome(result);
      setSaveState(result.state);
    });
  }

  return (
    <div className="fixed inset-0 z-40 w-full overflow-hidden bg-[#bfeaff] text-white">
      {/* ⚠ 'playing' 일 때만 3D 씬을 띄운다. 예전엔 'done'(종료 화면)에서도 계속 렌더했는데,
          종료 화면은 화면 전체를 bg-black/70 으로 덮어 **보이지도 않는 씬을 60fps 로 계속
          그렸다.** 게다가 감지 루프가 멈춰 runRef 가 마지막 강도로 얼어붙는 바람에 풍경이
          영원히 스크롤 → 250m마다 맵이 계속 바뀌며 캔버스 텍스처를 끝없이 새로 만들었다.
          사용자가 종료 화면을 켜둔 채 두면 그동안 GPU 가 계속 돌아간다(발열·팅김). */}
      {phase === "playing" ? (
        <ZenScene runRef={runRef} hud={{ map: mapRef }} />
      ) : null}

      {/* 카메라 — 화면엔 안 보이게(감지용으로만 사용). display:none 은 일부 브라우저에서
          프레임이 멈춰 감지가 안 되므로 opacity 0 + 1px 로 렌더는 유지한다. */}
      <video
        ref={videoRef}
        playsInline
        muted
        className="pointer-events-none absolute left-0 top-0 h-px w-px opacity-0"
      />

      {/* 우측 상단 — 그룹 러닝 순위(오늘 달린 거리) */}
      {phase === "playing" ? (
        <RunLeaderboard getSessionMeters={() => sessionMetersRef.current} />
      ) : null}

      {/* 거리 + 맵 HUD */}
      {phase === "playing" ? (
        <div className="pointer-events-none absolute left-4 top-[calc(env(safe-area-inset-top,0px)+0.75rem)] z-20 flex flex-col items-start gap-1">
          <span
            ref={distRef}
            className="rounded-full bg-white/70 px-3 py-1 font-mono text-lg font-bold text-emerald-700 shadow"
          >
            0 m
          </span>
          <span className="rounded-full bg-black/45 px-3 py-0.5 font-mono text-sm font-bold text-white shadow backdrop-blur">
            {formatDuration(elapsedSec)}
          </span>
          <span className="rounded-full bg-black/60 px-3 py-1 text-xs text-white">카메라 움직임 기준 추정 거리</span>
          <div className="w-40 rounded-xl bg-black/60 px-3 py-2 text-xs">
            <span>{indoorMilestone(estimatedMeters).reached > 0 ? `${indoorMilestone(estimatedMeters).reached}m 달성 · ` : ""}다음 100m까지 {indoorMilestone(estimatedMeters).remaining}m</span>
            <progress aria-label="다음 100m 진행" max={1} value={indoorMilestone(estimatedMeters).progress} className="mt-1 block h-1.5 w-full accent-emerald-400" />
          </div>
          <span
            ref={mapRef}
            className="rounded-full bg-black/40 px-3 py-0.5 text-xs font-bold text-white shadow backdrop-blur"
          >
            초원
          </span>
        </div>
      ) : null}

      {/* 하단: 속도·경사(위) + 종료(아래). 캐릭터·길 안 가리게 화면 맨 아래로 컴팩트하게.
          홈버튼/제스처 바와 안 겹치게 safe-area 여백. */}
      {phase === "playing" ? (
        <div className="absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+0.6rem)] z-20 flex flex-col items-center gap-2 px-4">
          <div className="flex items-center gap-3 rounded-2xl bg-black/55 px-4 py-2 backdrop-blur">
            <Stepper
              label="기준 속도"
              value={`${speed.toFixed(1)}`}
              unit="km/h"
              onMinus={() => changeSpeed(-0.5)}
              onPlus={() => changeSpeed(0.5)}
            />
            <span className="h-8 w-px bg-white/20" />
            <Stepper
              label="경사"
              value={`${incline}`}
              unit="%"
              onMinus={() => changeIncline(-1)}
              onPlus={() => changeIncline(1)}
            />
          </div>
          {/* 일시정지 · 꾹 눌러 종료(스쳐서 끝나지 않게) — 2026-09-28 런닝 2단계 */}
          <button type="button" aria-pressed={soundOn} onClick={() => void toggleSound()} className="min-h-11 rounded-full bg-black/60 px-4 text-xs font-semibold">
            100m 달성 효과음 {soundOn ? "켜짐" : "꺼짐"}
          </button>
          <div className="flex items-start gap-8">
            <button
              type="button"
              onClick={togglePause}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-sm font-bold text-zinc-950 shadow-lg active:scale-95"
            >
              {paused ? "다시 시작" : "일시정지"}
            </button>
            <HoldToEnd onConfirm={finish} />
          </div>
        </div>
      ) : null}

      {phase === "playing" && paused ? (
        <div
          role="status"
          data-testid="run-paused"
          data-kind="manual"
          className="absolute inset-x-4 top-1/2 z-20 -translate-y-1/2 rounded-2xl bg-black/70 px-4 py-5 text-center"
        >
          <p className="text-xl font-bold">일시정지</p>
          <p className="mt-1 text-sm text-zinc-300">시간·거리가 멈췄어요.</p>
        </div>
      ) : null}

      {countdown ? (
        <RunCountdown
          onDone={() => {
            const restored = countdown.restored;
            setCountdown(null);
            beginPlaying(restored);
          }}
        />
      ) : null}

      {/* 인트로 / 에러 */}
      {phase === "intro" || phase === "error" ? (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-5 bg-gradient-to-b from-sky-400 to-emerald-200 px-6 text-center text-emerald-950">
          {onExit ? (
            <button
              type="button"
              onClick={onExit}
              className="absolute left-4 top-[max(env(safe-area-inset-top),1rem)] inline-flex items-center gap-1 rounded-full bg-black/10 px-3 py-1.5 text-sm font-semibold text-emerald-950 active:scale-95"
            >
              ← 나가기
            </button>
          ) : null}
          <h1 className="text-3xl font-bold drop-shadow-sm">실내 런닝</h1>
          <p className="max-w-xs text-sm font-medium leading-6">
            카메라가 <b>제자리 달리기</b>를 감지하면 풍경 속 캐릭터가 함께 달려요.
            멈추면 같이 쉬어요. 하단에서 속도·경사를 설정하고, 끝나면 오늘 마무리
            운동으로 기록됩니다. 속도와 거리는 설정값과 카메라 움직임으로 계산한
            추정치이며, 실제 이동 속도를 측정하지 않습니다.
          </p>
          <p className="max-w-xs rounded-lg bg-black/10 px-3 py-2 text-xs font-semibold text-emerald-950">
            카메라 권한이 필요해요. 시작을 누르면 전면 카메라 권한을 요청합니다.
          </p>
          {error ? (
            <p className="max-w-xs rounded-lg bg-red-500/20 px-3 py-2 text-sm font-semibold text-red-800">
              {error}
            </p>
          ) : null}

          {checkpoint && phase === "intro" ? (
            <div className="w-full max-w-xs rounded-xl bg-white/80 p-4 text-left shadow">
              <p className="font-bold">중단된 실내 런닝이 있어요</p>
              <p className="mt-1 text-xs">{formatDuration(checkpoint.elapsedSec)} · {Math.round(checkpoint.distanceM)}m</p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => void start(checkpoint)} className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-bold text-white">이어하기</button>
                <button type="button" onClick={() => { writeRunCheckpoint(null); setCheckpoint(null); }} className="rounded-lg bg-zinc-200 px-3 py-2 text-sm font-bold text-zinc-700">삭제</button>
              </div>
            </div>
          ) : null}

          {/* 카메라 권한이 막힌 경우 앱 설정으로 안내(네이티브 앱). 웹이면 안내 폴백. */}
          {phase === "error" && /권한/.test(error ?? "") ? (
            <button
              type="button"
              onClick={() => {
                if (!openAppSettings()) {
                  setError("휴대폰 설정 → 앱 → 권한에서 카메라를 허용해 주세요.");
                }
              }}
              className="rounded-full bg-white px-6 py-2.5 text-sm font-bold text-emerald-800 shadow active:scale-95"
            >
              앱 설정 열기
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => void start()}
            className="rounded-full bg-emerald-600 px-8 py-3 text-lg font-bold text-white shadow-lg active:scale-95"
          >
            {phase === "error" ? "다시 시도" : "시작하기"}
          </button>
        </div>
      ) : null}

      {phase === "loading" ? (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 text-sm text-white">
          카메라·풍경 불러오는 중…
        </div>
      ) : null}

      {phase === "done" ? (
        <RunFinishSummary
          recorded={recorded}
          notRecordedText="너무 짧아 기록하지 않았어요."
          meters={finalStats.meters}
          sec={finalStats.sec}
          saveState={saveState}
          runId={outcome?.runId}
          records={outcome?.records}
          onConfirm={() => setPhase("intro")}
        />
      ) : null}
    </div>
  );
}

/** 하단 수동 설정용 −/+ 스테퍼(속도·경사). */
function Stepper({
  label,
  value,
  unit,
  onMinus,
  onPlus,
}: {
  label: string;
  value: string;
  unit: string;
  onMinus: () => void;
  onPlus: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={`${label} 줄이기`}
        onClick={onMinus}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-xl font-bold text-white active:scale-90"
      >
        −
      </button>
      <div className="min-w-14 text-center leading-tight">
        <span className="block font-mono text-lg font-bold tabular-nums text-white">
          {value}
          <span className="ml-0.5 text-xs font-semibold text-white/70">
            {unit}
          </span>
        </span>
        <span className="block text-xs font-semibold text-white/60">
          {label}
        </span>
      </div>
      <button
        type="button"
        aria-label={`${label} 늘리기`}
        onClick={onPlus}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-xl font-bold text-white active:scale-90"
      >
        +
      </button>
    </div>
  );
}

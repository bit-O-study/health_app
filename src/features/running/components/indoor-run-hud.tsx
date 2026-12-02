"use client";

import type { Ref } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";

import { formatDuration } from "../geo";
import { indoorMilestone } from "../indoor-metrics";
import { HoldToEnd } from "./hold-to-end";

export type IndoorRunHudProps = {
  /** 달린 거리 글자 — 감지 루프가 매초 직접 갈아 끼운다(렌더를 거치지 않는다). */
  distRef: Ref<HTMLSpanElement>;
  /** 현재 맵 이름 — 3D 씬이 직접 갈아 끼운다. */
  mapRef: Ref<HTMLSpanElement>;
  elapsedSec: number;
  estimatedMeters: number;
  soundOn: boolean;
  onToggleSound: () => void;
  speed: number;
  incline: number;
  onSpeed: (delta: number) => void;
  onIncline: (delta: number) => void;
  paused: boolean;
  onPauseToggle: () => void;
  onFinish: () => void;
};

/**
 * 실내 러닝 위·아래 표시 — 3D 풍경 위에 얹히는 유리 카드들.
 * 위: 달린 거리(추정)·100m 진행·시간·맵 이름. 아래: 기준 속도·경사·효과음, 일시정지·꾹 눌러 종료.
 * 거리는 카메라로 추정한 값이라 "추정"을 항상 함께 보여 준다.
 */
export function IndoorRunHud({
  distRef,
  mapRef,
  elapsedSec,
  estimatedMeters,
  soundOn,
  onToggleSound,
  speed,
  incline,
  onSpeed,
  onIncline,
  paused,
  onPauseToggle,
  onFinish,
}: IndoorRunHudProps) {
  const milestone = indoorMilestone(estimatedMeters);
  return (
    <>
      <div className="pointer-events-none absolute left-4 top-[calc(env(safe-area-inset-top,0px)+0.75rem)] z-20 flex w-44 flex-col items-start gap-2">
        <div className="w-full rounded-2xl border border-white/15 bg-black/45 p-3 text-white shadow-lg backdrop-blur">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-white/70">달린 거리</span>
            <span className="rounded-full bg-white/15 px-2 py-0.5 text-xs font-semibold">추정</span>
          </div>
          <span ref={distRef} className="mt-1 block font-mono text-3xl font-bold leading-tight tabular-nums">
            0 m
          </span>
          <p className="mt-0.5 text-xs text-white/70">카메라 움직임 기준 추정 거리</p>
          <div className="mt-2.5">
            {milestone.reached > 0 ? <p className="text-xs font-semibold text-emerald-300">{milestone.reached}m 달성</p> : null}
            <p className="text-xs font-medium">다음 100m까지 {milestone.remaining}m</p>
            <div
              role="progressbar"
              aria-label="다음 100m 진행"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(milestone.progress * 100)}
              className="mt-1.5 h-2 rounded-full bg-white/20"
            >
              <span
                className="block h-full rounded-full"
                style={{ width: `${milestone.progress * 100}%`, background: "linear-gradient(90deg,#34d399,#b9f678)", boxShadow: "0 0 10px rgba(185,246,120,0.5)" }}
              />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="rounded-full border border-white/15 bg-black/45 px-3 py-0.5 font-mono text-sm font-bold text-white backdrop-blur">
            {formatDuration(elapsedSec)}
          </span>
          <span ref={mapRef} className="rounded-full border border-white/15 bg-black/40 px-3 py-0.5 text-xs font-bold text-white backdrop-blur">
            초원
          </span>
        </div>
        <button
          type="button"
          aria-pressed={soundOn}
          aria-label={`100m 달성 효과음 ${soundOn ? "켜짐" : "꺼짐"}`}
          onClick={onToggleSound}
          className={`pointer-events-auto flex min-h-11 items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3.5 text-xs font-semibold backdrop-blur ${soundOn ? "text-[#b9f678]" : "text-white/80"}`}
        >
          {soundOn ? <Volume2 aria-hidden="true" size={16} /> : <VolumeX aria-hidden="true" size={16} />}
          <span aria-hidden="true">효과음 {soundOn ? "켜짐" : "꺼짐"}</span>
        </button>
      </div>

      <div className="absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+0.6rem)] z-20 flex flex-col items-center gap-3 px-4">
        <div className="flex max-w-full items-center gap-3 rounded-3xl border border-white/15 bg-black/50 px-3 py-2 text-white backdrop-blur">
          <Stepper label="기준 속도" value={speed.toFixed(1)} unit="km/h" onMinus={() => onSpeed(-0.5)} onPlus={() => onSpeed(0.5)} />
          <span className="h-8 w-px bg-white/20" />
          <Stepper label="경사" value={`${incline}`} unit="%" onMinus={() => onIncline(-1)} onPlus={() => onIncline(1)} />
        </div>
        <div className="flex items-start gap-8 rounded-3xl border border-white/15 bg-black/50 px-6 py-2.5 backdrop-blur">
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={onPauseToggle}
              aria-label={paused ? "다시 시작" : "일시정지"}
              className="flex h-[72px] w-[72px] items-center justify-center rounded-full text-[#06241a] active:scale-95"
              style={{ background: "linear-gradient(160deg,#4ee6b0,#059669)", boxShadow: "0 8px 22px rgba(16,185,129,0.45), inset 0 1px 0 rgba(255,255,255,0.35)" }}
            >
              {paused ? <Play aria-hidden="true" size={28} fill="currentColor" /> : <Pause aria-hidden="true" size={26} fill="currentColor" />}
            </button>
            <span aria-hidden="true" className="text-xs font-semibold text-[#c6e4d6]">{paused ? "다시 시작" : "일시정지"}</span>
          </div>
          <HoldToEnd onConfirm={onFinish} variant="glass" />
        </div>
      </div>
    </>
  );
}

export function Stepper({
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
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        aria-label={`${label} 줄이기`}
        onClick={onMinus}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-xl font-bold text-white active:scale-90"
      >
        −
      </button>
      <div className="min-w-12 text-center leading-tight">
        <span className="block font-mono text-lg font-bold tabular-nums text-white">
          {value}
          <span className="ml-0.5 text-xs font-semibold text-white/70">{unit}</span>
        </span>
        <span className="block text-xs font-semibold text-white/60">{label}</span>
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

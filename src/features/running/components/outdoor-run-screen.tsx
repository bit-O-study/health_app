"use client";

import type { ReactNode } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";

import type { GeoPoint } from "../geo";
import type { PauseKind } from "../run-pause";
import { goalLabel, goalProgress, type RunGoal } from "../run-guide";
import { HoldToEnd } from "./hold-to-end";
import { LiveRunMap } from "./live-run-map";
import { OutdoorRunMetrics } from "./outdoor-run-metrics";

export type OutdoorRunScreenProps = {
  signal: 0 | 1 | 2 | 3;
  voiceOn: boolean;
  onToggleVoice: () => void;
  meters: number;
  kmh: number;
  seconds: number;
  pace: number | null;
  trail: readonly number[];
  goal: RunGoal;
  points: readonly GeoPoint[];
  position: GeoPoint | null;
  paused: PauseKind | null;
  signalLost: string | null;
  /** 달리는 중일 때만 버튼·안내를 보인다(끝난 뒤 요약 아래에는 기록만 남는다). */
  playing: boolean;
  onPauseToggle: () => void;
  onFinish: () => void;
  /** 순위표처럼 화면 위에 겹치는 것. */
  children?: ReactNode;
};

const GPS_TEXT = ["GPS 없음", "GPS 약함", "GPS 보통", "GPS 좋음"] as const;
const SIGNAL_LABEL = ["없음", "약함", "보통", "좋음"] as const;

/**
 * 야외 러닝 화면 — 세로: 위 머리글 / 가운데 [기록 카드 | 지도] / 아래 목표·버튼.
 * 가로: 왼쪽 [머리글 · 기록 카드 3열 · 목표·버튼], 오른쪽 지도 전체.
 * 상태 없는 화면이라 (OutdoorRun 이 값을 넘겨 준다) 화면 확인과 테스트가 쉽다.
 */
export function OutdoorRunScreen(props: OutdoorRunScreenProps) {
  const { signal, voiceOn, meters, kmh, seconds, goal, paused, signalLost, playing, children } = props;
  const progress = goalProgress(goal, meters, seconds);
  return (
    <div
      data-testid="outdoor-split-layout"
      className="absolute inset-0 grid grid-cols-2 grid-rows-[auto_minmax(0,1fr)_auto] gap-x-2.5 px-3"
      style={{ background: "linear-gradient(180deg,#0f1c17,#0a1210)" }}
    >
      <header className="col-span-2 flex shrink-0 items-center justify-between gap-2 pb-2 pt-[max(env(safe-area-inset-top),1rem)] landscape:col-span-1 landscape:col-start-1 landscape:row-start-1">
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-[#6f9a89]">OUTDOOR RUN</p>
          <h1 className="mt-0.5 text-lg font-bold">야외 러닝</h1>
        </div>
        <div className="flex items-center gap-2">
          <span
            data-testid="gps-signal"
            data-level={signal}
            aria-label={"GPS 신호 " + SIGNAL_LABEL[signal]}
            className="flex h-9 items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 text-xs font-semibold text-[#c6e4d6]"
          >
            <span className="flex h-3.5 items-end gap-0.5">
              {[1, 2, 3].map((level) => (
                <i key={level} className={"block w-[3px] rounded-sm " + (signal >= level ? "bg-[#b9f678]" : "bg-white/20")} style={{ height: 3 + level * 3.5 }} />
              ))}
            </span>
            {GPS_TEXT[signal]}
          </span>
          <button
            type="button"
            onClick={props.onToggleVoice}
            aria-label={voiceOn ? "음성 끄기" : "음성 켜기"}
            aria-pressed={voiceOn}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-[#c6e4d6]"
          >
            {voiceOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </header>

      <div className="col-start-1 row-start-2 min-h-0 min-w-0 pb-2">
        <OutdoorRunMetrics meters={meters} kmh={kmh} seconds={seconds} pace={props.pace} trail={props.trail} ratio={progress ? progress.ratio : null} />
      </div>
      <div className="col-start-2 row-start-2 min-h-0 overflow-hidden rounded-[22px] border border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.35)] landscape:row-span-3 landscape:row-start-1 landscape:mb-3 landscape:mt-[max(env(safe-area-inset-top),0.75rem)]">
        <LiveRunMap points={props.points} position={props.position} signal={signal} />
      </div>

      <div className="relative col-span-2 row-start-3 px-1 pb-[max(env(safe-area-inset-bottom),1rem)] pt-3 landscape:col-span-1 landscape:col-start-1">
        {progress ? (
          <div data-testid="run-goal">
            <div className="mb-2 flex items-baseline justify-between text-sm">
              <span className="font-semibold text-[#c6e4d6]">{goalLabel(goal)}</span>
              <span className="text-[#8fb9a5]">{progress.remaining}</span>
            </div>
            <div
              role="progressbar"
              aria-label={"목표 " + goalLabel(goal)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress.ratio * 100)}
              className="h-2 rounded-full bg-white/10"
            >
              <span className="block h-full rounded-full" style={{ width: progress.ratio * 100 + "%", background: "linear-gradient(90deg,#34d399,#b9f678)", boxShadow: "0 0 12px rgba(185,246,120,0.55)" }} />
            </div>
          </div>
        ) : (
          <p className="text-center text-sm text-[#8fb9a5]">나만의 페이스로 달려보세요</p>
        )}
        {playing ? (
          <div className="mt-3 flex items-start justify-center gap-10 landscape:justify-start landscape:gap-6">
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={props.onPauseToggle}
                aria-label={paused ? "다시 시작" : "일시정지"}
                className="flex h-[72px] w-[72px] items-center justify-center rounded-full text-[#06241a] active:scale-95"
                style={{ background: "linear-gradient(160deg,#4ee6b0,#059669)", boxShadow: "0 8px 22px rgba(16,185,129,0.45), inset 0 1px 0 rgba(255,255,255,0.35)" }}
              >
                {paused ? <Play aria-hidden="true" size={28} fill="currentColor" /> : <Pause aria-hidden="true" size={26} fill="currentColor" />}
              </button>
              <span aria-hidden="true" className="text-xs font-semibold text-[#c6e4d6]">{paused ? "다시 시작" : "일시정지"}</span>
            </div>
            <HoldToEnd onConfirm={props.onFinish} variant="glass" />
          </div>
        ) : null}
      </div>

      {children}

      {playing && paused ? (
        <div
          role="status"
          data-testid="run-paused"
          data-kind={paused}
          className="absolute inset-x-4 top-1/2 z-20 -translate-y-1/2 rounded-3xl border border-white/10 bg-[#141e1a]/90 px-4 py-6 text-center shadow-2xl backdrop-blur"
        >
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#b9f678]/15 text-[#b9f678]">
            <Pause aria-hidden="true" size={24} fill="currentColor" />
          </span>
          <p className="mt-3 text-xl font-bold">{paused === "auto" ? "자동 일시정지" : "일시정지"}</p>
          <p className="mt-1 text-sm text-[#a9c9bd]">{paused === "auto" ? "움직이면 바로 이어서 기록해요." : "시간·거리가 멈췄어요."}</p>
        </div>
      ) : null}

      {playing && signalLost ? (
        <div
          role="status"
          data-testid="gps-signal-lost"
          className="absolute inset-x-4 bottom-[calc(env(safe-area-inset-bottom,0px)+11rem)] z-20 rounded-2xl border border-white/10 bg-[#141e1a]/90 px-4 py-3 text-center text-sm font-semibold text-white landscape:bottom-4 landscape:right-1/2 landscape:left-4"
        >
          {signalLost}
        </div>
      ) : null}
    </div>
  );
}


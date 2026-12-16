"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { LocateFixed, Play } from "lucide-react";

import { GOAL_OPTIONS, goalLabel, parseGoal, sameGoal, type RunGoal } from "@/features/running/run-guide";

export const RUN_GOAL_KEY = "heltch.running.goal";

const noSubscribe = () => () => {};

type Gps = { state: "finding" } | { state: "ready" | "rough"; accuracyM: number } | { state: "denied" | "off" };

/** GPS 상태 문구 — 정확도 15m 안이면 바로 출발해도 선이 정확하다(gps-filter START_ACC_M 와 같은 기준). */
export function gpsStatusText(g: Gps): { title: string; sub: string; tone: "ok" | "wait" | "bad" } {
  if (g.state === "ready") return { title: "GPS 준비됨", sub: `오차 ${Math.round(g.accuracyM)}m · 바로 출발해도 돼요`, tone: "ok" };
  if (g.state === "rough") return { title: "GPS 잡는 중", sub: `오차 ${Math.round(g.accuracyM)}m · 하늘이 보이는 곳에서 잠깐 기다려 주세요`, tone: "wait" };
  if (g.state === "denied") return { title: "위치 권한이 꺼져 있어요", sub: "설정에서 위치 권한을 허용해 주세요", tone: "bad" };
  if (g.state === "off") return { title: "위치(GPS)를 못 찾아요", sub: "휴대폰 위치가 켜져 있는지 확인해 주세요", tone: "bad" };
  return { title: "GPS 찾는 중", sub: "잠깐만요", tone: "wait" };
}

/**
 * 달리기 홈 아래쪽 — 오늘 목표 고르기 · GPS 상태 · 시작 버튼(2026-12-16).
 * 홈에 있는 동안 GPS 를 미리 켜 두면, 시작했을 때 정확한 위치가 이미 잡혀 있어 출발점이 바로 맞는다.
 * 고른 목표는 실외 런닝 화면이 쓰는 같은 자리(heltch.running.goal)에 남긴다.
 */
export function RunHomeStart() {
  const router = useRouter();
  // 저장해 둔 목표는 휴대폰에만 있다 — 서버 렌더(자유)와 어긋나지 않게 외부 저장소로 읽는다.
  const stored = useSyncExternalStore(noSubscribe, () => window.localStorage.getItem(RUN_GOAL_KEY), () => null);
  const [picked, setPicked] = useState<RunGoal | null>(null);
  const goal = picked ?? parseGoal(stored);
  const [gps, setGps] = useState<Gps>({ state: "finding" });

  useEffect(() => {
    if (!navigator.geolocation) {
      // 외부(브라우저) 상태를 구독하는 effect — 위치 기능이 없으면 한 번 알린다.
      queueMicrotask(() => setGps({ state: "off" }));
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (p) => setGps({ state: p.coords.accuracy <= 15 ? "ready" : "rough", accuracyM: p.coords.accuracy }),
      (e) => setGps({ state: e.code === e.PERMISSION_DENIED ? "denied" : "off" }),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);

  function pick(next: RunGoal) {
    setPicked(next);
    window.localStorage.setItem(RUN_GOAL_KEY, JSON.stringify(next));
  }

  const status = gpsStatusText(gps);
  const dot = status.tone === "ok" ? "bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,.2)]" : status.tone === "wait" ? "bg-amber-400 animate-pulse" : "bg-red-500";

  return (
    <>
      <section aria-label="오늘 목표" className="space-y-2">
        <h2 className="text-sm font-semibold text-muted">오늘 목표</h2>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" data-testid="run-home-goals">
          {GOAL_OPTIONS.map((g) => {
            const on = sameGoal(g, goal);
            return (
              <button
                key={goalLabel(g)}
                type="button"
                aria-pressed={on}
                onClick={() => pick(g)}
                className={`min-h-11 shrink-0 rounded-xl border px-4 text-sm font-semibold ${on ? "border-brand bg-brand text-white dark:text-zinc-950" : "app-card text-zinc-700 dark:text-zinc-200"}`}
              >
                {g.kind === "free" ? "자유" : goalLabel(g)}
              </button>
            );
          })}
        </div>
      </section>

      <section aria-label="GPS 상태" className="app-card flex items-center gap-3 p-4" data-testid="run-home-gps" data-gps={gps.state}>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
          <LocateFixed aria-hidden="true" size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{status.title}</p>
          <p className="text-xs text-muted">{status.sub}</p>
        </div>
        <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />
      </section>

      <button
        type="button"
        onClick={() => router.push("/running")}
        data-testid="run-home-start"
        className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-base font-bold text-white dark:text-zinc-950"
      >
        <Play aria-hidden="true" size={18} className="fill-current" />
        실외 런닝 시작
      </button>
    </>
  );
}

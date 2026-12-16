"use client";

import { useState, useSyncExternalStore } from "react";

import {
  MONTH_GOAL_KEY,
  MONTH_GOAL_OPTIONS,
  monthGoalProgress,
  parseMonthGoal,
} from "@/features/running/run-app-view";
import { formatRunKm } from "@/features/running/run-records-view";

const noSubscribe = () => () => {};

/**
 * 도전 — 이달 거리 목표(2026-12-16). 목표는 이 휴대폰에 저장한다(DB 칸을 늘리지 않음).
 * 달린 거리(monthMeters)는 서버 기록에서 온다.
 */
export function MonthGoalCard({ monthMeters, todayYmd, monthLabel }: { monthMeters: number; todayYmd: string; monthLabel: string }) {
  const stored = useSyncExternalStore(noSubscribe, () => window.localStorage.getItem(MONTH_GOAL_KEY), () => null);
  const [picked, setPicked] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const goalKm = picked ?? parseMonthGoal(stored);

  function choose(km: number) {
    setPicked(km);
    setEditing(false);
    window.localStorage.setItem(MONTH_GOAL_KEY, String(km));
  }

  if (goalKm === null || editing) {
    return (
      <section aria-label="이달 목표 정하기" className="app-card space-y-3 p-5" data-testid="month-goal-pick">
        <div>
          <h2 className="font-semibold">{monthLabel} 거리 목표</h2>
          <p className="text-sm text-muted">이번 달에 몇 km 달릴까요? 지금까지 {formatRunKm(monthMeters)}km 달렸어요.</p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {MONTH_GOAL_OPTIONS.map((km) => (
            <button
              key={km}
              type="button"
              onClick={() => choose(km)}
              className={`min-h-11 rounded-xl border text-sm font-semibold ${km === goalKm ? "border-brand bg-brand text-white dark:text-zinc-950" : "border-[var(--line)]"}`}
            >
              {km}km
            </button>
          ))}
        </div>
      </section>
    );
  }

  const p = monthGoalProgress(goalKm, monthMeters, todayYmd);
  return (
    <section aria-label="이달 목표" className="space-y-3 rounded-[20px] p-5 text-white" style={{ background: "linear-gradient(180deg, #0f1c17, #0a1210)" }} data-testid="month-goal">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-emerald-200/80">{monthLabel} 목표</h2>
        <span className="rounded-full bg-lime-300 px-2.5 py-0.5 text-xs font-bold text-emerald-950">{p.percent}%</span>
      </div>
      <p className="text-[34px] font-bold leading-none tracking-tight tabular-nums">
        {formatRunKm(monthMeters)}
        <span className="ml-1 text-base font-semibold text-emerald-200/70">/ {goalKm}km</span>
      </p>
      <div className="h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.percent}>
        <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-lime-300" style={{ width: `${p.ratio * 100}%` }} />
      </div>
      <div className="flex items-center justify-between text-xs text-emerald-200/80">
        <span>{p.reached ? "목표 달성! 🎉" : `${p.daysLeft}일 남음 · 하루 ${p.perDayKm}km면 달성`}</span>
        <button type="button" onClick={() => setEditing(true)} className="min-h-9 rounded-full px-2 font-semibold text-white underline-offset-2 hover:underline">
          목표 바꾸기
        </button>
      </div>
    </section>
  );
}

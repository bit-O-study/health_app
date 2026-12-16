import { redirect } from "next/navigation";
import { Flame } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { getCurrentUser } from "@/lib/supabase/server";
import { seoulYmd } from "@/features/routine/data";
import { getAllRunLite } from "@/features/running/run-history-data";
import { STREAK_RUNS_PER_WEEK, runBadges, weekStreak } from "@/features/running/run-app-view";
import { MonthGoalCard } from "@/features/running/components/month-goal-card";

export const dynamic = "force-dynamic";
export const metadata = { title: "도전" };

/**
 * 도전(2026-12-16, 보고서 5단계) — 이달 거리 목표 · 연속 주 · 배지. 계속 달리게 만드는 장치.
 * 이달 목표는 휴대폰에 저장(MonthGoalCard), 연속 주와 배지는 서버 기록으로 계산한다.
 */
export default async function RunChallengePage() {
  if (!await getCurrentUser()) redirect("/login?redirect=/run/challenge");
  const today = seoulYmd();
  const rows = await getAllRunLite();
  const month = today.slice(0, 7);
  const monthMeters = rows.filter((r) => r.forDate.startsWith(month)).reduce((s, r) => s + r.distanceM, 0);
  const streak = weekStreak(rows, today);
  const badges = runBadges(rows);
  const left = Math.max(0, STREAK_RUNS_PER_WEEK - streak.thisWeekRuns);

  return <div className="app-page">
    <PageHeader branded title="도전" />
    <main className="app-container space-y-4">
      <MonthGoalCard monthMeters={monthMeters} todayYmd={today} monthLabel={`${Number(month.slice(5))}월`} />

      <section aria-label="연속 주" className="app-card flex items-center gap-3 p-4" data-testid="run-streak">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand"><Flame aria-hidden="true" /></span>
        <div>
          <p className="text-base font-bold">{streak.weeks > 0 ? `${streak.weeks}주 연속` : "연속 주 시작 전"}</p>
          <p className="text-xs text-muted">
            한 주에 {STREAK_RUNS_PER_WEEK}번 이상 달리면 이어져요
            {left > 0 ? ` · 이번 주 ${left}번 더` : " · 이번 주 달성!"}
          </p>
        </div>
      </section>

      <section aria-label="배지" className="space-y-2">
        <h2 className="px-1 text-sm font-semibold text-muted">배지</h2>
        <ul className="grid grid-cols-4 gap-3" data-testid="run-badges">
          {badges.map((b) => (
            <li key={b.id} className="flex flex-col items-center gap-1.5 text-center" data-got={b.got || undefined}>
              <span className={`flex aspect-square w-full items-center justify-center rounded-full text-xs font-bold ${b.got ? "bg-brand text-white shadow-md dark:text-zinc-950" : "border-2 border-dashed border-[var(--line)] text-muted"}`}>
                {b.label}
              </span>
              <span className="text-xs leading-tight text-muted">{b.hint}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  </div>;
}

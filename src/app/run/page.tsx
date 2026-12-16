import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { getCurrentUser } from "@/lib/supabase/server";
import { seoulYmd } from "@/features/routine/data";
import { getAllRunLite } from "@/features/running/run-history-data";
import { weekStreak, weekSummary } from "@/features/running/run-app-view";
import { formatRunDate, formatRunDuration, formatRunKm, formatRunPaceShort } from "@/features/running/run-records-view";
import { RunHomeStart } from "@/features/running/components/run-home-start";

export const dynamic = "force-dynamic";
export const metadata = { title: "달리기" };

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

/**
 * 런닝 앱 첫 화면 '달리기'(2026-12-16, 보고서 3단계) — 이번 주 거리, 오늘 목표, GPS 상태, 큰 시작 버튼.
 * 런처의 '런닝'을 누르면 여기가 열린다. 시작 버튼은 실외 런닝(/running).
 */
export default async function RunHomePage() {
  if (!await getCurrentUser()) redirect("/login?redirect=/run");
  const today = seoulYmd();
  const rows = await getAllRunLite();
  const week = weekSummary(rows, today);
  const streak = weekStreak(rows, today);
  const latest = rows.find((r) => r.distanceM > 0) ?? null;

  return <div className="app-page">
    <PageHeader branded title="달리기" />
    <main className="app-container space-y-5">
      <section aria-label="이번 주" className="app-card space-y-4 p-5" data-testid="run-home-week">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs text-muted">이번 주 달린 거리</p>
            <p className="text-[32px] font-bold leading-tight tracking-tight tabular-nums">{formatRunKm(week.distanceM)}<span className="ml-1 text-base font-semibold text-muted">km</span></p>
          </div>
          <p className="pb-1 text-right text-sm font-semibold tabular-nums">{week.sessions}번 · {formatRunDuration(week.durationSec)}</p>
        </div>
        <ol aria-label="요일별 달린 날" className="grid grid-cols-7 gap-1.5 text-center text-xs text-muted">
          {WEEKDAYS.map((d, i) => (
            <li key={d} aria-label={`${d}요일 ${week.ranDays[i] ? "달림" : "안 달림"}`}>
              <span className={`mb-1 block h-1.5 rounded-full ${week.ranDays[i] ? "bg-brand" : "bg-[var(--line)]"}`} />
              {d}
            </li>
          ))}
        </ol>
        {streak.weeks > 0 ? <p className="text-xs font-semibold text-brand">🔥 {streak.weeks}주 연속 달리는 중</p> : null}
      </section>

      <RunHomeStart />

      {latest ? (
        <Link href="/routine/running-records" className="flex items-center justify-between px-1 text-sm" data-testid="run-home-latest">
          <span className="text-muted">최근 · {formatRunDate(latest.forDate)}</span>
          <span className="font-semibold tabular-nums">{formatRunKm(latest.distanceM)}km · {formatRunPaceShort(latest.paceSecPerKm)}</span>
        </Link>
      ) : (
        <p className="px-1 text-sm text-muted">아직 달린 기록이 없어요. 첫 런닝을 시작해 보세요!</p>
      )}
    </main>
  </div>;
}

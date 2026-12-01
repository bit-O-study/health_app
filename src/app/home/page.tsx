import { HomeBriefingCard, loadHomeBriefing } from "@/features/lite/components/home-briefing-card";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Check, Settings, Target } from "lucide-react";
import { WeeklyReportCard } from "@/features/routine/components/weekly-report-card";
import { WeeklyTrainingSummary } from "@/features/routine/components/weekly-training-summary";
import { redirect } from "next/navigation";

import { PromoBanner } from "@/features/cross-promo/promo-banner";
import { requestStorePlatform } from "@/lib/platform/store-platform.server";
import { NotificationBell } from "@/features/notifications/notification-center";
import { PermissionNudge } from "@/features/notifications/components/permission-nudge";
import { getCurrentUser } from "@/lib/supabase/server";
import { getUserProfile } from "@/features/profile/data-access";
import { getHomeDashboard } from "@/features/home/home-data";
import { buildAppStatus } from "@/features/home/app-status";
import { seoulYmd } from "@/features/routine/data";
import { getFitAccess } from "@/features/routine/fit-access";
import { launcherFlags } from "@/features/launcher/launcher-flags.server";
import { AppGrid } from "@/features/launcher/components/app-grid";
import { getWeeklyReport } from "@/features/routine/weekly-report-data";
import { getMyWeeklyTraining } from "@/features/routine/weekly-training-data";
import { ContributionGraph } from "@/features/home/components/contribution-graph";
import { Logo } from "@/features/brand/logo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "홈 · 헬쑤",
  description: "앱을 골라 들어가고, 오늘 알아야 할 것만 한눈에.",
};

/** 홈 앱과 오늘의 다짐·주간 리포트. */
export default async function HomePage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const editing = (await searchParams).edit === "apps";
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // ⚡ 프로필과 대시보드·주간 집계를 **동시에** 시작한다(원거리 리전 왕복 줄이기).
  const fitAccessP = getFitAccess();
  const [profile, dashboard, weekly, training, flags, fitAccess, briefing] = await Promise.all([
    getUserProfile(),
    getHomeDashboard(),
    getWeeklyReport(),
    getMyWeeklyTraining(),
    // 내 앱 스위치 — 하단바와 같은 목록(launcherFlags).
    launcherFlags(),
    // 맞춤 운동(라이트) — 홈 배너 없음·오늘 한 줄은 라이트 이상.
    fitAccessP,
    // 라이트 · 오늘 한 줄 — 라이트일 때만 기록을 읽는다.
    fitAccessP.then((a) => (a.full ? loadHomeBriefing() : null)).catch(() => null),
  ]);
  if (!profile) redirect("/onboarding");

  const { todayCommitments } = dashboard;
  const doneCount = todayCommitments.filter(c => c.done).length;
  const appStatus = buildAppStatus({
    days: dashboard.contributions,
    todayYmd: seoulYmd(),
    dietLoggedToday: dashboard.hasFoodLog,
    dietDaysThisWeek: weekly.current.dietLoggedDays,
  });

  return (
    <div className="app-page overflow-x-clip">
      <main className="app-container space-y-3">
        <header className="flex items-center justify-between gap-3">
          <Link href="/home" aria-label="헬쑤 홈"><Logo size={32} wordClassName="text-xl" /></Link>
          <div className="flex items-center gap-1 pb-0.5">
            <NotificationBell />
            <Link href="/settings" aria-label="설정" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted transition hover:bg-zinc-100 dark:hover:bg-white/[0.08]">
              <Settings size={21} aria-hidden="true" />
            </Link>
          </div>
        </header>

        {/* 광고 배너는 맨 위 사진 배너 그대로(사용자 요청으로 원상복구, 2026-09-15). */}
        {/* 라이트(990원) 혜택 — 홈 홍보 배너 없음(2026-10-02). fitAccess.full = 라이트 이상. */}
        {/* 스토어 앱에서는 광고를 빼고 웹에서만(2026-12-01 심사 대비). */}
        {fitAccess.full || (await requestStorePlatform()) ? null : <PromoBanner />}
        <div className="empty:hidden [&>div]:rounded-3xl [&>div]:border [&>div]:border-line [&>div]:bg-white [&>div]:px-4 [&>div]:py-1.5 dark:[&>div]:bg-white/[0.06]">
          <PermissionNudge />
        </div>

        {/* 앱 아이콘 판 — 여기서 각 앱으로 들어간다. */}
        {/* 라이트 · 오늘 한 줄(2026-10-08) — 내 기록에서 지금 제일 쓸모 있는 말 하나. 늦게 와도 홈을 막지 않게. */}
        {fitAccess.full && briefing ? <HomeBriefingCard briefing={briefing} /> : null}

        <AppGrid status={appStatus} initialEditing={editing} key={`${user.id}:${editing}`} userId={user.id} enabledFlags={flags} />

            <Link
              href={todayCommitments.length === 0 ? "/commitments/new" : "/commitments"}
              className="app-card group block px-4 py-3 transition hover:-translate-y-0.5 hover:border-brand/20"
            >
              <div className="mb-1 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <Target aria-hidden="true" size={15} className="shrink-0 text-brand" />
                  <span className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">오늘의 다짐</span>
                  {todayCommitments.length > 0 ? (
                    <span className="shrink-0 text-xs font-bold tabular-nums text-brand">
                      {doneCount}/{todayCommitments.length}
                    </span>
                  ) : null}
                </div>
                <ArrowUpRight aria-hidden="true" size={16} className="shrink-0 text-zinc-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:text-zinc-600" />
              </div>

              {todayCommitments.length === 0 ? (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm leading-6 text-muted">작은 목표 하나부터 시작해요.</p>
                  <span className="shrink-0 rounded-full bg-brand/10 px-3 py-1.5 text-xs font-bold text-brand">다짐 만들기</span>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {todayCommitments.map((c) => (
                    <li key={c.id} className="flex min-w-0 items-center gap-3">
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${c.done ? "border-brand bg-brand text-white dark:text-zinc-950" : "border-zinc-300 dark:border-zinc-600"}`}>
                        {c.done ? <Check aria-hidden="true" size={12} strokeWidth={3} /> : null}
                      </span>
                      <span className={`text-safe min-w-0 flex-1 text-sm leading-5 ${c.done ? "font-medium text-zinc-400 line-through dark:text-zinc-600" : "font-semibold text-zinc-800 dark:text-zinc-200"}`}>
                        {c.title}
                      </span>
                      <span className="max-w-24 shrink-0 truncate text-xs font-medium tabular-nums text-zinc-400 dark:text-zinc-500">{c.valueText}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Link>

        <WeeklyReportCard report={weekly} />
        {training && <WeeklyTrainingSummary regions={training.regions} weekSets={training.weekSets} />}
        <ContributionGraph days={dashboard.contributions} totalWorkoutDays={dashboard.workoutCount} />
      </main>
    </div>
  );
}

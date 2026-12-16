import Link from "next/link";
import { redirect } from "next/navigation";
import { TrendingUp, Users } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { getCurrentUser } from "@/lib/supabase/server";
import { seoulYmd } from "@/features/routine/data";
import { getGroupRunLeaderboardAction } from "@/features/running/run-distance-actions";
import { formatMeters } from "@/features/running/leaderboard";
import { gapToNextRank } from "@/features/running/run-app-view";
import { formatRunDate } from "@/features/running/run-records-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "함께 달리기" };

const AVATAR = ["bg-brand", "bg-sky-600", "bg-amber-700", "bg-violet-600", "bg-rose-600", "bg-zinc-600"];

/**
 * 함께(2026-12-16, 보고서 4단계) — 내 그룹원들이 오늘 달린 거리 순위.
 * 달리는 중 화면의 작은 순위 표(RunLeaderboard)와 같은 데이터를 탭 하나로 꺼냈다. 그룹이 없으면 그룹 만들기로 안내.
 */
export default async function RunTogetherPage() {
  if (!await getCurrentUser()) redirect("/login?redirect=/run/together");
  const board = await getGroupRunLeaderboardAction();
  const today = seoulYmd();

  if (!board) {
    return <div className="app-page">
      <PageHeader branded title="함께" />
      <main className="app-container">
        <section className="app-card flex flex-col items-center gap-3 p-8 text-center" data-testid="run-together-empty">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10 text-brand"><Users aria-hidden="true" /></span>
          <h2 className="font-semibold">함께 달릴 그룹이 없어요</h2>
          <p className="text-sm text-muted">그룹에 들어가면 그룹원들과 오늘 달린 거리를 겨룰 수 있어요.</p>
          <Link href="/groups" className="mt-1 inline-flex min-h-11 items-center rounded-xl bg-brand px-5 text-sm font-semibold text-white dark:text-zinc-950">그룹 보러 가기</Link>
        </section>
      </main>
    </div>;
  }

  const sorted = [...board.members].sort((a, b) => b.meters - a.meters || a.name.localeCompare(b.name, "ko"));
  const top = Math.max(1, sorted[0]?.meters ?? 1);
  const gap = gapToNextRank(board.members, board.myUserId);
  const me = sorted.find((m) => m.userId === board.myUserId);

  return <div className="app-page">
    <PageHeader branded title="함께" />
    <main className="app-container space-y-4">
      <section aria-label="오늘 그룹 순위" className="app-card p-5" data-testid="run-together-board">
        <div className="mb-2 flex items-center justify-between text-xs text-muted">
          <span className="font-semibold">{board.groupName} · 오늘 누적 거리</span>
          <span>{formatRunDate(today)}</span>
        </div>
        <ol>
          {sorted.map((m, i) => {
            const isMe = m.userId === board.myUserId;
            return (
              <li key={m.userId} data-me={isMe || undefined} className={`grid grid-cols-[1.25rem_2rem_minmax(0,1fr)_auto] items-center gap-3 py-2 ${isMe ? "-mx-2 rounded-xl bg-brand/10 px-2" : ""}`}>
                <b className={`text-sm tabular-nums ${i === 0 && m.meters > 0 ? "text-brand" : ""}`}>{i + 1}</b>
                <span aria-hidden="true" className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white ${isMe ? "bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900" : AVATAR[i % AVATAR.length]}`}>{isMe ? "나" : m.name.slice(0, 1)}</span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{isMe ? `${m.name} (나)` : m.name}</p>
                  <span className="mt-1 block h-1 overflow-hidden rounded-full bg-[var(--line)]"><span className="block h-full rounded-full bg-brand" style={{ width: `${Math.round((m.meters / top) * 100)}%` }} /></span>
                </div>
                <b className="text-sm tabular-nums">{m.meters > 0 ? formatMeters(m.meters) : "—"}</b>
              </li>
            );
          })}
        </ol>
      </section>
      {gap ? (
        <Link href="/run" className="app-card flex items-center gap-3 p-4" data-testid="run-together-gap">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand"><TrendingUp aria-hidden="true" size={20} /></span>
          <div>
            <p className="font-semibold">{gap.rank}등까지 {formatMeters(gap.meters)}</p>
            <p className="text-xs text-muted">지금 나가서 달리면 오늘 순위가 올라가요</p>
          </div>
        </Link>
      ) : me && me.meters > 0 ? (
        <p className="px-1 text-sm font-semibold text-brand">오늘은 내가 1등이에요! 🏆</p>
      ) : null}
    </main>
  </div>;
}

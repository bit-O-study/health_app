/**
 * 런닝 앱 화면(달리기 홈·기록·도전)에 쓰는 계산 — 순수 함수(2026-12-16, 보고서 3~5단계).
 * 날짜는 모두 한국 날짜 문자열(YYYY-MM-DD). 한 주는 월요일부터.
 */

export type RunLite = { forDate: string; distanceM: number; durationSec: number; paceSecPerKm: number | null };

const DAY = 86_400_000;
const ms = (ymd: string) => Date.parse(`${ymd}T00:00:00Z`);
const ymdOf = (t: number) => new Date(t).toISOString().slice(0, 10);

/** 그 날이 든 주의 월요일. */
export function weekStart(ymd: string): string {
  const t = ms(ymd);
  const dow = (new Date(t).getUTCDay() + 6) % 7; // 월=0 … 일=6
  return ymdOf(t - dow * DAY);
}

export function addDays(ymd: string, n: number): string {
  return ymdOf(ms(ymd) + n * DAY);
}

export type WeekSummary = { from: string; to: string; distanceM: number; sessions: number; durationSec: number; ranDays: boolean[] };

/** 이번 주(월~일) 거리·횟수·시간, 요일별 달린 날. */
export function weekSummary(rows: readonly RunLite[], todayYmd: string): WeekSummary {
  const from = weekStart(todayYmd);
  const to = addDays(from, 6);
  const ranDays = Array.from({ length: 7 }, () => false);
  let distanceM = 0, sessions = 0, durationSec = 0;
  for (const r of rows) {
    if (r.forDate < from || r.forDate > to) continue;
    distanceM += r.distanceM;
    durationSec += r.durationSec;
    sessions++;
    ranDays[Math.round((ms(r.forDate) - ms(from)) / DAY)] = true;
  }
  return { from, to, distanceM, sessions, durationSec, ranDays };
}

export type RunBests = {
  /** 가장 길게 달린 거리(m). 기록 없으면 null. */
  longestM: number | null;
  /** 가장 빠른 평균 페이스(초/km) — 1km 이상 달린 기록만. */
  bestPaceSecPerKm: number | null;
  /** 5K 최고 — 5km 이상 달린 기록 중 평균 페이스가 가장 빠른 것으로 5km 를 달린 시간(초). */
  best5kSec: number | null;
};

const validPace = (p: number | null): p is number => p != null && Number.isFinite(p) && p > 0;

export function runBests(rows: readonly RunLite[]): RunBests {
  let longestM: number | null = null, bestPace: number | null = null, best5k: number | null = null;
  for (const r of rows) {
    if (r.distanceM > 0 && (longestM === null || r.distanceM > longestM)) longestM = r.distanceM;
    if (r.distanceM >= 1000 && validPace(r.paceSecPerKm) && (bestPace === null || r.paceSecPerKm < bestPace)) bestPace = r.paceSecPerKm;
    if (r.distanceM >= 5000 && validPace(r.paceSecPerKm)) {
      const t = Math.round(r.paceSecPerKm * 5);
      if (best5k === null || t < best5k) best5k = t;
    }
  }
  return { longestM, bestPaceSecPerKm: bestPace, best5kSec: best5k };
}

/** 한 주에 이만큼 달리면 '연속 주'가 이어진다. */
export const STREAK_RUNS_PER_WEEK = 2;

/**
 * 연속 주 — 한 주에 두 번 이상 달린 주가 몇 주 이어졌나.
 * 이번 주는 아직 진행 중이라, 이번 주가 모자라도 지난주까지 이어졌으면 그 수를 센다(이번 주 채우면 +1).
 */
export function weekStreak(rows: readonly RunLite[], todayYmd: string): { weeks: number; thisWeekRuns: number } {
  const perWeek = new Map<string, number>();
  for (const r of rows) {
    if (r.distanceM <= 0) continue;
    const w = weekStart(r.forDate);
    perWeek.set(w, (perWeek.get(w) ?? 0) + 1);
  }
  const thisWeek = weekStart(todayYmd);
  const thisWeekRuns = perWeek.get(thisWeek) ?? 0;
  let w = thisWeekRuns >= STREAK_RUNS_PER_WEEK ? thisWeek : addDays(thisWeek, -7);
  let weeks = 0;
  while ((perWeek.get(w) ?? 0) >= STREAK_RUNS_PER_WEEK) {
    weeks++;
    w = addDays(w, -7);
  }
  return { weeks, thisWeekRuns };
}

export type BadgeId = "first-5k" | "10k" | "half" | "month-100";
export type Badge = { id: BadgeId; label: string; hint: string; got: boolean };

/** 배지 — 한 번에 5km·10km·하프(21.0975km), 한 달 100km. */
export function runBadges(rows: readonly RunLite[]): Badge[] {
  const longest = runBests(rows).longestM ?? 0;
  const perMonth = new Map<string, number>();
  for (const r of rows) perMonth.set(r.forDate.slice(0, 7), (perMonth.get(r.forDate.slice(0, 7)) ?? 0) + r.distanceM);
  const bestMonth = Math.max(0, ...perMonth.values());
  return [
    { id: "first-5k", label: "첫 5K", hint: "한 번에 5km", got: longest >= 5000 },
    { id: "10k", label: "10km", hint: "한 번에 10km", got: longest >= 10_000 },
    { id: "half", label: "하프", hint: "한 번에 21.1km", got: longest >= 21_097.5 },
    { id: "month-100", label: "월 100", hint: "한 달에 100km", got: bestMonth >= 100_000 },
  ];
}

// ── 이달 목표(이 휴대폰에 저장) ─────────────────────────────

export const MONTH_GOAL_KEY = "heltch.running.monthGoalKm";
export const MONTH_GOAL_OPTIONS = [20, 30, 50, 80, 100, 150] as const;

export function parseMonthGoal(raw: string | null): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 5 && n <= 500 ? n : null;
}

export type MonthGoalProgress = { ratio: number; percent: number; daysLeft: number; perDayKm: number | null; reached: boolean };

/** 이달 목표 진행 — 남은 날(오늘 포함), 남은 거리를 하루에 얼마씩 뛰면 되는지. */
export function monthGoalProgress(goalKm: number, monthMeters: number, todayYmd: string): MonthGoalProgress {
  const [y, m] = todayYmd.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const daysLeft = lastDay - Number(todayYmd.slice(8, 10)) + 1;
  const leftKm = Math.max(0, goalKm - monthMeters / 1000);
  const ratio = Math.min(1, monthMeters / 1000 / goalKm);
  return {
    ratio,
    percent: Math.floor(ratio * 100),
    daysLeft,
    perDayKm: leftKm === 0 ? null : Math.ceil((leftKm / daysLeft) * 10) / 10,
    reached: leftKm === 0,
  };
}

// ── 함께(그룹 오늘 거리) ─────────────────────────────

/** 내 바로 윗 등수까지 남은 거리(m) — 내가 1등이거나 순위에 없으면 null. */
export function gapToNextRank(members: readonly { userId: string; meters: number }[], myUserId: string): { rank: number; meters: number } | null {
  const sorted = [...members].sort((a, b) => b.meters - a.meters);
  const i = sorted.findIndex((m) => m.userId === myUserId);
  if (i <= 0) return null;
  // 같은 거리면 같은 등수 — 나보다 '많이' 뛴 사람 중 가장 가까운 사람.
  let j = i - 1;
  while (j >= 0 && sorted[j].meters === sorted[i].meters) j--;
  if (j < 0) return null;
  return { rank: j + 1, meters: Math.max(1, Math.ceil(sorted[j].meters - sorted[i].meters)) };
}

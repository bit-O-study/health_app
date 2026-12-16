import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  addDays,
  gapToNextRank,
  monthGoalProgress,
  parseMonthGoal,
  runBadges,
  runBests,
  weekStart,
  weekStreak,
  weekSummary,
  type RunLite,
} from "@/features/running/run-app-view";
import { gpsStatusText } from "@/features/running/components/run-home-start";

const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const run = (forDate: string, km: number, paceSec: number | null = 360): RunLite => ({
  forDate,
  distanceM: km * 1000,
  durationSec: paceSec ? Math.round(km * paceSec) : 600,
  paceSecPerKm: paceSec,
});

describe("주 계산 — 월요일 시작", () => {
  it("2026-12-16(수)의 주는 12-14(월)~12-20(일)", () => {
    expect(weekStart("2026-12-16")).toBe("2026-12-14");
    expect(weekStart("2026-12-14")).toBe("2026-12-14");
    expect(weekStart("2026-12-20")).toBe("2026-12-14");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("이번 주 거리·횟수·요일", () => {
    const w = weekSummary([run("2026-12-14", 5), run("2026-12-16", 3), run("2026-12-13", 10)], "2026-12-16");
    expect(w.distanceM).toBe(8000);
    expect(w.sessions).toBe(2);
    expect(w.ranDays).toEqual([true, false, true, false, false, false, false]);
  });
});

describe("개인 최고", () => {
  it("5K 최고는 5km 이상 달린 기록의 평균 페이스로, 최고 페이스는 1km 이상만", () => {
    const b = runBests([run("2026-12-01", 5, 330), run("2026-12-02", 7.3, 340), run("2026-12-03", 0.5, 200), run("2026-12-04", 3, 320)]);
    expect(b.best5kSec).toBe(1650); // 5'30" × 5
    expect(b.longestM).toBe(7300);
    expect(b.bestPaceSecPerKm).toBe(320); // 0.5km 질주(200)는 빼고
  });

  it("기록이 없으면 모두 없음", () => {
    expect(runBests([])).toEqual({ longestM: null, bestPaceSecPerKm: null, best5kSec: null });
    expect(runBests([run("2026-12-01", 4, 300)]).best5kSec).toBeNull();
  });
});

describe("연속 주 — 한 주 2번 이상", () => {
  const rows = [
    run("2026-11-30", 3), run("2026-12-02", 3), // 12-14 의 2주 전 주
    run("2026-12-07", 3), run("2026-12-09", 3), // 지난주
    run("2026-12-15", 3), // 이번 주 1번
  ];
  it("이번 주가 아직 모자라도 지난주까지 이어진 만큼 센다", () => {
    expect(weekStreak(rows, "2026-12-16")).toEqual({ weeks: 2, thisWeekRuns: 1 });
  });
  it("이번 주도 2번 채우면 +1", () => {
    expect(weekStreak([...rows, run("2026-12-16", 3)], "2026-12-16").weeks).toBe(3);
  });
  it("한 주라도 빠지면 거기서 끊긴다", () => {
    expect(weekStreak([run("2026-11-30", 3), run("2026-12-02", 3)], "2026-12-16").weeks).toBe(0);
  });
});

describe("배지", () => {
  it("한 번에 5km·10km·하프, 한 달 100km", () => {
    const got = (rows: RunLite[]) => runBadges(rows).filter((b) => b.got).map((b) => b.id);
    expect(got([run("2026-12-01", 4.9)])).toEqual([]);
    expect(got([run("2026-12-01", 10)])).toEqual(["first-5k", "10k"]);
    expect(got([run("2026-12-01", 21.1)])).toEqual(["first-5k", "10k", "half"]);
    const month = Array.from({ length: 10 }, (_, i) => run(`2026-11-${String(i + 1).padStart(2, "0")}`, 10));
    expect(got(month)).toContain("month-100");
  });
});

describe("이달 목표", () => {
  it("저장 값 검사", () => {
    expect(parseMonthGoal("50")).toBe(50);
    expect(parseMonthGoal("0")).toBeNull();
    expect(parseMonthGoal("abc")).toBeNull();
    expect(parseMonthGoal(null)).toBeNull();
  });
  it("남은 날(오늘 포함)·하루 필요 거리", () => {
    const p = monthGoalProgress(50, 42_600, "2026-12-16");
    expect(p.percent).toBe(85);
    expect(p.daysLeft).toBe(16);
    expect(p.perDayKm).toBe(0.5); // 7.4km / 16일 = 0.46 → 올림 0.5
    expect(monthGoalProgress(50, 51_000, "2026-12-16")).toMatchObject({ reached: true, perDayKm: null, ratio: 1 });
  });
});

describe("함께 — 다음 등수까지", () => {
  const m = (userId: string, meters: number) => ({ userId, meters });
  it("바로 윗 사람까지 남은 거리", () => {
    expect(gapToNextRank([m("a", 7200), m("b", 5000), m("me", 2400)], "me")).toEqual({ rank: 2, meters: 2600 });
  });
  it("1등이거나 순위에 없으면 없음, 동점 위는 건너뛴다", () => {
    expect(gapToNextRank([m("me", 9000), m("b", 5000)], "me")).toBeNull();
    expect(gapToNextRank([m("b", 5000)], "me")).toBeNull();
    expect(gapToNextRank([m("a", 6000), m("b", 3000), m("me", 3000)], "me")).toEqual({ rank: 1, meters: 3000 });
  });
});

describe("달리기 홈 GPS 상태", () => {
  it("15m 안이면 준비됨, 넘으면 기다림", () => {
    expect(gpsStatusText({ state: "ready", accuracyM: 6.4 })).toMatchObject({ title: "GPS 준비됨", tone: "ok" });
    expect(gpsStatusText({ state: "rough", accuracyM: 40 }).tone).toBe("wait");
    expect(gpsStatusText({ state: "denied" }).tone).toBe("bad");
  });
});

describe("화면 연결", () => {
  it("런닝 앱 새 화면 셋과 기록의 개인 최고", () => {
    expect(read("src/app/run/page.tsx")).toContain("<RunHomeStart />");
    expect(read("src/app/run/together/page.tsx")).toContain("getGroupRunLeaderboardAction()");
    expect(read("src/app/run/challenge/page.tsx")).toContain("<MonthGoalCard");
    expect(read("src/app/routine/running-records/page.tsx")).toContain('data-testid="run-bests"');
  });
  it("홈에서 고른 목표는 실외 런닝 화면이 읽는 같은 자리에 남긴다", () => {
    expect(read("src/features/running/components/run-home-start.tsx")).toContain('RUN_GOAL_KEY = "heltch.running.goal"');
    expect(read("src/features/running/outdoor-run.tsx")).toContain('localStorage.getItem("heltch.running.goal")');
  });
});

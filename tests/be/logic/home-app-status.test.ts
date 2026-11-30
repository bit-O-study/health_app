import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { buildAppStatus } from "@/features/home/app-status";

const days = [
  { date: "2026-11-23", minutes: 40 },
  { date: "2026-11-24", minutes: 40 },
  { date: "2026-11-27", minutes: 20 },
  { date: "2026-11-28", minutes: 0 },
  { date: "2026-11-30", minutes: 30 },
  { date: "2026-12-01", minutes: 99 },
];
const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");

describe("홈 메뉴의 오늘 상태", () => {
  it("오늘 운동했으면 시간과 완료", () => {
    const { workout } = buildAppStatus({ days, todayYmd: "2026-11-30", dietLoggedToday: true, dietDaysThisWeek: 1 });
    expect(workout).toEqual({ value: "30분", sub: "오늘 완료 · 최근 7일 4일", done: true });
  });
  it("오늘 기록이 없으면 할 일을 말한다", () => {
    const status = buildAppStatus({ days, todayYmd: "2026-11-29", dietLoggedToday: false, dietDaysThisWeek: 0 });
    expect(status.workout.value).toBe("시작하기");
    expect(status.workout.done).toBe(false);
    expect(status.diet).toEqual({ value: "기록하기", sub: "오늘 기록 전 · 이번 주 0일", done: false });
  });
  it("오늘 뒤의 날짜는 세지 않는다", () => {
    const { workout } = buildAppStatus({ days, todayYmd: "2026-11-24", dietLoggedToday: false, dietDaysThisWeek: 0 });
    expect(workout.sub).toContain("최근 7일 2일");
  });
});

describe("홈 메뉴 모양", () => {
  const grid = read("src/features/launcher/components/app-grid.tsx");
  it("앞의 두 앱은 큰 칸, 편집 중에는 모두 아이콘 격자", () => {
    expect(grid).toContain("apps.slice(0, 2)");
    expect(grid).toContain("(editing ? apps : apps.slice(2))");
  });
  it("큰 칸의 이름은 앱 이름 그대로이고 상태는 설명으로 읽힌다", () => {
    expect(grid).toContain("aria-label={app.label}");
    expect(grid).toContain("aria-describedby={st ? statusId : undefined}");
  });
  it("홈이 상태를 넘긴다", () => {
    const home = read("src/app/home/page.tsx");
    expect(home).toContain("buildAppStatus({");
    expect(home).toContain("<AppGrid status={appStatus}");
  });
});

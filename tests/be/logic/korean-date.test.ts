import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { koreanDate } from "@/lib/format/korean-date";

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");

describe("읽기 쉬운 날짜", () => {
  it("올해는 월·일·요일", () => {
    expect(koreanDate("2026-11-30", "2026-12-01")).toBe("11월 30일 (월)");
  });
  it("지난해는 연도를 붙인다", () => {
    expect(koreanDate("2025-01-05", "2026-11-30")).toBe("2025년 1월 5일 (일)");
  });
  it("날짜 모양이 아니면 그대로", () => {
    expect(koreanDate("—", "2026-11-30")).toBe("—");
  });
});

describe("화면에 원문 날짜를 쓰지 않는다", () => {
  it("식단 기록·영양 분석 목록과 운동 점수", () => {
    expect(read("src/features/diet/section-page.tsx")).toContain("koreanDate(date, today)");
    expect(read("src/app/settings/score/page.tsx")).toContain("koreanDate(s.lastCompletedYmd, seoulYmd())");
  });
  it("운동 화면의 추천 버튼은 반짝이 대신 아령", () => {
    expect(read("src/app/routine/page.tsx")).not.toContain("Sparkles");
  });
});

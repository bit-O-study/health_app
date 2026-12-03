import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { bucketIosSteps, IOS_BACKFILL_DAYS } from "@/features/health/steps-ios";

describe("아이폰 걸음수(Apple 건강)", () => {
  it("일별 집계를 서울 날짜로 묶는다 — UTC 전날 15시 = 서울 자정", () => {
    const byDay = bucketIosSteps([
      { startDate: "2026-12-01T15:00:00.000Z", value: 8123.4 },
      { startDate: "2026-12-02T15:00:00.000Z", value: 4000 },
    ]);
    expect(byDay).toEqual({ "2026-12-02": 8123, "2026-12-03": 4000 });
  });

  it("0·음수·NaN 은 버리고 같은 날은 합친다", () => {
    expect(
      bucketIosSteps([
        { startDate: "2026-12-02T01:00:00.000Z", value: 0 },
        { startDate: "2026-12-02T02:00:00.000Z", value: -5 },
        { startDate: "2026-12-02T03:00:00.000Z", value: Number.NaN },
        { startDate: "2026-12-02T04:00:00.000Z", value: 1000 },
        { startDate: "2026-12-02T05:00:00.000Z", value: 500 },
      ]),
    ).toEqual({ "2026-12-02": 1500 });
    expect(bucketIosSteps([])).toEqual({});
  });

  it("잘못된 날짜 문자열은 건너뛴다", () => {
    expect(bucketIosSteps([{ startDate: "not-a-date", value: 100 }])).toEqual({});
  });

  it("최근 7일을 함께 채운다", () => {
    expect(IOS_BACKFILL_DAYS).toBe(7);
  });

  it("걸음수 화면이 아이폰에서도 같은 흐름을 쓴다(상태·연결 모두 iOS 분기)", () => {
    const src = readFileSync("src/features/health/steps-native.ts", "utf8");
    expect(src).toContain("isIosApp()");
    expect(src).toContain("readIosSteps()");
    expect(src).toContain("connectIosSteps()");
    // 권한창은 버튼을 눌렀을 때만 — 진입 상태 확인에서는 연결 플래그만 본다.
    expect(src).toContain("iosStepsConnected()");
  });
});

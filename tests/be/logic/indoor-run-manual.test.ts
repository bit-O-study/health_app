import { describe, expect, it } from "vitest";
import {
  treadmillError,
  treadmillResult,
} from "@/features/workout-timer/indoor-run-manual";
import { normalizeRunSession } from "@/features/running/run-session";
describe("수동 실내 런닝", () => {
  const input = { speedKmh: 6, incline: 5, minutes: 30 };
  it("경사 5%, 6km/h, 30분 → 3km, 1800초, 걸음 미측정", () => {
    const result = treadmillResult(input, Date.parse("2026-12-21T10:00:00Z"));
    expect(result).toMatchObject({
      distanceM: 3000,
      avgKmh: 6,
      incline: 5,
      runSec: 1800,
      steps: null,
      tracking: "manual",
    });
    expect(result.startedAt).toBe("2026-12-21T09:30:00.000Z");
    expect(normalizeRunSession({ ...result, mode: "indoor" })).toMatchObject({
      ok: true,
      session: {
        distanceM: 3000,
        durationSec: 1800,
        incline: 5,
        avgKmh: 6,
        steps: null,
      },
    });
  });
  it("소수 속도·시간을 초 단위로 환산", () => {
    expect(
      treadmillResult({ ...input, speedKmh: 4.5, minutes: 10.5 })
    ).toMatchObject({ runSec: 630, distanceM: 788, avgKmh: 4.5 });
  });
  for (const invalid of [
    { speedKmh: 0 },
    { speedKmh: NaN },
    { speedKmh: Infinity },
    { minutes: 0 },
    { minutes: 301 },
    { incline: -1 },
    { incline: 16 },
    { incline: 1.5 },
    { minutes: 1440, speedKmh: 30 },
  ]) {
    it(`잘못된 입력 거부 ${JSON.stringify(invalid)}`, () => {
      expect(treadmillError({ ...input, ...invalid })).not.toBeNull();
      expect(() => treadmillResult({ ...input, ...invalid })).toThrow();
    });
  }
});

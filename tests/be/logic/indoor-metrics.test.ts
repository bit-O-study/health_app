import { describe, expect, it } from "vitest";
import { indoorAverageKmh, indoorDistanceDelta, indoorMilestone } from "@/features/running/indoor-metrics";

describe("indoor estimated metrics", () => {
  it("integrates elapsed time instead of assuming each timer callback took one second", () => {
    expect(indoorDistanceDelta(7.2, 1, 1000, 2500, 2500)).toBeCloseTo(3);
    expect(indoorDistanceDelta(7.2, 1, 1000, 1500, 1500)).toBeCloseTo(1);
  });
  it("does not add distance with missing or stale camera input", () => {
    expect(indoorDistanceDelta(10, 1, 3000, 4000, 0)).toBe(0);
    expect(indoorDistanceDelta(10, 1, 3000, 4000, 2999)).toBe(0);
  });
  it("does not bridge a suspended tab or backwards time", () => {
    expect(indoorDistanceDelta(10, 1, 1000, 10000, 10000)).toBe(0);
    expect(indoorDistanceDelta(10, 1, 2000, 1000, 1000)).toBe(0);
  });
  it("rejects invalid numeric input", () => {
    expect(indoorDistanceDelta(Infinity, 1, 1000, 2000, 2000)).toBe(0);
    expect(indoorDistanceDelta(10, NaN, 1000, 2000, 2000)).toBe(0);
  });
  it("uses distance and active time for average rather than the final speed setting", () => {
    expect(indoorAverageKmh(1000, 600)).toBe(6);
    expect(indoorAverageKmh(0, 0)).toBe(0);
  });
  it("advances the next 100m milestone at a boundary", () => {
    expect(indoorMilestone(99)).toEqual({ reached: 0, remaining: 1, progress: .99 });
    expect(indoorMilestone(100)).toEqual({ reached: 100, remaining: 100, progress: 0 });
  });
});

import { describe, expect, it } from "vitest";

import { cardioDoneKcal } from "@/features/routine/burn";
import { estimateConditioningKcal } from "@/features/routine/calories";
import { normalizeRunSession, trustedRunKcal } from "@/features/running/run-session";
import {
  ABANDON_GAP_SEC,
  addRunTime,
  clampSetting,
  EMPTY_TOTALS,
  hiddenGap,
  kmLabel,
  paceLabel,
  parseIndoorCheckpoint,
  parseSetting,
  runResult,
  sceneryForDistance,
  type IndoorCheckpoint,
  type RunSettings,
  type RunTotals,
} from "@/features/workout-timer/indoor-run-session";

const KG = 65;
const ID = "11111111-1111-4111-8111-111111111111";
const START = Date.parse("2026-12-29T10:00:00Z");
/** 화면처럼 잘게 쪼개 쌓는다. */
function run(t: RunTotals, s: RunSettings, sec: number, step = 0.25): RunTotals {
  for (let i = 0; i < sec / step; i++) t = addRunTime(t, s, step, KG);
  return t;
}

describe("런닝머신 — 맞춘 속도 × 실제 흐른 시간", () => {
  it("9km/h 60초 = 150m", () => {
    expect(run(EMPTY_TOTALS, { speedKmh: 9, incline: 0 }, 60).distanceM).toBeCloseTo(150, 6);
  });

  it("속도를 낮춰도 거리·칼로리는 줄지 않는다", () => {
    const fast = run(EMPTY_TOTALS, { speedKmh: 12, incline: 5 }, 600);
    let prev = fast;
    for (let i = 0; i < 100; i++) {
      const next = addRunTime(prev, { speedKmh: 1, incline: 0 }, 1, KG);
      expect(next.distanceM).toBeGreaterThan(prev.distanceM);
      expect(next.kcal).toBeGreaterThan(prev.kcal);
      prev = next;
    }
  });

  it("칼로리는 다른 화면과 같은 규칙(burn.ts)", () => {
    const t = run(EMPTY_TOTALS, { speedKmh: 8, incline: 2 }, 600);
    expect(t.kcal).toBeCloseTo(cardioDoneKcal(KG, { item_id: "running", duration_min: 10, speed: 8, incline: 2 }), 6);
  });

  it("시계가 거꾸로 가거나 값이 이상하면 더하지 않는다", () => {
    const t = run(EMPTY_TOTALS, { speedKmh: 8, incline: 0 }, 10);
    for (const dt of [-5, 0, NaN, Infinity]) expect(addRunTime(t, { speedKmh: 8, incline: 0 }, dt, KG)).toBe(t);
  });

  it("6km/h 평지 10분 + 12km/h 5% 10분 → 3km · 평균 9.0 · 경사 2.5, 런닝 기록 경사는 정수 3", () => {
    const t = run(run(EMPTY_TOTALS, { speedKmh: 6, incline: 0 }, 600), { speedKmh: 12, incline: 5 }, 600);
    const r = runResult(t, START, ID);
    expect(r).toMatchObject({ clientSessionId: ID, runSec: 1200, distanceM: 3000, avgKmh: 9, incline: 2.5 });
    expect(r.startedAt).toBe("2026-12-29T10:00:00.000Z");
    expect(r.endedAt).toBe("2026-12-29T10:20:00.000Z");
    expect(normalizeRunSession({ ...r, mode: "indoor" })).toMatchObject({
      ok: true,
      session: { distanceM: 3000, durationSec: 1200, avgKmh: 9, incline: 3, steps: null },
    });
  });
});

describe("서버가 받는 칼로리", () => {
  const max = estimateConditioningKcal(KG, "running", 20, 20, 15);
  it("그 시간에 낼 수 있는 범위면 화면 값 그대로, 벗어나면 다시 계산(null)", () => {
    const t = run(EMPTY_TOTALS, { speedKmh: 20, incline: 15 }, 1200, 1);
    expect(trustedRunKcal(Math.round(t.kcal), Math.round(max))).toBe(Math.round(t.kcal));
    for (const bad of [max + 1, -1, NaN, Infinity, "300", null, undefined]) expect(trustedRunKcal(bad, max)).toBeNull();
  });
});

describe("표시", () => {
  it("풍경은 1km 마다, 네 곳을 돌면 처음으로", () => {
    expect([0, 999.9, 1000, 2000, 3000, 4000, NaN].map(sceneryForDistance)).toEqual(
      ["sunset", "sunset", "snow", "spring", "night", "sunset", "sunset"],
    );
  });
  it("페이스·거리", () => {
    expect(paceLabel(400)).toBe("6'40\"");
    expect(paceLabel(359.7)).toBe("6'00\"");
    expect(paceLabel(null)).toBe("-");
    expect(kmLabel(999.9)).toBe("0.99");
    expect(kmLabel(1000)).toBe("1.00");
  });
});

describe("속도·경사 입력", () => {
  it("범위 안으로 맞추고 0.1 단위", () => {
    expect(clampSetting("speed", 0)).toBe(1);
    expect(clampSetting("speed", 25)).toBe(20);
    expect(clampSetting("incline", 16)).toBe(15);
    expect(clampSetting("speed", 8.1 + 0.1)).toBe(8.2);
    expect(clampSetting("speed", NaN)).toBe(1);
  });
  it("직접 입력 — 쉼표 허용, 글자·범위 밖은 이유를 알려 준다", () => {
    expect(parseSetting("speed", " 8,5 ")).toEqual({ value: 8.5 });
    expect(parseSetting("incline", "0")).toEqual({ value: 0 });
    for (const bad of ["", "abc", "8.55", "-1", "1e1"]) expect(parseSetting("speed", bad)).toHaveProperty("error");
    expect(parseSetting("speed", "21")).toEqual({ error: "1부터 20까지 넣을 수 있어요" });
  });
});

describe("화면이 꺼져 있던 시간", () => {
  it("1분 미만은 그냥, 1분부터 알리고, 2시간을 넘으면 세지 않는다", () => {
    expect(hiddenGap(59)).toBe("count");
    expect(hiddenGap(60)).toBe("notice");
    expect(hiddenGap(ABANDON_GAP_SEC)).toBe("notice");
    expect(hiddenGap(ABANDON_GAP_SEC + 1)).toBe("abandon");
  });
});

describe("이어하기", () => {
  const good: IndoorCheckpoint = {
    version: 1, rowId: "r1", forDate: "2026-12-29", clientSessionId: ID, startedMs: START,
    totals: { sec: 300, distanceM: 750, kcal: 50, inclineSec: 300 }, settings: { speedKmh: 9, incline: 1 },
  };
  it("같은 운동·같은 날이면 되살린다", () => {
    expect(parseIndoorCheckpoint(JSON.stringify(good), "r1", "2026-12-29")).toEqual({ ...good, gap: null });
  });
  it("'빼기'로 되돌릴 몫도 함께 되살리고, 깨진 몫만 버린다", () => {
    const gap = { sec: 120, distanceM: 300, kcal: 20, inclineSec: 120 };
    const read = (g: unknown) => parseIndoorCheckpoint(JSON.stringify({ ...good, gap: g }), "r1", "2026-12-29");
    expect(read(gap)?.gap).toEqual(gap);
    for (const bad of [{ ...gap, sec: 301 }, { ...gap, kcal: -1 }, { sec: 10 }, "x"]) {
      expect(read(bad)?.totals).toEqual(good.totals);
      expect(read(bad)?.gap).toBeNull();
    }
  });
  it("다른 운동·다른 날·깨진 값은 버린다", () => {
    const s = JSON.stringify(good);
    expect(parseIndoorCheckpoint(s, "r2", "2026-12-29")).toBeNull();
    expect(parseIndoorCheckpoint(s, "r1", "2026-12-30")).toBeNull();
    for (const bad of [null, "", "{", "null", JSON.stringify({ ...good, version: 2 }),
      JSON.stringify({ ...good, totals: { ...good.totals, sec: -1 } }),
      JSON.stringify({ ...good, totals: { ...good.totals, kcal: "x" } })]) {
      expect(parseIndoorCheckpoint(bad, "r1", "2026-12-29")).toBeNull();
    }
  });
});

import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { computeScore } from "@/features/routine/score";
import { seoulYmd } from "@/features/routine/data";
import { REGION_LIST, type Region } from "@/features/routine/score";
import {
  PRIMARY_SHARE,
  rawRegionPoints,
  regionShares,
  roundKeepingSum,
  volumeOfRecord,
  workoutEffectOf,
  type EffectRecord,
} from "@/features/routine/workout-effect";
import { effectFrame, pickView, regionAnchors, timelineOf } from "@/features/workout-effect/frame";
import { WorkoutCompleteEffect } from "@/features/workout-effect/components/workout-complete-effect";
import { posterFileName } from "@/features/workout-effect/poster";

const bench: EffectRecord = { exerciseId: "bench-press", focus: "chest", sets: 4, reps: 10, weightKg: 60, setDetails: null };
const regionsOf = (o: Partial<Record<Region, number>>): Record<Region, number> =>
  Object.fromEntries(REGION_LIST.map((r) => [r, o[r] ?? 0])) as Record<Region, number>;

describe("오늘 운동 부위별 점수", () => {
  it("운동량 ÷ 200 이 점수다 — 60kg×10회×4세트 = 12점", () => {
    expect(volumeOfRecord(bench, 70)).toBe(2400);
    const raw = rawRegionPoints([bench], 70);
    expect(REGION_LIST.reduce((s, r) => s + raw[r], 0)).toBeCloseTo(12, 6);
  });

  it("부위 점수의 합 = 기존 운동 점수(computeScore)에 오늘 더해지는 값", () => {
    const records = [bench, { ...bench, exerciseId: "bench-press", sets: 3, reps: 8, weightKg: 50 }];
    const raw = rawRegionPoints(records, 70);
    const total = REGION_LIST.reduce((s, r) => s + raw[r], 0);
    const today = seoulYmd();
    const score = computeScore(
      records.map((r) => ({ forDate: today, sets: r.sets, reps: r.reps, weightKg: r.weightKg })),
      70,
    ).score;
    // computeScore 의 forDate 는 서울 기준 오늘과 같을 때만 감점이 0 — 같은 날이면 반올림 안에서 같다.
    expect(Math.abs(Math.round(total) - score)).toBeLessThanOrEqual(1);
  });

  it("세트별 기록이 있으면 그걸로 센다(드롭세트), 무게가 없으면 체중으로", () => {
    const drop: EffectRecord = { ...bench, setDetails: [{ reps: 10, weightKg: 60 }, { reps: 10, weightKg: 40 }] };
    expect(volumeOfRecord(drop, 70)).toBe(1000);
    expect(volumeOfRecord({ ...bench, weightKg: null, sets: 3, reps: 10 }, 70)).toBe(2100);
  });

  it("여러 부위를 쓰는 운동은 주 부위 70%, 나머지는 균등", () => {
    const shares = regionShares({ exerciseId: "bench-press", focus: "chest" });
    expect(shares.reduce((s, x) => s + x.share, 0)).toBeCloseTo(1, 6);
    expect(shares[0].share).toBe(shares.length === 1 ? 1 : PRIMARY_SHARE);
  });

  it("운동 id 를 모르면 focus 로 나누고, 둘 다 모르면 센 점수에서 뺀다", () => {
    expect(regionShares({ exerciseId: null, focus: "push" }).map((s) => s.region).sort()).toEqual(["arm", "chest", "shoulder"]);
    expect(regionShares({ exerciseId: null, focus: null })).toEqual([]);
  });

  it("반올림해도 부위 합이 총점과 같다", () => {
    const { regions, total } = roundKeepingSum(regionsOf({ chest: 8.4, shoulder: 2.4, arm: 1.4, core: 0.4 }));
    expect(REGION_LIST.reduce((s, r) => s + regions[r], 0)).toBe(total);
    expect(total).toBe(13);
  });

  it("workoutEffectOf: 운동 수·세트 수·분", () => {
    const data = workoutEffectOf([bench, { ...bench, sets: 3 }], 70, 51.6);
    expect(data.exercises).toBe(2);
    expect(data.sets).toBe(7);
    expect(data.minutes).toBe(52);
    expect(REGION_LIST.reduce((s, r) => s + data.regions[r], 0)).toBe(data.total);
  });
});

const data = { regions: regionsOf({ chest: 13, shoulder: 8, arm: 9, core: 4 }), total: 34 };

describe("연출 시간표와 장면", () => {
  it("점수가 큰 부위부터 점화하고 점수 0인 부위는 켜지 않는다", () => {
    const tl = timelineOf(data.regions);
    expect(tl.order.map((o) => o.region)).toEqual(["chest", "arm", "shoulder", "core"]);
    expect(tl.order[1].at - tl.order[0].at).toBe(350);
    expect(tl.endAt).toBeGreaterThan(tl.climaxAt);
  });

  it("시작 장면은 비어 있고, 끝 장면은 점수가 다 올라 있다", () => {
    const start = effectFrame(0, data, "front");
    expect(start.total).toBe(0);
    expect(start.chips).toHaveLength(0);
    const tl = timelineOf(data.regions);
    const end = effectFrame(tl.endAt, data, "front", tl);
    expect(end.total).toBe(34);
    expect(end.chips.map((c) => c.value).sort((a, b) => a - b)).toEqual([4, 8, 9, 13]);
    expect(end.rows.find((r) => r.region === "chest")?.text).toBe("+13");
    expect(end.rows.find((r) => r.region === "leg")?.text).toBe("—");
    expect(end.polygons.some((p) => p.fill.startsWith("rgba"))).toBe(true);
  });

  it("마지막 코어가 켜진 직후에 전체 섬광이 터진다", () => {
    const tl = timelineOf(data.regions);
    expect(effectFrame(tl.climaxAt, data, "front", tl).flash).toBeGreaterThan(0.4);
    expect(effectFrame(tl.endAt, data, "front", tl).flash).toBe(0);
  });

  it("등을 많이 쓴 날은 뒷면, 아니면 앞면", () => {
    expect(pickView(regionsOf({ back: 20, chest: 3, core: 2 }))).toBe("back");
    expect(pickView(regionsOf({ chest: 13, back: 4 }))).toBe("front");
  });

  it("앞면엔 등이, 뒷면엔 가슴이 없다 — 칩 자리도 없다", () => {
    expect(regionAnchors("front").back).toBeNull();
    expect(regionAnchors("back").chest).toBeNull();
    expect(regionAnchors("front").chest?.centers.length).toBeGreaterThan(0);
  });
});

describe("완료 화면 렌더", () => {
  const info = { ...data, exercises: 5, sets: 18, minutes: 52 };
  it("제목·총점·부위 칸·버튼이 있다", () => {
    const html = renderToStaticMarkup(createElement(WorkoutCompleteEffect, { data: info, onClose: () => {} }));
    expect(html).toContain("오늘 운동 끝!");
    expect(html).toContain("52분 · 운동 5개 · 18세트");
    for (const label of ["가슴", "어깨", "팔", "코어", "등", "다리"]) expect(html).toContain(label);
    expect(html).toContain("이미지 저장");
    expect(html).toContain("확인");
    expect(html).toContain('data-testid="workout-effect"');
  });

  it("이미지 파일 이름은 날짜로 만든다", () => {
    expect(posterFileName("2026-12-02")).toBe("helssu-workout-20261202.jpg");
  });
});

describe("연결", () => {
  const read = (p: string) => readFileSync(p, "utf8");
  it("운동을 끝까지 마치면 연출을 띄운다", () => {
    const src = read("src/features/workout-timer/workout-session-timer.tsx");
    expect(src).toContain("getWorkoutEffectAction(minutes)");
    expect(src).toContain("<WorkoutCompleteEffect");
  });
  it("쓰는 오픈소스는 앱 안에서 고지한다", () => {
    expect(read("src/app/settings/page.tsx")).toContain('"/licenses"');
    expect(read("src/app/licenses/page.tsx")).toContain("Copyright (c) 2020 GV79");
    expect(read("src/features/workout-effect/body-shapes.ts")).toContain("MIT License");
  });
});

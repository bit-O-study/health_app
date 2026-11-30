import { describe, expect, it } from "vitest";

import {
  strengthWeightTotal,
  EMPTY_STRENGTH_RECORDS,
  parseStrengthRecords,
} from "@/features/profile/strength-records";

function form(squat: string, bench = "", deadlift = "", ohp = "", pullUps = "") {
  const data = new FormData();
  data.set("squat_1rm_kg", squat);
  data.set("bench_press_1rm_kg", bench);
  data.set("deadlift_1rm_kg", deadlift);
  data.set("ohp_1rm_kg", ohp);
  data.set("pull_up_reps", pullUps);
  return data;
}

describe("5대 운동 기록", () => {
  it("스쿼트·벤치프레스·데드리프트만 합산하고 OHP와 풀업도 각각 저장한다", () => {
    const partial = parseStrengthRecords(form("120.25", "", "", "", "10"));
    expect(partial).toEqual({ ...EMPTY_STRENGTH_RECORDS, squat_1rm_kg: 120.25, pull_up_reps: 10 });
    expect(strengthWeightTotal(partial!)).toBeNull();

    const full = parseStrengthRecords(form("120.25", "72,75", "150.1", "45.25", "10"));
    expect(full).toEqual({ squat_1rm_kg: 120.25, bench_press_1rm_kg: 72.75, deadlift_1rm_kg: 150.1, ohp_1rm_kg: 45.25, pull_up_reps: 10 });
    expect(strengthWeightTotal(full!)).toBe(343.1);
    expect(strengthWeightTotal({ ...full!, pull_up_reps: null, ohp_1rm_kg: null })).toBe(343.1);
    expect(strengthWeightTotal({ ...full!, deadlift_1rm_kg: null })).toBeNull();
  });

  it("비우면 기록을 지우고 누락된 입력은 거부한다", () => {
    expect(parseStrengthRecords(form(" ", "", ""))).toEqual(EMPTY_STRENGTH_RECORDS);
    expect(parseStrengthRecords(new FormData())).toBeNull();
  });

  it.each(["0", "-1", "1000", "1.234", "1e2", "0x10", "Infinity", "100kg"])(
    "유효하지 않은 중량 %s을 거부한다",
    (value) => expect(parseStrengthRecords(form(value))).toBeNull(),
  );

  it.each(["-1", "1.5", "10,5", "1e2", "1000"])(
    "잘못된 풀업 횟수 %s를 거부한다",
    (value) => expect(parseStrengthRecords(form("", "", "", "", value))).toBeNull(),
  );

  it("저장 가능한 최소값과 최대값을 받아서 소수점 오차 없이 합산한다", () => {
    const records = parseStrengthRecords(form("0.01", ".02", "999.99", "0.03", "0"));
    expect(strengthWeightTotal(records!)).toBe(1000.02);
    expect(records?.pull_up_reps).toBe(0);
  });
});

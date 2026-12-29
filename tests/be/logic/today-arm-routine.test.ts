import { expect, it, vi } from "vitest";
import { restartRoutineFromTodayAction } from "@/features/routine/actions";
import { applyRoutineExerciseDaySync } from "@/features/routine/routine-exercise-writes";

import { addExercisesTodayAction } from "@/features/routine/today-add-actions";
import { addDaysYmd, seoulYmd } from "@/features/routine/data";
import { getPlanForDay } from "@/features/routine/plan";

const { from } = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  getCurrentUser: async () => ({ id: "user" }),
  createSupabaseServerClient: async () => ({ from }),
}));
vi.mock("@/features/routine/routine-exercise-writes", () => ({
  applyRoutineExerciseDaySync: vi.fn(async () => ({ ok: true })),
}));

it("오늘만 변경 후 기준 루틴 복귀 시 팔 묶음은 가슴·등·어깨를 따라간다", async () => {
  const chest = ["chest", "arm"];
  const back = ["back", "arm"];
  const shoulder = ["shoulder", "arm"];
  const rest = ["rest"];
  const baseline = [chest, back, rest, rest, shoulder, ["lower"], rest];
  const current = [shoulder, chest, rest, rest, back, ["lower"], rest];
  const routine = {
    custom_week: current,
    baseline_routine: { splits: 0, variant_id: "custom", custom_week: baseline },
    start_date: "2026-12-14", rest_date: null,
  };
  const rows = [
    { id: "mixed", focus: "arm", day_index: 0 },
    { id: "triceps", focus: "arm", day_index: 1 },
    { id: "curl", focus: "arm", day_index: 4 },
  ];
  from.mockImplementation((table) => ({
    select() { return this; },
    eq() { return table === "routine_exercises" ? { data: rows } : this; },
    update() { return this; },
    delete() { return this; },
    gte() { return { error: null }; },
    maybeSingle() { return { data: { ...routine, updated_at: "revision" }, error: null }; },
  }));
  expect(await restartRoutineFromTodayAction()).toEqual({ ok: true });
  expect(vi.mocked(applyRoutineExerciseDaySync).mock.calls[0][2]).toEqual({
    updates: [
      { id: "mixed", dayIndex: 4 },
      { id: "triceps", dayIndex: 0 },
      { id: "curl", dayIndex: 1 },
    ],
    deleteIds: [],
    insertRows: [],
  });
});

vi.mock("@/features/routine/data-access", () => ({
  getUserRoutine: async () => ({
    startDate: addDaysYmd(seoulYmd(), -1),
    splits: 0, variantId: "custom",
    customWeek: [["chest", "arm"], ["back", "arm"], ["rest"], ["rest"], ["shoulder", "arm"], ["lower"], ["rest"]],
  }),
}));
vi.mock("@/features/profile/data-access", () => ({ getUserProfile: async () => null }));
vi.mock("@/features/routine/plan", () => ({
  getPlanForDayTones: async () => [[], [{ exerciseId: "barbell-curl" }]],
  getPlanForDay: vi.fn(async (day, focus) => focus === "arm" ? [{
    id: "curl", exerciseId: "barbell-curl", equipment: "barbell",
    position: 0, sets: 4, reps: 12, weightKg: 15, setDetails: null,
  }] : []),
}));

it("운동 더하기는 등 날의 팔 운동만 오늘로 복사하고 영구 루틴에는 쓰지 않는다", async () => {
  const insert = vi.fn(() => ({ select: () => ({ data: [] }) }));
  from.mockClear().mockImplementation(() => ({
    data: [], insert,
    select() { return this; },
    eq() { return this; },
    order() { return this; },
    limit() { return this; },
  }));
  const result = await addExercisesTodayAction([{ exerciseId: "bench-press", equipment: "barbell" }]);
  expect(result).toMatchObject({ ok: true, added: 1 });
  expect(getPlanForDay).toHaveBeenCalledWith(1, "arm");
  expect(from.mock.calls.every(([table]) => table === "daily_plan")).toBe(true);
  expect(insert).toHaveBeenCalledTimes(2);
  expect(insert).toHaveBeenNthCalledWith(1, [expect.objectContaining({
    focus: "arm", exercise_id: "barbell-curl", weight_kg: 15,
  })]);
});

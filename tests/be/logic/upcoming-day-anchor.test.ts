import { expect, it, vi } from "vitest";
import { reorderUpcomingSevenDaysAction } from "@/features/routine/actions";
import { addDaysYmd, seoulYmd, type DayBlockId } from "@/features/routine/data";

const { upsert, rpc, getUserRoutine } = vi.hoisted(() => ({
  upsert: vi.fn(), rpc: vi.fn(), getUserRoutine: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/features/routine/data-access", () => ({ getUserRoutine }));
vi.mock("@/lib/supabase/server", () => ({
  getCurrentUser: async () => ({ id: "user" }),
  createSupabaseServerClient: async () => ({
    rpc,
    from: () => ({
      upsert, delete() { return this; }, eq() { return this; }, gte() {},
      select() { return this; },
      data: armRows,
    }),
  }),
}));

const original = [0, 0, 0, 0, 2, 6].map((day_index, i) => ({
  id: String(i), day_index, focus: "arm",
}));
let armRows: typeof original;

it.each([1, 2, 3, 4, 5, 6, 7])("오늘이 %i일차일 때 드래그 왕복으로 시작일과 팔 묶음 보존", async (day) => {
  const offset = day - 1;
  const week: DayBlockId[][] = [
    ["shoulder", "arm"], ["lower"], ["back", "arm"], ["rest"], ["rest"], ["rest"], ["chest", "arm"],
  ];
  armRows = structuredClone(original);
  const startDate = addDaysYmd(seoulYmd(), -14 - offset);
  getUserRoutine.mockResolvedValue({ startDate });
  const saved = { start_date: startDate, custom_week: week };
  upsert.mockImplementation((payload) => {
    Object.assign(saved, payload);
    return { select: () => ({ single: () => ({ data: { updated_at: "revision" } }) }) };
  });
  rpc.mockImplementation((_, args) => {
    expect(args.p_delete_ids).toEqual([]);
    expect(args.p_insert_rows).toEqual([]);
    for (const { id, dayIndex } of args.p_updates) armRows[Number(id)].day_index = dayIndex;
    return { data: "next" };
  });

  const display = week.map((_, i) => (i + offset) % 7);
  for (const reverse of [false, true]) {
    const order = [...display];
    const from = reverse ? 5 : 6;
    order.splice(reverse ? 6 : 5, 0, ...order.splice(from, 1));
    const blocks = order.map((i) => saved.custom_week[i]);
    expect(await reorderUpcomingSevenDaysAction(blocks, order)).toEqual({ ok: true });
    expect(saved.start_date).toBe(startDate);
    expect(display.map((i) => saved.custom_week[i])).toEqual(blocks);
    for (const row of armRows) {
      expect(saved.custom_week[row.day_index]).toEqual(week[original[Number(row.id)].day_index]);
    }
  }
  expect(saved.custom_week).toEqual(week);
  expect(armRows).toEqual(original);
});

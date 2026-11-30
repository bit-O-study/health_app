const BIG_THREE_LIFTS = [
  { key: "squat_1rm_kg", label: "스쿼트", unit: "kg" },
  { key: "bench_press_1rm_kg", label: "벤치프레스", unit: "kg" },
  { key: "deadlift_1rm_kg", label: "데드리프트", unit: "kg" },
] as const;

export const STRENGTH_EXERCISES = [
  ...BIG_THREE_LIFTS,
  { key: "ohp_1rm_kg", label: "OHP", unit: "kg" },
  { key: "pull_up_reps", label: "풀업", unit: "회" },
] as const;

export type StrengthRecords = Record<(typeof STRENGTH_EXERCISES)[number]["key"], number | null>;

export const EMPTY_STRENGTH_RECORDS: StrengthRecords = {
  squat_1rm_kg: null,
  bench_press_1rm_kg: null,
  deadlift_1rm_kg: null,
  ohp_1rm_kg: null,
  pull_up_reps: null,
};

export function parseStrengthRecords(formData: FormData): StrengthRecords | null {
  const records = { ...EMPTY_STRENGTH_RECORDS };
  for (const { key, unit } of STRENGTH_EXERCISES) {
    const value = formData.get(key);
    if (typeof value !== "string") return null;
    const input = value.trim().replace(",", ".");
    if (!input) continue;

    const amount = Number(input);
    if (unit === "회") {
      if (!/^\d+$/.test(input) || amount > 999) return null;
    } else {
      if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(input) || amount < 0.01 || amount > 999.99) {
        return null;
      }
    }
    records[key] = amount;
  }
  return records;
}

export function strengthWeightTotal(records: StrengthRecords): number | null {
  let total = 0;
  for (const { key } of BIG_THREE_LIFTS) {
    const weight = records[key];
    if (weight === null) return null;
    total += weight;
  }
  return Math.round(total * 100) / 100;
}

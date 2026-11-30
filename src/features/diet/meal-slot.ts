/**
 * 식판의 '지금' 칸 고르기 — 순수 모듈.
 * 직접 고른 칸이 먼저다. 아니면 시계가 가리키는 끼니부터 비어 있는 첫 칸.
 */
import { MEALS, type Meal } from "@/features/diet/meal";

export function currentMeal({
  selected,
  hourMeal,
  filled,
}: {
  selected: Meal | null;
  /** 오늘이면 시계가 가리키는 끼니, 지난 날이면 아침. */
  hourMeal: Meal;
  /** 기록이 있거나 '안 먹었어요'인 끼니. */
  filled: (meal: Meal) => boolean;
}): Meal {
  if (selected) return selected;
  const from = Math.max(0, MEALS.indexOf(hourMeal));
  return MEALS.slice(from).find((m) => !filled(m)) ?? MEALS.find((m) => !filled(m)) ?? hourMeal;
}

/** 날짜 띠의 7일 — 고른 날을 가운데 가깝게 두되 오늘을 넘지 않는다. */
export function stripDays(date: string, today: string, shift: (ymd: string, days: number) => string): string[] {
  const later = shift(date, 3);
  const end = later < today ? later : today;
  return Array.from({ length: 7 }, (_, i) => shift(end, i - 6));
}

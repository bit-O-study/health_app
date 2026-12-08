"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Plus } from "lucide-react";

import { MEAL_LABEL, type Meal } from "@/features/diet/meal";
import type { FoodInput } from "@/features/diet/diet-actions";
import {
  copyMealLabel,
  copyMealSummary,
  lastMealOf,
  nowSeoulHHMM,
  quickFoodInput,
  rankQuickFoods,
  roughFoodInput,
  roughKcal,
  ROUGH_CATEGORY,
  ROUGH_LABEL,
  ROUGH_SIZES,
  type RecentFood,
} from "@/features/diet/quick-add";

/**
 * 빠른 기록 — **자주 먹는 것 한 번에 담기**(2026-09-25 식단 UI 리뉴얼).
 *
 * 기록이 안 쌓이는 이유는 의지가 아니라 탭 수였다. 같은 닭가슴살을 매일
 * `추가 → 검색 → 입력 → 고르기 → 양 → 담기` 6단계로 넣게 했으니까.
 * 여기서는 **칩 한 번**이면 끝이고, 어제 먹은 끼니는 통째로 복사한다.
 *
 * 어느 끼니에 담을지는 식판이 정해 준다(시계를 따르고, 칸을 누르면 바뀐다, 2026-11-30).
 */
export function QuickAddBar({
  meal,
  recent,
  today,
  date,
  onAdd,
  onCopy,
}: {
  meal: Meal;
  recent: RecentFood[];
  today: string;
  /** 지금 보고 있는 날짜 — 오늘이 아니면 시간은 안 붙인다(그날 몇 시였는지 모른다). */
  date: string;
  onAdd: (meal: Meal, input: FoodInput) => void;
  onCopy: (meal: Meal, fromYmd: string) => void;
}) {
  const isToday = date === today;
  const [added, setAdded] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const foods = useMemo(
    // 대충 기록은 "자주 먹는 음식"이 아니다 — 아래 전용 버튼이 있다.
    () => rankQuickFoods(recent, { meal, today: date }).filter((f) => f.category !== ROUGH_CATEGORY),
    [recent, meal, date],
  );
  const source = useMemo(() => lastMealOf(recent, meal), [recent, meal]);

  function pick(key: string, input: FoodInput) {
    onAdd(meal, input);
    setAdded(key);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(null), 1200);
  }

  return (
    <section aria-label="빠른 기록" data-testid="quick-add">
      {foods.length === 0 ? (
        <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
          며칠 기록하면 자주 먹는 음식이 여기 모여요 — 그다음부터는 한 번에 담을 수 있어요.
        </p>
      ) : (
        <ul className="-mx-3.5 mt-1 flex gap-1.5 overflow-x-auto px-3.5 pb-1 [&>li]:shrink-0">
          {foods.map((f) => {
            const done = added === f.key;
            return (
              <li key={f.key}>
                <button
                  type="button"
                  data-testid="quick-food"
                  onClick={() =>
                    pick(
                      f.key,
                      quickFoodInput(f, meal, isToday ? nowSeoulHHMM() : null),
                    )
                  }
                  aria-label={`${f.name} ${MEAL_LABEL[meal]}에 담기`}
                  className={`app-press inline-flex h-11 max-w-[16rem] items-center gap-1 rounded-2xl px-3.5 text-xs font-semibold transition ${
                    done
                      ? "bg-brand text-white dark:text-zinc-950"
                      : "bg-zinc-100 text-zinc-700 dark:bg-white/[0.08] dark:text-zinc-200"
                  }`}
                >
                  {done ? (
                    <Check aria-hidden="true" size={13} />
                  ) : (
                    <Plus aria-hidden="true" size={13} className="text-muted" />
                  )}
                  <span className="truncate">{f.name}</span>
                  <span className={done ? "opacity-80" : "text-muted"}>
                    {Math.round(f.kcal)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div role="group" aria-label="대충 기록" className="mt-2 flex items-center gap-1.5">
        <span className="shrink-0 text-xs text-muted">대충</span>
        {ROUGH_SIZES.map((size) => {
          const key = `rough-${size}`;
          const done = added === key;
          return (
            <button
              key={size}
              type="button"
              data-testid={key}
              onClick={() => pick(key, roughFoodInput(meal, size, isToday ? nowSeoulHHMM() : null))}
              aria-label={`${MEAL_LABEL[meal]} ${ROUGH_LABEL[size]} 먹음으로 대충 기록, 약 ${roughKcal(meal, size)}kcal`}
              className={`app-press flex min-h-11 flex-1 flex-col items-center justify-center rounded-2xl text-xs font-semibold transition ${
                done ? "bg-brand text-white dark:text-zinc-950" : "bg-zinc-100 text-zinc-700 dark:bg-white/[0.08] dark:text-zinc-200"
              }`}
            >
              {ROUGH_LABEL[size]}
              <span className={done ? "opacity-80" : "font-normal text-muted"}>약 {roughKcal(meal, size)}</span>
            </button>
          );
        })}
      </div>

      {source ? (
        <button
          type="button"
          data-testid="quick-copy"
          onClick={() => onCopy(meal, source.date)}
          className="app-press mt-2 flex w-full items-center gap-2 rounded-2xl border border-dashed border-zinc-300 px-3 py-2 text-left dark:border-zinc-600"
        >
          <Copy aria-hidden="true" size={14} className="shrink-0 text-muted" />
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-200">
              {copyMealLabel(meal, source.date, date)}
            </span>
            <span className="block truncate text-xs text-muted">
              {copyMealSummary(source.items)}
            </span>
          </span>
        </button>
      ) : null}
    </section>
  );
}

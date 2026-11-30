"use client";

import Link from "next/link";

import { addDaysYmd } from "@/features/routine/data";
import { MEAL_LABEL, MEALS, type Meal } from "@/features/diet/meal";
import { MEAL_ART } from "@/features/diet/components/meal-art";
import { stripDays } from "@/features/diet/meal-slot";

/** 칼로리 막대에서 끼니를 나누는 색 — 그림과 같은 계열. */
const MEAL_BAR: Record<Meal, string> = { breakfast: "#f2b01e", lunch: "#2f6fb0", dinner: "#e0482e", snack: "#4f9d4a" };
/** 식판 칸 너비 — 엇갈려 놓는다. */
const SPAN: Record<Meal, string> = { breakfast: "col-span-2", lunch: "col-span-3", dinner: "col-span-3", snack: "col-span-2" };

/**
 * 7일 날짜 띠.
 * 🔴 어제·내일은 Link + prefetch 다(2026-09-08) — 눌렀을 때 서버를 기다리지 않게. 저장 중에는 막는다.
 */
export function DateStrip({ date, today, hrefFor, pending }: { date: string; today: string; hrefFor: (d: string) => string; pending: boolean }) {
  const prevDay = addDaysYmd(date, -1);
  const nextDay = addDaysYmd(date, 1);
  return (
    <nav aria-label="날짜" className="grid grid-cols-7 gap-1">
      {stripDays(date, today, addDaysYmd).map((d) => (
        <Link
          key={d}
          href={hrefFor(d)}
          prefetch={d === prevDay || d === nextDay ? true : false}
          aria-label={d === prevDay ? "이전 날" : d === nextDay ? "다음 날" : `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일`}
          aria-current={d === date ? "date" : undefined}
          aria-disabled={pending || undefined}
          onClick={(e) => {
            if (pending) e.preventDefault();
          }}
          className={`flex min-h-14 flex-col items-center justify-center rounded-2xl ${d === date ? "bg-brand text-white dark:text-zinc-950" : "text-muted"} ${pending ? "opacity-50" : ""}`}
        >
          <span className="text-xs font-semibold">{d === today ? "오늘" : "일월화수목금토"[new Date(`${d}T00:00:00Z`).getUTCDay()]}</span>
          <span className="text-base font-bold tabular-nums">{Number(d.slice(8))}</span>
        </Link>
      ))}
    </nav>
  );
}

/** 남은 칼로리 한 줄과, 끼니 색으로 쌓이는 막대 하나. */
export function CalorieLine({
  mealKcal,
  totals,
  target,
  detailed = false,
}: {
  mealKcal: Record<Meal, number>;
  totals: { kcal: number; protein: number; carbs: number; fat: number };
  target: { kcal: number; protein: number; carbs: number; fat: number };
  /** 영양 분석 화면에서는 탄단지 막대도 보인다. */
  detailed?: boolean;
}) {
  const left = target.kcal - totals.kcal;
  const base = Math.max(target.kcal, totals.kcal) || 1;
  const macros = [
    ["단백질", totals.protein, target.protein],
    ["탄수화물", totals.carbs, target.carbs],
    ["지방", totals.fat, target.fat],
  ] as const;
  return (
    <section aria-label="섭취 영양 요약" className="px-1">
      <div className="flex items-end justify-between gap-3">
        <p className="tabular-nums">
          <span className={`block text-sm font-semibold ${left < 0 ? "text-danger" : "text-muted"}`}>{left >= 0 ? "더 먹을 수 있어요" : "목표를 넘었어요"}</span>
          <span className={`text-4xl font-bold tracking-tight ${left < 0 ? "text-danger" : ""}`}>{Math.abs(left).toLocaleString()}</span>
          <span className="ml-1 text-base font-semibold text-muted">kcal</span>
        </p>
        <p className="pb-1 text-right text-xs tabular-nums text-muted">
          먹은 {totals.kcal.toLocaleString()}
          <br />
          목표 {target.kcal.toLocaleString()}
        </p>
      </div>
      <div
        role="progressbar"
        aria-label="섭취 칼로리"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={target.kcal > 0 ? Math.min(100, Math.round((totals.kcal / target.kcal) * 100)) : 0}
        aria-valuetext={`${totals.kcal} / ${target.kcal} kcal`}
        className="mt-2 flex h-4 overflow-hidden rounded-full bg-zinc-200 dark:bg-white/10"
      >
        {MEALS.map((m) =>
          mealKcal[m] > 0 ? (
            <span key={m} className="border-r-2 border-white dark:border-black" style={{ width: `${(mealKcal[m] / base) * 100}%`, background: MEAL_BAR[m] }} />
          ) : null,
        )}
      </div>
      <div className="mt-2 flex justify-between gap-2 text-xs tabular-nums text-muted">
        {macros.map(([label, got, goal]) => (
          <div key={label} className={detailed ? "min-w-0 flex-1" : ""}>
            {label} <b className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{got}</b>/{goal}g
            {detailed ? (
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-brand/10">
                <div className="h-full rounded-full bg-brand" style={{ width: `${goal > 0 ? Math.min(100, (got / goal) * 100) : 0}%` }} />
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}

export type TrayMeal = {
  meal: Meal;
  kcal: number;
  names: string;
  photo: string | null;
  recorded: boolean;
  skipped: boolean;
};

/**
 * 식판 — 끼니 네 칸. 적은 칸을 누르면 그 끼니 상세, 빈 칸을 누르면 담을 끼니가 바뀐다.
 */
export function MealTray({ meals, current, onOpen, onSelect }: { meals: TrayMeal[]; current: Meal; onOpen: (meal: Meal) => void; onSelect: (meal: Meal) => void }) {
  return (
    <div data-testid="meal-tray" className="grid grid-cols-5 gap-2 rounded-[32px] bg-zinc-200 p-2.5 shadow-sm dark:bg-zinc-800">
      {meals.map(({ meal, kcal, names, photo, recorded, skipped }) => {
        const now = meal === current;
        return (
          <button
            key={meal}
            type="button"
            aria-label={recorded ? `${MEAL_LABEL[meal]} 게시물 열기` : `${MEAL_LABEL[meal]} 고르기`}
            aria-pressed={recorded ? undefined : now}
            onClick={() => (recorded ? onOpen(meal) : onSelect(meal))}
            className={`${SPAN[meal]} relative flex min-h-36 min-w-0 flex-col items-center justify-center gap-1 rounded-3xl bg-white p-2 shadow-inner dark:bg-zinc-900 ${now ? "ring-2 ring-brand" : ""}`}
          >
            <span className="absolute left-3 top-2.5 text-xs font-bold">{MEAL_LABEL[meal]}</span>
            {now && !recorded && !skipped ? <span className="absolute right-2.5 top-2 rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white dark:text-zinc-950">지금</span> : null}
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt={`${MEAL_LABEL[meal]} 대표사진`} loading="lazy" decoding="async" className="mt-5 h-16 w-full rounded-2xl object-cover" />
            ) : (
              <span className={`mt-4 [&_svg]:h-16 [&_svg]:w-16 ${recorded || now ? "" : "[&_svg]:opacity-30 [&_svg]:grayscale"}`}>{MEAL_ART[meal]}</span>
            )}
            {recorded ? (
              <>
                {kcal > 0 ? (
                  <span className="text-base font-bold tabular-nums">
                    {kcal.toLocaleString()}
                    <span className="ml-0.5 text-xs font-medium text-muted">kcal</span>
                  </span>
                ) : null}
                <span className="block w-full truncate px-1 text-center text-xs text-muted">{names || "사진만 기록됨"}</span>
              </>
            ) : (
              <span className="text-xs font-semibold text-muted">{skipped ? "안 먹었어요" : now ? "아직 비었어요" : "+ 담기"}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

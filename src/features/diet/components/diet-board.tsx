"use client";

import { useLayoutEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { useBackClose } from "@/lib/platform/use-back-close";
import { useRouter } from "next/navigation";
import {
  Brush,
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Images,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { CalorieLine, DateStrip, MealTray } from "@/features/diet/components/diet-tray";
import { MEAL_ART } from "@/features/diet/components/meal-art";
import { currentMeal } from "@/features/diet/meal-slot";
import { mealByHour } from "@/features/diet/quick-add";
import { toggleMealSkipAction } from "@/features/commitments/pledge-actions";
import { addDaysYmd, ymdDisplay } from "@/features/routine/data";
import {
  MEALS,
  MEAL_LABEL,
  wrapIndex,
  clampDietDate,
  type FoodLog,
  type Meal,
} from "@/features/diet/meal";
import {
  addFoodLogAction,
  deleteFoodLogAction,
  deleteMealAction,
  updateFoodLogAction,
  copyMealAction,
  type FoodInput,
} from "@/features/diet/diet-actions";
import {
  addMealPhotoAction,
  clearMealPhotosAction,
  removeMealPhotoAction,
} from "@/features/diet/meal-photo-actions";
import {
  mergeFoodResults,
  FOOD_CATEGORIES,
  type FoodItem,
} from "@/features/diet/food-catalog-types";
import { useFoodSearch } from "@/features/diet/use-food-search";
import { getEggServing, getEggPortion } from "@/features/diet/food-serving";
import { MIN_FOOD_DB_QUERY } from "@/features/diet/food-db";
import { uploadFoodPhoto } from "@/features/diet/upload-photo";
import { DrawingDiaryDialog } from "@/features/diet/components/drawing-diary";
import type { MacroTarget } from "@/features/diet/calorie-target";
import { QuickAddBar } from "@/features/diet/components/quick-add-bar";
import {
  lastMealOf,
  nowSeoulHHMM,
  quickFoodInput,
  rankQuickFoods,
  type RecentFood,
} from "@/features/diet/quick-add";

/**
 * 아직 서버에 없는 줄(낙관적으로 먼저 그린 것)인가.
 *
 * 🔴 담기는 낙관적이라 목록에 먼저 그려지고, 진짜 id 는 인서트 응답이 와야 생긴다.
 * 그 사이에 수정·삭제를 누르면 예전엔 임시 id 로 서버를 불러 **0행이 바뀌고 조용히
 * 사라졌다**(저장한 줄 알았는데 값이 그대로). 담자마자 고치는 건 드문 일이 아니다 —
 * 특히 서버가 느릴 때. 그래서 화면은 절대 안 바뀌는 rowKey 로 줄을 가리키고,
 * 서버를 부르는 순간에 그 rowKey 의 **지금 id** 를 다시 찾는다.
 */
function isPendingId(id: string): boolean {
  return id.startsWith("tmp-") || id.startsWith("cp-");
}

/** 목록 줄의 불변 식별자 — 서버 id 가 바뀌어도 이건 그대로다. */
function keyOf(l: FoodLog): string {
  return l.rowKey ?? l.id;
}

const MEAL_ICON = MEAL_ART;

/** "08:30" → "오전 8:30". */
function fmtClock(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const ampm = h < 12 ? "오전" : "오후";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${ampm} ${h12}:${String(m).padStart(2, "0")}`;
}

/** 끼니(게시물)의 대표 시간 = 담긴 음식 중 가장 이른 먹은 시간. */
function mealTimeOf(items: FoodLog[]): string | null {
  const ts = items.map((i) => i.eatenAt).filter((t): t is string => !!t);
  return ts.length ? ts.slice().sort()[0] : null;
}

export function DietBoard({
  date,
  today,
  logs: initial,
  target,
  mealPhotos,
  recent,
  view,
  footer,
  mealSkips = [],
}: {
  date: string;
  /** 이 날 '안 먹었어요'로 체크한 끼니(다짐 — 기록 누락과 구분). */
  mealSkips?: string[];
  view?: string;
  today: string;
  logs: FoodLog[];
  target: MacroTarget;
  mealPhotos: Record<Meal, string[]>;
  /** 최근 2주 식단 — '자주 먹는 것' 칩과 '그대로 담기' 의 재료. */
  recent: RecentFood[];
  /** 끼니 목록 아래 카드(수분) — 상태를 나누지 않게 밖에서 만든 요소를 그대로 끼운다. */
  footer?: ReactNode;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [logs, setLogs] = useState<FoodLog[]>(initial);
  const [photos, setPhotos] = useState<Record<Meal, string[]>>(mealPhotos);
  const [choosingMeal, setChoosingMeal] = useState(false);
  // 식판에서 담고 있는 끼니. 고르기 전에는 시계를 따른다(첫 렌더에 한 번만 읽는다).
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [hourMeal] = useState<Meal>(() => (date === today ? mealByHour(nowSeoulHHMM()) : "breakfast"));
  const [adding, setAdding] = useState<Meal | null>(null);
  // 그림일기 — 그린 그림은 이 끼니의 식단 사진으로 들어간다.
  const [drawing, setDrawing] = useState<Meal | null>(null);
  const [detail, setDetail] = useState<Meal | null>(null);
  const [skips, setSkips] = useState<string[]>(mealSkips);
  function toggleSkip(meal: Meal, on: boolean) {
    setSkips((s) => (on ? [...s, meal] : s.filter((m) => m !== meal)));
    void toggleMealSkipAction({ forDate: date, meal, on }).then((res) => {
      if (!res.ok) setSkips((s) => (on ? s.filter((m) => m !== meal) : [...s, meal]));
    });
  }
  const [quickError, setQuickError] = useState<string | null>(null);
  // 서버를 부르는 시점의 최신 목록 — 콜백이 가둔 옛 logs 로는 방금 확정된 id 를 못 본다.
  const logsRef = useRef<FoodLog[]>(initial);
  useLayoutEffect(() => {
    logsRef.current = logs;
  }, [logs]);

  /** rowKey → 서버 id. 아직 인서트 중이면 잠깐(최대 3초) 기다렸다 준다. */
  async function serverIdOf(key: string): Promise<string | null> {
    for (let i = 0; i < 30; i += 1) {
      const row = logsRef.current.find((l) => keyOf(l) === key);
      if (!row) return null;
      if (!isPendingId(row.id)) return row.id;
      await new Promise((r) => setTimeout(r, 100));
    }
    return null;
  }

  // 사진 1장 추가(맨 뒤) — 먼저 등록한 게 대표사진.
  function addPhoto(meal: Meal, url: string) {
    setPhotos((p) => ({ ...p, [meal]: [...p[meal], url] }));
    start(async () => {
      const res = await addMealPhotoAction(meal, url, date);
      if (!res.ok)
        setPhotos((p) => ({ ...p, [meal]: p[meal].filter((u) => u !== url) }));
      else router.refresh();
    });
  }

  // 사진 1장 삭제(URL 기준).
  function removePhoto(meal: Meal, url: string) {
    const prev = photos[meal];
    setPhotos((p) => ({ ...p, [meal]: p[meal].filter((u) => u !== url) }));
    start(async () => {
      const res = await removeMealPhotoAction(meal, url, date);
      if (!res.ok) setPhotos((p) => ({ ...p, [meal]: prev }));
      else router.refresh();
    });
  }

  const totals = useMemo(() => {
    let kcal = 0,
      protein = 0,
      carbs = 0,
      fat = 0;
    for (const l of logs) {
      kcal += l.kcal;
      protein += l.protein ?? 0;
      carbs += l.carbs ?? 0;
      fat += l.fat ?? 0;
    }
    return {
      kcal: Math.round(kcal),
      protein: Math.round(protein),
      carbs: Math.round(carbs),
      fat: Math.round(fat),
    };
  }, [logs]);

  const { label } = ymdDisplay(date);
  const isToday = date === today;
  const [datePicker, setDatePicker] = useState(false);

  /** 날짜 → 그 날 식단 주소. 오늘은 쿼리 없이 `/diet`(주소가 하루 지나도 안 낡는다). */
  const dietHref = (d: string) => (d === today ? "/diet" : `/diet?d=${d}`);

  /** 특정 날짜(과거)로 이동 — 날짜 선택 팝업에서 호출. 미래는 오늘로 클램프. */
  function goToDate(ymd: string) {
    if (pending) return;
    const d = clampDietDate(ymd, today);
    if (!d) return;
    setDatePicker(false);
    start(() => router.push(d === today ? "/diet" : `/diet?d=${d}`));
  }

  function addFood(meal: Meal, input: FoodInput) {
    if (pending) return;
    const tempId = `tmp-${Date.now()}-${Math.round(logs.length)}`;
    const optimistic: FoodLog = {
      id: tempId,
      rowKey: tempId, // 인서트 후 id 가 실제값으로 바뀌어도 목록 key 는 고정(재마운트 방지)
      meal,
      position: 1_000_000,
      name: input.name,
      kcal: input.kcal,
      protein: input.protein,
      carbs: input.carbs,
      fat: input.fat,
      amount: input.amount,
      category: input.category ?? null,
      photoUrl: input.photoUrl ?? null,
      eatenAt: input.eatenAt ?? null,
    };
    setLogs((prev) => [...prev, optimistic]);
    start(async () => {
      const res = await addFoodLogAction(input, date);
      if (res.ok && res.id) {
        setLogs((prev) =>
          prev.map((l) => (l.id === tempId ? { ...l, id: res.id! } : l)),
        );
      } else if (!res.ok) {
        setLogs((prev) => prev.filter((l) => l.id !== tempId));
      }
      // router.refresh() 를 부르지 않는다: 낙관적 목록이 이미 최신이고 서버 액션이
      // revalidatePath 로 캐시를 무효화한다. refresh 하면 서버가 준 같은 항목이 낙관적
      // 항목과 잠깐 겹쳐 "2개로 보였다가 탭 이동하면 사라지는" 중복 표시가 났다.
    });
  }

  /**
   * 지난 끼니를 그대로 오늘로 — 빠른 기록의 '그대로 담기'.
   *
   * 여러 줄이 한 번에 들어오지만 `addFood` 와 같은 방식으로 **낙관적으로** 먼저 그린다.
   * (여기서 router.refresh() 를 부르면 서버가 준 같은 항목이 낙관적 항목과 겹쳐
   *  잠깐 두 배로 보인다 — addFood 주석의 그 버그와 같은 것.)
   */
  function copyMeal(meal: Meal, fromYmd: string) {
    const src = lastMealOf(recent, meal);
    if (!src || src.date !== fromYmd) return;
    setQuickError(null);
    const stamp = Date.now();
    const temp: FoodLog[] = src.items.map((it, i) => {
      const tempId = `cp-${stamp}-${i}`;
      return {
        id: tempId,
        rowKey: tempId,
        meal,
        position: 1_000_000 + i,
        name: it.name,
        kcal: it.kcal,
        protein: it.protein,
        carbs: it.carbs,
        fat: it.fat,
        amount: it.amount,
        category: it.category,
        photoUrl: null,
        eatenAt: it.eatenAt,
      };
    });
    setLogs((prev) => [...prev, ...temp]);
    start(async () => {
      const res = await copyMealAction(meal, fromYmd, date);
      if (!res.ok) {
        setLogs((prev) => prev.filter((l) => !temp.some((t) => t.id === l.id)));
        setQuickError(res.error);
        return;
      }
      // 임시 id → 실제 id (여기서 안 바꾸면 방금 담은 줄을 지울 수 없다).
      setLogs((prev) =>
        prev.map((l) => {
          const at = temp.findIndex((t) => t.id === l.id);
          return at >= 0 && res.ids[at] ? { ...l, id: res.ids[at] } : l;
        }),
      );
    });
  }

  function removeFood(key: string) {
    const prev = logs;
    setLogs((cur) => cur.filter((l) => keyOf(l) !== key));
    start(async () => {
      const id = await serverIdOf(key);
      if (!id) {
        setLogs(prev);
        setQuickError("아직 저장 중이에요. 잠시 뒤 다시 해주세요.");
        return;
      }
      const res = await deleteFoodLogAction(id);
      if (!res.ok) setLogs(prev);
      else router.refresh();
    });
  }

  // 주의: 예전 `if (pending) return`을 붙이지 말 것. 담기의 router.refresh()가 pending을
  // 붙잡는 동안 수정/삭제 클릭이 조용히 무시돼(느린 기기에서 자주) 저장이 사라졌다.
  // 수정·삭제는 낙관적 롤백이 있어 중복 실행돼도 안전하다.
  function editFood(key: string, patch: Partial<Omit<FoodInput, "meal">>) {
    const prev = logs;
    setLogs((cur) =>
      cur.map((l) =>
        keyOf(l) === key
          ? {
              ...l,
              ...(patch.name !== undefined ? { name: patch.name } : {}),
              ...(patch.kcal !== undefined ? { kcal: patch.kcal } : {}),
              ...(patch.protein !== undefined ? { protein: patch.protein } : {}),
              ...(patch.carbs !== undefined ? { carbs: patch.carbs } : {}),
              ...(patch.fat !== undefined ? { fat: patch.fat } : {}),
              ...(patch.amount !== undefined ? { amount: patch.amount } : {}),
              ...(patch.category !== undefined ? { category: patch.category } : {}),
              ...(patch.eatenAt !== undefined ? { eatenAt: patch.eatenAt } : {}),
            }
          : l,
      ),
    );
    start(async () => {
      const id = await serverIdOf(key);
      if (!id) {
        setLogs(prev);
        setQuickError("아직 저장 중이에요. 잠시 뒤 다시 해주세요.");
        return;
      }
      const res = await updateFoodLogAction(id, patch);
      if (!res.ok) setLogs(prev);
      else router.refresh();
    });
  }

  // 게시물(끼니)의 먹은 시간 변경 — 그 끼니의 모든 음식에 동일 적용.
  function setMealTime(meal: Meal, hhmm: string) {
    const time = hhmm || null;
    const keys = logs.filter((l) => l.meal === meal).map(keyOf);
    const prev = logs;
    setLogs((cur) =>
      cur.map((l) => (l.meal === meal ? { ...l, eatenAt: time } : l)),
    );
    start(async () => {
      const ids = (await Promise.all(keys.map(serverIdOf))).filter(
        (id): id is string => id !== null,
      );
      if (ids.length !== keys.length) {
        setLogs(prev);
        setQuickError("아직 저장 중이에요. 잠시 뒤 다시 해주세요.");
        return;
      }
      const results = await Promise.all(
        ids.map((id) => updateFoodLogAction(id, { eatenAt: time })),
      );
      if (results.some((r) => !r.ok)) setLogs(prev);
      else router.refresh();
    });
  }

  // 게시물(끼니) 통째 삭제 — 그 끼니의 모든 음식 + 사진 제거.
  function deleteMeal(meal: Meal) {
    const prevLogs = logs;
    const prevPhotos = photos[meal];
    const keys = logs.filter((l) => l.meal === meal).map(keyOf);
    setLogs((cur) => cur.filter((l) => l.meal !== meal));
    setPhotos((p) => ({ ...p, [meal]: [] }));
    setDetail(null);
    start(async () => {
      // 아직 인서트 중인 줄이 있으면 그게 끝난 뒤에 지운다 — 먼저 지우면 뒤늦게
      // 도착한 인서트가 살아남아 '지웠는데 다시 생기는' 줄이 된다.
      await Promise.all(keys.map(serverIdOf));
      const res = await deleteMealAction(meal, date);
      if (prevPhotos.length) await clearMealPhotosAction(meal, date);
      if (!res.ok) {
        setLogs(prevLogs);
        setPhotos((p) => ({ ...p, [meal]: prevPhotos }));
      } else {
        router.refresh();
      }
    });
  }

  const recorded = (meal: Meal) => logs.some((l) => l.meal === meal) || photos[meal].length > 0;
  const mealKcal = Object.fromEntries(
    MEALS.map((meal) => [meal, Math.round(logs.filter((l) => l.meal === meal).reduce((sum, l) => sum + l.kcal, 0))]),
  ) as Record<Meal, number>;
  const active = currentMeal({ selected: selectedMeal, hourMeal, filled: (m) => recorded(m) || skips.includes(m) });

  return (
    <>
    {/* 날짜 이동은 큰 제목 줄 오른쪽 — 따로 한 줄을 쓰지 않는다(2026-09-16 촘촘하게, 캘린더와 같은 자리). */}
    <PageHeader branded title="식단">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setDatePicker(true)}
            onDoubleClick={() => setDatePicker(true)}
            aria-label="날짜 선택 — 과거 식단 등록·수정"
            className="relative after:absolute after:-inset-y-2 after:-inset-x-0 after:content-[''] flex min-w-[4.5rem] items-center justify-center gap-1 rounded-full px-2 py-1 text-sm font-bold text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Calendar aria-hidden="true" size={13} className="text-muted" />
            {isToday ? "오늘" : label}
          </button>
        </div>
    </PageHeader>
    <main className="app-container space-y-3">

      {(view === "search" || view === "photos") && <section className="app-card space-y-3 p-4" aria-label={view === "search" ? "음식검색" : "사진기록"}>
        <h2 className="font-bold">{view === "search" ? "어느 끼니에 추가할까요?" : "끼니별 사진 기록"}</h2>
        <p className="text-sm text-zinc-500">{view === "search" ? "끼니를 선택하면 음식 검색과 직접 입력을 할 수 있어요." : "사진을 올릴 끼니를 선택하세요. 기존 식단과 함께 저장됩니다."}</p>
        {MEALS.map(meal => view === "search" ? <button key={meal} type="button" onClick={() => setAdding(meal)} className="mr-2 rounded-xl border border-brand/40 px-4 py-3 text-sm font-semibold text-brand">{MEAL_LABEL[meal]} 음식 찾기</button> : <MultiPhotoPicker key={meal} photos={photos[meal]} isToday={isToday} label={MEAL_LABEL[meal] + " 사진"} onAdd={url => addPhoto(meal, url)} onRemove={url => removePhoto(meal, url)} />)}
      </section>}
      {view === "nutrition" && <h2 className="text-lg font-bold">하루 영양 현황</h2>}
      <DateStrip date={date} today={today} hrefFor={dietHref} pending={pending} />
      <CalorieLine mealKcal={mealKcal} totals={totals} target={target} detailed={view === "nutrition"} />

      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="text-sm font-bold">오늘 식판</h2>
        <button type="button" aria-expanded={choosingMeal} aria-controls="meal-record-picker" onClick={() => setChoosingMeal(value => !value)} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand">
          <Plus size={16} aria-hidden="true" />음식 기록하기
        </button>
      </div>
      {choosingMeal ? <div id="meal-record-picker" role="group" aria-label="기록할 끼니" className="app-card grid grid-cols-4 gap-2 p-3">
        {MEALS.map(meal => <button key={meal} type="button" onClick={() => { setChoosingMeal(false); setSelectedMeal(meal); setAdding(meal); }} className="flex min-h-16 flex-col items-center justify-center gap-2 rounded-xl bg-brand-soft p-2 text-sm font-semibold text-brand">
          <span className="text-2xl">{MEAL_ICON[meal]}</span>{MEAL_LABEL[meal]}
        </button>)}
      </div> : null}

      <MealTray
        current={active}
        onOpen={setDetail}
        onSelect={setSelectedMeal}
        meals={MEALS.map((meal) => {
          const items = logs.filter((l) => l.meal === meal);
          return {
            meal,
            kcal: mealKcal[meal],
            names: items.map((l) => l.name).join(", "),
            photo: photos[meal][0] ?? null,
            recorded: recorded(meal),
            skipped: skips.includes(meal),
          };
        })}
      />

      <section aria-label={`${MEAL_LABEL[active]} 담기`} className="app-card !rounded-3xl p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold">{MEAL_LABEL[active]}에 담기</h2>
          {recorded(active) ? null : (
            <button type="button" aria-pressed={skips.includes(active)} data-testid={`meal-skip-${active}`} onClick={() => { setSelectedMeal(active); toggleSkip(active, !skips.includes(active)); }} className="min-h-9 text-xs font-semibold text-muted underline underline-offset-2">
              {skips.includes(active) ? "안 먹었어요 ✓ · 되돌리기" : "안 먹었어요"}
            </button>
          )}
        </div>
        <QuickAddBar
          key={active}
          meal={active}
          recent={recent}
          today={today}
          date={date}
          onAdd={(meal, input) => { setSelectedMeal(meal); addFood(meal, input); }}
          onCopy={(meal, from) => { setSelectedMeal(meal); copyMeal(meal, from); }}
        />
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <button type="button" onClick={() => { setSelectedMeal(active); setAdding(active); }} className="flex min-h-12 items-center justify-center gap-1.5 rounded-2xl bg-brand text-sm font-semibold text-white dark:text-zinc-950">
            <Plus size={16} aria-hidden="true" />음식 검색해서 담기
          </button>
          <button type="button" data-testid="open-drawing" onClick={() => { setSelectedMeal(active); setDrawing(active); }} className="flex min-h-12 items-center justify-center gap-1.5 rounded-2xl bg-brand-soft px-4 text-sm font-semibold text-brand">
            <Brush size={16} aria-hidden="true" />그림일기
          </button>
        </div>
      </section>
      {quickError ? (
        <p className="text-xs text-danger" role="alert">
          {quickError}
        </p>
      ) : null}

      {detail ? (
        <MealDetailDialog
          meal={detail}
          items={logs.filter((l) => l.meal === detail)}
          photos={photos[detail]}
          isToday={isToday}
          onAddPhoto={(url) => addPhoto(detail, url)}
          onRemovePhoto={(url) => removePhoto(detail, url)}
          onDraw={() => setDrawing(detail)}
          onSetTime={(hhmm) => setMealTime(detail, hhmm)}
          onClose={() => setDetail(null)}
          onAdd={() => setAdding(detail)}
          onUpdate={editFood}
          onDelete={removeFood}
          onDeleteMeal={() => deleteMeal(detail)}
        />
      ) : null}

      {adding ? (
        <AddFoodDialog
          meal={adding}
          items={logs.filter((l) => l.meal === adding)}
          photos={photos[adding]}
          recent={recent}
          date={date}
          isToday={isToday}
          onAddPhoto={(url) => addPhoto(adding, url)}
          onRemovePhoto={(url) => removePhoto(adding, url)}
          onDraw={() => setDrawing(adding)}
          onClose={() => setAdding(null)}
          onMealChange={(m) => { setSelectedMeal(m); setAdding(m); }}
          onAdd={(input) => addFood(adding, input)}
        />
      ) : null}

      {drawing ? (
        <DrawingDiaryDialog
          date={date}
          initialMeal={drawing}
          onSave={(meal, url) => { setSelectedMeal(meal); addPhoto(meal, url); }}
          onClose={() => setDrawing(null)}
        />
      ) : null}

      {datePicker ? (
        <DatePickerDialog
          date={date}
          today={today}
          onPick={goToDate}
          onClose={() => setDatePicker(false)}
        />
      ) : null}
      {footer}
    </main>
    </>
  );
}

/** 날짜 선택 팝업 — 과거 식단 등록·수정을 위해 임의 날짜로 이동. 미래는 못 고른다. */
function DatePickerDialog({
  date,
  today,
  onPick,
  onClose,
}: {
  date: string;
  today: string;
  onPick: (ymd: string) => void;
  onClose: () => void;
}) {
  useBackClose(true, onClose);
  const quick: Array<{ label: string; ymd: string }> = [
    { label: "오늘", ymd: today },
    { label: "어제", ymd: addDaysYmd(today, -1) },
    { label: "그저께", ymd: addDaysYmd(today, -2) },
    { label: "3일 전", ymd: addDaysYmd(today, -3) },
    { label: "일주일 전", ymd: addDaysYmd(today, -7) },
  ];
  return (
    <div
      className="fixed inset-0 z-50 m-0 flex items-end justify-center bg-black/50 sm:items-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-t-3xl bg-white p-5 pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)] dark:bg-zinc-900 sm:rounded-3xl sm:pb-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-1 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-base font-bold">
            <Calendar size={18} className="text-brand" /> 날짜 선택
          </h2>
          <button type="button" onClick={onClose} aria-label="닫기" className="rounded-full p-1 text-muted">
            <X size={20} />
          </button>
        </div>
        <p className="mb-3 text-xs text-zinc-500 dark:text-zinc-400">
          과거 날짜를 골라 그날의 식단을 등록·수정할 수 있어요.
        </p>

        {/* 달력에서 날짜 선택(미래 불가) */}
        <label className="block text-xs font-bold text-zinc-500">날짜</label>
        <input
          type="date"
          value={date}
          max={today}
          onChange={(e) => {
            if (e.target.value) onPick(e.target.value);
          }}
          className="mt-1 h-12 w-full rounded-2xl border border-zinc-200 bg-white px-3 text-base outline-none focus:border-brand/40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
        />

        {/* 빠른 선택 */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {quick.map((q) => (
            <button
              key={q.ymd}
              type="button"
              onClick={() => onPick(q.ymd)}
              className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                date === q.ymd
                  ? "border-brand/40 bg-brand-soft text-brand"
                  : "border-zinc-200 text-zinc-500 dark:border-zinc-700"
              }`}
            >
              {q.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function MacroChip({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white px-2 py-2 text-center dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-xs font-bold text-muted">{label}</p>
      <p className="text-sm font-bold tabular-nums" style={{ color }}>
        {Math.round(value)}g
      </p>
    </div>
  );
}

/** 사진이 없을 때 보여줄 기본 이미지 — 끼니 이모지 + 은은한 그라데이션. */
function DefaultMealPhoto({
  meal,
  className = "",
}: {
  meal: Meal;
  className?: string;
}) {
  return (
    <div
      aria-label={`${MEAL_LABEL[meal]} 기본 사진`}
      className={`flex flex-col items-center justify-center gap-1 bg-zinc-100 dark:bg-zinc-800 ${className}`}
    >
      <span className="text-5xl opacity-70" aria-hidden="true">
        {MEAL_ICON[meal]}
      </span>
      <span className="text-xs font-semibold text-muted">사진 없음</span>
    </div>
  );
}

/** 게시물 상세 — 끼니 전체를 보고 ‘…’ 메뉴로 수정/삭제. */
function MealDetailDialog({
  meal,
  items,
  photos,
  isToday,
  onAddPhoto,
  onRemovePhoto,
  onDraw,
  onSetTime,
  onClose,
  onAdd,
  onUpdate,
  onDelete,
  onDeleteMeal,
}: {
  meal: Meal;
  items: FoodLog[];
  photos: string[];
  isToday: boolean;
  onAddPhoto: (url: string) => void;
  onRemovePhoto: (url: string) => void;
  onDraw: () => void;
  onSetTime: (hhmm: string) => void;
  onClose: () => void;
  onAdd: () => void;
  /** 넘기는 건 서버 id 가 아니라 **목록 줄 식별자(rowKey)** 다 — 위 isPendingId 주석 참고. */
  onUpdate: (key: string, patch: Partial<Omit<FoodInput, "meal">>) => void;
  onDelete: (key: string) => void;
  onDeleteMeal: () => void;
}) {
  useBackClose(true, onClose);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [editKey, setEditKey] = useState<string | null>(null);
  const [photoIdx, setPhotoIdx] = useState(0);
  const sub = Math.round(items.reduce((s, i) => s + i.kcal, 0));
  const time = mealTimeOf(items);
  const totals = items.reduce(
    (a, i) => ({
      kcal: a.kcal + i.kcal,
      protein: a.protein + (i.protein ?? 0),
      carbs: a.carbs + (i.carbs ?? 0),
      fat: a.fat + (i.fat ?? 0),
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );

  return (
    <div className="fixed inset-0 z-[70] m-0 flex flex-col bg-zinc-50 dark:bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-200 px-2 pb-2 pt-[max(env(safe-area-inset-top),0.75rem)] dark:border-zinc-800">
        <button
          type="button"
          aria-label="닫기"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-600 transition hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <ChevronLeft aria-hidden="true" size={20} />
        </button>
        <span className="flex items-center gap-1.5 text-base font-bold text-zinc-900 dark:text-zinc-100">
          <span aria-hidden="true">{MEAL_ICON[meal]}</span>
          {MEAL_LABEL[meal]}
          {sub > 0 ? (
            <span className="ml-1 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand">
              {sub} kcal
            </span>
          ) : null}
        </span>
        <div className="relative">
          <button
            type="button"
            aria-label="더보기"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-600 transition hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <MoreHorizontal aria-hidden="true" size={20} />
          </button>
          {menuOpen ? (
            <div className="absolute right-0 top-10 z-10 w-32 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setEditing(true);
                }}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <Pencil aria-hidden="true" size={15} />
                수정
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setConfirmDel(true);
                }}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <Trash2 aria-hidden="true" size={15} />
                삭제
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {confirmDel ? (
        <div className="flex items-center justify-between gap-3 border-b border-red-200 bg-red-50 px-4 py-2.5 dark:border-red-900/50 dark:bg-red-950/30">
          <span className="text-sm font-semibold text-red-700 dark:text-red-300">
            이 {MEAL_LABEL[meal]} 기록을 삭제할까요?
          </span>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => setConfirmDel(false)}
              className="relative h-8 after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] rounded-md px-3 text-sm font-semibold text-zinc-600 dark:text-zinc-300"
            >
              취소
            </button>
            <button
              type="button"
              aria-label="삭제 확인"
              onClick={onDeleteMeal}
              className="relative h-8 after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] rounded-md bg-red-600 px-3 text-sm font-bold text-white transition hover:bg-red-500"
            >
              삭제
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {editing ? (
          <>
            <MultiPhotoPicker
              photos={photos}
              onAdd={onAddPhoto}
              onRemove={onRemovePhoto}
              onDraw={onDraw}
              isToday={isToday}
              label={`${MEAL_LABEL[meal]} 사진 (먼저 등록한 게 대표)`}
            />
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-zinc-500">
                먹은 시간
              </span>
              <input
                type="time"
                value={time ?? ""}
                onChange={(e) => onSetTime(e.target.value)}
                className="h-11 w-40 rounded-xl border border-zinc-300 bg-white px-3 text-base outline-none focus:border-brand/40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </label>
          </>
        ) : (
          <>
            {/* 사진 캐러셀 — 없으면 기본사진. 여러 장이면 < > 로 넘김. */}
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-800">
              {photos.length > 0 ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photos[wrapIndex(photoIdx, photos.length)]}
                  alt={`${MEAL_LABEL[meal]} 사진`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              ) : (
                <DefaultMealPhoto meal={meal} className="h-full w-full" />
              )}
              {photos.length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="이전 사진"
                    onClick={() => setPhotoIdx((i) => i - 1)}
                    className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white transition hover:bg-black/65"
                  >
                    <ChevronLeft aria-hidden="true" size={20} />
                  </button>
                  <button
                    type="button"
                    aria-label="다음 사진"
                    onClick={() => setPhotoIdx((i) => i + 1)}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white transition hover:bg-black/65"
                  >
                    <ChevronRight aria-hidden="true" size={20} />
                  </button>
                  <span className="absolute right-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-xs font-bold text-white">
                    {wrapIndex(photoIdx, photos.length) + 1}/{photos.length}
                  </span>
                  <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1">
                    {photos.map((u, i) => (
                      <span
                        key={u}
                        className={`h-1.5 w-1.5 rounded-full ${
                          i === wrapIndex(photoIdx, photos.length)
                            ? "bg-white"
                            : "bg-white/50"
                        }`}
                      />
                    ))}
                  </div>
                </>
              ) : null}
            </div>
            <div className="flex items-center justify-between app-card px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl" aria-hidden="true">
                  {MEAL_ICON[meal]}
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    {MEAL_LABEL[meal]}
                  </p>
                  <p className="text-xs text-muted">
                    {time ? fmtClock(time) : "시간 미입력"}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xl font-bold tabular-nums text-brand">
                  {Math.round(totals.kcal)}
                </p>
                <p className="text-xs font-semibold text-muted">kcal</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <MacroChip label="단백질" value={totals.protein} color="var(--foreground)" />
              <MacroChip label="탄수화물" value={totals.carbs} color="var(--foreground)" />
              <MacroChip label="지방" value={totals.fat} color="var(--foreground)" />
            </div>
          </>
        )}

        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-zinc-400 dark:text-zinc-500">
            아직 담은 음식이 없어요
          </p>
        ) : (
          <ul className="space-y-2">
            {items.map((it) =>
              editing && editKey === (it.rowKey ?? it.id) ? (
                <li key={it.rowKey ?? it.id}>
                  <EditFoodForm
                    item={it}
                    onCancel={() => setEditKey(null)}
                    onSave={(patch) => {
                      onUpdate(it.rowKey ?? it.id, patch);
                      setEditKey(null);
                    }}
                    onDelete={() => {
                      onDelete(it.rowKey ?? it.id);
                      setEditKey(null);
                    }}
                  />
                </li>
              ) : (
                <li key={it.rowKey ?? it.id}>
                  <button
                    type="button"
                    disabled={!editing}
                    aria-label={editing ? `${it.name} 수정` : undefined}
                    onClick={editing ? () => setEditKey(it.rowKey ?? it.id) : undefined}
                    className="flex w-full items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-left dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-zinc-800 dark:text-zinc-100">
                        {it.name}
                        {it.category ? (
                          <span className="ml-1.5 rounded bg-zinc-100 px-1 py-0.5 text-xs font-semibold text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                            {it.category}
                          </span>
                        ) : null}
                        {it.amount ? (
                          <span className="ml-1.5 text-xs font-normal text-muted">
                            {it.amount}
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {Math.round(it.kcal)}kcal
                        {it.protein != null ? ` · 단 ${Math.round(it.protein)}` : ""}
                        {it.carbs != null ? ` · 탄 ${Math.round(it.carbs)}` : ""}
                        {it.fat != null ? ` · 지 ${Math.round(it.fat)}` : ""}
                      </p>
                    </div>
                    {editing ? (
                      <Pencil
                        aria-hidden="true"
                        size={15}
                        className="shrink-0 text-muted"
                      />
                    ) : null}
                  </button>
                </li>
              ),
            )}
          </ul>
        )}

        {editing ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={onAdd}
              className="flex h-12 w-full items-center justify-center gap-1.5 rounded-xl border border-brand/40 bg-brand-soft text-sm font-bold text-brand transition hover:bg-brand-soft"
            >
              <Plus aria-hidden="true" size={16} />
              음식 추가
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setEditKey(null);
              }}
              className="h-11 w-full rounded-xl bg-zinc-900 text-sm font-bold text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900"
            >
              완료
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** 게시물 상세의 음식 1건 인라인 수정 폼 + 삭제. */
function EditFoodForm({
  item,
  onSave,
  onDelete,
  onCancel,
}: {
  item: FoodLog;
  onSave: (patch: Partial<Omit<FoodInput, "meal">>) => void;
  onDelete: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(item.name);
  const [category, setCategory] = useState(item.category ?? "");
  const [kcal, setKcal] = useState(String(Math.round(item.kcal)));
  const [protein, setProtein] = useState(
    item.protein != null ? String(item.protein) : "",
  );
  const [carbs, setCarbs] = useState(item.carbs != null ? String(item.carbs) : "");
  const [fat, setFat] = useState(item.fat != null ? String(item.fat) : "");
  const [amount, setAmount] = useState(item.amount ?? "");
  const numOrNull = (s: string) => (s.trim() === "" ? null : Number(s));
  const valid = name.trim() !== "" && kcal.trim() !== "" && Number(kcal) >= 0;
  const field =
    "h-11 w-full rounded-xl border border-zinc-300 bg-white px-3 text-base outline-none focus:border-brand/40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";
  return (
    <div className="space-y-3 rounded-xl border border-brand/40 bg-white p-3 dark:bg-zinc-900">
      <label className="block">
        <span className="mb-1 block text-xs font-bold text-zinc-500">음식 이름</span>
        <input value={name} onChange={(e) => setName(e.target.value)} className={field} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-zinc-500">칼로리(kcal)</span>
          <input value={kcal} onChange={(e) => setKcal(e.target.value)} type="number" inputMode="numeric" className={field} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-zinc-500">양(선택)</span>
          <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="예: 1인분" className={field} />
        </label>
      </div>
      <label className="block">
        <span className="mb-1 block text-xs font-bold text-zinc-500">종류(선택)</span>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
          <option value="">선택 안 함</option>
          {FOOD_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-3 gap-3">
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-zinc-500">단백질</span>
          <input value={protein} onChange={(e) => setProtein(e.target.value)} type="number" inputMode="decimal" placeholder="g" className={field} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-zinc-500">탄수화물</span>
          <input value={carbs} onChange={(e) => setCarbs(e.target.value)} type="number" inputMode="decimal" placeholder="g" className={field} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-zinc-500">지방</span>
          <input value={fat} onChange={(e) => setFat(e.target.value)} type="number" inputMode="decimal" placeholder="g" className={field} />
        </label>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="이 음식 삭제"
          onClick={onDelete}
          className="flex h-11 items-center justify-center gap-1 rounded-xl border border-red-300 px-3 text-sm font-bold text-red-600 transition hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/40"
        >
          <Trash2 aria-hidden="true" size={15} />
          삭제
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="h-11 flex-1 rounded-xl bg-zinc-100 text-sm font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
        >
          취소
        </button>
        <button
          type="button"
          disabled={!valid}
          onClick={() =>
            onSave({
              name,
              kcal: Number(kcal),
              protein: numOrNull(protein),
              carbs: numOrNull(carbs),
              fat: numOrNull(fat),
              amount: amount.trim() || null,
              category: category || null,
            })
          }
          className="h-11 flex-1 rounded-xl bg-brand text-sm font-bold text-white dark:text-zinc-950 transition hover:bg-brand/90 disabled:opacity-50"
        >
          저장
        </button>
      </div>
    </div>
  );
}

/** 끼니 사진 여러 장 첨부 — 파일 선택 → 업로드 → 추가. 첫 번째가 대표사진.
 *  오늘 기록이면 ‘촬영’(카메라) + ‘앨범’ 둘 다, 과거 기록이면 ‘앨범’만 노출. */
function MultiPhotoPicker({
  photos,
  onAdd,
  onRemove,
  onDraw,
  isToday = true,
  label = "사진(선택)",
}: {
  photos: string[];
  onAdd: (url: string) => void;
  onRemove: (url: string) => void;
  /** 사진 대신 그림일기로 그리기. */
  onDraw?: () => void;
  isToday?: boolean;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErr(null);
    setBusy(true);
    try {
      onAdd(await uploadFoodPhoto(file));
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "업로드 실패");
    } finally {
      setBusy(false);
    }
  }

  const tile =
    "flex h-24 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-zinc-300 text-muted dark:border-zinc-600";

  return (
    <div>
      <span className="mb-1 block text-xs font-bold text-zinc-500">{label}</span>
      <div className="flex flex-wrap gap-2">
        {photos.map((url, i) => (
          <div key={url} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt="음식 사진"
              loading="lazy"
              decoding="async"
              className="h-24 w-24 rounded-xl object-cover"
            />
            {i === 0 ? (
              <span className="absolute left-1 top-1 rounded bg-brand px-1 py-0.5 text-xs font-bold text-white dark:text-zinc-950">
                대표
              </span>
            ) : null}
            <button
              type="button"
              aria-label="사진 삭제"
              onClick={() => onRemove(url)}
              className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-zinc-800/80 text-white"
            >
              <X aria-hidden="true" size={13} />
            </button>
          </div>
        ))}
        {/* 오늘 기록이면 즉석 촬영 허용 */}
        {isToday ? (
          <label className={tile} aria-label="사진 촬영">
            {busy ? (
              <Loader2 aria-hidden="true" size={20} className="animate-spin" />
            ) : (
              <Camera aria-hidden="true" size={20} />
            )}
            <span className="text-xs font-semibold">
              {busy ? "올리는 중" : "촬영"}
            </span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={pick}
              disabled={busy}
              className="hidden"
            />
          </label>
        ) : null}
        {/* 앨범(갤러리)에서 선택 — 과거 기록은 이 경로만 */}
        <label className={tile} aria-label="앨범에서 선택">
          {busy ? (
            <Loader2 aria-hidden="true" size={20} className="animate-spin" />
          ) : (
            <Images aria-hidden="true" size={20} />
          )}
          <span className="text-xs font-semibold">
            {busy ? "올리는 중" : "앨범"}
          </span>
          <input
            type="file"
            accept="image/*"
            onChange={pick}
            disabled={busy}
            className="hidden"
          />
        </label>
        {onDraw ? (
          <button type="button" onClick={onDraw} className={tile} aria-label="그림일기로 그리기" data-testid="photo-draw">
            <Brush aria-hidden="true" size={20} />
            <span className="text-xs font-semibold">그리기</span>
          </button>
        ) : null}
      </div>
      {err ? <p className="mt-1 text-xs text-red-500">{err}</p> : null}
    </div>
  );
}

/** amount 표기에서 기준 그램 수를 뽑는다. "100g"→100, "1공기(210g)"→210, "1개"→null. */
function parseGrams(amount: string): number | null {
  const m = amount.match(/(\d+(?:\.\d+)?)\s*g/);
  return m ? Number(m[1]) : null;
}

/** 선택한 음식의 양 조절 — 그램 단위(애매한 고기·생선 등)면 g 입력으로 칼로리 비례 계산,
 *  아니면 인분/개 단위 ×배수. */
function QuantityEditor({
  food,
  meal,
  onBack,
  onConfirm,
}: {
  food: FoodItem;
  meal: Meal;
  onBack: () => void;
  onConfirm: (input: FoodInput) => void;
}) {
  const baseG = parseGrams(food.amount);
  const [grams, setGrams] = useState(String(baseG ?? 100));
  const [qty, setQty] = useState(1);
  const eggServing = getEggServing(food);
  const [eggGrams, setEggGrams] = useState(String(eggServing?.unitGrams ?? 50));
  const eggPortion = eggServing ? getEggPortion(eggServing, qty, Number(eggGrams)) : null;
  const eggUnit = eggServing ? getEggPortion(eggServing, 1, Number(eggGrams)) : null;

  // 배율: 그램 모드면 g/기준g, 인분 모드면 qty.
  const factor = eggServing
    ? (eggPortion?.factor ?? 0)
    : baseG
      ? (Number(grams) > 0 ? Number(grams) / baseG : 0)
      : qty;
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const kcal = Math.round(food.kcal * factor);
  const amountLabel = eggServing
    ? (eggPortion?.amount ?? "개수를 입력하세요")
    : baseG
      ? `${Number(grams) || 0}g`
      : qty === 1
        ? food.amount
        : `${food.amount} ×${qty}`;

  function confirm() {
    onConfirm({
      meal,
      name: food.name,
      kcal,
      protein: r1(food.protein * factor),
      carbs: r1(food.carbs * factor),
      fat: r1(food.fat * factor),
      amount: amountLabel,
      category: food.category,
    });
  }

  const QTYS = [0.5, 1, 1.5, 2, 3];
  return (
    <>
    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-4 pt-3">
      <button
        type="button"
        onClick={onBack}
        className="min-h-11 text-base font-semibold text-zinc-500 dark:text-zinc-400"
      >
        ← 목록으로
      </button>
      <div>
        <p className="text-xl font-bold text-zinc-950 dark:text-zinc-50">{food.name}</p>
        <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
          {eggServing
            ? eggUnit
              ? `기준 ${eggUnit.amount} · ${Math.round(food.kcal * eggUnit.factor)}kcal`
              : "1개 중량을 입력하세요"
            : `기준 ${food.amount} · ${food.kcal}kcal`}
        </p>
      </div>

      {eggServing ? (
        <div className="space-y-3">
          <label className="block text-sm font-semibold">
            개수
            <input
              aria-label="계란 개수"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={qty || ""}
              onChange={(e) => setQty(Number(e.target.value))}
              className="app-field mt-2 h-12 w-full rounded-xl border px-3 text-lg"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5].map((count) => (
              <button
                key={count}
                type="button"
                aria-pressed={qty === count}
                onClick={() => setQty(count)}
                className={`min-h-11 rounded-xl border px-4 text-sm font-semibold ${qty === count ? "border-brand bg-brand-soft text-brand" : "border-line text-muted"}`}
              >
                {count}개
              </button>
            ))}
          </div>
          {eggServing.unitGrams !== null ? (
            <label className="block text-sm text-muted">
              1개 중량(g)
              <input
                aria-label="1개 중량(g)"
                type="number"
                inputMode="decimal"
                min={0.1}
                step={0.1}
                value={eggGrams}
                onChange={(e) => setEggGrams(e.target.value)}
                className="app-field mt-2 h-11 w-full rounded-xl border px-3 text-base"
              />
              {eggServing.estimated ? (
                <span className="mt-1.5 block text-xs">1개 약 50g 기준 · 제품 중량에 맞게 조절하세요.</span>
              ) : null}
            </label>
          ) : null}
        </div>
      ) : baseG ? (
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-zinc-500">
            그램(g) 입력 — 양에 맞춰 칼로리 자동 계산
          </span>
          <div className="flex items-center gap-2">
            <input
              autoFocus
              type="number"
              inputMode="numeric"
              value={grams}
              onChange={(e) => setGrams(e.target.value)}
              className="h-12 w-32 rounded-xl border border-zinc-300 bg-white px-3 text-center text-lg font-bold outline-none focus:border-brand/40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
            <span className="text-sm font-semibold text-zinc-500">g</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[50, 100, 150, 200, 300].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGrams(String(g))}
                className="min-h-10 rounded-full border border-zinc-300 px-3.5 text-sm font-semibold text-zinc-600 dark:border-zinc-600 dark:text-zinc-300"
              >
                {g}g
              </button>
            ))}
          </div>
        </label>
      ) : (
        <div>
          <span className="mb-1 block text-xs font-bold text-zinc-500">양(인분/개)</span>
          <div className="flex flex-wrap gap-1.5">
            {QTYS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setQty(n)}
                className={`h-12 min-w-[3.5rem] rounded-xl px-3 text-base font-bold transition ${
                  qty === n
                    ? "bg-brand text-white dark:text-zinc-950"
                    : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                }`}
              >
                ×{n}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl bg-brand-soft p-3 text-center">
        <span className="text-sm font-semibold text-brand">
          {amountLabel} · 단 {r1(food.protein * factor)} · 탄 {r1(food.carbs * factor)} · 지 {r1(food.fat * factor)}
        </span>
        <p className="text-2xl font-bold tabular-nums text-brand">
          {kcal} kcal
        </p>
      </div>
    </div>
    {/* 담기 버튼은 맨 아래에 붙여 홈 버튼 줄 위로 띄운다(.sheet-safe-bottom) */}
    <div className="sheet-safe-bottom shrink-0 border-t border-zinc-200 bg-white px-4 pt-3 dark:border-zinc-800 dark:bg-zinc-900">
      <button
        type="button"
        onClick={confirm}
        disabled={Boolean(eggServing && !eggPortion)}
        className="min-h-[3.25rem] w-full rounded-2xl bg-brand text-base font-bold text-white dark:text-zinc-950 transition hover:bg-brand/90 disabled:opacity-50"
      >
        담기
      </button>
    </div>
    </>
  );
}

function AddFoodDialog({
  meal,
  items,
  photos,
  recent,
  date,
  isToday,
  onClose,
  onAdd,
  onAddPhoto,
  onRemovePhoto,
  onDraw,
  onMealChange,
}: {
  meal: Meal;
  items: FoodLog[];
  photos: string[];
  recent: RecentFood[];
  date: string;
  isToday: boolean;
  onClose: () => void;
  onAdd: (input: FoodInput) => void;
  onAddPhoto: (url: string) => void;
  onRemovePhoto: (url: string) => void;
  onDraw: () => void;
  onMealChange: (meal: Meal) => void;
}) {
  useBackClose(true, onClose);
  const [extraOpen, setExtraOpen] = useState(false);
  const [mode, setMode] = useState<"search" | "manual">("search");
  const [q, setQ] = useState("");
  const local = useFoodSearch("local", q, 200);
  const custom = useFoodSearch("custom", q, 250, 1);
  // 🔴 식약처 실시간 조회는 **앞의 둘이 아무것도 못 찾았을 때만** 부른다(2026-09-08).
  //
  //    예전엔 검색어마다 세 출처를 나란히 불렀다. 그런데 이 API 는 `foodNm` 이 **완전일치**라
  //    (`food-db.ts` 머리말 실측: '김치'·'밥'·'닭가슴살' 전부 NODATA) 사용자가 치는 말에는
  //    거의 항상 0건이다. 즉 대부분의 검색이 **결과가 나오지도 않는 외부 왕복**을 한 번씩
  //    더 태우고 있었다 — 검색창은 정적·custom 결과로 이미 채워진 채로.
  //
  //    이 출처가 진짜 값을 하는 자리는 "우리 둘 다 모르는 음식"(편의점 도시락·가공식품)이고,
  //    그건 앞의 둘이 **빈손일 때** 정확히 알 수 있다. 그때만 부르면 AI 한도를 아끼는
  //    원래 목적은 그대로고(찾으면 `custom_foods` 에 쌓여 다음부턴 우리 DB 에서 나온다),
  //    평소 검색에서는 요청이 아예 사라진다.
  const baseSettled = !local.loading && !custom.loading;
  const baseFoundNothing =
    baseSettled && local.rows.length === 0 && custom.rows.length === 0;
  const db = useFoodSearch("db", q, 600, MIN_FOOD_DB_QUERY, baseFoundNothing);
  const localResults = local.rows;
  const customResults = custom.rows;
  const dbResults = db.rows;
  const foodSearchLoading = local.loading || custom.loading || db.loading;
  // 합치는 순서 = 보여주는 순서. 정적(손으로 다듬은 값) → custom(이미 쌓인 것) →
  // 식약처(방금 받아온 것). 뒤에서 이름이 겹치면 `mergeFoodResults` 가 접는다.
  const results = useMemo(() => {
    const typed = q.trim();
    const merged = mergeFoodResults(localResults, typed ? customResults : []);
    const fromDb = typed.length >= MIN_FOOD_DB_QUERY ? dbResults : [];
    return mergeFoodResults(merged, fromDb).slice(0, 200);
  }, [localResults, customResults, dbResults, q]);
  const [picked, setPicked] = useState<FoodItem | null>(null);
  const [time, setTime] = useState(isToday ? nowSeoulHHMM() : "");
  // 이 끼니에 어울리는 '내가 먹던 것' — 빈 검색어일 때 목록 맨 위에 둔다.
  const mine = useMemo(
    () => rankQuickFoods(recent, { meal, today: date, limit: 6 }),
    [recent, meal, date],
  );
  const addWithTime = (input: FoodInput) =>
    onAdd({ ...input, eatenAt: time || null });
  // AI 사진 분석은 뺐다(2026-12-08, 호출마다 비용). 사진이 없으면 그림일기로.
  const modes: Array<"search" | "manual"> = ["search", "manual"];

  // 🔴 음식 담기는 아래에서 올라오는 큰 모달(2026-12-21). 예전 전체 화면 페이지는 맨 아래
  //    '담기' 버튼이 휴대폰 홈 버튼 줄과 겹쳤다 — 맨 아래 줄은 .sheet-safe-bottom 으로 띄운다.
  //    너무 작으면 보기 힘들다는 요청대로 화면 93% 높이, 글자·버튼을 키웠다.
  const addedKcal = Math.round(items.reduce((sum, it) => sum + it.kcal, 0));
  const timeLabel = time ? fmtClock(time) : "시간 없음";
  return (
    <div
      className="fixed inset-0 z-[70] m-0 flex items-end justify-center bg-black/45"
      data-testid="add-food-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${MEAL_LABEL[meal]} 추가`}
        data-testid="add-food-sheet"
        className="flex h-[93dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl dark:bg-zinc-900"
      >
        <div aria-hidden="true" className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        <div className="flex shrink-0 items-center justify-between px-4 pb-2 pt-1.5">
          <span className="text-lg font-bold text-zinc-900 dark:text-zinc-100">음식 담기</span>
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>

        {/* 끼니는 모달 안에서 바로 바꾼다 */}
        <div role="group" aria-label="끼니" className="flex shrink-0 gap-1.5 px-4 pb-2">
          {MEALS.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={m === meal}
              data-testid={`add-food-meal-${m}`}
              onClick={() => {
                if (m === meal) return;
                setPicked(null);
                onMealChange(m);
              }}
              className={`min-h-11 flex-1 rounded-full text-sm font-bold transition ${
                m === meal
                  ? "bg-brand text-white dark:text-zinc-950"
                  : "bg-zinc-100 text-zinc-600 dark:bg-white/[0.08] dark:text-zinc-300"
              }`}
            >
              {MEAL_LABEL[m]}
            </button>
          ))}
        </div>

        {/* 사진·먹은 시간 — 평소엔 한 줄로 접어 검색 칸을 넓힌다 */}
        <div className="shrink-0 border-b border-zinc-100 px-4 dark:border-zinc-800">
          <button
            type="button"
            aria-expanded={extraOpen}
            onClick={() => setExtraOpen((v) => !v)}
            className="flex min-h-11 w-full items-center gap-2 text-left text-sm"
          >
            <Camera aria-hidden="true" size={16} className="text-muted" />
            <span className="flex-1 text-zinc-700 dark:text-zinc-200">
              사진 {photos.length}장 · 먹은 시간 {timeLabel}
            </span>
            <span className="text-xs font-semibold text-brand">{extraOpen ? "접기" : "바꾸기"}</span>
          </button>
          {extraOpen ? (
            <div className="space-y-3 pb-3">
              <MultiPhotoPicker
                photos={photos}
                onAdd={onAddPhoto}
                onRemove={onRemovePhoto}
                onDraw={onDraw}
                isToday={isToday}
                label={`${MEAL_LABEL[meal]} 사진`}
              />
              <label className="flex items-center gap-2">
                <span className="text-sm font-bold text-zinc-500">먹은 시간</span>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  aria-label="먹은 시간"
                  className="h-11 rounded-xl border border-zinc-300 bg-white px-3 text-base outline-none focus:border-brand/40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </label>
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 gap-1 px-4 pt-1">
          {modes.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setPicked(null);
              }}
              aria-pressed={mode === m}
              className={`food-entry-mode min-h-11 flex-1 border-b-2 text-base font-semibold transition ${
                mode === m
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted"
              }`}
            >
              {m === "search" ? "검색" : "직접 입력"}
            </button>
          ))}
        </div>

        {mode === "manual" ? (
          <ManualForm
            meal={meal}
            onSubmit={(input) => {
              addWithTime(input);
              onClose();
            }}
          />
        ) : picked ? (
          <QuantityEditor
            food={picked}
            meal={meal}
            onBack={() => setPicked(null)}
            onConfirm={(input) => {
              addWithTime(input);
              setPicked(null);
            }}
          />
        ) : (
          <>
            <div className="food-search-field mx-4 mt-3 flex shrink-0 items-center gap-2 rounded-2xl border-2 border-brand/50 bg-white px-3 dark:bg-zinc-900">
              <Search aria-hidden="true" size={18} className="shrink-0 text-muted" />
              <input
                autoFocus
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                }}
                placeholder="음식 검색 (예: 닭가슴살, 초성 ㄷㄱㅅ)"
                aria-label="음식 검색"
                className="food-search-input h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-zinc-400 dark:text-zinc-100"
              />
            </div>
            {/* 🔴 검색창을 열자마자 보이는 건 **내가 실제로 먹던 것**이어야 한다(2026-09-25).
                예전엔 빈 검색어에 정적 음식 사전이 그대로 쏟아져서, 매일 같은 걸 먹는
                사람도 그 안에서 자기 음식을 다시 찾아내야 했다. */}
            {q.trim() === "" && mine.length > 0 ? (
              <div className="mx-4 mt-3 shrink-0">
                <p className="mb-1.5 text-sm font-bold text-muted">자주 먹은 것 · 누르면 바로 담겨요</p>
                <ul className="flex flex-wrap gap-2" data-testid="recent-foods">
                  {mine.map((f) => (
                    <li key={f.key}>
                      <button
                        type="button"
                        onClick={() => {
                          addWithTime(quickFoodInput(f, meal, time || null));
                        }}
                        aria-label={`${f.name} 담기`}
                        className="app-press inline-flex h-10 max-w-[15rem] items-center gap-1 rounded-full bg-brand-soft px-3.5 text-sm font-semibold text-brand"
                      >
                        <Plus aria-hidden="true" size={14} />
                        <span className="truncate">{f.name}</span>
                        <span className="opacity-70">{Math.round(f.kcal)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <ul className="mt-2 min-h-0 flex-1 divide-y divide-zinc-100 overflow-y-auto px-4 pb-4 dark:divide-zinc-800">
              {foodSearchLoading && results.length === 0 ? (
                <li className="flex items-center justify-center gap-2 py-10 text-base text-muted">
                  <Loader2 aria-hidden="true" size={18} className="animate-spin" />
                  음식 목록 불러오는 중…
                </li>
              ) : results.length === 0 ? (
                <li className="py-10 text-center text-base text-muted">
                  검색 결과가 없어요. ‘직접 입력’으로 추가하세요.
                </li>
              ) : (
                results.map((f) => {
                  const serving = getEggServing(f);
                  const portion = serving ? getEggPortion(serving, 1) : null;
                  const shown = portion ? {
                    amount: portion.amount,
                    kcal: Math.round(f.kcal * portion.factor),
                    protein: Math.round(f.protein * portion.factor * 10) / 10,
                    carbs: Math.round(f.carbs * portion.factor * 10) / 10,
                    fat: Math.round(f.fat * portion.factor * 10) / 10,
                  } : f;
                  return (
                    <li key={f.id}>
                      <button
                        type="button"
                        onClick={() => setPicked(f)}
                        className="flex min-h-[4.5rem] w-full items-center gap-3 py-3 text-left"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="break-words text-base font-semibold text-zinc-900 dark:text-zinc-100">
                            {f.name}
                          </p>
                          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
                            {shown.amount} · <span className="font-semibold text-foreground">{shown.kcal}kcal</span>
                          </p>
                          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
                            단 {shown.protein}g · 탄 {shown.carbs}g · 지 {shown.fat}g
                          </p>
                        </div>
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white dark:text-zinc-950">
                          <Plus aria-hidden="true" size={20} />
                        </span>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </>
        )}

        {/* 맨 아래 줄 — 담은 음식과 완료. 양 고르기 중에는 그 화면의 담기 버튼이 이 자리에 온다. */}
        {picked && mode === "search" ? null : (
          <div data-testid="add-food-tray" className="sheet-safe-bottom flex shrink-0 items-center gap-3 border-t border-zinc-200 bg-white px-4 pt-3 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="min-w-0 flex-1">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                {MEAL_LABEL[meal]}에 담은 음식 {items.length}개
              </p>
              <p className="truncate text-base font-bold text-zinc-900 dark:text-zinc-100">
                {items.length > 0 ? `${addedKcal}kcal · ${items.map((it) => it.name).join(", ")}` : "아직 없어요"}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="h-12 shrink-0 rounded-2xl bg-brand px-6 text-base font-bold text-white dark:text-zinc-950"
            >
              완료
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ManualForm({
  meal,
  onSubmit,
}: {
  meal: Meal;
  onSubmit: (i: FoodInput) => void;
}) {
    const [name, setName] = useState("");
    const [category, setCategory] = useState("");
    const [kcal, setKcal] = useState("");
    const [protein, setProtein] = useState("");
    const [carbs, setCarbs] = useState("");
    const [fat, setFat] = useState("");
    const [amount, setAmount] = useState("");
    const numOrNull = (s: string) => (s.trim() === "" ? null : Number(s));
    const valid = name.trim() !== "" && kcal.trim() !== "" && Number(kcal) >= 0;
    const field =
      "h-11 w-full rounded-xl border border-zinc-300 bg-white px-3 text-base outline-none focus:border-brand/40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";
    return (
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pt-3 pb-4">
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-zinc-500">음식 이름</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 직접 만든 도시락" className={field} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-zinc-500">종류(선택)</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={field}
          >
            <option value="">선택 안 함</option>
            {FOOD_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-zinc-500">칼로리(kcal)</span>
            <input value={kcal} onChange={(e) => setKcal(e.target.value)} type="number" inputMode="numeric" placeholder="0" className={field} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-zinc-500">양(선택)</span>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="예: 1인분" className={field} />
          </label>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-zinc-500">단백질</span>
            <input value={protein} onChange={(e) => setProtein(e.target.value)} type="number" inputMode="decimal" placeholder="g" className={field} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-zinc-500">탄수화물</span>
            <input value={carbs} onChange={(e) => setCarbs(e.target.value)} type="number" inputMode="decimal" placeholder="g" className={field} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-zinc-500">지방</span>
            <input value={fat} onChange={(e) => setFat(e.target.value)} type="number" inputMode="decimal" placeholder="g" className={field} />
          </label>
        </div>
        <button
          type="button"
          disabled={!valid}
          onClick={() =>
            onSubmit({
              meal,
              name,
              kcal: Number(kcal),
              protein: numOrNull(protein),
              carbs: numOrNull(carbs),
              fat: numOrNull(fat),
              amount: amount.trim() || null,
              category: category || null,
            })
          }
          className="h-12 w-full rounded-xl bg-brand text-base font-bold text-white dark:text-zinc-950 transition hover:bg-brand/90 disabled:opacity-50"
        >
          추가하기
        </button>
      </div>
    );
}

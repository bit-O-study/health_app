import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { currentMeal, stripDays } from "@/features/diet/meal-slot";
import { addDaysYmd } from "@/features/routine/data";

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");
const filled = (...meals: string[]) => (m: string) => meals.includes(m);

describe("식판의 지금 칸", () => {
  it("직접 고른 칸이 먼저다(이미 적은 끼니여도)", () => {
    expect(currentMeal({ selected: "lunch", hourMeal: "dinner", filled: filled("lunch") })).toBe("lunch");
  });
  it("시계가 가리키는 끼니부터 비어 있는 첫 칸", () => {
    expect(currentMeal({ selected: null, hourMeal: "lunch", filled: filled() })).toBe("lunch");
    expect(currentMeal({ selected: null, hourMeal: "lunch", filled: filled("lunch") })).toBe("dinner");
  });
  it("뒤가 다 차면 앞의 빈 칸, 모두 차면 시계의 끼니", () => {
    expect(currentMeal({ selected: null, hourMeal: "dinner", filled: filled("dinner", "snack") })).toBe("breakfast");
    expect(currentMeal({ selected: null, hourMeal: "dinner", filled: () => true })).toBe("dinner");
  });
});

describe("날짜 띠", () => {
  it("오늘을 보면 오늘로 끝나는 7일", () => {
    const days = stripDays("2026-11-30", "2026-11-30", addDaysYmd);
    expect(days).toHaveLength(7);
    expect(days[0]).toBe("2026-11-24");
    expect(days[6]).toBe("2026-11-30");
  });
  it("지난 날을 보면 뒤로 3일까지 보인다", () => {
    const days = stripDays("2026-11-10", "2026-11-30", addDaysYmd);
    expect(days[3]).toBe("2026-11-10");
    expect(days[6]).toBe("2026-11-13");
  });
});

describe("식판 화면", () => {
  const tray = read("src/features/diet/components/diet-tray.tsx");
  const board = read("src/features/diet/components/diet-board.tsx");
  it("적은 칸은 상세, 빈 칸은 고르기", () => {
    expect(tray).toContain("recorded ? onOpen(meal) : onSelect(meal)");
  });
  it("담은 뒤에도 담던 끼니에 머문다", () => {
    expect(board).toContain("onAdd={(meal, input) => { setSelectedMeal(meal); addFood(meal, input); }}");
  });
  it("이미 적은 끼니에도 더 담을 수 있게 '음식 기록하기'가 남아 있다", () => {
    expect(board).toContain("음식 기록하기");
    expect(board).toContain('aria-label="기록할 끼니"');
  });
  it("끼니 아이콘은 직접 그린 음식 그림", () => {
    expect(board).toContain("const MEAL_ICON = MEAL_ART;");
  });
});

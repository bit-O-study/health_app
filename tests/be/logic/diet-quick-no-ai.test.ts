import { describe, expect, it } from "vitest";

import { chosungOf, isChosungQuery, matchesChosung } from "@/features/diet/hangul";
import { searchFoods } from "@/features/diet/food-catalog";
import { ROUGH_CATEGORY, roughFoodInput, roughKcal } from "@/features/diet/quick-add";

describe("대충 기록 — 이름 없이 적게/보통/많이", () => {
  it("끼니는 300/600/900, 간식은 절반", () => {
    expect([roughKcal("lunch", "small"), roughKcal("lunch", "medium"), roughKcal("lunch", "large")]).toEqual([300, 600, 900]);
    expect(roughKcal("snack", "medium")).toBe(300);
  });

  it("영양소는 비워 두고 대충 기록으로 표시한다", () => {
    expect(roughFoodInput("dinner", "large", "19:30")).toEqual({
      meal: "dinner", name: "대충 기록 · 많이", kcal: 900, protein: null, carbs: null, fat: null,
      amount: "많이", category: ROUGH_CATEGORY, eatenAt: "19:30",
    });
  });
});

describe("초성 검색", () => {
  it("초성만 뽑는다", () => {
    expect(chosungOf("닭가슴살")).toBe("ㄷㄱㅅㅅ");
    expect(chosungOf("A김밥")).toBe("Aㄱㅂ");
  });

  it("초성 두 글자 이상만 초성 검색", () => {
    expect(isChosungQuery("ㄷㄱ")).toBe(true);
    expect(isChosungQuery("ㄷ")).toBe(false);
    expect(isChosungQuery("ㄷ가")).toBe(false);
    expect(matchesChosung("닭 가슴살", "ㄷㄱㅅ")).toBe(true);
  });

  it("음식 검색에서 'ㄷㄱㅅ' 이 닭가슴살을 찾는다", () => {
    const rows = searchFoods("ㄷㄱㅅ");
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.some((f) => f.name.includes("닭가슴살"))).toBe(true);
    expect(rows.every((f) => chosungOf(f.name.replace(/\s+/g, "")).includes("ㄷㄱㅅ"))).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { EMPTY_PLATE, MEAL_ART, MEAL_COLOR } from "@/features/diet/components/meal-art";
import { MEALS } from "@/features/diet/meal";

// 2026-12-09: 식판 끼니 그림 — 음식(밥·국·계란·사과) 대신 "빈 접시"(사용자 선택 B안).
// 먹은 끼니는 끼니 색을 크레용으로 칠한 접시, 빈 끼니는 점선 접시와 '+'.
describe("끼니 그림 — 빈 접시", () => {
  it("먹은 끼니 접시는 연필 선 + 끼니 색 크레용으로 그린다", () => {
    for (const meal of MEALS) {
      const svg = renderToStaticMarkup(MEAL_ART[meal]);
      expect(svg).toContain("<ellipse");
      expect(svg).toContain(`fill="${MEAL_COLOR[meal]}"`);
      expect(svg).toMatch(/filter="url\(#ma-crayon-[a-z]\)"/);
      expect(svg).toMatch(/filter="url\(#ma-line-[a-z]\)"/);
      expect(svg).toContain('aria-hidden="true"');
    }
  });
  it("빈 접시는 점선과 '+' 만, 색을 칠하지 않는다", () => {
    const svg = renderToStaticMarkup(EMPTY_PLATE);
    expect(svg).toContain('stroke-dasharray="4 4"');
    expect(svg).toContain("M32 31v12M26 37h12");
    expect(svg).not.toMatch(/ma-crayon-e\)/);
  });
  it("필터 id 가 그림마다 달라 한 화면에 같이 있어도 섞이지 않는다", () => {
    const all = [...MEALS.map(m => MEAL_ART[m]), EMPTY_PLATE].map(a => renderToStaticMarkup(a).match(/id="(ma-line-[a-z])"/)?.[1]);
    expect(new Set(all).size).toBe(MEALS.length + 1);
  });
  it("음식 그림은 더 쓰지 않는다 — 식판은 기록 여부로 접시를 고르고, 칼로리 막대와 색을 맞춘다", () => {
    const tray = readFileSync("src/features/diet/components/diet-tray.tsx", "utf8");
    expect(tray).toContain("{recorded ? MEAL_ART[meal] : EMPTY_PLATE}");
    expect(tray).toContain("const MEAL_BAR = MEAL_COLOR;");
    expect(tray).not.toContain("[&_svg]:grayscale");
  });
  it("선 색은 어두운 화면에서 밝게 바뀌는 변수로 칠한다", () => {
    const svg = renderToStaticMarkup(MEAL_ART.lunch);
    expect(svg).toContain("var(--ma-ink, #3b3128)");
    expect(svg).toContain("dark:[--ma-ink:#e9dfcf]");
  });
});

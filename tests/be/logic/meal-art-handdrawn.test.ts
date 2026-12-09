import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MEAL_ART } from "@/features/diet/components/meal-art";
import { MEALS } from "@/features/diet/meal";

// 2026-12-09: 식판 끼니 그림을 "AI 아이콘 같다"는 납작한 단색에서 연필 선 + 크레용 결 손그림으로 바꿨다.
describe("끼니 손그림", () => {
  it("네 끼니 모두 연필 선과 크레용 필터로 그린다", () => {
    for (const meal of MEALS) {
      const svg = renderToStaticMarkup(MEAL_ART[meal]);
      expect(svg).toContain("feDisplacementMap");
      expect(svg).toMatch(/filter="url\(#ma-crayon-[a-z]\)"/);
      expect(svg).toMatch(/filter="url\(#ma-line-[a-z]\)"/);
      expect(svg).toContain('aria-hidden="true"');
    }
  });
  it("끼니마다 필터 id 가 달라 한 화면에 같이 있어도 섞이지 않는다", () => {
    const ids = MEALS.map(m => renderToStaticMarkup(MEAL_ART[m]).match(/id="(ma-crayon-[a-z])"/)?.[1]);
    expect(new Set(ids).size).toBe(MEALS.length);
  });
  it("선 색은 어두운 화면에서 밝게 바뀌는 변수로 칠한다", () => {
    const svg = renderToStaticMarkup(MEAL_ART.lunch);
    expect(svg).toContain("var(--ma-ink, #3b3128)");
    expect(svg).toContain("dark:[--ma-ink:#e9dfcf]");
  });
});

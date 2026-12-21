import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * 음식 담기 = 아래에서 올라오는 큰 모달 (2026-12-21).
 * 예전 전체 화면 페이지는 맨 아래 '담기' 버튼이 휴대폰 홈 버튼 줄과 겹쳤고(pb-8 뿐),
 * 사용자가 "모달로 바꾸고, 너무 작으면 보기 힘드니까" 라고 했다.
 */
const board = readFileSync("src/features/diet/components/diet-board.tsx", "utf8");
const css = readFileSync("src/styles/globals.css", "utf8");
const dialog = board.slice(board.indexOf("function AddFoodDialog("), board.indexOf("function ManualForm("));
const qty = board.slice(board.indexOf("function QuantityEditor("), board.indexOf("function AddFoodDialog("));
const manual = board.slice(board.indexOf("function ManualForm("));

describe("음식 담기 모달", () => {
  it("화면 93% 높이로 아래에서 올라오고, 바깥을 누르면 닫힌다", () => {
    expect(dialog).toContain('className="fixed inset-0 z-[70] m-0 flex items-end justify-center bg-black/45"');
    expect(dialog).toContain("h-[93dvh]");
    expect(dialog).toContain("rounded-t-[28px]");
    expect(dialog).toContain("if (e.target === e.currentTarget) onClose();");
  });

  it("테스트·접근성 이름은 '<끼니> 추가' 그대로", () => {
    expect(dialog).toContain("aria-label={`${MEAL_LABEL[meal]} 추가`}");
  });

  it("끼니를 모달 안에서 바꾼다", () => {
    expect(dialog).toContain('aria-label="끼니"');
    expect(dialog).toContain("onMealChange(m)");
    expect(board).toContain("onMealChange={(m) => { setSelectedMeal(m); setAdding(m); }}");
  });

  it("사진·먹은 시간은 한 줄로 접혀 있다가 펼친다", () => {
    expect(dialog).toContain("useState(false)");
    expect(dialog).toContain("aria-expanded={extraOpen}");
  });

  it("글자·버튼을 키웠다 (검색창 16px·48px, 결과 이름 16px, + 버튼 40px)", () => {
    expect(dialog).toContain("food-search-input h-12");
    expect(dialog).toContain("break-words text-base font-semibold");
    expect(dialog).toContain("h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand");
    expect(qty).toContain("text-xl font-bold text-zinc-950");
  });

  it("맨 아래 줄(담은 음식·완료, 양 고르기 담기)은 홈 버튼 줄 위로 띄운다", () => {
    expect(dialog).toContain('data-testid="add-food-tray" className="sheet-safe-bottom');
    expect(qty).toContain('className="sheet-safe-bottom shrink-0');
    expect(qty).not.toContain("pb-8");
    expect(css).toMatch(/\.sheet-safe-bottom \{\s*padding-bottom: max\(env\(safe-area-inset-bottom, 0px\), var\(--safe-area-inset-bottom, 0px\), 1\.25rem\);/);
  });

  it("목록·직접 입력은 모달 안에서 스크롤되고, 아래 여백을 따로 크게 두지 않는다", () => {
    expect(dialog).toContain("min-h-0 flex-1 divide-y divide-zinc-100 overflow-y-auto");
    expect(manual).toContain("min-h-0 flex-1 space-y-3 overflow-y-auto");
    expect(board).not.toContain("pb-[calc(6rem+env(safe-area-inset-bottom,0px))]");
  });

  it("자주 먹은 것을 눌러도 모달은 열린 채 — 아래 줄에서 담긴 걸 보고 더 담는다", () => {
    const chip = dialog.slice(dialog.indexOf('data-testid="recent-foods"'), dialog.indexOf("검색 결과가 없어요"));
    expect(chip).toContain("addWithTime(quickFoodInput(f, meal, time || null));");
    expect(chip).not.toContain("onClose()");
  });
});

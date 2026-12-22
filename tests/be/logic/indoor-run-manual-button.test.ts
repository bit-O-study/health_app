import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * 2026-12-22 사용자: "수동 완료 버튼인지 모르겠어", "걸음수는 필요없어".
 */
const panel = readFileSync("src/features/workout-timer/indoor-run-panel.tsx", "utf8");
const form = readFileSync("src/features/workout-timer/indoor-run-manual-form.tsx", "utf8");

describe("실내 런닝 수동 완료 버튼·걸음 수", () => {
  it("수동 완료는 채운 바탕·아이콘·두 줄 라벨의 버튼", () => {
    const btn = panel.slice(panel.indexOf('data-testid="indoor-run-direct"'));
    expect(btn).toContain("bg-white/[0.14]");
    expect(btn).toContain("<SlidersHorizontal");
    expect(btn).toContain(">수동 완료</span>");
    expect(btn).toContain("경사 · 속도 · 시간 입력");
    expect(panel).not.toContain("높이 · 속도 · 시간으로 수동 완료");
  });

  it("운동 화면에 걸음 수·걸음/분을 보이지 않는다", () => {
    expect(panel).not.toContain("indoor-run-steps");
    expect(panel).not.toContain("추정 걸음");
    expect(panel).not.toContain("걸음/분");
    expect(panel).not.toContain("걸음`");
    expect(form).not.toContain("걸음 수는 기록하지 않아요");
  });
});

import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");

/** 2026-11-30 전 메뉴 점검에서 고친 기본 사항이 되돌아가지 않게. */
describe("UI 기본 — 상태바와 스크롤", () => {
  it("🔴 안드로이드 네이티브 스크롤 막대는 끈다(상태바 높이까지 올라가던 막대)", () => {
    const activity = read("android/app/src/main/java/app/helssu/twa/MainActivity.java");
    expect(activity).toContain("setVerticalScrollBarEnabled(false)");
    expect(activity).toContain("setHorizontalScrollBarEnabled(false)");
  });
  it("러닝 시작 화면은 상태바만큼 뺀 높이(헛스크롤 없음)", () => {
    const gate = read("src/features/running/running-mobile-gate.tsx");
    expect(gate).not.toContain('h-[100dvh]');
    expect(gate).toContain("h-[calc(100dvh-env(safe-area-inset-top))]");
  });
});

describe("UI 기본 — 누르는 영역", () => {
  it("뒤로 버튼은 가로세로 44px 이상", () => {
    expect(read("src/components/page-header.tsx")).toContain("min-h-11 min-w-11");
  });
  it.each([
    "src/components/ui/compact.tsx",
    "src/features/diet/components/diet-board.tsx",
    "src/features/cross-promo/promo-banner.tsx",
    "src/features/theme/theme-picker.tsx",
    "src/features/profile/components/nickname-editor.tsx",
    "src/features/account/components/withdraw-button.tsx",
    "src/features/community/components/community-board.tsx",
  ])("%s — 글자 크기는 두고 눌리는 범위를 넓힌다", (file) => {
    expect(read(file)).toMatch(/after:absolute after:-inset-[xy]?-?\d/);
  });
});

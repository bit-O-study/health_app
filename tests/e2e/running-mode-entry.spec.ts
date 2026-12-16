import { expect, test } from "@playwright/test";

import { signUpAndOnboard } from "./helpers/auth";

// 2026-12-15: 운동 앱 '오늘 운동 관리' 메뉴에서 런닝 버튼(지난번처럼 달리기·실내·야외)을 뺐다.
// 실외 런닝은 '런닝' 앱, 실내 런닝은 운동 모드의 런닝 차례 안에서만 한다.
test("운동 화면 '오늘 운동 관리'에는 런닝 버튼이 없다", async ({ page }) => {
  await signUpAndOnboard(page);
  await page.goto("/routine", { waitUntil: "networkidle" });
  const later = page.getByRole("button", { name: "나중에" });
  if (await later.count()) await later.first().click().catch(() => {});
  await page.locator("[data-today-focus-badge]").first().click();

  await expect(page.getByRole("heading", { name: "오늘 운동 관리" })).toBeVisible();
  await expect(page.getByRole("button", { name: /운동 편집/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /실내 런닝/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /야외 런닝/ })).toHaveCount(0);
  await expect(page.getByTestId("run-like-last")).toHaveCount(0);
});

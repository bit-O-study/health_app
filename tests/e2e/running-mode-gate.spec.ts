import { expect, test, type Browser } from "@playwright/test";

// /running = 런닝 앱의 '런닝 시작' — 휴대폰 전용, **실외 런닝(GPS)만**(2026-12-15).
// 실내 런닝(카메라)은 런닝 앱에 없다. 기본 프로젝트가 모바일이라 각 테스트가 디바이스 컨텍스트를 직접 만든다.

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

function mobile(browser: Browser) {
  return browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    userAgent: IPHONE,
    permissions: ["geolocation"],
    geolocation: { latitude: 37.5665, longitude: 126.978 },
  });
}

test("데스크톱(비터치·넓은 화면)에서 /running 은 휴대폰 전용 안내를 보여준다", async ({ browser }) => {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    hasTouch: false,
    isMobile: false,
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  });
  const page = await ctx.newPage();
  await page.goto("/running", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "실외 런닝은 휴대폰 전용입니다" })).toBeVisible({ timeout: 5000 });
  await expect(page.getByRole("button", { name: "시작하기" })).toHaveCount(0);
  await ctx.close();
});

test("모바일에서는 모드 고르기 없이 바로 실외 런닝 인트로", async ({ browser }) => {
  const ctx = await mobile(browser);
  const page = await ctx.newPage();
  await page.goto("/running", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "야외 런닝", exact: true })).toBeVisible({ timeout: 5000 });
  await expect(page.getByRole("button", { name: "시작하기" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "런닝 모드" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /실내 런닝/ })).toHaveCount(0);
  await ctx.close();
});

test("예전 주소 ?mode=indoor 로 와도 실외 런닝으로 연다(실내 게임 없음)", async ({ browser }) => {
  const ctx = await mobile(browser);
  const page = await ctx.newPage();
  await page.goto("/running?mode=indoor", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "야외 런닝", exact: true })).toBeVisible({ timeout: 5000 });
  await expect(page.getByRole("heading", { name: "실내 런닝 🏠" })).toHaveCount(0);
  await ctx.close();
});

test("시작 화면의 '나가기'는 런닝 앱 첫 화면(달리기 /run)으로", async ({ browser }) => {
  const ctx = await mobile(browser);
  const page = await ctx.newPage();
  await page.goto("/running", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "야외 런닝", exact: true })).toBeVisible({ timeout: 5000 });
  await page.getByRole("button", { name: /나가기/ }).click();
  // 첫 이동은 개발 서버가 화면을 처음 만드느라 느릴 수 있다. 로그인 안 한 테스트라 달리기 화면이
  // 로그인으로 보낼 수 있다(redirect=/run) — 어느 쪽이든 /run 으로 가려 한 것이 맞다.
  await expect(page).toHaveURL(/\/run$|redirect=(%2F|\/)run/, { timeout: 60_000 });
  await ctx.close();
});

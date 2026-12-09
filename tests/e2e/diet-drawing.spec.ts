import { expect, test, type Page } from "@playwright/test";

import { signUpAndOnboard } from "./helpers/auth";
import { dbQuery, hasDb } from "./helpers/db";

/**
 * 식단 **그림일기**(2026-12-08) — AI 없이 먹은 걸 그려서 식단 사진으로 남긴다.
 *  ① 담기 카드의 '그림일기'로 그림판이 열린다
 *  ② 그리고 '식단 사진으로 넣기'를 누르면 그 끼니의 meal_photos 에 들어간다(새로고침해도 남음)
 *  ③ 전체 지우기는 한 번 더 확인하고, 되돌리기로 살릴 수 있다
 *  ④ 다운로드는 PNG 미리보기와 내려받기 링크를 준다
 */

const uid = `(select id from auth.users where lower(email)=lower($1))`;

async function scribble(page: Page) {
  const paper = page.getByTestId("drawing-paper");
  const box = (await paper.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.5);
  await page.mouse.down();
  for (let i = 0; i < 20; i++) await page.mouse.move(box.x + box.width * (0.3 + i * 0.02), box.y + box.height * (0.5 + Math.sin(i / 3) * 0.1));
  await page.mouse.up();
}

test("그림일기: 그린 그림이 고른 끼니의 식단 사진으로 들어간다", async ({ page }) => {
  test.skip(!hasDb, "needs .env.test.local DB creds");
  const email = await signUpAndOnboard(page);
  await page.goto("/diet", { waitUntil: "networkidle" });

  await page.getByRole("button", { name: "점심 고르기" }).click();
  await page.getByTestId("open-drawing").click();
  const dialog = page.getByTestId("drawing-diary");
  await expect(dialog).toBeVisible();

  // 빈 종이로는 저장 안 됨
  await dialog.getByTestId("drawing-save").click();
  await expect(dialog.getByRole("alert")).toContainText("먼저 그림");

  await dialog.locator('[data-tool="crayon"]').click();
  await dialog.getByRole("button", { name: "고추장" }).click();
  await scribble(page);
  await dialog.getByRole("button", { name: "접시 밑그림" }).click();

  await dialog.getByTestId("drawing-save").click();
  await expect(dialog).toBeHidden({ timeout: 15000 });

  await expect.poll(async () => {
    const rows = await dbQuery<{ n: string }>(
      `select count(*)::text as n from public.meal_photos
        where user_id=${uid} and meal='lunch' and for_date=(now() at time zone 'Asia/Seoul')::date`,
      [email],
    );
    return Number(rows[0]?.n ?? 0);
  }, { timeout: 10000 }).toBe(1);
});

test("그림일기: 전체 지우기·되돌리기·다운로드", async ({ page }) => {
  test.skip(!hasDb, "needs .env.test.local DB creds");
  await signUpAndOnboard(page);
  await page.goto("/diet", { waitUntil: "networkidle" });
  await page.getByTestId("open-drawing").click();
  const dialog = page.getByTestId("drawing-diary");

  await scribble(page);
  const undo = dialog.getByRole("button", { name: "되돌리기" });
  await expect(undo).toBeEnabled();

  const clear = dialog.getByRole("button", { name: "전체 지우기" });
  await clear.click();
  await expect(clear).toHaveText("정말 지울까요?");
  await clear.click();
  await undo.click(); // 지운 것도 되살아난다
  await expect(dialog.getByRole("button", { name: "다시 하기" })).toBeEnabled();

  await dialog.getByRole("button", { name: "일기 한 장 다운로드" }).click();
  const link = page.getByTestId("drawing-download");
  await expect(link).toHaveAttribute("download", /^그림일기-\d{4}-\d{2}-\d{2}\.png$/);
});

test("대충 기록: 이름 없이 '보통'을 누르면 약 600kcal 로 담긴다", async ({ page }) => {
  test.skip(!hasDb, "needs .env.test.local DB creds");
  const email = await signUpAndOnboard(page);
  await page.goto("/diet", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "저녁 고르기" }).click();
  await page.getByTestId("rough-medium").click();
  await expect.poll(async () => {
    const rows = await dbQuery<{ name: string; kcal: number }>(
      `select name, kcal from public.food_logs
        where user_id=${uid} and meal='dinner' and for_date=(now() at time zone 'Asia/Seoul')::date`,
      [email],
    );
    return rows.map((r) => `${r.name}:${Math.round(Number(r.kcal))}`);
  }, { timeout: 10000 }).toEqual(["대충 기록 · 보통:600"]);
});

test("그림일기: 앱(WebView)에서는 서버를 거쳐 https 로 내려받는다", async ({ browser }) => {
  test.skip(!hasDb, "needs .env.test.local DB creds");
  // 안드로이드 WebView UA(wv) — 앱의 다운로드 관리자는 blob: 을 못 받는다(2026-12-09).
  const context = await browser.newContext({
    viewport: { width: 412, height: 915 },
    userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36",
  });
  try {
    const page = await context.newPage();
    await signUpAndOnboard(page);
    await page.goto("/diet", { waitUntil: "networkidle" });
    await page.getByTestId("open-drawing").click();
    await scribble(page);
    await page.getByTestId("drawing-diary").getByRole("button", { name: "그림 다운로드" }).click();
    const download = page.waitForEvent("download");
    const posted = page.waitForResponse(r => r.url().includes("/api/diet/drawing-download?name=") && r.request().method() === "POST");
    await page.getByTestId("drawing-download").click();
    expect((await posted).status()).toBe(200);
    const file = await download;
    expect(file.url()).toMatch(/^https?:\/\/[^/]+\/api\/diet\/drawing-download\?t=[a-f0-9]{48}$/);
    expect(file.suggestedFilename()).toMatch(/^식단그림-\d{4}-\d{2}-\d{2}\.png$/);
  } finally {
    await context.close();
  }
});

import { expect, test, type Page } from "@playwright/test";

import { createTestAccount } from "./helpers/account-fixture";
import { dbQuery, hasDb } from "./helpers/db";
import { silenceDevOverlay } from "./helpers/dev-overlay";

/**
 * 운동 모드 런닝머신 화면(2026-12-29).
 * 센서 없이 속도·경사를 직접 맞추고, 시간 × 속도로 거리·칼로리가 올라가며, 끝내기 시트에서 확인해야 기록된다.
 * 3D 는 느린 CI 에서 결과를 흔들어 막아 둔다 — 풍경이 없어도 기록은 그대로 돼야 한다.
 */
async function setup(page: Page, baseURL: string) {
  await silenceDevOverlay(page);
  await page.addInitScript(() => {
    const now = Date.now.bind(Date);
    let offset = 0;
    Date.now = () => now() + offset;
    (window as unknown as { __skip: (ms: number) => void }).__skip = (ms) => { offset += ms; };
  });
  await page.route("**/treadmill/scene.html*", (r) => r.abort());
  const { supabase, user_id } = await createTestAccount(page.context(), baseURL, false);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const r = await supabase.from("user_routines").insert({
    user_id, splits: 0, variant_id: "custom",
    custom_week: [["chest"], ["rest"], ["rest"], ["rest"], ["rest"], ["rest"], ["rest"]],
    start_date: today, day_index_migrated: true,
  });
  if (r.error) throw r.error;
  await dbQuery(`delete from public.routine_exercises where user_id=$1`, [user_id]);
  await dbQuery(`delete from public.routine_conditioning where user_id=$1`, [user_id]);
  await dbQuery(
    `insert into public.routine_exercises (user_id, day_index, focus, position, exercise_id, equipment, sets, reps, weight_kg)
     values ($1, 0, 'chest', 0, 'bench-press', 'barbell', 4, 8, 60)`,
    [user_id],
  );
  await dbQuery(
    `insert into public.routine_conditioning (user_id, focus, kind, position, item_id, duration_min, speed, incline)
     values ($1, 'chest', 'warmup', 0, 'running', 20, 6, 0)`,
    [user_id],
  );
  await page.goto("/routine", { waitUntil: "load" });
  await page.getByRole("button", { name: "운동 시작" }).click();
  await expect(page.getByTestId("indoor-run-panel")).toBeVisible({ timeout: 20_000 });
  return { user_id };
}

const skip = (page: Page, ms: number) => page.evaluate((m) => (window as unknown as { __skip: (ms: number) => void }).__skip(m), ms);

async function setValue(page: Page, which: "speed" | "incline", value: string) {
  await page.getByTestId(`indoor-run-${which}`).click();
  await page.locator("dialog input").fill(value);
  await page.getByRole("button", { name: "적용" }).click();
  await expect(page.locator("dialog")).toHaveCount(0);
}

test("속도·경사를 바꿔 달리고 끝내면 그 값으로 한 번만 기록되고 루틴은 그대로다", async ({ page, baseURL }) => {
  test.skip(!hasDb, "needs .env.test.local DB creds");
  const { user_id } = await setup(page, baseURL!);

  await page.getByTestId("indoor-run-toggle").click();
  await skip(page, 600_000);
  await expect(page.getByTestId("indoor-run-km")).toContainText("1.0");
  await expect(page.getByTestId("indoor-run-scenery")).toHaveText("눈 내리는 숲");
  await setValue(page, "speed", "12");
  await setValue(page, "incline", "5");
  await skip(page, 600_000);
  await expect(page.getByTestId("indoor-run-km")).toContainText("3.0");

  await page.getByRole("button", { name: "런닝 끝내기" }).click();
  await expect(page.getByTestId("indoor-run-summary")).toBeVisible();
  await page.getByTestId("indoor-run-save").dblclick();
  await expect(page.getByTestId("indoor-run-panel")).toHaveCount(0);

  await expect
    .poll(async () => (await dbQuery<{ n: number }>(`select count(*)::int n from public.run_sessions where user_id=$1`, [user_id]))[0].n)
    .toBe(1);
  const [run] = await dbQuery<{ distance_m: number; avg_kmh: string; calories_kcal: number }>(
    `select distance_m, avg_kmh, calories_kcal from public.run_sessions where user_id=$1`,
    [user_id],
  );
  expect(Math.abs(run.distance_m - 3000)).toBeLessThan(60);
  expect(Number(run.avg_kmh)).toBeCloseTo(9, 0);
  expect(run.calories_kcal).toBeGreaterThan(0);
  const [plan] = await dbQuery<{ speed: string; incline: string; duration_min: number }>(
    `select speed, incline, duration_min from public.routine_conditioning where user_id=$1`,
    [user_id],
  );
  expect([Number(plan.speed), Number(plan.incline), plan.duration_min]).toEqual([6, 0, 20]);
});

test("멈춘 뒤 새로고침해도 이어지고, 넘기기는 먼저 묻는다", async ({ page, baseURL }) => {
  test.skip(!hasDb, "needs .env.test.local DB creds");
  await setup(page, baseURL!);
  await page.getByTestId("indoor-run-toggle").click();
  await skip(page, 300_000);
  await expect(page.getByTestId("indoor-run-km")).toContainText("0.5");
  await page.getByTestId("indoor-run-toggle").click();
  const time = await page.getByTestId("indoor-run-time").innerText();
  await skip(page, 60_000);
  await expect(page.getByTestId("indoor-run-time")).toHaveText(time);

  await page.reload();
  if (!(await page.getByTestId("indoor-run-panel").isVisible().catch(() => false))) {
    await page.getByRole("button", { name: /운동 (시작|이어하기|계속)/ }).first().click();
  }
  await expect(page.getByTestId("indoor-run-panel")).toHaveAttribute("data-phase", "paused");
  await expect(page.getByTestId("indoor-run-time")).toHaveText(time);
  await page.getByRole("button", { name: "넘기기", exact: true }).click();
  await expect(page.getByText("지금까지 달린 기록은 남지 않아요")).toBeVisible();
});

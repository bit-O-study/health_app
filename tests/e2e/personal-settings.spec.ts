import { expect, test } from "@playwright/test";

import { createOnboardedAccount } from "./helpers/auth";
import { dbQuery, hasDb } from "./helpers/db";

// 개인설정(상세 가이드)을 끄면 운동 모드에서 실제로 숨겨져야 한다.
// (프로필 컬럼 → routine → today-exercises → 세션타이머 → 가이드 오버레이 게이트 전 경로 가드.)

const uid = `(select id from auth.users where lower(email)=lower($1))`;
const today = `(now() at time zone 'Asia/Seoul')::date`;

test("개인설정 페이지가 에러 없이 뜨고 토글이 동작한다", async ({ page }) => {
  test.skip(!hasDb, "needs .env.test.local DB creds");
  await createOnboardedAccount(page);

  await page.goto("/settings/personal", { waitUntil: "load" });

  // RSC 경계 위반(아이콘 함수 prop)으로 터지던 페이지 — 정상 렌더 가드.
  await expect(page.getByRole("heading", { name: "개인설정" })).toBeVisible();
  await expect(page.getByText("상세 가이드", { exact: true })).toBeVisible();
  await expect(page.getByText("휴식 종료 소리")).toBeVisible();
  await expect(page.getByText("휴식 종료 진동")).toBeVisible();
  await expect(page.getByText("기본 휴식 시간")).toBeVisible();

  // 토글 동작 — 에러 없이 처리(상태 반영).
  const guideSwitch = page.getByRole("switch", { name: "상세 가이드" });
  await expect(guideSwitch).toHaveAttribute("aria-checked", "true");
  await guideSwitch.click();
  await expect(guideSwitch).toHaveAttribute("aria-checked", "false");
});

test("런닝머신 캐릭터를 고르면 새로 열어도 남아 있다", async ({ page }) => {
  test.skip(!hasDb, "needs .env.test.local DB creds");
  await createOnboardedAccount(page);
  await page.goto("/settings/personal", { waitUntil: "load" });
  await expect(page.getByRole("radio", { name: "미나" })).toBeChecked();
  await page.getByText("세라", { exact: true }).click();
  await expect(page.getByRole("radio", { name: "세라" })).toBeChecked();
  await page.reload({ waitUntil: "load" });
  await expect(page.getByRole("radio", { name: "세라" })).toBeChecked();
});

test("런닝은 실내 런닝 모드로 — 기본 켜짐, 끄면 계정(profiles.indoor_run_mode)에 저장된다", async ({ page }) => {
  test.skip(!hasDb, "needs .env.test.local DB creds");
  const email = await createOnboardedAccount(page);
  await page.goto("/settings/personal", { waitUntil: "load" });
  const runSwitch = page.getByRole("switch", { name: "런닝머신은 기록 화면으로" });
  await expect(runSwitch).toHaveAttribute("aria-checked", "true");
  await runSwitch.click();
  await expect(runSwitch).toHaveAttribute("aria-checked", "false");
  await expect
    .poll(async () => (await dbQuery<{ indoor_run_mode: boolean }>(`select indoor_run_mode from public.profiles where user_id = ${uid}`, [email]))[0]?.indoor_run_mode)
    .toBe(false);
  await page.reload();
  await expect(page.getByRole("switch", { name: "런닝머신은 기록 화면으로" })).toHaveAttribute("aria-checked", "false");
});

test("휴식 종료 알림음 종류를 고르면 저장된다(음성/비프/내 소리)", async ({
  page,
}) => {
  test.skip(!hasDb, "needs .env.test.local DB creds");
  await createOnboardedAccount(page);
  await page.goto("/settings/personal", { waitUntil: "load" });

  // 알림음 피커가 뜨고, 종류 3종 + 미리듣기가 있다.
  await expect(page.getByText("휴식 종료 알림음")).toBeVisible();
  await expect(page.getByRole("button", { name: "미리듣기" })).toBeVisible();

  // 기본은 음성 → 비프로 바꾸면 localStorage 에 저장된다.
  await page.getByRole("button", { name: /비프/ }).click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("heltch.rest.sound.kind")))
    .toBe("beep");
  await page.reload();
  // 8단계 재설계로 선택 표시가 **초록 테두리 → aria-pressed + 흰 배경**으로 바뀌었다.
  // 색 클래스를 단언하면 디자인이 바뀔 때마다 깨진다 — 상태로 본다.
  await expect(page.getByRole("button", { name: /비프/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("개인설정으로 상세 가이드를 끄면 운동 모드에서 숨겨진다", async ({ page }) => {
  test.skip(!hasDb, "needs .env.test.local DB creds");
  const email = await createOnboardedAccount(page);

  // 상세 가이드를 끈다(기본은 켜짐).
  await dbQuery(
    `update public.profiles set show_exercise_guide = false where user_id = ${uid}`,
    [email],
  );

  // 오늘 = 하체, 스쿼트 1개.
  await dbQuery(
    `update public.user_routines
        set splits=0, variant_id='custom',
            custom_week='[["lower"],["rest"],["rest"],["rest"],["rest"],["rest"],["rest"]]'::jsonb,
            start_date=${today}, day_index_migrated=true,
            rest_date=null, override_date=null, override_block=null
      where user_id=${uid}`,
    [email],
  );
  await dbQuery(`delete from public.routine_exercises where user_id=${uid}`, [email]);
  await dbQuery(`delete from public.routine_conditioning where user_id=${uid}`, [email]);
  await dbQuery(
    `insert into public.routine_exercises
       (user_id, day_index, focus, position, exercise_id, equipment, sets, reps, weight_kg)
     values (${uid}, 0, 'lower', 0, 'squat', 'barbell', 4, 8, 60)`,
    [email],
  );

  await page.goto("/routine", { waitUntil: "load" });
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: "운동 시작" }).click();
  await page.waitForTimeout(1200);

  // 스쿼트 실사 사진은 떠야 한다(영상 끄기 설정은 안 했으므로).
  await expect(page.locator('img[src*="Barbell_Squat"]').first()).toBeVisible({
    timeout: 8000,
  });

  // 끈 상세 가이드 → 운동모드의 '운동법·꿀팁 보기' 버튼이 안 보인다.
  await expect(
    page.getByRole("button", { name: "운동법·꿀팁 보기" }),
  ).toHaveCount(0);
});

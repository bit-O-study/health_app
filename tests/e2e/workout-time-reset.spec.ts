import { expect, test } from "@playwright/test";
import { prepareSetsEditWorkout } from "./helpers/workout-fixture";
import { dbQuery, hasDb } from "./helpers/db";

for (const hideVideos of [true, false]) {
  test(`전체 운동시간 초기화: 취소·복원·저장 (영상 ${hideVideos ? "OFF" : "ON"})`, async ({ page, baseURL }) => {
    test.skip(!hasDb, "DB fixtures required");
    const email = await prepareSetsEditWorkout(page.context(), baseURL!);
    await dbQuery("update public.profiles set hide_exercise_videos=$1 where user_id=(select id from auth.users where email=$2)", [hideVideos, email]);
    await dbQuery("insert into public.workout_sessions(user_id,for_date,duration_sec) select id,(now() at time zone 'Asia/Seoul')::date,120 from auth.users where email=$1", [email]);
    await page.goto("/routine");
    await page.getByRole("button", { name: "운동 시작", exact: true }).click();
    if (!hideVideos) {
      await page.getByRole("button", { name: "닫기", exact: true }).first().click();
      await page.getByRole("dialog").getByRole("button", { name: "끝내기", exact: true }).click();
    } else {
      await page.getByRole("button", { name: "일시정지", exact: true }).click();
    }
    // 같은 날 이어받은 시간과 미저장 시간이 함께 있는 상태를 복원한다.
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("heltch.workout.timer")!);
      state.accumulated = 600_000;
      state.baseSec = 120;
      localStorage.setItem("heltch.workout.timer", JSON.stringify(state));
      localStorage.setItem("heltch.workout.saved", JSON.stringify({ forDate: state.forDate, savedSec: 120 }));
      localStorage.setItem("heltch.workout.finished", JSON.stringify({ forDate: state.forDate, totalSec: 120 }));
    });
    await page.reload();
    if (!hideVideos) await page.getByRole("button", { name: "다시 운동하기", exact: true }).click();
    const reset = page.getByRole("button", { name: "운동시간 초기화", exact: true });
    await reset.click();
    await page.getByRole("dialog").getByRole("button", { name: "취소", exact: true }).click();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("heltch.workout.timer")!).accumulated)).toBe(600_000);
    await reset.click();
    await page.getByRole("dialog").getByRole("button", { name: "초기화", exact: true }).click();
    const fresh = await page.evaluate(() => JSON.parse(localStorage.getItem("heltch.workout.timer")!));
    expect(fresh.accumulated).toBe(0);
    expect(fresh.baseSec).toBe(0);
    expect(fresh.pausedAt === null).toBe(!hideVideos);
    expect(await page.evaluate(() => localStorage.getItem("heltch.workout.finished"))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem("heltch.workout.saved"))).toBeNull();
    await page.reload();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("heltch.workout.timer")!).sessionId)).toBe(fresh.sessionId);
    // 초기화 뒤 측정한 5초만 더해지고 기존 120초는 유지되어야 한다.
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("heltch.workout.timer")!);
      localStorage.setItem("heltch.workout.timer", JSON.stringify({ ...state, pausedAt: Date.now(), accumulated: 5_000 }));
    });
    await page.reload();
    // 영상 모드에서도 진행을 저장하려면 설정에 따라 표시되는 타이머 버튼을 이용한다.
    await dbQuery("update public.profiles set hide_exercise_videos=true where user_id=(select id from auth.users where email=$1)", [email]);
    await page.reload();
    await page.getByRole("button", { name: "정지하고 시간 저장", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "저장", exact: true }).click();
    await expect(page.getByRole("button", { name: "운동 시작", exact: true })).toBeVisible();
    const stored = await dbQuery<{ duration_sec: number }>("select duration_sec from public.workout_sessions where user_id=(select id from auth.users where email=$1)", [email]);
    expect(stored[0].duration_sec).toBe(125);
  });
}

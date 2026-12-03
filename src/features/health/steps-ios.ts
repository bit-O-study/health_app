import { seoulYmdOf } from "@/features/health/steps-bucket";

/**
 * 아이폰 걸음수 — Apple 건강(HealthKit)에서 읽는다(2026-12-03).
 * 안드로이드는 Health Connect(steps-native.ts)이고, 이 파일은 같은 화면(걸음수·캘린더 반영)이
 * 아이폰에서도 되게 하는 쪽이다. 플러그인은 `@capgo/capacitor-health`(iOS 전용).
 *
 * ⚠ HealthKit 은 **읽기 권한을 거부했는지 알려 주지 않는다**(개인정보 보호 설계). 그래서
 * 권한창을 한 번 통과한 기기만 "연결됨"으로 표시하고(아래 플래그), 걸음수가 0이면 0으로 보여 준다.
 */

export const IOS_STEPS_FLAG = "helssu.steps.ios-connected";
/** 진입/동기화 때 함께 백필하는 과거 일수(캘린더가 날짜별로 채워지게). */
export const IOS_BACKFILL_DAYS = 7;

export type AggregatedSample = { startDate: string; endDate?: string; value: number };

/** 일 단위 집계 → 서울 날짜별 걸음수. 같은 날이 여러 개면 합치고, 0 이하·NaN 은 버린다. */
export function bucketIosSteps(samples: readonly AggregatedSample[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const sample of samples) {
    if (!Number.isFinite(sample.value) || sample.value <= 0) continue;
    const ymd = seoulYmdOf(new Date(sample.startDate));
    if (!ymd) continue;
    out[ymd] = (out[ymd] ?? 0) + Math.round(sample.value);
  }
  return out;
}

export function iosStepsConnected(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(IOS_STEPS_FLAG) === "1";
  } catch {
    return false;
  }
}

export function markIosStepsConnected(): void {
  try {
    localStorage.setItem(IOS_STEPS_FLAG, "1");
  } catch {
    /* 저장소를 못 써도 걸음수 읽기는 된다 — 다음 진입 때 버튼이 다시 보일 뿐 */
  }
}

/** 최근 며칠의 일별 걸음수(서울 날짜 기준). 권한창은 띄우지 않는다. */
export async function readIosSteps(now: Date = new Date()): Promise<Record<string, number>> {
  const { Health } = await import("@capgo/capacitor-health");
  const start = new Date(now.getTime() - IOS_BACKFILL_DAYS * 86_400_000);
  const { samples } = await Health.queryAggregated({
    dataType: "steps",
    startDate: start.toISOString(),
    endDate: now.toISOString(),
    bucket: "day",
    aggregation: "sum",
  });
  return bucketIosSteps(samples);
}

export type IosConnect = { ok: true; byDay: Record<string, number> } | { ok: false; reason: string };

/** 사용자가 버튼을 눌렀을 때만 — 권한창을 띄우고 첫 동기화까지. */
export async function connectIosSteps(): Promise<IosConnect> {
  try {
    const { Health } = await import("@capgo/capacitor-health");
    if (!(await Health.isAvailable()).available) {
      return { ok: false, reason: "이 기기에서는 Apple 건강을 사용할 수 없어요" };
    }
    await Health.requestAuthorization({ read: ["steps"], write: [] });
    markIosStepsConnected();
    return { ok: true, byDay: await readIosSteps() };
  } catch (e) {
    return { ok: false, reason: "오류: " + (e instanceof Error ? e.message : String(e)) };
  }
}

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// 운동 1개 완료마다 그날 누적 시간을 '이중 가산 없이' 더하기 위한 delta 계산.
// timer-store 는 client 모듈이라 node 환경에선 window/localStorage 를 스텁한다.

type LS = {
  getItem: (k: string) => string | null;
  setItem: (k: string, v: string) => void;
  removeItem: (k: string) => void;
};

function installStorage() {
  const store = new Map<string, string>();
  const ls: LS = {
    getItem: (k) => (store.has(k) ? store.get(k)! : null),
    setItem: (k, v) => void store.set(k, v),
    removeItem: (k) => void store.delete(k),
  };
  (globalThis as unknown as { window: unknown }).window = globalThis;
  (globalThis as unknown as { localStorage: LS }).localStorage = ls;
}

// 일시정지 상태(pausedAt!=null)면 elapsedMs = accumulated → 시간을 결정적으로 제어.
function pausedState(forDate: string, accumulatedMs: number) {
  return { startedAt: 0, pausedAt: 1, accumulated: accumulatedMs, forDate };
}

let mod: typeof import("@/features/workout-timer/timer-store");

beforeEach(async () => {
  installStorage();
  // 모듈 캐시를 비워 매 테스트 깨끗한 localStorage 스텁을 쓰게 한다.
  await import("vitest").then(({ vi }) => vi.resetModules());
  mod = await import("@/features/workout-timer/timer-store");
});

afterEach(() => {
  vi.useRealTimers();
  delete (globalThis as Record<string, unknown>).window;
  delete (globalThis as Record<string, unknown>).localStorage;
});

describe("takeUnsavedDelta", () => {
  it("첫 호출은 경과 전체를 delta 로 주고, 바로 다시 부르면 0(null)", () => {
    const s = pausedState("2026-06-10", 10_000); // 10초
    const first = mod.takeUnsavedDelta(s);
    expect(first).toEqual({ forDate: "2026-06-10", deltaSec: 10 });
    // 같은 경과로 다시 → 더 올릴 게 없음
    expect(mod.takeUnsavedDelta(s)).toBeNull();
  });

  it("시간이 더 흐른 만큼만 delta 로 더한다(이중 가산 없음)", () => {
    expect(mod.takeUnsavedDelta(pausedState("2026-06-10", 10_000))).toEqual({
      forDate: "2026-06-10",
      deltaSec: 10,
    });
    // 25초까지 늘면 추가 15초만
    expect(mod.takeUnsavedDelta(pausedState("2026-06-10", 25_000))).toEqual({
      forDate: "2026-06-10",
      deltaSec: 15,
    });
  });

  it("clearSavedMark 후엔 다시 경과 전체를 delta 로 준다(새 세션)", () => {
    mod.takeUnsavedDelta(pausedState("2026-06-10", 30_000));
    mod.clearSavedMark();
    expect(mod.takeUnsavedDelta(pausedState("2026-06-10", 30_000))).toEqual({
      forDate: "2026-06-10",
      deltaSec: 30,
    });
  });

  it("forDate 가 다르면 기준이 0 으로 리셋된다(자정 롤오버)", () => {
    mod.takeUnsavedDelta(pausedState("2026-06-10", 40_000)); // 어제분 40초 저장
    // 새 날짜는 0 기준 → 12초면 12초 전체
    expect(mod.takeUnsavedDelta(pausedState("2026-06-11", 12_000))).toEqual({
      forDate: "2026-06-11",
      deltaSec: 12,
    });
  });

  it("타이머가 없으면 null", () => {
    expect(mod.takeUnsavedDelta(null)).toBeNull();
  });
});

// 회귀: 전체 완료로 세션이 끝난 뒤 완료를 취소하고 다시 시작하면 타이머가 00:00 부터
// 다시 흘러 "운동시간이 초기화"된 것처럼 보였다. 같은 날이면 끝낸 누적에서 이어 간다.
describe("startSessionState (같은 날 이어 시작)", () => {
  it("같은 날 끝낸 기록이 있으면 그 초에서 이어 간다", () => {
    const { state, savedMark } = mod.startSessionState(
      { forDate: "2026-09-25", totalSec: 2400 },
      "2026-09-25",
      1_000,
      "sid",
    );
    expect(state.accumulated).toBe(2_400_000);
    expect(state.baseSec).toBe(2400);
    expect(state.pausedAt).toBeNull();
    expect(savedMark).toEqual({ forDate: "2026-09-25", savedSec: 2400 });
  });

  it("날짜가 다르거나 기록이 없으면 0 부터", () => {
    for (const f of [null, { forDate: "2026-09-24", totalSec: 2400 }]) {
      const { state, savedMark } = mod.startSessionState(f, "2026-09-25", 1_000, "sid");
      expect(state.accumulated).toBe(0);
      expect(state.baseSec).toBe(0);
      expect(savedMark).toBeNull();
    }
  });

  it("이어 시작해도 이미 DB 에 올린 시간은 다시 더하지 않는다", () => {
    const { savedMark } = mod.startSessionState(
      { forDate: "2026-09-25", totalSec: 2400 },
      "2026-09-25",
      1_000,
      "sid",
    );
    mod.setSavedMark(savedMark!);
    // 40분에서 이어 5분 더 → 5분(300초)만 새로 올린다.
    expect(mod.takeUnsavedDelta(pausedState("2026-09-25", 2_700_000))).toEqual({
      forDate: "2026-09-25",
      deltaSec: 300,
    });
  });

  it("끝낸 기록은 저장소에 남았다가 다시 읽힌다", () => {
    mod.writeFinished({ forDate: "2026-09-25", totalSec: 90 });
    expect(mod.readFinished()).toEqual({ forDate: "2026-09-25", totalSec: 90 });
  });
});

describe("resetSessionTimer (전체 운동시간 초기화)", () => {
  it.each([null, 1_000])("실행/일시정지 상태를 유지하고 새로고침해도 0부터 복원한다 (%s)", (pausedAt) => {
    vi.useFakeTimers();
    vi.setSystemTime(10_000);
    const old = { ...pausedState("2026-12-01", 600_000), pausedAt, baseSec: 300, sessionId: "old" };
    mod.setSavedMark({ forDate: old.forDate, savedSec: 450 });
    mod.writeFinished({ forDate: old.forDate, totalSec: 300 });
    const fresh = mod.resetSessionTimer(old, "2026-12-01", 10_000, "new");
    expect(fresh).toEqual({ sessionId: "new", startedAt: 10_000, pausedAt: pausedAt === null ? null : 10_000,
      accumulated: 0, forDate: "2026-12-01", baseSec: 0, lastSeenAt: 10_000 });
    expect(mod.readTimer()).toEqual(fresh);
    expect(mod.readFinished()).toBeNull();
    expect(mod.elapsedMs(mod.readTimer())).toBe(0);
    vi.advanceTimersByTime(5_000);
    expect(mod.elapsedMs(mod.readTimer())).toBe(pausedAt === null ? 5_000 : 0);
    // 이전 저장 기준(450초)이 새 측정 5초의 저장을 막으면 안 된다.
    expect(mod.takeUnsavedDelta({ ...fresh, pausedAt: 15_000, accumulated: 5_000 })).toEqual({ forDate: "2026-12-01", deltaSec: 5 });
    expect(mod.takeUnsavedDelta({ ...fresh, pausedAt: 15_000, accumulated: 5_000 })).toBeNull();
    expect(old.accumulated).toBe(600_000);
  });

  it("자정을 넘겼으면 초기화 시 오늘 날짜로 새로 측정한다", () => {
    const fresh = mod.resetSessionTimer(pausedState("2026-11-30", 600_000), "2026-12-01", 10_000, "new");
    expect(fresh.forDate).toBe("2026-12-01");
    expect(fresh.accumulated).toBe(0);
  });
});

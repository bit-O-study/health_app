import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  readTimer,
  resetSessionTimer,
  writeTimer,
  type TimerState,
} from "@/features/workout-timer/timer-store";

const bridge = vi.hoisted(() => ({
  getPlatform: vi.fn(),
  isPluginAvailable: vi.fn(),
  update: vi.fn(),
}));

vi.mock("@capacitor/core", () => ({
  Capacitor: bridge,
  registerPlugin: () => ({ update: bridge.update }),
}));

const date = "2026-12-21";
const now = Date.parse("2026-12-21T12:00:00Z");
const running: TimerState = {
  forDate: date,
  startedAt: now - 5_000,
  pausedAt: null,
  accumulated: 120_000,
};

beforeEach(() => {
  const storage = new Map<string, string>();
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  bridge.getPlatform.mockReturnValue("android");
  bridge.isPluginAvailable.mockReturnValue(true);
  bridge.update.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("운동 타이머 라이브 알림", () => {
  it("본세트 초기화가 앱과 라이브 알림에 같은 시작 시각을 전달한다", () => {
    writeTimer(running);
    expect(bridge.update).toHaveBeenNthCalledWith(1, { runningSince: now - 125_000 });

    const reset = resetSessionTimer(running, date, now, "new");

    expect(readTimer()).toEqual(reset);
    expect(reset.accumulated).toBe(0);
    expect(bridge.update).toHaveBeenNthCalledWith(2, { runningSince: reset.startedAt });
  });

  it("일시정지와 초기화 시간을 표시하고 재개와 종료를 반영한다", () => {
    const paused = { ...running, pausedAt: now, accumulated: 125_000 };
    writeTimer(paused);
    expect(bridge.update).toHaveBeenLastCalledWith({ pausedElapsed: "02:05" });

    const reset = resetSessionTimer(paused, date, now, "new");
    expect(bridge.update).toHaveBeenLastCalledWith({ pausedElapsed: "00:00" });

    writeTimer({ ...reset, startedAt: now + 5_000, pausedAt: null });
    expect(bridge.update).toHaveBeenLastCalledWith({ runningSince: now + 5_000 });

    writeTimer(null);
    expect(bridge.update).toHaveBeenLastCalledWith({});
  });

  it("타임스탬프 갱신만으로는 라이브 알림을 덮어쓰지 않는다", () => {
    writeTimer({ ...running, lastSeenAt: now }, { syncNotification: false });
    expect(readTimer()?.lastSeenAt).toBe(now);
    expect(bridge.update).not.toHaveBeenCalled();
  });

  it("웹과 이전 앱은 네이티브 브리지 없이 타이머를 사용한다", () => {
    bridge.getPlatform.mockReturnValueOnce("web");
    writeTimer(running);
    bridge.isPluginAvailable.mockReturnValue(false);
    writeTimer(running);
    expect(bridge.update).not.toHaveBeenCalled();
    expect(readTimer()).toEqual(running);
  });
});

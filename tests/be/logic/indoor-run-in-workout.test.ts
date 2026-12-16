import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_RUN_MIN,
  FACE_MAX_AGE_MS,
  RUNNING_INTENSITY_MIN,
  accrueRunSeconds,
  clockLabel,
  isIndoorRunItem,
  isRunningNow,
  runProgress,
  targetSeconds,
} from "@/features/workout-timer/indoor-run-progress";

const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");

describe("운동 모드 속 실내 런닝 — 뛰는 동안만 시간이 찬다", () => {
  it("워밍업·마무리의 '런닝' 항목에만 나온다", () => {
    expect(isIndoorRunItem({ kind: "cooldown", itemId: "running" })).toBe(true);
    expect(isIndoorRunItem({ kind: "warmup", itemId: "running" })).toBe(true);
    expect(isIndoorRunItem({ kind: "cooldown", itemId: "cycling" })).toBe(false);
    expect(isIndoorRunItem({ kind: "main", itemId: "running" })).toBe(false);
    expect(isIndoorRunItem(null)).toBe(false);
  });

  it("얼굴이 보이고 흔들림이 기준 이상이어야 '뛰는 중'", () => {
    const now = 10_000;
    expect(isRunningNow(RUNNING_INTENSITY_MIN, now - 100, now)).toBe(true);
    expect(isRunningNow(RUNNING_INTENSITY_MIN - 0.01, now - 100, now)).toBe(false);
    expect(isRunningNow(0.9, now - FACE_MAX_AGE_MS - 1, now)).toBe(false);
    expect(isRunningNow(0.9, 0, now)).toBe(false);
  });

  it("뛰는 중에만 시간을 더하고, 한 번에 2초 넘게는 더하지 않는다", () => {
    expect(accrueRunSeconds(10, true, 500)).toBe(10.5);
    expect(accrueRunSeconds(10, false, 500)).toBe(10);
    expect(accrueRunSeconds(10, true, 60_000)).toBe(12);
    expect(accrueRunSeconds(10, true, -5)).toBe(10);
  });

  it("목표는 루틴의 런닝 시간, 없으면 10분", () => {
    expect(targetSeconds(15)).toBe(900);
    expect(targetSeconds(null)).toBe(DEFAULT_RUN_MIN * 60);
    expect(targetSeconds(0)).toBe(600);
  });

  it("진행률·시간 표시", () => {
    expect(runProgress(300, 600)).toBe(0.5);
    expect(runProgress(900, 600)).toBe(1);
    expect(runProgress(10, 0)).toBe(0);
    expect(clockLabel(372)).toBe("6:12");
    expect(clockLabel(600)).toBe("10:00");
  });
});

describe("화면 연결", () => {
  it("운동 모드가 런닝 차례에 실내 런닝 패널을 띄우고, 다 차면 그 항목을 완료한다", () => {
    const gw = read("src/features/workout-timer/guided-workout.tsx");
    expect(gw).toContain("isIndoorRunItem(item) ? (");
    expect(gw).toContain("<IndoorRunPanel key={item.rowId} durationMin={item.durationMin} onFinished={complete}");
  });

  it("패널은 3D 게임을 쓰지 않고, 끝나거나 떠나면 카메라·인식 모델을 놓는다", () => {
    const panel = read("src/features/workout-timer/indoor-run-panel.tsx");
    expect(panel).not.toMatch(/running-game|zen-scene|three/);
    expect(panel).toContain("useEffect(() => stopCamera, [])");
    expect(panel).toContain("landmarkerRef.current?.close?.()");
    expect(panel).toContain("getTracks().forEach((t) => t.stop())");
  });

  it("운동 앱 '오늘' 메뉴에는 런닝 버튼이 없다", () => {
    const menu = read("src/features/routine/components/today-focus-menu.tsx");
    // 버튼 글자(줄 단독)와 런닝으로 보내는 코드가 없어야 한다 — 위 주석의 설명은 괜찮다.
    expect(menu).not.toMatch(/^\s+(실내 런닝|야외 런닝|지난번처럼 달리기)$/m);
    expect(menu).not.toMatch(/run-like-last|runHref|runToday|deferRoutineOneDayAction|lastRunLabel/);
    const page = read("src/app/routine/page.tsx");
    expect(page).not.toContain("getLastRunSetting");
    expect(page).not.toContain("TodayFocusMenuWithLastRun");
  });

  it("런닝 앱의 '런닝 시작'은 실외 런닝만 — 모드 고르기·3D 게임 없음", () => {
    const gate = read("src/features/running/running-mobile-gate.tsx");
    expect(gate).not.toContain("RunningGame");
    expect(gate).not.toContain("setMode(");
    expect(gate).toContain("return <OutdoorRun onExit={exitToHome}");
    expect(gate).toContain('RUNNING_APP_HOME = "/routine/running-records"');
    const page = read("src/app/running/page.tsx");
    expect(page).not.toContain("initialMode");
  });
});

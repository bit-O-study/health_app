import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_RUN_MIN,
  clockLabel,
  isIndoorRunItem,
  MIN_RUN_RECORD_SEC,
  recordedLabel,
  recordedMinutes,
  runProgress,
  targetSeconds,
} from "@/features/workout-timer/indoor-run-progress";
import { runRowHeadline } from "@/features/running/run-records-view";

const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");

describe("운동 모드 속 런닝머신 — 목표·표시", () => {
  it("워밍업·마무리의 '런닝' 항목에만 나온다", () => {
    expect(isIndoorRunItem({ kind: "cooldown", itemId: "running" })).toBe(true);
    expect(isIndoorRunItem({ kind: "warmup", itemId: "running" })).toBe(true);
    expect(isIndoorRunItem({ kind: "cooldown", itemId: "cycling" })).toBe(false);
    expect(isIndoorRunItem({ kind: "main", itemId: "running" })).toBe(false);
    expect(isIndoorRunItem(null)).toBe(false);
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

  it("결과 카드·기록 — 뛴 만큼(6분 12초 → 6분), 1분 미만도 운동 기록은 1분, 런닝 기록은 60초부터", () => {
    expect(recordedLabel(372)).toBe("6분 12초");
    expect(recordedLabel(600)).toBe("10분");
    expect(recordedLabel(42)).toBe("42초");
    expect(recordedMinutes(372)).toBe(6);
    expect(recordedMinutes(20)).toBe(1);
    expect(recordedMinutes(630)).toBe(11);
    expect(MIN_RUN_RECORD_SEC).toBe(60);
  });

  it("런닝 기록 줄 — 거리 없이 걸음만 남은 실내 기록은 걸음으로 보인다", () => {
    expect(runRowHeadline({ distanceM: 0, stepCount: 1034 })).toBe("1,034걸음");
    expect(runRowHeadline({ distanceM: 5230, stepCount: null })).toBe("5.23km");
    expect(runRowHeadline({ distanceM: 0 })).toBe("0.00km");
  });
});

describe("화면 연결", () => {
  it("설정이 켜져 있으면 런닝 차례 영상 자리에 런닝머신 패널", () => {
    const gw = read("src/features/workout-timer/guided-workout.tsx");
    expect(gw).toContain("const indoorRunActive = indoorRun && !!item && item.kind !== \"main\" && isIndoorRunItem(item);");
    // 영상(ItemVisual) 자리를 패널이 대신한다.
    expect(gw).toMatch(/\{indoorRunActive \? \(\n\s+<IndoorRunPanel[\s\S]{0,900}\) : \(\n\s+<>\n\s+<NextVideoPreload/);
    expect(gw).toContain("onRecord={completeIndoorRun}");
    expect(gw).toContain("weightKg={weightKg}");
    // 위쪽 일시정지와 런닝이 같이 멈추고 같이 돈다.
    expect(gw).toContain("sessionPaused={!running}");
    expect(gw).toContain("onSessionResume={onPauseResume}");
    expect(gw).toContain("initialSpeed={item.speed}");
    expect(gw).toContain("initialIncline={item.incline}");
  });

  it("완료하면 실제 시간·평균 속도·경사·칼로리 기록, 런닝 기록은 1분 이상", () => {
    const gw = read("src/features/workout-timer/guided-workout.tsx");
    expect(gw).toContain("durationMin: recordedMinutes(result.runSec)");
    expect(gw).toMatch(/speed: result\.avgKmh,\n\s+incline: result\.incline,/);
    expect(gw).toContain("clientSessionId: result.clientSessionId,");
    expect(gw).toContain("if (result.runSec >= MIN_RUN_RECORD_SEC) {");
    expect(gw).toMatch(/mode: "indoor",[\s\S]{0,450}distanceM: result.distanceM,[\s\S]{0,200}caloriesKcal: result.caloriesKcal,\n\s+context: null,\n\s+fromWorkout: true,/);
  });

  it("설정은 계정에 — 개인설정 스위치 → profiles.indoor_run_mode → 운동 모드까지 이어진다", () => {
    const actions = read("src/features/profile/actions.ts");
    expect(actions).toContain("indoorRunMode: \"indoor_run_mode\"");
    const settings = read("src/app/settings/personal/page.tsx");
    expect(settings).toContain("prefKey=\"indoorRunMode\"");
    expect(settings).toContain("title=\"런닝머신은 기록 화면으로\"");
    expect(read("src/features/profile/data-access.ts")).toContain("indoorRunMode: row.indoor_run_mode !== false");
    expect(read("src/app/routine/page.tsx")).toContain("indoorRun={profile?.indoorRunMode ?? true}");
    expect(read("src/features/routine/components/today-exercises.tsx")).toContain("indoorRun={indoorRun}");
    expect(read("src/features/workout-timer/workout-session-timer.tsx")).toContain("indoorRun={indoorRun}");
    const schema = read("supabase/schema.sql");
    expect(schema).toContain("add column if not exists indoor_run_mode boolean not null default true");
    expect(schema).toContain("add column if not exists step_count integer");
  });

  it("패널 — 숨은 동안의 시간은 돌아와서 한 번에 세고, 닫아도 이어하기로 남는다", () => {
    const panel = read("src/features/workout-timer/indoor-run-panel.tsx");
    expect(panel).toContain('if (document.visibilityState === "visible") latest.current.advance();');
    expect(panel).toContain('if (document.visibilityState === "hidden") latest.current.save();');
    expect(panel).toContain("목표 달성! 더 뛰어도 좋아요");
  });

  it("3D 는 iframe 안에만 — 앱 묶음에 three 를 끌어오지 않는다", () => {
    for (const f of ["indoor-run-panel", "indoor-run-sheets", "treadmill-scene-view"]) {
      expect(read(`src/features/workout-timer/${f}.tsx`)).not.toMatch(/from "(three|@react-three)|running-game|zen-scene/);
    }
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
    expect(gate).toContain('RUNNING_APP_HOME = "/run"');
    const page = read("src/app/running/page.tsx");
    expect(page).not.toContain("initialMode");
  });
});

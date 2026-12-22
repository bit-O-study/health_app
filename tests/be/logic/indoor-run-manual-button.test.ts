import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * 2026-12-22 사용자: "수동 완료 버튼인지 모르겠어", "걸음수는 필요없어",
 * "발끝까지 필요 없게, 잘 보이게 세팅해 달라는 문구로", "시작 버튼 밑에 있으니까 불편",
 * "전체적으로 다시 디자인", "운동 이름도 실내 런닝이 아니라 런닝머신으로".
 */
const panel = readFileSync("src/features/workout-timer/indoor-run-panel.tsx", "utf8");
const form = readFileSync("src/features/workout-timer/indoor-run-manual-form.tsx", "utf8");
const gait = readFileSync("src/features/workout-timer/indoor-gait.ts", "utf8");
const catalog = readFileSync("src/features/routine/conditioning-catalog.ts", "utf8");

describe("런닝머신 화면", () => {
  it("카메라 시작과 수동 입력은 나란히 같은 크기의 두 칸", () => {
    const group = panel.slice(panel.indexOf('aria-label="기록 방법"'));
    expect(panel).toContain('<div className="grid grid-cols-2 gap-2" role="group" aria-label="기록 방법">');
    expect(group.indexOf('data-testid="indoor-run-start"')).toBeLessThan(group.indexOf('data-testid="indoor-run-direct"'));
    expect(group).toContain(">수동 입력</span>");
    expect(group).toContain("<SlidersHorizontal");
    expect(panel).not.toContain("높이 · 속도 · 시간으로 수동 완료");
  });

  it("발끝·어깨부터 같은 자세 요구 없이 '잘 보이게 세워 달라'는 안내", () => {
    expect(panel).not.toContain("발끝");
    expect(gait).not.toMatch(/"[^"]*발끝[^"]*"/);
    expect(gait).toContain('"카메라에 몸이 잘 보이도록 휴대폰을 세워 주세요"');
    expect(panel).toContain("화면 속 내 모습을 보며 몸이 잘 보이게 맞춰요.");
  });

  it("걸음 수·걸음/분을 보이지 않는다", () => {
    expect(panel).not.toContain("indoor-run-steps");
    expect(panel).not.toContain("추정 걸음");
    expect(panel).not.toContain("걸음/분");
    expect(form).not.toContain("걸음 수는 기록하지 않아요");
  });

  it("이름은 런닝머신 — 화면 제목·운동 항목·운동 기록 메모", () => {
    expect(panel).toContain('<h2 className="text-xl font-bold">런닝머신</h2>');
    expect(panel).not.toContain("실내 걷기 · 런닝");
    expect(catalog).toMatch(/id: "running",\s*name: "런닝머신",/);
    expect(readFileSync("src/features/workout-timer/guided-workout.tsx", "utf8")).toContain("`런닝머신${result.tracking === \"manual\" ? \" (수동)\" : \"\"}");
  });

  it("시간 카드에 굵은 진행 막대, 목표(분·속도·경사)를 머리에", () => {
    expect(panel).toContain('role="progressbar"');
    expect(panel).toContain('aria-label="운동 목표 진행률"');
    expect(panel).toContain("`목표 ${Math.max(1, Math.round(target / 60))}분`");
  });
});

describe("런닝머신 카메라 — 순서대로 (2026-12-22 '내가 어떻게 보이는지', '순차적으로')", () => {
  it("① 준비 → ② 위치 맞추기 → ③ 기록 → ④ 완료, 단계 표시줄", () => {
    expect(panel).toContain('type Phase = "ready" | "loading" | "framing" | "running" | "paused" | "done" | "error";');
    expect(panel).toContain('["위치 맞추기", "기록", "완료"]');
    expect(panel).toContain('aria-current={i === stepAt ? "step" : undefined}');
  });

  it("카메라를 켜면 바로 기록하지 않고 위치 맞추기 — '이대로 시작'을 눌러야 시간이 쌓인다", () => {
    expect(panel).toContain('changePhase("framing");');
    expect(panel).not.toMatch(/setHint\(gaitHint\("no-body"\)\);\s*beginTicker\(target\);/);
    expect(panel).toContain('if (phaseRef.current === "running")\n          gait.current = feedGait(gait.current, ts, observation);');
    expect(panel).toContain('data-testid="indoor-run-begin"');
    expect(panel).toContain("onClick={confirmStart}");
  });

  it("내 모습 위에 인식된 몸 선을 그리고, 상태를 위에 띄운다", () => {
    expect(panel).toContain("drawPose(overlayRef.current, v, pose);");
    expect(panel).toContain("<canvas\n          ref={overlayRef}");
    expect(panel).toContain('"몸이 잘 보여요"');
    expect(panel).toContain('"상체만 보여요 · 지금은 다리까지 보여야 시간이 쌓여요"');
  });

  it("위치 맞추는 중에 화면을 떠나면 일시정지(카메라를 놓는다)", () => {
    expect(panel).toMatch(/phaseRef\.current === "loading" \|\|\s*phaseRef\.current === "framing"\)\s*\)\s*pause\(\);/);
  });
});

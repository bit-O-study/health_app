import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

// 배포 서버(Windows)는 CRLF 로 체크아웃한다 — 줄바꿈을 맞춰 읽는다.
const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");

/**
 * 2026-12-22 사용자: "수동 완료 버튼인지 모르겠어", "걸음수는 필요없어",
 * "발끝까지 필요 없게, 잘 보이게 세팅해 달라는 문구로", "시작 버튼 밑에 있으니까 불편",
 * "전체적으로 다시 디자인", "운동 이름도 실내 런닝이 아니라 런닝머신으로",
 * "내가 어떻게 보여지는지는 보여줘야지", "순차적 사고로", "기존 운동모드 구조는 최대한 가져가야지".
 */
const panel = read("src/features/workout-timer/indoor-run-panel.tsx");
const form = read("src/features/workout-timer/indoor-run-manual-form.tsx");
const gait = read("src/features/workout-timer/indoor-gait.ts");
const catalog = read("src/features/routine/conditioning-catalog.ts");

const gw = read("src/features/workout-timer/guided-workout.tsx");

describe("런닝머신 화면", () => {
  it("카메라 켜기와 수동 입력이 시간 카드 안에 나란히", () => {
    const row = panel.slice(panel.indexOf('data-testid="indoor-run-start"') - 400);
    expect(row.indexOf('data-testid="indoor-run-start"')).toBeLessThan(row.indexOf('data-testid="indoor-run-direct"'));
    expect(panel).toContain('"카메라 켜기"');
    expect(panel).toMatch(/<SlidersHorizontal aria-hidden="true" size=\{15\} \/>\n\s+수동 입력/);
    expect(panel).not.toContain("높이 · 속도 · 시간으로 수동 완료");
  });

  it("발끝까지 요구하지 않고 '잘 보이게 세워 달라'는 안내", () => {
    expect(panel).not.toContain("발끝");
    expect(gait).not.toMatch(/"[^"]*발끝[^"]*"/);
    expect(gait).toContain('"카메라에 상체가 잘 보이도록 휴대폰을 세워 주세요"');
    expect(panel).toContain("카메라를 켜면 위에 내 모습이 보여요");
  });

  it("걸음 수·걸음/분을 보이지 않는다", () => {
    expect(panel).not.toContain("indoor-run-steps");
    expect(panel).not.toContain("추정 걸음");
    expect(panel).not.toContain("걸음/분");
    expect(form).not.toContain("걸음 수는 기록하지 않아요");
  });

  it("이름은 런닝머신 — 운동 항목·운동 기록 메모(제목은 운동 모드 이름 줄이 보여 준다)", () => {
    expect(panel).not.toContain("<h2");
    expect(catalog).toMatch(/id: "running",\s*name: "런닝머신",/);
    expect(gw).toContain("`런닝머신${result.tracking === \"manual\" ? \" (수동)\" : \"\"}");
  });

  it("시간 카드 — 플랭크 타이머와 같은 모양, 진행 막대와 목표", () => {
    expect(panel).toContain('role="progressbar"');
    expect(panel).toContain('aria-label="운동 목표 진행률"');
    expect(panel).toContain('text-5xl font-medium tabular-nums tracking-tight');
    expect(panel).toContain("목표 ${clockLabel(target)}");
  });
});

describe("런닝머신 — 기존 운동 모드 구조 그대로", () => {
  it("런닝머신 차례엔 운동 영상을 띄우지 않고, 카메라를 켜면 영상 자리에 내 모습", () => {
    expect(gw).toContain("idle={<NextVideoPreload src={hasCurrentVideo ? null : preloadSrc} />}");
    const panelProps = gw.slice(gw.indexOf("<IndoorRunPanel"), gw.indexOf("/>", gw.indexOf("idle={")) + 2);
    expect(panelProps).not.toContain("<ItemVisual");
    expect(panel).toContain("{idle}");
    expect(panel).toContain('className={`absolute inset-0 h-full w-full object-contain [transform:scaleX(-1)] ${showCamera ? "" : "invisible"}`}');
  });

  it("시간 카드는 이름·속도·경사 줄 아래(플랭크 타이머 자리)에 그린다", () => {
    expect(gw).toContain('{indoorRunActive ? <div ref={setIndoorSlot} data-testid="indoor-run-slot" className="w-full" /> : null}');
    expect(gw.indexOf('data-testid="indoor-run-slot"')).toBeGreaterThan(gw.indexOf("<ConditioningSettings item={item} />"));
    expect(panel).toContain("createPortal(card, cardSlot)");
  });

  it("완료는 운동 모드의 '밀어서 완료' — 그때까지 쌓인 시간으로 기록", () => {
    expect(gw).toContain("onClick={indoorRunActive ? () => indoorRef.current?.complete() : complete}");
    expect(gw).not.toContain(") : indoorRunActive ? null : (");
    expect(panel).toContain("useImperativeHandle(handleRef, () => ({ complete }));");
    expect(panel).toMatch(/function complete\(\) \{\n\s+if \(disabled \|\| recorded.current\) return;\n\s+const s = totals\(\);\n\s+stopCamera\(\);\n\s+record\(s.seconds, s.steps\);/);
    expect(panel).not.toContain("indoor-run-next");
  });
});

describe("런닝머신 카메라 — 순서대로 (카메라 켜기 → 위치 맞추기 → 기록)", () => {
  it("카드 머리에 지금 단계", () => {
    expect(panel).toContain('type Phase = "ready" | "loading" | "framing" | "running" | "paused" | "done" | "error";');
    expect(panel).toContain('"1단계 · 카메라 켜기"');
    expect(panel).toContain('"2단계 · 위치 맞추기"');
    expect(panel).toContain('"3단계 · 기록"');
  });

  it("카메라를 켜면 바로 기록하지 않고 위치 맞추기 — '이대로 시작'을 눌러야 시간이 쌓인다", () => {
    expect(panel).toContain('changePhase("framing");');
    expect(panel).not.toMatch(/setHint\(gaitHint\("no-body"\)\);\s*beginTicker\(target\);/);
    expect(panel).toContain('if (phaseRef.current === "running")\n          gait.current = feedGait(gait.current, ts, observation);');
    expect(panel).toContain('data-testid="indoor-run-begin"');
    expect(panel).toContain("onClick={confirmStart}");
  });

  it("내 모습 위에 인식된 몸 선, 안 잡힐 때만 작게 '인식 실패' (2026-12-22 사용자)", () => {
    expect(panel).toContain("drawPose(overlayRef.current, v, pose);");
    expect(panel).toContain("<canvas\n            ref={overlayRef}");
    expect(panel).not.toContain("몸이 잘 보여요");
    expect(panel).not.toContain("상체만 보여요");
    expect(panel).toContain('data-testid="indoor-run-lost"');
    expect(panel).toMatch(/\{lost && showCamera && phase !== "loading" \? \(/);
    expect(panel).toContain("const LOST_AFTER_MS = 1500;");
    expect(panel).toContain("const nowLost = !ok && ts - (lostSince.current ?? ts) >= LOST_AFTER_MS;");
  });

  it("위치 맞추는 중에 화면을 떠나면 일시정지(카메라를 놓는다)", () => {
    expect(panel).toMatch(/phaseRef\.current === "loading" \|\|\s*phaseRef\.current === "framing"\)\s*\)\s*pause\(\);/);
  });
});

describe("영상 자리 안내 — 상체가 잘 보이게, 상체 흔들림으로 기록 (2026-12-22 사용자)", () => {
  it("카메라를 켜기 전 영상 자리에 세팅 안내와 기록 방식", () => {
    expect(panel).toContain('data-testid="indoor-run-guide"');
    expect(panel).toContain("상체가 잘 보이게 휴대폰을 세워 주세요");
    expect(panel).toContain("걷거나 뛸 때 상체가 흔들리는 것으로 시간이 기록돼요.");
    expect(panel).toMatch(/\{showCamera \? null : \(\s*<div\s*data-testid="indoor-run-guide"/);
  });

  it("안내대로 다리가 가려져도 어깨 흔들림으로 판정한다", () => {
    expect(gait).toContain('return observeUpper(pose) ?? legs;');
    expect(gait).toContain('if (mode === "upper" && side === -1) return { ...next, side };');
  });
});

describe("위치 맞추기 — 카메라 화면을 보면서 바로 시작", () => {
  it("framing 중엔 카메라 위에도 '이대로 시작'", () => {
    expect(panel).toContain('data-testid="indoor-run-begin-overlay"');
    expect(panel).toMatch(/\{phase === "framing" \? \(\s*<button[\s\S]{0,120}indoor-run-begin-overlay"\s*onClick=\{confirmStart\}/);
  });
});

describe("크기 고정 — 시작해도 화면 크기가 변하지 않게 (2026-12-22 사용자)", () => {
  it("영상 자리는 안내·준비·카메라가 한 상자, 높이 고정", () => {
    expect(panel).toContain('const STAGE = "h-[min(40vh,340px)]";');
    expect(panel).toContain("className={`${STAGE} relative mx-auto w-full max-w-md overflow-hidden bg-black`}");
    expect(panel).not.toMatch(/showCamera \? "" : "hidden"/);
    expect(panel).not.toContain("aspect-[");
  });

  it("시간 카드도 높이 고정 — 안내·오류는 두 줄 칸, 버튼 줄은 끝나도 자리 유지", () => {
    expect(panel).toContain('const CARD = "h-[232px]";');
    expect(panel).toContain("className={`${CARD} mt-4 flex");
    expect(panel).toContain("line-clamp-2 flex h-10 items-center");
    expect(panel).toContain('phase === "error" ? "indoor-run-error"');
    expect(panel).toContain('mt-1 flex h-10 items-center justify-center gap-2 ${phase === "done" ? "invisible" : ""}');
  });
});

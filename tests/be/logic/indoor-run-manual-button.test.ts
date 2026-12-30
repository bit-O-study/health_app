import { existsSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { config } from "@/proxy";

// 배포 서버(Windows)는 CRLF 로 체크아웃한다 — 줄바꿈을 맞춰 읽는다.
const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");

/**
 * 2026-12-29 사용자: "센서 이런거 없애버리고 그냥 속도, 경사도 이런거 수동 설정 가능하게 하고
 * 그걸 기준으로 km 계산해서 달리는거랑 뛴거리 계속 올라가게", "수동 완료 버튼 있어야되고", "1km 마다 맵 바뀌는거로".
 */
const panel = read("src/features/workout-timer/indoor-run-panel.tsx");
const sheets = read("src/features/workout-timer/indoor-run-sheets.tsx");
const view = read("src/features/workout-timer/treadmill-scene-view.tsx");
const scene = read("tools/treadmill-scene/scene.js");
const gw = read("src/features/workout-timer/guided-workout.tsx");

describe("런닝머신 화면 — 센서 없이 속도·경사 직접", () => {
  it("카메라·움직임 인식 코드가 없다", () => {
    for (const src of [panel, sheets, view]) expect(src).not.toMatch(/getUserMedia|mediapipe|카메라|걸음/);
    expect(existsSync("src/features/workout-timer/indoor-gait.ts")).toBe(false);
  });

  it("이름은 런닝머신", () => {
    expect(read("src/features/routine/conditioning-catalog.ts")).toMatch(/id: "running",\s*name: "런닝머신",/);
    expect(panel).toMatch(/<h2[^>]*>런닝머신<\/h2>/);
    expect(gw).toContain("`런닝머신 ${Math.round(result.runSec / 60)}분`");
  });

  it("진행 막대·거리·칼로리, '다음 풍경까지' 문구는 없다", () => {
    expect(panel).toContain('aria-label="운동 목표 진행률"');
    expect(panel).toContain('data-testid="indoor-run-km"');
    expect(panel).toContain('data-testid="indoor-run-kcal"');
    expect(panel + view).not.toContain("다음 풍경까지");
  });

  it("끝내기는 운동 모드 아래 '밀어서 런닝 끝내기' 하나 — 시트에서 확인해야 저장", () => {
    expect(gw).toContain("onClick={() => indoorRef.current?.complete()}");
    expect(gw.split("런닝 끝내기\n").length - 1).toBe(1);
    expect(panel).not.toMatch(/>\s*런닝 끝내기/);
    expect(sheets).toContain('data-testid="indoor-run-save"');
  });

  it("영상 자리·카드 높이는 단계와 상관없이 고정(2026-12-22 사용자)", () => {
    expect(panel).toContain("h-[clamp(150px,calc(100dvh-490px),300px)]");
    expect(panel).toContain('className="flex h-[148px]');
  });

  it("달린 기록이 있으면 스와이프로 넘어가지 않고, 넘기기 전에 묻는다", () => {
    expect(gw).toContain("if (indoorBusy || (e.pointerType");
    expect(gw).toContain("if (indoorBusy) setSkipRunAsk(true);");
  });
});

describe("3D 풍경 파일", () => {
  it("외부 서버를 부르지 않고, 친구 셋의 모델이 모두 있다", () => {
    const html = read("public/treadmill/scene.html");
    expect(html).not.toMatch(/https?:\/\//);
    expect(read("public/treadmill/scene.js")).not.toMatch(/jsdelivr|unpkg|googleapis/);
    const models = [...scene.matchAll(/"(models\/[^"]+)"/g)].map((m) => m[1]);
    expect(models).toHaveLength(3);
    for (const m of models) expect(existsSync(`public/treadmill/${m}`)).toBe(true);
    const keys = [...read("src/features/workout-timer/companion.ts").matchAll(/\{ key: "(\w+)", name/g)].map((m) => m[1]);
    for (const k of keys) expect(scene).toMatch(new RegExp(`\\b${k}: "models/`));
    expect(keys).toHaveLength(3);
  });

  it("로그인 확인(proxy)을 거치지 않는다 — 관리자 세션에서 /admin 으로 튕기지 않게", () => {
    const re = new RegExp(`^${config.matcher[0]}$`);
    expect(re.test("/treadmill/scene.html")).toBe(false);
    expect(re.test("/treadmill/models/haru.glb")).toBe(false);
    expect(re.test("/routine")).toBe(true);
  });
});

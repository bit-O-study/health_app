import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { IndoorRunHud, type IndoorRunHudProps } from "@/features/running/components/indoor-run-hud";

const base: IndoorRunHudProps = {
  distRef: { current: null },
  mapRef: { current: null },
  elapsedSec: 754,
  estimatedMeters: 312,
  soundOn: false,
  onToggleSound: () => {},
  speed: 8,
  incline: 1,
  onSpeed: () => {},
  onIncline: () => {},
  paused: false,
  onPauseToggle: () => {},
  onFinish: () => {},
};
const render = (over: Partial<IndoorRunHudProps> = {}) => renderToStaticMarkup(createElement(IndoorRunHud, { ...base, ...over }));

describe("실내 러닝 표시", () => {
  it("거리가 추정값임을 항상 밝힌다", () => {
    const html = render();
    expect(html).toContain("카메라 움직임 기준 추정 거리");
    expect(html).toContain("추정");
  });

  it("100m 진행: 300m 달성 · 다음 100m까지 88m, 진행 막대 12%", () => {
    const html = render();
    expect(html).toContain("300m 달성</p>");
    expect(html).toContain("다음 100m까지 88m");
    expect(html).toContain('aria-label="다음 100m 진행"');
    expect(html).toContain('aria-valuenow="12"');
  });

  it("100m 를 아직 못 채웠으면 달성 문구가 없다", () => {
    const html = render({ estimatedMeters: 40 });
    expect(html).not.toContain("m 달성</p>");
    expect(html).toContain("다음 100m까지 60m");
  });

  it("시간·기준 속도·경사가 보이고 조절 버튼 이름이 있다", () => {
    const html = render();
    expect(html).toContain("12:34");
    expect(html).toContain("8.0");
    for (const label of ["기준 속도 줄이기", "기준 속도 늘리기", "경사 줄이기", "경사 늘리기"]) {
      expect(html, label).toContain(`aria-label="${label}"`);
    }
  });

  it("효과음 버튼은 기본 꺼짐이고 상태를 알려 준다", () => {
    expect(render()).toContain('aria-label="100m 달성 효과음 꺼짐"');
    expect(render()).toContain('aria-pressed="false"');
    expect(render({ soundOn: true })).toContain('aria-label="100m 달성 효과음 켜짐"');
    expect(render({ soundOn: true })).toContain('aria-pressed="true"');
  });

  it("일시정지 ↔ 다시 시작, 종료는 꾹 눌러서만", () => {
    expect(render()).toContain('aria-label="일시정지"');
    expect(render({ paused: true })).toContain('aria-label="다시 시작"');
    expect(render()).toContain('aria-label="꾹 눌러 종료"');
  });

  it("거리·맵 이름 글자는 감지 루프가 직접 갈아 끼울 자리로 남아 있다", () => {
    const html = render();
    expect(html).toContain("0 m");
    expect(html).toContain("초원");
  });
});

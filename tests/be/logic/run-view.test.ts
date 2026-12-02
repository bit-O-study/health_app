import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { GeoPoint } from "@/features/running/geo";
import { OutdoorRunMetrics } from "@/features/running/components/outdoor-run-metrics";
import { OutdoorRunScreen, type OutdoorRunScreenProps } from "@/features/running/components/outdoor-run-screen";
import { headingOf, kmMarkers } from "@/features/running/live-map-geometry";
import { RING_CIRCUMFERENCE, ringOffset, sparkPath } from "@/features/running/run-view";

const at = (i: number, lat: number, lng = 127): GeoPoint => ({ lat, lng, t: 1_000 + i * 1_000 });
/** 위도 0.001° ≈ 111m — 북쪽으로 곧게 달린 경로. */
const straight = (n: number) => Array.from({ length: n }, (_, i) => at(i, 37.5 + i * 0.001));

describe("흐름 선과 달성 링", () => {
  it("두 점 미만이면 선이 없고, 있으면 높이 안에 들어온다", () => {
    expect(sparkPath([8], 132, 34)).toBeNull();
    const path = sparkPath([0, 5, 10, 5], 132, 34)!;
    expect(path.line.startsWith("M0.0,")).toBe(true);
    const ys = [...path.line.matchAll(/,(\d+\.\d)/g)].map((m) => Number(m[1]));
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(2);
    expect(Math.max(...ys)).toBeLessThanOrEqual(32);
    expect(path.area.endsWith("Z")).toBe(true);
  });

  it("음수·NaN 속도는 버린다", () => {
    expect(sparkPath([Number.NaN, -1, 4, 6], 100, 30)?.line.split("L").length).toBe(2);
  });

  it("링: 0이면 빈 링, 1이면 가득, 범위를 넘으면 잘라낸다", () => {
    expect(ringOffset(0)).toBeCloseTo(RING_CIRCUMFERENCE, 6);
    expect(ringOffset(1)).toBe(0);
    expect(ringOffset(2)).toBe(0);
    expect(ringOffset(-1)).toBeCloseTo(RING_CIRCUMFERENCE, 6);
    expect(ringOffset(Number.NaN)).toBeCloseTo(RING_CIRCUMFERENCE, 6);
  });
});

describe("지도 위 표시", () => {
  it("1km 마다 표시를 찍는다 — 2.5km 를 달리면 1·2", () => {
    const markers = kmMarkers(straight(24)); // 약 2.55km
    expect(markers.map((m) => m.km)).toEqual([1, 2]);
    expect(markers[0].lat).toBeGreaterThan(37.5);
  });

  it("끊긴 구간(일시정지)은 거리에 넣지 않는다", () => {
    const points = straight(6).map((p, i) => (i === 3 ? { ...p, breakBefore: true } : p));
    expect(kmMarkers(points)).toEqual([]);
    expect(kmMarkers([])).toEqual([]);
  });

  it("진행 방향: 북쪽으로 달리면 0°, 동쪽으로 달리면 90°", () => {
    expect(Math.round(headingOf(straight(5))!)).toBe(0);
    const east = Array.from({ length: 5 }, (_, i) => at(i, 37.5, 127 + i * 0.001));
    expect(Math.round(headingOf(east)!)).toBe(90);
  });

  it("거의 안 움직였으면 방향을 모른다", () => {
    expect(headingOf([at(0, 37.5), at(1, 37.50001)])).toBeNull();
    expect(headingOf([])).toBeNull();
  });
});

const base: OutdoorRunScreenProps = {
  signal: 3,
  voiceOn: true,
  onToggleVoice: () => {},
  meters: 3120,
  kmh: 10.5,
  seconds: 1068,
  pace: 342,
  trail: [9, 10, 11, 10.5],
  goal: { kind: "distance", meters: 5000 },
  points: straight(6),
  position: straight(6).at(-1)!,
  paused: null,
  signalLost: null,
  playing: true,
  onPauseToggle: () => {},
  onFinish: () => {},
};
const render = (over: Partial<OutdoorRunScreenProps> = {}) => renderToStaticMarkup(createElement(OutdoorRunScreen, { ...base, ...over }));

describe("야외 러닝 화면", () => {
  it("기록 카드 3장과 지도, 목표 줄, 두 버튼이 있다", () => {
    const html = render();
    for (const id of ["outdoor-run-metrics", "outdoor-pace", "outdoor-speed", "outdoor-distance", "outdoor-time", "live-run-map", "run-goal", "gps-signal"]) {
      expect(html, id).toContain(`data-testid="${id}"`);
    }
    expect(html).toContain('aria-label="일시정지"');
    expect(html).toContain('aria-label="꾹 눌러 종료"');
    expect(html).toContain('role="progressbar"');
  });

  it("세로는 [기록|지도] 두 칸, 가로는 지도가 오른쪽 전체를 쓴다", () => {
    const html = render();
    expect(html).toContain("grid-cols-2");
    expect(html).toContain("landscape:row-span-3");
    expect(html).toContain("landscape:col-start-1");
    expect(html).toContain("landscape:flex-row"); // 기록 카드가 가로에선 나란히
  });

  it("일시정지 중에는 다시 시작 버튼과 안내가 보인다", () => {
    const html = render({ paused: "manual" });
    expect(html).toContain('aria-label="다시 시작"');
    expect(html).toContain('data-testid="run-paused"');
    expect(html).toContain('data-kind="manual"');
    expect(render({ paused: "auto" })).toContain("자동 일시정지");
  });

  it("GPS 가 끊기면 안내를 띄우고, 끝난 뒤(요약 아래)에는 버튼·안내가 없다", () => {
    expect(render({ signal: 1, signalLost: "GPS 신호를 찾는 중이에요" })).toContain('data-testid="gps-signal-lost"');
    const done = render({ playing: false, signalLost: "x", paused: "manual" });
    expect(done).not.toContain("꾹 눌러 종료");
    expect(done).not.toContain("gps-signal-lost");
    expect(done).not.toContain("run-paused");
  });

  it("목표가 없으면 안내 문구만", () => {
    const html = render({ goal: { kind: "free" } });
    expect(html).toContain("나만의 페이스로 달려보세요");
    expect(html).not.toContain('data-testid="run-goal"');
  });

  it("음성 버튼은 상태에 맞는 이름을 가진다", () => {
    expect(render({ voiceOn: true })).toContain('aria-label="음성 끄기"');
    expect(render({ voiceOn: false })).toContain('aria-label="음성 켜기"');
  });
});

describe("기록 카드", () => {
  it("멈춘 상태: 페이스는 --'--, 목표가 없으면 링이 없다", () => {
    const html = renderToStaticMarkup(createElement(OutdoorRunMetrics, { meters: 0, kmh: 0, seconds: 0, pace: null }));
    expect(html).toContain("--&#x27;--&quot;");
    expect(html).not.toContain("stroke-dasharray=\"113");
  });

  it("목표가 있으면 달성 퍼센트 링이 그려진다", () => {
    const html = renderToStaticMarkup(createElement(OutdoorRunMetrics, { meters: 3120, kmh: 10.5, seconds: 1068, pace: 342, ratio: 0.62 }));
    expect(html).toContain("62%");
  });
});

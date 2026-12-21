import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  KAKAO_FALLBACK_KEY,
  chooseMapProvider,
  fallbackUntil,
  kakaoMapSdkUrl,
  osmZoomToKakaoLevel,
  parseFallbackUntil,
  routeSegments,
} from "@/features/running/map-provider";

const NOW = Date.parse("2026-12-15T13:30:00+09:00");

describe("실외 런닝 지도 제공처 — 카카오 먼저, 막히면 오픈소스", () => {
  it("키가 있고 막힌 기록이 없으면 카카오", () => {
    expect(chooseMapProvider({ key: "abc", fallbackUntil: null, now: NOW })).toBe("kakao");
  });

  it("키가 없거나 빈 값이면 오픈소스", () => {
    expect(chooseMapProvider({ key: undefined, fallbackUntil: null, now: NOW })).toBe("osm");
    expect(chooseMapProvider({ key: "  ", fallbackUntil: null, now: NOW })).toBe("osm");
  });

  it("막힌 날은 자정(한국 시간)까지 오픈소스, 다음 날엔 다시 카카오", () => {
    const until = fallbackUntil(NOW);
    expect(until).toBe(Date.parse("2026-12-16T00:00:00+09:00"));
    expect(chooseMapProvider({ key: "abc", fallbackUntil: until, now: NOW })).toBe("osm");
    expect(chooseMapProvider({ key: "abc", fallbackUntil: until, now: until })).toBe("kakao");
  });

  it("한국 시간 자정 직전·직후도 그날 기준", () => {
    expect(fallbackUntil(Date.parse("2026-12-15T23:59:00+09:00"))).toBe(Date.parse("2026-12-16T00:00:00+09:00"));
    expect(fallbackUntil(Date.parse("2026-12-16T00:01:00+09:00"))).toBe(Date.parse("2026-12-17T00:00:00+09:00"));
  });

  it("저장값이 깨져 있으면 무시", () => {
    expect(parseFallbackUntil(null)).toBeNull();
    expect(parseFallbackUntil("abc")).toBeNull();
    expect(parseFallbackUntil("-5")).toBeNull();
    expect(parseFallbackUntil("1765900000000")).toBe(1765900000000);
  });

  it("SDK 주소는 키를 인코딩하고 autoload=false", () => {
    expect(kakaoMapSdkUrl("a b&c")).toBe("https://dapi.kakao.com/v2/maps/sdk.js?appkey=a%20b%26c&autoload=false");
  });

  it("확대 단계 → 카카오 레벨(16 → 4, 범위 1~14)", () => {
    expect(osmZoomToKakaoLevel(16)).toBe(4);
    expect(osmZoomToKakaoLevel(18)).toBe(2);
    expect(osmZoomToKakaoLevel(13)).toBe(7);
    expect(osmZoomToKakaoLevel(25)).toBe(1);
  });

  it("경로는 일시정지·10초 넘는 공백에서 끊어 그린다", () => {
    const p = (t: number, extra = {}) => ({ lat: 37.5, lng: 127, t, ...extra });
    const segs = routeSegments([p(0), p(1000), p(2000, { breakBefore: true }), p(3000), p(20_000)]);
    expect(segs.map((s) => s.length)).toEqual([2, 2, 1]);
    expect(routeSegments([])).toEqual([]);
  });
});

describe("지도 화면 연결", () => {
  const map = readFileSync("src/features/running/components/live-run-map.tsx", "utf8");
  const kakao = readFileSync("src/features/running/components/kakao-run-map.tsx", "utf8");

  it("카카오가 실패하면 그날 막힘을 저장하고 오픈소스로 바꾼다", () => {
    expect(map).toContain("<KakaoRunMap");
    expect(map).toContain("onFail={kakaoFailed}");
    expect(map).toContain("KAKAO_FALLBACK_KEY");
    expect(map).toContain("setKakaoDown(true)");
    expect(KAKAO_FALLBACK_KEY).toBe("run-map-kakao-fallback-until");
  });

  it("오픈소스 지도 그림·출처 표시는 오픈소스일 때만", () => {
    expect(map).toContain('provider === "osm" && origin');
    expect(map).toContain('{provider === "osm" ? <a href="https://www.openstreetmap.org/copyright"');
  });

  it("카카오 지도는 SDK 실패·첫 그림 시간 초과를 실패로 본다", () => {
    expect(kakao).toContain('"tilesloaded"');
    expect(kakao).toContain("KAKAO_LOAD_TIMEOUT_MS");
    expect(kakao).toContain("s.onerror");
  });
});

describe("카카오 지도는 내 위치에 고정 (2026-12-21)", () => {
  const map = readFileSync("src/features/running/components/live-run-map.tsx", "utf8");
  const kakao = readFileSync("src/features/running/components/kakao-run-map.tsx", "utf8");

  it("손으로 끌기·두 손가락/두 번 눌러 확대를 막는다", () => {
    expect(kakao).toContain("draggable: false");
    expect(kakao).toContain("map.setDraggable(false)");
    expect(kakao).toContain("map.setZoomable(false)");
    expect(kakao).toContain("disableDoubleClickZoom: true");
    expect(kakao).not.toContain('"dragstart"');
    expect(kakao).not.toContain('"dragend"');
  });

  it("위치가 들어올 때마다 항상 내 위치를 가운데로", () => {
    expect(kakao).toMatch(/\n {4}map\.setCenter\(center\);/);
    expect(kakao).not.toContain("follow");
    expect(map).not.toContain("follow");
  });

  it("칸 크기가 바뀌어도(회전 등) 다시 내 위치를 가운데로", () => {
    expect(kakao).toContain("map.relayout(); recenter();");
  });

  it("확대는 +/- 버튼이 바뀔 때만", () => {
    expect(kakao).toContain("if (z !== a.zoom)");
    expect(map).toContain('aria-label="지도 확대"');
    expect(map).toContain('aria-label="지도 축소"');
  });

  it("끌 수 없으니 '내 위치로' 버튼·8초 뒤 따라가기는 없다", () => {
    expect(map).not.toContain("map-recenter");
    expect(map).not.toContain("RESUME_FOLLOW_MS");
  });
});

describe("카카오 지도 층이 버튼을 덮지 않는다", () => {
  it("지도 칸이 자기 층(z-0)을 만들어 카카오 내부 z-index 가 +/-·내 위치 버튼 위로 못 올라온다", () => {
    const kakao = readFileSync("src/features/running/components/kakao-run-map.tsx", "utf8");
    expect(kakao).toContain('className="absolute inset-0 z-0"');
  });
});

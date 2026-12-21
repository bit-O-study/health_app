"use client";

/**
 * 카카오맵으로 그리는 실외 런닝 지도 (2026-12-15).
 * 선·내 위치·1km 표시는 오픈소스 지도(LiveRunMap 기본)와 같은 모양으로 맞춘다.
 * SDK 를 못 받거나 첫 지도 그림이 제한 시간 안에 안 오면 onFail — 부모가 오픈소스 지도로 바꾼다.
 */
import { useEffect, useRef } from "react";
import type { GeoPoint } from "../geo";
import { kmMarkers } from "../live-map-geometry";
import { KAKAO_LOAD_TIMEOUT_MS, kakaoMapSdkUrl, osmZoomToKakaoLevel, routeSegments } from "../map-provider";

/* 카카오 지도 SDK 중 여기서 쓰는 부분만. */
type LatLng = object;
type MapObj = {
  setCenter: (c: LatLng) => void;
  setLevel: (l: number) => void;
  relayout: () => void;
  setDraggable: (d: boolean) => void;
  setZoomable: (z: boolean) => void;
};
type Removable = { setMap: (m: MapObj | null) => void };
type Overlay = Removable & { setPosition: (p: LatLng) => void };
type KakaoMaps = {
  load: (cb: () => void) => void;
  LatLng: new (lat: number, lng: number) => LatLng;
  Map: new (el: HTMLElement, o: { center: LatLng; level: number; draggable?: boolean; scrollwheel?: boolean; disableDoubleClickZoom?: boolean }) => MapObj;
  Polyline: new (o: { map: MapObj; path: LatLng[]; strokeWeight: number; strokeColor: string; strokeOpacity: number; strokeStyle?: string }) => Removable;
  CustomOverlay: new (o: { map: MapObj; position: LatLng; content: HTMLElement; zIndex?: number; yAnchor?: number; xAnchor?: number }) => Overlay;
  event: { addListener: (target: MapObj, type: string, cb: () => void) => void };
};

let sdkPromise: Promise<KakaoMaps | null> | null = null;

/** SDK 는 한 번만 받는다. 실패하면 다음 호출에서 다시 시도할 수 있게 비운다. */
export function loadKakaoMaps(key: string, timeoutMs = KAKAO_LOAD_TIMEOUT_MS): Promise<KakaoMaps | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  const w = window as unknown as { kakao?: { maps?: KakaoMaps } };
  if (!sdkPromise) {
    sdkPromise = new Promise<KakaoMaps | null>((resolve) => {
      const timer = window.setTimeout(() => resolve(null), timeoutMs);
      const done = () => {
        const maps = w.kakao?.maps;
        if (!maps) { window.clearTimeout(timer); resolve(null); return; }
        maps.load(() => { window.clearTimeout(timer); resolve(maps); });
      };
      if (w.kakao?.maps) { done(); return; }
      const s = document.createElement("script");
      s.src = kakaoMapSdkUrl(key);
      s.async = true;
      s.onload = done;
      s.onerror = () => { window.clearTimeout(timer); resolve(null); };
      document.head.appendChild(s);
    }).then((maps) => { if (!maps) sdkPromise = null; return maps; });
  }
  return sdkPromise;
}

function dot(signal: boolean): HTMLElement {
  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  el.style.cssText = `width:20px;height:20px;border-radius:50%;background:${signal ? "#059669" : "#71717a"};border:4px solid #fff;box-shadow:0 0 0 14px rgba(16,185,129,.14),0 2px 6px rgba(0,0,0,.25)`;
  return el;
}

function kmBadge(km: number): HTMLElement {
  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  el.textContent = String(km);
  el.style.cssText = "width:20px;height:20px;border-radius:50%;background:#0f2a22;color:#fff;border:2px solid #fff;font:700 11px/16px system-ui;text-align:center";
  return el;
}

export function KakaoRunMap({ apiKey, points, position, signal, zoom, onFail }: {
  apiKey: string;
  points: readonly GeoPoint[];
  /** 지도 가운데 — 부모가 위치를 찾은 뒤에만 그린다. */
  position: Pick<GeoPoint, "lat" | "lng">;
  signal: number;
  zoom: number;
  onFail: () => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const api = useRef<{ maps: KakaoMaps; map: MapObj; lines: Removable[]; me: Overlay | null; kms: Removable[]; kmCount: number; zoom: number } | null>(null);
  const latest = useRef({ points, position, signal, zoom });
  latest.current = { points, position, signal, zoom };
  const failRef = useRef(onFail);
  failRef.current = onFail;

  // 지도 만들기 — 한 번. 첫 그림(tilesloaded)이 제한 시간 안에 안 오면 실패로 본다(무료 한도 초과 등).
  useEffect(() => {
    let cancelled = false;
    let loaded = false;
    let timer = 0;
    let observer: ResizeObserver | null = null;
    void loadKakaoMaps(apiKey).then((maps) => {
      if (cancelled) return;
      if (!maps || !el.current) { failRef.current(); return; }
      const { position: c, zoom: z } = latest.current;
      let map: MapObj;
      try {
        // 지도는 내 위치에 고정한다(2026-12-21) — 손으로 끌기·두 손가락/두 번 눌러 확대를 막는다.
        // 뛰다가 손이 닿아 지도가 딴 데로 가 버리면 안 된다. 확대·축소는 +/- 버튼으로만.
        map = new maps.Map(el.current, {
          center: new maps.LatLng(c.lat, c.lng),
          level: osmZoomToKakaoLevel(z),
          draggable: false,
          scrollwheel: false,
          disableDoubleClickZoom: true,
        });
        map.setDraggable(false);
        map.setZoomable(false);
      } catch { failRef.current(); return; }
      maps.event.addListener(map, "tilesloaded", () => { loaded = true; });
      timer = window.setTimeout(() => { if (!loaded && !cancelled) failRef.current(); }, KAKAO_LOAD_TIMEOUT_MS);
      api.current = { maps, map, lines: [], me: null, kms: [], kmCount: 0, zoom: z };
      // 칸 크기가 바뀌면(회전 등) relayout 만으로는 가운데가 틀어진다 — 내 위치로 다시 맞춘다.
      observer = new ResizeObserver(() => { map.relayout(); recenter(); });
      observer.observe(el.current);
      draw();
    });
    return () => { cancelled = true; window.clearTimeout(timer); observer?.disconnect(); api.current = null; };
  }, [apiKey]);

  function recenter() {
    const a = api.current;
    if (!a) return;
    const { position: c } = latest.current;
    a.map.setCenter(new a.maps.LatLng(c.lat, c.lng));
  }

  function draw() {
    const a = api.current;
    if (!a) return;
    const { maps, map } = a;
    const { points: pts, position: c, signal: sig, zoom: z } = latest.current;
    const center = new maps.LatLng(c.lat, c.lng);
    if (z !== a.zoom) { map.setLevel(osmZoomToKakaoLevel(z)); a.zoom = z; }
    // 항상 내 위치가 가운데.
    map.setCenter(center);
    for (const l of a.lines) l.setMap(null);
    a.lines = [];
    for (const seg of routeSegments(pts)) {
      if (seg.length < 2) continue;
      const path = seg.map((p) => new maps.LatLng(p.lat, p.lng));
      a.lines.push(new maps.Polyline({ map, path, strokeWeight: 10, strokeColor: "#ffffff", strokeOpacity: 1 }));
      a.lines.push(new maps.Polyline({ map, path, strokeWeight: 6, strokeColor: "#10b981", strokeOpacity: 1 }));
    }
    const marks = kmMarkers(pts);
    if (marks.length !== a.kmCount) {
      for (const k of a.kms) k.setMap(null);
      a.kms = marks.map((m) => new maps.CustomOverlay({ map, position: new maps.LatLng(m.lat, m.lng), content: kmBadge(m.km), zIndex: 2 }));
      a.kmCount = marks.length;
    }
    a.me?.setMap(null);
    a.me = new maps.CustomOverlay({ map, position: center, content: dot(Boolean(sig)), zIndex: 3 });
  }

  useEffect(draw, [points, position, signal, zoom]);

  return <div ref={el} data-testid="kakao-run-map" data-map-provider="kakao" className="absolute inset-0 z-0" />;
}

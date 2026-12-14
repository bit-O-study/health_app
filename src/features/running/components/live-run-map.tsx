"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LocateFixed, MapPin, Minus, Plus } from "lucide-react";
import type { GeoPoint } from "../geo";
import { headingOf, kmMarkers, mapPixel, nearbyPixel } from "../live-map-geometry";
import { KAKAO_FALLBACK_KEY, chooseMapProvider, fallbackUntil, parseFallbackUntil, type MapProvider } from "../map-provider";
import { KakaoRunMap } from "./kakao-run-map";

const KAKAO_KEY = process.env.NEXT_PUBLIC_KAKAO_JS_KEY ?? "";

const noSubscribe = () => () => {};
/** 지도를 손으로 끈 뒤 다시 내 위치를 따라가기까지. */
export const RESUME_FOLLOW_MS = 8_000;

function readFallbackUntil(): number | null {
  try { return parseFallbackUntil(window.localStorage.getItem(KAKAO_FALLBACK_KEY)); } catch { return null; }
}

/**
 * 실외 런닝 실시간 지도. 카카오맵을 먼저 쓰고, 키가 없거나 막히면(무료 한도 초과 등)
 * 오픈소스 지도(OpenStreetMap)로 넘어간다 — 규칙은 map-provider.ts.
 * 오픈소스 지도는 보이는 칸의 그림만 받는다. 브라우저 HTTP 캐시는 그대로 둔다.
 */
export function LiveRunMap({ points, position, signal }: { points: readonly GeoPoint[]; position: GeoPoint | null; signal: number }) {
  const container = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(16);
  const [tileError, setTileError] = useState(false);
  // 서버에서는 아무 지도도 안 받는다(null) — 고르기 전에 오픈소스 지도를 먼저 받아 버리지 않게.
  const [kakaoDown, setKakaoDown] = useState(false);
  // 카카오 지도는 손으로 끌 수 있다. 끌면 잠깐 따라가기를 멈추고, 손을 떼고 RESUME_FOLLOW_MS 가
  // 지나면(또는 '내 위치'를 누르면) 다시 GPS 를 따라간다 — 뛰는 중에 지도가 멈춰 있으면 안 된다.
  const [follow, setFollow] = useState(true);
  const resumeTimer = useRef(0);
  const userMoved = () => {
    setFollow(false);
    window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => setFollow(true), RESUME_FOLLOW_MS);
  };
  const recenter = () => { window.clearTimeout(resumeTimer.current); setFollow(true); };
  useEffect(() => () => window.clearTimeout(resumeTimer.current), []);
  const provider: MapProvider | null = useSyncExternalStore(
    noSubscribe,
    () => (kakaoDown ? "osm" : chooseMapProvider({ key: KAKAO_KEY, fallbackUntil: readFallbackUntil(), now: Date.now() })),
    () => null,
  );
  const kakaoFailed = () => {
    try { window.localStorage.setItem(KAKAO_FALLBACK_KEY, String(fallbackUntil(Date.now()))); } catch { /* 저장 못 해도 이번 화면은 넘어간다 */ }
    setKakaoDown(true);
  };
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const center = position ?? points.at(-1) ?? null;
  const origin = center ? mapPixel(center, zoom) : null;
  const tiles: { x: number; y: number; left: number; top: number; key: string }[] = [];
  if (provider === "osm" && origin && size.width && size.height) {
    const left = origin.x - size.width / 2, top = origin.y - size.height / 2, count = 2 ** zoom;
    for (let y = Math.floor(top / 256); y <= Math.floor((top + size.height) / 256); y++) {
      for (let x = Math.floor(left / 256); x <= Math.floor((left + size.width) / 256); x++) {
        if (y >= 0 && y < count) tiles.push({ x: ((x % count) + count) % count, y, left: x * 256 - left, top: y * 256 - top, key: `${zoom}/${x}/${y}` });
      }
    }
  }
  const toScreen = (p: Pick<GeoPoint, "lat" | "lng">) => {
    const pixel = nearbyPixel(p, center!, zoom);
    return { x: pixel.x + size.width / 2, y: pixel.y + size.height / 2 };
  };
  const route = center ? points.map((p, i) => {
    const pixel = toScreen(p);
    const previous = points[i - 1];
    const move = !previous || p.breakBefore || p.t - previous.t > 10_000;
    return `${move ? "M" : "L"}${pixel.x.toFixed(1)},${pixel.y.toFixed(1)}`;
  }).join(" ") : "";
  const markers = center && size.width ? kmMarkers(points).map(marker => ({ km: marker.km, ...toScreen(marker) })) : [];
  const heading = center ? headingOf(points) : null;
  const radius = center ? Math.min(80, (position?.acc ?? 0) / (156543.03 * Math.cos(center.lat * Math.PI / 180) / 2 ** zoom)) : 0;
  return (
    <div ref={container} data-testid="live-run-map" data-map-provider={provider ?? "pending"} aria-label="실시간 GPS 이동 경로" className="relative h-full w-full overflow-hidden bg-[#dfe8d8] text-zinc-800">
      {provider === "kakao" && center ? <KakaoRunMap apiKey={KAKAO_KEY} points={points} position={center} signal={signal} zoom={zoom} follow={follow} onUserMove={userMoved} onFail={kakaoFailed} /> : null}
      {tiles.map(tile => (
        // The tile server provides cached 256px raster tiles, not optimizable content images.
        // eslint-disable-next-line @next/next/no-img-element
        <img key={tile.key} alt="" aria-hidden="true" draggable={false} width={256} height={256} referrerPolicy="strict-origin-when-cross-origin"
          src={`https://tile.openstreetmap.org/${zoom}/${tile.x}/${tile.y}.png`}
          onError={() => setTileError(true)}
          className="pointer-events-none absolute max-w-none"
          style={{ left: tile.left, top: tile.top }} />
      ))}
      {provider === "osm" ? <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="live-route" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#10b981" />
            <stop offset="1" stopColor="#9be15d" />
          </linearGradient>
          <linearGradient id="live-cone" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#10b981" stopOpacity="0.5" />
            <stop offset="1" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={route} fill="none" stroke="rgba(0,0,0,0.16)" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" transform="translate(0,2)" />
        <path d={route} fill="none" stroke="white" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
        <path d={route} fill="none" stroke="url(#live-route)" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
        {markers.map(marker => (
          <g key={marker.km} transform={`translate(${marker.x.toFixed(1)},${marker.y.toFixed(1)})`}>
            <circle r={9} fill="#0f2a22" stroke="white" strokeWidth={2} />
            <text y={4} textAnchor="middle" fontSize="11" fontWeight="700" fill="white">{marker.km}</text>
          </g>
        ))}
        {center ? <g transform={`translate(${size.width / 2},${size.height / 2})`}>
          {heading !== null && signal ? <path d="M0 0 L-17 -40 L17 -40 Z" fill="url(#live-cone)" transform={`rotate(${heading.toFixed(0)})`} /> : null}
          <circle r={Math.max(30, radius)} fill="#10b981" opacity={0.1} />
          <circle r={Math.max(20, radius * 0.66)} fill="#10b981" opacity={0.16} />
          <circle r={10} fill={signal ? "#059669" : "#71717a"} stroke="white" strokeWidth={4} />
        </g> : null}
      </svg> : null}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex justify-center">
        <span className="flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold shadow-sm ring-1 ring-black/5"><span className={`h-1.5 w-1.5 rounded-full ${signal ? "bg-emerald-500" : "bg-zinc-400"}`} />{signal ? "실시간 경로" : "GPS 연결 대기"}</span>
      </div>
      {!center ? <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-4 text-center"><MapPin className="h-7 w-7 text-emerald-700" /><p className="text-sm leading-5">위치를 찾으면<br />지도가 표시돼요</p></div> : null}
      {provider === "osm" && tileError ? <p role="status" className="absolute inset-x-2 top-14 rounded-xl bg-white/95 p-2 text-center text-xs leading-4">지도 연결을 확인해 주세요.<br />GPS 경로 기록은 계속됩니다.</p> : null}
      <div className="absolute bottom-14 right-3 flex flex-col gap-2">
        {provider === "kakao" && !follow ? <button type="button" aria-label="내 위치로" data-testid="map-recenter" onClick={recenter} className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-emerald-700 shadow-md ring-1 ring-black/5"><LocateFixed size={18} /></button> : null}
        <button type="button" aria-label="지도 확대" disabled={zoom >= 18} onClick={() => setZoom(z => Math.min(18, z + 1))} className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-md ring-1 ring-black/5 disabled:opacity-30"><Plus size={18} /></button>
        <button type="button" aria-label="지도 축소" disabled={zoom <= 13} onClick={() => setZoom(z => Math.max(13, z - 1))} className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-md ring-1 ring-black/5 disabled:opacity-30"><Minus size={18} /></button>
      </div>
      {provider === "osm" ? <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="absolute bottom-0 right-0 rounded-tl-lg bg-white/95 px-2 py-1 text-xs text-zinc-700">© OpenStreetMap contributors</a> : null}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { sceneryForDistance, type SceneryKey } from "./indoor-run-session";

/** 같이 뛰는 친구 — 키는 장면(tools/treadmill-scene/scene.js)의 AVATARS 와 같다. */
export const COMPANIONS = [
  { key: "Mina", name: "미나" },
  { key: "Avatar", name: "하루" },
  { key: "Sera", name: "세라" },
] as const;
export type CompanionKey = (typeof COMPANIONS)[number]["key"];
export type SceneView = "fp" | "tp";

type SceneApi = {
  setDist: (m: number) => void;
  setRunning: (r: boolean) => void;
  setSpeed: (kmh: number) => void;
  /** 사진을 다 받아(최대 3초) 바꾼 뒤 끝난다. */
  setMap: (key: SceneryKey) => Promise<void>;
  preload: (key: SceneryKey) => void;
  setChar: (key: CompanionKey) => void;
  setView: (v: SceneView) => void;
  cheer: (sec: number) => void;
};

const READY_TIMEOUT_MS = 20_000;
const FADE_MS = 300;
/** 다음 풍경 사진을 이만큼 남았을 때부터 받아 둔다. */
const PRELOAD_M = 250;

/** 3D 가 안 뜰 때 바탕 — 풍경마다 하늘·땅 색만. */
const FALLBACK: Record<SceneryKey, string> = {
  sunset: "from-orange-300 via-amber-700 to-stone-900",
  snow: "from-slate-200 via-slate-400 to-slate-700",
  spring: "from-sky-200 via-pink-300 to-lime-800",
  night: "from-indigo-950 via-slate-800 to-zinc-950",
};

type Props = {
  scenery: SceneryKey;
  companion: CompanionKey;
  view: SceneView;
  running: boolean;
  speedKmh: number;
  distanceM: number;
  /** 값이 바뀔 때마다 한 번 응원한다. */
  cheerCount: number;
  /** 3D 가 떠 있을 때만 시점·친구 버튼을 보여 주게. */
  onReadyChange: (ready: boolean) => void;
};

function savesData(): boolean {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  return nav.connection?.saveData === true;
}

/**
 * 런닝머신 풍경 — public/treadmill 의 3D 장면을 같은 출처 iframe 으로 띄운다.
 * 장면은 보여 주기만 한다: 안 떠도, 늦어도, 멈춰도 기록(패널)에는 영향이 없다.
 */
export function TreadmillSceneView(props: Props) {
  const { scenery, companion, view, running, speedKmh, distanceM, cheerCount, onReadyChange } = props;
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed" | "unavailable">("loading");
  const [load, setLoad] = useState(0);
  const [charFailed, setCharFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [wanted, setWanted] = useState(() => !savesData());
  const [faded, setFaded] = useState(false);
  // iframe 주소는 처음 한 번만 정한다 — 이후 변경은 sceneAPI 로(다시 불러오지 않게).
  const sceneUrl = () =>
    `/treadmill/scene.html?map=${scenery}&char=${companion}&view=${view}&kmh=${speedKmh}&running=${running ? 1 : 0}`;
  const [src, setSrc] = useState(sceneUrl);
  const companionRef = useRef(companion);
  useEffect(() => {
    companionRef.current = companion;
  });

  function api(): SceneApi | null {
    const w = frameRef.current?.contentWindow as (Window & { sceneAPI?: SceneApi }) | null | undefined;
    return w?.sceneAPI ?? null;
  }

  useEffect(() => {
    if (!wanted) return;
    const timer = setTimeout(() => setStatus((s) => (s === "loading" ? "failed" : s)), READY_TIMEOUT_MS);
    function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return;
      const data = e.data as { source?: string; type?: string; key?: string } | null;
      if (data?.source !== "treadmill-scene") return;
      if (data.type === "ready") setStatus("ready");
      else if (data.type === "lost") setStatus("failed");
      else if (data.type === "unavailable") setStatus("unavailable");
      else if (data.type === "char") setCharFailed(false);
      else if (data.type === "charError" && data.key === companionRef.current) setCharFailed(true);
    }
    window.addEventListener("message", onMessage);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
    };
  }, [wanted, load]);

  const ready = status === "ready";
  useEffect(() => { onReadyChange(ready); }, [ready, onReadyChange]);
  useEffect(() => { if (ready) api()?.setRunning(running); }, [ready, running]);
  useEffect(() => { if (ready) api()?.setSpeed(speedKmh); }, [ready, speedKmh]);
  useEffect(() => { if (ready) api()?.setView(view); }, [ready, view]);
  useEffect(() => { if (ready) api()?.setDist(distanceM); }, [ready, distanceM]);
  useEffect(() => { if (ready) api()?.setChar(companion); }, [ready, companion, attempt]);
  useEffect(() => { if (ready && cheerCount > 0) api()?.cheer(3.2); }, [ready, cheerCount]);
  const upcoming = sceneryForDistance(distanceM + PRELOAD_M);
  useEffect(() => { if (ready) api()?.preload(upcoming); }, [ready, upcoming]);
  // 풍경은 잠깐 어두워진 사이에 바꾼다.
  const shownScenery = useRef(scenery);
  useEffect(() => {
    if (!ready || shownScenery.current === scenery) return;
    setFaded(true);
    let alive = true;
    const timer = setTimeout(async () => {
      shownScenery.current = scenery;
      await api()?.setMap(scenery);
      if (alive) setFaded(false);
    }, FADE_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
      setFaded(false);
    };
  }, [ready, scenery]);

  function retryScene() {
    shownScenery.current = scenery;
    setSrc(sceneUrl());
    setStatus("loading");
    setLoad((n) => n + 1);
  }

  return (
    <>
      <div
        aria-hidden="true"
        data-testid="treadmill-fallback"
        className={`absolute inset-0 bg-gradient-to-b ${FALLBACK[scenery]}`}
      />
      {wanted && (status === "loading" || status === "ready") ? (
        <iframe
          ref={frameRef}
          src={src}
          title="런닝머신 3D 풍경"
          aria-hidden="true"
          tabIndex={-1}
          data-testid="treadmill-scene"
          data-status={status}
          className={`pointer-events-none absolute inset-0 h-full w-full border-0 transition-opacity duration-500 motion-reduce:transition-none ${ready ? "opacity-100" : "opacity-0"}`}
        />
      ) : null}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-black transition-opacity duration-300 motion-reduce:transition-none ${faded ? "opacity-85" : "opacity-0"}`}
      />
      {!wanted ? (
        <button
          type="button"
          onClick={() => setWanted(true)}
          className="absolute left-1/2 top-1/2 h-11 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/60 px-5 text-sm font-semibold text-white"
        >
          3D 풍경 보기
        </button>
      ) : status === "loading" ? (
        <p className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-black/60 px-4 py-2 text-sm font-medium text-white">풍경 준비 중…</p>
      ) : status === "failed" ? (
        <button
          type="button"
          onClick={retryScene}
          className="absolute left-1/2 top-1/2 h-11 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-black/70 px-5 text-sm font-semibold text-white"
        >
          3D 풍경 다시 불러오기
        </button>
      ) : status === "unavailable" ? (
        <p className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-black/60 px-4 py-2 text-sm font-medium text-white">이 기기에서는 풍경 없이 기록해요</p>
      ) : null}
      {ready && charFailed ? (
        <button
          type="button"
          onClick={() => {
            setCharFailed(false);
            setAttempt((n) => n + 1);
          }}
          className="absolute left-1/2 top-1/2 h-11 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-black/70 px-5 text-sm font-semibold text-white"
        >
          친구 다시 불러오기
        </button>
      ) : null}
    </>
  );
}

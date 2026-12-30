import { useSyncExternalStore } from "react";

/**
 * 런닝머신에서 같이 뛰는 친구 — 설정과 운동 화면이 함께 쓰는 한 곳.
 * 키는 장면(tools/treadmill-scene/scene.js)의 AVATARS 와 같다. 3D 코드는 여기서 부르지 않는다.
 */
export const COMPANIONS = [
  { key: "Mina", name: "미나", portrait: "/treadmill/portrait/mina.webp" },
  { key: "Avatar", name: "하루", portrait: "/treadmill/portrait/haru.webp" },
  { key: "Sera", name: "세라", portrait: "/treadmill/portrait/sera.webp" },
] as const;
export type CompanionKey = (typeof COMPANIONS)[number]["key"];

export const DEFAULT_COMPANION: CompanionKey = "Mina";
const STORAGE_KEY = "heltch.treadmill.companion";

const listeners = new Set<() => void>();
/** 저장소가 막힌 기기에서 이 화면이 떠 있는 동안만 기억한다. */
let unsaved: CompanionKey | null = null;

export function readCompanion(): CompanionKey {
  if (unsaved) return unsaved;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return COMPANIONS.find((c) => c.key === saved)?.key ?? DEFAULT_COMPANION;
  } catch {
    return DEFAULT_COMPANION;
  }
}

/** 고른 친구를 이 기기에 남긴다. 저장소가 막혀 있으면 false. */
export function saveCompanion(key: CompanionKey): boolean {
  let saved = true;
  try {
    localStorage.setItem(STORAGE_KEY, key);
    unsaved = null;
  } catch {
    unsaved = key;
    saved = false;
  }
  listeners.forEach((notify) => notify());
  return saved;
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

/** 서버에서 그릴 때는 null — 저장된 친구를 알기 전에 다른 친구가 골라진 것처럼 보이지 않게. */
export function useCompanion(): CompanionKey | null {
  return useSyncExternalStore<CompanionKey | null>(subscribe, readCompanion, () => null);
}

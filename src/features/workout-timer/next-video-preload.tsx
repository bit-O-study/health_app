"use client";

import { useEffect, useRef, useState } from "react";

import { useReleaseVideoOnUnmount } from "@/lib/media/video-resource";
import { PRELOAD_DELAY_MS } from "@/features/workout-timer/next-video";

function HiddenVideo({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useReleaseVideoOnUnmount(ref);
  return <video ref={ref} src={src} preload="auto" muted playsInline aria-hidden="true" tabIndex={-1} className="hidden" data-testid="next-video-preload" />;
}

/** 지금 영상이 먼저 뜨도록 조금 늦춰 주소를 돌려준다. 데이터 절약 모드면 null. */
export function useDelayedPreload(src: string | null): string | null {
  const [ready, setReady] = useState<string | null>(null);
  useEffect(() => {
    if (!src) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;
    const id = setTimeout(() => setReady(src), PRELOAD_DELAY_MS);
    return () => clearTimeout(id);
  }, [src]);
  return ready && ready === src ? ready : null;
}

/** 지금 차례에 영상이 없을 때(사진 시연 등) 다음 영상 파일만 받아 둔다. */
export function NextVideoPreload({ src }: { src: string | null }) {
  const ready = useDelayedPreload(src);
  return ready ? <HiddenVideo key={ready} src={ready} /> : null;
}

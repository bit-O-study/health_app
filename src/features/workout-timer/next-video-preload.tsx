"use client";

import { useEffect, useRef, useState } from "react";

import { useReleaseVideoOnUnmount } from "@/lib/media/video-resource";
import { PRELOAD_DELAY_MS } from "@/features/workout-timer/next-video";

function HiddenVideo({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useReleaseVideoOnUnmount(ref);
  return <video ref={ref} src={src} preload="auto" muted playsInline aria-hidden="true" tabIndex={-1} className="hidden" data-testid="next-video-preload" />;
}

/** 다음 운동 영상을 화면 밖에서 받아 둔다. 데이터 절약 모드면 받지 않는다. */
export function NextVideoPreload({ src }: { src: string | null }) {
  const [ready, setReady] = useState<string | null>(null);
  useEffect(() => {
    if (!src) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;
    const id = setTimeout(() => setReady(src), PRELOAD_DELAY_MS);
    return () => clearTimeout(id);
  }, [src]);
  return ready && ready === src ? <HiddenVideo key={ready} src={ready} /> : null;
}

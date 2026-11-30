"use client";

import { useEffect, useRef, type CSSProperties } from "react";

import { useReleaseVideoOnUnmount } from "@/lib/media/video-resource";

/**
 * 영상 하나. active 가 아니면 화면 밖(투명)에서 첫 장면까지 받아 두고 멈춰 있다가,
 * 차례가 되면 **같은 요소**가 그대로 재생돼 빈 화면 없이 넘어간다.
 */
export function PooledVideo({
  src,
  active,
  autoPlay,
  rate,
  className,
  style,
  onTime,
  onReady,
  onError,
}: {
  src: string | undefined;
  active: boolean;
  autoPlay: boolean;
  rate: number;
  className: string;
  style: CSSProperties;
  onTime?: (seconds: number) => void;
  onReady: () => void;
  onError: () => void;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useReleaseVideoOnUnmount(ref);
  // 부모가 새로 그릴 때마다 아래 effect 가 다시 돌지 않게 최신 콜백만 담아 둔다.
  const handlers = useRef({ onReady, onError });
  useEffect(() => {
    handlers.current = { onReady, onError };
  });

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (!active) {
      video.pause();
      return;
    }
    // 숨어 있는 동안 이미 실패했거나 다 읽은 경우에는 이벤트가 다시 오지 않는다.
    if (video.error) {
      handlers.current.onError();
      return;
    }
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) handlers.current.onReady();
    if (!autoPlay) return;
    video.playbackRate = rate;
    video.play().catch(() => {});
  }, [active, autoPlay, rate, src]);

  return (
    <video
      ref={ref}
      src={src}
      data-active={active}
      preload={active ? "metadata" : "auto"}
      controls={active && !autoPlay}
      playsInline
      autoPlay={active && autoPlay}
      muted={autoPlay || !active}
      loop={autoPlay}
      aria-hidden={active ? undefined : true}
      tabIndex={active ? undefined : -1}
      onLoadedMetadata={(e) => {
        if (autoPlay) e.currentTarget.playbackRate = rate;
        if (active) onReady();
      }}
      onError={active ? onError : undefined}
      onTimeUpdate={active && onTime ? (e) => onTime(e.currentTarget.currentTime) : undefined}
      className={active ? className : "pointer-events-none absolute inset-0 h-full w-full object-contain opacity-0"}
      style={active ? style : undefined}
    />
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Download, Share2, X } from "lucide-react";

import type { WorkoutEffectData } from "@/features/workout-effect/types";
import { effectFrame, pickView, timelineOf } from "@/features/workout-effect/frame";
import { posterFileName, renderWorkoutPoster } from "@/features/workout-effect/poster";

const MINT = "95,240,184";

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function seoulDateLabel(): { label: string; ymd: string } {
  const now = new Date();
  const label = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", weekday: "short" }).format(now);
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(now);
  return { label, ymd };
}

type Preview = { src: string; file: File; name: string };

/**
 * 운동을 마친 직후의 전체 화면 연출 — 부위가 차례로 점화되며 점수가 터진다.
 * "이미지 저장" 은 같은 장면을 한 장의 이미지로 만들어 미리보기·공유·다운로드를 연다.
 * 기기의 '동작 줄이기' 설정이 켜져 있으면 움직임 없이 결과만 보여 준다.
 */
export function WorkoutCompleteEffect({ data, onClose }: { data: WorkoutEffectData; onClose: () => void }) {
  const view = useMemo(() => pickView(data.regions), [data.regions]);
  const timeline = useMemo(() => timelineOf(data.regions), [data.regions]);
  const [t, setT] = useState(() => (prefersReducedMotion() ? timeline.endAt : 0));
  const [preview, setPreview] = useState<Preview | null>(null);
  const [making, setMaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canShareFile, setCanShareFile] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.min(timeline.endAt, now - start);
      setT(elapsed);
      if (elapsed < timeline.endAt) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [timeline.endAt]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview.src);
    };
  }, [preview]);

  const frame = useMemo(() => effectFrame(t, data, view, timeline), [t, data, view, timeline]);

  async function makeImage() {
    if (making) return;
    setMaking(true);
    setError(null);
    try {
      const { label, ymd } = seoulDateLabel();
      const blob = await renderWorkoutPoster(data, label);
      const name = posterFileName(ymd);
      const file = new File([blob], name, { type: "image/jpeg" });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      setCanShareFile(!!nav.canShare?.({ files: [file] }));
      setPreview({ src: URL.createObjectURL(blob), file, name });
    } catch (e) {
      setError(e instanceof Error ? e.message : "이미지를 만들지 못했어요.");
    } finally {
      setMaking(false);
    }
  }

  async function share() {
    if (!preview) return;
    try {
      await navigator.share({ files: [preview.file], title: "오늘 운동 기록" });
    } catch {
      // 공유 시트를 닫은 것도 여기로 온다 — 미리보기는 그대로 둔다.
    }
  }

  const g = frame.glow;
  const sub = [data.minutes > 0 ? `${data.minutes}분` : null, `운동 ${data.exercises}개`, `${data.sets}세트`].filter(Boolean).join(" · ");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="오늘 운동 결과"
      data-testid="workout-effect"
      className="fixed inset-0 z-[110] overflow-hidden bg-[#040706] text-zinc-100"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(ellipse 85% 50% at 50% 54%, rgba(${MINT},${(0.1 + 0.32 * g).toFixed(2)}), transparent 70%)` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          opacity: 0.3 + 0.7 * g,
          background: `repeating-conic-gradient(from ${frame.rotation.toFixed(1)}deg at 50% 54%, rgba(${MINT},.18) 0 5deg, transparent 5deg 16deg)`,
          WebkitMaskImage: "radial-gradient(circle at 50% 54%, #000 0, transparent 68%)",
          maskImage: "radial-gradient(circle at 50% 54%, #000 0, transparent 68%)",
        }}
      />

      <div className="relative mx-auto flex h-full w-full max-w-sm flex-col px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-[calc(1rem+env(safe-area-inset-top))]">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#46d6a0] text-[#04211a]">
            <Check aria-hidden="true" size={20} strokeWidth={3} />
          </span>
          <div>
            <h2 className="text-2xl font-bold leading-tight">오늘 운동 끝!</h2>
            <p className="text-sm text-[#93a39b]">{sub}</p>
          </div>
        </div>

        <div className="mt-1 text-center">
          <p className="text-sm tracking-wide text-[#93a39b]">오늘 얻은 점수</p>
          <p
            data-testid="workout-effect-total"
            className="text-[72px] font-bold leading-[1.05] tabular-nums text-[#5ff0b8]"
            style={{ transform: `scale(${(1 + 0.22 * frame.pulse).toFixed(3)})`, textShadow: `0 0 ${(10 + 34 * g).toFixed(0)}px rgba(${MINT},${(0.3 + 0.45 * g).toFixed(2)})` }}
          >
            +{frame.total}
          </p>
        </div>

        <div className="relative min-h-0 flex-1 py-1">
          <div className="absolute inset-y-1 left-1/2 -translate-x-1/2" style={{ aspectRatio: "1 / 2" }}>
            <svg
              role="img"
              aria-label="점수가 켜지는 부위가 표시된 근육 인체"
              viewBox="0 0 100 200"
              className="h-full w-full overflow-visible"
              style={{ transformOrigin: "50% 60%", transform: `scale(${(1 + frame.thump).toFixed(4)})` }}
            >
              <ellipse cx="50" cy="199" rx={26 + 14 * g} ry="2.2" fill={`rgba(${MINT},${(0.12 + 0.45 * g).toFixed(2)})`} style={{ filter: "blur(2px)" }} />
              {frame.polygons.map((p, i) => (
                <polygon key={i} points={p.points} fill={p.fill} stroke="#040706" strokeWidth=".35" style={p.style ? { filter: p.style.replace("filter:", "") } : undefined} />
              ))}
              {frame.rings.map((r, i) => (
                <circle key={`r${i}`} cx={r.cx} cy={r.cy} r={r.r} fill="none" stroke="#5ff0b8" strokeWidth={r.width} opacity={r.opacity} />
              ))}
              {frame.sparks.map((s, i) => (
                <circle key={`s${i}`} cx={s.x} cy={s.y} r={s.r} fill="#d6fff0" opacity={s.opacity} style={{ filter: `drop-shadow(0 0 1.2px rgba(${MINT},1))` }} />
              ))}
            </svg>
            {frame.chips.map((c) => (
              <span
                key={c.region}
                aria-hidden="true"
                className="absolute rounded-full px-3 py-0.5 text-lg font-bold tabular-nums text-[#04211a]"
                style={{
                  left: `${c.left}%`,
                  top: `${c.top}%`,
                  opacity: c.opacity,
                  transform: `translate(-50%, -50%) scale(${c.scale.toFixed(3)})`,
                  background: "linear-gradient(180deg,#9dffdc,#3fd9a0)",
                  boxShadow: `0 0 20px rgba(${MINT},.95), 0 3px 10px rgba(0,0,0,.6)`,
                }}
              >
                +{c.value}
              </span>
            ))}
          </div>
        </div>

        <ul className="mt-2 grid grid-cols-3 gap-1.5" data-testid="workout-effect-rows">
          {frame.rows.map((r) => (
            <li key={r.region} className="relative flex h-[34px] items-center justify-between overflow-hidden rounded-[10px] border border-[#24322b] bg-[#0d1411] px-2.5">
              <span className="text-sm text-[#c4d1ca]">{r.label}</span>
              <span className={`text-sm tabular-nums ${r.lit ? "font-bold text-[#5ff0b8]" : "font-medium text-[#7d8c85]"}`}>{r.text}</span>
              <span aria-hidden="true" className="absolute bottom-0 left-0 h-[2px] bg-[#5ff0b8]" style={{ width: `${r.bar}%` }} />
            </li>
          ))}
        </ul>

        {error ? (
          <p role="alert" className="mt-2 text-center text-xs text-red-300">
            {error}
          </p>
        ) : null}

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={makeImage}
            disabled={making}
            data-testid="workout-effect-save"
            className="app-press flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#2c3d35] bg-[#0d1411] text-base font-semibold text-zinc-100 disabled:opacity-60"
          >
            <Download aria-hidden="true" size={17} />
            {making ? "만드는 중…" : "이미지 저장"}
          </button>
          <button
            type="button"
            onClick={onClose}
            data-testid="workout-effect-close"
            className="app-press h-12 flex-1 rounded-full bg-[#5ff0b8] text-lg font-bold text-[#04211a]"
          >
            확인
          </button>
        </div>
      </div>

      {preview ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="운동 결과 이미지"
          data-testid="workout-effect-preview"
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/80 p-4"
          onClick={() => setPreview(null)}
        >
          <div className="flex max-h-full w-full max-w-sm flex-col gap-3 rounded-2xl bg-zinc-900 p-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-zinc-100">운동 결과 이미지</p>
              <button type="button" aria-label="닫기" onClick={() => setPreview(null)} className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 active:bg-white/[0.06]">
                <X aria-hidden="true" size={18} />
              </button>
            </div>
            {/* blob 미리보기 — next/image 최적화 대상이 아니다. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview.src} alt="오늘 운동 결과 이미지" className="max-h-[60dvh] w-full rounded-xl border border-[#24322b] object-contain" />
            <div className="flex gap-2">
              <a
                href={preview.src}
                download={preview.name}
                data-testid="workout-effect-download"
                className="app-press flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-800 text-sm font-semibold text-zinc-100"
              >
                <Download aria-hidden="true" size={16} />
                다운로드
              </a>
              {canShareFile ? (
                <button type="button" onClick={share} className="app-press flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#5ff0b8] text-sm font-bold text-[#04211a]">
                  <Share2 aria-hidden="true" size={16} />
                  공유하기
                </button>
              ) : null}
            </div>
            <p className="text-center text-xs text-zinc-300">다운로드가 안 되면 이미지를 길게 눌러 저장하거나 화면을 캡처해 주세요.</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

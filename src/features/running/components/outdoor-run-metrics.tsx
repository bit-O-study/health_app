import { formatDistanceKm, formatDuration, formatPace } from "../geo";
import { RING_CIRCUMFERENCE, RING_RADIUS, ringOffset, sparkPath } from "../run-view";

const LABEL = "text-xs font-semibold tracking-[0.1em] text-[#8fb9a5]";
const UNIT = "text-xs text-[#7ea597]";
const BIG = "whitespace-nowrap font-bold leading-none tracking-[-0.05em] tabular-nums text-[clamp(1.9rem,10vw,2.9rem)] landscape:text-[clamp(1.6rem,6vh,2.4rem)]";

/**
 * 야외 러닝 기록 카드 3장 — 현재 페이스(흐름 선) · 누적 거리(목표 링) · 운동 시간.
 * 세로 화면에서는 위아래로, 가로 화면에서는 나란히 놓인다.
 */
export function OutdoorRunMetrics({
  meters,
  kmh,
  seconds,
  pace,
  trail = [],
  ratio = null,
}: {
  meters: number;
  kmh: number;
  seconds: number;
  pace: number | null;
  /** 최근 속도 기록(km/h) — 페이스 카드의 흐름 선. */
  trail?: readonly number[];
  /** 목표 달성 비율 0~1. 목표가 없으면 null(링을 그리지 않는다). */
  ratio?: number | null;
}) {
  const spark = sparkPath(trail, 132, 34);
  const moving = pace !== null;
  return (
    <div data-testid="outdoor-run-metrics" className="flex h-full min-h-0 min-w-0 flex-col gap-2.5 landscape:flex-row">
      <section
        aria-label="현재 페이스와 속도"
        className="relative flex min-h-0 min-w-0 flex-[1.25] flex-col overflow-hidden rounded-[22px] border border-[#b9f678]/20 p-3.5 landscape:flex-1"
        style={{ background: "linear-gradient(160deg, rgba(185,246,120,0.12), rgba(255,255,255,0.03) 55%)" }}
      >
        <p className={LABEL}>현재 페이스</p>
        <p
          data-testid="outdoor-pace"
          className={`mt-2.5 ${BIG} ${moving ? "text-[#b9f678]" : "text-[#6f8f82]"}`}
          style={moving ? { textShadow: "0 0 22px rgba(185,246,120,0.45)" } : undefined}
        >
          {formatPace(pace)}
        </p>
        <p className={`mt-1.5 ${UNIT}`}>분 / km</p>
        <svg aria-hidden="true" viewBox="0 0 132 34" preserveAspectRatio="none" className="mt-auto h-8 w-full landscape:hidden">
          <defs>
            <linearGradient id="run-spark-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#b9f678" stopOpacity="0.35" />
              <stop offset="1" stopColor="#b9f678" stopOpacity="0" />
            </linearGradient>
          </defs>
          {spark ? (
            <>
              <path d={spark.area} fill="url(#run-spark-fill)" opacity={moving ? 1 : 0.25} />
              <path d={spark.line} fill="none" stroke={moving ? "#b9f678" : "#6f8f82"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </>
          ) : (
            <path d="M0 24 L132 24" fill="none" stroke="#6f8f82" strokeWidth="2" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
          )}
        </svg>
        <p className="mt-2 text-sm text-[#a9c9bd]">
          속도 <span data-testid="outdoor-speed" className="ml-1 font-semibold tabular-nums text-white">{kmh.toFixed(1)}</span>
          <span className="ml-1 text-xs">km/h</span>
        </p>
      </section>

      <section aria-label="누적 거리" className="relative flex min-h-0 min-w-0 flex-1 flex-col justify-center rounded-[22px] border border-white/10 bg-white/[0.04] p-3.5">
        <p className={LABEL}>누적 거리</p>
        <p data-testid="outdoor-distance" className={`mt-2.5 ${BIG}`}>{formatDistanceKm(meters)}</p>
        <p className={`mt-1.5 ${UNIT}`}>km</p>
        {ratio !== null ? (
          <svg aria-hidden="true" viewBox="0 0 46 46" className="absolute right-3 top-3 h-11 w-11 landscape:hidden">
            <circle cx="23" cy="23" r={RING_RADIUS} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="5" />
            <circle
              cx="23"
              cy="23"
              r={RING_RADIUS}
              fill="none"
              stroke="#b9f678"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={ringOffset(ratio)}
              transform="rotate(-90 23 23)"
            />
            <text x="23" y="27" textAnchor="middle" fontSize="11" fontWeight="700" fill="#e8f5ee">{Math.round(ratio * 100)}%</text>
          </svg>
        ) : null}
      </section>

      <section aria-label="운동 시간" className="flex min-h-0 min-w-0 flex-[0.9] flex-col justify-center rounded-[22px] border border-white/10 bg-white/[0.04] p-3.5 landscape:flex-1">
        <p className={LABEL}>운동 시간</p>
        <p data-testid="outdoor-time" className="mt-2.5 whitespace-nowrap font-bold leading-none tracking-[-0.04em] tabular-nums text-[clamp(1.6rem,8vw,2.4rem)] landscape:text-[clamp(1.4rem,5vh,2.1rem)]">{formatDuration(seconds)}</p>
        <p className={`mt-1.5 ${UNIT}`}>일시정지 제외</p>
      </section>
    </div>
  );
}

import type { CSSProperties, ComponentType, ReactNode } from "react";

/**
 * 헬쑤 앱 아이콘 — 런처 앱마다 직접 그린 그림(2026-12-17, 디자인 보고서 시안 1).
 *
 * 규칙: 64칸 격자, 흰 선 4.5, 같은 색의 밝은 포인트 한 곳, 앱마다 다른 바탕색.
 * 그림은 가운데 44칸(10~54)만 쓰므로 viewBox 를 그 영역으로 잘라 둔다 —
 * 하단바처럼 그림만 쓸 때(크기 21) 루시드 아이콘과 크기가 맞고,
 * 타일 안에서는 타일 크기 × 44/64 로 그리면 시안과 똑같다(`AppTile`).
 *
 * 흰 부분은 currentColor, 포인트는 `--app-accent` (없으면 currentColor = 하단바에선 한 색).
 */
export type AppGlyphProps = {
  size?: number | string;
  strokeWidth?: number | string;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
};
export type AppGlyph = ComponentType<AppGlyphProps>;

const ACCENT: CSSProperties = { fill: "var(--app-accent, currentColor)" };
const ACCENT_STROKE: CSSProperties = { stroke: "var(--app-accent, currentColor)" };

function glyph(name: string, body: ReactNode): AppGlyph {
  function Glyph({ size = 24, className, ...rest }: AppGlyphProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="10 10 44 44"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        overflow="visible"
        className={className}
        aria-hidden={rest["aria-hidden"] ?? true}
        data-app-glyph={name}
      >
        {body}
      </svg>
    );
  }
  Glyph.displayName = `AppGlyph(${name})`;
  return Glyph;
}

export const WorkoutGlyph = glyph("workout", (
  <g transform="rotate(-45 32 32)">
    <path d="M24 32h16" strokeWidth={4.5} />
    <rect x="11.5" y="20" width="7.5" height="24" rx="3.2" fill="currentColor" stroke="none" />
    <rect x="45" y="20" width="7.5" height="24" rx="3.2" fill="currentColor" stroke="none" />
    <rect x="19.5" y="24.5" width="5" height="15" rx="2.2" stroke="none" style={ACCENT} />
    <rect x="39.5" y="24.5" width="5" height="15" rx="2.2" stroke="none" style={ACCENT} />
  </g>
));

export const RunningGlyph = glyph("running", <>
  <path d="M15 48c7 0 9-6 14-8s9-1.5 12-2.5" strokeWidth={4.5} />
  <circle cx="15" cy="48" r="3.6" stroke="none" style={ACCENT} />
  <path d="M42 39s-9.5-8-9.5-15a9.5 9.5 0 0 1 19 0c0 7-9.5 15-9.5 15z" strokeWidth={4.5} />
  <circle cx="42" cy="24" r="3.2" stroke="none" style={ACCENT} />
</>);

export const DietGlyph = glyph("diet", <>
  <path d="M14.5 33.5h35a17.5 17.5 0 0 1-35 0z" strokeWidth={4.5} />
  <path d="M33 27.5c.5-7.5 5.5-12.5 14-13-.5 7.5-5.5 12.5-14 13z" stroke="none" style={ACCENT} />
  <path d="M28 27.5c-.3-4.5-2.8-7.2-7-8" strokeWidth={4} />
</>);

export const CalendarGlyph = glyph("calendar", <>
  <rect x="15" y="18" width="34" height="31" rx="7" strokeWidth={4.5} />
  <path d="M24.5 13.5v8M39.5 13.5v8" strokeWidth={4.5} />
  <path d="M24.5 35l5 5 10-10.5" strokeWidth={4.5} style={ACCENT_STROKE} />
</>);

export const GroupsGlyph = glyph("groups", <>
  <circle cx="32" cy="25" r="6.5" strokeWidth={4.5} />
  <path d="M19.5 48a12.5 12.5 0 0 1 25 0" strokeWidth={4.5} />
  <circle cx="16.5" cy="29" r="4.2" stroke="none" style={ACCENT} />
  <circle cx="47.5" cy="29" r="4.2" stroke="none" style={ACCENT} />
  <path d="M9 45.5a8.5 8.5 0 0 1 7.5-8.4M55 45.5a8.5 8.5 0 0 0-7.5-8.4" strokeWidth={4} style={ACCENT_STROKE} />
</>);

export const CommunityGlyph = glyph("community", <>
  <path d="M15 22.5a7 7 0 0 1 7-7h20a7 7 0 0 1 7 7v13a7 7 0 0 1-7 7H31l-9 7.5v-7.5a7 7 0 0 1-7-7z" strokeWidth={4.5} />
  <path d="M32 35.5c-5-3.3-7.2-5.8-7.2-8.4a3.6 3.6 0 0 1 7.2-1.2 3.6 3.6 0 0 1 7.2 1.2c0 2.6-2.2 5.1-7.2 8.4z" stroke="none" style={ACCENT} />
</>);

export const TrainerGlyph = glyph("trainer", <>
  <rect x="17" y="17" width="30" height="33" rx="6" strokeWidth={4.5} />
  <rect x="25" y="12" width="14" height="8" rx="3" fill="currentColor" stroke="none" />
  <path d="M24 32.5l4.5 4.5 11-11" strokeWidth={4.5} style={ACCENT_STROKE} />
  <path d="M25 43h14" strokeWidth={4} />
</>);

export const CoachGlyph = glyph("coach", <>
  <circle cx="27.5" cy="39" r="10.5" strokeWidth={4.5} />
  <path d="M27.5 28.5h19.5a2.5 2.5 0 0 1 2.5 2.5v4.5a2.5 2.5 0 0 1-2.5 2.5h-9" strokeWidth={4.5} />
  <circle cx="27.5" cy="39" r="3.2" stroke="none" style={ACCENT} />
  <path d="M14 25.5a15 15 0 0 1 6.5-9M19.5 27a9 9 0 0 1 3.5-5" strokeWidth={3.6} style={ACCENT_STROKE} />
</>);

const KNOB: CSSProperties = { ...ACCENT, stroke: "var(--app-tile, transparent)" };
export const FitGlyph = glyph("fit", <>
  <path d="M15 21h34M15 32h34M15 43h34" strokeWidth={4} />
  <circle cx="24" cy="21" r="5.2" strokeWidth={3} style={KNOB} />
  <circle cx="40" cy="32" r="5.2" strokeWidth={3} style={KNOB} />
  <circle cx="30" cy="43" r="5.2" strokeWidth={3} style={KNOB} />
</>);

export const AiTrainerGlyph = glyph("ai-trainer", <>
  <path d="M29 16c1.7 10.4 4.6 13.3 15 15-10.4 1.7-13.3 4.6-15 15-1.7-10.4-4.6-13.3-15-15 10.4-1.7 13.3-4.6 15-15z" fill="currentColor" strokeWidth={2} />
  <path d="M46 13c.7 4.2 1.8 5.3 6 6-4.2.7-5.3 1.8-6 6-.7-4.2-1.8-5.3-6-6 4.2-.7 5.3-1.8 6-6z" strokeWidth={1.5} style={{ ...ACCENT, ...ACCENT_STROKE }} />
  <circle cx="47" cy="45" r="3" stroke="none" style={ACCENT} />
</>);

export const CommitmentsGlyph = glyph("commitments", <>
  <path d="M23 49V15" strokeWidth={4.5} />
  <path d="M23 16.5h21l-5 7.5 5 7.5H23z" strokeWidth={3} style={{ ...ACCENT, ...ACCENT_STROKE }} />
  <path d="M16 49h15" strokeWidth={4.5} />
</>);

export const PetGlyph = glyph("pet", <>
  <path d="M32 33c-7.5 0-12.5 6.5-12.5 11.2 0 3.2 2.6 4.8 5.2 4.8 2.8 0 4.6-1.6 7.3-1.6s4.5 1.6 7.3 1.6c2.6 0 5.2-1.6 5.2-4.8C44.5 39.5 39.5 33 32 33z" fill="currentColor" stroke="none" />
  <ellipse cx="19.5" cy="27.5" rx="3.8" ry="4.8" transform="rotate(-22 19.5 27.5)" stroke="none" style={ACCENT} />
  <ellipse cx="27.5" cy="19.5" rx="3.8" ry="4.9" transform="rotate(-6 27.5 19.5)" stroke="none" style={ACCENT} />
  <ellipse cx="36.5" cy="19.5" rx="3.8" ry="4.9" transform="rotate(6 36.5 19.5)" stroke="none" style={ACCENT} />
  <ellipse cx="44.5" cy="27.5" rx="3.8" ry="4.8" transform="rotate(22 44.5 27.5)" stroke="none" style={ACCENT} />
</>);

export const SupportGlyph = glyph("support", <>
  <path d="M18 37v-4a14 14 0 0 1 28 0v4" strokeWidth={4.5} />
  <rect x="14" y="33" width="9" height="13" rx="3.5" fill="currentColor" stroke="none" />
  <rect x="41" y="33" width="9" height="13" rx="3.5" fill="currentColor" stroke="none" />
  <path d="M45.5 46c0 3.5-3.5 5.5-8 5.5" strokeWidth={3.6} style={ACCENT_STROKE} />
  <circle cx="34.5" cy="51.5" r="3" stroke="none" style={ACCENT} />
</>);

/** 앱 타일 —진한 바탕 + 흰 그림 + 밝은 포인트. 런처 격자·하단바 편집·위젯 머리가 같이 쓴다. */
export function AppTile({
  icon: Icon,
  tile,
  accent,
  size = 48,
  className = "",
  children,
}: {
  icon: AppGlyph;
  tile: string;
  accent: string;
  size?: number;
  className?: string;
  children?: ReactNode;
}) {
  const style = {
    width: size,
    height: size,
    borderRadius: Math.round(size * 0.234),
    background: tile,
    "--app-accent": accent,
    "--app-tile": tile,
  } as CSSProperties;
  return (
    <span aria-hidden="true" className={`relative flex shrink-0 items-center justify-center text-white shadow-sm dark:ring-1 dark:ring-inset dark:ring-white/15 ${className}`} style={style}>
      <Icon size={Math.round((size * 44) / 64)} />
      {children}
    </span>
  );
}

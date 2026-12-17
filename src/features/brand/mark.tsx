/**
 * 헬쑤의 첫 자음 ㅎ + 바벨. 앱·PWA·Android에서 같은 도형을 사용한다.
 * 2026-12-17 개편: ㅇ 은 86% 채운 "오늘의 진행 링", 끝의 민트 점이 '지금'. 윗점·원판은 민트.
 */
export const BRAND_ICON_BG = "#087f5b";
export const BRAND_ICON_MINT = "#63e6be";

/** 기본 SVG 요소만 사용해 ImageResponse에서도 렌더링한다. */
export function HelssuMark({
  size,
  scale = 0.82,
  background,
}: {
  size: number;
  scale?: number;
  background?: string;
}) {
  const t = `translate(50 50) scale(${scale}) translate(-50 -50)`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      {background ? <rect width="100" height="100" fill={background} /> : null}
      <g transform={t}>
        <line x1="41.4" y1="14.7" x2="58.6" y2="14.7" stroke={BRAND_ICON_MINT} strokeWidth="8.6" strokeLinecap="round" />
        <line x1="16.6" y1="31" x2="83.4" y2="31" stroke="#ffffff" strokeWidth="6.7" strokeLinecap="round" />
        <rect x="22.4" y="21.4" width="9.5" height="19" rx="4.2" fill={BRAND_ICON_MINT} />
        <rect x="68.1" y="21.4" width="9.5" height="19" rx="4.2" fill={BRAND_ICON_MINT} />
        <path d="M68.1 56.8A20 20 0 1 1 55.2 45.9" stroke="#ffffff" strokeWidth="9.5" strokeLinecap="round" fill="none" />
        <circle cx="55.2" cy="45.9" r="5" fill={BRAND_ICON_MINT} />
      </g>
    </svg>
  );
}

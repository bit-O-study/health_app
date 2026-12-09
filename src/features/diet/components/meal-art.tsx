import type { ReactNode } from "react";

import type { Meal } from "@/features/diet/meal";

/**
 * 끼니 그림 — 연필 선 + 크레용 결의 손그림(2026-12-09, 그림일기와 같은 결).
 *
 * 예전(2026-11-30) 납작한 단색 그림은 "AI 가 만든 아이콘 같다"는 말을 들어 다시 그렸다.
 *  - 선: 연필색 선을 살짝 흔들어(feDisplacementMap) 자로 그은 느낌을 없앤다. 한 번 더 겹쳐 그은 선도 있다.
 *  - 색: 크레용처럼 종이 결이 비치게 잘게 구멍을 낸다(feTurbulence 로 만든 마스크).
 *  - 선 색은 `--ma-ink` — 어두운 화면에서는 밝은 연필색으로 바뀐다.
 * 크기는 글자 크기를 따르고, 더 크게 쓰는 곳은 [&_svg] 로 키운다.
 */
const INK = "var(--ma-ink, #3b3128)";

function art(id: string, seed: number, children: ReactNode) {
  return (
    <svg viewBox="0 0 64 64" width="1.6em" height="1.6em" aria-hidden="true" className="inline-block [--ma-ink:#3b3128] dark:[--ma-ink:#e9dfcf]">
      <defs>
        {/* 연필 선 흔들기 */}
        <filter id={`ma-line-${id}`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves={2} seed={seed} result="w" />
          <feDisplacementMap in="SourceGraphic" in2="w" scale={2.2} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        {/* 크레용 — 종이 결 구멍 + 가장자리 흔들기 */}
        <filter id={`ma-crayon-${id}`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves={2} seed={seed + 7} result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 2.05" result="grain" />
          <feComposite in="SourceGraphic" in2="grain" operator="in" result="g" />
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves={2} seed={seed + 3} result="w" />
          <feDisplacementMap in="g" in2="w" scale={2.8} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      {children}
    </svg>
  );
}

/** 크레용으로 칠한 면. */
function Crayon({ id, children }: { id: string; children: ReactNode }) {
  return <g filter={`url(#ma-crayon-${id})`}>{children}</g>;
}

/** 연필 선. */
function Pencil({ id, children, width = 1.7 }: { id: string; children: ReactNode; width?: number }) {
  return (
    <g filter={`url(#ma-line-${id})`} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: INK }} strokeWidth={width}>
      {children}
    </g>
  );
}

export const MEAL_ART: Record<Meal, ReactNode> = {
  // 아침 — 접시 위 계란프라이와 토스트 한 쪽
  breakfast: art(
    "b",
    11,
    <>
      <Crayon id="b">
        <ellipse cx="32" cy="38" rx="27" ry="17" fill="#f4efe4" />
        <path d="M13 22c0-6 4-9 9-9 3-3 9-3 11 1 4 0 6 4 5 8l-2 19H15z" fill="#e3a857" />
        <path d="M16 23c0-4 3-6 6-6 2-2 7-2 9 1 3 0 4 3 4 5l-2 16H17z" fill="#f5d9a6" />
        <path d="M30 35c1-6 7-9 12-7 4-2 10 1 11 6 3 3 2 9-2 11-3 4-11 5-15 2-5 0-8-6-6-12z" fill="#fffdf6" />
        <circle cx="42" cy="37" r="6" fill="#f7a823" />
      </Crayon>
      <Pencil id="b">
        <path d="M5.5 38.5c1-9 13-16 27-16s26 7 26 16-12 16.5-26.5 16.5S5 47 5.5 38.5z" />
        <path d="M11 39c2 6 10 10 21 10 10 0 18-3 21-9" strokeWidth={1.1} opacity={0.55} />
        <path d="M13 22.5c0-6 4-9.5 9-9 3-3.5 9-3 11 1 4 0 6 4 5 8L36 41H15.5z" />
        <path d="M30 35c1-6 7-9 12-7 4-2 10 1 11 6 3 3 2 9-2 11-3 4-11 5-15 2-5 0-8-6-6-12z" />
        <circle cx="42" cy="37" r="6" />
        <path d="M39.5 34.5c1-1 2.5-1.5 3.5-1" strokeWidth={1.3} style={{ stroke: "#fff3cf" }} />
      </Pencil>
    </>,
  ),
  // 점심 — 수북한 밥공기와 젓가락
  lunch: art(
    "l",
    23,
    <>
      <Crayon id="l">
        <path d="M14 30c-1-9 6-14 11-12 2-5 11-6 14-1 6-2 12 4 11 13z" fill="#fffdf6" />
        <path d="M8 30h48c0 13-10 21-24 21S8 43 8 30z" fill="#4a7fbf" />
        <path d="M24 50h16l-1 6H25z" fill="#35618f" />
      </Crayon>
      <Pencil id="l">
        <path d="M14 30c-1-9 6-14 11-12 2-5 11-6 14-1 6-2 12 4 11 13" />
        <path d="M8 30h48c0 13-10 21-24 21S8 43 8 30z" />
        <path d="M24.5 50.5 25 56h14l.5-5.5" />
        <path d="M13 37c6 3 32 3 38 0" strokeWidth={1.3} style={{ stroke: "#d9e8f7" }} />
        <path d="M17 42.5c2 1 4-1 6 0s4-1 6 0 4-1 6 0 4-1 6 0 3-1 5 0" strokeWidth={1.1} style={{ stroke: "#d9e8f7" }} />
        <path d="M21 23.5h.1M27 21h.1M33 23h.1M38 20.5h.1M43 24h.1M30 26.5h.1" strokeWidth={2.2} opacity={0.45} />
        <path d="M40 8 58 26M44 6l16 18" strokeWidth={2} style={{ stroke: "#9c6b3f" }} />
      </Pencil>
    </>,
  ),
  // 저녁 — 김이 나는 뚝배기 찌개
  dinner: art(
    "d",
    37,
    <>
      <Crayon id="d">
        <path d="M7 31h50l-3 15c-2 7-10 11-22 11S12 53 10 46z" fill="#7b5a4a" />
        <ellipse cx="32" cy="31" rx="25" ry="7" fill="#9a7563" />
        <ellipse cx="32" cy="31" rx="20" ry="4.8" fill="#d9472b" />
        <rect x="19" y="28.5" width="7" height="5" rx="1" fill="#fff4d6" />
        <rect x="34" y="29" width="6" height="4.5" rx="1" fill="#fff4d6" />
        <circle cx="29" cy="31.5" r="1.8" fill="#5d9c45" />
        <circle cx="44" cy="31" r="1.6" fill="#5d9c45" />
      </Crayon>
      <Pencil id="d">
        <path d="M7 31.5c0-4 11-7.5 25-7.5s25 3.5 25 7.5-11 7-25 7S7 35.5 7 31.5z" />
        <path d="M7.5 33 10 46c2 7 10 11 22 11s20-4 22-11l2.5-13" />
        <path d="M3 34.5h5M56 34.5h5" strokeWidth={3} />
        <path d="M13 45c5 3 14 4 22 3" strokeWidth={1.1} opacity={0.5} />
        <path d="M23 20c-3-3 3-5 0-9s2-5 1-8M33 19c-3-3 3-5 0-9M42 20c-3-3 3-5 0-9s2-5 1-7" strokeWidth={1.4} opacity={0.6} />
      </Pencil>
    </>,
  ),
  // 간식 — 사과 하나
  snack: art(
    "s",
    53,
    <>
      <Crayon id="s">
        <path d="M32 21c6-5 21-4 21 11 0 13-9 24-16 24-2.5 0-3.5-1.5-5-1.5S29.5 56 27 56c-7 0-16-11-16-24 0-15 15-16 21-11z" fill="#de4a43" />
        <path d="M36 15c4-6 12-6 14-4-2 6-9 7-14 4z" fill="#62a348" />
        <path d="M17 30c0-4 2-7 5-8" strokeWidth={4} stroke="#f39a8e" strokeLinecap="round" fill="none" />
      </Crayon>
      <Pencil id="s">
        <path d="M32 21c6-5 21-4 21 11 0 13-9 24-16 24-2.5 0-3.5-1.5-5-1.5S29.5 56 27 56c-7 0-16-11-16-24 0-15 15-16 21-11z" />
        <path d="M32 21c0-5 1.5-9 4-12" strokeWidth={2.2} style={{ stroke: "#6b4a2b" }} />
        <path d="M36 15c4-6 12-6 14-4-2 6-9 7-14 4z" />
        <path d="M38 14c3-1 6-2 9-2.5" strokeWidth={1} opacity={0.5} />
        <path d="M44 48c3-3 5-8 5.5-12" strokeWidth={1.1} opacity={0.45} />
      </Pencil>
    </>,
  ),
};

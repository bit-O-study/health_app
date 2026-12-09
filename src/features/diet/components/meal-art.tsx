import type { ReactNode } from "react";

import type { Meal } from "@/features/diet/meal";

/**
 * 끼니 그림 — "빈 접시" 안(2026-12-09 사용자 선택, B안).
 *
 * 밥공기·국·계란프라이·사과 같은 음식 그림은 "AI 아이콘 같다"는 말을 들었다.
 * 그래서 음식을 그리지 않는다. 접시만 연필로 그리고,
 *  - 먹은 끼니: 접시에 그 끼니 색(칼로리 막대와 같은 색)을 크레용으로 한 번 칠한다.
 *  - 빈 끼니: 점선 접시와 '+' 만(EMPTY_PLATE). 사진·그림일기를 넣으면 그게 칸의 주인공이 된다.
 * 선은 연필처럼 살짝 흔들고(feDisplacementMap), 색은 크레용처럼 종이 결이 비친다.
 * 선 색은 `--ma-ink` — 어두운 화면에서는 밝은 연필색으로 바뀐다.
 * 크기는 글자 크기를 따르고, 더 크게 쓰는 곳은 [&_svg] 로 키운다.
 */
const INK = "var(--ma-ink, #3b3128)";

/** 끼니 색 — diet-tray 의 칼로리 막대(MEAL_BAR)와 같은 계열. */
export const MEAL_COLOR: Record<Meal, string> = { breakfast: "#f2b01e", lunch: "#2f6fb0", dinner: "#e0482e", snack: "#4f9d4a" };

/** 끼니마다 조금씩 다른 크레용 덩어리 모양(같은 도장처럼 보이지 않게). */
const BLOB: Record<Meal, string> = {
  breakfast: "M22 37c0-5 5-8 10-8 6 0 11 2 11 7s-4 8-10 8c-7 0-11-2-11-7z",
  lunch: "M19 38c1-6 8-9 14-8 7 1 12 4 11 8-1 5-9 7-15 6-6 0-11-2-10-6z",
  dinner: "M20 36c2-5 9-7 15-6 6 1 10 4 9 8-2 5-8 6-14 6-6-1-11-3-10-8z",
  snack: "M25 37c0-4 3-7 7-7 5 0 8 3 8 7s-3 6-8 6-7-2-7-6z",
};

function svg(id: string, seed: number, children: ReactNode) {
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

function plate(meal: Meal, seed: number) {
  const id = meal[0];
  return svg(
    id,
    seed,
    <>
      <g filter={`url(#ma-crayon-${id})`}>
        <path d={BLOB[meal]} fill={MEAL_COLOR[meal]} />
      </g>
      <g filter={`url(#ma-line-${id})`} fill="none" strokeLinecap="round" style={{ stroke: INK }}>
        <ellipse cx="32" cy="37" rx="27" ry="16" strokeWidth={1.7} />
        <ellipse cx="32" cy="37" rx="18" ry="10" strokeWidth={1.1} strokeDasharray="3 4" opacity={0.5} />
      </g>
    </>,
  );
}

/** 먹은 끼니 — 끼니 색이 칠해진 접시. */
export const MEAL_ART: Record<Meal, ReactNode> = {
  breakfast: plate("breakfast", 11),
  lunch: plate("lunch", 23),
  dinner: plate("dinner", 37),
  snack: plate("snack", 53),
};

/** 빈 끼니 — 점선 접시와 '+'. */
export const EMPTY_PLATE: ReactNode = svg(
  "e",
  61,
  <g filter="url(#ma-line-e)" fill="none" strokeLinecap="round" style={{ stroke: "#9a9184" }}>
    <ellipse cx="32" cy="37" rx="26" ry="15" strokeWidth={1.6} strokeDasharray="4 4" />
    <path d="M32 31v12M26 37h12" strokeWidth={2} />
  </g>,
);

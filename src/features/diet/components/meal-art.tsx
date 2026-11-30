import type { ReactNode } from "react";

import type { Meal } from "@/features/diet/meal";

/**
 * 끼니 그림 — 직접 그린 납작한 음식 그림(계란프라이·밥공기·뚝배기·사과). 2026-11-30.
 * 흔한 선 아이콘 대신 쓴다. 크기는 글자 크기를 따르고, 더 크게 쓰는 곳은 [&_svg] 로 키운다.
 */
function art(children: ReactNode) {
  return (
    <svg viewBox="0 0 32 32" width="1.6em" height="1.6em" aria-hidden="true" className="inline-block">
      {children}
    </svg>
  );
}

export const MEAL_ART: Record<Meal, ReactNode> = {
  breakfast: art(
    <>
      <path d="M6 13c1-6 8-9 13-7 3 1 4 3 6 5 3 3 3 8 0 11-2 2-5 1-7 3-3 3-9 3-11-1-1-2-3-3-3-6 0-2 1-3 2-5z" fill="#fff" stroke="#d6c9ad" strokeWidth="1.4" />
      <circle cx="15.5" cy="16" r="6" fill="#ffb81f" />
      <circle cx="13.5" cy="14" r="1.8" fill="#ffe08a" />
    </>,
  ),
  lunch: art(
    <>
      <path d="M6 16c0-5 4-8 6-7 1-3 6-3 8-1 3-1 7 3 6 8z" fill="#fff" stroke="#d6c9ad" strokeWidth="1.4" />
      <path d="M3 15h26c0 8-6 12-13 12S3 23 3 15z" fill="#2f6fb0" />
      <path d="M6.5 19.5c5 2 14 2 19 0" stroke="#bfdcf5" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <rect x="11" y="26" width="10" height="3" rx="1.5" fill="#245889" />
    </>,
  ),
  dinner: art(
    <>
      <path d="M11 9c-2-2 2-3 0-6M17 9c-2-2 2-3 0-6" stroke="#b9b2a8" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M4 14h24l-2 9c-1 4-5 6-10 6s-9-2-10-6z" fill="#4a3b34" />
      <ellipse cx="16" cy="14" rx="12.5" ry="3.8" fill="#6b554a" />
      <ellipse cx="16" cy="14" rx="9.5" ry="2.5" fill="#e0482e" />
      <rect x="9" y="12.6" width="4.5" height="2.8" rx=".8" fill="#fff6dc" />
      <circle cx="19.5" cy="14" r="1.5" fill="#4f9d4a" />
      <path d="M2 16h3M27 16h3" stroke="#4a3b34" strokeWidth="2.6" strokeLinecap="round" />
    </>,
  ),
  snack: art(
    <>
      <path d="M16 11c3-3 11-2 11 6 0 7-5 12-8 12-1.5 0-2-1-3-1s-1.5 1-3 1c-3 0-8-5-8-12 0-8 8-9 11-6z" fill="#e5484d" />
      <path d="M16 11c0-3 1-5 3-7" stroke="#6b4a2b" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M19 7c2-3 6-3 7-2-1 3-4 4-7 2z" fill="#4f9d4a" />
      <ellipse cx="10.5" cy="17" rx="1.8" ry="3" fill="#ff9a9d" />
    </>,
  ),
};

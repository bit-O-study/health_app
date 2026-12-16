import type { Metadata } from "next";

import { RunningMobileGate } from "@/features/running/running-mobile-gate";
import { runContextFromParams } from "@/features/running/run-context";

export const metadata: Metadata = {
  title: "실외 런닝 | HELTCH",
  description: "GPS로 거리·페이스·경로를 기록하는 실외 런닝(휴대폰 전용).",
  robots: { index: false, follow: false },
};

// 런닝 앱 하단바 '런닝 시작' — 실외 런닝만(2026-12-15). 예전 ?mode=indoor 는 무시한다.
export default async function RunningPage({
  searchParams,
}: {
  searchParams: Promise<{ day?: string; goal?: string; replaced?: string }>;
}) {
  const { day, goal, replaced } = await searchParams;
  // 루틴에서 열었으면(?day=) 그 맥락 — 저장할 때 붙고, 다음에 같은 루틴이 오면 이 설정으로 열린다.
  const context = runContextFromParams({ day, goal, replaced });
  return <RunningMobileGate context={context} />;
}

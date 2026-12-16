"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Smartphone } from "lucide-react";

import { OutdoorRun } from "@/features/running/outdoor-run";
import { saveRunContext, type RunContext } from "@/features/running/run-context";

/** 런닝 앱 첫 화면(기록) — 실외 런닝 '나가기'가 돌아가는 곳. */
export const RUNNING_APP_HOME = "/routine/running-records";

/**
 * 런닝 앱의 '런닝 시작' — **실외 런닝(GPS)만** 연다(2026-12-15).
 * 실내 런닝(카메라)은 런닝 앱에 없다. 운동 앱의 운동 모드 런닝 차례에서만 한다(IndoorRunPanel).
 * 예전 주소 /running?mode=indoor 로 들어와도 실외 런닝으로 연다.
 */

/** 휴대폰(터치 + 좁은 화면 / 모바일 UA)에서만 런닝 모드를 띄운다. */
function isMobileDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const mobileUa = /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(ua);
  const touch = (navigator.maxTouchPoints ?? 0) > 0 || "ontouchstart" in window;
  const narrow = Math.min(window.innerWidth, window.innerHeight) <= 820;
  return mobileUa || (touch && narrow);
}

export function RunningMobileGate({
  context = null,
}: {
  /** 루틴에서 연 런닝이면 그 일차·목표·대체 여부(런닝 이어하기, 2026-10-28). */
  context?: RunContext | null;
}) {
  const router = useRouter();
  const [state, setState] = useState<"checking" | "ok" | "desktop">("checking");
  const exitToHome = () => router.push(RUNNING_APP_HOME);

  // 끝나고 저장할 때 붙이도록 이 탭에 기억한다. 루틴 밖에서 열었으면 지난 맥락을 지운다(잘못 붙지 않게).
  useEffect(() => {
    saveRunContext(context);
  }, [context]);

  useEffect(() => {
    // SSR에서는 브라우저의 터치·화면 정보를 확인할 수 없다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(isMobileDevice() ? "ok" : "desktop");
  }, []);

  if (state === "checking") {
    return <div className="h-[calc(100dvh-env(safe-area-inset-top))] w-full bg-zinc-950" />;
  }

  if (state === "desktop") {
    return (
      <div className="flex h-[calc(100dvh-env(safe-area-inset-top))] w-full flex-col items-center justify-center gap-4 bg-zinc-950 px-6 text-center text-white">
        <Smartphone size={48} aria-hidden="true" />
        <h1 className="text-2xl font-bold">실외 런닝은 휴대폰 전용입니다</h1>
        <p className="max-w-xs text-sm leading-6 text-zinc-400">
          GPS로 달린 거리와 경로를 기록해서, 휴대폰의 헬쑤 앱에서 열어 주세요.
        </p>
      </div>
    );
  }

  return <OutdoorRun onExit={exitToHome} initialGoal={context?.goal} />;
}

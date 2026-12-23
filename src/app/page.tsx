import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { Logo } from "@/features/brand/logo";
import { isNativeAppFrom } from "@/lib/platform/is-native-app";
import { absoluteUrl, siteConfig } from "@/lib/seo";
import { getCurrentUser } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const host = (await headers()).get("host");
  return {
    alternates: { canonical: absoluteUrl("/") },
    verification: host === new URL(siteConfig.url).host
      ? { google: "GBYH_pS5bq9ePI5IpLGdrc-ggpdV_VjYPLgTm7XPuqc" }
      : undefined,
  };
}

export default async function HomePage() {
  const agent = (await headers()).get("user-agent") ?? "";
  if (isNativeAppFrom(agent, undefined) || (await getCurrentUser())) redirect("/home");

  return (
    <div className="app-page">
      <main className="app-container max-w-xl py-8">
        <Logo />
        <h1 className="mt-12 text-4xl font-bold leading-tight tracking-tight">
          오늘의 운동 루틴과<br />
          <span className="text-brand">헬스 기록을 한곳에</span>
        </h1>
        <p className="mt-5 text-base leading-7 text-muted">
          헬쑤에서 내 분할 루틴에 맞는 오늘의 운동을 확인하세요.
          세트마다 무게와 횟수를 기록하고, 휴식 타이머로 다음 세트를 준비할 수 있어요.
        </p>
        <Link href="/login?redirect=%2Fhome" className="mt-7 flex items-center justify-between rounded-2xl bg-brand px-5 py-4 font-bold text-white dark:text-zinc-950">
          내 루틴 시작하기 <ArrowRight size={20} aria-hidden />
        </Link>
        <section className="mt-12">
          <h2 className="text-xl font-bold">운동 전 워밍업 가이드</h2>
          <p className="mt-2 text-sm text-muted">로그인 없이 동작 방법을 살펴보세요.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link className="rounded-full bg-brand-soft px-4 py-3 text-brand" href="/conditioning/shoulder-circle">어깨 회전</Link>
            <Link className="rounded-full bg-brand-soft px-4 py-3 text-brand" href="/conditioning/cat-cow">캣카우</Link>
            <Link className="rounded-full bg-brand-soft px-4 py-3 text-brand" href="/conditioning/walking">걷기</Link>
          </div>
        </section>
        <Link href="/privacy" className="mt-12 inline-block text-sm text-muted underline">개인정보 처리방침</Link>
      </main>
    </div>
  );
}

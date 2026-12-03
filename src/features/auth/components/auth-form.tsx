"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { LoginProgress } from "@/features/auth/components/login-progress";
import { Loader2, LogIn, UserPlus } from "lucide-react";

import Link from "next/link";

import { cn } from "@/lib/utils";
import { authErrorMessage } from "@/features/auth/auth-error";
import { useHydrated } from "@/lib/use-hydrated";
import {
  Err,
  Notice,
  inputCls,
  labelCls,
  primaryBtnCls,
} from "@/features/auth/components/recover-ui";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { normalizePhone } from "@/features/auth/phone";
import { isNativeApp } from "@/lib/platform/is-native-app";
import { storePlatformFrom } from "@/lib/platform/store-platform";
import { reportAppEvent } from "@/lib/observability/report-client";
import { withPrefilled } from "@/lib/forms/prefilled";
import { usePrefilledInputs } from "@/lib/forms/use-prefilled-inputs";

type Mode = "login" | "signup";
type Provider = "google" | "kakao" | "apple";

// Apple 개발자 설정과 인증 서버의 apple 공급자를 켠 뒤에만 "1" 로 빌드한다.
const APPLE_LOGIN = process.env.NEXT_PUBLIC_APPLE_LOGIN === "1";
const PROVIDER_NAME: Record<Provider, string> = { google: "구글", kakao: "카카오", apple: "Apple" };

export function AuthForm({
  redirectTo,
  initialError = null,
}: {
  redirectTo: string;
  /** OAuth 콜백에서 실패하고 돌아온 경우의 에러 메시지(쿼리로 전달됨). */
  initialError?: string | null;
}) {
  const hydrated = useHydrated();
  // App Store 지침 4.8: 구글·카카오 로그인을 쓰면 Apple 로그인도 있어야 한다. Apple 로그인이 준비되기 전까지
  // 아이폰 앱에서는 소셜 로그인 버튼을 숨기고 이메일 로그인만 보인다(웹·안드로이드는 그대로).
  const hideSocial = hydrated && !APPLE_LOGIN && storePlatformFrom(navigator.userAgent) === "ios";
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(initialError);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<Provider | null>(
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    // A provider page can return through the browser's back/forward cache.
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) { setIsSubmitting(false); setOauthLoading(null); }
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  // 하이드레이션 전에 타이핑·자동완성된 값이 DOM 에만 남아 state 가 빈 채로 있으면
  // "이메일과 비밀번호를 입력해 주세요" 가 뜨며 로그인이 안 된다 → 마운트 때 끌어올린다.
  usePrefilledInputs(formRef, { email, password, name, nickname, phone }, (v) => {
    if (v.email !== undefined) setEmail(v.email);
    if (v.password !== undefined) setPassword(v.password);
    if (v.name !== undefined) setName(v.name);
    if (v.nickname !== undefined) setNickname(v.nickname);
    if (v.phone !== undefined) setPhone(v.phone);
  });

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setNotice(null);
  }

  /**
   * 가입 성공(세션 보유) 후 온보딩으로. 초대 링크 등 목적지가 있으면 이어서 전달.
   * ⚠ SPA 전환(router.replace+refresh)은 로그인 직후 미들웨어 getUser 왕복과 엉켜
   *   앱 WebView 에서 전환이 안 끝나고 무한 로딩된다 → 하드 네비게이션으로 세션 쿠키가
   *   실린 새 문서를 서버에서 렌더링하게 한다.
   */
  function finishSignup() {
    const q =
      redirectTo && redirectTo !== "/"
        ? `?redirect=${encodeURIComponent(redirectTo)}`
        : "";
    window.location.assign(`/onboarding${q}`);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || oauthLoading) return;
    setError(null);
    setNotice(null);

    // state 대신 **폼 DOM 의 실제 값**을 쓴다 — 하이드레이션 직전에 들어온 입력·
    // 자동완성이 state 에 안 올라왔을 수 있다(그때 로그인이 통째로 막혔다).
    const filled = withPrefilled(event.currentTarget, {
      email,
      password,
      name,
      nickname,
      phone,
    });

    if (!filled.email.trim() || !filled.password) {
      setError("이메일과 비밀번호를 입력해 주세요.");
      return;
    }
    if (filled.password.length < 6) {
      setError("비밀번호는 6자 이상이어야 합니다.");
      return;
    }
    if (mode === "signup") {
      if (!filled.name.trim()) {
        setError("이름을 입력해 주세요.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
    const supabase = createSupabaseBrowserClient();

    if (mode === "signup") {
      const normPhone = normalizePhone(filled.phone);
      // 이름·전화번호는 user_metadata 에 저장 → 온보딩 시 프로필로 복사됨.
      // 전화번호는 선택 — 안 넣으면 빈 문자열로 들어간다(아이디 찾기에서만 쓰인다).
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: filled.email.trim(),
        password: filled.password,
        options: {
          data: {
            name: filled.name.trim(),
            nickname: filled.nickname.trim(),
            phone: normPhone,
          },
        },
      });

      if (signUpError) {
        setError(authErrorMessage(signUpError.message));
        // 아직 로그인 전이라 지금은 못 보낸다 — 기기에 담아 뒀다가 다음 로그인 때 나간다.
        reportAppEvent("auth_failure", {
          message: `가입 실패: ${signUpError.message}`,
        });
        setIsSubmitting(false);
        return;
      }

      if (!data.session) {
        setNotice(
          "가입 완료. 이메일 확인이 필요한 설정이면 메일 인증 후 로그인해 주세요.",
        );
        setMode("login");
        setIsSubmitting(false);
        return;
      }

      // 가입 끝 → 바로 온보딩. **핸드폰 OTP 단계는 없다.**
      // Supabase Auth 의 Phone 공급자가 꺼져 있어(`updateUser({phone})` 이
      // 500 "Unable to get SMS provider") 운영에서도 어차피 항상 건너뛰어졌고,
      // 검증되지 않는 번호를 필수로 받으면서 한 화면을 더 태울 이유가 없다.
      // (나중에 Twilio 를 붙일 거면 여기서 다시 OTP 를 태우면 된다.)
      finishSignup();
      return;
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: filled.email.trim(),
      password: filled.password,
    });

    if (signInError) {
      setError(authErrorMessage(signInError.message));
      // 비밀번호 오타(Invalid login credentials)는 사용자 실수라 남기지 않는다.
      // 설정 오류·서버 장애처럼 **우리가 고쳐야 하는** 실패만 관측 대상이다.
      if (signInError.message !== "Invalid login credentials") {
        reportAppEvent("auth_failure", {
          message: `로그인 실패: ${signInError.message}`,
        });
      }
      setIsSubmitting(false);
      return;
    }

    // ⚠ SPA 전환 대신 하드 네비게이션 — 로그인 직후 미들웨어 왕복과 엉켜 전환이
    //   안 끝나는 무한 로딩을 막는다(로그인은 성공하는데 화면만 안 넘어가던 버그).
    window.location.assign(redirectTo);
    } catch {
      setError("로그인 연결에 실패했어요. 네트워크를 확인하고 다시 시도해 주세요.");
      setIsSubmitting(false);
    }
  }

  /** 구글/카카오/애플 로그인 — Supabase 가 provider 인증 페이지로 리다이렉트시킨다. */
  async function handleOAuth(provider: Provider) {
    setError(null);
    setNotice(null);
    setOauthLoading(provider);
    try {
    const supabase = createSupabaseBrowserClient();
    const callback = new URL("/auth/callback", window.location.origin);
    callback.searchParams.set("next", redirectTo);
    if (isNativeApp()) callback.searchParams.set("native", "1");
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: callback.toString(),
        // scopes(복수)는 기본값에 추가된다. 단수 scope로 이메일 요청을 제외한다.
        // Supabase Kakao의 Allow users without an email 설정과 함께 사용한다.
        ...(provider === "kakao"
          ? { queryParams: { scope: "profile_nickname profile_image" } }
          : {}),
      },
    });
    if (oauthError) {
      setError(authErrorMessage(oauthError.message));
      reportAppEvent("auth_failure", {
        message: `${PROVIDER_NAME[provider]} 로그인 실패: ${oauthError.message}`,
      });
      setOauthLoading(null);
    }
    // 성공하면 브라우저가 provider 로그인 페이지로 이동하므로 별도 처리 불필요.
    } catch {
      setError("로그인 연결에 실패했어요. 네트워크를 확인하고 다시 시도해 주세요.");
      setOauthLoading(null);
    }
  }

  return (
    <>
    <fieldset disabled={!hydrated || isSubmitting || oauthLoading !== null} className="min-w-0 w-full">
      {/* 아이폰 세그먼트 — 로그인/회원가입 전환 */}
      <div className="mb-4 grid grid-cols-2 gap-0.5 rounded-[10px] bg-zinc-100 p-0.5 dark:bg-white/[0.08]">
        {(["login", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            className={cn(
              "h-11 rounded-lg text-sm font-semibold transition",
              mode === m
                ? "bg-white text-zinc-950 shadow-sm dark:bg-zinc-700 dark:text-zinc-50"
                : "text-zinc-500 dark:text-zinc-400",
            )}
          >
            {m === "login" ? "로그인" : "회원가입"}
          </button>
        ))}
      </div>

      <form ref={formRef} className="space-y-3" onSubmit={handleSubmit}>
        {mode === "signup" ? (
          <>
            <div>
              <label className={labelCls} htmlFor="name">
                이름
              </label>
              <input
                id="name"
                type="text"
                autoComplete="name"
                required
                className={inputCls}
                placeholder="홍길동"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="nickname">
                닉네임 <span className="font-normal text-muted">(선택)</span>
              </label>
              <input
                id="nickname"
                type="text"
                autoComplete="nickname"
                maxLength={20}
                className={inputCls}
                placeholder="그룹·랭킹에 보일 이름 (미입력 시 이름 사용)"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="phone">
                전화번호 <span className="font-normal text-muted">(선택)</span>
              </label>
              <input
                id="phone"
                type="tel"
                autoComplete="tel"
                className={inputCls}
                placeholder="010-1234-5678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </>
        ) : null}

        <div>
          <label className={labelCls} htmlFor="email">
            이메일
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className={inputCls}
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="password">
            비밀번호
          </label>
          <input
            id="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            className={inputCls}
            placeholder="6자 이상"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error ? <Err>{error}</Err> : null}
        {notice ? <Notice>{notice}</Notice> : null}

        <button type="submit" disabled={isSubmitting} className={primaryBtnCls}>
          {isSubmitting ? (
            <Loader2 aria-hidden="true" className="animate-spin" size={17} />
          ) : mode === "login" ? (
            <LogIn aria-hidden="true" size={17} />
          ) : (
            <UserPlus aria-hidden="true" size={17} />
          )}
          {mode === "login" ? "로그인" : "회원가입"}
        </button>
      </form>

      {hideSocial ? null : (
        <>
        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-[var(--line)]" />
          <span className="text-xs text-zinc-400 dark:text-zinc-500">또는</span>
          <div className="h-px flex-1 bg-[var(--line)]" />
        </div>

        <div className="space-y-2">
          {APPLE_LOGIN ? (
            <button
              type="button"
              disabled={oauthLoading !== null}
              onClick={() => handleOAuth("apple")}
              className="app-press inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-full bg-black text-base font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-black"
            >
              {oauthLoading === "apple" ? <Loader2 aria-hidden="true" className="animate-spin" size={17} /> : <AppleIcon />}
              Apple로 계속하기
            </button>
          ) : null}
          <button
            type="button"
            disabled={oauthLoading !== null}
            onClick={() => handleOAuth("google")}
            className="app-press inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-full bg-zinc-100 text-base font-semibold text-zinc-800 transition disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white/[0.08] dark:text-zinc-100"
          >
            {oauthLoading === "google" ? (
              <Loader2 aria-hidden="true" className="animate-spin" size={17} />
            ) : (
              <GoogleIcon />
            )}
            구글로 계속하기
          </button>
          {/* 카카오 노랑(#FEE500)은 카카오 로그인 버튼 가이드 필수색이라 그대로 둔다. */}
          <button
            type="button"
            disabled={oauthLoading !== null}
            onClick={() => handleOAuth("kakao")}
            className="app-press inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-full bg-[#FEE500] text-base font-semibold text-[#191919] transition disabled:cursor-not-allowed disabled:opacity-60"
          >
            {oauthLoading === "kakao" ? (
              <Loader2 aria-hidden="true" className="animate-spin" size={17} />
            ) : (
              <KakaoIcon />
            )}
            카카오로 계속하기
          </button>
        </div>
        </>
      )}

      <p className="mt-3 text-center text-xs text-muted">
        가입하거나 계속하면 만 14세 이상이며{" "}
        <Link href="/terms" className="underline">이용약관</Link>과{" "}
        <Link href="/privacy" className="underline">개인정보처리방침</Link>에 동의하게 됩니다.
      </p>

      {mode === "login" ? (
        <div className="mt-3 flex items-center justify-center gap-3 text-sm text-zinc-500 dark:text-zinc-400">
          <Link href="/find-id" className="px-1 py-2 transition active:opacity-60">
            아이디 찾기
          </Link>
          <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-600">
            |
          </span>
          <Link href="/find-password" className="px-1 py-2 transition active:opacity-60">
            비밀번호 찾기
          </Link>
        </div>
      ) : null}
    </fieldset>
    {(isSubmitting && mode === "login") || oauthLoading ? <LoginProgress /> : null}
    </>
  );
}

function AppleIcon() {
  return (
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
      <path d="M16.37 12.7c.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.64.8-3.33.8-.69 0-1.75-.78-2.88-.76-1.48.02-2.85.86-3.61 2.18-1.54 2.67-.39 6.62 1.1 8.79.73 1.06 1.6 2.25 2.74 2.21 1.1-.04 1.52-.71 2.85-.71 1.33 0 1.7.71 2.87.69 1.19-.02 1.94-1.08 2.66-2.15.84-1.23 1.19-2.42 1.2-2.48-.02-.01-2.28-.88-2.3-3.53ZM14.2 6.23c.6-.73 1.01-1.75.9-2.76-.87.04-1.92.58-2.54 1.31-.56.65-1.05 1.68-.92 2.67.97.08 1.96-.49 2.56-1.22Z" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.57-5.17 3.57-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.95H1.26v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.26a12 12 0 0 0 0 10.78l4.01-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.61l4.01 3.1C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

function KakaoIcon() {
  return (
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24">
      <path
        fill="#191919"
        d="M12 3C6.48 3 2 6.48 2 10.8c0 2.77 1.85 5.2 4.64 6.58-.2.74-.73 2.68-.84 3.1-.13.51.19.5.4.37.16-.11 2.6-1.77 3.66-2.49.68.1 1.39.15 2.14.15 5.52 0 10-3.48 10-7.71C22 6.48 17.52 3 12 3Z"
      />
    </svg>
  );
}

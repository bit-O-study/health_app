import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

import { securityHeaders } from "./src/lib/security/headers";
import { supportConsoleRedirects } from "./src/features/support/console-redirects";
import { legacyTrainerRedirects } from "./src/features/groups/legacy-trainer-redirects";
import { legacyFitRedirects } from "./src/features/routine/fit-redirects";

/**
 * 배포본 식별자 — 실사용 오류 관측(1.3)에서 "어느 배포에서 난 오류인가"를 보려면
 * 클라이언트가 자기 빌드를 알아야 한다. 앱(APK)은 원격 웹을 띄우므로 실제로 자주
 * 바뀌는 쪽은 이 웹 빌드다. Vercel 이 아니면 'dev'.
 */
const BUILD_ID = (process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.GITHUB_SHA ?? "").slice(0, 7) || "dev";

const nextConfig: NextConfig = {
  // Windows 서버 자동 배포(2026-10-27)는 standalone 묶음(server.js)을 쓴다. Vercel 빌드는 그대로 둔다.
  output: process.env.VERCEL ? undefined : "standalone",
  env: { NEXT_PUBLIC_BUILD_ID: BUILD_ID },
  // 이미지 최적화 — 별다른 raw <img> 는 없지만 next/image 사용 시 AVIF/WebP 우선
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 7, // 일주일
  },
  // 개발 서버 전용 — Next 16 은 localhost 가 아닌 주소(127.0.0.1·같은 와이파이의 폰)에서 온
  // 개발 리소스 요청(HMR 등)을 막아, 화면은 떠도 JS 가 붙지 않아 버튼이 안 눌린다.
  // E2E·실기기 확인에 쓰는 주소를 허용한다(프로덕션 빌드에는 영향 없음).
  allowedDevOrigins: ["127.0.0.1", "192.168.*.*", "10.*.*.*"],
  // 압축은 기본 활성화이지만 명시
  compress: true,
  // 이달 기록 이미지(캘린더 3단계)는 한글 글꼴을 파일에서 읽는다 — 배포 번들에 같이 싣는다.
  outputFileTracingIncludes: {
    "/api/calendar/month-image": ["./src/assets/fonts/Pretendard-Bold.otf"],
    // 1년 기록 이미지(라이트, 2026-10-02) — 같은 한글 글꼴.
    "/api/fit/year-image": ["./src/assets/fonts/Pretendard-Bold.otf"],
  },
  // X-Powered-By 헤더 제거 — 보안·바이트 절감
  poweredByHeader: false,
  // 배럴 import 트리셰이킹 — 아이콘 등에서 쓰는 만큼만 번들(동작 동일, JS만 축소).
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  async redirects() {
    return [...supportConsoleRedirects(), ...legacyTrainerRedirects(), ...legacyFitRedirects()];
  },
  async headers() {
    return [
      {
        // 모든 응답에 보안 헤더. HSTS 는 https 환경에서만(로컬 dev 가 안 열린다).
        source: "/:path*",
        headers: securityHeaders(process.env.NODE_ENV === "production"),
      },
      {
        // 런닝머신 캐릭터(한 개 4~11MB) — 매번 다시 받지 않게. 모델을 바꾸면 파일 이름도 바꾼다.
        source: "/treadmill/models/:file",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // 풍경 사진 — 이름을 바꾸지 않고 고칠 수 있게 한 달만.
        source: "/treadmill/:kind(photo|portrait)/:file",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      },
      {
        source: "/manifest.webmanifest",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
};

export default function config(phase: string): NextConfig {
  const backendUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (phase === PHASE_DEVELOPMENT_SERVER && backendUrl && URL.canParse(backendUrl)) {
    const hostname = new URL(backendUrl).hostname.replace(/\.$/, "");
    if (hostname === "hgfsfupazyjcrmophmzc.supabase.co") {
      throw new Error("이전 헬쑤 DB는 로컬 개발에서 사용할 수 없습니다. .env.local의 NEXT_PUBLIC_SUPABASE_URL과 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY를 같은 백엔드 설정으로 바꿔 주세요.");
    }
  }
  return nextConfig;
}

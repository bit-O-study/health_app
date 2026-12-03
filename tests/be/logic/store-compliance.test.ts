import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { authErrorMessage } from "@/features/auth/auth-error";
import { storePlatformFrom } from "@/lib/platform/store-platform";

const read = (path: string) => readFileSync(path, "utf8");

describe("인증 오류 문구", () => {
  it.each([
    ["Invalid login credentials", "이메일 또는 비밀번호"],
    ["User already registered", "이미 가입된 이메일"],
    ["access_denied", "취소"],
    ["PKCE code verifier not found in storage.", "다시 시도"],
  ])("%s → 한글", (raw, expected) => {
    expect(authErrorMessage(raw)).toContain(expected);
  });

  it("모르는 원문은 그대로 보여 주지 않는다", () => {
    expect(authErrorMessage("boom: 여기로 입금하세요")).toBe("로그인하지 못했어요. 잠시 후 다시 시도해 주세요.");
  });
});

describe("스토어 앱 구분", () => {
  it("웹 브라우저는 null, 앱은 스토어별", () => {
    expect(storePlatformFrom("Mozilla/5.0 (iPhone) Safari")).toBeNull();
    expect(storePlatformFrom("Mozilla/5.0 (iPhone) helssu-app")).toBe("ios");
    expect(storePlatformFrom("Mozilla/5.0 (Linux; Android 14) helssu-app")).toBe("android");
  });
});

describe("스토어 규정", () => {
  it("앱에서는 광고 배너와 수동 결제 신청을 숨긴다", () => {
    expect(read("src/app/home/page.tsx")).toContain("(await requestStorePlatform()) ? null : <PromoBanner />");
    expect(read("src/app/groups/[id]/trainer/billing/page.tsx")).toContain("await requestStorePlatform()");
    expect(read("src/app/settings/trainer-pass/page.tsx")).toContain("{!inStoreApp && <section");
  });

  it("로그인 화면과 설정에서 약관·처리방침을 열 수 있다", () => {
    for (const path of ["src/features/auth/components/auth-form.tsx", "src/app/settings/page.tsx"]) {
      expect(read(path)).toContain('"/terms"');
      expect(read(path)).toContain('"/privacy"');
    }
  });

  it("백그라운드 위치 권한을 요청하지 않는다", () => {
    expect(read("android/app/src/main/AndroidManifest.xml")).not.toContain('"android.permission.ACCESS_BACKGROUND_LOCATION"');
  });
});

describe("아이폰 앱 — 로그인 방식", () => {
  it("Apple 로그인이 준비되기 전까지는 구글·카카오 버튼을 숨긴다(지침 4.8)", () => {
    const form = read("src/features/auth/components/auth-form.tsx");
    expect(form).toContain('storePlatformFrom(navigator.userAgent) === "ios"');
    expect(form).toContain("const hideSocial = hydrated && !APPLE_LOGIN");
    expect(form).toContain("{hideSocial ? null : (");
  });

  it("처리방침에 지도 제공처와 Apple 건강을 밝힌다", () => {
    const privacy = read("src/app/privacy/page.tsx");
    expect(privacy).toContain("OpenStreetMap 재단");
    expect(privacy).toContain("Apple 건강(HealthKit) 처리");
  });
});

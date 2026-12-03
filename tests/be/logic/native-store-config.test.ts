import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

describe("안드로이드 앱 복귀(로그인 뒤)", () => {
  const main = read("android/app/src/main/java/app/helssu/twa/MainActivity.java");

  it("로그인 뒤 돌아오는 주소는 앱이 쓰는 운영 주소여야 한다(옛 vercel 주소면 쿠키가 달라 로그인이 안 끝난다)", () => {
    expect(main).toContain("health.helthssu.co.kr");
    expect(main).not.toContain("vercel.app");
  });

  it("앱이 여는 주소와 앱 링크 주소가 같다", () => {
    const config = read("capacitor.config.ts");
    const manifest = read("android/app/src/main/AndroidManifest.xml");
    expect(config).toContain('"https://health.helthssu.co.kr"');
    expect(manifest).toContain('android:host="health.helthssu.co.kr"');
  });

  it("백그라운드 위치 권한은 요청하지 않는다", () => {
    expect(read("android/app/src/main/AndroidManifest.xml")).not.toContain('"android.permission.ACCESS_BACKGROUND_LOCATION"');
  });
});

describe("iOS 프로젝트", () => {
  const plist = read("ios/App/App/Info.plist");
  const delegate = read("ios/App/App/AppDelegate.swift");
  const project = read("ios/App/App.xcodeproj/project.pbxproj");

  it("권한 설명문이 있다 — 없으면 해당 기능을 쓰는 순간 앱이 종료되고 심사에서 거절된다", () => {
    for (const key of ["NSHealthShareUsageDescription", "NSCameraUsageDescription", "NSPhotoLibraryUsageDescription", "NSLocationWhenInUseUsageDescription"]) {
      expect(plist, key).toContain(`<key>${key}</key>`);
    }
  });

  it("64비트 기기 전용이고 암호화 수출 신고 항목이 있다", () => {
    expect(plist).toContain("<string>arm64</string>");
    expect(plist).not.toContain("<string>armv7</string>");
    expect(plist).toContain("<key>ITSAppUsesNonExemptEncryption</key><false/>");
  });

  it("helssu:// 로 돌아오면 앱 안에서 운영 주소의 콜백을 연다", () => {
    expect(plist).toContain("<string>helssu</string>");
    expect(delegate).toContain('url.scheme == "helssu"');
    expect(delegate).toContain("https://health.helthssu.co.kr/auth/callback");
    expect(delegate).toContain('["code", "next", "error"]');
    expect(delegate).not.toContain("vercel.app");
  });

  it("개인정보 매니페스트가 있고 Xcode 프로젝트에 등록돼 있다", () => {
    const manifest = read("ios/App/App/PrivacyInfo.xcprivacy");
    expect(manifest).toContain("<key>NSPrivacyTracking</key>\n\t<false/>");
    expect(manifest).toContain("NSPrivacyCollectedDataTypeHealth");
    expect(manifest).toContain("NSPrivacyCollectedDataTypePreciseLocation");
    expect(project.match(/PrivacyInfo\.xcprivacy/g)?.length).toBeGreaterThanOrEqual(4);
  });

  it("Xcode 프로젝트 파일의 괄호가 맞는다(손으로 고친 파일이라)", () => {
    const count = (re: RegExp) => project.match(re)?.length ?? 0;
    expect(count(/\{/g)).toBe(count(/\}/g));
    expect(count(/\(/g)).toBe(count(/\)/g));
  });

  it("HealthKit 권한과 앱 주소·이름이 설정돼 있다", () => {
    expect(read("ios/App/App/App.entitlements")).toContain("com.apple.developer.healthkit");
    expect(project).toContain("PRODUCT_BUNDLE_IDENTIFIER = app.helssu.twa;");
    // ios/App/App/capacitor.config.json 은 cap sync 가 만드는 파일이라 저장소에 없다 — 원본 설정을 본다.
    const config = read("capacitor.config.ts");
    expect(config).toContain('appendUserAgent: "helssu-app"');
    expect(config).toContain("ios: {");
    expect(config).toContain("@capgo/capacitor-health");
  });

  it("앱 아이콘은 1024px 이고 기본(캐퍼시터) 이미지가 아니다", () => {
    const icon = "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png";
    expect(existsSync(icon)).toBe(true);
    const buffer = readFileSync(icon);
    expect(buffer.readUInt32BE(16)).toBe(1024); // PNG 폭
    expect(buffer.readUInt32BE(20)).toBe(1024); // PNG 높이
    expect(buffer.readUInt8(25)).not.toBe(6); // color type 6 = 투명(알파) 포함 — App Store 아이콘은 투명 금지
    expect(statSync("ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png").size).toBeGreaterThan(1000);
  });
});

# 아이폰 앱 빌드·제출 순서 (Mac + Xcode)

`ios/` 프로젝트는 이미 만들어져 있다(Capacitor 8, Swift Package 방식). Windows 에서는 빌드·서명을 못 하므로
**Mac 에서 아래만 하면 된다.** 이 PC 에서는 파일을 만들고 검사하는 데까지만 확인했고, **Xcode 로 한 번도 빌드해
보지 않았다** — 첫 빌드에서 나는 오류는 아래 "알려진 위험"을 먼저 본다.

## 이미 해 둔 것
- 앱 주소 `https://health.helthssu.co.kr`, 앱 ID `app.helssu.twa`, 이름 "헬쑤", 버전 1.0(빌드 1)
- 권한 설명문(카메라·사진·위치·Apple 건강 읽기), HealthKit 권한(`App.entitlements`)
- 개인정보 매니페스트(`PrivacyInfo.xcprivacy`), 암호화 수출 신고 `ITSAppUsesNonExemptEncryption=false`
- 로그인 뒤 앱 복귀: `helssu://auth/callback` → `AppDelegate.swift` 가 운영 주소의 콜백을 앱 안에서 연다
- 아이콘(1024, 투명 없음)·시작 화면: `node tools/brand/render-ios-assets.mjs` 로 다시 만들 수 있다
- 아이폰 걸음수: Apple 건강에서 자동으로 읽는다(`src/features/health/steps-ios.ts`)
- 아이폰 앱 안에서는 구독 판매·광고·계좌이체 신청을 숨긴다

## Mac 에서 할 일
1. 저장소를 받고 `corepack pnpm install` → `corepack pnpm exec cap sync ios`
2. `ios/App/App.xcodeproj` 를 Xcode 로 연다(Package 의존성이 자동으로 풀린다).
3. Signing & Capabilities: **Team 선택**, Bundle Identifier 확인(`app.helssu.twa` 가 이미 다른 곳에 쓰이면 바꾸고 `capacitor.config.ts` 의 appId 도 같게).
   Capabilities 에 **HealthKit** 이 보이는지 확인(없으면 + Capability).
4. 실제 아이폰에서 한 번 실행해 확인: 로그인, 운동, 러닝(위치 권한), 건강 연동(걸음수 허용), 카메라(식단 사진).
5. Product ▸ Archive ▸ Distribute App ▸ App Store Connect ▸ Upload.
6. App Store Connect 에서 TestFlight 로 내부 테스트 → 심사 제출. 입력 초안은 `STORE-LISTING.md` 의 iOS 부분.

## 아직 안 된 것 (심사 전에 필요)
| 항목 | 이유 |
|---|---|
| Apple 로그인 | 구글·카카오 로그인이 있어 심사 지침 4.8 상 필요. 개발자 계정에서 Services ID·키를 만들고 인증 서버에 apple 공급자를 켠 뒤 `NEXT_PUBLIC_APPLE_LOGIN=1` 로 빌드. 엔타이틀먼트에 `com.apple.developer.applesignin` 추가 |
| 탈퇴 시 Apple 토큰 해지 | Apple 로그인을 켜면 필수 |
| 푸시 알림 | iOS 에는 푸시 플러그인이 없다(APNs 미구성). 없어도 제출은 되지만 알림은 안 간다 |
| 앱 안 구독 판매 | 애플 인앱결제(StoreKit) 구현 전까지 iOS 앱에서는 숨김 |
| 백그라운드 러닝 | iOS 에는 백그라운드 위치 플러그인이 없다 — **화면을 켜 둔 채 달릴 때만** 기록된다(러닝 화면은 화면 켜짐을 유지) |
| 소셜 로그인 앱 복귀 | `AppDelegate.swift` 의 복귀 처리는 실기기 확인 전 |

## 알려진 위험
- **심사 4.2(최소 기능)**: 웹 주소를 그대로 띄우는 앱은 "웹사이트 포장"으로 거절될 수 있다. 심사 메모에 앱 전용 기능(Apple 건강 연동,
  카메라 운동 횟수 세기, GPS 러닝, 푸시)을 구체적으로 적고, 로그인 없이는 볼 수 없으니 **심사용 계정**을 꼭 제공한다.
- `project.pbxproj` 의 개인정보 매니페스트 등록은 손으로 넣었다. Xcode 가 열자마자 오류를 내면 파일을 지우고
  File ▸ Add Files 로 `PrivacyInfo.xcprivacy` 를 다시 추가한다.
- Xcode 의 Privacy Report(Product ▸ Archive 후 Generate Privacy Report)로 실제 사용 API 와 매니페스트가 맞는지 확인한다.

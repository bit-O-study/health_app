# 스토어 제출 점검 (2026-12-01)

## 코드에 반영한 것

| 항목 | 내용 |
|---|---|
| 이용약관 | `/terms` 신설(금지 콘텐츠·신고·차단·건강 고지·구독). 로그인 화면·설정·구독 화면에서 연결 |
| 개인정보처리방침 | 실제 구성(자체 서버·Cloudflare·메일·푸시)과 위치·심박·수면·생리 기록 항목 반영 |
| 오류 문구 | 인증 오류 원문(영어) 대신 한글 |
| 광고 | 스토어 앱에서는 외부 서비스 배너 숨김(웹은 그대로) |
| 외부 결제 | 앱에서는 팀 요금제 계좌이체·트레이너 정액권 신청 숨김 |
| iOS 구독 | iOS 앱에서는 구독 판매·구글 안내 숨김(애플 인앱결제 붙이기 전까지) |
| 안드로이드 | `ACCESS_BACKGROUND_LOCATION` 제거, 앱 주소를 `health.helthssu.co.kr` 로 |
| iOS 권한 문구 | `tools/setup-ios-health.mjs` 에 카메라·사진·위치 설명 추가 |
| Apple 로그인 | 버튼 코드만. `NEXT_PUBLIC_APPLE_LOGIN=1` 로 빌드해야 보인다(기본 꺼짐) |

## 제출 전에 반드시 (남은 것)

### 공통
- [ ] `src/lib/legal.ts` 의 운영자명·문의 이메일 채우기
- [ ] 계정 영구 삭제: 코드 완료(탈퇴 30일 뒤, 2026-12-02 이후 탈퇴자부터). 배포 후 `?dryRun=1` 확인하고 서버에서 `tools/ops/register-purge-task.ps1` 실행해야 실제로 돈다
- [ ] 약관 문구 확인: 신고 24시간 안 처리, 만 14세 미만 가입 불가(가입 화면에서 검사하지는 않음)
- [ ] AI 기능을 열 때: 사진 분석도 외부 AI 전송 전 동의 받기
- [ ] 심사용 테스트 계정, 스크린샷, 설명, 연령 등급

### Google Play
- [ ] 실기기: 화면을 끈 상태의 야외 러닝 기록(백그라운드 위치 권한 제거 후)
- [ ] 서명한 AAB: 1.0.11(12) 서명 전 빌드는 성공. 업로드 키 파일을 `HELSSU_KEYSTORE_PROPERTIES` 로 알려 주고 `gradlew bundleRelease`. `assetlinks.json` 지문(66:D3:…)의 키가 있는지 먼저 확인. target API 36 충족
- [ ] 입력 초안: `STORE-LISTING.md`
- [ ] 콘솔: 데이터 보안 양식, Health Connect 신고, 계정 삭제 URL `/account-deletion`, 방침 URL `/privacy`
- [ ] 구독 상품·서비스 계정(`PLAY-BILLING-SETUP.md`)

### App Store
- [ ] Apple Developer 계정, Mac + Xcode (`ios/` 프로젝트가 아직 없다)
- [ ] Apple 로그인 설정(Services ID·키·인증 서버 공급자), 탈퇴 시 Apple 토큰 해지
- [ ] 구독을 팔려면 애플 인앱결제(StoreKit) 구현
- [ ] iOS 푸시(APNs)·백그라운드 러닝은 iOS 플러그인 구성에 없다
- [ ] 심사 위험: 웹 주소를 그대로 띄우는 앱은 4.2(최소 기능)로 거절될 수 있다

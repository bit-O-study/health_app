# 스토어 출시 할 일 (2026-12-01 기준)

## 먼저 — 서명 키 백업 (잃어버리면 안 되는 것)

- 위치: 개발 PC `C:\Users\NB0075\.helssu-keys\` 의 `upload.jks`, `keystore.properties`(비밀번호)
- **두 파일을 USB·비밀번호 관리자 등 PC 밖 한 곳에 복사해 둔다.** 저장소·메신저에는 올리지 않는다.
- 지문(SHA-256): `E9:4C:C7:11:4D:E4:34:E8:B2:51:3F:17:9D:D3:8E:8E:B1:AD:74:77:92:23:FC:E5:56:E8:ED:D6:B4:F9:44:F3`

## Google Play — 순서대로

### 서버 — 삭제 예약 등록 (2027-01-01 전)
- [ ] 서버에서 `tools/ops/register-purge-task.ps1` 실행(작업 `BitO-Cron-purge-withdrawn`, 매일 12:00 서버 시각)
- [ ] `/api/cron/purge-withdrawn?dryRun=1` 을 `Authorization: Bearer <CRON_SECRET>` 로 불러 200 확인. 첫 대상이 생기는 2027-01-01 뒤에 대상 수와 `purge-withdrawn.log` 를 한 번 더 확인(파일 삭제는 운영에서 아직 실행해 본 적 없음)

### 사람이 해야 하는 것
- [ ] 서명 키 백업(위)
- [ ] 휴대폰: 화면을 끈 상태로 야외 러닝이 기록되는지 확인(백그라운드 위치 권한을 뺐다)
- [ ] 휴대폰: 구글·카카오 실제 계정 로그인 후 앱으로 돌아오는지
- [ ] 비밀번호 찾기 인증 메일이 실제로 오는지
- [ ] Play Console 개발자 계정(없으면 가입. 새 개인 계정은 정식 출시 전 비공개 테스트 조건이 있으니 콘솔 안내 확인)
- [ ] 콘솔에 앱 만들기(`app.helssu.twa`), AAB 올리기, Play 앱 서명 사용
- [ ] 올린 뒤 콘솔의 **앱 서명 키** SHA-256 을 `public/.well-known/assetlinks.json` 에 추가
- [ ] 등록정보·데이터 보안·Health Connect·포그라운드 서비스 입력(초안: `STORE-LISTING.md`)
- [ ] 스크린샷(휴대폰), 512px 아이콘, 1024×500 대표 이미지
- [ ] 심사용 이메일 계정을 만들어 콘솔 "앱 액세스"에 입력
- [ ] 구독을 팔면: 구독 상품·서비스 계정 설정(`PLAY-BILLING-SETUP.md`)

### 서명한 AAB 만들기

```powershell
$env:JAVA_HOME='C:\Users\NB0075\.jdks\jdk-21.0.12.1+1'
$env:ANDROID_HOME='C:\Users\NB0075\android-sdk'
$env:HELSSU_KEYSTORE_PROPERTIES='C:\Users\NB0075\.helssu-keys\keystore.properties'
corepack pnpm cap:sync
cd android; .\gradlew.bat --no-daemon bundleRelease
# 결과: android\app\build\outputs\bundle\release\app-release.aab
```

다음에 올릴 때마다 `android/app/build.gradle` 의 `versionCode` 를 올린다(지금 13, 이름 1.0.12).
**서명한 AAB: `releases/apk/2026-12-03/helssu-1.0.12-13.aab`** (로그인 뒤 앱 복귀 주소 수정 포함 — 1.0.11 은 올리지 말 것).
워크트리에서 `cap sync` 하면 `capacitor.settings.gradle` 이 PC 전용 경로로 바뀌니 커밋하지 않는다.

## 운영 중에 지켜야 하는 것

- 게시물 신고는 **24시간 안에** 확인한다(약관에 약속함).
- 문의 메일(bitoStudy@gmail.com)을 확인한다. 삭제·복구 요청이 이리로 온다.
- 탈퇴 계정 30일 뒤 영구 삭제: 앱에는 배포됐지만 **서버 예약은 아직 등록하지 않았다**(아래). 등록 전에는 아무것도 지워지지 않는데, 화면·약관에는 30일 뒤 삭제한다고 안내하므로 **2027-01-01 전에 등록**해야 한다.
- 2026-12-02 이전 탈퇴자는 자동 삭제하지 않는다. 요청이 오면 직접 지운다.

## App Store — 프로젝트는 준비됨, Mac 에서 빌드·제출만 남음 (2026-12-03)

자세한 순서는 `IOS-BUILD.md`. 이 PC(Windows)에서는 빌드·서명을 못 해서 **Xcode 로 한 번도 빌드해 보지 않았다.**

- [x] `ios/` 프로젝트 생성(권한 설명문, HealthKit, 개인정보 매니페스트, 아이콘·시작 화면, 로그인 앱 복귀)
- [x] 아이폰 걸음수(Apple 건강) 자동 읽기
- [ ] **Apple Developer 계정 + Mac + Xcode** (사람이 해야 함)
- [ ] Apple 로그인 설정 후 `NEXT_PUBLIC_APPLE_LOGIN=1`, 탈퇴 시 Apple 토큰 해지 구현
- [ ] 구독을 팔려면 애플 인앱결제(StoreKit) 구현(지금 iOS 앱에서는 판매를 숨김)
- [ ] iOS 푸시(APNs)·백그라운드 러닝은 플러그인이 없어 미구성
- [ ] 심사 위험: 웹 주소를 그대로 띄우는 앱은 4.2(최소 기능)로 거절될 수 있다 → 심사 메모와 심사용 계정 필수

## 나중에

- [ ] AI 기능을 열 때: 사진 분석도 외부 AI 전송 전 동의 받기
- [ ] 만 14세 미만 가입 불가는 문구로만 알린다. 확인 절차가 필요한지 결정
- [ ] 인증 서버 Site URL 이 옛 vercel 주소
- [ ] E2E 정리용 DB 설정(`.env.test.local`)이 옛 DB — 가입 테스트 계정이 운영에 남는다
- [ ] 서버에 `daily-reminders`·`weekly-group-mvp` 예약 작업이 없다(무활동 알림만 등록돼 있음) — 의도인지 확인

## 이미 반영한 것

이용약관(`/terms`), 개인정보처리방침 갱신, 운영자·문의 정보, 인증 오류 한글화, 앱 안 광고·계좌이체 신청 숨김,
iOS 앱 구독 판매 숨김, 백그라운드 위치 권한 제거, 앱 주소 `health.helthssu.co.kr`, 탈퇴 30일 뒤 영구 삭제,
버전 1.0.11(12)와 업로드 서명 설정.

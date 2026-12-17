# APK 배포 이력 (자동 생성)

> `tools/release/release-apk.mjs` 가 다시 만든다. 직접 고치지 말고 `history.json` 을 고칠 것.
> `검증` 은 실기기 확인(`tools/RELEASE-CHECKLIST.md`)을 통과한 빌드만 ✅ 가 된다 — 롤백은 ✅ 중에서만 고른다.

| 빌드(KST) | 버전 | 커밋 | 파일 | 크기 | 검증 | 비고 |
| --- | --- | --- | --- | ---: | :---: | --- |
| 2026-12-17 17:49 | 1.0.13 (14) | `aef5fb2` | `releases/apk/2026-12-17/helssu-v1.0.13-14-aef5fb2-20261217-1749.apk` | 9.5 MB | — |  |
| 2026-10-08 17:35 | 1.0.7 (8) | `04d422d` | `releases/apk/2026-10-08/helssu-v1.0.7-8-04d422d-20261008-1735-dirty-mlkit-play-services-10mb.apk` | 9.5 MB | — | mlkit-play-services-10mb |
| 2026-10-07 16:25 | 1.0.6 (7) | `31d36e4` | `releases/apk/2026-10-07/helssu-v1.0.6-7-31d36e4-20261007-1625-dirty-helssu-name-body-comp-device-ocr.apk` | 50.6 MB | — | helssu-name-body-comp-device-ocr |
| 2026-09-29 15:49 | 1.0.5 (6) | `0b8e850` | `releases/apk/2026-09-29/helssu-v1.0.5-6-0b8e850-20260929-1549-dirty-jimkkun-rebrand.apk` | 9.2 MB | — | jimkkun-rebrand (동일 빌드 재현 1회) |
| 2026-09-02 16:42 | 1.0.3 (4) | `9009110` | `releases/apk/2026-09-02/helssu-v1.0.3-4-9009110-20260902-1642-dirty-post-billing.apk` | 12.8 MB | ✅ | SM-S911N/Android16: 탭 22회 순회·운동모드 진입/중단 크래시 0, PID 유지 / logcat: `releases/apk/2026-09-02/logcat-9009110-1788336852657.txt` |
| 2026-09-02 14:48 | 1.0.3 (4) | `f5befd1` | `releases/apk/2026-09-02/helssu-v1.0.3-4-f5befd1-20260902-1448-dirty-play-billing.apk` | 12.8 MB | — | play-billing |
| 2026-08-21 12:20 | 0.0.0 (0) | `nogit` | `releases/apk/2026-08-21/helssu-debug-v4-health-connect-fix.apk` | 9.1 MB | — | 규칙 도입 전 보관분(backfill) |
| 2026-08-21 10:47 | 0.0.0 (0) | `nogit` | `releases/apk/2026-08-21/helssu-debug-v3-tab-crash-fix.apk` | 9.0 MB | — | 규칙 도입 전 보관분(backfill) |
| 2026-08-20 23:44 | 0.0.0 (0) | `nogit` | `releases/apk/2026-08-20/helssu-debug-v3-login-fix.apk` | 9.0 MB | — | 규칙 도입 전 보관분(backfill) |
| 2026-08-20 23:35 | 0.0.0 (0) | `nogit` | `releases/apk/2026-08-20/helssu-debug-v2.apk` | 9.0 MB | — | 규칙 도입 전 보관분(backfill) |
| 2026-08-20 23:15 | 0.0.0 (0) | `nogit` | `releases/apk/2026-08-20/helssu-debug-oauth-fix.apk` | 13.5 MB | — | 규칙 도입 전 보관분(backfill) |
| 2026-08-20 20:08 | 0.0.0 (0) | `nogit` | `releases/apk/2026-08-20/helssu-debug.apk` | 13.5 MB | — | 규칙 도입 전 보관분(backfill) |
| 2026-07-23 17:43 | 0.0.0 (0) | `f71de43` | `releases/apk/2026-07-23/app-debug-2026-07-23-f71de43.apk` | 13.5 MB | — | 규칙 도입 전 보관분(backfill) / 내용 동일이라 삭제된 파일 흡수: 2026-07-28/app-debug-2026-07-28-5c5d87c.apk, 2026-08-11/app-debug-2026-08-11-5ea9aee.apk (동일 빌드 재현 2회) |
| 2026-07-22 15:06 | 0.0.0 (0) | `e91bbe3` | `releases/apk/2026-07-15/app-debug-2026-07-15-e91bbe3.apk` | 13.5 MB | — | 규칙 도입 전 보관분(backfill) |
| 2026-07-22 15:06 | 0.0.0 (0) | `66b4565` | `releases/apk/2026-07-15/app-debug-2026-07-15-66b4565.apk` | 13.5 MB | — | 규칙 도입 전 보관분(backfill) / 내용 동일이라 삭제된 파일 흡수: 2026-07-15/app-debug-2026-07-15-c5528e1.apk (동일 빌드 재현 1회) |
| 2026-07-22 15:06 | 0.0.0 (0) | `dddc6b6` | `releases/apk/2026-07-13/app-debug-2026-07-13-dddc6b6.apk` | 10.1 MB | — | 규칙 도입 전 보관분(backfill) |
| 2026-07-22 15:06 | 0.0.0 (0) | `b0b4fc4` | `releases/apk/2026-07-13/app-debug-2026-07-13-b0b4fc4.apk` | 10.1 MB | — | 규칙 도입 전 보관분(backfill) / 내용 동일이라 삭제된 파일 흡수: 2026-07-13/app-debug-2026-07-13-b394822.apk (동일 빌드 재현 1회) |
| 2026-07-22 13:15 | 0.0.0 (0) | `1652a39` | `releases/apk/2026-07-06/app-debug-2026-07-06-1652a39.apk` | 10.1 MB | — | 규칙 도입 전 보관분(backfill) / 내용 동일이라 삭제된 파일 흡수: 2026-07-06/app-debug-2026-07-06-8c070ea.apk (동일 빌드 재현 1회) |
| 2026-07-22 13:05 | 0.0.0 (0) | `nogit` | `releases/apk/2026-07-01/helssu-debug.apk` | 10.1 MB | — | 규칙 도입 전 보관분(backfill) |

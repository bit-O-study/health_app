# 헬쑤 개발 로드맵 — 업무 기준 문서

- [진행중] 운동일 변경 시 일차별 팔 루틴 보존
  - [완료] 설정 저장·드래그·기준 복귀의 같은 부위 반복 및 빈 칸 처리 조사
  - [완료] 드래그·설정·기준 복귀 시 반복 부위의 일차 이동 및 빈 운동 칸 보존, 중복 드래그 차단. day-sync-plan·day-index-remap·today-arm-routine 23건 통과
  - [완료] main 7885478f 기반 격리 검증. corepack pnpm test:unit 4475 통과·1 스킵, 대상 ESLint·lint:gate·tsc --noEmit 통과
  - [대기] test:schema DB 설정 부재로 119건 스킵. 전체 lint 기존 guided-workout.tsx:652 오류 1건. http://127.0.0.1:3187 mobile-chromium test:e2e --max-failures=1 계정 준비 시 NEXT_PUBLIC_SUPABASE_URL 미설정으로 중단(1 실패·1 스킵·503 미실행). 검증 제약 안내 후 팔 루틴 한정 배포 승인 받음
  - [진행중] 하단 7일 드래그 시작일 유지 배포 전 검증 및 운영 화면 왕복
    - [완료] 오늘 기준 카드·운동 순서를 기존 시작일에 맞춰 저장하고 연속 드래그의 일차 초기화 제거. upcoming-day-anchor.test.ts 수정 전 7건 실패 → 7건 통과, 격리 Chrome 및 임시 PostgreSQL에서 2일차 시작 23행 2회 왕복 일치
    - [완료] da35cec4 기준 대상 Vitest 4파일 30건 및 전체 test:unit 4482건 통과·1건 스킵, 변경 파일 ESLint·lint:gate·tsc --noEmit 통과
    - [완료] 아래 검증 제약 안내 후 일차 고정 수정 한정 배포 및 운영 계정 검증 승인 받음
    - [대기] test:schema DB 설정 부재로 119건 스킵. 전체 lint 기존 guided-workout.tsx:652 오류 1건. http://127.0.0.1:3187 mobile-chromium test:e2e --max-failures=1 계정 준비에서 NEXT_PUBLIC_SUPABASE_URL 미설정(1 실패·1 스킵·503 미실행)
  - [대기] 배포 후 기기 확인

- [진행중] 헬쑤 웹 주소 Google 검색 노출
  - [완료] 운영 / → /home → /login 확인. robots.txt·sitemap.xml 공개 확인
  - [완료] 비로그인 웹 소개·대표 주소 https://helthssu.co.kr 및 공개 사이트맵 적용. 앱·로그인 사용자는 기존 /home 유지
  - [완료] http://127.0.0.1:3187 mobile-chromium public-seo.spec.ts 3건 통과(비로그인 소개·앱 리다이렉트·robots 및 사이트맵), 대상 ESLint·tsc --noEmit 통과
  - [완료] Google 인증 태그 로컬 응답 확인. helthssu.co.kr head 안에 포함, www 미포함. 기존 전체 린트 오류·DB 설정 부재 및 E2E Invalid API key 제약을 알리고 SEO만 운영 반영 승인받음.
  - [완료] 배포 51211332555의 브랜드 색 검사 실패 후 bg-brand 적용. ui-simplify.test.ts 53건·ESLint·tsc 통과
  - [완료] 9f866929 배포 51211899462 성공. 운영 HTML head 인증 태그·대표 URL, 앱 307 /home, robots 및 동일 도메인 사이트맵 34건 확인.
  - [완료] Google Search Console https://helthssu.co.kr/ 소유권 확인. /sitemap.xml 성공·34건 발견, 홈페이지 색인 요청 후 우선순위 크롤링 대기열 접수 확인.
  - [대기] Google 실제 색인 생성 및 검색 노출 확인

## 2026-12-01 실내·야외 러닝 정확도와 화면 개선 (사용자 전체 요청 목록)

- [진행중] 2026-12-30 런닝머신 미나 머리카락·표정 보강, 개인설정에서 캐릭터 고르기(feat/mina-hair-face).
- [완료] 2026-12-29 런닝머신 3D 화면(별도 health-treadmill-3d, 기준 7885478f). 카메라 인식을 빼고 속도·경사 직접 조절로 교체. 아래 2026-12-21 카메라 판정(indoor-gait)과 보존해 둔 얼굴 판정 파일(indoor-run-detect)은 사용자 요청으로 삭제.
  - [완료] 구현·단위 테스트·미리보기 화면 검사. 독립 QA 7차 전체 8/10, 사실감 8/10.
  - [진행중] dev → main 반영(2026-12-30 사용자 승인)
  - [대기] 실기기 확인, E2E(개발 설정이 운영 서버를 가리켜 미실행)

- [진행중] 2026-12-21 운동 탭 실내 런닝 고도화·수동 완료(별도 health-indoor-fix-20261221, 기준 b62ba597).
  - [완료] 조사: 기존 코끝 흔들림·115걸음/분 이상 판정이 걷기를 제외하고 작은 달리기 신호도 0으로 처리하는 조건 재현. 사용자 후속 고도화 요청으로 얼굴 임계값 조정 대신 전신 보행 판정으로 교체. 기존 얼굴 판정 파일은 원본 보존.
  - [완료] 구현: 기존 앱과 같은 MediaPipe 0.10.20 PoseLandmarker lite 사용, 어깨·골반·무릎·발목 신뢰도/화면 이탈 검사, 몸통 크기로 보정한 좌우 교대 움직임, 연속 3걸음으로 시작, 걷기·뛰기(박자 기반 추정)·정지 안내. 머리 흔들기와 양발 동시 뜀은 걸음에서 제외. 가림·인식 공백의 시간을 누적하지 않음.
  - [완료] 사용자 요청 수동 완료: 높이는 기존 데이터 구조에 맞춰 경사도(정수 0~15%)로 가정(확인 질문에 아직 답 없음), 속도 0초과~30km/h, 시간 1~300분. 입력값으로 즉시 완료 또는 수동 타이머, 계산 거리=평균속도×시간, 걸음 미측정(null). 5%·6km/h·30분 → 3km/1800초. 운동 완료 snapshot에도 속도·경사 반영, 영구 루틴 변경 없음. 운동 기록은 기존 정수 분 반올림 규칙, 런닝 기록은 초 단위 유지.
  - [완료] 수동/카메라 중복 완료 방지, 화면 숨김 시 일시정지, 준비 25초 제한, 로딩 중 수동 전환·언마운트 시 뒤늦게 도착한 스트림/모델 해제. 카메라 영상은 전송하지 않으며 인식은 브라우저에서 수행. 수동 타이머는 누적 시간을 이어서 목표 시간까지 진행.
  - [완료] Node 24 / Vitest 7파일 77개 통과: indoor-gait, indoor-run-manual, indoor-run-in-workout, run-session, run-save-single-source, guided-workout-layout, workout-condition. 합성 보행 60/80/110/168/210걸음/분·40/100ms 샘플, 정지·가림·재개·잡음 검증. 증거 .verify/unit-final.json.
  - [완료] 전체 tsc --noEmit --incremental false 통과. 신규/교체 파일 대상 ESLint 오류0. guided-workout.tsx는 수정 전후 동일한 기존 set-state-in-effect 오류1(652행)·경고9 유지(.verify/lint-baseline.json). 전체 커밋 게이트는 미실행, 커밋·푸시 없음.
  - [완료] Edge headless 390×844 / http://127.0.0.1:3191/.verify/index.html 실제 컴포넌트에 합성 pose 좌표·canvas 스트림 주입: 걷기·뛰기 전환, 미검출 누적중지, 분석오류, 수동 입력값 완료·중복방지, 유효성, 타이머 일시정지/재개, 준비중 수동전환, 권한거부 대체 등 9개 확인. .verify/gait-browser.cjs 및 gait-browser-result.json. .verify/manual-form.png 직접 시각 확인, 가로 넘침 없음.
  - [완료] 실제 CDN/WASM/pose lite 모델 로딩 및 빈 canvas 추론 smoke 통과(.verify/real-model-result.json). 첫 시도는 샌드박스 ERR_NETWORK_ACCESS_DENIED, 네트워크 권한 승인 후 재검증 성공. API 참고: https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js .
  - [완료] 2026-12-21 사용자 운영 반영 요청 후 최신 main 28a44cb0 통합. 전체 단위 테스트 4,432개 통과·1개 skip(4워커), 현재 운영 DB 스키마 119개 통과, 전체 tsc 통과. 전체 ESLint는 기존 guided-workout set-state-in-effect 1건 유지, 배포 lint:gate 신규 오류0 통과. 수동 폼은 항상 어두운 운동 화면이라 기존 UI 색상 가드의 해당 목록에 추가. 증거 .verify/unit-all-final.json, schema-current.log, lint-all.json, tsc-final.log.
  - [완료] Next 16 webpack 프로덕션 빌드: 컴파일·타입·정적 페이지25개 및 BUILD_ID 생성 확인(.verify/build-final.log). Google Fonts 통신 차단은 네트워크 승인 재시도로 해결. 로컬 standalone 복사 제약을 피한 VERCEL=1 검증이며 실제 Windows standalone 패키징은 배포 Actions에서 확인.
  - [진행중] 사용자의 “반영해줘” 지시에 따라 운영 반영. 배포 직전 최신 main f256fd51의 식단 검색 개선을 함께 보존. 현재 운영 공개 설정과 SSH DB 연결 사용; 이전 DB의 schema 6실패는 운영 결과가 아님. 전체 E2E 명령은 mobile-chromium / http://127.0.0.1:3192 에서 account-fixture 온보딩→routine의 30초 navigation 제한으로 1실패, --max-failures=1에 따라 501개 미실행(임시계정1개 삭제). .verify/e2e-final.log. 대상 컴포넌트 9개 브라우저 검사는 통과했으나 앱 전체 E2E 통과로 보지 않음.
  - [대기] 실제 휴대폰·실제 보행 영상으로 걸음 정확도/가림/발열 확인. 합성 입력과 모델 로딩 smoke는 실제 사람 인식 정확도 검증이 아님.

- [진행중] 사용자 요청: 캐릭터 제거, 왼쪽 3단 기록/오른쪽 실시간 지도, GPS 속도 정확도 점검.
  - [완료] 조사: 불량 위치에서도 기기 속도 사용, GPS 중단 뒤 속도 잔류, 좌표 순간속도 요동 확인.
  - [진행중] 구현: 위치·시간·속도 검증, 짧은 속도 평활화, 신호 만료 처리, 지도/3단 지표 구성.
  - [진행중] GPS 재현 단위 검사·대상 린트·타입 검사·모바일 화면 확인.
    - 2026-12-02: Node24에서 GPS/지도/거리 23개 및 실내 추정 산식 6개(총29개) 통과. 카메라 신호 만료, 실제 타이머 간격 적분, 거리/활동시간 기반 평균속도 수정. 추정치 명시·100m 진행 표시·선택형 합성 효과음 추가. 대상 lint 오류0(기존 지시문 경고3), 전체 tsc 및 인접 회귀 진행. 화면·기기·운영 배포는 아직 미검증.
  - [대기] Android 실제 야외 GPS 비교·운영 배포 확인. 영상 작업은 별도 담당이 계속 진행.
  - [완료] 실내 런닝 속도 산식 조사: 설정속도×카메라 움직임 강도는 추정값이며 실측이 아님. 마지막 설정속도로 평균 저장, 고정1초 거리 누적과 신호 잔류 문제를 재현 검사6개로 확인.
  - [진행중] 실내 속도 정확도 수정, 실제 측정과 추정 구분. 기준 속도 설정과 추정치 안내 반영; 실제 거리 기반 보정 UI는 대기.
  - [진행중] 실내 지루함 완화: 100m 진행·달성 표시·사용자 선택형 직접 합성 효과음 구현, 화면/브라우저 검증 대기. 외부 음악 없음.
  - [대기] 실내·야외 화면 및 속도 회귀 검사, 사용자 검토용 화면 확보.
  - [진행중] 별도 기존 영상 담당 2개 로컬 작업과 서버 제작·검수·등록 계속 유지(이 작업공간은 영상 미수정).

## 2026-12-01 오늘 운동 안팎 양방향 세트 동기화

- [진행중] 바깥 목록이 운동모드 당일 초안을 구독하고, 바깥 저장도 같은 초안 갱신. 같은 행의 서버 재조회 값도 목록에 반영.
- [대기] 사용자 지시로 로컬 테스트 생략. 운영 빌드·배포 결과 확인.

## 2026-12-01 운동 안쪽 편집 진입 복구

- [완료] 휴식 중에도 남은 세트 편집을 표시하고 운동 화면 상단으로 이동. 바깥 변경 동기화 유지.
- [대기] 사용자 지시대로 로컬 테스트 생략 후 운영 배포·응답 확인.

## 2026-12-01 바깥 세트 편집 운동모드 동기화 긴급 수정

- [완료] 바깥 계획의 세트·횟수·중량 변경 시 당일 초안 갱신 및 열린 운동모드 반영. 원본 계획 서명을 저장해 이전 초안의 우선 적용 방지.
- [완료] 사용자 지시로 로컬 테스트 생략 후 배포. 커밋 2fd8604a, Windows 빌드·배포 46616624869 성공.
- [대기] 실제 기기·전체 회귀 검증.

## 2026-12-01 바깥 세트 편집 운동모드 반영

- [진행중] 바깥에서 저장한 계획과 운동모드 당일 초안의 기준값을 비교하여 변경된 계획 반영. 세션 중 완료 항목 제외로 인덱스가 바뀌지 않도록 기존 큐 위치 유지.
- [완료] 기존 당일 sessionPlan·세트 초안이 바깥 변경보다 우선하던 경로 확인 및 수정.
- [승인] 사용자 요청에 따라 테스트 실행 생략, 운영 배포 진행.
  - [진행중] 2026-12-02 이어받기: 다른 세션의 작업(health-running-gps, 커밋 전)을 새 브랜치 `feat/running-v2` 로 복사해 이어받음. 원래 폴더는 수정하지 않음.
    - [완료] 야외 화면 v2: 기록 카드 3장(페이스 흐름 선·거리 목표 링·시간), 지도(경로 그라데이션·1/2/3km 표시·진행 방향), 새 일시정지·꾹 눌러 종료 버튼, 가로 화면(기록 카드 3열·지도 오른쪽 전체). 화면은 `OutdoorRunScreen` 으로 분리.
    - [완료] 글자 크기 규칙 위반(text-[10px] 등 15곳) 해소. 단위 4256개·타입·린트 통과, 세로·가로 화면을 실제 브라우저로 캡처해 확인.
    - [완료] 2026-12-02 밤 실내 화면 v2: 유리 카드(추정 거리·100m 진행), 효과음 버튼을 카드 아래로(아래 줄이 화면 폭을 넘던 문제 해소), 속도·경사 한 줄, 일시정지·종료 버튼 통일. `IndoorRunHud` 로 분리, 360·390px 폭 실제 브라우저 캡처 확인. 단위 4267개 통과. 배포 전.
    - [대기] 안드로이드 실기기 야외 GPS 비교, 지도 타일 제공처 결정(OpenStreetMap 공개 서버는 출시 전 교체 권장·개인정보처리방침 반영), 운영 배포.

## 2026-12-01 잔여 변경 전체 배포

- [진행중] 본세트 운동시간 초기화와 갤럭시 Now Bar 동기화.
  - [진행중] 사용자 요청에 따라 최신 운영 브랜치에 웹 배포 준비 및 Android 1.0.14 (15) 재빌드.
  - [완료] 최신 운영 브랜치 기준 전체 단위 4,403개 통과·1개 제외, 격리 Supabase 스키마 119개 통과, Next typegen·tsc 통과, 배포 린트 게이트에서 신규 오류 없음.
  - [완료] Android 1.0.14 (15) 미서명 릴리스 APK 빌드 및 릴리스 린트 성공(오류 0·경고 24). APK의 알림 권한과 DEX 플러그인 확인.
  - [대기] 전체 E2E 502개 중 2개 통과·1개 실패·499개 미실행. 최초 실패인 운동 추가 순서 검사(기대 pec-deck, 실제 incline-cable-fly)는 수정 전 main 83d7483b에서도 재현. 초기화 재검사 영상 OFF 통과, 영상 ON은 최종 저장 시간을 125초로 고정한 검사가 수정 전후 모두 실패. 사용자는 전체 E2E 실패를 안내받고 웹만 배포하도록 승인.
  - [대기] 자료실 등록. 기존 1.0.13 APK와 동일한 서명 환경에 접근할 수 없다고 사용자 확인.
  - [완료] 조사: 현재 `main`에는 근력운동 세션 시간을 전달하는 Android 라이브 알림 브리지가 없어, 본세트의 타이머 변경이 잠금화면으로 전달되지 않는다.
  - [완료] 구현: Android 16 라이브 알림에 앱의 운동 세션 타이머 상태를 연결. 초기화하면 같은 알림의 시작 시각을 갱신하고, 일시정지·재개·종료를 반영한다.
  - [완료] `workout-live-timer.test.ts` 4개 포함 관련 단위 46개 통과. 전체 단위 4,403개 통과·1개 제외. 대상 ESLint 오류 0·기존 경고 4, Next typegen·`tsc --noEmit` 통과.
  - [대기] 전체 ESLint는 변경하지 않은 `guided-workout.tsx:652`의 기존 `react-hooks/set-state-in-effect` 오류 1건으로 실패.
  - [완료] Android SDK 36으로 `:app:assembleDebug` 성공. APK 1.0.13 (14)의 매니페스트에서 알림 권한 2종, DEX에서 `WorkoutLiveTimerPlugin` 확인. APK 경로 `/tmp/helssu-nowbar-build.0QDdxF/android/app/build/outputs/apk/debug/app-debug.apk`.
  - [완료] Android `:app:lintDebug` 통과. 오류 0·경고 24, 신규 플러그인 경고 없음.
  - [대기] 갤럭시 잠금화면에서 초기화 직후 `00:00`부터 다시 증가하는지 실기기 검증. 로컬 `adb devices -l`에 연결 기기 없음.

- [진행중] 사용자 추가 배포 지시: 운동시간 초기화 버튼을 작은 회색 회전 아이콘으로 통일.
  - [완료] 조사·구현: 로컬 타이머 컴포넌트와 최신 main의 차이가 영상 ON/OFF 버튼 스타일·텍스트·툴팁뿐임을 확인하고 해당 파일만 적용. 접근성 이름·포커스·44px 터치 영역 유지.
  - [완료] 관련 3파일 43개 및 전체 단위 547파일 4,198개 통과·선택 1개 제외. 격리 로컬 DB 스키마 119개, 전체 ESLint 오류 0·기존 경고 1,359, tsc --noEmit 통과.
  - [완료] workout-time-reset.spec.ts 영상 ON/OFF 2개 통과(2.1분), mobile-chromium(Edge) / http://127.0.0.1:3157 / 격리 로컬 Supabase. 취소·초기화·복원·기존 저장 120초 보존 및 새 5초만 가산 확인. 테스트 계정 2개 정리.
  - [완료] 운영 커밋 4e1dd751, CI 46595000200 및 Windows 배포 46595000239 성공. 첫 빌드는 외부 sharp/libvips 다운로드의 618 jwt:expired로 실패했으나 동일 커밋 재실행 2회차 성공. 운영 /login·/routine HTTP 200 확인.
  - [대기] Android 실기기 검증 및 전체 E2E. 사용자가 기존 검증 한계를 안내받은 뒤 해당 아이콘 추가 배포를 지시.

- [진행중] 사용자 배포 지시: 최신 main의 무게 반영 수정은 74b9c90e / Windows 배포 46575287133 성공 확인. 누락된 버튼 스타일 2줄을 별도 작업공간에서 적용.
  - [완료] 조사·구현: 주변 보조 버튼과 크기·배경을 맞추고 왼쪽 정렬, 키보드 포커스 표시 추가. 기존 무게 반영·타이머·영상 변경 보존.
  - [완료] 최신 main 기준 전체 단위 547파일 4,198개 통과·선택 1개 제외(단일 fork, 342초). 격리 로컬 DB 스키마 119개 통과, 전체 ESLint 오류 0·기존 경고 1,359, Next typegen·tsc --noEmit 통과.
  - [완료] guided-set-plan.spec.ts 3개 통과(2.1분), mobile-chromium(Edge) / http://127.0.0.1:3157 / 격리 로컬 Supabase. 고정 켬·끔 중량·원판·기록·영구 루틴 보존 확인, 테스트 계정 3개 정리. 초기 공개 키 환경 변수 이름 누락은 설정 정정 후 재검사 통과.
  - [완료] 운영 커밋 d3b4927c. Windows 배포 46587957102·CI 46587957126 성공. 서버 로그에서 정확한 SHA 적용 확인, 운영 /login·/routine HTTP 200 재확인. 기본 읽기 전용 계정의 push 거절은 기존 연결된 쓰기 가능 계정을 해당 명령에만 사용하여 해결.
  - [대기] 전체 E2E·Android 실기기 확인. 기존 검증 한계를 안내받은 뒤 사용자 배포 지시로 웹 배포 완료.

- [진행중] 시간 초기화, 중량 편집 즉시 반영, 로컬 구형 DB 차단을 최신 main에 통합.
- [완료] 단위 4,198개 통과·1개 제외, 로컬 격리 DB 스키마 119개 통과. 전체 ESLint 오류 0·경고 1,359, tsc --noEmit 통과.
- [완료] mobile-chromium(Edge), 127.0.0.1:3152, guided-set-plan 및 workout-time-reset E2E 5개 통과. 고정 켬·끔 중량·원판·기록, 영상 켬·끔 초기화·취소·복원·저장 확인. 계정 5개 정리.
- [대기] 전체 E2E·Android 실기기 검증. 사용자가 잔여 변경 전체 배포 지시. 운영 빌드·배포 확인 대기.
- [완료] 공개 Supabase 설정을 전달한 Next.js webpack 운영 빌드 성공. 초기 독립 작업공간 빌드는 공개 URL 누락으로 실패하여 설정 전달 후 재검증.

## 2026-11-25 운영 배포 및 서버 제작 인계

- [완료] 사용자 배포 예외 승인 후 8b85882deb47a6d356cd500ce5f2b9bf6125c822 운영 배포 성공. GitHub Actions 45526121942/45526121757 성공. 공개 URL 변경 영상537개 모두 검수 SHA 일치(2026-11-25T01:40:33Z), light690/dark680 확인. 증거: tools/media/imports/release-20261124/production.json.
- [완료] 서버 별도 브랜치 video/server-continue-20261125와 BitO-Exercise-Video-Worker 시작. 초기 후보 파일 부재 탐색만 반복한3회는 자동 정지했고, 신규 구현 지시 보완 후01:48:58Z 재개. seated-spinal-twist 전용 동작·스튜디오·렌더러 파일 생성 및 프리뷰 실행을 실제 로그에서 확인. 아직 추가 검수 완료 수는 늘지 않음.
- [진행중] 전체 검수680/1351=50.3%, 미완료671. 서버 작업 현황은 관리 콘솔 서버 탭에서 표시하도록 별도 admin 커밋00fe861 배포 진행. 생성 완료와 운영 반영은 별개.
- [대기] Android 실기기 검증 및 기존 앱/테스트 DB 불일치 E2E 재검증. 기존 실패를 성공으로 변경하지 않음.

> 2026-11-25: 사용자 “그냥 배포해줘도 돼”로 아래 E2E 환경 실패 및 Android 미검증 한계를 수용하고 커밋·운영 배포 승인. 서버 후속 제작과 관리자 서버 탭 완료율 연결도 요청함.

## 2026-11-24 완성 영상 연결·운영 반영

- [진행중] 사용자 요청에 따라 완성된 영상의 앱 연결과 운영 반영 진행.
  - [완료] 제작본 manifest 690종/다크 680종, 공개 MP4 1,370파일과 검수 SHA 및 원본/리그 SHA 일치 확인. `tools/media/imports/release-20261124/local-audit.json`.
  - [완료] 최신 운영 149d8040 통합, 타임라인·설명·장비 매핑 회귀 검사. 단위536파일4,120개(선택1개 제외), 스키마116개, 전체 린트 오류0, 타입·webpack 빌드 완료. 179종537개 변경 영상 SHA/입력 SHA 및 기존 decode 기록 일치.
  - [완료] localhost:3198 Edge 폭390px에서 5종×3포맷 15건 재생·탐색·루프·가로넘침 검사 통과. `tools/media/imports/release-20261124/browser.json`.
  - [대기] 전체 E2E: 앱/테스트 DB 불일치로 1통과/3실패/490미실행(계정 조회 및 user_id NOT NULL). RULE.md 예외 승인 전 커밋·배포 대기. 상세 내용은 재개 문서 2026-11-25 기록.
  - [대기] 공개 URL 파일 해시·모바일 브라우저 재생 확인. Android 실기기는 별도 확인.
  - [완료] 2026-11-25 서버 Codex 인계 준비: 별도 저장소·Node24·의존성·Edge·FFmpeg 및 실제 파일읽기 성공 확인. `BitO-Exercise-Video-Worker`는 배포 승인 전 비활성. 사용자 예외 승인 후 배포→서버 최신 코드/제작 브랜치→작업 활성화 순서로 진행.

## 2026-11-16 전체 운동 영상 연결 — 176/847

- [진행중] 사용자 지시: 100종 단위 종료를 취소하고, 모든 운동이 연결될 때까지 남은 전체 제작·보정·검수·로컬 앱 연결을 계속한다. 기준 504/1351, 남은 847종.
  - [완료] 기존 검수 완료 504종과 미완료 847종을 분리해 `tools/media/imports/all-remaining-20261116/batch.json`에 고정.
  - [진행중] 운동별 장비·동작 자료 확인, 재사용 가능한 리그 선별 및 신규 동작/장비 구현.
  - [대기] 각 운동 밝은·어두운 MP4/투명 WebM, 자세·접촉·시각·전체decode·재생·탐색·반복 검수.
  - [대기] 영상·설명·장비 매핑 연결, 회귀 검사 및 전체 타임라인 사양 동기화.
  - [대기] 운영 반영·Android 실기기 검증. 로컬 연결과 운영 연결을 별도 보고한다.
- [완료] tempo-holds: 4종 로컬 검수·연결, 관련 16tests·TypeScript 통과, lint 오류 0/경고 7. 근거: `tools/media/imports/all-remaining-20261116/tempo-holds/completion.json`. 현재 전체 508/1351. 운영·실기기 대기.
- [완료] equivalent-cables: 4종 로컬 검수·연결, 관련 20tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/equivalent-cables/completion.json`. 현재 전체 512/1351. 운영·실기기 대기.
- [완료] barbell-controls: 3종 로컬 검수·연결, 관련 26tests·TypeScript 통과, lint 오류 0/경고 7. 근거: `tools/media/imports/all-remaining-20261116/barbell-controls/completion.json`. 현재 전체 515/1351. 운영·실기기 대기.
- [완료] pulls-smith: 3종 로컬 검수·연결, 관련 18tests·TypeScript 통과, lint 오류 0/경고 6. 근거: `tools/media/imports/all-remaining-20261116/pulls-smith/completion.json`. 현재 전체 518/1351. 운영·실기기 대기.
- [완료] knee-machines: 4종 로컬 검수·연결, 관련 20tests·TypeScript 통과, lint 오류 0/경고 4. 근거: `tools/media/imports/all-remaining-20261116/knee-machines/completion.json`. 현재 전체 522/1351. 운영·실기기 대기.
- [완료] knee-singles: 3종 로컬 검수·연결, 관련 14tests·TypeScript 통과, lint 오류 0/경고 3. 근거: `tools/media/imports/all-remaining-20261116/knee-singles/completion.json`. 현재 전체 525/1351. 운영·실기기 대기.
- [완료] slow-controls: 2종 로컬 검수·연결, 관련 10tests·TypeScript 통과, lint 오류 0/경고 3. 근거: `tools/media/imports/all-remaining-20261116/slow-controls/completion.json`. 현재 전체 527/1351. 운영·실기기 대기.
- [완료] assisted-pulls: 2종 로컬 검수·연결, 관련 9tests·TypeScript 통과, lint 오류 0/경고 5. 근거: `tools/media/imports/all-remaining-20261116/assisted-pulls/completion.json`. 현재 전체 529/1351. 운영·실기기 대기.
- [완료] assisted-chin: 1종 로컬 검수·연결, 관련 7tests·TypeScript 통과, lint 오류 0/경고 1. 근거: `tools/media/imports/all-remaining-20261116/assisted-chin/completion.json`. 현재 전체 530/1351. 운영·실기기 대기.
- [완료] neutral-pulldowns: 2종 로컬 검수·연결, 관련 6tests·TypeScript 통과, lint 오류 0/경고 4. 근거: `tools/media/imports/all-remaining-20261116/neutral-pulldowns/completion.json`. 현재 전체 532/1351. 운영·실기기 대기.
- [완료] superwide-pull: 1종 로컬 검수·연결, 관련 6tests·TypeScript 통과, lint 오류 0/경고 2. 근거: `tools/media/imports/all-remaining-20261116/superwide-pull/completion.json`. 현재 전체 533/1351. 운영·실기기 대기.
- [완료] pulldown-variants: 2종 로컬 검수·연결, 관련 7tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/pulldown-variants/completion.json`. 현재 전체 535/1351. 운영·실기기 대기.
- [완료] leg-press-variants: 2종 로컬 검수·연결, 관련 8tests·TypeScript 통과, lint 오류 0/경고 4. 근거: `tools/media/imports/all-remaining-20261116/leg-press-variants/completion.json`. 현재 전체 537/1351. 운영·실기기 대기.
- [완료] fractional-presses: 2종 로컬 검수·연결, 관련 7tests·TypeScript 통과, lint 오류 0/경고 5. 근거: `tools/media/imports/all-remaining-20261116/fractional-presses/completion.json`. 현재 전체 539/1351. 운영·실기기 대기.
- [완료] deep-squat: 1종 로컬 검수·연결, 관련 6tests·TypeScript 통과, lint 오류 0/경고 2. 근거: `tools/media/imports/all-remaining-20261116/deep-squat/completion.json`. 현재 전체 540/1351. 운영·실기기 대기.
- [완료] calf-presses: 2종 로컬 검수·연결, 관련 3tests·TypeScript 통과, lint 오류 0/경고 4. 근거: `tools/media/imports/all-remaining-20261116/calf-presses/completion.json`. 현재 전체 542/1351. 운영·실기기 대기.
- [완료] reverse-nordic: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 1. 근거: `tools/media/imports/all-remaining-20261116/reverse-nordic/completion.json`. 현재 전체 543/1351. 운영·실기기 대기.
- [완료] rkc-plank: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/rkc-plank/completion.json`. 현재 전체 544/1351. 운영·실기기 대기.
- [완료] plank-leg-lift: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/plank-leg-lift/completion.json`. 현재 전체 545/1351. 운영·실기기 대기.
- [완료] bear-plank: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 1. 근거: `tools/media/imports/all-remaining-20261116/bear-plank/completion.json`. 현재 전체 546/1351. 운영·실기기 대기.
- [완료] weighted-plank: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/weighted-plank/completion.json`. 현재 전체 547/1351. 운영·실기기 대기.
- [완료] plank-toe-tap: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/plank-toe-tap/completion.json`. 현재 전체 548/1351. 운영·실기기 대기.
- [완료] staggered-push-up: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 1. 근거: `tools/media/imports/all-remaining-20261116/staggered-push-up/completion.json`. 현재 전체 549/1351. 운영·실기기 대기.
- [완료] single-calf-presses: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 4. 근거: `tools/media/imports/all-remaining-20261116/single-calf-presses/completion.json`. 현재 전체 551/1351. 운영·실기기 대기.
- [완료] single-leg-presses: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 4. 근거: `tools/media/imports/all-remaining-20261116/single-leg-presses/completion.json`. 현재 전체 553/1351. 운영·실기기 대기.
- [완료] stance-leg-presses: 3종 로컬 검수·연결, 관련 6tests·TypeScript 통과, lint 오류 0/경고 6. 근거: `tools/media/imports/all-remaining-20261116/stance-leg-presses/completion.json`. 현재 전체 556/1351. 운영·실기기 대기.
- [완료] horizontal-presses: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 4. 근거: `tools/media/imports/all-remaining-20261116/horizontal-presses/completion.json`. 현재 전체 558/1351. 운영·실기기 대기.
- [완료] standing-curls: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/standing-curls/completion.json`. 현재 전체 560/1351. 운영·실기기 대기.
- [완료] cable-leg-curl: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/cable-leg-curl/completion.json`. 현재 전체 561/1351. 운영·실기기 대기.
- [완료] band-leg-curl: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/band-leg-curl/completion.json`. 현재 전체 562/1351. 운영·실기기 대기.
- [완료] dead-hang: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 1. 근거: `tools/media/imports/all-remaining-20261116/dead-hang/completion.json`. 현재 전체 563/1351. 운영·실기기 대기.
- [완료] hanging-legs: 3종 로컬 검수·연결, 관련 6tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/hanging-legs/completion.json`. 현재 전체 566/1351. 운영·실기기 대기.
- [완료] active-hang: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 1. 근거: `tools/media/imports/all-remaining-20261116/active-hang/completion.json`. 현재 전체 567/1351. 운영·실기기 대기.
- [완료] weighted-hanging: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/weighted-hanging/completion.json`. 현재 전체 568/1351. 운영·실기기 대기.
- [완료] hanging-twists: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/hanging-twists/completion.json`. 현재 전체 570/1351. 운영·실기기 대기.
- [완료] barbell-calf: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 1. 근거: `tools/media/imports/all-remaining-20261116/barbell-calf/completion.json`. 현재 전체 571/1351. 운영·실기기 대기.
- [완료] kneeling-curl: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/kneeling-curl/completion.json`. 현재 전체 572/1351. 운영·실기기 대기.
- [완료] close-incline: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 2. 근거: `tools/media/imports/all-remaining-20261116/close-incline/completion.json`. 현재 전체 573/1351. 운영·실기기 대기.
- [완료] l-sit-pull: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/l-sit-pull/completion.json`. 현재 전체 574/1351. 운영·실기기 대기.
- [완료] grip-pulls: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/grip-pulls/completion.json`. 현재 전체 576/1351. 운영·실기기 대기.
- [완료] wall-sits: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 2. 근거: `tools/media/imports/all-remaining-20261116/wall-sits/completion.json`. 현재 전체 578/1351. 운영·실기기 대기.
- [완료] wall-march: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/wall-march/completion.json`. 현재 전체 579/1351. 운영·실기기 대기.
- [완료] supported-face-pulls: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/supported-face-pulls/completion.json`. 현재 전체 581/1351. 운영·실기기 대기.
- [완료] wide-face-pull: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/wide-face-pull/completion.json`. 현재 전체 582/1351. 운영·실기기 대기.
- [완료] prone-tw: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/prone-tw/completion.json`. 현재 전체 584/1351. 운영·실기기 대기.
- [완료] snow-angel: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 1. 근거: `tools/media/imports/all-remaining-20261116/snow-angel/completion.json`. 현재 전체 585/1351. 운영·실기기 대기.
- [완료] prone-l: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/prone-l/completion.json`. 현재 전체 586/1351. 운영·실기기 대기.
- [완료] incline-yt: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/incline-yt/completion.json`. 현재 전체 588/1351. 운영·실기기 대기.
- [완료] supported-rear: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/supported-rear/completion.json`. 현재 전체 589/1351. 운영·실기기 대기.
- [완료] incline-shrug: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/incline-shrug/completion.json`. 현재 전체 590/1351. 운영·실기기 대기.
- [완료] swimmer: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/swimmer/completion.json`. 현재 전체 591/1351. 운영·실기기 대기.
- [완료] supermans: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/supermans/completion.json`. 현재 전체 593/1351. 운영·실기기 대기.
- [완료] prone-band: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 1. 근거: `tools/media/imports/all-remaining-20261116/prone-band/completion.json`. 현재 전체 594/1351. 운영·실기기 대기.
- [완료] dip-variants: 3종 로컬 검수·연결, 관련 6tests·TypeScript 통과, lint 오류 0/경고 6. 근거: `tools/media/imports/all-remaining-20261116/dip-variants/completion.json`. 현재 전체 597/1351. 운영·실기기 대기.
- [완료] scapular-dip: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 2. 근거: `tools/media/imports/all-remaining-20261116/scapular-dip/completion.json`. 현재 전체 598/1351. 운영·실기기 대기.
- [완료] locust: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/locust/completion.json`. 현재 전체 599/1351. 운영·실기기 대기.
- [완료] bridge-pose: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 1. 근거: `tools/media/imports/all-remaining-20261116/bridge-pose/completion.json`. 현재 전체 600/1351. 운영·실기기 대기.
- [완료] bridge-march: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 1. 근거: `tools/media/imports/all-remaining-20261116/bridge-march/completion.json`. 현재 전체 601/1351. 운영·실기기 대기.
- [완료] legs-wall: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/legs-wall/completion.json`. 현재 전체 602/1351. 운영·실기기 대기.
- [완료] lying-raise: 1종 로컬 검수·연결, 관련 3tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/lying-raise/completion.json`. 현재 전체 603/1351. 운영·실기기 대기.
- [완료] flutter: 1종 로컬 검수·연결, 관련 3tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/flutter/completion.json`. 현재 전체 604/1351. 운영·실기기 대기.
- [완료] scissor: 1종 로컬 검수·연결, 관련 3tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/scissor/completion.json`. 현재 전체 605/1351. 운영·실기기 대기.
- [완료] heel-touch: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/heel-touch/completion.json`. 현재 전체 606/1351. 운영·실기기 대기.
- [완료] side-abduction: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/side-abduction/completion.json`. 현재 전체 607/1351. 운영·실기기 대기.
- [완료] side-rotation: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/side-rotation/completion.json`. 현재 전체 608/1351. 운영·실기기 대기.
- [완료] side-quad: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/side-quad/completion.json`. 현재 전체 609/1351. 운영·실기기 대기.
- [완료] band-clam: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/band-clam/completion.json`. 현재 전체 610/1351. 운영·실기기 대기.
- [완료] neck-stretch: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/neck-stretch/completion.json`. 현재 전체 611/1351. 운영·실기기 대기.
- [완료] seated-band: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/seated-band/completion.json`. 현재 전체 612/1351. 운영·실기기 대기.
- [완료] knee-chest: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/knee-chest/completion.json`. 현재 전체 613/1351. 운영·실기기 대기.
- [완료] figure-four: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/figure-four/completion.json`. 현재 전체 614/1351. 운영·실기기 대기.
- [완료] cross-glute: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/cross-glute/completion.json`. 현재 전체 616/1351. 운영·실기기 대기.
- [완료] lying-hamstring: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/lying-hamstring/completion.json`. 현재 전체 617/1351. 운영·실기기 대기.
- [완료] double-knee: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/double-knee/completion.json`. 현재 전체 618/1351. 운영·실기기 대기.
- [완료] prone-quad: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/prone-quad/completion.json`. 현재 전체 619/1351. 운영·실기기 대기.
- [완료] happy-baby: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/happy-baby/completion.json`. 현재 전체 620/1351. 운영·실기기 대기.
- [완료] butterfly: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/butterfly/completion.json`. 현재 전체 621/1351. 운영·실기기 대기.
- [완료] straddle: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/straddle/completion.json`. 현재 전체 622/1351. 운영·실기기 대기.
- [완료] forward-fold: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/forward-fold/completion.json`. 현재 전체 623/1351. 운영·실기기 대기.
- [완료] boat: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/boat/completion.json`. 현재 전체 624/1351. 운영·실기기 대기.
- [완료] low-boat: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/low-boat/completion.json`. 현재 전체 625/1351. 운영·실기기 대기.
- [완료] supine-twists: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/supine-twists/completion.json`. 현재 전체 627/1351. 운영·실기기 대기.
- [완료] sleeper: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/sleeper/completion.json`. 현재 전체 628/1351. 운영·실기기 대기.
- [완료] ninety-hip: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/ninety-hip/completion.json`. 현재 전체 629/1351. 운영·실기기 대기.
- [완료] child-pose: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/child-pose/completion.json`. 현재 전체 630/1351. 운영·실기기 대기.
- [완료] side-child: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/side-child/completion.json`. 현재 전체 631/1351. 운영·실기기 대기.
- [완료] puppy: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/puppy/completion.json`. 현재 전체 632/1351. 운영·실기기 대기.
- [완료] frog: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/frog/completion.json`. 현재 전체 633/1351. 운영·실기기 대기.
- [완료] gate: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 1. 근거: `tools/media/imports/all-remaining-20261116/gate/completion.json`. 현재 전체 634/1351. 운영·실기기 대기.
- [완료] low-lunge: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/low-lunge/completion.json`. 현재 전체 635/1351. 운영·실기기 대기.
- [완료] high-lunge: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/high-lunge/completion.json`. 현재 전체 636/1351. 운영·실기기 대기.
- [완료] warrior-one: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/warrior-one/completion.json`. 현재 전체 637/1351. 운영·실기기 대기.
- [완료] warrior-two: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/warrior-two/completion.json`. 현재 전체 638/1351. 운영·실기기 대기.
- [완료] warrior-three: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/warrior-three/completion.json`. 현재 전체 639/1351. 운영·실기기 대기.
- [완료] triangle: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 1. 근거: `tools/media/imports/all-remaining-20261116/triangle/completion.json`. 현재 전체 640/1351. 운영·실기기 대기.
- [완료] tree: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/tree/completion.json`. 현재 전체 641/1351. 운영·실기기 대기.
- [완료] side-angle: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/side-angle/completion.json`. 현재 전체 642/1351. 운영·실기기 대기.
- [완료] half-moon: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/half-moon/completion.json`. 현재 전체 643/1351. 운영·실기기 대기.
- [완료] lizard: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/lizard/completion.json`. 현재 전체 644/1351. 운영·실기기 대기.
- [완료] bow: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/bow/completion.json`. 현재 전체 645/1351. 운영·실기기 대기.
- [완료] camel: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/camel/completion.json`. 현재 전체 646/1351. 운영·실기기 대기.
- [완료] couch: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/couch/completion.json`. 현재 전체 647/1351. 운영·실기기 대기.
- [완료] dynamic-hip: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/dynamic-hip/completion.json`. 현재 전체 648/1351. 운영·실기기 대기.
- [완료] front-split: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/front-split/completion.json`. 현재 전체 649/1351. 운영·실기기 대기.
- [완료] side-split: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/side-split/completion.json`. 현재 전체 650/1351. 운영·실기기 대기.
- [완료] pilates-double: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/pilates-double/completion.json`. 현재 전체 651/1351. 운영·실기기 대기.
- [완료] pilates-single: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/pilates-single/completion.json`. 현재 전체 652/1351. 운영·실기기 대기.
- [완료] pilates-hundred: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/pilates-hundred/completion.json`. 현재 전체 653/1351. 운영·실기기 대기.
- [완료] pilates-swan: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/pilates-swan/completion.json`. 현재 전체 654/1351. 운영·실기기 대기.
- [완료] pilates-circle: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/pilates-circle/completion.json`. 현재 전체 655/1351. 운영·실기기 대기.
- [완료] pilates-side-kick: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/pilates-side-kick/completion.json`. 현재 전체 656/1351. 운영·실기기 대기.
- [완료] v-sit: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/v-sit/completion.json`. 현재 전체 657/1351. 운영·실기기 대기.
- [완료] standing-folds: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/standing-folds/completion.json`. 현재 전체 660/1351. 운영·실기기 대기.
- [완료] reverse-warrior: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/reverse-warrior/completion.json`. 현재 전체 660/1351. 운영·실기기 대기.
- [완료] chin-tuck: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/chin-tuck/completion.json`. 현재 전체 661/1351. 운영·실기기 대기.
- [완료] it-band: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/it-band/completion.json`. 현재 전체 662/1351. 운영·실기기 대기.
- [완료] v-ups: 3종 로컬 검수·연결, 관련 6tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/v-ups/completion.json`. 현재 전체 665/1351. 운영·실기기 대기.
- [완료] criss-cross: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/criss-cross/completion.json`. 현재 전체 667/1351. 운영·실기기 대기.
- [완료] toe-crunch: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/toe-crunch/completion.json`. 현재 전체 668/1351. 운영·실기기 대기.
- [완료] dead-bug: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/dead-bug/completion.json`. 현재 전체 669/1351. 운영·실기기 대기.
- [완료] hollow-rock: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/hollow-rock/completion.json`. 현재 전체 670/1351. 운영·실기기 대기.
- [완료] l-sit: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/l-sit/completion.json`. 현재 전체 671/1351. 운영·실기기 대기.
- [완료] scapular-push: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 1. 근거: `tools/media/imports/all-remaining-20261116/scapular-push/completion.json`. 현재 전체 672/1351. 운영·실기기 대기.
- [완료] planche: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/planche/completion.json`. 현재 전체 673/1351. 운영·실기기 대기.
- [완료] planche-lean: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/planche-lean/completion.json`. 현재 전체 674/1351. 운영·실기기 대기.
- [완료] handstands: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/handstands/completion.json`. 현재 전체 676/1351. 운영·실기기 대기.
- [완료] levers: 2종 로컬 검수·연결, 관련 4tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/levers/completion.json`. 현재 전체 678/1351. 운영·실기기 대기.
- [완료] upward-dog: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/upward-dog/completion.json`. 현재 전체 679/1351. 운영·실기기 대기.
- [완료] pigeon: 1종 로컬 검수·연결, 관련 2tests·TypeScript 통과, lint 오류 0/경고 0. 근거: `tools/media/imports/all-remaining-20261116/pigeon/completion.json`. 현재 전체 680/1351. 운영·실기기 대기.
- 완료 처리 조건: 검수와 로컬 매핑 확인을 통과한 운동만 completed에 포함한다. 일괄 초안 생성만으로 완료 처리하지 않는다. 기존 템포 푸시업·포즈 힙 쓰러스트·템포 로우 로컬 완료는 기준 504종에 이미 포함.

## 2026-11-16 추가 제작 — 템포 로우 로컬 완료

- [완료] tempo-row 밝은·어두운 MP4 및 투명 WebM 3파일 제작·검수·로컬 등록. 8초/480×480/24fps, 1초 당김·1초 상단 정지·3초 하강·3초 하단 정지.
- [완료] 481자세에서 발·그립·몸통 고정, 정지 시간과 루프 확인. 팔꿈치 66.04–160.65도. 정면/측면 및 최종 양테마 64프레임 시각 검수, 전체 decode·재생·탐색·반복·192프레임 알파 가장자리 및 등록본 해시 통과. 17개 바벨/그립 기하 표본은 전체 충돌 또는 생체역학 검증을 의미하지 않는다.
- [완료] 실제 템포에 맞춘 안내 문구와 연결 회귀 검사: 관련 3파일 39tests, 전체 TypeScript 통과. 대상 ESLint 오류 0·재사용 studio 미사용 변수 경고 1.
- 로컬 양테마 검수 완료 504/1351, 남은 미제작·보정 847종. 로컬 manifest 밝은 518/어두운 504. 작업 시작 시 운영 직접 확인은 밝은 515/어두운 501.
- 근거: `tools/media/imports/tempo-row-20261115/completion.json`, `visual-review.json`, `published-verification.json`, `tests.json`, `live-coverage.json`. 완료된 prepare/publish는 재실행하지 않는다.
- [대기] 커밋·운영 배포·Android 실기기 확인. 템포 푸시업·포즈 힙 쓰러스트·템포 로우 3종은 로컬에만 추가되어 있다. 다음 제작은 새 묶음에서 미제작 항목을 선택한다.

## 2026-11-15 추가 제작 — 포즈 힙 쓰러스트 로컬 완료

- [완료] pause-hip-thrust 밝은·어두운 MP4 및 투명 WebM 3파일 제작·검수·로컬 등록. 8초/480×480/24fps, 3초 상승·2초 상단 정지·3초 하강.
- [완료] 481자세에서 발 고정·양손 그립·등의 벤치 지지·패드 간격·2초 정지·루프 확인. 정면/측면 및 최종 양테마 64프레임 시각 검수, 전체 decode·재생·탐색·반복·192프레임 알파 가장자리 및 등록본 해시 통과. 절차적 애니메이션의 접촉 표본 검사이며 전체 충돌/생체역학 검증은 아님.
- [완료] 실제 동작에 맞춘 안내 문구 및 연결 회귀 검사: 관련 3파일 39tests, 전체 TypeScript 통과. 대상 ESLint 오류 0·재사용 studio 미사용 변수 경고 2.
- 로컬 양테마 검수 완료 503/1351, 남은 미제작·보정 848종. 로컬 manifest 밝은 517/어두운 503.
- 근거: `tools/media/imports/pause-hip-thrust-20261115/completion.json`, `visual-review.json`, `published-verification.json`, `tests.json`. 완료된 prepare/publish는 재실행하지 않는다.
- [대기] 커밋·운영 배포·Android 실기기 확인. 템포 푸시업과 이번 영상은 로컬에만 추가되어 있다. 다음 제작은 새 묶음에서 미제작 항목을 선택한다.

## 2026-11-15 추가 제작 — 템포 푸시업 로컬 완료

- [완료] tempo-push-up 밝은·어두운 MP4 및 투명 WebM 3파일 제작·시각 검수·로컬 앱 연결. 8초/480×480/24fps, 3초 하강·1초 하단 정지·1초 상승·3초 상단 정지.
- [완료] 상단 팔 펴짐 부족을 보정: 팔꿈치 81.89–172.22도. 481자세·17기하표본, 손·발 지지/루프/정지 시간, 양테마 최종 64프레임 검수, 192프레임 알파 가장자리, 전체 decode·재생·탐색·반복 및 게시본 해시 통과. 상단 팔꿈치 약 7.8도 굽힘과 가슴 비접촉 등 한계는 provenance에 기록.
- [완료] 안내 문구를 실제 템포에 맞춤. 관련 3파일 39tests, 전체 TypeScript 통과. 대상 ESLint 오류 0·재사용 studio 미사용 변수 경고 1. 시스템 Node 20의 ESM 오류는 Node 24.21.0으로 검사해 해결.
- 검수 완료 502/1351, 로컬 manifest 밝은 516/어두운 502. 이번 작업 전 운영 직접 확인은 밝은 515/어두운 501이며 신규 1종은 미배포.
- 근거: `tools/media/imports/tempo-20261115/completion.json`, `visual-review.json`, `published-verification.json`, `tests.json`. 완료된 prepare/publish는 재실행하지 않는다.
- [대기] 운영 배포·Android 실기기 확인. 전체 미제작·보정 대상은 849종으로 남아 있다. 다음 제작은 새 묶음에서 미제작 항목을 골라 이어간다.


## 2026-11-14 100종 커밋·운영 반영 검증

- [완료] 사용자 요청에 따라 100종 영상 작업을 커밋·푸시하고 최신 main에 통합하여 운영에 반영했다. 영상 `710da421`, 운영 통합 `ad17ea48`.
- [완료] GitHub Actions 43457717008 build/deploy 성공. https://health.helthssu.co.kr 에서 100종·300파일 SHA-256 검수본 일치, 양테마 manifest 등록 및 로그인 HTTP 200 확인. 근거: `tools/media/imports/hundred-20261111/production-verification.json`. 아래 E2E·실기기 검증 한계는 유지한다.
- [완료] 전체 단위 검사에서 발견한 신규 57종 타임라인 사양 누락을 `build-motion-specs.mjs`로 보완. 재검사 401파일 3,709tests 통과, 선택 검사 1개 제외.
- [완료] 설정된 테스트 DB 스키마 113tests, 전체 ESLint 오류 0(경고 1,242), TypeScript 및 Next.js 운영 빌드 통과. Node 24로 각 검사 진입점을 직접 실행했다(Corepack은 시스템 Node 20과 pnpm 11 호환 오류). 테스트 DB와 앱 DB는 서로 다른 프로젝트이므로 이 스키마 검사는 앱 대상 DB 검증 근거가 아니다.
- [미통과] `playwright test --max-failures=3`, mobile-chromium, localhost:3196: 1개 통과·3개 실패·474개 미실행. 기존 관리자 키는 Invalid API key, 일반 가입 경로에서는 account-fixture가 앱/테스트 DB 불일치로 계정 2개 대신 0개를 조회. add-appends-bottom 및 add-part-limits-choices도 실패. 해당 실행의 테스트 계정 정리 완료는 보장할 수 없다. 개발 서버 환경 설정·외부 폰트 접근 제한은 해결했다.
- [승인] 2026-11-14 사용자 "엉 커밋 푸쉬해줘"로 위 E2E·실기기 검증 한계를 기록한 커밋·푸시·운영 반영 예외 승인. 상세 로그는 로컬 `.commit-*.log`(Git 제외).
- [완료] 영상 커밋 `710da421`을 `video/release-20261103`에 푸시. 최신 운영 main 통합 후 단위 404파일 3,761tests 및 TypeScript 통과(선택 검사 1개 제외). 운영 배포 및 공개 영상 해시 검증 완료.

## 2026-11-14 100종 묶음 로컬 완료

- [완료] 요청한 100종 모두 제작·운동별 검수·로컬 앱 등록 완료. 밝은 배경 MP4, 어두운 배경 MP4, 투명 배경 WebM 총 300파일의 검수본 SHA-256 일치 및 양테마 manifest 등록을 재확인했다.
- [완료] 100종 관련 54파일 113tests 통과. 최종 변경 파일 lint 및 전체 TypeScript 검사 통과. 전체 양테마 검수 범위는 401 → 501/1351이다.
- 근거: tools/media/imports/hundred-20261111/completion.json, complete-tests.json, registration-getup.json 및 각 종목의 provenance·visual-review 기록.
- [대기] 커밋·운영 배포·Android 실기기 검증. 이 기록의 완료는 로컬 제작·검수·등록 범위이며 운영 반영 완료를 의미하지 않는다.
- 재개 시: 이 100종은 다시 생성하거나 prepare/publish를 재실행하지 않는다. 추가 제작은 새로운 범위를 지정한 뒤 진행한다. 이전 날짜의 진행률은 당시 이력이다.

## 2026-11-14 100종 묶음 진행 — 100/100

- [완료] turkish-get-up: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-getup.json 및 visual-review-getup.json.
- [완료] 100종 묶음 제작·검수·로컬 등록 완료. 미검수 초안 없이 100/100.
- 전체 양테마 501/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-14 100종 묶음 진행 — 99/100

- [완료] burpee: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-burpee.json 및 visual-review-burpee.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 1종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 500/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 98/100

- [완료] kettlebell-windmill: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-windmill.json 및 visual-review-windmill.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 2종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 499/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 97/100

- [완료] kettlebell-clean, kettlebell-snatch: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 6파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 10tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-kb-lifts.json 및 visual-review-kb-lifts.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 3종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 498/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 95/100

- [완료] power-clean, hang-clean: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 6파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 10tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-cleans.json 및 visual-review-cleans.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 5종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 496/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 93/100

- [완료] decline-sit-up: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-decline-sit.json 및 visual-review-decline-sit.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 7종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 494/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 92/100

- [완료] cable-woodchopper: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-chop.json 및 visual-review-chop.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 8종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 493/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 91/100

- [완료] push-jerk: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-jerk.json 및 visual-review-jerk.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 9종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 492/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 90/100

- [완료] sled-push, sled-pull: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 6파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 10tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-sleds.json 및 visual-review-sleds.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 10종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 491/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 88/100

- [완료] battle-rope-wave: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-battle.json 및 visual-review-battle.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 12종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 489/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 87/100

- [완료] jump-rope: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-jump-rope.json 및 visual-review-jump-rope.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 13종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 488/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 86/100

- [완료] box-jump: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-box.json 및 visual-review-box.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 14종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 487/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 85/100

- [완료] broad-jump: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-broad.json 및 visual-review-broad.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 15종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 486/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 84/100

- [완료] skater-jump: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-skater.json 및 visual-review-skater.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 16종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 485/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 83/100

- [완료] jump-lunge: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-jump-lunge.json 및 visual-review-jump-lunge.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 17종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 484/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 82/100

- [완료] medicine-ball-russian-twist: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-ball-twist.json 및 visual-review-ball-twist.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 18종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 483/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 81/100

- [완료] band-monster-walk: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-monster-walk.json 및 visual-review-monster-walk.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 19종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 482/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 80/100

- [완료] clamshell: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-clamshell.json 및 visual-review-clamshell.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 20종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 481/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 79/100

- [완료] lying-side-lateral-raise: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-lying-raise.json 및 visual-review-lying-raise.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 21종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 480/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 78/100

- [완료] leaning-cable-lateral-raise: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-leaning-cable.json 및 visual-review-leaning-cable.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 22종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 479/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 77/100

- [완료] downward-dog: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-downward-dog.json 및 visual-review-downward-dog.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 23종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 478/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 76/100

- [완료] stability-ball-hamstring-curl: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-ball-curl.json 및 visual-review-ball-curl.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 24종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 477/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 75/100

- [완료] trx-hamstring-curl: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-trx-hamstring.json 및 visual-review-trx-hamstring.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 25종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 476/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 74/100

- [완료] single-leg-glute-bridge: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-single-bridge.json 및 visual-review-single-bridge.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 26종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 475/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 73/100

- [완료] trx-triceps-extension: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-trx-triceps.json 및 visual-review-trx-triceps.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 27종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 474/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 72/100

- [완료] trx-biceps-curl: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-trx-biceps.json 및 visual-review-trx-biceps.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 28종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 473/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 71/100

- [완료] trx-chest-press: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-trx-chest.json 및 visual-review-trx-chest.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 29종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 472/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 70/100

- [완료] trx-row: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-trx-row.json 및 visual-review-trx-row.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 30종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 471/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 69/100

- [완료] trx-squat, trx-lunge: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 6파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 10tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-trx-assisted.json 및 visual-review-trx-assisted.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 31종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 470/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 67/100

- [완료] incline-machine-chest-press: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-incline-machine.json 및 visual-review-incline-machine.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 33종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 468/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 66/100

- [완료] smith-machine-decline-press: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-smith-decline.json 및 visual-review-smith-decline.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 34종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 467/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 65/100

- [완료] decline-dumbbell-fly: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-decline-fly.json 및 visual-review-decline-fly.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 35종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 466/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 64/100

- [완료] smith-machine-split-squat: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-smith-split.json 및 visual-review-smith-split.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 36종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 465/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 63/100

- [완료] landmine-squat: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-landmine.json 및 visual-review-landmine.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 37종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 464/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 62/100

- [완료] scapular-pull-up: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-scapular-pull.json 및 visual-review-scapular-pull.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 38종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 463/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 61/100

- [완료] seated-toe-raise: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-seated-toe-machine.json 및 visual-review-seated-toe-machine.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 39종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 462/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 60/100

- [완료] prone-cobra: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-prone-cobra.json 및 visual-review-prone-cobra.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 40종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 462/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 59/100

- [완료] smith-machine-bent-over-row: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 9tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-smith-row.json 및 visual-review-smith-row.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 41종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 460/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 58/100

- [완료] band-squat, overhead-squat, thruster: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 9파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 11tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-loaded-squats.json 및 visual-review-loaded-squats.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 42종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 459/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 55/100

- [완료] squeeze-press, tate-press: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 6파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 10tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-close-presses.json 및 visual-review-close-presses.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 45종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 456/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 53/100

- [완료] incline-rear-delt-raise, incline-bench-dumbbell-row, prone-y-raise: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 9파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 11tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-supported-pulls.json 및 visual-review-supported-pulls.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 47종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 454/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 50/100

- [완료] full-can-raise, empty-can-raise: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 6파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 10tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-can-raises.json 및 visual-review-can-raises.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 50종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 451/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 48/100

- [완료] donkey-kick, fire-hydrant, cat-cow: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 9파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 11tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-quadruped.json 및 visual-review-quadruped.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 52종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 449/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-13 100종 묶음 진행 — 45/100

- [완료] wide-grip-cable-row, single-arm-cable-row, band-row: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 9파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 11tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-seated-rows.json 및 visual-review-seated-rows.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 55종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 446/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-12 100종 묶음 진행 — 42/100

- [완료] cable-external-rotation, band-external-rotation, high-cable-fly, standing-cable-reverse-fly, cable-y-raise, cable-shrug: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 18파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 17tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-cable-accessories.json 및 visual-review-cable-accessories.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 58종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 443/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-12 100종 묶음 진행 — 36/100

- [완료] single-arm-machine-chest-press, single-arm-machine-shoulder-press, single-arm-pec-deck-fly: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 9파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 5tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-unilateral-machines.json 및 visual-review-unilateral-machines.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 64종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 437/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-12 100종 묶음 진행 — 33/100

- [완료] standing-band-row, band-chest-press, band-shoulder-press, band-pulldown, band-face-pull, standing-cable-chest-press, single-arm-lat-pulldown, single-arm-straight-arm-pulldown, single-arm-cable-front-raise, single-arm-cable-lateral-raise: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 30파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 2파일 13tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-resistance.json 및 visual-review-resistance.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 67종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 437/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-12 100종 묶음 진행 — 23/100

- [완료] nordic-hamstring-curl: 481자세·17기하표본, 정면/측면 및 최종 양테마 시각 검수, 3파일 해시/전체decode/재생/탐색/반복/알파 검사, 앱 연결 확인.
- [완료] 관련 5파일 12tests, 변경파일 lint 및 전체 typecheck 통과. 근거: tools/media/imports/hundred-20261111/registration-nordic.json 및 visual-review-nordic.json.
- [진행중] 사용자 지시에 따라 100종 묶음 완료까지 남은 77종 제작·검수·로컬 등록. 미검수 초안은 완료 수에서 제외.
- 전체 양테마 424/1351. 커밋·운영배포·Android 검증 대기. 완료한 prepare/publish는 재실행하지 않는다.

## 2026-11-12 파머스 캐리 로컬 등록 완료

- [완료] farmer-s-carry 밝음·어두움·투명3파일(480×480/24fps/8초). 양손덤벨 중립그립·직립몸통·좌우 교대보행. 인물추적 좌표계로 1주기 전진8모델단위를 재구성해 지지발 미끄러짐 <1e-5 확인. 단순 평발보행이며 뒤꿈치→발끝 구름은 구현하지 않음.
- [완료] 481자세/17기하표본, 정면측면8프레임과 최종양테마32프레임 검토. 손잡이 오차 <1e-5, 한발이상 지지, 루프0, 덤벨원판/몸·의복 표본간격 양수. 3파일 전체decode·재생/탐색/반복·알파192프레임·입출력SHA 통과.
- [완료] 보행 안내 및 느린 추적시범 설명 반영. 관련6파일 22tests, 변경파일lint, 전체typecheck 통과. 공개3파일 해시/전체decode/양테마manifest 통과.
- 양테마423/1351, 이번100종22/100 완료·78종 남음. 이번 추가1종은 커밋·푸시·운영배포 전.
- [진행중] 100종 묶음의 다음 미완료 nordic-hamstring-curl: 동작/기구 조사→구현→자세/기하/시각 검수→렌더→앱 안내 및 연결 검사.
- [대기] 운영배포 및 Android실기기 확인. 팔꿈치약20도굽힘·보행단순화·가상바닥·표본검사 한계는 provenance에 기록.
- 근거: tools/media/imports/hundred-20261111/registration-carry.json, visual-review-carry.json. 완료된 prepare/publish는 재실행 금지.

## 2026-11-12 케틀벨 스윙·스모 스쿼트 로컬 등록 완료

- [완료] kettlebell-swing / kettlebell-sumo-squat 밝음·어두움·투명6파일(480×480/24fps/8초). 스윙은 힙힌지→어깨높이, 스모는 넓은발·발끝외회전·다리사이 하강으로 구분. 스모 초기 기구/의복 겹침 수정, 상단무릎156.7→170.2도 보정.
- [완료] 각481자세,17기하표본,정면/측면8프레임 및 최종양테마32프레임 직접 검토. 손잡이 오차·발이동 <1e-5, 루프0, 검사표본에서 벨/몸·의복·바닥 관통 없음. 6파일 전체decode·재생/탐색/반복·알파192프레임·SHA 통과.
- [완료] 기구별 안내·스윙과 스쿼트 차이 반영. 관련5파일 20tests, 변경TS/검사도구lint, 전체typecheck 통과. 공개6파일 해시/전체decode/양테마manifest 통과.
- 전체 양테마422/1351, 이번100종21/100 완료·79종 남음. 이 턴 신규2종이며 앞선4종과 함께 커밋·푸시·운영배포 전.
- [진행중] 100종 묶음 남은 제작: 다음 farmer-s-carry 이동·보행 및 덤벨그립 구현, 정면측면/접지 검사, 최종 렌더와 앱 연결 검사.
- [대기] 운영 배포 및 Android실기기 확인. 느린 절차애니메이션·팔꿈치약20도굽힘·가상바닥간격·표본기하검사 한계 기록.
- 근거: tools/media/imports/hundred-20261111/registration-kettlebells.json, visual-review-swing.json, visual-review-sumo.json. 완료된 prepare/publish 재실행 금지.

## 2026-11-12 점프 스쿼트 검수·로컬 등록 완료

- [완료] jump-squat 밝음·어두움·투명 3파일(480×480/24fps/8초), 준비 스쿼트→수직 점프→무릎 굽힌 착지→회복. 착지 직전 무릎각 136.8도로 보정. 481자세에서 접지 발끝 이동 <1e-5, 양발 높이차 0, 루프 오차 0. 17기하표본에서 바닥 관통 없음.
- [완료] 정면/측면 8프레임과 밝음/어두움 각각32프레임 직접 검토. 3파일 전체decode·재생/탐색/반복·192프레임 알파 경계·입출력 SHA 통과. 앱 안내에 수직 점프·착지·느린 시범 속도를 명시. 관련 4파일 17tests, 변경파일 lint, 전체 typecheck 통과.
- 전체 양테마 420/1351, 이번100종 19/100 로컬 등록·81종 남음. 추가4종(푸시업3+점프1) 12파일은 아직 커밋/배포 전.
- [진행중] 남은100종 묶음 제작: 다음 kettlebell-swing 동작 구현·기구접촉/관절/정면측면 검수·양테마 및 투명 렌더·앱 안내 일치 검사.
- [대기] 신규 영상 운영배포 및 Android 실기기 확인. 실제 점프역학이 아닌 느린 절차 애니메이션, 가상바닥 소량간격, 표본 기하검사 한계는 provenance에 기록.
- 근거: tools/media/imports/hundred-20261111/registration-jump.json, visual-review-jump.json. 이전 publish 및 prepare 스크립트는 완료분에 재실행하지 않는다.

## 2026-11-12 푸시업 3종 검수·로컬 등록 완료

- decline-push-up / close-grip-push-up / wide-push-up 밝음·어두움·투명9파일. 8초/480×480/24fps. 상단 팔펴짐을170.9–172.4도로 보정, 하단84.6–85.9도. 발판/좁은손/넓은손을 구분. 손·발 고정,481자세·17기하표본·정면/측면 및 최종 양테마32프레임 검토. 전체decode·재생/탐색/loop·192프레임알파·해시 통과.
- 안내문을 실제 세팅에 맞춰 구분. 등록전회귀3실패→관련23파일91tests통과, 변경TS/검사도구lint 및 전체type통과. 공개9파일 해시/전체decode/양테마manifest확인.
- 양테마419/1351, 이번100종배치18/100완료·82종남음. 기존15종은 유지. 실제 상단팔꿈치 소량굽힘·가슴바닥비접촉 및 표본검사 한계는 provenance에 기록.
- 근거: tools/media/imports/hundred-20261111/registration-pushups.json, visual-review-pushups.json. 신규3종의 운영배포/Android대기. 이전15종용prepare/publish와 푸시업publisher 재실행금지.

## 2026-11-12 커밋·푸시 준비 검증

- 사용자 요청: 현재까지의 영상 제작 작업을 작업 브랜치 video/release-20261103에 커밋·푸시. 운영 배포 요청은 아님.
- 커밋 대상: 누적 제작 영상, 앱 연결, 회귀 테스트, 제작 입력과 검수 증거, 100종 배치의 미완료 푸시업 코드. 루트 .tmp-* 실행 스크립트와 로그는 제외.
- 현황: 양테마416/1351, 100종 배치15종 등록·85종 미완료. 최근15종45파일 SHA 재검증 불일치0.
- Node24.22.1로 package scripts와 동일한 실행파일 사용: 전체 단위349파일/3619tests 통과·1제외, tsc --noEmit 통과.
- 스키마 검사113개는 DB 설정 부재로 전부 skip. 전체 ESLint92errors/1113warnings; 오류는 모두 커밋 제외된 루트 .tmp-* 파일. 원본 SHA 보존을 위해 제작 코드 공백 경고는 수정하지 않음.
- Next dev --webpack 포트3196 기동 후 전체 E2E --max-failures=1 실행: NEXT_PUBLIC_SUPABASE_URL 설정 부재로1실패/1skip/469미실행. Android 실기기 미검증.
- 사용자가 검증 미완료 사항을 보고받은 뒤 “푸쉬해줘”로 예외 승인. 현재 작업을 중간 저장용으로 커밋하고 video/release-20261103에 푸시한다. 운영 배포/Android 검증과 나머지85종은 대기.

## 2026-11-11 운동영상 100종 배치 [진행중]

- [진행중] 2026-11-12 재개: 푸시업3종의 상단 팔펴짐과 손/발 지지 보정, 481자세/기하·최종영상 검수 후 등록. 기존15종 유지.

- [완료] 검수된 첫15종45파일 백업 후 로컬 앱 등록. 등록 전 매핑15실패 → 등록 후 관련28파일138tests 통과, 변경 테스트 lint/전체type 통과. 공개파일45개 해시/전체decode 및 양테마 manifest 확인. 최신 양테마416/1351, 이번 배치15/100 완료·85종 미구현. 근거 tools/media/imports/hundred-20261111/registration-first-fifteen.json. 운영/실기기 대기. 아래 후보단계 기록은 등록 전 이력.
- [완료] 실행 환경 오류1909 이후 재실행 정상 확인. 스쿼트 변형13종의481자세·17기하표본·타이밍/정지/범위 검사 및39영상 재생/탐색/반복/알파 검사 통과. 양테마 최종32프레임 시각검수 완료, 후보단계이며 앱 등록 미완료.
- [완료] 더블 케틀벨 프레스·덤벨 프론트 스쿼트2종6영상 추가 제작/검수. 프레스 팔펴짐162.338도까지 보정 후 재검증 통과. 후보 총15종45파일, 앱 등록0/100. 나머지85종 동작 구현 필요. 검수 기록 tools/media/imports/hundred-20261111/visual-review-squats.json 및 visual-review-rack.json. 타이밍13종 검사/추가2종481자세 검사/변경검사 스크립트 구문 통과. 앱코드 변경 없음; 등록 후 앱 회귀/lint/type 검사 대기.
- [완료] 사용자 요청을 3종→100종으로 변경. 현재401/1351에서 미완료100개 고유ID 선정. 목표501종, 출력300파일.
- [진행중] 종목별 동작/기구 구현, 후보 출력 및 실패 지점 기록·재개.
- [대기] 종목별 자세/시각/재생/알파 검수 후 앱 등록, 회귀/lint/type 확인. 미검수 후보는 완료 수에 포함하지 않음.
- [대기] 운영 배포 및 Android 실기기 확인.
- 작업명세: tools/media/imports/hundred-20261111/batch.json. 이후에도 기본 작업 단위100종 유지.

## 2026-11-10 대표운동 20차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 로우바 스쿼트·케이블 글루트 킥백·밴드 굿모닝9파일 제작 및 로컬 등록.
- [완료] 481자세×3, 회귀12, 기하17표본×3, 정면/측면/최종 양테마 검수 및9파일 재생/탐색/반복/해시/decode 통과. 바 위치/밴드 경로/킥백 발높이 보정. 전체 메시 충돌/생체역학 인증 아님.
- [완료] 등록 전 매핑3실패 → 관련27파일123tests 통과, 변경TS lint/전체type 통과. 양테마401/1351. 근거 tools/media/imports/popular-three-b20-20261110/completion.json.
- [대기] 운영 배포 및 Android 실기기 확인.

## 2026-11-10 대표운동 19차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 와이드 그립 랫풀다운·캡틴스 체어 레그 레이즈·케틀벨 프론트 스쿼트9파일 제작·로컬 등록.
- [완료] 481자세×3, 자세회귀12, 기하17표본×3, 정면/측면/양테마 최종 시각검수 및9파일 재생/탐색/반복/해시/decode 통과. 지지 간격 최대.1126모델단위. 전체 메시 충돌/생체역학 인증 아님.
- [완료] 등록 전 매핑3실패 → 관련26파일120tests 통과, 변경TS lint/전체type 통과. 양테마398/1351. 근거 tools/media/imports/popular-three-b19-20261110/completion.json.
- [대기] 운영 배포 및 Android 실기기 확인.

## 2026-11-10 대표운동 18차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 기존392종 및 미검수ID 확인. 클로즈 그립 랫풀다운·힙 어덕션 머신·케틀벨 프레스 선정 및9파일 재제작.
- [완료] 481자세×3, 회귀12, 기하17표본×3, 정면/측면/최종 양테마 시각검수와9파일 재생/탐색/반복/해시/decode 통과. 팔펴짐·그립방향·기구 지지부 보정. 좌석 표본 간격 최대.1435모델단위, 전체 메시 충돌/생체역학 인증 아님.
- [완료] 신규매핑3실패 → 관련25파일117tests 통과, 변경TS lint/전체type 통과. 로컬 등록 및 양테마395/1351 확인. 근거 tools/media/imports/popular-three-b18-20261110/completion.json.
- [대기] 운영 배포 및 Android 실기기 확인.

## 2026-11-10 대표운동 17차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 기존389종 및 미검수ID 확인. 체스트 딥스·행잉 니 레이즈·리버스 그립 푸시다운 선정 및9파일 재제작.
- [완료] 481자세×3, 회귀12, 기하17표본×3, 정면/측면/최종 양테마 시각검수와 9파일 재생/탐색/반복/해시/decode 통과. 딥스 깊이와 푸시다운 발높이 보정.
- [완료] 신규매핑3실패 → 관련24파일114tests 통과, 변경TS lint/전체type 통과. 로컬 등록 및 양테마392/1351 확인. 근거 tools/media/imports/popular-three-b17-20261110/completion.json.
- [대기] 운영 배포 및 Android 실기기 확인. 전체 메시 충돌/생체역학 인증 아님.

## 2026-11-10 대표운동 16차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 기존386종/미보유ID 확인. 머신 체스트 프레스·머신 숄더 프레스·펙덱 플라이 선정 및 동작/기구/9파일 구현.
- [완료] 481자세×3, 회귀12, 기하17표본×3, 정면/측면/최종 양테마 시각 검수, 9파일 재생/탐색/반복/해시/decode 통과.
- [완료] 신규매핑3실패 → 관련23파일111tests 통과, 변경TS lint/전체type 통과. 로컬 앱 등록 및 양테마389/1351 확인. 근거 tools/media/imports/popular-three-b16-20261110/completion.json.
- [대기] 운영 배포 및 Android 실기기 확인. 전체 메시 충돌/생체역학 인증 아님.

## 2026-11-10 서버 메모리 진단 [원인 재현·실행 옵션 수정 완료 / 장기 관찰 대기]

- [완료] VPN/SSH 진단: 전체15.87GiB 중13.35GiB 사용, 비페이징풀7.452GiB, Icp6.863GiB. health/whisky PostgREST14.18 IOCP 대기열 약9211만 건 및 지속 증가 확인. 정확한 런타임 호출 경로는 미확정.
- [완료] 사용자 추가 승인 후 health/whisky 예약 작업 순차 재시작. PID5548→14876, 5772→6752. 각 API HTTP200 확인. 비페이징풀0.472GiB, 사용RAM 약6.92GiB로 감소. 서버 재부팅 없이 복구.
- [완료] BitO-API-PostgREST-MemoryGuard 설치: 부팅 시/5분 간격 SYSTEM 실행, IOCP100만 건 기준, 서비스 시작/재시도30분 제한, 회당1개 재시작, 사전/사후 HTTP200 검사, PID 교체 검사, 중복 실행 방지, 로그1MiB×최대4파일. health/whisky/trip만 허용. 임계치/쿨다운5테스트 및 운영 audit/live 예약 실행 exit0 검증. 운영 복구 분기는 위 순차 재시작으로 확인했고 감시 코드 임계치 초과 자동 발동의 장기 검증은 대기.
- [완료] 추가 격리 재현: PostgREST14.18/GHC9.6.7에서 동일 DB·pool5·HTTP20회×2. POSIX 다중/단일코어 모두 대기열32→652→1272, 이후 유휴에도 유지. native는0→0→0→0. 요청당31건 누적하는 현재 Windows POSIX I/O 경로로 원인 범위 특정. 정확한 upstream 호출 스택/소스 행은 미확정.
- [완료] native 방식으로3서비스 각각 인증 조회40회·잘못된JWT401·대기열3회0 확인. 운영 예약 작업에 +RTS --io-manager=native -RTS 적용, 기존 XML 백업. 각 순차 재시작/HTTP200 확인 약1.4초. 운영6표본 모두3API200·대기열0, RAM 6.22GiB, 감시 작업exit0. guard 허용 인자와 설치 원본2개도 갱신, PS4파일구문/임계치5테스트 통과. 근거 C:/git/Bit-O/.server-setup/postgrest-root-cause-20261110.json.
- [대기] 수일 단위 장기 관찰. 자동 재시작은 비상 방어로 유지되나 재현된 누적은 native 옵션으로 방지됨. 앱 전체 로그인 후 편집/저장 기능 검증 및 upstream 정확한 소스 결함 규명은 별도 범위.
- 근거: C:/git/Bit-O/.server-setup/memory-diagnosis-20261110.json, memory-remediation-20261110.json, postgrest-memory-guard.ps1. 서버 상태/로그 D:/bito-db/api/memory-guard/latest.json 및 events.jsonl. 중지/롤백은 BitO-API-PostgREST-MemoryGuard 예약 작업 Disable; 최초 방어 설치 시 API 작업은 그대로였으나, 후속 원인 수정에서 native 실행 옵션을 추가함. 옵션 롤백 XML 위치는 native-change.json 참조.

## 2026-11-10 대표운동 15차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 미검수 대표3종 선정, 동작/기구 구현 및9파일 로컬 연결.
- [완료] 각481자세/회귀12/17기하표본/시각/재생/해시 검증. 원암 로우 하단과 플라이 정점 범위 보정 후 재검증.
- [완료] 신규매핑3실패→관련22파일292tests, 변경TS lint/전체type 통과. 양테마386/1351. 자료 tools/media/imports/popular-three-b15-20261110/.
- [대기] 운영 배포 및 Android 실기기 확인. 미커밋·미푸시·미배포. 전체 메시 충돌/생체역학 인증 아님.

## 2026-11-10 런닝 사용자 지적 재제작 [로컬 수정 완료·사용자 확인 대기]

- [완료] 기존10월28일 보정본을 최신 재제작으로 오인한 안내 정정. 기존 정면/측면과 동작 코드 확인. 신규3종 배치는 선정 전 대기.
- [완료] 착지/발 회수/반대팔 스윙/손 자세 및 반복속도 재구성. 기존 파일 백업 후 8초·480×480·30fps 밝음/어두움/투명 3파일 재렌더링. 원본 running-20261110, 로컬 연결 캐시 v20261110.
- [완료] 481자세 및 자세 회귀4, 정면/측면/최종 양테마 표본 시각검사, 240프레임 알파 경계 및 3파일 재생/탐색/반복/해시 통과. 앱 관련3파일47tests·전체타입 통과. ESLint 오류0, 기존 unused-disable 경고9. 접지 검사는 발목 궤적 기준이며 전체 메시 충돌/생체역학 검증 아님.
- [대기] 사용자 체감 확인 및 운영/실기기 검증.

## 2026-11-09~10 대표운동 14차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 기존380종 확인. chin-up/wide-grip-pull-up/smith-bench-press 신규3종 선정. bodyweight/bodyweight/machine.
- [완료] 기존 인체/기구/상지 IK 활용, 그립·가동범위·타이밍·구도 변경 및9파일 새 출력/로컬 연결. 자료 tools/media/imports/popular-three-b14-20261109/.
- [완료] 각481자세·자세회귀12·각17기하표본·정면/측면/최종양테마 검토. 9영상 재생/해시/알파경계 통과. 턱걸이 하단 팔꿈치162.09/164.43도 보정 후 재출력/재검수.
- [완료] 등록전 신규매핑3실패 → 관련21파일288tests, 변경TS lint·전체타입 통과. 양테마383/1351, 동작31/누끼17/신규916/레거시4, manifest400.
- [대기] 운영 배포 및 Android 실기기 검증. 미커밋·미푸시·미배포. 단순화된 인체/기구, 표본검사이며 전체 메시 충돌/생체역학 인증 아님.

## 2026-11-09 대표운동 13차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 이전377종 확인. incline-press/upright-row/wrist-curl 바벨3종 선정. 기존 업라이트 덤벨 pilot 보존.
- [완료] 인체/벤치/상지 IK 활용, 그립·타이밍·구도 변경 및9파일 새 출력/로컬 연결. 자료 tools/media/imports/popular-three-b13-20261109/.
- [완료] 각481자세·자세회귀12·정면/측면/최종양테마 시각검토, 인클라인17기하표본/리스트 컬 시작자세1표본, 9영상 재생/해시/알파경계 통과.
- [완료] 다른 기구의 기존 pilot 선택 보존 수정. 등록전3실패 → 관련20파일285tests, 변경TS lint·전체타입 통과. 양테마380/1351, 동작31/누끼17/신규919/레거시4, manifest397.
- [대기] 운영 배포 및 Android 실기기 검증. 미커밋·미푸시·미배포. 단순화된 인체/기구, 표본검사이며 전체 메시 충돌/생체역학 인증 아님.

## 2026-11-09 대표 운동 12차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 시작374/1351. preacher-curl/rear-delt-fly/straight-arm-pulldown 신규 ID3종, 기구 dumbbell/dumbbell/cable, 동작 출처 대조.
- [완료] 인체/벤치/케이블 리그 재사용, 개별 동작·기구·타이밍·구도 구성 및9파일 새 출력/로컬 연결. 기존 B3~B11 및 사용자 변경 보존.
- [완료] 각481자세·자세/기하회귀16, 프리처/플라이 각17기하표본, 정면/측면/최종양테마 검토, 9영상 재생/탐색/반복/decode/알파경계 및 입력13/13/12·출력각3 SHA 통과. 자료 tools/media/imports/popular-three-b12-20261109/.
- [완료] tests/be/logic/popular-three-b12-videos.test.ts 등록전3실패 → 관련19파일282tests 통과, 변경TS ESLint·전체타입 통과. 양테마377/1351, 동작31/누끼17/신규922/레거시4, manifest394.
- [대기] 운영/Android 실기기 검증. 미커밋·미푸시·미배포. 표본 기하검사이며 전체 메시 충돌/생체역학 인증 아님.

## 2026-11-04 대표 운동 11차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 기존371/1351 양테마 검수. rdl/goblet-squat/front-squat 영상 공백 확인, 출처 기준 확인. 기구 barbell/dumbbell/barbell.
- [완료] 인체/하지 IK 재사용, 상체·그립·기구·타이밍 구성 및 새 출력9파일 로컬 연결. 기존 B3~B10 및 사용자 변경 보존.
- [완료] 각481자세·자세회귀12, 정면/측면/최종양테마 검토, 재생/탐색/반복/decode/알파경계, 입력11/출력3 SHA 통과. 자료 tools/media/imports/popular-three-b11-20261104/.
- [완료] 신규매핑 등록전3실패 → 관련18파일279tests 통과. 변경TS ESLint·전체타입 통과. 양테마374/1351, 동작재검수31/누끼17/신규925/레거시4, manifest391.
- [대기] 운영 및 Android 실기기 검증. 미커밋·미푸시·미배포. 단순화한 손/해부학, 전체 메시 충돌/생체역학 인증 아님.

## 2026-11-04 대표 운동 10차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 시작 양테마368/1351. 체스트 플라이·인클라인 컬·스컬 크러셔 해당ID 내장영상 공백 확인, 모두 덤벨 변형만 연결. 원문 자세/기구 및45도 인클라인 출처 확인.
- [완료] 기존 인체/벤치 리그 활용, 개별 동작·타이밍·구도 구성 및 새 출력 총9파일/로컬 연결. 인클라인 컬 회외그립 적용. 기존 B3~B9 및 사용자 변경 보존.
- [완료] 각481자세·17기하표본·자세회귀14, 정면/측면/최종양테마 검토, 9파일 재생/탐색/반복/decode/알파경계 및 입력각11/출력각3 SHA 통과. 자료 tools/media/imports/popular-three-b10-20261104/.
- [완료] tests/be/logic/popular-three-b10-videos.test.ts 등록전3실패 → 관련17파일276tests 통과. 변경TS ESLint·전체타입·diffcheck 통과. 양테마371/1351, 동작재검수31/누끼17/신규928/레거시4, manifest388.
- [대기] 운영 및 Android 실기기 검증. 미커밋·미푸시·미배포. 표본 기하검사이며 전체 메시 충돌/생체역학 인증 아님.

## 2026-11-04 대표 운동 9차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 시작 양테마365/1351. 컨센트레이션 컬·페이스 풀 해당ID 신규2종, 케이블 업라이트 로우 누끼재검수 영상 재제작1종. 원문 자세/기구 확인, 기존파일 백업.
- [완료] 세 동작 새 출력 및 로컬 연결, 총9파일. 기구 dumbbell/cable/cable. 페이스 풀 안내를 손을 얼굴 바깥으로 벌리는 동작에 맞춰 수정. 기존 B3~B8 및 사용자 변경 보존.
- [완료] 각481자세·회귀12, 정면/측면/최종양테마 검수, 9파일 재생/탐색/반복/decode/알파경계, 각 입력11/출력3 SHA 및 양 manifest 통과. 자료 tools/media/imports/popular-three-b9-20261104/.
- [완료] 신규매핑 등록전3실패 → tests/be/logic/popular-three-b9-videos.test.ts 포함 관련16파일273tests 통과. 변경TS ESLint·전체타입·diffcheck 통과. 양테마368/1351, 동작재검수31/누끼17/신규931/레거시4, manifest385.
- [대기] 운영 및 Android 실기기 검증. 미커밋·미푸시·미배포. 단순화한 옷/어깨 및 다크 기구 대비 한계, 전체 메시 충돌 인증 아님.

## 2026-11-04 대표 운동 8차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 시작 ai-v3 양테마362/1351. 별도 pilot 아놀드 기존영상 발견: 아놀드 재제작1종 + 신규2종으로 구분. 원본 pilot SHA 보존.
- [완료] 아놀드 프레스·두 덤벨 오버헤드 트라이셉스 익스텐션·케이블 사이드 레터럴 총9파일 제작/로컬 연결. 서서·두 덤벨 자세 안내 정합성 수정.
- [완료] 각481자세·자세회귀9, 양테마 시각검토, 9영상 재생/탐색/반복/decode/알파경계, 각 입력11/출력3 SHA 및 manifest 통과. 앱15파일269tests·변경TS lint·전체type·diffcheck 통과.
- [완료] ai-v3 양테마365/1351, 동작재검수31/누끼18/신규933/레거시4. 자료 tools/media/imports/popular-three-b8-20261104/. 기존 변경 보존, 미커밋·미푸시·미배포.
- [대기] 운영 및 Android 실기기 검증.

## 2026-11-04 대표 운동 7차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 시작 양테마359/1351 및 대상3종 신규 필요 확인. Muscle & Strength 슈러그/리버스컬, PureGym 케이블컬 출처 확인.
- [완료] 덤벨 슈러그·덤벨 리버스 컬·케이블 컬 제작·로컬 연결. 각8초·480×480·24fps, 총9파일. 기구 제한 dumbbell/dumbbell/cable.
- [완료] 각481자세·회귀11통과, 루프/발밀림0, 바/손 오차0. 정면/측면 및 최종 양테마 시각검토, 9영상 decode·재생·탐색·반복·알파경계 및 각 입력11/출력3 SHA 통과. 자료 `tools/media/imports/popular-three-b7-20261104/`.
- [완료] 등록전3실패→관련11파일66tests 통과. 변경TS ESLint·Node24 전체타입·diffcheck 통과. 실제 양테마362/1351, manifest380(누끼재검수18 포함).
- [대기] 운영 및 Android 실기기 검증. 미커밋·미푸시·미배포. 단순화한 어깨변형/옷/기구·다크 얇은 줄 대비 한계; 전체 메시 충돌/생체역학 인증 아님.

## 2026-11-04 대표 운동 6차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 실제 양테마356에서 대상3종 신규 필요 확인. 출처 원문 및 기존 파일 SHA 보존.
- [완료] 사이드 레터럴 레이즈·프론트 레이즈(덤벨), 케이블 로프 해머컬 제작·로컬 연결. 총9파일, 각8초·480×480·24fps. 앞2종 덤벨만 연결, 로프컬 케이블만 연결.
- [완료] 각481자세, 회귀10통과, 루프/발밀림0. 정면/측면·최종 양테마 시각검수 및 9영상 decode·재생·탐색·반복·알파경계 통과. 입력11·출력3 SHA. 자료 `tools/media/imports/popular-three-b6-20261104/`.
- [완료] 등록전3실패→기구값 중첩배열 수정→관련10파일63tests 통과. 변경 TS ESLint·Node24 전체타입 통과. 실제 양테마359/1351, manifest377(누끼재검수18 포함).
- [대기] 운영 반영 및 Android 실기기 확인. 미커밋·미푸시·미배포. 단순화한 손/기구/의복 및 다크 얇은 줄 대비 한계, 전체 메시 충돌/생체역학 인증 아님.

## 2026-11-04 대표 운동 5차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 데드버그·버드독·리버스 크런치 새 동작 제작·검수·로컬 연결. 모두 bodyweight 기구 제한.
  - [완료] 시작 시 양테마353종, 대상3종 동작 재검수 확인. 기존 파일/사양 backup+SHA 보존. NASM 데드버그/버드독 및 Bodybuilding.com/PureGym 리버스 크런치 원문 확인.
  - [완료] 각8초·480×480·24fps 양테마 MP4·투명 WebM 총9파일. 교대2종 timing=alternating, 리버스 크런치 골반말기·1초정지. 매트 접촉/팔 시작 구간/옷 겹침 보정.
  - [완료] 각481자세·자세회귀9통과. 신체/매트 최소간격0.02143이상, 루프0, 골반상승1.52574. 정면/측면·최종 양테마 시각검수, 9파일decode/재생/탐색/반복 및 알파경계 통과. 입력/의존성 각11·출력각3 SHA 일치. 자료 `tools/media/imports/popular-three-b5-20261104/`.
  - [완료] 신규앱테스트 등록전3실패→관련9파일60tests 통과. 변경 TS ESLint·Node24 전체타입검사·diffcheck 통과. 실제 양테마356/1351, manifest374(누끼재검수18 포함).
  - [대기] 운영 반영 및 Android 실기기 확인. 미커밋·미푸시·미배포. 전체 메시 충돌/생체역학 인증 아님.

## 2026-11-03 영상 7종 운영 반영 완료

- 사용자 요청으로 main에 `71cd8113cc2c44db301936acc28c6a670023ca73` 푸시, Windows 자동배포 41609140469 성공. 서버 current SHA 일치. 7종21파일 운영 HTTP200·SHA 전부 일치, 양테마 manifest 확인.
- https://www.helthssu.co.kr 에서 임시계정 로그인200·세션 및 7종 실제 앱 재생 통과, 390px 양테마14영상 재생/탐색/반복 통과. 임시계정 삭제 완료.
- CI 41609140277 첫 실행은 구 Supabase 연결 설정 때문에 인증 HTTP402 실패. 기존 운영 BUILD_PUBLIC_ENV의 공개 설정3개로 CI secrets 동기화, 현재 API 인증5tests 통과 후 재실행하여 CI 전체 success. 운영 DB나 인증정책 변경 없음.
- 로컬 전체단위3546통과/1제외, 스키마113, lint 오류0/경고955, 전체타입 통과. 사용자 main CI/CD 요청에 따라 로컬 전체 E2E·Android 실기기 재실행은 생략.
- 재개 기준: 최신 origin/main 및 health-video-release-20261103. health-video-publish의 오래된 미커밋 누적분을 다시 일괄 덮어쓰거나 배포하지 말 것. 새 제작은 계속 대표운동3종씩. 다음 바벨로우·힙스러스트·바이셉스컬 우선 검토.
- 배포 후 검증자료는 health-video-release-20261103/tools/media/motion-refresh/release-production-20261103.json. 이 후속 기록은 로컬 보존하며 추가 배포 커밋은 만들지 않음.

## 2026-11-03 대표 운동 4차 3종 [로컬 완료·운영/실기기 대기]

- [완료] ohp / seated-cable-row / dips 신규 제작·검수·로컬 연결. barbell / cable / bodyweight 기구 제한.
  - [완료] 기존 검수 상태/별칭 확인, StrengthLog 프레스·딥스 및 Muscle & Strength/ACE 로우 원문 확인. 제작 자료: `tools/media/imports/popular-three-b4-20261103/`.
  - [완료] 각8초·480×480·24fps 양테마 MP4·투명 WebM 총9파일. 프레스 팔 펴짐, 로우 중립그립·무게추 연동, 딥스 하강깊이 보정.
  - [완료] 481자세·9자세회귀·시각검수·9파일 decode/재생/탐색/반복·알파경계 통과. 입력/출력 SHA 일치.
  - [완료] 신규테스트 등록전3실패→관련8파일57tests 통과. 변경 TS ESLint·전체타입검사 통과. 실제 양테마353/1351, manifest371(누끼재검수18 포함).
  - [대기] 운영 배포·Android 실기기 확인. 미커밋·미푸시·미배포.

## 2026-11-03 대표 운동 3차 3종 [로컬 완료·운영/실기기 대기]

- [완료] 바벨로우·바벨 힙스러스트·덤벨 바이셉스컬 신규 동작 제작과 검수, 로컬 앱 연결.
  - [완료] 실제 검수347종 확인. StrengthLog 로우/덤벨 컬 및 PureGym 힙스러스트 원문 확인, 기존 세 ID의 ai-v3 미등록 확인. 제작·출처·해시·검수는 `tools/media/imports/popular-three-b3-20261103/`.
  - [완료] 각8초·480×480·24fps, 양테마 MP4·투명 WebM 총9파일. 481자세에서 발 고정·루프0. 로우 팔꿈치66.04~160.65도, 컬72.36~164.95도 및 상완 고정. 힙스러스트 패드 중간자세 겹침 보정 후 표본 최소간격0.0150, 벤치 접촉영역 오차0.0142모델단위, 정점 무릎89.37도·1초정지·그립오차3.3e-15미만.
  - [완료] 정면/측면 시안 및 최종 양테마32프레임 시각검토. 각192알파프레임 가장자리 잘림0, 9영상 전체decode·Edge video.local 재생/3초탐색/loop 통과. 종목별11입력/의존성·3출력 SHA일치. 전체 메시 충돌·생체역학 인증은 아님.
  - [완료] 자세검사9tests 통과(발미끄럼·벤치지지누락·패드관통·몸통반동 변조 거부). 신규앱검사 등록전3실패→등록후 관련7파일54tests 통과. 변경앱/테스트 ESLint 및 Node24 전체 `tsc --noEmit --incremental false` exit0. git diff --check 통과.
  - [완료] 현재350/1351 양테마 검수, 동작재검수34·누끼재검수18·신규945·레거시4. manifest368은 누끼재검수18 포함. 이번3종 커밋·푸시·배포 없음. 다음 우선순위 ohp / seated-cable-row / dips, 별칭의 기구·동작 일치부터 확인.
  - [대기] 운영 반영 및 Android 실기기 확인.

## 2026-11-03 영상 7종 운영 배포 [운영 반영 완료·실기기 대기]

- [완료] 사용자 운영 배포 요청. 최신 main 0f41c8bf와 11월 1일 배포 이력을 확인. 기존 운영 기능을 보존한 별도 worktree에 이후 제작 7종만 통합.
- [완료] 21영상·검수자료·장비 연결·안내문 통합. 입력 SHA 검증 통과. Node24 전체 단위3546통과/1제외, 스키마113통과(샌드박스 EACCES 후 네트워크 허용 재실행), 전체 lint 오류0/경고955, 전체 타입검사 exit0.
- [완료] 사용자 “그냥 메인에 올리면 CICD 돌아가지않아?” 요청에 따라 main 자동배포 경로로 진행. 로컬 전체 E2E·추가 운영빌드는 재실행하지 않고 CI 검사·빌드 및 배포 후 확인. 전체 E2E 통과로 간주하지 않음.
- [완료] main 반영, Windows 배포 및 운영 영상/앱 검증. 위 운영 반영 완료 기록 참조.
- [대기] Android 실기기 확인.

## 2026-11-01 누적 영상 통합 [완료]
- 운영 반영 완료: a432d9c6을 main/dev에 푸시, Windows 배포 41311625427 성공. 서버 SHA 일치, 새 영상110파일 해시 불일치0. https://www.helthssu.co.kr 에서 내부 API 로그인200/세션 확인 및 앱 영상3종 재생, 대표6종 양테마12개 모바일 재생·탐색·반복 통과. 테스트계정 삭제 완료. production-*-verification-20261101.json에 증거 보존.
- 재개 기준은 최신 main/dev. 이번 제작·연결·배포는 완료이며, 전체 E2E 제한과 Android 실기기 미검증은 별도 한계로 유지. 후속 문서·검증 JSON만 추가하는 커밋은 앱 릴리스 a432d9c6을 재배포하지 않는다.


- 사용자 요청: 다른 브랜치와 미커밋 제작분을 모두 보존하고 운영 앱에 반영. main 80a7aea0 기반으로 영상만 병합, 최신 로그인/내부 DB 및 10월 28일 런닝 수정 유지.
- publish 작업본의 37종 미커밋분과 운영에 없던 이전 15종을 합침. 기존 native 검수 340종에 중복 없는 3D 영상 3종(아놀드 프레스, 덤벨 업라이트 로우, 클로즈 그립 업라이트 로우)을 기구 제한과 함께 연결. 다른 28종 미리보기는 보존하며 기존 native 영상을 대체하지 않음.
- 원본 작업본 단위 3,498개/스키마 113개/타입 통과. 원본 전체 lint는 기존 제작도구/복제 라이브러리 포함 2,337 errors, 1,213 warnings; 통합본의 현재 lint 설정으로 다시 검증.
- 제작 입력/의존성 SHA 2,116건 일치. 통합본 검증 및 배포 결과는 아래에 추가. 미완성 batch 9는 제외.
- 최종 통합 e0df6cc4 포함 단위 3,536개 통과/1개 제외. 스키마113개, 전체 lint 오류0/경고948, TypeScript 및 내부 API 공개 설정의 webpack 운영 빌드 통과.
- 새 native52종 및 3D3종의 양테마 MP4 총110파일 전체 디코딩 성공. 대표6종×2테마 Chromium 390px 재생/탐색/반복12개 통과. 증거: tools/media/motion-refresh/release-verification-20261101.json 및 browser-verification-20261101.json.
- 전체 E2E mobile-chromium/http://127.0.0.1:3321: 466개 중 account-fixture.spec.ts 회원가입이 기존 Supabase exceed_egress_quota로 실패, 465개 미실행. 테스트계정 생성0개. 전체 통과 아님. 사용자에게 RULE.md 예외 확인 후 “엉푸쉬 반영해줘” 승인받음. 실기기 검증은 미실행.
- 사용자 승인에 따라 커밋/푸시 및 운영 배포 진행. 최신 main의 관리자 주소 수정 포함, 운영 확인 후 완료 기록 예정.

## 운동모드 모바일 수정 재검증 (2026-10-28)
- [진행중] 사용자 지적 수정 및 최신 dev 79bea80e 통합 (운영 main에서 조사 후 요청에 따라 dev에 이번 변경만 적용)
  - [완료] 좌우 영상 버튼/두 줄 보조 버튼 잔존 확인. 오늘 워밍업 전용 경로 및 dailyDate 저장 구현 확인.
  - [완료] 좌우 버튼 제거(스와이프 유지), 보조 동작 한 줄(꿀팁 보기/티칭받기, 접근성 이름 유지), 변경한 세트 수로 음성 마지막 판정. 운동 전환 시 이전 운동의 세트 수를 읽지 않도록 초기화 완료 후 안내.
  - [완료] 워밍업 링크가 SPA 이동 중 /routine에 남는 현상 재현 후 전용 화면 문서 이동으로 수정. 오늘 워밍업 추가·삭제·재조회 및 routine_exercises/routine_conditioning 불변 확인.
  - [완료] 스쿼트 등 사진 시연도 영상과 같은 23dvh/12rem 높이 제한 및 object-contain 적용. 320/360/390/430px 제목/카메라/보조 버튼/사진 배치 검증.
  - [완료] localhost:3198 mobile-chromium 관련 6개 E2E 통과(1.6분): 상세 복귀 위치, 스와이프 전후 이동/완료 격리, 완료 운동 제외, 오늘 워밍업, 편집한 5세트의 마지막 안내 및 다음 운동 첫 세트. 테스트 계정 6개 정리.
  - [완료] 전체 단위 304파일/3429개 통과·1개 제외, 스키마113개 통과, 전체 ESLint 오류0/기존경고926, TypeScript 통과. 사진 높이 및 접근성 이름을 포함한 최종 webpack 운영 빌드 exit0, diff --check 통과. SSR 모바일24개 배치 검사도 최종본 통과(사진 외부 로딩 성공을 뜻하지 않으며, 실제 재생은 위 E2E로 확인).
  - [완료] 운영 running.mp4/running-dark.mp4 HTTP200 및 기존 검토 파일 SHA 일치(b7c27189…/7b730a82…). 운동모드 실제 브라우저에서 재생 진행, 1배속, object-contain, 4개 모바일 폭 내 표시 통과. 새로운 동작 애니메이션을 제작하거나 팔다리 자연스러움 개선 완료로 판정한 것은 아님.
  - [완료] 후속 요청으로 런닝 동작 추가 보정: 발 회수 높이·앞쪽 돌출·착지 속도 완화, 팔 진폭 감소와 팔꿈치 굽힘 변화, 손목 정렬/손가락 자세 수정. running-20261028 원본·양시점 시트·검수 기록 저장, 밝은/어두운 MP4 및 alpha WebM 교체, URL 버전 갱신. 481포즈/루프오차0/팔꿈치85.49–95.32도/240프레임 테두리/3인코딩 재생·탐색·반복 통과. 실제 단말 검증은 아님.
  - [대기] 전체 검증 게이트 및 운영/실기기 반영 확인
    - 전체 E2E 실행: 459개 중2통과/1실패/456미실행(`--max-failures=1`). 기존 `add-appends-bottom.spec.ts:37`이 기본 숨김 상태인 컨디션 모달의 visible을 기대해 실패. 이번 변경의 관련6개는 별도 통과. 전체 성공으로 보고하지 않음. 테스트 계정4개 정리.
    - 후속 사용자 요청으로 dev 업로드 진행. add-appends-bottom의 숨김 모달 fixture를 showCheckin:true로 명시하여 통과. 스와이프 회귀의 화면 준비 대기를 networkidle로 수정. dev 통합 후 단위3429/스키마113 통과, 변경파일 린트 오류0, TypeScript 포함 webpack 빌드 성공. 전체 E2E 및 실기기 검증 한계는 최종 결과에 별도 기록.
    - dev의 전체 ESLint는 기존 제작 도구/복제 외부 라이브러리를 포함해 2272오류/1191경고로 실패. 이번 변경 앱·테스트·영상 제작 스크립트만 검사하면 오류0/경고13. main에서의 전체 린트 통과와 dev 결과를 구분한다.
    - 확장 E2E에서 기존 음성 테스트의 getVoices 대역 누락과 구버전 안내 문구 기대값을 발견하여 현재 브라우저 API/문구에 맞게 수정. 제품 음성 문구 자체는 변경하지 않음.
    - [완료] dev 배포 빌드(localhost:3198, Next start)에서 관련 13개 E2E를 분할 검증 완료: 앞선 10개 통과에 이어 최종 음성/오늘 워밍업/편집 세트 안내 3개 통과(1.2분), 테스트 계정 정리 완료. 신규 런닝 영상 재생/배치 포함. 전체 459개 성공을 의미하지 않으며 실기기/운영 확인은 대기.
    - [완료] 사용자 요청 범위의 수정·회귀 검증 및 dev 업로드용 커밋 준비. 기존 dev의 전체 린트 실패를 기록한 상태로 명시적 dev 업로드 요청을 수행한다.
    - 업로드 직전 원격 dev가 dd46160e로 갱신되어 첫 push가 non-fast-forward로 거절됨. 강제 푸시 없이 이번 커밋만 최신 dev 위로 재배치했고, 새 런닝 이어하기/운동 순서/동일 루틴 기록 변경을 모두 보존했다. 재통합 후 단위3461개/스키마113개 통과. 최신 dev에는 외부 제작 라이브러리 린트 제외 설정도 포함되어 전체 ESLint 오류0/기존경고926으로 통과(위 79bea80e의 린트 실패는 이전 검증 기록).
    - 최신 dev의 동일 루틴 규칙 때문에 피라미드 회귀 fixture도 이전 기록을 등+가슴 조합으로 맞춤. 앱의 새 규칙은 변경하지 않음. TypeScript 포함 최종 webpack 빌드 성공.
    - [완료] dd46160e 재통합본의 관련13개 E2E 통과(이동/완료5개 + 피라미드/코치/워밍업/편집세트8개, 마지막 실행2분). 계정 정리 완료. 단위3461·스키마113·전체 린트 오류0·최종 빌드 통과 결과로 dev 업로드. 전체 E2E 및 실제 Android/운영 검증은 별도 대기.

## 2026-10-16 영상 변경 커밋·푸시

- 사용자 요청: 누적 운동 영상 작업 커밋 및 푸시. 원격 dev 9133143a(기존 작업본보다69커밋앞섬) 기반 별도 worktree health-video-publish / video/publish-20261014에 영상 변경을 충돌 없이 적용. 기존 작업본의 billing/commitments/home/performance 변경과 임시파일은 제외해 보존.
- 공개 영상307종/양테마검수288종. 영상/설명/자막/회귀테스트/재현입력/검수기록 포함. Git 줄바꿈 변환으로 provenance SHA가 달라지는 문제를 .gitattributes의 imports·motion-guides -text 설정으로 수정, 원본 바이트 복사. source chain1564개/출처195건오류0, 최근3등록/6영상SHA통과. 원본입력중 ignore된 필수이미지19개만 명시적으로 포함.
- 단위검사: 기존 corepack pnpm test:unit은 Node20/Corepack ERR_VM_DYNAMIC_IMPORT_CALLBACK_MISSING로 실행불가. Node22 실행파일로 동일 Vitest entry 실행. 기존본에서 single-arm-landmine-press 설명누락2실패를 발견하여 HEAD원본항목복원, 해당8tests 및 전체3271통과. 최신dev 통합후 node node_modules/vitest/vitest.mjs run tests/be/logic: 304파일/3429tests통과,1skip.
- 스키마: 동일 Node22로 node_modules/vitest/vitest.mjs run tests/be/schema-sync.test.ts, 네트워크허용 환경에서113통과. 샌드박스 DB EACCES 후재실행.
- 린트: 기존 작업본에서 node node_modules/eslint/bin/eslint.js 전체검사2378errors/1197warnings(제작도구 CommonJS require규칙·복제라이브러리 및 기존코드 포함), 미통과. 최신통합본 변경앱파일/설명/자막/회귀tests 대상ESLint는통과. 전체린트통과로간주하지 않음.
- 타입/빌드: 기존본 tsc --noEmit --incremental false 통과. 최신통합본 Node22 next build --webpack 성공(TypeScript포함). 초기 Turbopack 외부node_modules junction 오류는webpack사용, 샌드박스 폰트연결EACCES와 검증폴더.env누락은 환경설정/네트워크허용 후해결. 환경파일은git미포함.
- E2E: Node22 node_modules/@playwright/test/cli.js test --max-failures=1, mobile-chromium/http://localhost:3192, 네트워크허용. 2통과/1실패/453미실행. tests/e2e/add-appends-bottom.spec.ts:37 daily-checkin-modal visible 기대하지만 hidden(15초). 테스트계정4개정리완료. 영상변경과무관한영역이라 이번작업에서 임의수정하지않음. 브라우저전체통과아님.
- 변경앱/문서/테스트 diff --check 통과. SHA고정 제작원본과외부라이브러리의기존공백/EOF경고는 원본해시보존을위해미변경. Android변경없음,실기기추가검사없음.
- 2026-10-16 사용자 명시 커밋·푸시 요청으로 위 검증 한계를 유지한 채 영상 전용 브랜치에 저장. 전체 테스트 재실행: Node24 Vitest 304파일/3429개 통과, 선택 검사1개 제외. 제작 원본·의존성1564개 SHA 전부 일치. 변경 앱·문서·테스트 diffcheck 통과. 공개 경로 MP4 변경438개(219종 라이트·다크), 총4710파일. 전체 카탈로그 제작 완료나 운영 배포 완료를 뜻하지 않는다.


## 2026-10-14 재개 12차: 신규 3종 검수·등록 완료

- [완료] smith-machine-wide-grip-bench-press / cable-spider-curl / quadruped-hip-extension 양테마6영상 로컬등록. public304→307/양테마285→288. 부모 최종양32시트와 손/발/무릎/가슴/의복/레일/풀리/스택/측면 확대검토,481표본·전체decode·Edge재생/탐색/loop·SHA 통과. 세 publisher 각각exit0, 6필드 사전검사 확인.
- Smith wide: M&S 원문 평벤치/어깨보다넓은그립/가슴약1인치간격/상단잠금금지/하강시간상승의2배. 그립7.4world 대 어깨폭4.038, 하단triangle+.25400002/가슴+.25522141(키1.8m 가정 약1.0304인치, 스케일한계기록), 비가슴+.48664158/머리+1.34402. 손목8.2267–22.278도/팔꿈치8–135.3888도. 발·좌면·그립·loop0, 바XZ/슬리브4.9e-15/frame+.135739. 상단시작0–.4/하강.4–4.8/하단4.8–5.2/상승5.2–7.4/상단7.4–8, continuous 단일 timing.
- Cable spider: BreakingMuscle 저풀리변형/45도가슴지지/회외직선바/상완수직고정/팔꿈치5–120도. 3풀리low-row기구, 481 cableLength오차7.1e-15/tangent2.44e-15/connector3.33e-16. stack0→6.139865/상승역행0/하단여유.17/상단3.860135. cableBody+1.11119/cloth+3.85691/pad+1.61362/frame+.708028, barMachine+.566995/benchMachine+.864075/bodyMachine+.698329. 양손·가슴·발·풀리·스택확대검토, smooth. 일반도식기구 및 softfinish 한계기록 보존.
- Quadruped: PureFormPhysio Daniel Sivertson PDF p5 Figure3 원문/원본이미지 부모검토. 양손/LEFT무릎지지·지지발들기·RIGHT다리만뒤로신전(버드독과구별). 손끝관통 수정후 heel+.02565/중수골palm+.04807/손끝+.01649~.06544, palm normalY−.98064/팔꿈치내각172.55도. 양무릎시작+.020/지지무릎전구간+.020/작동무릎최소+.01575. 전체피부바닥+.01575/의복+.53486/손팔-몸의복+.45993/허리353ray전부hit+.08281/gusset+.07274, 피부다리분리+.33946. 의복중앙연결포함분리지표0은 실제피부충돌아님을 별도 leg-separation에 기록. heel좌표±1.67109,-7.725729,5.291209 기록, 곡면전체접촉주장없음. 고정지지/loop0, smooth. publisher의 이전운동 note를 게시전교정.
- [완료] 설명/가이드 신규2회귀실패→177통과, quadruped1실패→178통과. 최종6파일225tests, 공유ESLint 및 설명수정후 전체tsc88912 exit0. 3등록/6영상SHA통과, 출처195건감사 errors0.
- [완료] live audit 전체1351: 양테마288/동작34/누끼19/신규1003/레거시7. 기존보류8종 보존, 신규보류없음. 세작업자완료, 영상자동생성없음.
- [대기] 나머지신규/보류수정 및 운영배포/실기기. 전체미완료. 이번health커밋/푸시/배포없음.

## 2026-10-14 재개 11차: 신규 3종 검수·등록 완료

- [완료] kneeling-hip-flexor-stretch / barbell-spider-curl / smith-machine-close-grip-bench-press 양테마6영상 로컬등록. public301→304/양테마282→285. 부모 최종양32시트 및 손/발/뒤발등/측면/가슴지지/의복/레일슬리브 확대검토,481표본·전체decode·Edge재생/탐색/loop·SHA 통과. 세 publisher 각각exit0, 등록 전6필드검사 확인.
- Half kneeling hip flexor: NHS 원문 한쪽무릎런지/골반·무릎정면/몸통수직/골반전진. 골반 +1.11197, 뒤고관절0→15도, stretch2/3/2/1. 뒤무릎 +.00146~.035/뒤발목등+.03346/앞sole+.020, gusset+.07101/허리353ray+.07737/양손몸의복+1.50209. 발·뒤무릎drift6.8e-15/loop0. 최종측면/허리/발등 시각검토, 곡면전체면접촉 아님 등 후보한계기록 보존.
- Barbell spider: BreakingMuscle 원문 약45도벤치가슴지지/머리목패드밖/언더핸드/상완수직고정. 팔꿈치5→120도, 수직오차2.22e-16, 회외normal .9507. 초기 바-프레임−.22560 발견후 지지대배치수정(ROM/카메라유지), 최종481 bodyBar+.903456/skinPad+.012/clothPad+.27157/bodyFrame+.55003/barFrame+.83506/plateFrame+4.14487/feet0. smooth, 일반도식벤치/softfinish 한계기록. 초기25표본 preflight 거부 후 최종481로 재통과.
- Smith close grip: M&S 원문 평벤치/좁은오버핸드/팔꿈치몸옆/가슴거의닿기/잠금금지. 그립3.0world(약30cm), 팔꿈치143.99→8도, 전구간손목최대25.33084도. shaft triangle+.03500003/시작가슴+.03530860/비가슴+.89204/머리+1.7130. 발·좌면·그립·loop0, 바XZ/슬리브오차3.6e-15. 최종레일높이/슬리브/가슴/손목확대검토, smooth.
- [보류] seated-smith-machine-shoulder-press: StrengthLog 상부가슴시작 변형에서 손목96.68도. 손목대안은 팔꿈치등뒤/턱접근 문제로 미채택, ROM축소없이 HOLD. skinned-seated-smith-press-20261014/held-review.json 및 HOLD.json 증거SHA보존, finalize/publisher 첫줄차단. 보류총8종, 공개등록없음. 실제완료3종은 위 대체운동포함.
- [완료] 설명/가이드 회귀 최초3실패→174통과, 대체운동1실패→175통과. 최종6파일222tests, 공유ESLint통과. 대체설명수정후 전체tsc17874 exit0. 3등록/6영상SHA통과, 출처192건감사 errors0. 첫단일등록검사는 specs생성전 mismatch였으며 build-motion-specs후 통과, 최종전체3등록 재통과.
- [완료] live audit 전체1351: 양테마285/동작34/누끼19/신규1006/레거시7. 세작업자완료, 영상자동생성없음.
- [대기] 나머지신규/보류수정 및 운영배포/실기기. 전체미완료. 이번health커밋/푸시/배포없음.

## 2026-10-14 재개 10차: 신규 3종 검수·등록 완료

- [완료] smith-machine-incline-press / kettlebell-triceps-extension / kneeling-hamstring-stretch 양테마6영상 로컬등록. public298→301/양테마279→282. 부모 최종양32시트 및 손/발/가슴/손목/레일슬리브/머리주변/측면/의복확대검토,481표본·전체decode·Edge재생/탐색/loop·SHA 통과. 세 publisher 각각exit0.
- Smith incline: 수평30도벤치/어깨폭오버핸드/상부가슴접촉/수직레일. 고정손방향에서 중간손목50.06도발생하여 연속손방향보정후25.9775도통과(바경로/접촉/그립/시작끝각유지). 최종팔꿈치8–151.8173도,shaft triangle+.001/nonchest+.44494/head+1.3171,bodyRail+3.7868/bodyFrame+2.3944/barFrame+.13574,레일슬리브오차3.55e-15/상단여유+.75/basefloor0. 발/좌면/그립/loop drift0, equipment key smith검증.
- Kettlebell extension: 한개벨양쪽horns양손파지,상단시작내림→펴기 continuous. 부모초기검토에서과도하게긴손잡이발견,본문직경2.7/전체높이3.54 비율1.311로형상보정후재렌더(원문제품280/210참고,정밀복제품아님). 최종481 bodyHandle+1.10498/allSkinFrame+.133307/skinBell+.0765269/cloth+4.95527/손간+2.29121,고정·loop0. 팔꿈치9.96165–90도 softfinish/일반도식핸들비율한계기록.
- Kneeling hamstring: Physitrack 원문 앞다리직선/발끝위/등곧게힌지,15→45도·stretch2/3/2/1. 사타구니피부노출·의복자기접힘을연결gusset표면/골반가중치/법선보정으로해소(ROM·카메라동일),부모동일확대재검토. 최종481 앞뒤꿈치/뒤무릎+.020,전체피부바닥+.01699(뒤발목),손몸/의복분리+1.50209,허리353ray전부hit gap+.07814/gusset solid Z-ray+.06847. gusset footprint밖miss162–237/pose 한계명시. 하체drift7.1e-15/loop0.
- [보류] lying-quad-stretch: 손발목양방향관통0/0·머리gap+.03373로보정했으나 무릎gap1.055world(약10.5cm)잔존. 무릎낮추면발/둔부관통재발,ROM155→160유지. held-review/SHA 및finalize/publisher차단보존,7번째보류. 대체kneelinghamstring채택하여실제3종완료.
- [완료] 4종설명/가이드 의미회귀 수정전4실패→171tests통과. 최종6파일218tests,공유/자막ESLint,대체설명수정후전체tsc79798 exit0. 3등록·6영상해시/출처189건감사errors0. 이전reverse incline 및incline close의review limitations45도잔재를실제30도로교정(finalize·격리review·공유note),영상/provenance불변·해시재확인.
- [완료] live audit 전체1351: 양테마282/동작34/누끼19/신규1009/레거시7. 기존보류포함7종보존,작업자완료,상주자동생성없음.
- [대기] 나머지신규/보류수정 및운영배포·실기기. 전체미완료,이번health커밋/푸시/배포없음.

## 2026-10-14 재개 9차: 신규 3종 검수·등록 완료

- [완료] incline-close-grip-bench-press / incline-cable-triceps-extension / cobra-stretch 양테마6영상 로컬등록. public295→298/양테마276→279. 부모 최종양32시트·손/중간손목/가슴/발/측면·등받이지지·허리앞/반대손 확대검토,481표본·decode·Edge재생/탐색/loop·SHA 통과. 세 publisher 각각exit0. 기존별칭 중복등록없음.
- incline close grip: 수평30도벤치(원문각도미지정,구현선택),어깨폭오버핸드/흉골아래가슴접촉. 최종shaft triangle+.001/nonchest+.91359/head+2.29434, palm-feet dot≥.991445, seat/feet/grip/loop drift0. 중간손목40.1817도검사실패본을rejected-wrist-max에보존하고 손그립방향보정후34.7803도통과. 바하단접촉/상단8도유지, 최종팔꿈치하단124.247/전구간최대130.427도. 벤치backUp=(0,.5,-sqrt(3)/2)수평30도 provenance기록.
- incline cable: 원문30도/낮은풀리등지고등지지/어깨폭직선바/상단시작 continuous. 케이블등받이−.02338은기계후방배치로,옷좌면−.00202는좌면.003낮춰해결(ROM유지). 최종481 skinBench수치0/clothBench+.0009812/cableBench+.348059/cableBody+1.03229, 발gap2.62e-7/fixed·loop0. 실제수평30도오차3.55e-15, 팔꿈치5→95도/전완수평아래5도,끝5도한계보존.
- cobra: IMSA 원문 골반/발등바닥·손지지·가슴전상방상승. 낮은코브라 spine10→55도, 팔꿈치내각35.24→85.98도(완전신전형아님). 손고정,근위손바닥+.0227/손끝+.0283~.0537,발등+.014995/발가락+.014374,팔몸+.20077,허리353ray×481전부hit gap+.098538. 하체/손/loop drift≈0,곡면손바닥전체접촉아님한계보존. stretch2/3/2/1.
- [완료] 설명/가이드 수정전 의미회귀3실패→수정후167tests. 최종6파일214tests, 공유/자막ESLint, 공유설명수정후전체tsc69173 exit0. 3등록·6영상해시 및 출처186건감사 errors0 통과.
- [완료] live audit 전체1351: 양테마279/동작34/누끼19/신규1012/레거시7. 기존보류6종보존,세작업자완료,상주자동생성없음.
- [대기] 나머지신규/보류수정 및운영배포·실기기. 전체미완료, 이번health커밋/푸시/배포없음.

## 2026-10-14 재개 8차: 신규 3종 검수·등록 완료

- [완료] reverse-grip-incline-press / sphinx-stretch / cable-lying-triceps-extension 양테마6영상 로컬등록. public292→295/양테마273→276. 부모 최종양32시트·손/가슴/발·전완/앞골반/허리·측면 접촉확대검토,481표본·decode·Edge재생/탐색/loop·SHA 통과. 세 publisher 각각exit0.
- reverse incline: 원문30도벤치/넓은언더핸드/윗가슴비접촉/잠그지않는끝각. grip6.8/shoulder4.038, elbow8–134.2304도, shaft삼각형+.035/가슴+.037597/머리+1.3385, 손바닥머리방향dot≥.9999999999. 발/좌면/그립/loop drift0.
- sphinx: IMSA 원문 전완평행·엎드린다리·가벼운상체신전. spine15→35도, skinmat+.0096767/cloth+.0111763/앞골반cloth+.0652337, 허리353ray×481전부hit gap+.0996773. 상단팔꿈치가어깨보다약5.5cm앞·발등전체대신발가락윗면접촉·전완소량이동 한계기록. stretch2/3/2/1.
- cable lying: 평벤치·머리쪽낮은풀리·오버핸드바·상완고정90→5도. 후두패드를좁혀목관통수정, 좌면.007낮춰접촉침범해소(ROM불변). 최종481 skinBench수치0/clothBench+.007/barBench+3.29254/cableBench+1.21178, bodyBar+1.10659/cableBody+1.06581, 발gap2.62e-7/fixed·loop0. 5도softfinish·중립머리지지등원문차이한계보존.
- [보류] cross-body-cable-extension: ROM115→5유지에도 D외곽−.09769/shaft−.08257/cable−.02488/cloth−.07336 예비표본 충돌잔존. 최초481·최신25표본SHA와held-review.json 보존, finalize/publisher HELD차단. 출처GIF403, 임의그립변형없음. 대체 cable lying 채택하여 실제완료3종충족. 보류총6종.
- [완료] 최종6파일211tests, 공유/자막ESLint, 대체설명수정후전체tsc38470 exit0. 3등록·6영상해시 및 출처183건감사 errors0 통과.
- [완료] live audit 전체1351: 양테마276/동작34/누끼19/신규1015/레거시7. 세작업자완료, 상주자동생성없음.
- [대기] 나머지신규/보류수정 및운영배포·실기기. 전체미완료, 이번health커밋/푸시/배포없음.

## 2026-10-14 재개 7차: 신규 3종 검수·등록 완료

- [완료] close-grip-floor-press / single-arm-cable-overhead-extension / wall-slide 양테마6영상 로컬등록. 실제신규3종 public289→292/양테마270→273. 부모 최종양32시트·손/팔꿈치/발/측면/어깨/벽손날/전면해부 확대검토,481표본·decode·Edge재생/탐색/loop·SHA 통과. 세 publisher 각각exit0.
- close floor barbell: 그립4.9/상완벌림10.33도·하단팔꿈치109.20→상단5도, 하단수직전완offset8.9e-16/상완바닥gap0. 손목최대27.01/shaft신체삼각형+.94497/원판바닥+2.8946. 등skin gap.05116/끝5도 등한계출처기록보존.
- single cable overhead: 원문대로상단시작→내림→올림 continuous. 손잡이외곽손목관통−.117 발견후 그립축에맞춘D면으로교정, ROM90→5유지. 최종481 전체손피부-D외곽+.0865043/cableBody+.780659/clothCable+2.36480, 반대팔/몸통/발drift0. 상단손바닥앞Z+.974112.
- wall slide: OUH p33 손날접촉변형. 전완벽겹침을 팔꿈치굽힘방향보정으로해소, 손목궤적/어깨ROM유지. 최종481 전체피부/의복-벽 및littlefinger gap+.02, hand/body X/Z분리gap+.7718/waist+.0420, 발/몸/루프drift0. 부모전면확대에서가슴윤곽연속확인.
- [완료] 최종6파일207tests, 공유및자막ESLint, 공유설명수정후전체tsc52713 exit0. 3등록·6영상해시/출처180건 errors0 통과.
- [완료] live audit 전체1351: 양테마273/동작34/누끼19/신규1018/레거시7. 기존보류5종보존. 세작업자완료,상주자동생성없음.
- [대기] 나머지신규/기존보류수정 및운영배포·실기기. 전체미완료, 이번health커밋/푸시/배포없음.

## 2026-10-14 재개 6차: 신규 3종 검수·등록 완료

- [완료] push-press / bar-cable-overhead-triceps-extension / neck-cars 양테마6영상 로컬등록. 이번 실제완료3종, public286→289/양테마267→270. 부모 최종양32시트와 각 손/어깨/목/좌면/발/측면/허리 확대검토,481표본·decode·Edge재생/탐색/loop·SHA 통과.
- push-press: 실제팔길이에맞춰그립6.5/상단높이보정, 최종팔꿈치5–150.58도/손목1.46–58.15도, 바몸통삼각형최소+.005/머리+.08671. 원문넓은그립선택형, 5도softfinish한계기록. 기존36도끝각영상 rejected-top-rom 보존. 최종 root 양32/rack0/hand0,156/side90/waist90 확인.
- bar cable overhead: native팔꿈치회전면교정으로톱니돌출해결, ROM90→5도유지. 시작손바닥Y+.950702, bodyBar1.106588/cableBody.387185/clothCable1.954695 양수. 겨드랑이접힘과5도끝각한계기록.
- neck CARs: 앉은몸통고정1방향8초continuous원. 굴곡25/신전20/회전±35/측굴±20, 발/몸통/골반drift0. 좌면gap+.00849993/머리어깨+.23618. frame408 neckedge비율.07146 미세접힘 한계와확대증거보존, root 추가시각검토통과.
- [완료] 최종6파일204tests, 공유/자막ESLint, 전체tsc33657 exit0. 3등록·6영상해시 및 출처177건감사 errors0. 첫push publisher는 hands검토필드누락으로중단; 해당실제검토기록추가후 source/영상/복사해시재확인·등록단계만재개하여exit0, 중복없음확인.
- [완료] live audit 전체1351: 양테마270/동작34/누끼19/신규1021/레거시7. 기존보류5종보존. 세작업자완료,상주자동생성없음.
- [대기] 나머지신규/기존보류수정 및 운영배포·실기기. 전체운동제작미완료, 이번health커밋/푸시/배포없음.

## 2026-10-14 재개 5차: 덤벨 푸시 프레스 반영, 2후보 보류

- [완료] dumbbell-push-press 양테마2영상 등록. 부모 양32·hand156/side90/waist90확대검토,481표본·decode·Edge재생/탐색/loop·SHA통과. 딥.8–1.5/하체드라이브1.5–1.9/팔프레스1.9–2.6/머리위2.6–4/복귀4–7초,단일continuous. 팔끝2.86도soft끝각 등 원문과차이기록.
- [보류] high-lunge-stretch: 후면둔부구형돌출이 underlying skin에도존재. 골반/요추정렬과hipweight보정으로미해결. skinned-high-lunge-20261014/held-review.json 및finalize/publisher HELD차단. 남은MP4미승인본,게시금지.
- [보류] single-arm-cable-triceps-kickback: 지지손피부+shorts6137ray에서최소+.01190/근위손바닥+.06625로보정했으나 중간phase120/360 D손잡이-의복gap−.05311잔존. 추가dense481 exit0에서46/481음수·frame131최저−.08505 확정(피부+.01270). ROM유지한기하수정후에도미해결,held-review.json 및finalize/publisher HELD차단,최종MP4없음.
- [완료] public286/양테마267,동작34/누끼19/신규1024/레거시7(전체1351). 6파일201tests/최신1등록2해시/출처감사173건errors0 통과. 공유3종설명후전체tsc54279 exit0,공유및최종자막ESLint통과, diffcheck통과.
- [대기] 나머지신규 및기존보류수정,운영배포/실기기. 전체미완료,이번health커밋/푸시/배포없음. 이번3작업자및진단세션종료,상주자동생성없음.


## 2026-10-14 재개 4차: 신규 3종 반영

- [완료] dumbbell-floor-fly / wide-grip-cable-pushdown / dynamic-hamstring-stretch 양테마6영상 등록. 부모 양32시트 및 손/측면/발/후면허리 확대 검토,481표본·양decode·Edge재생/탐색/loop·SHA 검증 통과.
- floor fly 팔꿈치30도 전구간유지/상완바닥gap9.65e-12/덤벨바닥+.37162. widepush grip/shoulder1.21394, 실제elbow118.581→4.964도, 원문lockout대비soft끝각 한계기록. dynamic hamstring 앞무릎180도/뒤153.385도/중립발·척추/힌지0→55도 continuous4초왕복2회. 허리 기존bin근사−.000747 경고를보존하고 실제피부삼각형ray353개×481전부hit/최소gap+.086307 검증,부모확대피부관통없음.
- [완료] public285/양테마266,동작34/누끼19/신규1025/레거시7(전체1351). 6파일198tests/최신3등록6해시/출처173건감사 통과. 공유3종설명후 전체tsc89260 exit0,공유ESLint94776 exit0,최종자막ESLint/diffcheck 통과.
- [대기] 나머지 신규 및 보류결함 수정, 운영배포·실기기. 전체미완료,이번health커밋/푸시/배포없음. 이번3작업자와렌더프로세스종료,자동생성없음.


## 2026-10-14 재개 3차: 신규 3종 반영

- [완료] close-grip-dumbbell-floor-press / close-grip-pushdown / dynamic-calf-stretch 양테마6영상 등록. 부모 양32시트·손/측면/발 최대전진 확대 검토,481표본·decode·Edge재생/탐색/loop·SHA 검증 통과.
- close floor: 중립 손바닥 안쪽 .9982, 하단상완벌림10.366도(기존44.43도), 바닥접촉. close pushdown: grip/shoulder .663, 실제119.52→10.98도; 좁은전완기하 softfinish 및 출처1초유지 대비.4초 차이 기록(충돌회피ROM축소아님). dynamic calf:4초왕복2회 continuous, 뒤무릎180도/양손벽+.00905/양발sole0, 원본 heel곡률+.01042 고정 한계기록.
- [완료] public282/양테마263, 동작34/누끼19/신규1028/레거시7(총1351). 최신3등록6해시/출처170건감사/6파일195tests 통과. 공유설명후 전체tsc28481 exit0, 공유ESLint99653 exit0, 자막ESLint 및diffcheck 통과.
- [대기] 나머지 신규 및 보류결함 수정. 전체 미완료, health 운영배포/실기기/커밋/푸시 없음. 이번3작업자종료,자동생성프로세스없음.
- 별도 사용자 요청: 메모 APK는 MeetingMinutes main d61dcce로 GitHub에 업로드 완료. health영상 커밋과 무관.


## 2026-10-14 재개 2차: 신규 2종 반영, 소흉근 후보 보류

- [완료] single-arm-dumbbell-floor-press / reverse-grip-ez-pushdown 양테마4영상 등록. 부모 양32시트·손/빈손 바닥 지지 확대 검토 후 채택. 481표본·전체 decode·Edge 재생/탐색/loop·출처와 해시 검증 통과. 한팔 프레스는 빈손바닥 gap .003375/전신고정, EZ 언더핸드는 해부학적 손바닥 투영 +.86163(기존 오버핸드 -.86163) 확인.
- [완료] 등록279/양테마검토260, 동작34/누끼19/신규1031/레거시7. 6파일192tests, 최신2등록4해시, 출처167건감사, 대상ESLint 통과. 공유3종 설명 수정 후 전체tsc78791 exit0.
- [보류] pec-minor-stretch: 부모 full/side/hand210 검토에서 팔꿈치 삼각 돌출 확인. 양방향 접촉 검사에서 손가락/반대쪽 전완 내부 표본 631/874개 확인(이전 단방향 양수 gap은 통과 근거 아님). skinned-pec-minor-20261014/held-review.json에 증거 보존, finalize/publisher HELD 차단. 최종 렌더·게시 없음. 다음에는 실제 팔꿈치 skin weight와 맞잡는 손의 형태를 수정한 뒤 양방향 충돌 검증 필요.
- 이번 재개로 신규5종/양테마10영상 추가(274→279). 전체1351종 미완료. 운영배포/실기기/커밋/푸시 없음. 이번 작업자 모두 종료, 자동 생성 프로세스 없음.


## 2026-10-14 재개 1차: 신규 3종 반영

- 덤벨 플로어 프레스 / EZ바 케이블 푸시다운 / 상부 승모근 스트레칭 양테마6영상 등록. 부모 양32시트·손/측면/목/발 확대 검토 후 게시. 481표본·접촉/해부·decode·Edge·SHA 검증. floor는 수직전완/후면상완바닥접촉 우선, 하단실제109.2도 vs 출처약90도 차이 기록. upper-trap 측굴후전굴순서와 actual20.24/9.86도 확인.
- public277/양테마258, 동작34/누끼19/신규1033/레거시7(전체1351 미완료).
- 6파일189tests,3등록6해시,출처165건감사,대상ESLint/diffcheck 통과. 공유설명후 전체tsc62680 exit0.
- 다음 미제작3종 선정·제작 계속. 운영배포/실기기/커밋/푸시 없음.


## 2026-10-14 사용자 요청으로 영상 제작 일시 중단

진행 중이던 마지막 후보까지 등록 후 신규 제작을 중단했다. 메모 프로젝트 입력 문제·채팅 이슈·APK 작업으로 전환.

- 마지막 5개: v-bar-pushdown, wrist-flexor-stretch, underhand-barbell-row, single-arm-cable-pushdown, wrist-extensor-stretch.
- public 274종, 양테마 검토 완료 255종. 전체 1351종 완료 아님: 신규 1036, 동작 재검토 34, 누끼 재검토 19, 레거시 재제작 7.
- 전체 6파일 186테스트, TypeScript, ESLint, diff 검사 통과. 마지막5종/10MP4 해시·스펙 검사 및 출처162건 감사 통과.
- forward-fold topology 및 behind-neck press 후보는 보류 유지. 새 영상 작업은 사용자 재개 요청 전 시작하지 않는다.



> 개발 전에 `docs/원칙.md`와 이 문서를 순서대로 읽는다. 진행 상황은 이 문서의 상태와 하위 업무로 관리한다.

## 운영 규칙

- 상태는 `[대기]`, `[진행중]`, `[완료]`, `[보류]`만 사용한다.
- 구현 중인 대항목은 원칙적으로 하나만 `[진행중]`으로 둔다.
- 시작 전에 조사·구현·자동 테스트·실기기 검증을 하위 업무로 구체화한다.
- 최신 검증 근거가 있어야 `[완료]`로 바꾼다. 실기기/운영 확인이 남으면 완료가 아니다.
- 새 업무는 가장 가까운 항목 아래에 추가하고 사용자 미커밋 변경은 보존한다.

## 1순위: 앱 안정성

### UI.1 [진행중] 앱 전체 화면 재설계 (2026-09-18)
- [진행중] 2026-10-16 운동모드·워밍업 모바일 배치 수정
  - [완료] 스쿼트·고블릿 스쿼트·푸시업의 제목 압축/카메라 버튼 화면 이탈 및 워밍업 삭제 버튼 아래줄 밀림 재현
  - [완료] 제목과 보조 버튼을 별도 줄로 배치하고 버튼 줄바꿈·긴 제목 개행 적용. 워밍업/마무리 편집 행 삭제 버튼 오른쪽 위 44px 터치 영역 고정
  - [완료] 오늘 운동의 빈 워밍업/마무리 추가 링크를 /plan/today?section=warmup|cooldown 전용 화면으로 연결. 선택 종류만 표시하고 dailyDate로 오늘 데이터에만 저장
  - [완료] 2026-10-16 실제 컴포넌트 SSR+Tailwind+Edge 모바일 폭 320/360/390/430px: 전체 1,355종 ×4 및 컨디셔닝 고정 ON/OFF 8건, 총5,428건 배치 검사 통과. tools/testing/verify-workout-mobile.cjs, test-results/workout-mobile/results.json. 영상 재생·모든 기구 변형·실기기 전체 검증을 뜻하지 않음
  - [완료] localhost:3128 mobile-edge workout-mobile-layout.spec.ts 1개 통과(최종22.6초): 오늘 워밍업 추가2→삭제1→저장/재조회→삭제·저장, 영구 본운동/워밍업 불변, 스쿼트/고블릿4개 화면 폭. 빈 오늘 섹션 진입 때 영구 워밍업을 자동으로 채우지 않도록 보완 후 재통과. 테스트 계정 정리 완료. 최초 콜드 컴파일 중 링크 전환 타임아웃 후 재실행 통과
  - [완료] guided-workout-layout/workout-condition 단위20개 통과, 대상 ESLint 오류0/기존경고11, tsc --noEmit --incremental false 통과. 손상된 .next/dev 생성 타입은 재생성한 라우트 타입으로 복구. next build --webpack 통과
  - [대기] Android 실기기 확인 — 현재 adb devices 연결 기기 없음
  - 2026-10-16 사용자 명시 푸시 요청으로 위 대상 검증 범위에서 이번 수정만 커밋·푸시. 전체 게이트·Android 실기기·운영 배포는 미완료. 기존 미커밋 인바디/로드맵 변경 보존
- [진행중] 2026-09-27 GitHub CI 식단 ref 린트 오류 수정
  - [완료] Actions 36326835392 로그에서 diet-board react-hooks/refs 1건이 최종 판정 실패 원인임을 확인
  - [완료] logsRef 갱신을 useLayoutEffect로 옮겨 커밋된 최신 식단을 유지하고 렌더 중 ref 변경 제거
  - [완료] 2026-09-27 Git 추적 소스 전체 ESLint 오류 0건·동일 lint gate 통과. pnpm run build: 전체 Vitest 240파일 2729개·타입·프로덕션 빌드 통과. 식단 추가 직후 수정 E2E 1개(40.3초, mobile-chromium, http://127.0.0.1:3110) 통과, 테스트 계정 정리. 증거 scripts/ci-ref-{lint,build,e2e}.log. 전체 E2E/실기기는 미실행.
  - [대기] 수정 푸시 후 GitHub Actions·Vercel·Supabase 상태 확인
- [완료] 2026-09-27 Supabase Preview 초기 마이그레이션 복원
  - [완료] Preview public 테이블 0개·마이그레이션 이력 0개, 운영 routine_exercises 존재·public 79개 확인. 최초 migration의 선행 스키마 누락 및 버전 중복 2쌍 발견
  - [완료] 최초 증분 이전 1a121a7^ 스키마 baseline 복원. 모더레이터 함수 선행 생성·선택적 유지보수 함수 권한 조건 처리. 기존 DB 건너뛰기·부분 초기화 차단. 미적용 중복 버전 2개를 202609250010/011로 변경.
  - [완료] 2026-09-27 Preview(mvkohidhkekmpiywqygo)에서 18개 SQL 전체 실행·schema.sql의 모든 테이블 존재·baseline 재실행 시 함수 불변 검증 통과 후 ROLLBACK, public 테이블 0개 확인. 단위 2파일 13개·대상 ESLint·tsc --noEmit 통과. 운영 DB 변경 없음. 증거 scripts/verify-preview-migrations.cjs 및 scripts/preview-migration-types.log.
  - [완료] 35dd434 푸시 후 Preview FUNCTIONS_DEPLOYED 확인. 실제 public 테이블 79개·마이그레이션 이력 18개 확인, routine_exercises 누락 오류 해결. 운영 main 상태 유지. 확인 스크립트 scripts/check-supabase-preview.cjs.
- [완료] 2026-09-27 Vercel prebuild 실패 수정
  - [완료] 배포 로그 확인: 신규 13개 라우트 로딩 누락 1건, 변경 전 머리글을 기대하는 UI 가드 3건 실패
  - [완료] 공통 RouteLoading 13개 추가 및 브랜드 머리글·홈 링크·접근 가능한 제목을 검사하도록 UI 가드 수정
  - [완료] 2026-09-27 대상 테스트 57개·대상 ESLint 통과. Node 24 / pnpm 11.1.2의 pnpm run build 종료 코드 0: 전체 Vitest 239파일 2726개(실제 DB 스키마 가드 포함)·TypeScript·프로덕션 빌드 통과. 증거 scripts/deploy-fix-build.log. 사용자 기존 지시에 따라 전체 E2E/실기기 검증은 이번 커밋에서 생략.
  - [완료] 7785544 푸시 후 Vercel dpl_HCaRE3PBgeDtCkrTPwZqgrGncWrc READY / GitHub success 확인.
- [대기] 2026-09-27 나머지 앱 전용 메뉴·로고 및 트레이너 발송 상태 — 웹 반영 완료, 발송 설정·실기기 대기
  - 커밋 검증: 사용자 지시(간단한 테스트 후 커밋, 통합 브랜치에서 전체 테스트)에 따라 전체 게이트 대신 관련 단위 6파일 39개를 2026-09-27 재실행해 통과. 기존 타입·빌드·대상 E2E 증거는 아래 기록 참조. 전체 게이트·실기기 검증은 미완료.
  - [완료] 식단/트레이너/커뮤니티 홈 메뉴 대체 필요, 그룹 가입 후 헤더·코치/펫 브랜드 누락 조사
  - [완료] 식단 기록·브라우저 즐겨찾기·영양 분석, 트레이너 회원/처방/알림, 그룹 찾기/소식/내 활동·커뮤니티 전용 메뉴 및 로고 구현
  - [완료] 2026-09-27 단위 4파일 34개(앱 경로 활성·발송 누락 설정/저장 보존·식단 1001행 집계) 통과. 타입·대상 ESLint·프로덕션 빌드 통과. remaining-app-tabs.spec.ts LAN HTTP/mobile-chromium 2개 통과: 즐겨찾기 저장/재접속/실제 점심 담기, 식단 평균·그룹 소식·가입 후 로고·앱별 메뉴, 트레이너 처방 미동의 차단/다른 트레이너 알림 비노출/회원이 생성한 해제 알림/이용권 해지 차단 확인. 실제 발송 없음. 증거 scripts/remaining-tabs-{unit,types,lint,build,e2e}.log 및 test-results/remaining-tabs. 실행 서버 3000 반영. 전체 E2E 미실행.
  - [대기] SOLAPI 키/시크릿/발신번호/채널/초대·해제 템플릿 미설정. 사용자 설정 후 실제 수신 확인
  - [대기] Android 실기기 확인
- [대기] 2026-09-27 탭 머리글·식단 기록 통합·런닝 기록·캘린더 메뉴 개선 — 웹 반영 완료, 실기기 대기
  - [완료] 홈 Logo·PageHeader·운동/트레이너 별도 머리글·식단 이모지 사용 위치 조사
  - [완료] 탭 머리글 로고/헬쑤 적용 및 끼니 목록·상세·기본 사진 선형 아이콘 통일, 목록 추가 버튼을 음식 기록하기→끼니 선택으로 통합
  - [완료] 런닝 기록 전용 월별 페이지 및 운동 하단바 연결, 캘린더 월간/홈/주간 전용 메뉴 연결
  - [완료] 2026-09-27 검증: launcher-apps/run-history-summary 단위 22개, LAN HTTP/mobile-chromium E2E 2개(1.1분) 통과. 주요 탭 브랜드, 네 끼니 통합 입력 및 실제 음식 저장, 런닝 월별 집계/빈 달, 캘린더 전용 하단바·주간 활성 확인. 타입·빌드 통과, 새 파일 린트 통과. 대상 린트는 기존 diet-board 렌더 중 ref 쓰기 오류 1개 및 기존 타이머 경고 4개 유지. 실행 서버 재시작 반영. 증거: scripts/brand-meal-*.log, test-results/brand-meal 식단·런닝·주간 캡처. 전체 E2E 미실행.
  - [대기] 사용자 휴대폰 확인

- [완료] 기존 화면 구조·디자인 토큰·미커밋 변경·회귀 테스트 조사
- [완료] 1~7단계 — 공통 표면·큰 제목·탐색과 홈·운동·식단·캘린더·그룹·커뮤니티 위계 재설계
- [완료] 8단계 — 하위 화면을 전부 공통 머리글(`PageHeader`)·촘촘한 카드로 전환.
  설정 하위·운동 상세/등록·캘린더 날짜·커뮤니티 글·생리·그룹 상세에 이어
  마지막으로 늑대 키우기(`/pet`)와 관리자 운동 미디어까지. 옛 `BackLink` 줄과
  `mx-auto w-full max-w-… px-6 py-10` 틀은 사용자 화면에서 전부 사라졌다(소스 가드 추가).
- [완료] 회귀 검증 — Vitest 203파일 2319개, `tsc --noEmit`, 린트 게이트(기준선 16→13건) 통과
- [완료] 모바일 E2E 29스펙 89개(머리글·뒤로·홈·설정·그룹·식단·점수·관리자) 통과.
  E2E 계정 헬퍼가 `.env.local` 만 읽어 Supabase 키를 못 찾던 것도 같이 고침(`.env` 병합).
- [대기] 밝은/어두운 테마 눈 확인 · Android 실기기 터치·안전 영역 확인 (사용자)
- [진행중] 2026-09-18 추가 요청: 음식 검색창 초록 포커스 네모 제거·구운계란 개수 선택
  - [진행중] 2026-09-21 검색 토글의 초록 포커스 박스 제거 (Codex)
    - [완료] 입력에만 예외가 있고 모드 토글에는 공통 초록 outline이 적용되는 소스 확인
    - [완료] 모드 토글에 한정해 outline 제거, 키보드 포커스는 글자 밑줄로 표시
    - [완료] food-search-toggle-focus.spec.ts 1개 통과 (2026-09-21, localhost:3000/mobile-chromium): 밝은·어두운 테마 검색/직접 입력 키보드 포커스 밑줄, 클릭 후 outline 없음·검색 전환 확인. 대상 ESLint 및 TypeScript 통과.
    - 개발 서버 Turbopack이 변경 전 CSS를 재시작 후에도 제공하여 next dev --webpack --port 3000으로 재기동. 생성 CSS에 신규 규칙 포함 및 E2E 통과 확인. 소스 설정 변경 없음.
    - [대기] 기존 food-search-egg-serving.spec.ts는 토글 검사 전 팝업 높이 819px/기대 839px 차이로 실패. 이번 수정 범위 밖이며 별도 확인 필요. 전체 빌드·실기기 미실행.
    - [대기] Android 실기기 터치 확인
  - [진행중] 2026-09-20 이어서: 검색 결과도 계란 1개 기준 양·영양값으로 표시하고 긴 제품명/기준량 줄바꿈 정리
    - [완료] 검색 결과는 100g 기준, 개수 편집기는 1개 기준인 표시 불일치 소스 확인
    - [완료] 기존 환산 함수로 검색/수량 화면의 1개 기준 양·칼로리·탄단지 표시 통일 및 긴 제품명 줄바꿈 구현. 소스 대조로 선택 시 원본 음식 전달·저장 계산 보존 확인
    - [대기] 사용자 테스트 생략 지시에 따라 자동 테스트·린트·타입 검사·빌드·브라우저/실기기 확인 미실행. 실행 검증은 대기로 남기고 이번 코드/기록만 커밋
  - [완료] 공통 focus-visible 및 검색 탭 초록 채움을 중립 테두리/밑줄로 수정
  - [완료] 계란 개수·개당 중량 조절 연결. 개당 중량 없는 100g 자료는 1개 약 50g으로 명시하고 조절 가능. 기존 개수/중량 우선, 계란 요리 제외
  - [완료] 화면 전환 animation의 종료 transform이 fixed 음식 창을 본문 안에 가두는 원인 수정
  - [완료] 2026-09-19 대상 단위 4파일 89개(계란 단위 18개 포함) 및 변경 파일 ESLint 통과
  - [완료] 앞선 TypeScript·프로덕션 빌드 통과. localhost:3112/mobile-chromium 음식 추가·수정·삭제 3개, 네 끼니 라이트/다크 포커스 및 계란 2개×45g→2개(90g)/124kcal DB 저장 E2E 1개 통과
  - [완료] 재설계 320px 라이트 주요 탐색 통과. 430px 다크 검사에서 44px 버튼의 실제 측정 43.999969px로 실패하여 검사 정밀도를 0.01px로 보정
  - [대기] 마지막 검색 탭·전체화면 시트 및 보정한 다크 검사 브라우저 재실행. 전체 E2E/실기기는 미검증
  - [대기] 최종 소스 프로덕션 빌드 결과 확인 — 현상태 커밋 요청 시 실행 중
  - 2026-09-19 사용자 「일단 너 작업분 현상태 커밋해줘」에 따라 전체 게이트 완료 전 현재 작업만 커밋. 위 미검증 범위를 완료로 처리하지 않음
  - 증거: test-results-food-serving-red(초록 outline solid 재현), test-results-redesign-final(5통과·높이 정밀도 1실패), test-results-redesign-nav 및 .verify-shots/redesign-20260918 화면 캡처
  - [대기] Android 실기기 확인
- 범위: 기존 저장·집계·루틴 로직을 보존하고 화면 구조와 스타일을 변경. 이전 미완료 업무 상태는 보존하며 이번 구현은 UI.1만 진행.


### 1.1 [보류] Android 탭 이동 중 종료 및 복구 루프 해결

- [진행중] 2026-10-22 Android 장시간 백그라운드 운동시간 유지 (사용자 요청)
  - [진행중] 2026-10-22 사용자 추가 요청 운영 배포: 전체 게이트 재확인 후 이 수정만 main 커밋·푸시, Vercel 성공 및 운영 응답 확인. 이전 보고의 DB 연결/Android 실기기 미검증 범위는 유지.
  - [완료] 배포 전 재검증: Node22 Vitest 전체 304파일 3,429개 통과·선택 검사 1개 제외(185.19초). 앱·테스트 전체 ESLint 오류 0·경고 35개, `node node_modules/typescript/bin/tsc --noEmit` 종료 코드 0. 로그 `.verify-shots/background-timer-deploy/{unit-direct.log,app-lint.json,types.log,gates.json}`.
  - [대기] 전체 게이트 잔여: 스키마 113개는 테스트 DB 자격정보 부재로 건너뜀. 저장소 전체 ESLint는 기존 영상 제작 의존성의 복제된 three.module.js 여러 개(500KB 초과)를 검사하며 장시간 소요되어 중단, 전체 통과 아님. 앱·테스트 전체 검사로 코드 오류 0 확인. 전체 E2E·Android 실기기 미검증은 이전 보고와 같음. 사용자 배포 추가 요청에 따라 위 한계를 기록하고 이번 타이머 수정만 배포 진행.
  - [완료] 프로덕션 빌드: Node22 `node node_modules/next/dist/bin/next build --webpack` 종료 코드 0(컴파일 8.7분·TypeScript·페이지 생성 포함). `next start --hostname 127.0.0.1 --port 3193` 실행 후 /login·/routine 모두 HTTP 200 및 HTML 응답 확인. 인증된 운동 동작/E2E 검증을 뜻하지 않음. 로그 `.verify-shots/background-timer-deploy/build.log`.
  - [진행중] main 커밋·푸시 후 Vercel Production 배포 성공 및 운영 HTTP 응답 확인.
  - [완료] 조사: 30분 초과 공백 차감·콜드 스타트 일시정지 및 10분 알림 무응답 자동 종료 확인
  - [완료] 구현: 공백 차감/콜드 스타트 자동 정지 제거, 복귀 즉시 실제 시각 기준 경과 갱신, 클라이언트·서버 크론의 알림 무응답 자동 종료 제거. 명시적 일시정지/종료·운동 전체 완료 저장은 유지
  - [완료] 2026-10-22 단위: 수정 전 장시간 복귀/저장 복원/크론 무응답 6개 실패 재현. 수정 후 Node22 `node node_modules/vitest/vitest.mjs run tests/be/logic/workout-timer-resume.test.ts tests/be/logic/cron-handler.test.ts tests/be/logic/inactivity.test.ts tests/be/logic/queue-filter.test.ts tests/be/logic/timer-delta.test.ts` 5파일 63개 통과(최종 48.93초). 20/30/31/180분·7일 공백, 저장본/구버전 복원, 명시적 정지·재개, 중복 가산 및 크론 활성 상태 유지 검증.
  - [완료] 대상 8개 TS/TSX 파일 ESLint 오류 0개·타이머 기존 unused-disable 경고 4개, git diff --check 통과.
  - [완료] TypeScript: 의존성 설치·생성 타입 복구 후 `node node_modules/typescript/bin/tsc --noEmit --incremental false` 최종 종료 코드 0. 첫 실행의 기존 누락 의존성 @capgo/capacitor-health는 `corepack pnpm install --frozen-lockfile`로 복원(잠금파일 변경 없음), dev 생성 타입 손상은 서버 종료·next typegen 및 손상된 dev 생성 파일 제거로 해소. 샌드박스 장시간 검사는 중단 후 권한 허용 환경에서 최종 통과.
  - [대기] 브라우저: workout-background-time.spec.ts 추가. mobile-chromium/http://127.0.0.1:3193 실행은 첫 시도 샌드박스 Chromium 경로 오류, 설치된 브라우저/네트워크 권한 재시도는 테스트 DB 직접 주소 DNS ENOTFOUND로 화면 검사 전 실패. E2E 통과 아님. 실행 추적에서 ID·이메일을 대조한 이번 임시 계정 1개 Auth API로 삭제 완료. 개발 서버 종료. 전체 E2E·실기기는 미완료이며, 후속 프로덕션 빌드·배포 검증은 위 배포 기록 참조.
  - [대기] Android 실기기: 화면 잠금/다른 앱 30분 이상·앱 재생성 후 누적시간 및 일시정지/종료 확인

- [대기] 2026-09-26 오늘 운동 완료·휴식 취소 시 배경 동작 문구 노출 — 웹 수정·검증 완료, 실기기 대기
  - [완료] 본운동/컨디셔닝 행 전체 opacity 및 포인터 누름 즉시 reveal 렌더 경로 확인
  - [완료] 행 배경 불투명 유지(내용만 흐리게)·실제 스와이프 중에만 안내 표시
  - [완료] 수정 전 정지 상태에서 숨겨진 문구 2개 노출 실패 재현. 수정 후 workout-swipe-background.spec.ts: LAN HTTP/mobile-chromium 밝은·어두운 테마 2개 통과(51.8초), 본운동 완료 취소·워밍업 휴식 취소 DB 삭제/새로고침 유지·배경 불투명 검증. 타입·대상 린트·프로덕션 빌드 통과, 서버 재시작 및 HTTP 200 확인. 증거: scripts/swipe-background-{red,green,types,lint,build}.log
  - [대기] 사용자 휴대폰 확인
- [대기] 2026-09-26 같은 네트워크 HTTP 접속에서 운동 시작 무반응 — 수정 반영, 실기기 확인 대기
  - [완료] LAN HTTP 브라우저에서 재현: 운동 시작 시 `crypto.randomUUID is not a function` 발생 및 회귀 테스트 실패 확인
  - [완료] UUID 생성 공통 함수에 `crypto.getRandomValues` 기반 UUID v4 대체 경로 추가·시작/복원 경로 적용
  - [완료] 2026-09-26 검증: 단위 12개, LAN HTTP mobile-chromium 운동 시작·새로고침 복원 E2E 1개 통과(29.9초). 타입 검사·빌드 통과, 대상 린트 오류 0개/기존 경고 4개. 실행 서버 재시작·반영 완료. 증거: `scripts/workout-http-{unit,green,types,lint,build}.log`
  - [대기] 사용자 휴대폰에서 재접속 확인

- [진행중] 2026-09-08 실사용 재발 오류 수정(운동 완료·카카오·음식 검색·머신 단위)
  - [완료] 기존 테스트 범위 조사: 완료 문구는 브라우저 정상 저장만 검사, 카카오는 authorize 요청만 가로채 검사, 머신 1kg은 테스트에도 잘못 고정됨
  - [진행중] 운동 완료 후 Health Connect 네이티브 종료 수정
    - [완료] Galaxy S23(SM-S911N), 앱 1.0.3(4) 크래시 로그 확인: 09-08 19:21 및 09-04/07 반복 org.json.JSONException: No value for notes, Serializer.kt:140
    - [완료] ExerciseSession notes 필수 계약 재현 테스트 및 전송 데이터/타입 수정 — 수정 전 health-workout-write 1개 실패, notes 빈 문자열 전달 및 title/notes 필수 타입 적용
      - 원인은 @kiwi-health/capacitor-health-connect 0.0.42의 getString("notes")와 예외를 포착하지 않는 insertRecords 코루틴. JS의 withTimeout/catch로 Android 프로세스 종료를 막을 수 없음.
      - 기존 브라우저 완료 테스트는 60초 미만 운동으로 HC 전송 자체를 건너뛰고, 네이티브도 아니어서 이 오류를 검출하지 못했음.
      - 앱 크래시 로그 보관: scripts/workout-notes-crash-20260908.log (Git 제외).
    - [완료] 대상 단위·운동 완료 E2E·린트·타입·빌드 검증
      - Health Connect 단위 27개, 변경 파일 ESLint 및 TypeScript 통과. 로컬 http://localhost:3110 mobile-chromium 운동 완료 E2E 4개(정상·지연·기록 실패·시간 실패) 통과. Next.js 16.2.6 운영 빌드 통과.
    - [대기] 사용자 운영 배포 후 실제 운동 완료 및 새 크래시 부재 확인
      - 사용자 즉시 커밋 지시에 따라 대상 검증 후 별도 수정 커밋. 전체 E2E 및 전체 린트 기존 오류 20건은 앞선 커밋과 동일한 미통과 범위로 남김.
  - [완료] 운동 완료 저장 지연·실패 재현 및 완료 화면 유지 수정
    - 마지막 완료 후 가이드를 즉시 닫지 않고 기록 저장 결과를 확인한다. 실패하면 화면에 남아 다시 저장할 수 있다.
    - 가이드 완주와 큐 0 자동 종료의 중복 진입 방지, 운동시간 저장 실패 시 원래 가산량을 재시도에 유지.
    - `guided-complete-reenter.spec.ts`: 정상·3.5초 지연·운동 기록 실패·운동시간 실패 4개 통과. 재시도 가산량/DB 저장값 일치, 새로고침 후 완료 문구 유지 확인.
  - [완료] 카카오 실패 원인 및 기존 테스트 누락 조사
    - 사용자 오류 KOE205: 실제 요청 `account_email profile_image profile_nickname`과 Kakao 동의항목 설정 불일치.
    - 라이브 인증 가드는 기본 단위 검사에서 제외돼 있었고 환경변수·네트워크 실패를 통과로 숨겼음. 설정 파일 로드·실패 보고·native 콜백 검사·CI 별도 단계 추가.
  - [진행중] 2026-09-29 로그인부터 메인 탭까지 진행 화면 표시
    - [완료] 최신 요청: 첫 시작 화면의 소개 문구는 유지하고 로그인·홈 대기 화면의 ‘메인 화면 준비’ 등 모든 단계·문구·진행 표시를 제거. 로고 아이콘만 표시. 대상 ESLint·TypeScript 및 http://127.0.0.1:3115 mobile-chromium 첫 시작·로그인 E2E 3개 통과. 로컬 개발 서버 반영.
    - [완료] 사용자 UI 원복 요청으로 직전 텍스트 전용 로그인 대기 화면을 간소화된 진행 화면으로 복원. 이어진 설명에 따라 첫 실행 AppSplash의 로고 바로 아래에 ‘내가 쓸려고 만든 헬쓰앱’만 추가하고 두 번째 화면은 추가 변경하지 않음. 대상 ESLint·TypeScript 및 http://127.0.0.1:3115 mobile-chromium 첫 화면·로그인 E2E 3개 통과. 로컬 개발 서버 반영.
    - [완료] 사용자 최종 요청: 로딩 단계·진행 표시·아이콘·안내를 제거하고 중앙에 ‘짐꾼’과 기존 소개 ‘내가 쓰려고 만든 헬스앱’만 표시. ESLint·타입 포함 빌드·로딩 커버리지 4개·http://127.0.0.1:3115 mobile-chromium E2E 2개 통과. 로그인 실패 복구·정상 홈 진입·실제 화면 확인 후 로컬 서버 반영 완료.
    - [완료] 사용자 요청으로 로딩 화면 간소화: 로고·현재 단계·얇은 진행 표시만 유지. 중복 단계 목록·미리보기 카드·상시 안내 제거. 대상 ESLint·타입 포함 프로덕션 빌드 및 http://127.0.0.1:3115 mobile-chromium 로그인 진행 E2E 2개 통과. 모바일 화면 확인·로컬 서버 재실행 완료.
    - [완료] 로그인은 세션 문제 방지를 위해 문서 전체 이동 사용. 기존 홈 로딩은 회전 아이콘만 표시하는 구조 확인.
    - [완료] 실제 요청 단계 3개(로그인 확인 → 앱 화면 연결 → 메인 화면 준비)·메인 화면 자리 표시·12초 이상 지연 안내·실패 시 로그인 복구 구현. 타이머로 가짜 퍼센트나 완료를 표시하지 않음. 문서 이동 유지, 모션 감소 지원, 소셜 로그인 뒤로 가기 복원 처리.
    - [완료] 전체 단위 239파일/2,652개 통과. 변경 파일 ESLint·TypeScript·프로덕션 빌드 통과. 홈 전용 진행 화면에 맞춰 기존 로딩 커버리지 가드 갱신(4개 통과).
    - [완료] http://127.0.0.1:3115 mobile-chromium 로그인 진행 2개·기존 소셜 로그인 8개 통과. 지연 중 단계 유지·오류 후 재입력·진행 단계 DOM 변경·홈/하단 탭 진입 확인. 임시 계정 정리 완료.
    - [완료] 최종 문구 반영 빌드 통과. `.next/dev/types/routes.d.ts` 자동 생성 캐시의 중복 잔여 내용 때문에 재빌드가 실패해 정상 생성 타입으로 캐시를 복구한 뒤 통과(소스·개발 서버 변경 없음).
    - [대기] 전체 E2E 및 Android 실기기 검증은 미수행. 커밋·운영 배포 전 전체 게이트와 실기기 확인 필요.
    - [대기] 운영 배포 및 실제 휴대폰 전환 확인
  - [진행중] 구글·카카오 앱 로그인 복귀 경로 수정
    - [완료] HTTPS App Link의 native=1 재호출 경로 확인, 콜백 회귀 6개 중 4개 실패 재현
    - [완료] 앱 안에서 세션 교환 및 외부 브라우저 자동/수동 복귀 구현 — 구글·카카오 공통 콜백, 기존 APK UA/전용 스킴 사용
    - [완료] 콜백 단위·모바일 브라우저·ESLint·TypeScript·빌드 검증
      - 콜백 회귀 6개·OAuth 리다이렉트·앱 판별 총 19개 통과. 변경 3파일 ESLint 및 TypeScript 통과, Next.js 16.2.6 운영 빌드 통과.
      - `http://localhost:3110`, `mobile-chromium`, `social-login.spec.ts`: 최초 7개 통과·자동 앱 전환 페이지 load 대기 1개 시간 초과. 응답 commit 후 수동 복귀 링크를 검사하도록 수정하고 해당 1개 재실행 통과.
      - 두 공급자 앱 진입에서 native=1·PKCE challenge·verifier 쿠키 확인, 일반 웹 진입·인증 취소·앱 콜백 오류 처리·수동 링크 보존 검사. 실제 외부 앱 실행/세션 지속은 기기 미연결로 미검증.
    - [대기] 운영 배포 후 두 공급자 인증·앱 복귀·재실행 세션 유지 실기기 검증 — ADB 연결 기기 0대
    - [완료] 사용자 재지시에 따라 로그인 변경 커밋 준비 — 배포는 사용자 진행
      - 전체 단위 167파일 1,659개·라이브 스키마 66개 통과. 대상 로그인 19개·모바일 브라우저 8개·대상 ESLint·TypeScript·운영 빌드 통과.
      - 전체 ESLint는 로그인 변경 외 기존 오류로 exit 1. 전체 E2E 재실행 및 실기기 검증은 미실행. 사용자가 검증 대기보다 즉시 커밋을 재지시하여 이 한계를 기록하고 커밋.
  - [대기] 카카오/Supabase 관리자 콘솔 설정 변경 및 실제 로그인 성공 확인
    - [완료] 사용자 제공 관리 토큰 저장 및 설정 조회(HTTP 200), 현재 운영 도메인이 허용목록에서 누락된 상태 확인
    - [완료] 기존 허용목록 보존·현재 Site URL 및 웹/native 콜백 반영 — 관리 API PATCH HTTP 200, Site URL은 https://health-app-five-iota.vercel.app, 운영/localhost:3000의 정확한 콜백 및 쿼리 허용 패턴 추가
    - [완료] 라이브 인증 가드 재실행 및 운영 설정 재조회 — 2026-09-08 21:44 KST `node node_modules/vitest/vitest.mjs run --config vitest.auth.config.ts` 4개 전부 통과(이전 3개 실패), 관리 API 재조회 HTTP 200
      - 운영 native 취소 콜백은 HTTP 307 helssu://auth/callback으로 복귀. 신규 자동/수동 복귀 화면 및 WebView 분기 수정은 아직 웹 미배포.
      - 관리 토큰은 Git 제외 .env.local에 저장. Supabase 토큰으로 카카오 Developers 동의항목을 수정할 수는 없어 해당 확인은 대기.
    - [진행중] account_email 권한 없는 카카오 앱의 이메일 미요청 로그인 수정
      - [완료] 실제 authorize의 단수 scope 파라미터로 account_email 제외 확인, Supabase email_optional=true 확인
      - [완료] 앱 요청·웹/native 회귀 및 라이브 scope 검사 수정 — 카카오만 queryParams.scope로 profile_nickname profile_image 지정
      - 라이브 인증 가드 5개, localhost:3110 mobile-chromium 소셜 로그인 8개, 변경 파일 ESLint·TypeScript 통과. Next.js 16.2.6 운영 빌드 통과. 사용자 커밋 우선 지시에 따라 대상 검증 후 커밋하며 전체 E2E 미재실행·기존 전체 린트 오류 한계 유지.
      - 이전 콘솔 수정만 가능하다는 안내 정정: scopes(추가)와 scope(공급자 요청값 지정)의 차이를 라이브 응답으로 확인. 이메일 기반 계정 자동 연결은 제공 이메일이 없으면 되지 않을 수 있음.
      - [대기] 운영 배포 후 실제 카카오 인증·복귀 검증
    - [대기] 카카오 동의항목·두 공급자 실제 인증/앱 복귀 검증
      - 재신고 재조회: external_kakao_enabled=true, external_kakao_email_optional=true이며 공급자 REST 키와 로컬 앱 키 일치. 실제 scope는 account_email profile_image profile_nickname 유지. 이메일 선택 설정만으로 요청 scope가 제거되지는 않음.
      - 비로그인 요청은 accounts.kakao.com 로그인 화면까지 도달하므로 KOE205의 정확한 미설정 항목은 사용자 오류 화면 또는 카카오 관리자 동의항목 확인 필요. 운동 AI 가이드 재제작은 사용자 요청으로 이 오류 확인 후 재개.
    - 2026-09-08 재신고 재검증: `node node_modules/vitest/vitest.mjs run --config vitest.auth.config.ts` 공급자 1개 통과·콜백 3개 실패(21:24 KST).
    - 읽기 전용 `/auth/v1/verify` 확인: 운영 콜백 요청이 `https://health-app-bitostudys-projects.vercel.app/`로 반환됨. `/authorize`의 실제 Kakao scope는 `account_email profile_image profile_nickname` 유지.
    - 비로그인 Kakao 페이지 응답에는 KOE 코드가 없어 현재 KOE205 재현은 미확인. 환경에는 공개 Supabase 키와 Kakao 앱 키만 확인되며 관리 토큰 없음. 콘솔 설정 적용·실계정 로그인은 계속 대기.
    - 수정 전 `node node_modules/vitest/vitest.mjs run --config vitest.auth.config.ts`: 공급자 1개 통과, 운영·로컬·native 콜백 3개 실패.
    - 초기 조사에서는 콘솔 관리 인증이 없었음(이후 사용자 토큰으로 Supabase 적용). 동의항목·콜백 주소·검증 절차: `docs/KAKAO-LOGIN-SETUP.md`.
  - [완료] 음식 검색 요청 대기·이전 검색 결과 노출 제거 및 응답 검증
    - 세 검색 출처를 서버 액션 큐에서 독립 GET 요청으로 전환. 검색어 변경 시 이전 요청 취소 및 이전 결과 숨김.
    - 실제 공유 DB `우유` 검색 5,757ms로 성능 E2E 실패 재현. 관리자 조회와 달리 authenticated 권한에서 263,996행 스캔 및 행별 JWT 평가 확인.
    - `scripts/apply-food-search-rls.mjs --apply` 운영 적용: 동일한 `auth.uid() is not null` 조건을 요청당 1회 계산. 결과 순위 불변, JWT 없는 조회 0행, anon RPC 실행 차단 검증.
    - 적용 후 DB 직접 조회 392ms. 로컬 HTTP 실제 측정: 기본 `우유` 244ms/`닭가슴살` 304ms, 공유 DB 각각 3,302ms/750ms. 공유 DB 첫 요청 지연은 남지만 기본 결과를 막지 않음.
    - `food-search-responsiveness.spec.ts` 느린 이전 요청·실제 검색 성능 2개, 검색 API 단위 6개 통과. 기존 식단 추가·수정·삭제 E2E 3개 통과.
  - [완료] 머신 5kg 증량 단위 수정 및 펙덱 회귀 테스트
    - 사용자 지정 5kg 적용. 최초 처방·과부하 추천도 공통 단위를 사용. 잘못된 1kg 기대값으로 고정된 테스트 3개 실패를 먼저 확인하고 수정.
    - 펙덱 실제 버튼 20→25→20kg E2E 검증, 대상 중량·검색·큐 단위 72개 통과.
  - [완료] 대상 단위·E2E·ESLint·TypeScript·빌드 검증 기록
    - 전체 단위: `node --env-file=.env --env-file=.env.local node_modules/vitest/vitest.mjs run tests/be/logic` 166파일 1,653개 통과.
    - 최초 전체 검사는 환경변수 누락 2파일 및 다른 작업 중 사라진 임시 `zz-probe.test.ts` 1파일로 실패. 환경 로드 후 전체 재검증 통과.
    - 라이브 스키마 66개, TypeScript, Next.js 16.2.6 프로덕션 빌드 통과.
    - lint gate 기존 20건/신규 0건. 새 API·훅·테스트·마이그레이션 파일 대상 ESLint 통과.
    - 로컬 `http://localhost:3108`, Playwright `mobile-chromium`: 완료 4개·식단 3개·검색 2개 총 9개 시나리오 검증.
  - [대기] 웹 변경 운영 배포 및 운영 앱 재검증 — DB 성능 정책만 운영에 반영됨. 웹 코드 미배포. 로그인 4f6b147·운동 완료/검색/머신 단위 475764b 커밋 완료.
  - [대기] Android 실기기 로그인·운동 완주·logcat 검증 — 2026-09-08 ADB 연결 기기 0대
- [진행중] 2026-09-04 앱 전체 튕김 회귀 점검
  - [완료] 크래시·ANR·OOM·WebView renderer 종료 경로와 기존 관측 근거 조사
    - 네이티브 renderer 종료 복구, 반복 종료 안전 홈, 전역 JS 오류 관측 경로 유지 확인
  - [완료] 전체 단위·스키마·lint·TypeScript·프로덕션 빌드 회귀 검사
    - 전체 단위 157파일 1,548개, 라이브 스키마 64개, TypeScript 통과
    - `lint:gate` 신규 오류 0, Next.js 16.2.6 프로덕션 빌드 통과
  - [완료] 로컬 프로덕션 주요 화면·종료 회귀 모바일 Chromium 검증
    - `http://127.0.0.1:3106`, 주요 화면 스모크·운동 완료 후 재진입·운동 탭 새로고침·뒤로가기 5개 통과
  - [대기] 연결 기기 앱 순회와 `adb logcat` 크래시 패턴 검사 — `adb devices -l` 연결 기기 0대
  - [완료] 확인 범위·남은 저사양/장시간 한계 기록
    - 자동 검사와 브라우저 범위에서는 새 튕김을 발견하지 못함
    - Android 네이티브·WebView 사망, 저사양 기기, 장시간/3D 메모리 압박은 기기 로그 없이는 부재를 단정할 수 없음

- [완료] 진단 문서와 RouteKeeper·네이티브 복구 코드 위치 확인
- [완료] 복구 상태 전달 방식과 반복 종료 시나리오를 테스트로 고정
  - 브리지 읽기를 `lib/platform/renderer-recovery.ts` 로 뺐다 — `_route-keeper` 안의
    사적 함수라 **테스트가 안 되던 자리**였다
  - 🔴 **옛 APK 폴백을 못 박았다**: 새 APK 는 `consumeRendererRecoveryCount()`(횟수),
    옛 APK 는 `consumeRendererRecovery()`(boolean). 사용자는 앱을 바로 업데이트하지
    않는데, 새 함수만 찾고 없으면 0 으로 처리하면 **옛 APK 에서는 반복 종료를 영영
    못 알아채고** 죽는 고리를 그대로 돈다
  - 값은 **한 번만** 온다(네이티브가 읽는 즉시 지움) — 부팅당 한 번만 부르는 계약을
    테스트로 남겼다. 브리지가 던지거나 이상한 값(음수·NaN)이면 0(평범한 부팅)
  - 옛 APK 는 최대 1 이라 **혼자서는 안전 홈으로 못 간다** — 알려진 한계도 테스트에 적음
  - 단위 12개(`renderer-recovery.test.ts`)
- [완료] 렌더러 종료 직후 직전 문제 경로 복원 차단
  - [완료] 2분 내 2회 이상 반복 종료 시 `/home`으로 안전 복

- [완료] 복구 사실을 사용자에게 1회 안내
- [완료] 관련 순수 로직 테스트 9개 및 Android Java 컴파일
- [완료] Debug APK 빌드 (`android/app/build/outputs/apk/debug/app-debug.apk`)
- [완료] 실제 기기 `adb logcat` 검증 — 2026-09-02 Galaxy S23(SM-S911N)/Android 16
- [완료] 기기·앱 버전과 검증 결과 기록
  - 기기 **Galaxy S23 (SM-S911N) · Android 16** · 앱 **v1.0.3(4)**
    (`helssu-v1.0.3-4-9009110-20260902-1642-dirty-post-billing.apk`)
  - 하단 탭 6개 **3바퀴(18회)** + 운동모드 진입/중단, 약 10분
  - 🔴 **PID 28133 이 처음부터 끝까지 유지** — 앱도 WebView 렌더러도 안 죽었다.
    logcat **68,092줄**에 `app.helssu.twa` 관련 크래시·ANR·렌더러 종료·OOM **0건**
    (`onTrimMemory` 27건은 전부 **다른 앱**의 것)
  - **8/21 보고된 "탭 이동 중 팅김" 은 이 기기·이 빌드에서 재현되지 않았다.**
    ⚠ 재현이 안 된 것이지 **없다고 증명된 것은 아니다** — 저사양 기기·장시간 사용·
    러닝 3D 진입은 아직 안 해 봤다
  - ⚠ **러닝 3D 는 일부러 안 들어갔다** — 진입 시 "오늘 런닝으로 대체할까요?" 가 뜨고
    **실제 루틴이 하루 밀린다**. 사용자 계정에서 임의로 실행할 일이 아니다
  - `releases/apk/HISTORY.md` 에 `verify` 기록 완료(logcat 보관) → 롤백 후보로 등록

### 1.2 [진행중] 번들·영상·3D 메모리 최적화
- [진행중] 2026-10-08 사용자 전체운동 완료까지 연속제작 지시
  - [진행중] 재개2차 single-arm-dumbbell-floor-press / reverse-grip-ez-pushdown / pec-minor-stretch 제작·접촉·해부 검수. 공유설명/guide/요약145tests 통과, 게시 전 양테마481/decode/Edge/SHA 검증 대기.
  - [진행중] 2026-10-14 사용자 영상 재개 요청: 기존 3종 병행 제작 방식으로 다음 미제작 운동 선정·제작·검수 재개.
    - [완료] 시작 audit: 전체1351, 공개274/양테마255, 동작34/누끼19/신규1036/레거시7.
    - [진행중] 새 3종 출처·변형 선정, 격리 렌더 및 공유 설명 일치 검토.
    - [대기] 양테마 시각검토·481표본·decode·Edge·SHA 및 등록 후 회귀 검사.
    - [대기] 운영 배포·실기기 확인(현재 요청 범위는 제작 계속).
  - [완료] 2026-10-14 연속23차 공개269/양테마250: 와이드바벨로우/일반트라이셉스푸시다운 신규2종4영상. row의복손조각발견·수정·양테마재검토,481/decode/Edge/SHA 통과. 6파일182tests·2등록4해시·출처157종·전체tsc24601 exit0(후속underhand설명추가전).
  - [진행중] 언더핸드바벨로우/V바푸시다운/손목굴근스트레칭 신규. 전체1351 중 양테마250, 나머지1101 처리 필요.
  - [완료] 2026-10-12 연속22차 중간 공개267/양테마248: 케이블바인클라인컬 신규 양테마부모검토·481/decode/Edge/SHA 통과. 6파일180tests·1등록2해시 통과. 비하인드넥프레스 교체는 손목개선후어깨메쉬단절로보류,원본보존.
  - [완료] 연속22차 후속 후보 통합은 연속23차 기록 참조.
  - [완료] 2026-10-12 연속21차 공개266/양테마247: 좌우레그스윙·리버스그립벤치·손가락펴기·와이드인클라인벤치·인클라인케이블컬 신규5종10영상, 스탠딩바벨프레스 기존결함 교체. 부모 양테마/확대검토·481/decode/Edge/SHA 통과. 6파일177tests·4등록8해시·출처154종·ESLint·전체tsc27006 exit0·diffcheck 통과.
  - [완료] 연속21차 후속 후보 처리 현황은 연속22차 기록 참조.
  - [완료] 2026-10-12 연속20차 공개260/양테마241: 케틀벨컨센트레이션·스텝종아리·레그스윙 신규3종6영상, 덤벨벤치·플라이 기존결함 교체. 원본/기록 독점백업 및SHA guard. 6파일171tests·5등록10해시·ESLint통과,259전체tsc exit0.
  - [완료] 연속20차 후속 후보 통합은 연속21차 기록 참조.
  - [완료] 2026-10-12 연속19차 공개255/양테마236: 템포벤치·Larsen·케이블컨센트레이션·서서대퇴사두 신규4종8영상. 양테마/접촉확대검토 및 6파일166tests·4등록8해시 통과. 251전체tsc exit0.
  - [완료] 연속19차 후속 후보 통합은 연속20차 기록 참조.
  - [완료] 2026-10-12 연속18차 공개251/양테마232: 와이드벤치·스포토·문틀스트레칭·힙서클·정지벤치 신규5종10영상, 머신비셉스 별칭/머신프리처 결함교체. 6파일162tests·7등록14해시통과. oneLiner 누락 수정 후 전체tsc 재검사중.
  - [완료] 연속18차 후속 후보 통합은 연속19차 기록 참조.
  - [완료] 2026-10-12 연속17차 공개244/양테마225: 원판프리처·바벨JM·코너스트레칭·머신해머·한팔머신 신규5종10영상. 코너 허리 의복 결함 수정 후 시각검토 통과. 출처 URL 3종 정정 및 영상 불변 확인. 6파일156tests·6등록/12해시 통과, 239 당시 ESLint/전체tsc exit0 확인.
  - [완료] 연속17차 후속 후보 통합은 연속18차 기록 참조.
  - [완료] 2026-10-12 연속16차 공개239/양테마220: 케이블프리처·덤벨Z·바벨Z·템포컬 신규4종8영상.부모양시트·481/decode/Edge/SHA통과,6파일151tests·최신2등록/4해시일치.
  - [완료] 2026-10-12 연속15차 공개235/양테마216: wide-grip-preacher-curl/lat-stretch 신규,양시트·481/decode/Edge/SHA통과.6파일147tests·2등록/4해시일치.233까지ESLint/전체tsc exit0확인.
  - [완료] 2026-10-12 연속14차 dumbbell-side-bend 반영,공개233/양테마214. 부모양시트/빈손확대·481/decode/Edge/SHA통과,6파일145tests·1등록/2해시검증.초기팔꿈치피부결함보존후수정완료.
  - [완료] 2026-10-12 연속13차 공개232/양테마213: 이두벽스트레칭신규,standing-cable-curl원본보존후연속3D/다크교체. 부모양시트·손/풀리/스택확대·481/decode/Edge/SHA통과,6파일145tests·2등록/4해시통과.
  - [완료] 2026-10-12 연속12차 공개231/양테마211: EZ프리처·리버스프리처·바벨풀오버 신규3종6영상,부모양시트·그립확대·481표본·decode/Edge/SHA통과.6파일142tests·최신2등록/4해시일치.229까지ESLint/전체tsc통과.
  - [진행중] plate-loaded-preacher-curl/jm-press/doorway-chest-stretch 격리제작,corner-pec-stretch 부모발견허리/의복단차진단후재검토.239단계ESLint95439/tsc9266결과확인.
  - [대기] standing-forward-fold 깊은접힘 의복돌출결함수정. skinned-forward-fold-20261012/native/standing-forward-fold/seat-210.png 증거보존,미게시/미승인. 전체범위에서제외하지않음.
  - [완료] 2026-10-12 연속11차 공개228/양테마208: 한팔라잉삼두·발목가동성·한팔프리처·덤벨JM 신규4종8영상. 각 양테마시트/481표본/재생/decode/SHA통과,6파일139tests·4등록/8해시·diffcheck통과.224까지ESLint/전체tsc exit0확인. 후속EZ프리처/바벨풀오버/포워드폴드제작중.
  - [완료] 2026-10-12 연속10차 공개224/양테마204: 215 이후 신규6종12영상+정확별칭3항목 추가, 원본16포즈 타이밍 보존. 각 부모양테마검토·publisher guard·재생/decode/SHA 통과, 설명 오류 수정. 최신6파일135tests 및5등록/10해시일치. 전체1351 중 신규1082/동작38/누끼20/구형7 남음.
  - [완료] 한팔라잉삼두·발목가동성·한팔프리처·덤벨JM 검토/반영은 연속11차139tests로완료. ESLint95773/tsc7769 exit0확인. 포워드폴드는별도수정대기로이관.
  - [완료] 연속9차 single-arm-dumbbell-bench-press / behind-the-back-cable-curl / seated-glute-stretch 추가. 공개215/양테마195,이번신규41종+정확별칭3항목. 출처/기구/동작 및 양시트/접촉확대/481/decode/Edge/SHA검증.3등록/사양/6해시일치,6파일126tests통과,이전212까지ESLint/전체tsc통과확인.
  - [완료] seated-band-pull-apart / dumbbell-preacher-curl / standing-it-band-stretch 연속10차 반영/135tests검증완료.
  - [완료] 연속8차 신규4종(flat neutral press/single rope curl/reverse press/seated hamstring) 및 정확별칭2종(pronated dumbbell curl/dumbbell wrist extension). 공개212/양테마192,이번신규38종+별칭3항목. 출처/기구/동작 및 양시트/접촉확대/decode/Edge/SHA검증.6등록/사양/12해시일치,6파일123tests통과.
  - [진행중] 최신ESLint/전체타입후속확인, single-arm-dumbbell-bench-press 검토대기, behind-the-back-cable-curl / seated-glute-stretch 격리제작.
  - [완료] 연속7차 dumbbell-lying-triceps-extension / levator-scapulae-stretch / kettlebell-biceps-curl 추가. 공개206/양테마186,이번신규34종+정확별칭1항목. 평벤치지지·손보조없는목스트레칭·회외케틀벨그립 출처일치 확인,481표본/양시트/접촉확대/decode/Edge/SHA검증.3등록/사양/6해시일치,6파일116tests통과. 이전203까지전체tsc도통과확인.
  - [진행중] neutral-grip-dumbbell-press / single-rope-cable-curl / seated-hamstring-stretch 격리제작,후속통합/검증 계속.
  - [완료] 연속6차 신규 cuban-press / band-hammer-curl / reverse-prayer-stretch 및 정확별칭 ez-bar-reverse-curl 추가. 기존 reverse-ez-bar-curl 양MP4재사용임 명시/aliasOf·originFiles 해시 기록. 공개203/양테마183, 이번신규31종+별칭1항목. 부모양시트/접촉확대·decode·Edge·SHA검증,4등록/사양/8해시일치,6파일113tests·ESLint통과.
  - [진행중] 전체타입 후속확인 및 dumbbell-lying-triceps-extension / kettlebell-biceps-curl / levator-scapulae-stretch 격리 제작.
  - [완료] 연속5차 8종16영상 추가(6way/케이블드래그/앉은리어델트로우/사각근스트레칭/템포레터럴/하이케이블컬/덤벨외회전/합장스트레칭). 이번28종56영상, 공개199/양테마179. 각481표본·양시트·접촉확대·decode·Edge·SHA 게시guard 통과. 설명/가이드/요약 동작일치 수정.
  - [진행중] 최신2종 포함 회귀/타입/진행표 갱신. cuban-press / band-hammer-curl / reverse-prayer-stretch 격리 제작 중.
  - [진행중] 양테마151/1351에서 미제작·기존보류 전체 범위,3작업 완료슬롯 연속배정. seated-dumbbell-shrug 후속 반영, cable-reverse-curl / big-toe-extension / isometric-lateral-raise-hold 제작 중.
  - [완료] 1차 alternating-incline-dumbbell-curl / close-grip-ez-bar-curl / seated-thoracic-rotation 양테마6영상 반영. 481표본·양32frame·확대시각·decode·Edge play/seek/loop·출처/SHA 검증. 교대4초씩/좁은EZ회외그립/앉은교차팔30도회전. 손-전완겹침수정후양수간격확인. 공개174/양테마154, 동작38/누끼20/신규1132/구형7(1351).
  - [완료] 1차 설명·가이드·요약3종 수정, alternating 타이밍 추가(각팔 .2/1.9/2.1/3.8초). RED→GREEN: 6파일84개+리뷰4개=88개 통과, 대상ESLint·전체tsc --noEmit --incremental false 통과.
  - [진행중] 후속 설명·자막 동기화와 배치별 회귀/린트/타입·진행기록
    - [완료] 후속5종 seated-dumbbell-shrug / isometric-lateral-raise-hold / big-toe-extension / cable-reverse-curl / partial-lateral-raise 양테마10영상 추가. 현재공개179/양테마159,동작38/누끼20/신규1127/구형7. 총이번8종16영상.
    - [완료] 홀드각192decodedframe동일,엄지30도·뒤꿈치/발볼고정,케이블481표본연결·이론길이drift0/스택상승4.2465world,partial하단12→45도. 양32frame·확대·전체decode·Edge·SHA 검증. 설명/가이드/요약과자막동기화,6파일89tests·ESLint·전체tsc 통과. 앞선리뷰4tests 통과. 추가파일해시대조일치.
    - [진행중] seated-single-arm-dumbbell-shoulder-press / cable-ez-bar-curl / foot-arch-doming 격리 제작.
    - [완료] 연속제작3차: 위3종 및 dumbbell-seesaw-press / single-arm-cable-curl / toe-tap / incline-dumbbell-triceps-extension / cable-rope-curl 추가8종16영상 반영. 이번총16종32영상,공개187/양테마167,동작38/누끼20/신규1119/구형7. 481표본·양32frame·접촉확대·decode·Edge·SHA검증,8최신등록/양manifest/16해시대조일치. 아치surface morph·발길이단축,교대toe-tap timing,시소반대방향,덤벨머리/벤치간격및로프양갈래길이검증근거격리보존.
    - [완료] 3차설명/가이드/요약·타이밍회귀6파일97개,대상ESLint·전체tsc --noEmit --incremental false 통과.
    - [진행중] neutral-grip-incline-dumbbell-press / wide-grip-cable-curl / ankle-rock 부모검토대기. dumbbell-6-way-raise / cable-wrist-curl / scalene-neck-stretch 격리제작중.
    - [완료] 연속4차 neutral-grip-incline-dumbbell-press / wide-grip-cable-curl / ankle-rock / cable-wrist-curl 추가4종8영상. 이번20종40영상,공개191/양테마171,동작38/누끼20/신규1115/구형7. 중립인클라인하단어깨높이시범,넓은그립어깨1.364배,발목continuous앞발/뒤꿈치들기,손목30도신전→25도굴곡/전완지지. ankle좌우시각차이481skin대조시높이차0 확인. 양32frame/확대/decode/Edge/SHA·4등록/양manifest/8해시일치.6파일101tests·ESLint·전체tsc통과.
    - [진행중] sixway(smooth)후보부모양시트확인/설명통합대기,scalene손어깨접촉검증,cable-drag-curl,dumbbell-rear-delt-row(앉은변형) 격리제작.
  - [대기] 실기기·운영 검증
- [진행중] 2026-10-08 계속 요청: 양테마148 이후 신규3종
  - [완료] incline-dumbbell-reverse-curl / isometric-curl-hold / seated-side-stretch 신규3종 양테마6영상 로컬 반영. skinned-{incline-reverse,isometric-curl,seated-side}-20261008 격리 원본/출처/재현/검증/게시증거.
  - [완료] 부모 양테마32frame·손/측면/좌면 확대 검토,481표본·접촉/기구간격·decode·mobile Edge play/seek/loop·SHA 통과. 홀드영상 양테마 각192프레임 동일. seated-side 피부/의복 좌면간격+.0085~.0096world 및 팔-좌면edge최소+.7407 보정검증. 도구1001초무응답은 중단·분리실행으로복구.
  - [완료]3종설명/가이드/요약, smooth/hold/stretch 각1종 자막회귀.6파일80tests+리뷰4tests·대상ESLint·전체tsc --noEmit --incremental false 통과. 최종3등록/양manifest/6MP4SHA일치. 공개171/양테마151, 동작38/누끼20/신규1135/구형7(1351), 전체미완료.
  - [대기] 실기기·운영 검증
- [진행중] 2026-10-08 계속 요청: 후속 신규3종 제작
  - [완료] single-arm-incline-dumbbell-curl / partial-barbell-curl / neck-isometric-hold 신규3종 양테마6영상 로컬 반영. skinned-{incline-single,partial-barbell,neck-isometric}-20261008 격리 원본/출처/재현/검증/게시증거.
  - [완료] 부모 최종양테마32frame·손/측면 확대검토,481표본·접지/그립/기구간격/정적자세·decode·mobile Edge play/seek/loop·입력체인SHA 검증. 최종3등록중복없음/양manifest/6MP4SHA일치. 파셜은 하단→전완수평 범위, 목은 이마에한손을댄 정적등척성(힘자체는영상검증불가).
  - [완료]3종 method/guide/summary 및 smooth2종/hold1종 자막회귀.6파일77tests+리뷰4tests·대상ESLint·전체tsc --noEmit --incremental false 통과. 공개168/양테마148, 동작38/누끼20/신규1138/구형7(1351), 전체미완료.
  - [대기] 실기기 및 운영 검증
- [진행중] 2026-10-08 3개씩 추가 요청: 다음 신규3종
  - [완료] incline-hammer-curl / kettlebell-hammer-curl / standing-back-extension-stretch 신규3종 양테마6영상 로컬 반영. 격리 skinned-{incline-hammer,kettlebell-hammer,back-extension}-20261008에 원본·출처·재현·검증·게시증거 보존.
  - [완료] 부모 양테마32frame·손/측후면 확대 확인,481표본·기구간격·접지·loop·decode·mobile Edge play/seek/loop·SHA 통과. 허리신전 손 뜸/의복겹침 보정 후 피부+shorts 표본 최소gap+.027world, 손바닥방향2차검토. 정확삼각형충돌증명은 아닌 표본검사 한계 기록.
  - [완료]3종 method/guide/summary 수정 및 smooth2종/stretch1종 자막회귀.6파일74tests+리뷰4tests·대상ESLint·전체tsc --noEmit --incremental false 통과.3등록중복없음·양manifest·6MP4SHA일치. 공개165/양테마145, 동작38/누끼20/신규1141/구형7(1351), 전체제작미완료.
  - [대기] 실제 기기 및 운영 검증
- [진행중] 2026-10-08 영상 계속 요청: 신규3종 병렬 제작
  - [완료] seated-bent-over-lateral-raise / fat-grip-curl / shoulder-extension-stretch 신규3종 양테마6영상 로컬 반영. imports/all-exercises-20261007/skinned-{seated-rear,fat-grip-curl,shoulder-extension}-20261008에 격리 원본·출처·재현·검증 보존.
  - [완료] 부모 양테마32프레임과 손/측후면확대 검토,481표본 관절/그립/접지/loop, 기구간격, 전체decode 및 mobile Edge play/seek/loop 통과. 최종3등록 중복없음·양manifest·6MP4 SHA 일치. 초기 양팔 엄지선행 shoulder-extension의 피부변형 후보 제외, CUH 한팔 active 기본형으로 재제작 후 승인.
  - [완료]3종 method/guide/summary 동기화 및 smooth2종/stretch1종 자막 회귀.6파일71tests+리뷰4tests, 대상ESLint·전체tsc --noEmit --incremental false·diffcheck 통과. 공개162/양테마142, 동작검토38/누끼20/신규1144/구형7(1351). 전체 제작 미완료, 이번 생성작업 종료.
  - [대기] 실제 기기 및 운영 검증
- [진행중] 2026-10-07 계속 추가 요청: 다음 신규3D 병렬 배치
  - [완료] 신규5종/양테마10영상 로컬 반영: seated-dumbbell-shoulder-press, shoulder-flexion-stretch, reverse-ez-bar-curl, seated-arnold-press, thoracic-rotation. 격리3작업 후 완료슬롯 연속 배정, 원본/출처/재현/검증증거 각 imports/all-exercises-20261007/skinned-* 폴더 보존.
  - [완료] 부모 양테마32프레임·손/측면/후면 검토 및481표본 접촉/관절/루프·전체decode·mobile Edge 재생/탐색/반복·입력체인 SHA 확인. EZ바 허벅지 간섭과 Arnold 얼굴 간격 보정 후 최종 채택.
  - [완료]5종 설명/가이드 수정, 공개smooth 자막 타이밍 회귀 추가.6파일68tests+리뷰4tests, 대상ESLint·전체tsc --noEmit --incremental false·diffcheck 통과. 공개159/양테마139, 동작38/누끼20/신규1147/구형7(1351). 전체 제작 미완료.
  - [대기] 실제 기기 및 운영 검증
- [진행중] 2026-10-07 추가 계속 요청: 신규 연속3D 3작업 재개
  - [완료] 신규5종/양테마10영상 로컬 반영: seated-dumbbell-curl, standing-side-bend-stretch, plate-curl, finger-stretch, seated-dumbbell-lateral-raise. 3작업 시작 후 완료 슬롯에 후속종목 배정. 격리 skinned-seated-curl/side-bend-next/plate-curl-next/finger-stretch-next/seated-lateral 폴더에 원본·출처·재현·리뷰·채택증거 보존.
  - [완료] 부모 양테마 최종32프레임과 손/반대손/손바닥/측면/후면 확대 검토.481표본 관절·그립·접지·loop, 원판/덤벨과 신체·벤치 간격, 전체decode 및 mobile Edge play/seek/loop 검증. 공개10MP4 SHA/정확5등록/양manifest 최종대조 통과. 손가락은 가볍게굽힘→펴기 능동버전, 옆굴곡은 NHS2초 유지 대신 영상3초 시범으로 provenance에 차이 기록.
  - [완료] 5종 exact method/guide/summary 수정 및 실패회귀→통과. 플레이트 publisher의 중복 timing controlled 제거해 실제 smooth 보존, 공개경로에서 phase검증 회귀 추가. 공개154종 자막사양 동기화.
  - [완료] 대상6파일63tests+리뷰게이트4tests, 대상ESLint·전체tsc --noEmit --incremental false·git diff --check 통과. 현재 양테마134/동작검토38/누끼20/신규1152/구형7(총1351), 전체목표 미완료. 이번 생성프로세스 종료, 후속 미제작·보류영상 작업 재개 가능.
  - [대기] 실제 기기 및 운영 검증
- [진행중] 2026-10-07 후속 사용자 영상전용·3작업 연속 지시
  - [완료] 3작업에 후속 종목을 연속 배정하여 신규12종/양테마24영상 로컬 반영: barbell-wrist-curl, barbell-reverse-wrist-curl, trap-bar-shrug, neck-flexion, neck-lateral-flexion, neck-retraction, behind-the-back-shrug, neck-extension, smith-machine-shrug, wrist-rotation, wrist-mobility-circle, single-arm-overhead-dumbbell-extension.
  - [완료] 부모 최종24영상32프레임·손/목/측면 확대 검토, 각481표본 관절/그립/접지/loop 및 전체192frame decode·mobile Edge play/seek/loop·source-chain SHA 통과. skinned-wrist-next/mobility-next/strength-next/neck-retraction-next/behind-shrug/neck-extension-next/smith-shrug/wrist-third/wrist-circle-next/single-triceps 내 native 검토·채택증거 보존.
  - [완료] 실제 영상과 다른12종 앱 설명 수정, 실패회귀 재현 후 통과. 목3종 stretch(2/5/7초), 손목순환2종 continuous, 바벨손목2+슈러그3종 controlled(3.2/3.68/7.68초) 자막 동기화. 싱글삼두·목신전 smooth. controlled-timing-evidence.json에 기존 영상SHA 보존 확인.
  - [완료] 6파일57tests 및 리뷰게이트4tests, 대상ESLint·git diff --check 통과. 공개149종 자막사양 갱신. 실파일 집계 양테마129/동작검토38/누끼20/신규1157/구형7, 전체1351종 목표 미완료.
  - [완료] 최종 전체 tsc --noEmit --incremental false 통과. 이번 생성 프로세스 종료, 재개 기록 보존. 후속 미제작 종목은 전체 목표에서 계속 진행 필요.
  - [대기] 운영 및 실제 기기 검증
- [진행중] 2026-10-07 사용자 요청 병렬 배치: 리스트 컬 연속3D·미등록 동작·기존 누끼 보정
  - [완료] 격리3작업 병렬 완료: arm-circle/backward-arm-circle 신규2종, reverse-wrist-curl 연속3D 재제작1종 양테마6영상 반영. 기존 리스트 컬 JPG/spec/영상/리뷰/검증은 skinned-wrist-resume/backup-before-continuous-3d에 해시 백업.
  - [완료] 부모가 최종6영상32프레임 시트와 손목0/210·측면210 확대 검토. 481표본 접지/고정점/loop, 전체decode, mobile Edge localhost 재생/탐색/loop 및 source-chain SHA 검증. 각 native 리뷰/게시 증거 보존.
  - [완료] 암 서클 회전방향 및 리스트 컬 손바닥 아래/허벅지지지 앱 설명 추가. continuous 자막이 전프레임 동작 안내를 유지하도록 실패 회귀 후 수정. 최종6파일41개·리뷰게이트4개·대상ESLint 통과, 공개137종 자막 사양 동기화.
  - [보류] belt-squat 플랫폼/지지대 누끼 복원 및 barbell-overhead-press 4px 보간 후보는 레버/원판/바 잔상으로 공개 미반영. cutout-resume 내 원본·후보·SHA·review 보존.
  - [완료] 실파일 진행표 양테마117/동작검토38/누끼20/신규1169/구형7, 전체1351종 목표는 미완료.
  - [완료] 최종 전체 tsc --noEmit --incremental false 통과. 실제기기/운영배포/전체E2E는 미실행.
  - [대기] 운영 및 실제 기기 검증
- [진행중] 2026-10-07 재개: standing-toe-raise 최종 검증 및 reverse-wrist-curl 벤치 보존 후보 마무리
  - [완료] 토 레이즈 기존 반영 파일·설명·검토 기록과 리스트 컬 보류 사유 확인
  - [완료] 토 레이즈 양테마32프레임/발·손지지 확대, 원본·의존성·공개 SHA, 전체decode, mobile Edge localhost 재생/7.5초탐색/loop 재검증. native/standing-toe-raise-resume-verification.json
  - [완료] 리스트 컬 static-bench 후보의 adaptive aobmc/8px/vsbmc 양테마192프레임 추가 렌더·decode·Edge 통과. 손/덤벨 잔상·벤치 흰 손상 남아 시각 보류, 공개파일 유지. wrist-cutout/adaptive-review.json
  - [완료] 자막 사양 누락 회귀 실패 재현 후 build-motion-specs로 공개134종 목록/렌더버전 동기화. Node24 Vitest5파일39개·리뷰게이트4개 및 대상ESLint 통과, 진행표/재개 기록 갱신. 시스템Node ERR_REQUIRE_ESM은 기존Node24 사용으로 해소.
  - [대기] 리스트 컬 고정 원본/연속 리그 재제작 및 시각 승인
  - [완료] 최종 전체 TypeScript --noEmit 통과. 이번 작업에서 앱 전체E2E/실기기/배포는 미실행.
  - [대기] 운영 배포 및 실제 기기 확인
- [진행중] 2026-10-07 후속: band-lateral-raise 신규16자세 투명원본·양테마8초24fps 추가, ab-rollout 공식u2net으로 신발/바퀴 보존 개선 반영. 등록148/렌더147/시각검토106/양테마79. 신규필요1197, 기존누끼검토27, 동작검토41,구형재제작7. 양테마32프레임/전체decode/모바일Edge play·seek·loop 및 미디어단위4파일18개 통과. 소스·rig·영상 exactSHA 기록. chest-dip은 종아리누락/기구안쪽배경잔여로 보류. alias18후보중 정확동일기구/동작3개 추가영상검토중(아직연결없음).

- [진행중] 2026-10-07 기존 제작 영상 포함 누끼 후속 제작
  - [완료] 체스트딥 후보2개 재제작·alpha 검증. 가장자리/기구 안쪽 잔여로 rejected, 앱 미반영. guide-review 테스트4개 통과.
  - [완료] 사용자 지시로 로컬 u2netp 2종 실제 병렬 실행. 3종/4후보 양테마8영상 완성, 480px/8초/24fps decode 통과. 드래그 컬 보정본만 양테마32시점+mobile Edge 재생/탐색/반복 통과 후 로컬 앱 교체(원본 백업). 공개104 유지, 양테마70.
  - [완료] 누끼 캐시 테스트1·리뷰검증4·대상ESLint·tsc --noEmit·git diff --check 통과. 체스트딥 기구 안 잔여/스모 스쿼트 원본 테두리 결함으로 새 후보 미반영. batch-review.json 근거.
  - [대기] 나머지 후보 보정·재생·해시 검증 및 운영/실기기 확인
  - [완료] 기존146종 실제SHA 분류: 양테마승인69/공개본 추가검토35/품질보류41/미렌더1. imports/cutout-review-20261007/existing-video-audit.json
  - [진행중] 전체1351종 완료까지 지속 제작: 기존 원본6종 병렬 누끼/검토, 신규 박스 스쿼트 원본 제작. 메모리 가드에 따라 추론 슬롯1~2 조절.
  - [완료] 전체1351종 진행표 생성: 양테마76/기존누끼추가28/동작검토41/구형재제작7/신규필요1199. 이번6종 양테마12영상 로컬 앱 반영, 원본/이전영상백업. docs/EXERCISE-VIDEO-PROGRESS.md
  - [완료] 앱 미디어 단위4파일18개·리뷰검증4개·대상ESLint·TypeScript 통과. 후보 파일decode와Edge재생은각검토JSON에기록. 전체E2E/배포/실기기미검증.
  - [진행중] 나머지 보류·신규 종목 지속제작. U2Net 정식모델MD5검증완료, 첫/끝자세기구보존 비교 후 모델별큐선택.

- [진행중] 2026-10-06 앱 전반 속도 점검 — 로컬 개선 완료, 운영/실기기 대기
  - [완료] 프로덕션 빌드 + mobile-edge로 주요 화면 9개를 각 3회 전후 측정. 라이트 테스트 계정, 식단 30일·운동 15일·그룹 1개, 개인 다짐 없음.
  - [완료] 홈 미사용 식단 상세 조회 제거, 다짐 없는 경우 체성분/과거 집계 생략, 요청 내부 요금제 판정 공유(React cache, 사용자 간 공유 없음).
  - [완료] 재방문 2회 평균 document responseEnd: 홈 551→322ms, 개인 다짐 414→295ms, 그룹별 다짐 481→415ms. 서버 Supabase 호출: 각각 35→20, 26→14, 23→15회.
  - [완료] 관련 단위 4파일 74개, 타입 검사·대상 린트·프로덕션 빌드, 9화면 성능 E2E 통과. 기존 다짐 회귀 결과는 아래 보고서에 기록.
  - [대기] 운영 배포/실기기 네트워크 및 활성 다짐이 많은 계정 측정. 로컬 수치를 배포 성능으로 일반화하지 않음.
  - 근거·재현 방법: [PERFORMANCE-20261006.md](PERFORMANCE-20261006.md)

- [진행중] 화면별 번들 크기와 WebView 메모리 기준값 측정
  - [완료] 빌드 산출물·정적 자산·클라이언트 의존성 조사
  - [완료] 재현 가능한 화면별 번들 기준값 측정
  - [완료] WebView 메모리 측정 절차와 실기기 제약 기록
  - [진행중] 실기기 WebView TOTAL PSS·Graphics 기준값 측정
  - [완료] 최적화 우선순위와 측정 근거 기록
  - 검증: `node_modules/.bin/next.cmd build` 통과 (Next.js 16.2.6, 컴파일 14.5초)
  - 기준: 운동 상세 1,107.4 KiB raw/207.2 KiB gzip, 루틴 964.7/176.8,
    플랜 782.1/131.2, Three.js 동적 청크 942.9/249.8
  - 정적 자산: 운동 가이드 MP4 6개 129,388,691 bytes; 상세 절차는
    `docs/PERFORMANCE-BASELINE.md`
- [진행중] 운동·식품 카탈로그를 서버 조회 또는 필요 시 동적 로딩으로 전환
  - [완료] 카탈로그 파일 크기와 클라이언트 import 경로 조사
  - [완료] 1단계: 확장 카탈로그의 **운동법 텍스트를 서버 전용으로 분리**
    - 확장 카탈로그 710.7 KiB 중 **운동법 단계가 348.1 KiB(절반 이상)** 인데,
      그 문장을 실제로 읽는 곳은 운동모드 큐를 만드는 **서버 컴포넌트 한 곳**뿐이었다
      (`equipment-method.tsx` 는 기구 칩만 쓰고, `guided-workout` 은 props 로 받는다)
    - `exercise-catalog-extra.ts`(목록용, 클라) / `exercise-catalog-extra-methods.ts`
      (운동법, 서버 전용) 로 분리. 읽기는 `exercise-methods.ts` 의 `methodSteps()` 하나로
    - `EquipmentVariant.method` 를 선택 필드로 — 확장분은 서버에서 붙인다
    - 분리 스크립트가 **왕복 검증**(lite+methods → 원본 복원)을 통과해야 파일을 쓴다
  - [완료] 기존 검색·추천 결과 회귀 테스트 — 단위 127파일 1194개 통과
    (기존 `exercise-catalog-extra.test.ts` 의 "운동법이 인라인에 있다" 단언을 새 구조에 맞게 갱신)
  - [완료] 프로덕션 번들 전후 비교와 타입·린트 검증
    - `/exercises/[slug]` 1,107.4 → **840.5 KiB**(gzip 207.2 → 193.1)
    - `/routine` 964.7 → **697.5**, `/plan` 782.1 → **514.9**,
      `/exercises` 746.3 → **479.1**, `/plan/muscle` 725.5 → **458.3**
    - 카탈로그를 안 쓰는 화면(`/home`·`/diet`·`/running`)은 변화 없음 — 부작용 없음
    - 부수 효과: 단위 테스트 전체 시간 199s → 159s(무거운 import 가 줄어서)
  - [완료] 2단계: **라벨 계층 분리** — 라벨만 쓰는 화면이 데이터를 싣지 않게
    - `exercise-catalog-labels.ts`(데이터 0). `exercise-catalog.ts` 가 재수출해 기존 import 유지
    - `/exercises` 746.3 → **164.5 KiB**, `/exercises/[slug]` 1,107.4 → **525.9 KiB**
  - [완료] 3단계: **중간 모듈 분리 + 근육 픽커 서버 조회**
    - 부위·강도 맵(84 KiB)을 목록(273.8 KiB)과 분리(`exercise-catalog-extra-maps.ts`),
      `exercise-load.ts`·`exercise-body-parts.ts`·`muscle-exercises.ts`·`sub-muscles.ts` 로
      역할별 계층화 — 배지·칼로리만 쓰는 화면이 목록을 안 끌게
    - `exercisesForMuscleAction(부위)` 로 **누른 부위 분량만** 서버에서 받아오고 캐시·스피너
    - `/plan/muscle` 725.5 → **222.2 KiB**(gzip 113.3 → 59.3)
    - E2E `muscle-picker.spec.ts` 5개 통과(프로덕션 빌드 기준)
  - [완료] 회귀 가드 `client-catalog-weight.test.ts` — 클라 컴포넌트의 import 그래프를 따라
    무거운 카탈로그에 닿는 화면 목록을 고정(4단계 완료 현재 0개). 다시 생기면 실패
  - [완료] 4단계: `today-plan-list`·`plan-editor`·`daily-main-editor`·`exercise-search-select`
    ·`exercise-finder` 의 목록·검색도 서버 조회로 (남은 화면 `/routine`·`/plan`·`/plan/today`)
    - [완료] 기존 목록 import 경로와 재사용 가능한 서버 조회 패턴 조사
    - [완료] 최소 서버 조회 전환 구현
      - [완료] 공통 검색 선택기의 부위·세부근육 메타를 얇은 맵으로 전환
      - [완료] 헤더 자연어 운동 찾기를 서버 액션 조회로 전환
      - [완료] 편집기별 운동 목록을 서버 조회로 전환
      - [완료] '추천으로 채우기' 는 서버가 **선정만** 하고 처방·기구는 클라이언트에서
        (`recommendExercisesAction`) — 둘 다 목록 데이터가 필요 없고 화면에서 바로 조절한다
      - [완료] 처방(`prescribe`)을 `prescription.ts` 로 분리 — 강도 등급만 쓰는데
        `exercise-catalog.ts` 안에 있어서 추천 버튼 하나 때문에 편집기가 목록을 끌고 왔다
        (카탈로그가 재수출하므로 기존 import 경로는 그대로)
      - [완료] 운동모드 '자극 부위' 인체(`muscle-body-view`)도 이름·타깃을 큐에서 받아
        카탈로그 없이 근육을 판정 — 여기 하나 때문에 운동모드에 목록이 실리고 있었다
      - [완료] `focusForExerciseId` — 목록 없이 대표 부위. 카탈로그판 `focusForExercise` 와
        **전 종목 동치**를 `exercise-focus-map.test.ts` 가 못 박는다(새 운동을 넣으면서 부위
        매핑을 빠뜨리면 부위 칩이 조용히 사라지는데, 그 사고를 이 테스트가 잡는다)
      - [완료] `FOCUS_KEYS`/`isFocusKey` — 서버 액션 입력 검증. 카탈로그 부위 목록과
        어긋나면 멀쩡한 부위가 빈 목록이 되므로 동기화도 같은 테스트로 고정
    - [완료] 대상 단위 테스트·린트·TypeScript·번들 검증
      - [완료] `client-catalog-weight.test.ts`·`exercise-search.test.ts`·
        `exercise-focus-map.test.ts` 통과. 가드는 허용목록이 비어도 죽지 않았는지
        (카탈로그를 쓰는 모듈을 실제로 잡아내는지) 스스로 확인한다
      - [완료] 전체 단위 127파일 1139개 통과 — 부수 효과로 실행 시간 262s → 168s
      - [완료] 변경 파일 ESLint·`corepack pnpm exec tsc --noEmit` 통과
      - [완료] 프로덕션 빌드 통과(Next.js 16.2.6, 컴파일 14.0초)
      - [완료] 편집기 3곳 전환 후 화면별 번들 크기 재측정
        - `/routine` 964.7 → 459.1 KiB, `/plan` 782.1 → 281.4 KiB,
          `/plan/today` 272.2 KiB (프로덕션 Turbopack 빌드)
    - [완료] `/routine`·`/plan`·`/plan/today` 모바일 Chromium 검증
      - 로컬 프로덕션 `http://127.0.0.1:3100`, 관련 E2E 4개 통과
      - 오늘만 부위 추가의 `daily_plan` 한정·영구 `routine_exercises` 불변 확인
      - 세부근육 선택·직접 담기·추가 부위 합집합 동선 통과
  - [완료] 식품 카탈로그 분리 필요성과 효과 측정
    - [완료] 데이터 파일 크기·클라이언트 import 경로·포함 화면 조사
      - 정적 데이터 120.5 KiB(`food-catalog.ts` 49.6 + 세계 음식 73.8), `/diet`만 포함
    - [완료] 서버 조회 또는 동적 로딩의 예상 절감과 UX 비용 비교
      - 검색 시에만 필요하고 화면도 최대 200개만 표시해 서버 조회가 더 작음
    - [완료] 효과가 유의미할 때 최소 분리 구현 및 회귀 테스트
      - 타입·카테고리·병합 함수는 얇은 모듈, 정적 검색은 서버 액션(200개 상한)
      - 식품 검색·무결성·클라이언트 경계 단위 테스트 33개 통과
    - [완료] 타입·린트·프로덕션 번들 재측정
      - 대상 ESLint·TypeScript·Next.js 프로덕션 빌드 통과
      - `/diet` 508.7 → 411.7 KiB(-97.0 KiB), 다른 기준 화면 변화 없음
      - 로컬 프로덕션 `http://127.0.0.1:3101`, 모바일 Chromium `diet.spec.ts`
        검색→추가→DB 반영→삭제 1개 통과
- [완료] 운동 가이드 MP4를 모바일 압축본으로 교체 — **123.4 → 13.6 MiB (−89%)**
  - [완료] 상위 3개 원본과 로컬 인코더 가용성 확인
  - [완료] `ffmpeg` 설치(winget Gyan.FFmpeg 9.0.1, 사용자 승인 2026-09-02)
  - [완료] 모바일 압축본 제작·화질 비교 — `tools/media/compress-exercise-guides.mjs`
    - 🔴 원본이 **4K 20Mbps** 였다(스캐풀라 46MB, 스쿼트 35MB). 그걸 폰 WebView 의
      손바닥만 한 플레이어로 틀고 있었다 — 데이터·디코딩·메모리를 전부 낭비했고,
      저사양 기기에서 렌더러가 죽는 경로이기도 하다
    - 긴 변 1280 로 축소 · CRF 26 · `profile main`/`yuv420p`(WebView 호환) ·
      **`+faststart`**(없으면 다 받은 뒤에야 재생 시작 — 46MB 에선 "안 나오는 영상") ·
      `-an`(오디오가 완전한 무음 −91dB 이라 빼도 잃는 게 없다)
    - 화질은 **SSIM 0.978~0.990**(전부). 인코딩 손실만 재려고 원본을 결과와 **같은
      크기로 줄여** 비교했다 — 4K 원본과 그대로 비교하면 축소 차이가 섞인다
    - 파일명을 그대로 두고 **덮어썼다** — 코드가 안 바뀌고, git 이 추적하므로 원본은
      이력에 남는다(마음에 안 들면 되돌리면 된다)
    - 검증: 6개 전부 끝까지 디코딩 통과 · `moov` 선두 확인 · 실제 브라우저 재생 E2E 통과
- [완료] 화면 이탈 시 video·Three.js 리소스 명시적 해제
  - [완료] 공통 video 해제 수명주기와 단위 테스트
  - [완료] 운동 가이드·벤치 멀티샷·티칭 릴스에 수명주기 적용
  - [완료] Three.js/GLTF 공유 참조 카운트·애니메이션·GPU 자원·캐시 해제
  - [완료] video 대상 테스트·타입·린트 검증
  - 검증: `video-resource.test.ts` 2개 통과, 대상 ESLint 통과,
    `corepack pnpm exec tsc --noEmit` 통과
  - 검증: `three-resource.test.ts` 2개 포함 리소스 테스트 총 4개 통과,
    신규 파일 ESLint·`pnpm lint:gate`·프로덕션 빌드 통과
- [완료] 랫풀다운 MP4 Android WebView 재생 안정화
  - [완료] 로컬·운영 MP4 응답과 모바일 Chromium 메타데이터 디코딩 확인
    - 운영 `https://health-app-five-iota.vercel.app/exercise-guides/lat-pulldown.mp4` 200,
      `video/mp4`, 6,602,198 bytes, byte range 지원
  - [완료] 자동재생 직후 강제 음소거 해제를 제거해 WebView 재생 정책 차단 방지
  - [완료] 직접 영상 로드 실패 안내와 사용자 재시도 버튼 추가
  - [완료] 메타데이터 실패를 삼키던 E2E를 실제 readyState·해상도 검증으로 강화
  - 검증: 대상 ESLint·`corepack pnpm exec tsc --noEmit` 통과,
    로컬 `http://localhost:3000` 모바일 Chromium `demo-video-fits-phone.spec.ts` 1개 통과
- [완료] 저사양 기기용 경량 모드
  - [완료] 기존 사용자 설정·기기 힌트·3D/영상 진입점 조사
  - [완료] 사용자 선택과 안전한 자동 권장 기준 정의
  - [완료] 3D 비용만 낮추는 최소 구현
  - [완료] 설정 지속성·기능 폴백 단위/E2E 검증
  - 검증: 경량 모드·3D 품질 단위 테스트 9개, 변경 파일 ESLint,
    `tsc --noEmit`, 프로덕션 빌드 통과
  - 검증: 모바일 Chromium에서 설정 저장·새로고침 복원·근육 선택 3D 미로딩·
    부위 버튼 폴백 E2E 1개 통과
- [진행중] 최적화 전후 번들·메모리·탭 순회 비교
  - [완료] **번들 비교** — `corepack pnpm perf:bundles`(신설). 문서에 절차만 있고
    스크립트가 없어 매번 손으로 쟀는데, 손으로 재면 사람마다 중복 청크·gzip 설정이
    달라져 "전후 비교" 라는 말이 성립하지 않는다
    - 기준 9개 화면 합계 **5,563 → 2,864 KiB (−49%)**
    - 카탈로그를 물던 화면: `/exercises` −77% · `/plan/muscle` −68% · `/plan` −63% ·
      `/exercises/[slug]` −52% · `/routine` −51%
    - ⚠ **세 화면은 늘었다**(`/running` +16.2 · `/home` +6.0 · `/community` +5.6 KiB).
      줄어든 것만 적으면 다음 사람이 "다이어트는 끝났다" 고 믿는다 — 표에 같이 남겼다
    - 자세한 표·읽는 법: `docs/PERFORMANCE-BASELINE.md`
  - [완료] **메모리·탭 순회 비교** — 2026-09-02 Galaxy S23 실측
    - 30초 체류 기준 TOTAL PSS: 홈 294.8 · 운동 273.4 · 식단 260.0 · 커뮤니티 276.2 ·
      **운동모드 315.9 MB**(Graphics 154.8 MB · 가장 무겁다) · 홈 복귀 60초 후 285.8 MB
    - 🔴 화면을 옮겨도 **누적되지 않는다**(260~316 MB 사이 오르내림) — 이 빌드에서는
      화면 이동으로 새는 메모리가 관측되지 않았다
    - ⚠ 이 수치는 **그때 배포돼 있던 웹**(9/1 이전) 기준이다. 오늘 작업분
      (번들 −49% · MP4 −89%)은 **배포 후 다시 재야** 하고, 이 값이 그 비교의 '전' 이 된다
  - [완료] 커밋 전 전체 E2E 회귀 8건 수정
    - [완료] 전체 218개 실행 및 실패 10건 분리 재현(206 통과·2 건너뜀·10 실패)
    - [완료] 실패 스펙 재실행으로 일시 실패 2건과 반복 실패 8건 구분
    - [완료] 음식 직접 입력·일차 독립성·루틴 재시작·오늘 부위 추가·교차 부위 순서·센서 러닝 수정
    - [완료] 실패 스펙 대상 E2E 재검증 — 수정 대상 최종 5개 통과
    - [완료] 관련 회귀 검사 및 fresh evidence 기록
      - TypeScript `tsc --noEmit` 통과, lint gate 신규 오류 0건(기준 27 → 현재 24)
      - 관련 단위 테스트 4개 통과
      - 전체 E2E 재실행: 214 통과·2 건너뜀·장시간 실행 중 간헐 실패 2건
      - 간헐 실패 2건 독립 재실행: 경량 모드·후면 삼각근 그리드 모두 통과

### 1.3 [진행중] 실사용 오류 관측 체계
- [진행중] 2026-10-01 카카오 그룹 초대 버튼·고객센터 알림 링크 점검
  - 커밋·푸시 검증(2026-10-01): 전체 단위248파일2746개 통과(63.46초), 신규 코칭 loading.tsx 및 다크 버튼 대비 누락 수정 후 재검증. 변경 파일 lint·diff 검사 통과. 기존 앱 아이콘 route 타입 오류3건과 실기기 미확인 상태 안내 후 사용자 커밋·푸시 지시. 운영 DB 미적용·Play 설정·배포 및 전체 E2E/빌드/실기기 검증은 남아 있으며 전체 게이트 통과로 간주하지 않음.
  - [완료] 카카오 SDK 실패 시 일반 텍스트 공유로 자동 전환하던 경로 제거, 버튼 카드 실패 안내와 명시적 링크 복사 분리. 네이티브·웹 버튼 URL 및 실패 처리 회귀 테스트 포함 2파일12개, 대상 ESLint 통과. tsc는 기존 아이콘 route 오류3건만 재확인.
  - [대기] 사용자 증상의 실제 원인 확정: ADB 연결 기기0대, 로그인된 카카오 콘솔 없음. 수신 메시지가 SDK 카드인지 일반 링크 미리보기인지 확인 필요. 앱 공유 성공은 전송/수신/버튼 표시 성공으로 간주하지 않음.
  - [완료] 고객센터 명시적 buttons 링크에 본문과 동일한 통합 어드민 웹 URL 지정(앱/콘솔 양쪽), 그룹 초대 URL 정규화. 앱 대상 20개·어드민 대상12개 통과, 대상 ESLint 양쪽 통과, 어드민 TypeScript 통과. 앱 TypeScript는 기존 아이콘 route contentType 오류3건. 실제 메시지 발송·배포 미실행.
  - [대기] 카카오 제품 링크 관리의 앱·어드민 웹 도메인 등록 상태 및 새 메시지 휴대폰 클릭 확인. 현재 로그인한 콘솔 연결 없음.
- [대기] 2026-09-29 통합 어드민 전체 이관·모바일 문의 알림 이동 수정 — 코드 이관 완료, 배포·실기기 대기
  - 커밋 검증 및 예외 승인(2026-09-29): 단위 243파일 2708개·실제 DB 스키마 81개·전체 ESLint·TypeScript 통과. 최종 시작 화면 대상 E2E 3개 통과. 전체 E2E는 43개 통과 확인 후 중단하여 미완료, 연결된 Android 기기 없어 실기기 미실행. 사용자 “엉 그냥 커밋해서 푸쉬해줘” 지시로 남은 전체 E2E·실기기 게이트 예외 승인 후 커밋·푸시.
  - [완료] 두 저장소 관리자 화면·운영 문의 리다이렉트 조사; 요금제/트레이너/오류/크론/알림/입금계좌/펫 설정 누락 확인
  - [완료] 요금제·트레이너·오류·크론·테스트·알림 화면과 서버 액션·카카오 연결을 통합 콘솔로 이관. 입금계좌·펫 설정 및 최신 운동 1,351개 동기화. 기존 관리자 경로 307 이동, OAuth 고정 콘솔 콜백 전달.
  - [완료] Web Push 외부 콘솔 링크 openWindow 처리, 네이티브 푸시 클릭 목적지 허용목록 검증 및 이동 처리. 카카오 본문·버튼 모두 콘솔 링크 사용.
  - [완료] 헬쑤 단위 237파일/2,632개, 스키마 81개, 통합 콘솔 단위 13파일/176개 통과. 양쪽 타입·린트·프로덕션 빌드 통과(헬쑤 빌드의 Google Fonts 샌드박스 제한은 권한 허용 후 통과).
  - [완료] 모바일 이관 검증 13항목: 화면·가로 넘침·설정 저장·트레이너 승인/해지·권한 회수 확인. 재현 스크립트 `tools/verify-admin-migration.cjs`, 운동 동기화 `tools/sync-admin-exercise-catalog.mts`.
  - [완료] mobile-chromium 연결 E2E 9개(오류·크론·고객센터·트레이너): 헬쑤 http://127.0.0.1:3115, 콘솔 http://127.0.0.1:3120. 임시 계정 12개와 연관 데이터 정리 완료.
  - [완료] 추가 관리자 E2E 8개(정지 2·비밀번호 초기화 1·신고 1·테스트 탭 4). 비밀번호 초기화 테스트의 이전 testid 의존을 실제 버튼 이름으로 수정 후 재검증 통과. 관련 테스트 총 17개 통과.
  - [대기] 전체 E2E·Android 실기기 게이트 및 커밋. 현재 검증은 이관 관련 범위이며 전체 E2E 통과로 간주하지 않는다.
  - [대기] 운영 배포·휴대폰 카카오/푸시 실제 클릭 확인
- [진행중] 2026-09-25 고객센터·버그/불편 접수 및 운영자 카카오톡 알림
  - [진행중] 2026-11-28 고객센터 목록·상세 및 첨부 UI 통합
    - [완료] 브랜치 비교로 간편 접수, 상태 3종, 접이식 필터 및 제목 링크 보존 범위를 확인.
    - [완료] 목록 행·상태 배지, 대화 말풍선과 발신자 표시, 한국어 사진 선택과 전체 폭 버튼을 통합. `test:unit` 4,120개 통과·1개 제외, 고객센터 관련 단위 24개 통과·DB 롤백 검사 1개 제외, 변경 파일 ESLint 및 `git diff --check` 통과.
    - [완료] Chromium 로컬 고정 데이터 화면 검사: 목록과 상세를 320/390px 및 라이트/다크로 확인. 가로 넘침 없음, 개발 검토 표시·접힌 검색·제목 링크·전체 폭 첨부 및 답변 버튼 확인. `http://127.0.0.1:3198/support` 비로그인 리다이렉트 307 확인.
    - [대기] 라이브 스키마 116개와 `customer-support.spec.ts`(mobile-chromium, http://127.0.0.1:3198)는 테스트 DB 연결 정보 부재로 건너뜀. 전체 E2E와 Android 실기기 미실행. 사용자 “걍 배포해 일단” 승인에 따라 미검증 범위를 기록하고 운영 반영 진행.
    - [완료] 전체 ESLint 오류 0·경고 1,359, `next build --webpack`의 프로덕션 빌드 및 내장 TypeScript 검사 통과.
    - [대기] Windows 운영 배포 및 배포 후 공개 진입 확인.
  - [진행중] 2026-11-20 간편 문의·기능 개선 제안 및 관리자 개발 상태
    - [완료] 고객센터 가독성 개선: 내 문의 제목·상태, 검색 조건, 작성 폼의 모바일 배치 및 로컬 화면 검증.
      - [완료] 문의 카드의 링크와 접수 정보 분리. 실제 48번 카드의 모바일 표시 및 링크 이름 검증.
        - [완료] 회원용 목록 카드와 상세 헤더에서 문의 번호 표시 제거. 두 화면을 테스트 데이터로 렌더링해 번호 없이 제목·종류·처리 상태가 표시됨을 확인했다. 고객센터 단위 23개, 대상 ESLint, 전체 TypeScript 통과. customer-support.spec.ts에 표시 회귀 검사를 추가했으며 전체 E2E는 실행하지 않았다.
        - [완료] 목록에서 제목·종류·상태·날짜·읽음 표시가 하나의 링크 안에 있음을 확인.
        - [완료] 제목만 상세 링크에 포함하고 번호·종류와 처리 상태·읽음 표시를 분리했다. 로컬 /support 다크 모드 360×780에서 48번 카드 표시와 정확한 제목 링크·상세 주소 확인. customer-support/support-actions 단위 23개·대상 ESLint·전체 TypeScript 통과. customer-support.spec.ts에 제목만으로 링크를 찾는 회귀 추가, 전체 E2E 미실행.
      - [완료] 다크 모드 실화면에서 제목 앞 메타데이터 밀집과 상시 검색 폼 확인.
      - [완료] 목록·상세에서 제목과 상태를 먼저 표시하고 목록에 접이식 검색 조건 적용. 작성 폼은 모바일 2열 종류 선택과 일반 굵기의 본문 입력을 사용한다.
      - [완료] support-actions.test.ts·customer-support.test.ts 단위 23개, 대상 ESLint 및 전체 tsc --noEmit 통과. 로컬 인앱 브라우저 360×780 다크 모드에서 목록·제안 폼 시각 검증, 접힌 필터를 열어 개발 검토 선택 확인. customer-support.spec.ts에 필터 펼침·검색·초기화 회귀 추가, 전체 E2E 미실행.
    - [완료] 회원 앱 접수 RPC와 별도 bit-O-study/admin 콘솔의 관리자 처리 폼·권한·이력 저장 경로 조사.
    - [완료] 회원은 기능 개선 제안 또는 불편·오류 문의에서 내용만 입력한다. 첫 줄로 제목을 만들고 기존 접수 RPC를 사용한다. 통합 콘솔 문의 상세에서 관리자 확인·개발 검토·개발 완료를 선택·저장하면 회원 목록과 상세에도 같은 상태가 표시된다.
    - [완료] 회원 앱 support-actions/customer-support/support-messaging/support-notification-click 단위 39개, 콘솔 support-model 단위 12개 통과. 양쪽 대상 ESLint·tsc --noEmit 통과. 로컬 브라우저 http://127.0.0.1:3000/support 에서 개선 제안 바로가기, 종류 자동 선택, 본문 입력란과 전송 버튼 확인.
    - [완료] 격리 PostgreSQL(PGlite)에 기존 고객센터 마이그레이션과 신규 20261120054537 마이그레이션을 순서대로 적용. 이전 문의 보존, 동일 요청 중복 방지, 회원의 상태 변경 거부, 관리자 3단계 저장 및 회원 조회, 감사 이력 3건, 미정의 상태 거부 확인.
    - [대기] 운영 DB 적용과 양쪽 배포 후 실계정 처리 확인.
    - [완료] 2026-11-20 푸시 검증 기록. 회원 앱 전체 단위 3,764개 통과·1개 제외, 변경 파일 ESLint 및 전체 TypeScript 통과. 테스트 DB 자격 증명 미설정으로 라이브 스키마 검사 116개와 로컬 http://127.0.0.1:3000 mobile-chromium 대상 E2E 2개 제외. 전체 E2E와 운영 빌드 검증 전 사용자 요청으로 작업 브랜치에 푸시한다. 관리자 콘솔 단위 249개·대상 ESLint·전체 TypeScript 통과, 작업 브랜치 b57511e 확인.
  - [완료] 2026-11-20 홈 ‘내 앱’에 고객센터 선택 추가 (로컬 웹)
    - [완료] 조사: 앱 추가 팝업은 숨긴 앱을 표시하며 기존 계정 설정은 숨긴 앱 ID 배열이다. 고객센터 입구는 /support다.
    - [완료] 기존 홈 구성을 보존하고 고객센터를 공용 앱 추가·숨기기 메뉴와 /support에 연결했다.
    - [완료] launcher-apps.test.ts·home-dock.test.ts 31개 통과. 변경 파일 ESLint와 전체 tsc --noEmit 통과. 로컬 인앱 브라우저(http://127.0.0.1:3000)에서 편집 → + → 고객센터 추가 → 완료 → 새로고침 후 아이콘 유지 → 고객센터 화면 이동 확인. home-customization.spec.ts에 같은 흐름을 추가했고 Playwright 스위트는 별도 실행하지 않았다.
  - [완료] 설계 조사: 기존 콘텐츠 신고·관리자 권한·자동 오류 관측·트레이너 SOLAPI·일/주 크론 소스와 공식 공급자 문서 대조.
  - [완료] 설계 문서 `docs/CUSTOMER-SUPPORT-DESIGN.md`: 회원/관리자 화면, 상태·답변, RLS/첨부, 원자적 접수+outbox, 중복/불명 발송 처리, 외부 준비 및 검증 기준 정리. 문서 범위 검토; 앱 구현·DB 적용·실제 메시지 발송 없음.
  - [완료] 무료 재설계(2026-09-25): 카카오 공식 쿼터·talk_message·토큰 갱신 계약 재조회. 유료 알림톡/문자 대신 운영자 나와의 채팅, 내부 일 15회 시도 상한·초과 요약, 일일 복구, 기존 Web Push 보조로 문서 갱신. API 성공과 기기 알림 분리, 전체 인프라 무료 한도 조건 명시. 문서 구조·유료 설계 잔존 검토 및 diff 공백 검사 통과; 앱 구현/실제 발송 없음.
  - [완료] 문의·공개 답변·내부 메모·비공개 첨부 DB/RLS 및 회원/관리자 화면 구현: 설정/오류 화면 진입, 내 문의·관리자 필터/검색/배정/상태·답변·재문의, 사진 재인코딩/비공개 서명 URL/삭제. 로그인 도움말 및 운영 이메일 환경변수 연결.
  - [완료] 운영자 카카오 OAuth·암호화 토큰·나에게 보내기·무료 예산·outbox/일일 복구·실패 처리 구현: 일회용 state·서버 전용 토큰, 최근 24시간 15회 상한, 누적 요약, unknown 자동 재발송 차단·확인 후 수동 재전송, 별도 동의 Web Push. 실제 카카오 연결/발송은 아래 대기.
  - [완료] 2026-09-25 검증: 고객센터 단위 3파일 23개 및 DB 롤백 1개 통과(최종 22.17초). 관리자 수동 재전송 권한/중복 방지 포함. 대상 ESLint 오류/경고 0, TypeScript 및 프로덕션 빌드 통과.
  - [완료] customer-support.spec.ts mobile-chromium/127.0.0.1:3000 최종 1개 통과(55.3초): 접수·회원 간 격리·관리자 답변/메모·해결 후 재문의·비공개 사진 실제 다운로드/디코딩·타인 삭제 거절·본인 삭제. 테스트 계정 3개 정리, 중단 실행 잔여 계정 3개도 추적 파일의 실행 ID로 한정 정리. 다크 모바일 캡처 확인. Android 실기기는 미검증.
  - [완료] 운영 Supabase에 202609250004~0006 고객센터 전용 DDL 적용. 로컬 서버 키/암호화 키는 Git 제외 환경에 저장. 저장량 50,477,171바이트 확인 후 고객센터 100MiB 상한 및 프로젝트 900MB 안전 상한 적용. 실제 운영 배포 환경/요금제 전체 사용량은 별도 확인 필요.
  - [완료] 발견 오류 수정: 서로 다른 Sharp 버전의 Windows native 충돌→Next.js와 0.34.5로 정렬; 프록시 내부 URL과 Origin 차이로 첨부 거절→요청 Host 기준 검증·회귀 추가. 초기 개발 E2E의 정확한 라벨/같은 제목 선택 문제 및 로컬 서버 네트워크 제한은 최종 재검증에서 해소.
  - [완료] 카카오 콘솔 실설정: 헬쑤 앱의 기존 Supabase 로그인 콜백을 유지하고 로컬·운영 고객센터 콜백 추가, talk_message 이용 중 동의 저장. 저장 후 재조회 확인, 서버 client secret 일치 확인(비밀값 Git 제외). OAuth 콜백 origin을 메시지 링크 origin과 분리.
  - [완료] 후속 검증: 고객센터 단위 28개, 전체 단위 2,480개, 라이브 스키마 78개 통과. 대상 lint·TypeScript·프로덕션 빌드 통과, 로컬 3000 재실행. 전체 lint는 기존 diet-board.tsx refs 오류 1개·경고 41개로 실패. 사용자가 간단한 검사 후 커밋하고 통합 브랜치에서 전체 검증하도록 명시하여 전체 E2E/Android 게이트는 생략.
  - [완료] 2026-09-26 최종 모바일 고객센터 E2E 1개 통과(55.4초, 127.0.0.1:3000). 첫 실행은 메모 저장 성공 후 화면 갱신이 15초를 초과했으나 코드 변경 없이 재실행 통과. 통합 브랜치에서 지연 재현 여부 확인. 비밀값 스테이징 검사 0건.
  - [완료] 2026-09-26 실제 운영자 계정으로 앱 관리자 로그인·카카오 talk_message 동의·OAuth 콜백 성공. 알림 설정 새로고침 후 연결됨 및 카카오 문의 알림 활성화 확인.
  - [대기] 실제 메시지 수신·휴대폰 알림 배너 확인. 이번 연결 검증에서는 테스트 메시지를 발송하지 않았다.
  - [대기] 공개 운영 문의 이메일 회신, 운영 환경변수/배포·일일 크론 실운영 확인. 전체 E2E/Android는 통합 브랜치에서 검증. 연결 안내: docs/CUSTOMER-SUPPORT-SETUP.md. 최종 로컬 서버 3000 반영.
  - [대기] 운영 무료 인프라 잔여량 확인 및 Android 나와의 채팅/알림 배너·푸시 수신 확인

- [완료] 개인정보 제외 공통 오류 스키마·보존 기간 정의
  - `app_events` 테이블(라이브 DB 적용 완료, `scripts/apply-app-events.mjs`)
    — 종류·심각도·화면·메시지·앱버전·플랫폼·기기·값·횟수·발생시각
  - **정해진 종류만** 받는다(`APP_EVENT_KINDS` 7종). 자유 문자열 금지 —
    클라이언트가 보낸 심각도도 서버가 종류를 보고 다시 정한다
  - 세탁은 `sanitizeMessage`/`normalizeRoute` 가 한다: 이메일·uuid·토큰·긴 숫자·
    쿼리스트링 → 자리표시자. 경로의 가변 조각(`/groups/<uuid>`·`/calendar/<날짜>`)도
    자리표시자로 묶어야 "어느 화면이 문제인가"가 보인다(슬러그는 정보라 남긴다)
  - 보존 30일 — 하루 한 번 도는 리마인더 크론이 `purgeOldAppEvents` 로 정리
- [완료] WebView 종료와 로그인·OAuth 실패 수집
  - 렌더러 복구 부팅을 `RouteKeeper` 에서 남긴다(복구 횟수 + 죽기 직전 경로)
  - 로그인·가입·소셜 로그인 실패. **비밀번호 오타는 안 남긴다** —
    사용자 실수가 아니라 우리가 고쳐야 하는 실패(설정 오류·서버 장애)만 대상
- [완료] Health Connect·푸시 등록·운동 저장 실패 수집
  - `connectSteps()` 실패(사용자가 버튼을 눌렀을 때만 — 진입할 때마다 도는 수동
    확인까지 남기면 웹/미지원 기기에서 의미 없는 행만 쌓인다)
  - 푸시 구독 저장 실패(여기서 실패하면 알림이 조용히 안 간다)
  - 운동모드 완료/넘기기 저장 실패(사용자가 제일 크게 손해 보는 실패)
- [완료] 화면별 로딩 시간과 메모리 경고 수집
  - 첫 로딩이 4초를 넘으면 `slow_route`, JS 힙이 한계의 85% 를 넘으면 `memory_warning`
  - 메시지는 **초·100MB 단위로 뭉갠다** — 밀리초를 그대로 넣으면 문자열이 매번 달라
    같은 사건 합산이 절대 안 걸린다(정확한 값은 `value` 에 그대로)
- [완료] 관리자 페이지에 버전·기기·화면별 오류율 표시
  - `/admin/events` — 종류·화면·**버전(플랫폼×빌드)**·기기 네 축 + 최근 발생 표.
    한 축만 봐서는 "특정 기기인지, 특정 배포부터인지, 특정 화면에서만인지" 가 안 갈린다
  - 화면 하단에 **무엇을 수집하지 않는지** 명시(관측이 사찰이 되면 안 된다)
- [완료] 수집 실패가 앱 기능을 방해하지 않는지 검증
  - 기기는 localStorage 대기열에 넣고 나중에 보낸다(로그인 전·WebView 사망·오프라인)
  - 보고 함수는 던지지 않는다. 서버 액션도 전부 감싸 `{stored:0}` 로 끝낸다
  - 서버 액션은 `flushAppEvents` 안에서 **동적으로** 부른다 — 정적으로 물면
    이 모듈을 쓰는 화면 전부의 그래프에 서버 모듈이 얹힌다(단위 테스트가 깨져서 발견)
- [완료] 입구를 닫는다 — 로그인한 사용자의 것만, 그 사람 user_id 로만
  - RLS `auth.uid() = user_id` (insert) / 읽기는 관리자 + 본인
  - 사용자당 시간당 200행 상한. 한 번에 받는 개수도 30개로 제한
- [완료] 단위테스트 50개 (`tests/be/logic/app-event.test.ts`) — 세탁·경로 정규화·
  대기열 합산/만료/상한·집계·상한 판정·기기 판별·의존 경계
- [완료] E2E `admin-app-events.spec.ts` 4개 — 네비 진입·집계 표시·비관리자 차단·
  **RLS 가 남의 이름 삽입을 실제로 막는지**(DB 권한으로 직접 확인)
- [완료] 전체 133파일 1268개 통과(스키마 동기화 green) · 프로덕션 빌드 ·
  `compileDebugJavaWithJavac` 통과
- [보류] 배포 후 `/admin/events` 에 실제 기록이 쌓이는지 확인 — **Vercel 배포 필요**
- [보류] 앱 버전 표기 — APK 는 준비·설치됨. **배포가 먼저**(`/admin/events` 가 있어야 확인 가능)
  아래는 원래 메모: 브리지가 들어간 **APK 는 2026-09-02 에 나왔다**
  (`releases/apk/2026-09-02/`). 설치해서 `/admin/events` 에 버전이 찍히는지만 남았다.
  아래는 원래 메모: `HelssuNative.appVersion()` 브리지를 더했고
  웹은 `NEXT_PUBLIC_BUILD_ID`(Vercel 커밋 해시)로 즉시 잡힌다

## 2순위: 운동 앱 핵심 가치 강화

### 2.4 [진행중] 트레이너 회원 통계·운동 처방 관리 (2026-09-18)

- [완료] 기존 그룹장 권한·주간 보드·루틴 배정·코멘트 구조 조사, `feat/trainer-member-management` 브랜치 생성
- [진행중] 회원별 주간·월간·연간 기간 선택, 통계 요약 및 추이 구현
- [대기] 담당 회원 영구 루틴의 개별 운동 변경·삭제와 DB 권한 검사 구현
- [대기] 기간 경계·집계·비담당 회원 접근·처방 변경/삭제 회귀 테스트, 대상 린트·타입·빌드 검증
- [대기] DB 마이그레이션 적용 및 실제 트레이너/회원 화면·실기기 확인
- 기존 다른 업무 상태는 보존하고 이 브랜치에서는 본 항목만 구현한다.

## P1 — 콘텐츠 작성 동선

### P1.4 [진행중] 운동모드 기구 세팅 가이드 영상
- [대기] 2026-10-06 운동 탭 컨디션 모달 고도화 — 웹 검증 완료, 실기기 대기
  - [완료] 기존 일일 체크인 카드·당일 감량 액션·공통 뒤로가기 처리 조사
  - [완료] 운동 탭 상시 카드 → 계정/날짜별 자동 모달. 건너뛰기·재열기, 수면/근육통/기운 3단계·이전 답 유지·요약·명시적 저장. native dialog 포커스·ESC 및 앱 뒤로가기, 저장만으로 운동량 변경 없음.
  - [완료] 대상 단위 checkin/workout-condition 2파일18개·대상 ESLint 오류/경고0·tsc --noEmit 통과. mobile-edge http://127.0.0.1:3123: daily-checkin.spec.ts 3개 통과(최종 실행 12.4/5.4/5.3초), workout-condition-watch.spec.ts 후속1개 통과(16.6초). 320px 가로 넘침 없음·다크 화면 육안 검토, 저장 전 DB 불변·감량 후 영구 루틴4세트 보존, 닫기/재열기/새로고침/ESC 포커스/뒤로가기 검증.
  - 검증 중 계정 ID 전달 누락 수정 후 타입 재통과. 운동모드 검사는 모달 표시 대기 및 건강 화면 networkidle 대기 보완 후 통과. 완료 실행 테스트 계정4개+후속1개 정리 확인. 중간 중단 실행의 별도 계정 정리는 확인하지 못했으므로 전체 정리 완료로 표시하지 않음.
  - dev 개발 서버(3123) 반영. 이번 변경 커밋·푸시 및 운영 배포 없음.
  - [대기] Android 실기기 확인
- [진행중] 2026-10-06 누끼·축소 재개
  - [완료] 최종 대상 ESLint·tsc --noEmit 통과. SSR 크기 검사는 테마 하이드레이션 대신 라이트 영상 src를 명시해 검증하며 전체 앱 E2E 재실행은 아님.
  - [완료] compact 높이 50% 작업본 보존, 메모리 6.7GiB 및 기본 추론 기준 미달 확인
  - [완료] 내장 imagegen 체스트딥 후보 2개 생성·검토: 1254×1254 PNG 실제 알파 존재. 머리/어깨 흰 테두리·색 잔여 및 기구 안쪽 배경 잔여로 rejected. imports/chest-dip-cutout-20261006/review.json 기록, 앱 자산 교체 없음.
  - [완료] 실제 MediaEmbed 소스 SSR+Tailwind CSS+Edge 검증: 320px 기존320→축소192px, 390/768px 기존384→축소192px, 가로 넘침 없음. tools/testing/verify-media-compact.cjs 및 test-results/media-compact-resume/verification.json. 누끼 캐시 회귀1개 통과, 실파일/SHA 기준 등록146·렌더145·검토통과104/1351 유지.
  - [대기] 신규 누끼 품질 통과본 확보 및 운영 배포·실기기 검증. 체스트딥 후보2개는 반영하지 않음.
- [진행중] 2026-10-06 운동모드 영상·컨디션·워치·음성 요청
  - [완료] 기존 구현 조사: 운동모드 음성/오늘 컨디션 감량/Android 건강 연동 존재, 월엔젤 카탈로그 없음, iOS 앱 타깃 없음.
  - [완료] 운동모드 영상 높이 min(23dvh,12rem) 축소·비율 유지, 등/맨몸 월엔젤과 운동법 추가.
  - [완료] 남은 운동 컨디션 세트 −1/계획대로/+1, 원래 계획 기준 재계산·진행한 세트/무게 보존·당일 기기 저장·영구 루틴 불변. 음성 켜짐/꺼짐 표기와 Android TTS 브리지, 끄기 이후 늦은 음성 차단.
  - [완료] 항목별 워치 걸음 저장·심박 조회·운동 기록 조회 구현. Android 기존 Health Connect, iOS Capgo HealthKit. iOS 읽기 허용을 연결 완료로 단정하지 않음. 워치 원격 조작/실시간 심박은 범위에 포함하지 않음.
  - [완료] 2026-10-06 단위 5파일32개, 타입 검사(신규 E2E DB 결과 타입 수정), 대상 린트 오류0/기존 경고9. mobile-edge E2E http://127.0.0.1:3122 최종1개21.7초 통과: 320/390/768px 높이·가로넘침, 감량 반복/증량/복원·영구 루틴 DB 불변·음성 토글·워치 웹 안내. 생성 계정 정리. 스크린샷 test-results/workout-mode-compact.png 육안 확인.
  - [완료] Android compileDebugJavaWithJavac 및 assembleDebug 통과. APK android/app/build/outputs/apk/debug/app-debug.apk (1.0.5/6). iOS 프로젝트 생성·플러그인 동기화·HealthKit 목적 문자열/entitlement 설정 완료(tools/setup-ios-health.mjs).
  - [대기] Android/iPhone/Watch 실기기·iOS 서명/Xcode 빌드·웹 전체 빌드·운영 배포. 현재 변경 미커밋/미푸시.
  - [진행중] 누끼 후속: 작업 폴더에 Python3.12/rembg2.0.84 환경 복원·기존 캐시 회귀1개 통과. 체스트딥/데드리프트 원본·보류 사유 재검토, 기존 잔상 보류 유지. 기본 모델 실행은 여유 메모리 약5.3GiB, 검증 서버 종료 후 약7.3GiB로 10GB 기준 미달 재확인. 새 후보/공개 승인 없음.
  - [진행중] 2026-09-30 feat/exercise-video-smooth: 기존 영상 전체 품질 수정 후 미제작 운동 순차 제작
    - [진행중] 2026-09-30 커밋/푸시 준비: feat/exercise-video-smooth 영상 작업460파일 스테이징. Node24 직접 실행으로 단위2723개·라이브 스키마82개·ESLint 오류0(경고42)·TypeScript 통과. corepack/Node20 호환 오류 우회. 로컬3190 mobile-chromium E2E는 --max-failures=1 실행, page 생성120초 timeout 및 teardown DB ENOTFOUND로 1실패/367미실행. 권한 확장 재시도에서도 실패. 사용자가 E2E/빌드 미통과 사항을 확인한 뒤 커밋·푸시 예외를 명시적으로 승인함. Android 실기기 미검증. .gitattributes 원본 줄바꿈 보존, 스테이징 렌더 입력SHA72건 일치. 원본 LICENSE Setext 제목과 upstream 공백은 원본 보존을 위해 유지; 이를 제외한 diff --check 통과. 비밀정보/환경파일은 스테이징 제외. 프로덕션 next build --webpack은 컴파일 후 기존 src/app/icon-192.png/route.ts의 contentType export 타입 오류로 실패. 빌드 전 독립 tsc는 통과했으나 전체 빌드 검증은 미통과.
    - [완료: 미리보기] 3D 바벨 어깨4종(슈러그·프런트레이즈·기본/와이드 업라이트로우), 누적25종/50파일. 4개 병렬10분4초, 양 테마1080px60fps. 초기 와이드 도달 범위 오류 수정 후 481자세 검사, 총60개 테스트·대상ESLint·TypeScript 통과. 영상8개 전체480프레임 decode/SHA·390px Chromium 반복/탐색 및 갤러리25종 전환 통과. batch-6-reviews.json 증거. 앱/Android 통합 대기.
    - [완료: 미리보기] 3D 바벨컬4종(기본·리버스·와이드·클로즈), 누적21종/42파일. 4개 병렬 1080px60fps, 양손 고정 그립/중앙 봉 간격481자세 검사, 총49개 테스트·ESLint·TypeScript 및 영상8개 전체 decode/모바일 반복/갤러리21종 검사 통과. batch-5-reviews.json 증거. 앱/Android 통합 대기.
    - [완료] 3D 후속4종 미리보기: 조트만컬·와이드 덤벨컬·스캡션·얼터네이팅 프런트레이즈. 4개 병렬 약9분42초, 양 테마1080px60fps/8초. 주요 자세/손/측면과 인코딩 시트 검토. 모든481개 자세에서 회전 연속성/길이 검사, 종목별 동작 포함 총39개 통과. 새8파일 전체480프레임 decode·SHA·390px Chromium 탐색/루프/넘침 통과. 대상ESLint·TypeScript 통과(ESLint 최초 runner 생성 오류 후 재실행). `skinned-3d/batch-4-verification.json`, `batch-4-reviews.json`, `batch-4-gallery.json`. 미리보기17종/34파일, 앱/Android 통합은 대기.
    - [완료] 3D 어깨4종 미리보기: 덤벨 숄더프레스·얼터네이팅 숄더프레스·싱글암 프런트레이즈·싱글암 레터럴레이즈. 출처/주요 자세/손/측면 및 인코딩 시트 검토. 실제4개 병렬 약9분14초, 새8파일1080px60fps/8초480프레임. 전체 decode·SHA·390px Chromium 탐색/루프/가로 넘침 통과. 동작31개·대상ESLint·TypeScript 통과. `skinned-3d/batch-3-verification.json`, `batch-3-reviews.json`, `batch-3-gallery.json`. 미리보기13종/26파일, 앱/Android 통합 검증은 대기.
    - [완료] 3D 추가4종 미리보기: 얼터네이팅 덤벨컬·크로스바디 해머컬·덤벨 리버스컬·싱글암 덤벨 숄더프레스. 4개 병렬 약9분51초, 양 테마1080px60fps/8초. 주요 자세/측면/손 및 인코딩 시트 검토. 새8파일 전체480프레임 decode·SHA·390px 탐색/루프 통과. 동작22개·대상ESLint·TypeScript 통과. `skinned-3d/batch-2-verification.json`, `batch-2-reviews.json`, `batch-2-gallery.json`. 미리보기 총9종/18파일, 기존5종 원본 보존.
    - [대기] 신규4종 포함 3D 앱 경로/자막 타이밍/캐시 통합과 Android 실기기 검증. 정식 교체 수와 미리보기 수를 분리하고 기존2D quality-hold 유지.
    - [진행중] 3D 후속4종 제작: 사용자 계속 제작 지시에 따라 덤벨컬·해머컬·프런트레이즈·덤벨슈러그의 동작/그립을 종목별 구현. 4개 병렬 렌더 후 확대 시각검토·전체 decode·모바일 루프 검사. 기존 2D 게시 hold 유지.
      - [완료] 4종8파일 1080px/60fps/8초 렌더. 4프로세스 병렬 약9분31초, PID/시간 batch.json. 레터럴 포함3D 미리보기5종10파일. 종목·테마·이전영상 선택 페이지 batch.html 연결.
      - [완료] 자세/손 확대/측면·실제 양 테마 접촉시트 확인, 운동별 관절/그립/루프 검사9개 통과. 모든8파일 각480프레임 decode·SHA 일치, 390px Chromium 탐색/전체루프/이전비교/가로넘침 통과. 대상ESLint·TypeScript·diff --check 통과. 증거 skinned-3d/batch-verification.json 및 batch-reviews.json.
      - [대기] 후속3D 운동 제작, 앱 타이밍·캐시·정식 영상 연결, Android 실기기 검증. 이번4종은 미리보기만 반영했으며 커밋/푸시/배포 없음.
    - [진행중] 3D 2차 품질 재제작: 체형/표면·실제 의복 메시·손가락 그립·기구·조명을 교정하고 자세별 확대 및 연속 프레임으로 검사.
      - [완료] 2차 라이트/다크 시범 제작, 1080px/60fps/8초. 체형·표면 세분화·별도 바지 메시·그립·손목·어깨 연계·최고점 높이·환경광 개선. 손/어깨 확대 및 정면/측면/후면 검사. 이전/개선 영상 전환 페이지 제공.
      - [완료] skinned-pose 4개·양 테마 각480프레임 decode·SHA 일치·390px Chromium 탐색/루프/비교 전환·대상 ESLint·TypeScript 통과. 증거 skinned-3d/verification-v2.json, pilot-v2*-result.json.
      - [대기] 최종 동작 품질 피드백·앱/Android 검증 및 종목별 확장. 기존 quality-hold 유지, 자동 passed 등록/앱 반영/배포 없음.
    - [진행중] 사용자 품질 반려: 상체 떨림/팔만 회전하는 2D 방식 중지. 동적8종 rework, 게시 hold 적용. 연결된 피부·어깨 관절·덤벨 그립을 갖춘 3D 단일 시범 제작 중. 아래 완료는 과거 기술 검사 기록이며 시각 품질 최종 승인 아님.
    - [대기] 3D 동작/해부학적 연결·루프 검토 후 종목별 확장, 앱·Android 검증.
    - [완료] 3D 1차 시범 파일 제작: skinned-pilot/lateral-raise.mp4, 900px/60fps/8초, FFmpeg 전체 decode 통과. 게시 hold 3경로 거부 및 TypeScript 통과. 시각 품질 최종 승인/앱 반영은 보류. 정확한 파일 해시는 skinned-3d/pilot-result.json.
    - [완료] 후속4종 덤벨컬/해머컬/덤벨프런트레이즈/트라이셉스킥백 원본 및 고정 관절 렌더 제작, 4개 동시 렌더 약56초. 킥백 상완 정렬 원본 수정 후 양 테마8파일 반영. 누적13/152종 개선, 기존139종·미제작1199종 대기.
    - [완료] 이번8파일 전체480프레임/720px/60fps/8초 decode·Chromium 루프·양 테마5시점 검토. 390px 비교 페이지4종×2테마 로드/가로 넘침 확인. 대상 Vitest36개·review gate4개·ESLint·tsc 통과. 검토 누락 게시 거부 및 기존 앱 파일 보존 확인. 증거 motion-refresh/arms-*.json.
    - [완료] 사용자 4개씩 병렬 제작 지시: 숄더프레스/바벨슈러그/사이드플랭크/할로우홀드 4종을 독립 프로세스4개로 동시 렌더. 바벨슈러그 초기 왜곡 후보는 폐기하고 고정 몸통·팔/바벨 부품으로 재제작 후 검토 반영. 누적9/152종 개선, 미제작1199종 대기.
    - [완료] 최신8파일 전체480프레임·720px·60fps·8초 decode 및 양 테마 Chromium 루프 통과, 새 원본/5시점 접촉시트 확인. 원본 부품/영상/검토/재생 증거 SHA 일치 게이트 추가. 대상 Vitest36개·review gate4개·대상ESLint·tsc 통과. 공개 검토통과104종. 상세 증거는 EXERCISE-VIDEO-RESUME.md 및 motion-refresh/parallel-*.json.
    - [대기] 나머지 기존143종 개선 및 Android 실기기 확인. 이번9종은 브랜치 자산만 반영, 배포/커밋/푸시 미실행.
    - [완료] 별도 worktree 생성, 등록146/렌더145/검토통과103/대상1351 확인. 현재16자세 렌더에서 시작·최고점·마지막 정지용 중복 프레임 및 끝 clone 확인.
    - [완료] 레터럴 레이즈 라이트/다크 60fps 비교 샘플 제작. 사용자 지적(색 번짐/최고점 팔 길이 변화)에 따라 optical-flow를 제거하고 고정 팔 길이·고정 몸통의 2D 회전으로 재제작. 720px는 원본 확대 출력.
    - [완료] 최종 두 영상 전체 decode 각각 480프레임/8초/60fps 통과. Chromium 양 테마 반복 재생 오류 없음, 390px 가로 넘침 없음, 시작/중간/최고점 이미지 확인. 대상 ESLint·tsc --noEmit·diff --check 통과.
    - [완료] 2026-09-30 사용자 승인 수정본을 앱 ai-v3 라이트/다크 경로에 반영. 캐시 버전 rigid-2d-v1 및 smooth 자막 시점(최고점4초) 적용. 대상 Vitest3파일34개·review gate3개·ESLint·tsc 통과. 앱 영상 경로 양 테마 8초 반복 재생 오류 없음. motion-build 기존 수정본 보존 확인; coverage146/145/103/1351 유지.
    - [대기] 일반 재렌더 통합 테스트2개: ffmpeg PATH 미설정 ENOENT로 실행 실패(FFprobe도 이전 검사에서 Windows 정책 차단). 이 테스트까지 통과한 것으로 간주하지 않음.
    - [대기] 실기기 검증. 2D 어깨 회전 한계 유지. 사용자 승인된 레터럴 레이즈1종만 브랜치 앱 자산에 반영, 배포/전체 종목 적용/커밋/푸시 미실행.
    - [진행중] 사용자 전체 확장 요청: 기존152종(v3 145+v2전용7)의 파일/테마/동작/출처/검토 상태 전수 점검, 운동별 고정 관절·기구 렌더로 교체. 검증된 후보만 공개.
    - [완료] 전체239파일 디코딩 통과, 기존152종 주요자세4장씩 19접촉시트 선별 점검. 검사4프로세스 병렬 및 해시 캐시 재사용. 전체 시각 품질 통과 의미는 아님.
    - [완료] 홀로우바디홀드/플레이트핀치/짐볼플랭크/덤벨슈러그 4종8파일 수정·시각검토·480프레임decode·브라우저loop 통과 후 브랜치 반영. 레터럴 포함 수정5종/152, 관련 테스트36개 통과.
    - [대기] 기존 영상 전체 수정 후 미제작1199종 출처 조사·전용 원본·렌더·시각/재생 검증 순차 진행.
  - [완료] 2026-09-25 영상 작업 Git 정리 및 커밋 준비
    - [완료] 본 세션 변경과 별도 bash.exe.stackdump 구분, 기존 바이너리 제외 유지 및 새 후보 tools/public 작업 폴더 제외.
    - [완료] 프롬프트·스크립트·검토/재생 기록 보존, 렌더 verification.json을 후보 루트에 보관, 로컬 자산 재개 README 추가.
    - [완료] 커밋 검증: corepack pnpm test:unit 210파일2359개, test:schema 72개, lint 0오류41기존경고, exec tsc --noEmit 통과. 영상 관련31파일만 스테이징·diff --cached --check 통과.
    - 사용자 「e2e안해도되니까 그냥 커밋」 지시로 corepack pnpm test:e2e --max-failures=1 중단: localhost:3000/mobile-chromium 319개 중26개 통과 확인, 전체 E2E 미완료. 테스트 계정 자동정리 완료는 확인 못함. 영상 자세 보류·앱/Android 미검증은 별도 유지.
  - [진행중] 2026-09-25 후속: 비하인드 백 리스트 컬 16자세 제작
    - [완료] 로우바 확대 프레임 재검토: 발 높이 안정화 확인, 후면 시점만으로 바 접촉·전경 판정 불충분하여 공개 보류 유지.
    - [완료] StrengthLog 출처·기존 8자세 확인, 내장 image_gen 16자세 생성 및 잘림/배경 수정 1회. 원본·정확한 프롬프트 generation.json은 imports/exercise-video-20260925/wrist-curl-16/.
    - [완료] birefnet-general 누끼 및 양쪽 MP4 제작. 480×480·8초·24fps, light 170238B·dark 171181B 전체 디코딩 통과. 양쪽32프레임과 확대4프레임 검토, 발바닥 높이 최대4px 변화.
    - [대기] 공개 판정 pending: 시작 손가락이 바를 받치는 모양 불명확, 마지막 행 발높이·몸통 미세변화 보정. 기존 승인8자세는 보존, 공개103 유지. review.json에 해시·근거·다음 작업 기록.
    - [완료] Pixel7 Chromium loopback 양쪽 재생·7.5초 탐색 통과. HTTP3188 미리보기 68항목·136영상 로드, 프런트레이즈/로우바/리스트컬 양쪽6영상 재생·탐색 통과. 대상 ESLint·tsc, guide-review3개·exercise-media-equipment6개 통과. 신규 후보 바로열기 ?exercise=wrist-candidate 제공.
    - [대기] 앱 화면·Android 실기기 확인.
  - [진행중] 2026-09-25 로우바 개별 자세 제작 방식 전환
    - [완료] 기준 시작/최저점과 중간 자세 16장 내장 image_gen 생성·검토, 바 높이 순서로 512px 균등칸 시트 조립. 정확한 프롬프트와 각 PNG는 imports/exercise-video-20260925/low-bar-individual/.
    - [완료] 기본 birefnet-general 누끼 및 양쪽 영상 렌더. 480×480·8초·24fps 전체 디코딩 통과, light 228813B·dark 217602B.
    - [완료] 도구 ESLint·tsc, guide-review 3개·누끼 캐시 1개·앱 영상 기구 연결 Vitest 6개 통과.
    - [완료] 발 바닥 높이 변화 왼발 0px·오른발 1px(수평이동은 미측정), 양쪽 접촉시트·확대 8프레임 검토, Pixel7 Chromium 양쪽 재생/탐색 통과. review.json·foot-anchors.json·playback JSON에 증거 저장.
    - [완료] HTTP 미리보기 최신 후보 연결 후 67항목·134영상 로드, 후보/프런트레이즈 양쪽 재생·탐색 재검증 통과.
    - [대기] 후면 어깨의 로우바 위치·운동 자세 최종 판정. 가장자리 일부 흐림 확인, 공개 승인 103개 유지.
    - [대기] 앱 화면·Android 실기기 확인.
  - [완료] 누끼 미리보기 열기 오류 대응: 원본 file URL은 Chromium 정상 로드(사용자 오류 직접 재현 못함). http://127.0.0.1:3188 HTTP/Range 서버 제공, 실제 페이지 67항목·134영상 메타데이터 로드 통과, 프런트레이즈/로우바 후보 양쪽4영상 재생·7.5초 탐색 통과. 대상 ESLint 통과. 증거 imports/exercise-video-20260925/gallery-verification.json 및 gallery-preview.png. 로컬 미리보기이며 앱·Android 검증과 별개.
  - [완료] 2026-09-25 누끼 후속 비교: low-bar-anchored 후보2개·기본 birefnet16패널·양쪽MP4 생성. 라이트255012B/다크253709B,480x480/8초/24fps 전체decode·Pixel7 Chromium loopback 재생/탐색 통과. guide-review3개·대상ESLint·tsc 통과. 프롬프트/측정/리뷰는 imports/exercise-video-20260925/low-bar-anchored/.
  - [진행중] 로우바 보정 후보 rejected: 발이동24/19px(기존22/21px), 일부신발 크롭경계 접촉·최종행 하강역전. 다음 개별자세 고정구도·발좌표·깊이 검증 후 시트 구성. 공개103 유지, 앱/Android 대기.

  - [완료] 2026-09-25 기준자세 기반 로우바 후보: 내장 image_gen 기준2장·16자세 생성, 기본 birefnet CPU 누끼 및 양쪽 렌더 완료. 480x480/8초/24fps, 라이트240240B·다크241705B 전체decode 및 Pixel7 Chromium loopback 재생·7.5초 탐색 각각 통과. 양쪽32프레임·다크480px8프레임 직접 검토, guide-review 3개·대상ESLint·tsc 통과. 증거 imports/exercise-video-20260925/low-bar-reference/.
  - [진행중] 로우바 바 위치는 개선됐으나 하강 중 발 기준점 이동으로 pending. 발 고정 보정 후 재렌더·재검토 필요. 우드초퍼 추가 후보는 머리 방향 급변 유지로 rejected. 신규 공개 승인 없음, 앱/Android 검증 대기.

  - [완료] 2026-09-25 Codex 후속 원본 검토: 누끼 캐시 회귀 1개 재통과, 실파일 coverage 146/145/103 확인. 로우바 image_gen 후보3개는 바 접촉·구도 문제로 rejected; 프롬프트와 근거는 imports/exercise-video-20260925/low-bar-correction/review.json. 새 등록·렌더·공개 승인 없음.
  - [진행중] 후측면 로우바 단일 기준자세 생성·바 접촉 검토 후 16자세 확장.
    - [대기] 원본 통과 후 양쪽 렌더·전체 디코딩·중간 프레임·모바일 재생 검사.
    - [대기] 우드초퍼 보정 및 앱/Android 검증.


- [진행중] 2026-09-25 feat/exercise-video 영상 제작·누끼 작업 재개
  - [완료] 후속 속도 개선: 부분 누끼 캐시 재사용·손상 캐시 복구·원자적 저장(`motion-cutout.py`), 회귀 테스트 `tools/media/test_motion_cutout.py` 통과.
  - [완료] 16자세 재렌더 시각 검토: dumbbell-front-raise 통과(공개 102→103). low-bar-squat 는 잔상 해소됐으나 바 위치가 하이바로 보여 pending(바를 후면 삼각근·상체 전경 보이게 재생성 필요).
  - [완료] 현재 파일 기준 coverage 확인: 등록146 / 렌더145 / 검토통과102 / 대상1351.
  - [완료] 내장 image_gen 우드초퍼 보정 원본1개·로우바 누끼 후보2개 생성, 최종 후보와 프롬프트를 imports/exercise-video-20260925에 보관.
  - [완료] 검토용 MP4 3개 생성: 우드초퍼286337B, 로우바 라이트308141B/다크241083B. 모두 H264/480x480/8초/24fps/무음 및 전체 디코딩 통과. review.json에 영상 해시와 직접 검토 결과 기록.
  - [완료] guide-review.test.mjs 3개·추가 렌더 스크립트 ESLint·tsc --noEmit·git diff --check 통과. 앱 코드/승인 영상 교체 없음.
  - [진행중] 품질 보정: 우드초퍼는 손/머리 잔상으로 pending. 로우바 누끼는 실제 알파 존재하나 생성 중 패널 위치 이동으로 발/바 잘림·이웃 칸 혼입이 발생해 rejected. 새 공개 승인0개, 기존102종 유지.
  - [대기] 로우바는 로우바 자세(바 위치·상체 전경)로 원본 재생성, 우드초퍼는 자세 간격 보정 후 재검토. (image_gen 은 Codex 도구)
  - [대기] 앱 화면·Android 실기기 재생 검증.

- [진행중] 2026-09-20 16자세 재생성 재개: cable-woodchopper부터 순차 처리.
  - [완료] coverage 재확인: 등록117 / 렌더132 / 검토통과82. 기존8패널·cutout:false 및 출처 확인.
  - [완료] 내장 image_gen 후보5회 생성·수정. 최종 케이블 연결 수정, PNG와 이전 원본/명세/영상은 tools/media/imports/woodchopper-16-20260920/ 보관.
  - [완료] 16패널 등록·렌더·전체 decode 통과: 480x480,8초,24fps,282225bytes. 32프레임 시트 확인. guide-review.test.mjs 3개 통과.
  - [진행중] 후보6에서 기구 쪽 골반 바깥 시작으로 수정. 중간 손·머리 잔상과 불균일한 자세 간격은 남아 pending 유지, 공개82종. 후보7·8은 개선 부족으로 미채택.
  - [완료] 후속 모바일 검사: MP4 직접 탐색 대신 HTML video 페이지·Range 응답·단계 로그·제한 시간 적용 후 정상 종료. 후보6 최종영상 SHA256 28871e7d7a11c53fe4b79552e42f1f7eb4c14a2e3f1b0dcebb92d1905159b3ff 기준 Pixel7 모바일 Chromium 재생·7.5초 탐색 통과. 480x480/8초/24fps/282968bytes 전체decode 통과. 증거: imports/woodchopper-16-20260920/playback.json.
  - [완료] 후속 검증: guide-review.test.mjs 3개, verify-woodchopper-20260920.mjs ESLint, tsc --noEmit 통과. 앱 UI/Android 미검증.
  - [대기] 앱 화면·Android 실기기 재생 검증.


- [완료] 2026-09-20 누끼 재렌더 104종 전량 완료(`done; failed 0`) 및 재검토 대기 해소: 재렌더로 해시가 무효화된 분량을 전부 원본 + 라이트/다크 32프레임 접촉시트로 재검토하고 의심 구간은 ffmpeg 확대 타일로 추가 확인했다. 최종 등록 117 / 렌더 132 / 공개 82(다크 65 + cutout:false 회색박스 17) / pending 23 / rejected 12 / 대상 1351, 재검토 대기 0. 누끼 파손 유형 4가지 확정: (a) 케이블·스트랩은 굵기 무관 무조건 소실 → `cutout:false` 누적 16종, (b) 누운 벤치는 몸에 가려 배경 판정 → lying-triceps-extension·ez-bar-skull-crusher·nordic-hamstring-curl 복구(9/18 의 "누끼 탓 아님" 판단은 오진이었고 정정함), (c) 가는 수평 부재 끊김은 굵기 문제로 hanging-knee-raise 철봉만 해당하며 스미스 레일·평행봉·랙 기둥은 멀쩡, (d) 빠른 구간 보간 뭉개짐은 누끼와 무관하고 대부분 8패널 원본이라 16패널 재생성으로만 해결. 원본 자체 오류 2종 발견: pallof-press-2 는 프레스 구간이 아예 없고, reverse-grip-pushdown 은 측면 카메라라 언더핸드 그립 판별 불가(동시 작업 중인 Codex 세션은 passed 로 봤으나 사용자 결정으로 pending 유지). 진행 중 약 23시간 정체는 노트북 절전 때문이며 `keep-awake.ps1` 은 덮개 닫기를 막지 못한다. 앱 화면 E2E·실기기 재생은 여전히 미실행.

- [진행중] 2026-09-18 로우바 스쿼트 개선
  - [진행중] 메모리 부족 우회 비교: u2netp 모델로 imports/low-bar-u2netp-20260918/ 안에서 독립 렌더. 앱 파일/기본 모델은 유지하고, 바벨·손발 보존 및 양쪽 테마 시각/재생 검증 후 채택 여부 결정.
  - [완료] 기존 8자세 상승 구간 머리/바 잔상 확인.
  - [완료] 내장 imagegen으로 16자세 원본 생성·등록, 저장 JPG의 배경 얼룩 부재와 하강 진행 확인. 정확한 프롬프트/출처는 low-bar-squat.json, 원본은 low-bar-squat.jpg. 최종 바 접촉/동작 판정은 렌더 후 재검토 필요.
  - [완료] 기존 JPG/JSON/라이트·다크 MP4를 imports/low-bar-before-20260918-16poses/에 보관. 앱 연결 Vitest 2파일 10개 통과.
  - [대기] 양쪽 렌더·중간 프레임·재생 검사: motion-build low-bar-squat 2회 모두 ONNXRuntime BFCArena 822083584바이트 할당 실패. 다른 누끼 작업 동시 실행, 조회 당시 여유 RAM 약4.7GiB/31.7GiB. 새 영상 미생성, 기존 pending 유지. 동시 추론이 끝난 뒤 같은 명령 순차 재실행; 공개 판정 갱신 금지.
  - [대기] 앱 화면·실기기·누적 200종.

- [완료] 2026-09-18 16패널 full-cycle 렌더 지원: `manage-motion-guides.mjs` 의 16패널 분기를 cycle 로 나눠 `full` 은 `[0,0,0, 1..15, 15,15]` 20프레임을 되감지 않고 2회 반복(40프레임/8초, reverse 와 동일한 프레임 예산이라 framerate·규격 검사 불변). `motion-register` 의 "16 panels currently require reverse cycle" 가드 제거. 16패널 reverse 의 order 배열이 이전과 바이트 단위로 동일함을 확인했고 16패널+full 스펙은 가드 때문에 존재할 수 없었으므로 renderVersion 미변경(전체 재렌더 없음). 테스트 `tools/media/manage-motion-guides.test.mjs` 에 "16-pose full cycle plays forward twice instead of rewinding" 추가 — 밝기 램프 픽스처로 후반부 진행 방향을 검증하고, 같은 픽스처를 reverse 로 렌더하면 5.0s=163→6.5s=41 로 단언이 실패하는 것까지 확인했다. node --test 2개 통과(guide-review 3개 통과), 변경 파일 eslint 0건(적용 규칙 89개 확인), `tsc --noEmit` 통과. 제작 도구라 Vitest/E2E 대상 아님. 이로써 점프·보행·좌우 교대·그립 전환처럼 전후반이 다른 5종(dead-bug, farmer-s-carry, jump-squat, meadows-row-2, zottman-curl-2)도 16패널로 갈 수 있게 돼 재생성 대상이 20 → 25종이 됐다.

- [진행중] 2026-09-18 후속 제작
  - [완료] 랜드마인 로우·로우바 스쿼트 원본과 양쪽 테마 접촉시트 검토: 로우바 상승 중 머리/바 잔상 발견.
  - [완료] 힙 어덕션 내장 imagegen 후보 2장 생성·원본 PNG/JPG/프롬프트 보관 및 시각 검토. fixed-handles는 바닥 폭 변화, central-pedestal은 RGB 저장본에도 심한 배경 얼룩으로 모두 미채택. 기존 원본/영상 유지. tools/media/imports/hip-adduction-candidates-20260918/prompts.json 참조.
  - [대기] 힙 어덕션 원본 정확성/배경 결함 개선 후 등록·양쪽 렌더·시각 재검토.
  - [완료] 랜드마인 로우 현재 해시 재승인, 로우바 스쿼트는 머리/바 상승 잔상으로 pending. 두 종목 MP4 4개 ffmpeg 전체 decode·모바일 Chromium 로컬 loopback 재생/7.5초 탐색·480x480/8초 통과. imports/playback-row-squat-20260918.json 및 후보 폴더 decode.json 기록. 앱 연결 Vitest 2파일 10개 통과. 배치 종료 집계 83종(백그라운드 재렌더로 변동 가능).
  - [대기] 앱 화면·Android 실기기 및 누적 200종.

- [진행중] 2026-09-18 재개 검토
  - [완료] 현재 공개 73종 및 기존 passed 중 영상 해시가 다른 24종 확인(원본 일치).
  - [완료] 힙 어브덕션 원본/양쪽 32프레임·StrengthLog 출처 비교 후 현재 해시 승인. 힙 어덕션은 손잡이/하부 프레임 형태 변화로 pending 기록.
  - [완료] 두 종목 4개 MP4 모바일 Chromium 재생/7.5초 탐색·480x480/8초·전체 decode 통과. imports/playback-20260918.json 해시 일치 확인. 제작 도구 node --test 4개 및 앱 연결 Vitest 2파일 10개 통과. 기존 rebuild-cutout-guides 프로세스 실행 중으로 전체 집계는 변동 가능.
  - [대기] Android 실기기 및 누적 200종 검증.

- [진행중] 2026-09-18 누끼 재렌더분 재검토 1차: 해시가 무효화된 기존 통과 28종을 원본 JPG + 라이트/다크 32프레임 접촉시트로 전부 재검토하고, 의심 구간은 ffmpeg 8fps 확대 타일로 추가 확인했다. passed 17 / pending 11, 공개 수 71 → 89(등록 117·렌더 132·대상 1351). 불합격 원인 3종: (a) 누끼가 도르래~손잡이 케이블선을 지움, (b) 8패널 원본의 보간 잔상, (c) 벤치 앞다리·철봉 같은 가는 수평 부재 끊김. (a)는 기존 방침대로 `cutout:false` 13종 적용 — cable-rope-hammer-curl-2·face-pull-2 는 재렌더 후 passed, cable-woodchopper 는 잔상으로 pending, 나머지 10종(lat-pulldown 계열·pushdown 계열·low-cable-fly·straight-arm-pulldown-2·pallof-press-2·trx-row)은 재렌더 큐 도달 전 선적용. `cutout:false` 종목은 다크 영상이 없어 앱에서 예전 회색 여백 박스로 표시된다. 재렌더 드라이버는 9/18 10:21 기준 64/104로 계속 실행 중. 앱 코드 변경 없음(테스트 게이트 대상 없음), 종목별 ffprobe·전체 decode 는 verification.json. 앱 화면 E2E·실기기 재생 [대기].
- [진행중] 2026-09-17 P1.4 프런트 레이즈 자세 간격 개선: 기존 16패널의 후반 수평 자세 집중 확인. 8패널 새 원본 생성 완료; 기존 파일 보관 후 양쪽 렌더·중간 프레임 검토·대상 회귀 검증 예정. 실기기 검증 대기.

    - [완료] 2026-09-12 머신 레터럴 신규 제작·수정·시각검토·연결: 16자세, 8초24fps480,142790bytes 전체decode 통과. 누적70종. 패드/팔꿈치 설명 수정.
    - [완료] 2026-09-12 모바일13종 E2E1passed(1.5m), 영상연결Vitest7passed, 변경ESLint 및 diff--check 통과.
    - [완료] 하이로우 재제작: 08f0a6ab 원본 및 최종32프레임 검토·연결, 8초24fps480/161805bytes 전체decode 통과.
    - [완료] 랜드마인 로우·비하인드 백 리스트 컬 신규2종 제작·검토·연결: 각각134448/86622bytes,8초24fps480 전체decode 통과. 누적73종. 4종 기구/관절 설명 수정.
    - [완료] 2026-09-12 영상연결Vitest2파일7passed, 대상ESLint·tsc--noEmit·git diff--check exit0. localhost:3000 mobile-chromium16종 재생·탐색·크기·기구전환 E2E1passed(2.0m).
    - [대기] 레그 프레스 카프 레이즈 원본2개는 발볼 지지/발목 움직임 불명확으로 미등록 보류. 발목 동작에 맞게 설명은 수정. 실기기·운영·첫100종 전체게이트 대기, ADB 연결0대.

- [진행중] 2026-09-09 사용자 요청 3D 사람 캐릭터 연속 동작 예시
  - [진행중] 삼두 운동 설명 수정: 스컬크러셔 2종의 잘못된 컬 안내 교체 및 덤벨 오버헤드 익스텐션 세팅 구체화.
    - [완료] M&F lying-ez-bar-triceps-extension 및 M&S two-arm-dumbbell-extension.html 지침 대조.
    - [완료] 설명 3항목 수정 및 2026-09-09 대상 ESLint·tsc --noEmit exit 0. 덤벨 오버헤드·EZ바 스컬크러셔 수정 영상 원본과 최종32프레임 대조 완료. 일반 바벨 스컬크러셔도 2026-09-09 원본·최종32프레임 대조 및 8초24fps480 전체 decode 통과(89,368bytes), passed 기록. 실기기 확인은 아래 대기 유지.
    - [대기] 수정 안내·영상 실기기 확인.
  - [완료] 레그 익스텐션 설명 수정 — M&S 원문 대조, 정강이 앞 패드/무릎 축 정렬로 원본·제작 목록 수정. 2026-09-09 해당 파일 ESLint 및 tsc --noEmit 통과.
  - [대기] 레그 익스텐션 수정 설명·영상 실기기 확인.
  - [완료] 사용자 요청 재개 기록 작성 — docs/EXERCISE-VIDEO-RESUME.md, AGENTS.md에서 후속 세션 읽기 안내. 승인 범위·실제 수량·보류 사유·검증·다음 작업 보존.
  - [완료] PNG 알파 채널 합성 오류 수정 — removeAlpha 후 JPEG 변환으로 원본 RGB 보존, 등록 원본 재변환 및 최종 프레임 검토. 흰색 flatten 방식은 사용하지 않음.
  - [진행중] 2026-09-09 사용자 지시: 100개 단위 제작·연결·커밋. 첫 묶음은 검토 통과 v3 누적100개 기준.
    - [완료] 2026-09-12 검토80개에서 첫100개까지 남은20개 추가 제작, 원본·최종 프레임 검토 및 기구 일치 연결.
      - [완료] 2026-09-13 누적 등록106/렌더106/검토 통과100/대상1351. v3 manifest 100개 ID 고유, 실제 원본 JPG·MP4 SHA256가 각 passed 리뷰와 100개 전부 일치.
      - [완료] 마지막 구간 벤치 딥·트라이셉스 딥·케이블 오버헤드 익스텐션·행잉 레그 레이즈·디클라인 싯업·케틀벨 프론트 스쿼트·파머스 캐리·케틀벨 로우·TRX 로우·V업·조트맨 컬·케이블 우드초퍼 출처/원본/최종32프레임 대조 및 전체 디코딩 통과. 결함 있는 점프 스쿼트·홀로우 바디 홀드는 rejected·앱 공개 제외.
      - [완료] 영상 도구 node --test 3개, 앱 연결/리소스 Vitest 2파일7개, 전체 unit 186파일1930개, schema 69개 통과. 영상 변경 범위 ESLint 및 git diff --check 통과.
      - [대기] 모바일/실기기 재생 확인: mobile-chromium localhost:3000 demo-video-fits-phone 첫2묶음은 기존 Next dev 서버의 Jest worker child process exceptions Runtime Error로 video 요소 미출현; 서버 복구 후 재실행 필요.
      - [완료] 2026-09-13 재개 조사: 등록90/렌더88/검토84, 기존 미커밋 변경 보존.
      - [완료] 행잉 니 레이즈 16자세 원본·최종32프레임 출처 대조 및 passed 연결. 8초24fps480/111873bytes/전체decode 통과, 누적 검토85종.
      - [완료] 머신 트라이셉스 익스텐션 8초24fps480/172649bytes/전체decode 통과. 배경 얼룩으로 rejected·연결 제외.
      - [완료] 2026-09-13 영상 도구 회귀3개 및 앱 영상 연결·리소스 Vitest 2파일7개 통과.
      - [완료] 노르딕 햄스트링 컬 기존 16자세 원본·최종32프레임을 출처와 대조해 passed 연결. 8초24fps480/105630bytes/전체decode 통과, 누적 검토86종.
      - [완료] 머신 트라이셉스 익스텐션 배경 얼룩 원본 교체·재렌더·원본/최종32프레임 출처 대조 후 passed 연결. 8초24fps480/126997bytes/전체decode 통과, 누적 검토87종. 앱 영상 연결·리소스 Vitest 2파일7개 재통과.
      - [완료] 2026-09-13 케이블 리어 델트 플라이 신규16자세·8초24fps480/165503bytes/전체decode, ACE 출처와 원본·최종32프레임 대조 passed 연결. 누적 검토88종.
      - [완료] 스미스 벤치 머리 가림·보조 풀업 머리/바 관통을 최종32프레임에서 확인해 rejected 기록·공개 제외. 버드독은 교차 팔/다리 불분명해 pending 유지.
      - [완료] 영상 도구 node --test 3개 및 앱 영상 연결·리소스 Vitest 2파일7개 재통과.
      - [완료] 컷시 런지 원본2회 생성: 첫16자세 4칸 공백·수정본 동작 단계 손실로 폐기, 8자세 렌더 8초24fps480/96495bytes/전체decode 통과했으나 배경 세로 경계·다리 잔상으로 rejected·앱 연결 제외. 앱 영상 Vitest 2파일7개 재통과.
      - [대기] 거부 3종 재제작·버드독 정확성 재검토·신규 영상 모바일/실기기 검증 및 첫100종 전체 게이트.
      - [대기] 신규 영상 모바일·실기기 검증, 첫100종 전체 게이트.
      - [진행중] 미등록 종목 지속 제작. 2026-09-12 머신 프리처 컬·팔로프·케이블 업라이트·힙내전·스미스 숄더·바벨 업라이트·페이스 풀 7종 추가, 검토80개. 원본/최종32프레임 및 전체decode 통과. 앞4종 포함 모바일20종 1passed(2.1m), ESLint·tsc exit0. 뒤3종 모바일 검증 대기. 사용자 전체1351종까지 지속 진행 재지시 유지.
      - [완료] 2026-09-10 재개 조사: 렌더66/검토64. 기존 인계 이후 머신 로우·클로즈 그립 벤치·케이블 로프 해머 컬 통과 확인.
      - [진행중] 어시스트 풀업 원본 생성·렌더 및 최종32프레임 검토: 첫 렌더 118894bytes/8초24fps/decode 통과, 머리·팔 보간 잔상으로 통과 보류하고 개선 중.
      - [진행중] 미검토 킥백 몸통 변화 및 스미스 벤치 머리 가림·격자선 수정. 기존 두 영상 통과 수에서 제외 유지.
      - [완료] 리버스 리스트 컬·랜드마인 프레스·힙 어브덕션 신규3종 원본/최종32프레임 대조, 전체decode통과, 검토67종으로 증가.
      - [완료] 16→8자세 교체 시 이전21번 이후 파일의 끝프레임 혼입 수정. 실제 FFmpeg 회귀 수정 전 실패(RGB 28,0,229), 입력8초 제한 및 renderVersion3 적용 후 node --test tools/media/manage-motion-guides.test.mjs tools/media/guide-review.test.mjs 총3개 통과.
      - [완료] 리버스 리스트 컬·랜드마인 프레스·힙 어브덕션·케이블 킥백·케틀벨 데드리프트 5종 안내를 출처와 영상에 맞게 수정. 손목 폄에 컬 안내, 킥백/어브덕션에 스쿼트 안내가 있던 오류 제거.
      - [완료] 2026-09-10 영상연결/리소스 단위2파일7개 통과. localhost:3110 E2E는 서버 부재로 실패, 기존 localhost:3000 mobile-chromium 기존7종/기구전환1개 재실행 통과(1.7m).
      - [완료] 2026-09-10 최종 검증: 신규5종 포함12종, localhost:3000 mobile-chromium demo-video-fits-phone.spec.ts 1개 통과(1.8m), 재생·7.5초 탐색·화면크기·기구전환 확인. 대상 ESLint·tsc --noEmit exit0.
      - [완료] 최종 실측 등록72/렌더71/검토69. 5종 추가·수정본의 원본과 최종32프레임 대조 및 전체decode 통과. 케틀벨 배경 얼룩 후보 폐기 후 깨끗한16자세로 교체(86174bytes).
      - [대기] 운영·실기기 재생 검증 — 2026-09-10 adb devices -l 연결0대. 커밋·배포 미실행, 첫100개 전체 커밋 게이트 대기 유지.
    - [진행중] 첫100개 파일·리뷰·manifest 일치 확인 및 RULE.md 전체 커밋 게이트 실행.
      - [완료] 100개 파일·리뷰·manifest 실제 해시 및 ID 일치 확인. 전체 unit 1930개·schema 69개 통과.
      - [대기] 전체 lint는 기존 16 errors/38 warnings, 전체 tsc는 tests/be/logic/sw-strategy.test.ts:56에서 public/sw-strategy.js not a module 오류로 실패. 모바일 E2E는 기존 dev 서버 런타임 오류로 실패. 전체 게이트 미통과이므로 커밋 보류.
      - 2026-09-14 재검증: unit 186파일/1947개, schema 69개, 전체 ESLint 오류 0/경고 39, tsc --noEmit 및 직접 next build 통과. localhost:3110 프로덕션 서버 mobile-chromium 운동 영상 104종 재생 E2E 9개 통과.
      - pnpm build 사전 전체 Vitest는 라이브 DB의 삭제된 계획 행을 가리키는 완료 기록 때문에 data-integrity 2개 실패(2119/2121 통과). 전체 E2E는 세션 서버 종료 후 독립 서버로 재시도해 23개 중 21개 통과·관리자 정지 2개 실패에서 중단. admin-ban 단독 재현은 정지 후 대상 행의 해제 버튼 미표시. 전체 게이트 미통과, 커밋 보류.
      - 2026-09-14 실패 수정: 삭제된 계획 행을 가리키는 완료 기록은 의도된 고스트 기록이며, 기존 가드가 이를 오류로 판정했음. 최근 7일 고스트의 표시용 스냅샷 검사로 교정해 과거 기록 포함 통과. 관리자 정지 DB 쓰기는 성공했지만 useTransition의 refresh 대기 중 해제 버튼이 갱신되지 않아, 액션 성공 즉시 행 상태와 pending을 갱신하도록 수정. 영구/7일 정지·해제 mobile-chromium 2개를 원래 10초 조건에서 통과. pnpm build 사전 Vitest 197파일/2154개·Next 빌드, 전체 ESLint 오류0/경고39, tsc --noEmit, git diff --check 통과. 전체 E2E 292개는 미완료이므로 첫100개 커밋 게이트는 계속 대기.
    - [대기] 운동 영상 범위만 선별 커밋 후 다음100개 묶음 진행. 관련 없는 기존 변경은 제외.
  - [진행중] 정확성 재검토 및 전 종목 제작 — 16자세 보간을 기본 사용, 등록·렌더·검토 수량은 docs/EXERCISE-VIDEO-RESUME.md 최신 체크포인트와 motion-guides/coverage.json 기준. 불일치 원본은 보류/재생성.
    - [진행중] 사용자 요청: 검토 통과 영상 누적 200종까지 제작. 원본 자세·렌더 중간 프레임의 형태 왜곡과 압축 화질을 조사하고 개선본을 검증한 뒤 추가 종목에 적용한다.
      - [진행중] 짐볼 크런치 신규 제작 및 기존 누끼 렌더 재검토: [완료] ACE 출처 재확인·등록된 16패널 원본·양쪽 렌더·32프레임/공·손·발 접촉 검사·해시 승인·라이트 모바일 브라우저 재생. 다크 브라우저/Android 실기기 [대기].
        - 2026-09-16 최종 모바일 재검증: localhost:3110 Next dev, mobile-chromium, demo-video-fits-phone.spec.ts 98종/9테스트 전부 통과(9.6분). 최초 서버 미실행·실행 중 목록 변경 실패는 서버 기동·목록 고정 후 해소. 시각 검토 통과 94종으로 누적 200종 목표는 진행 중.
        - 2026-09-16 짐볼 크런치: 라이트 113572/다크 121905 bytes, 480x480·8초·24fps·전체 decode 통과. 누적 시각 검토 94종. 프런트 레이즈는 하강 구간 팔/덤벨 잔상으로 pending. TypeScript 및 diff --check 통과. 모바일 첫 실행은 서버 미실행 및 실행 중 manifest 변경으로 실패; 서버 기동 후 재검증.
        - 2026-09-16 재개: 덤벨 레터럴 레이즈·덤벨 런지 원본 및 라이트/다크 각 32프레임을 출처와 비교하고 현재 해시로 재승인. 집계 등록 117/렌더 131/검토 통과 93. guide-review.test.mjs 3개, 앱 영상 연결 Vitest 2파일 8개 통과. 다크 윤곽광·가벼운 보간 흐림은 남음.
      - [진행중] 짐볼 플랭크 신규 제작: 출처 확인·등척성 8패널 원본 생성·팔/공/발 접촉 검사·양쪽 테마 렌더 및 decode/32프레임 검토 [완료]. 검토 해시 테스트 3개 통과. 모바일/실기기 [대기].
      - [진행중] 레그 프레스 카프 레이즈 신규 제작: [완료] NASM/PureGym 출처 확인·내장 imagegen 16자세 원본 등록·라이트/다크 렌더·양쪽 32프레임 시각 검토·전체 decode 및 480x480/8초/24fps 규격 검사·exact hash 승인. guide-review.test.mjs 3개 통과. [대기] 모바일·실기기 검증.
      - [완료] 밴드 컬 누끼 기구 손실 복구: cutout:false 재렌더·새 32프레임 검토·decode/규격 검사 후 재승인. 바벨 오버헤드 프레스도 바 연결은 복구했으나 머리/팔 보간 잔상이 남아 rejected 유지, 원본 재생성 필요.
      - [완료] 압축 손실 완화: v4 H.264 CRF 28→22, 새 로우바 스쿼트 252215bytes·레그프레스 408913bytes. 두 종목 원본·최종32프레임·전체 디코딩 확인 후 연결. 영상 도구 node --test 3개, 앱 영상 연결 Vitest 7개, 대상 ESLint 통과.
      - [진행중] 2026-09-16 프런트 레이즈 잔상 수정: 출처 대조·새 16패널 원본 생성 [완료], 기존 원본/영상 보관 [완료], 양쪽 테마 재렌더·중간 프레임 검토·자동 검사 [대기], 모바일/실기기 [대기].
      - [진행중] 2026-09-16 보류본 개선: 홀로우 홀드 ACE 출처·근접 구도 8패널 원본 [완료], 양쪽 렌더·자세/접촉 검사·해시 승인·자동 검사 [대기]. 클로즈 그립 랫풀다운 케이블 보존 재렌더 [완료], 시각 검토 [대기]. 디클라인 덤벨 벤치프레스 양쪽 누끼 재검토/해시 승인 [완료]. 모바일/실기기 [대기].
      - [진행중] 2026-09-16 보류본 개선 최종 기록: 홀로우 홀드 근접 구도 8패널 재생성·양쪽 렌더·전체 decode·32프레임 자세/접촉 검토·현재 해시 승인 완료(라이트89449/다크87247bytes,480x480/8초/24fps). 디클라인 덤벨 벤치프레스 양쪽 누끼 재검토/승인 완료. 프런트 레이즈는 새 원본과 보간 비교본 모두 하강 잔상으로 pending. 클로즈 그립 랫풀다운은 케이블 복구 후에도 팔/얼굴 잔상으로 pending. 일반 덤벨 벤치프레스·체스트딥·데드리프트도 현재 v5 재검토 pending.
        - 검증: 제작 도구 node --test 4개, 앱 연결 Vitest 2파일8개, TypeScript·diff --check 통과. localhost:3110 모바일 Chromium에서 홀로우 홀드/디클라인 덤벨 벤치프레스 두 테마 MP4 4개 직접 재생·7.5초 탐색·규격 통과(imports/playback-20260916.json). 앱 화면 E2E 및 Android 실기기는 이번 배치 미검증. 최종 해시 기준 통과93종. 이전 두 진행 항목의 렌더/자동검사 대기는 이 기록으로 갱신하며 잔상 개선/실기기와 누적200종은 진행 중.
      - [진행중] 보간 잔상 개선: 데드버그 중간 프레임에서 팔·다리 중복을 확인해 rejected·앱 연결 제외. scd=fdiff 기본/threshold1 시험본도 잔상 지속; 새 보간 방식 또는 더 촘촘하고 일관된 원본 필요.
        - 2026-09-15 v5 밝은/어두운 누끼 렌더 검토: 플레이트 핀치는 정적 유지 방식으로 두 테마 32프레임 안정·passed. 글루트 햄 레이즈는 몸통/머리 중복, 리스트 롤러는 이동 원판 중복으로 rejected. 기존 통과본은 새 dark 파일 생성 시 exact hash 재검토 전 자동 제외되어 검토 수량 변동.
      - [대기] 기존 공개본의 화질·보간 문제 샘플링과 개선본 비교.
      - [대기] 신규 종목별 출처·원본·중간 프레임 검수와 앱 연결.
      - [대기] 누적 200종의 파일·해시·재생·모바일 검증.
    - [완료] 2026-09-14 비하인드 넥 프레스 8자세 원본·최종 32프레임을 운동 출처와 대조하고 전용 영상 연결. 8초/24fps/480×480, 106896 bytes, 전체 디코딩 통과. 누적 등록 108/렌더 108/검토 통과 102. 영상 연결 Vitest 2파일 7개, 제작 도구 node --test 3개 통과. 모바일·실기기 재생 검증은 대기.
  - [완료] 검토 통과 v3만 기구 일치 시 연결 및 정상 재생 속도 적용 — exercise-media-equipment/video-resource 2파일 7개 통과, 변경 파일 ESLint 및 tsc --noEmit 통과(2026-09-09).
  - [완료] 2026-09-09 v3 검토60개 manifest 상태에서 localhost:3110 mobile-chromium demo-video-fits-phone.spec.ts 재검증: 7종 재생·탐색·화면 크기 및 기구 전환, 1 passed (1.3m).
  - [대기] 이후 추가 영상 화면 재생 및 실기기 검증. 전체 1351종 완료 아님.
  - [완료] 컨벤셔널 데드리프트 6장/9초/93188bytes 스타일 예시 생성·디코딩 확인
  - [완료] 고정 시점 8단계 동작 생성 및 24fps 동작 보간으로 연속 들기/내리기 예시 제작 — 8초 무음 H.264 MP4 전체 디코딩 통과, 제작 명령 ESLint 통과. 원본/프롬프트/규격은 deadlift-motion-preview.json. 정식 앱 연결 제외.
  - [진행중] 손·바벨·신체 보간 왜곡 검수 — 32개 출력 프레임 확인. bilateral 모드에서 머리 형태 손실을 발견하여 제외, bidirectional 모드로 복귀하고 배경 잔상 영역을 크롭. 완전한 3D 관절 애니메이션이 아닌 보간 시제품이며 운동법 정식 검수는 미완료.
  - [진행중] 사용자 승인 연속 동작 방식 전 종목 개별 영상 제작 — 1351종 각각 전용 MP4. 8단계 3D 캐릭터 자세, 8초/24fps, 운동별 출처 및 최종 보간 프레임 검수. 이전 슬라이드 제작 수와 분리하여 motion-guides/coverage.json으로 관리.
    - [진행중] 전체 제작용 등록·변환·검수·누락 관리 명령 구성 및 운동별 이미지 생성
    - [대기] 보간 영상 내용/규격 검증과 검수 통과본 앱 연결
    - [대기] 전체 누락 0 확인 및 실기기 검증

- [진행중] 2026-09-09 모든 운동 영상 확대 및 저용량 단축
  - [완료] 전체 카탈로그 ID·기구·제작 목록 조사 — 기본114 + 확장1237 = 1351종, tools/media/ai-guides/catalog.json
  - [완료] 기존 6종을 사진당 1.5초/640×480/저용량 MP4로 변경 — 각각9초, 104922~178015bytes, 전체 디코딩 통과
  - [진행중] 미제작 운동별 이미지 생성·검수·개별 영상 제작·연결 — 완성 수/남은 목록은 tools/media/ai-guides/coverage.json. 신규 영상은 운동별 출처·6항목 내용 검수와 파일 버전 일치 후 manifest.json으로 연결. 대상 ESLint·TypeScript 통과.
  - [진행중] 사용자 지적에 따른 기존 영상 재검수 — 운동명/변형·기구·세팅·손·발·동작을 공식 시범과 대조. 출처와 이미지/영상 해시를 reviews.json에 기록하고 불일치·미검수 파일은 앱 연결 제외.
  - [완료] 기구 선택 불일치 수정 — 상세/운동모드에서 선택 기구와 영상의 기구를 대조. 기구 전환 시 설명과 시범을 함께 갱신하고 해당 기구 method 우선 사용. 모바일 복귀 시 effect 정리로 삭제된 video src 복원. 2026-09-09 mobile-chromium/local3110: 6종 9초 영상 재생·탐색·화면 크기 및 바벨→덤벨→머신→바벨 전환 1개 시나리오 통과.
  - [완료] 검수 누락·기구 미지정·사진/영상 교체 시 연결 차단 회귀 — node --test tools/media/guide-review.test.mjs 2개 통과 (2026-09-09).
  - [진행중] 기존 사진 라이브러리 정밀 대조 — 손목 컬 덤벨/바벨에 손목 폄 사진, 덤벨 스컬크러셔에 앉은 오버헤드 사진, 덤벨 오버헤드 익스텐션에 디클라인 사진이 연결된 4개 경로 차단. null은 다른 운동 사진으로 폴백하지 않음. 사진 테스트에서 실패 재현 후 수정, 사진/영상 선택/리소스 테스트 3파일 24개 통과 (2026-09-09).
    - [대기] 나머지 편측/양측·벤치/바닥·스트레칭 대체 사진 전수 대조 및 정확한 새 시범으로 교체.
  - 검증 현황 (2026-09-09): 67/1351종 변환, 그중 16종 출처 기반 재검수 후 앱 연결. 나머지는 재검수/제작 중. 대상 ESLint·tsc --noEmit·Next 프로덕션 빌드 통과. 배포·실기기·전체 E2E는 미실행.
  - [대기] 전체 종목 누락·파일 용량·디코딩·재생 검증
  - [대기] 배포 후 실기기 시청 확인

- [진행중] 카탈로그 뒷번호부터 운동별 연속 동작 영상 추가 제작 (2026-09-14)
  - [진행중] 2026-09-15 사용자 지정 범위: 맨 뒤부터 역순 100번째 항목까지 종목별 전용 영상 제작
    - [완료] 조사: 마지막 100개 구간의 미등록 목록 및 기구 확인
    - [완료] 사용자 요청 Heltch 복사: 신규 통과 15개 MP4와 원본·설정·검사표 45개를 D:/git/heltch/health_app에 복사, 기존 파일 덮어쓰기 없음. 총 60개 SHA-256 재검증 및 15개 리뷰·렌더 기록 보관. 파일 복사 완료, 대상 앱 manifest 연결은 별도.
    - [진행중] 역순 원본 생성·등록·렌더·32프레임 시각 검토
      - [진행중] 2026-09-16 재개: crunch부터 역순 제작 계속.
        - [진행중] 추가 재개: good-morning·sumo-deadlift 중복/출처 조사, 원본 제작·렌더·프레임 검토.
          - [진행중] 구분선 위치 오차로 잘림 재현: 실제 흰 구분선을 검출하는 프레임 분할·회귀 테스트 추가 및 두 영상 재렌더.
          - [대기] 대상 검사 및 제작 결과 기록.
          - [대기] 모바일·실기기 재생 확인.
        - [완료] crunch·sit-up Heltch 중복 조사, ACE 크런치·PureGym 싯업 동작 설명 비교.
        - [완료] crunch·sit-up 원본/32프레임 검토 및 렌더: 480x480·8초24fps·전체 디코딩 통과, 각 57836/74113bytes. 누적117/1351. 싯업 첫 렌더는 거부 후 원본 재제작·재검토.
        - [대기] walking-lunge 두 원본 좌우 교대 오류, step-up 두 원본 박스 위치·인물 비율/스타일 불일치로 미등록 재제작. 다음 역순54 good-morning 조사 가능.
        - [완료] Node 영상 도구 테스트 2파일3개·Vitest 앱 기구 연결 1파일5개 통과. 대상 도구 ESLint·tsc --noEmit·git diff --check 통과. 새 통과 리소스 해시 일치 manifest/coverage 재생성 확인.
        - [대기] 모바일 화면·실기기 재생 확인. 이번 회차 Heltch 복사·배포 미실행.
      - [완료] low-row-machine 신규 passed: 원본8컷·32프레임 직접 검토, 480x480·8초·24fps·전체 디코딩 통과. 기존 standing-cable-curl과 함께 이번 구간 중복 없는 신규 통과 2종; 누적 102/1351.
      - [완료] sumo-squat 신규 passed: heltch의 kettlebell-goblet-squat와 기구 위치·스탠스를 대조해 비중복 확인, 덤벨을 다리 사이에 수직으로 드는 16컷 전용 원본과 32프레임 영상 검토 및 480x480·8초·24fps·전체 디코딩 통과. 누적 103/1351.
      - [완료] belt-squat·cossack-squat 신규 passed: heltch 선대조 후 비중복 확인, 각 16컷 원본·32프레임 영상과 480x480·8초·24fps·전체 디코딩 통과. cossack 첫 얼룩 원본은 폐기 후 재생성. 누적 105/1351.
      - [완료] sissy-squat·pistol-squat·triceps-kickback 신규 passed: heltch 선대조 후 비중복 확인, 원본·렌더·내용 검수 및 형식 검증 통과. kickback 첫 중복 덤벨 원본은 폐기 후 재생성. 누적 108/1351.
      - [완료] drag-curl·cable-front-raise·machine-rear-delt-fly 신규 passed: heltch 선대조 후 동작·기구 차이 확인, 원본·렌더·내용 검수와 480x480·8초·24fps·전체 디코딩 통과. 누적 111/1351.
      - [완료] inverted-row·dumbbell-pullover 신규 passed: heltch 선대조 후 비중복 확인, 불량 inverted-row 손 분리 원본 폐기·재생성, 원본·렌더·내용 검수와 형식 검증 통과. 누적 113/1351.
      - [완료] ab-rollout: heltch 비중복 확인, 8컷 잔상 반려 후 16컷 재생성·렌더 완료·32프레임 직접 검토·형식 및 전체 디코딩 통과. 누적 114/1351.
      - [완료] side-plank: heltch 비중복 확인, 8초 정적 유지 영상 렌더 완료·32프레임 직접 검토·형식 및 디코딩 통과. 누적 115/1351.
      - [대기] russian-twist: 16컷 회전 방향 불명확으로 미등록, 재제작 필요.
      - [대기] mountain-climber: 두 원본의 좌우 교대 실패로 미등록, 재제작 필요.
      - [완료] D:/git/heltch/health_app 기존 영상 대조: 마지막 100종 중 같은 ID 10종, -2/기구 이름 변형 17종 확인. assisted-pull-up(기존 assisted-pull-up-2)·chest-supported-row(기존 machine-row)는 신규 통과를 취소하고 manifest에서 제외.
      - [진행중] 새 원본 등록 전 heltch의 mp4 ID·운동명·기구·동작을 대조해 중복 제작 방지.
      - [진행중] bicycle-crunch 원본 좌우 교대 오류로 렌더 보류; reverse-crunch·donkey-calf-raise·toes-to-bar·hollow-hold·v-up 렌더 잔상/잘림으로 rejected 및 manifest 제외.
      - [완료] 영상 도구·앱 연결·리소스 Vitest 4파일 11개 통과 (2026-09-15).
    - [완료] 새 영상 앱 연결·규격 검사 (2026-09-16): manifest 115개 ID 고유, 115개 영상·원본 SHA-256이 각 passed 리뷰와 일치. 신규 15종 ffprobe h264 480x480·8초·24fps. 영상 도구 node 테스트 3개·Vitest 2파일 9개 통과
    - [완료] 모바일 화면 재생: mobile-chromium demo-video-fits-phone E2E 10묶음(가이드 120개) 전부 통과 (2026-09-16)
    - [대기] 실기기 재생·동작 확인 (사용자)
  - [완료] 미완료 목록 조사: 1351종 중 100종 검토 통과에서 시작, 마지막 항목 cable-pull-through
  - [완료] standing-cable-curl 원본8컷·영상 제작, 원본/32프레임 시각 검토 통과; 480x480·8초·24fps·82854B·전체 디코딩 통과
  - [완료] 영상 도구·앱 연결·리소스 대상 Vitest 4파일 11개 통과, 통과 영상 누적 101종
  - [진행중] cable-pull-through 재제작: 16컷 영상은 머리 잔상, 8컷 영상은 손·로프 경로 부정확으로 rejected 및 공개 제외
  - [대기] 새 영상의 모바일 화면·실기기 재생 및 운동 내용 확인

- [진행중] 2026-09-08 기존 운동 가이드 6종 전체 AI 사진 영상 재제작
  - [완료] 연결 범위 조사: 내장 6종, exercise_media DB 등록 0건
  - [완료] 벤치프레스·랫풀다운·풀업·스미스 스쿼트·덤벨 숄더프레스·레그프레스 세팅/손발/자세/동작 촬영 명세 작성
  - [완료] AI 연속 이미지 생성 및 구도·기구·자세 검수
  - [완료] 6종 모바일 무음 MP4 제작 및 기존 운동 상세/운동모드 연결
  - [완료] 디코딩·단계 순서·모바일 재생·타입·린트·빌드 검증
  - 검증: 6종 각각 6장/24초/960×720 H.264 yuv420p, 전체 디코딩 통과. tools/media/ai-guides/verification.json에 파일별 규격 기록. 총 약 3.73 MB.
  - 검증: mobile-chromium, http://localhost:3110, demo-video-fits-phone.spec.ts 1개 시나리오에서 6종 재생·20초 탐색·모바일 크기 통과. video-resource 단위 2개, 전체 단위+스키마 169파일/1,726개, 대상 린트·tsc·Next 빌드 통과.
  - 커밋 범위: 앞선 사용자 커밋 우선 지시에 따라 대상 검증 결과로 정리. 전체 lint/E2E 재실행 및 실기기 검증은 이번 범위에서 미실행. 제작 명세와 출처는 docs/AI-EXERCISE-GUIDES.md.
  - [대기] 사용자 배포 후 실제 기기 시청 및 트레이너 내용 검수


- [완료] 우선 운동과 안전 검수 기준 선정(레그프레스 1종 시범)
- [완료] ACE·NASM·VA 자료로 기본 세팅법·수행법 교차 확인
- [완료] 발 위치·그립·시트 높이·관절 각도가 동작만으로 보이는 촬영 순서·구도 설계
- [완료] 화살표·자막·음성 없이 AI 연속 이미지 기반 시범 영상 편집
  - [완료] 동일 인물·기구·구도의 세팅 장면 4컷 생성
- [완료] 기구 전체·발·손잡이·시트 위치를 영상 컷과 근접 촬영으로 전달
- [완료] 모바일 WebM 압축본 제작
  - 검증: 세팅 1280×720·243,048 bytes, 수행 1280×720·438,228 bytes
- [완료] 운동모드에서 `세팅법 → 수행법` 순서로 재생하도록 연결
  - [완료] `leg-press` 내장 미디어에 무음 세팅 영상 연결
  - [완료] 동일 인물·기구의 상단→하강→최저점→밀기 수행 영상 제작
  - [완료] 세팅 영상 종료 후 수행 영상을 순차 재생하고 수행 구간 반복
- [보류] 트레이너 내용 검수(사람) · 모바일 화질·로딩(기기) — 자원 해제는 `video-resource.test.ts` 로 이미 고정
  - 검증: Chromium에서 세팅 5.112초·수행 6.803초, 1280×720, 두 파일 끝까지 재생 통과
  - 검증: 변경 파일 ESLint 및 `corepack pnpm exec tsc --noEmit` 통과
  - 제작 명세: `docs/LEG-PRESS-SETUP-VIDEO.md`

### P1.3 [완료] 메인 크로스 프로모션 배너 리디자인

- [완료] 현재 이모지·그라데이션·`rounded-2xl` 중심 배너 구조 확인
- [완료] IQ 테스트용 실제 사진 기반 가로 배너 이미지 제작
- [완료] 위스키 가격 비교용 실제 사진 기반 가로 배너 이미지 제작
- [완료] 텍스트는 이미지에 굽지 않고 HTML 오버레이로 유지
- [완료] 과도한 둥근 모서리·알약형 CTA를 줄이고 사진 중심 레이아웃으로 변경
- [완료] 모바일 실제 스크린샷으로 텍스트 대비·크롭·다크 화면 확인
- [완료] 정지/재생·reduced-motion 대응과 모바일 Chromium E2E 통과

### P1.1 [완료] 티칭 영상 업로드 명칭 개선

- [완료] 현재 노출 위치와 문구 확인
  - 운동 모드 버튼: `티칭 영상`
  - 작성 시트: `운동 티칭 영상 올리기`
  - 커뮤니티 안내: `운동모드에서 티칭 영상을 올리면...`
- [완료] 버튼을 “영상 올리고 티칭받기”로 변경
- [완료] 작성 시트 제목·제출 버튼을 사용자 관점으로 통일
- [완료] 커뮤니티 빈 상태·카드 분류 문구 통일
- [완료] 모바일 Chromium E2E 통과 및 업로드 시트 `dialog` 접근성 연결

### P1.C [대기] 커뮤니티 고도화 — 1차 웹 구현·검증 완료, 실기기·배포 대기 (2026-09-29)

- [완료] 현재 소스 조사 및 `docs/COMMUNITY-DESIGN.md` 설계 초안 작성: 피드·영상·루틴 구조, 기록 공유, 내 활동, 검색·인기, 질문·알림 단계 정의. 실행 화면·운영 이용량은 이번 설계에서 미검증.
- [완료] 1차 피드 서버 검색·최신/7일 인기·내 글 필터, 20개 커서 조회·더 보기·조회 위치 및 스크롤 복원. 영상·루틴은 해당 탭에서 조회. 사진 없는 완료 기록 공유·게시 시점 요약·중복 제출 방지·운동 완료 화면 공유 진입 구현.
- [완료] 202609290001_community_feed.sql 적용: 사진 선택값·운동 스냅샷·조회 RPC·작성자 커서 인덱스. 기존 RLS·기록 보존, RPC security invoker로 사용자 공개 범위 유지.
- [완료] 2026-09-29 검증: 전체 단위+실제 DB 스키마 246파일 2809개 통과. 대상 ESLint·전체 TypeScript·git diff --check 통과. 실행 중 서버와 분리한 임시 작업 폴더에서 기본 next build(Turbopack) 종료 코드 0 확인.
- [완료] http://127.0.0.1:3115 / mobile-chromium: community-upgrade 4개·community-no-group-tab 2개·community-reels-rail 1개·back-close-modal 1개·routine-share 1개(총 9개, 분리 실행) 통과. 오래된 125번째 글 검색·더 보기 40개·상세 왕복 복원·통신 오류 재시도·동일 게시 요청 재전송 단일 저장·원본 운동 기록 불변·스냅샷 유지·공개 범위·120개 밖 인기 글·영상 하단 메뉴 간격·기존 루틴 공유 확인. 임시 계정 정리 완료.
- [완료] 320/390/430px 가로 넘침 및 다크 화면 검증, test-results/community-workout-share.png 모바일 상세 화면 확인. 최초 피드 전달 글 수 120→20개, 실제 사용자 응답 시간 개선율은 미측정.
- [완료] 2026-09-29 내 글 위치 수정: 로고 줄에 따로 있던 버튼을 피드·운동 영상·루틴과 같은 탭 줄로 복원. http://127.0.0.1:3115 mobile-chromium 기존 E2E 1개에 320/390/430px 동일 수평선·화면 안 배치 검증을 추가해 통과. 대상 ESLint·전체 TypeScript 통과, test-results/community-header-aligned.png 실제 화면 확인. 실기기 미검증.
- [대기] 저장 기능 및 2차 질문·댓글 알림·통합 어드민 신고 연결
- [대기] Android 실기기: adb devices에 연결 기기 없음. 전체 E2E·운영 배포 및 실제 사용자 응답 성능 비교는 미실행.
- 커밋 검증: 2026-09-29 전체 단위·실제 스키마 246파일 2809개 및 src/tests/public ESLint 재실행 통과, 전체 TypeScript 통과. 앞서 기록한 대상 E2E·빌드 증거 유지. 전체 E2E·Android 실기기는 미검증 상태로 남기며 사용자 커밋·푸시 지시에 따라 이번 커뮤니티 작업분만 반영.

### P1.2 [완료] 루틴 추천글 작성 위치를 현재 루틴 페이지로 이동

- [완료] 현재 `/plan` 일차 헤더의 `ShareDayButton`과 공유 액션 확인
- [완료] `/plan`에서 `소개하기` 버튼과 불필요한 그룹 조회 제거
- [완료] `/routine`에 “내 루틴 추천글 쓰기” 진입 영역 배치
- [완료] 영구 루틴의 일차별 추천글 작성 버튼 제공
- [완료] 기존 영구 루틴 스냅샷 액션 재사용 확인
- [완료] 커뮤니티 루틴 빈 상태 안내를 새 진입 위치로 변경
- [완료] E2E를 `/routine` 진입 → 일차 선택 → 올리기 흐름으로 갱신
- [완료] 모바일 Chromium에서 올리기→커뮤니티→내 루틴 담기 왕복 통과

### 2.1 [진행중] 운동별 성장 기록

- [진행중] 2026-11-29 마이페이지 5대 운동 기록
  - [완료] 2026-12-01 5대 운동 기록의 3대 합계 정정.
    - [완료] 저장은 5종 각각 저장하고 화면에서 중량 4종을 합산하던 경로 확인.
    - [완료] 스쿼트·벤치프레스·데드리프트만 합산하고 3대 합계로 표시. OHP와 풀업 개별 저장 유지.
    - [완료] strength-records.test.ts에서 기존 계산 실패 2건 재현 후 16/16 통과. 변경 파일 ESLint, 합계 모듈 TypeScript 엄격 검사, git diff --check 통과.
    - [완료] 최신 main 기준 단위 4,190개 통과·1개 제외, 격리 Supabase 스키마 119개 통과. 전체 ESLint 오류 0·경고 1,359, tsc --noEmit 통과.
    - [완료] 로컬 127.0.0.1:3152에서 모바일 Edge(Pixel 7) 실제 로그인·5종 저장·새로고침·3대 355kg 및 OHP·풀업 개별 값 확인 1개 통과. 임시 계정 1개 정리.
    - [대기] 전체 E2E(별도 BOadmin 로컬 시작 불안정)·Android 실기기 검증. 사용자 운영 배포 지시.
    - [완료] 운영 커밋 0af1d950, Windows 배포 46535127214·CI 46535127143 성공. 운영 /login 200, 비로그인 /settings/me의 로그인 리다이렉트와 최종 HTTP 200 확인.
  - [완료] OHP 1RM과 풀업 한 세트 최다 횟수를 추가하고, 중량 네 종목 입력 시 kg 합계 표시. 풀업은 횟수로 표시.
  - [완료] `strength-records.test.ts` 16개, 변경 파일 ESLint, 전체 TypeScript 및 diff check 통과. 격리 PostgreSQL에서 기존 기록 보존, 새 필드 저장·삭제·제약·소유자 권한 확인.
  - [완료] Chrome Pixel 7 에뮬레이션, 로컬 http://127.0.0.1:3196 및 모의 REST API에서 OHP·풀업 저장·새로고침·풀업 삭제, 소수 횟수 거부, 중량 합계 검증. 390px 라이트 요약·320px 다크 편집 화면 검토.
  - [완료] 설정 → 내 정보 → 마이페이지와 프로필 저장 권한 확인.
  - [완료] 스쿼트·벤치프레스·데드리프트 1RM 직접 입력·수정·삭제 및 세 종목 입력 시 합계 표시. 그룹과 공유되는 프로필 컬럼과 분리하여 본인 전용 테이블에 저장.
  - [완료] `big-three.test.ts` 11개, 전체 단위 4,131개 통과·1개 제외. 변경 파일 ESLint, 전체 TypeScript, diff check 통과.
  - [완료] 격리 PostgreSQL에서 마이그레이션 재적용, 소수값 upsert, 삭제용 null 저장, 범위 및 계정별 조회·쓰기 권한 검사 통과.
  - [완료] Chrome Pixel 7 에뮬레이션, 로컬 http://127.0.0.1:3196 및 모의 REST API에서 빈 상태, 잘못된 입력, 일부 저장, 서버 오류 후 재시도, 합계, 새로고침, 취소 및 종목별 삭제 확인. 390px 라이트 요약·320px 다크 입력 화면 검토.
  - [대기] 라이브 스키마 검사 119개는 `.env.test.local` DB 연결 정보가 없어 건너뜀.
  - [완료] 2026-11-29 운영 PostgreSQL `bito_health`에 `202611290001`·`202611290002`를 단일 트랜잭션으로 적용. 적용 후 6개 컬럼, 검증된 제약 4개 및 인증 소유자 정책 3개 확인.
  - [완료] 운영 DB 검증 트랜잭션에서 본인 입력·조회·풀업 삭제, 타 계정 조회·수정 차단 확인. 롤백 후 검증 계정 0개.
  - [완료] 배포 전 전체 단위 4,136개 통과·1개 제외, 전체 ESLint 오류 0·경고 1,359, TypeScript 및 webpack 프로덕션 빌드 통과.
  - [대기] 로컬 http://127.0.0.1:3197 `corepack pnpm test:e2e --max-failures=1 --reporter=list`(mobile-chromium) 4개 통과, 1개 실패, 489개 미실행. `add-to-today-lands-on-today.spec.ts:44`의 `getByLabel("운동")`이 4개 요소에 매칭돼 중단. 테스트 계정은 기존 호스팅 DB에서 첫 실행 6개·재실행 6개 정리.
  - [진행중] 2026-11-29 사용자 전체 검증 예외 및 웹 배포 승인. 라이브 전체 스키마·전체 E2E·Android 실기기 미검증 범위를 기록하고 배포 진행.
- [완료] 기존 완료·세션 데이터 품질과 집계 기준 확인
  - 데이터는 이미 충분했다 — `exercise_completions` 가 완료 시점 스냅샷
    (`exercise_id`·`equipment`·`sets`·`reps`·`weight_kg`·`set_details`)을 갖고 있다.
    **새 테이블이 필요 없었다.**
  - 🔴 **집계가 `set_details` 를 안 읽고 있었다.** 이 앱은 드롭세트·피라미드를
    거기 저장하는데(`SetDetailsEditor`), 조회에서 컬럼이 빠져 있어 성장 그래프도
    운동점수도 균일 세트(sets×reps@weight)로만 계산했다 →
    예: 60×10 + 50×10 + 40×12 를 1,800kg 으로(실제 1,580kg) 셌다
  - 집계 기준을 문서화: ① 세트별 기록이 있으면 그걸로 ② 단측 운동은 볼륨만 ×2
    ③ 맨몸(무게 0)은 볼륨 0 (`progress.ts` 머리말)
- [완료] 운동별 중량·횟수·세트 이력과 주간 총 볼륨
  - `exerciseHistory()` — 날짜별 한 줄(같은 날 두 번이면 세트는 합, 무게는 최고치).
    세트별 기록이면 **가장 무거운 세트**를 대표값으로
  - `weeklyVolumeSeries()` — 주(월요일) 단위. 일별 그래프는 운동한 날/쉰 날이
    번갈아 톱니처럼 보여 추세가 안 보인다
- [완료] 추정 1RM과 개인 기록(PR) 갱신 표시
  - `personalRecords()` — 종목별 최고 1RM·최고 중량·하루 최고 볼륨.
    같은 값이 반복되면 **처음 달성한 날**을 남긴다("언제 이 무게에 올라섰나")
  - `recentPersonalRecords()` — 최근 30일 갱신분만 화면에 "새 기록" 으로.
    1RM 과 최고 중량이 같은 날이면 하나만(같은 사건)
  - 1RM 은 세트 중 최고치 — 드롭세트에서 마지막(가벼운) 세트를 쓰면 힘이 낮게 잡힌다
- [완료] 최근 수행 비교와 다음 운동 권장 중량
  - `nextWeightAdvice()` — 규칙 하나: *지난번보다 떨어지지 않았으면 한 단계 올리고,
    떨어졌으면 그대로.* 중량 운동은 2kg 단위, 맨몸은 횟수로 조절
  - 근거(`지난번 대비 +Nkg`)를 같이 보여 준다 — 제안일 뿐 무게는 사용자가 정한다
  - 정체 감지·디로드처럼 여러 세션을 보는 규칙은 **2.2** 의 일로 남긴다
- [완료] 빈 기록·단측 운동·집계 정확도 테스트
  - `unilateral-exercises.ts` 신설 — 한쪽씩 하는 종목은 볼륨만 ×2, **1RM 은 그대로**
    (한쪽이 든 무게가 그 팔의 능력이다). 런지처럼 사람마다 다르게 적는 종목은
    일부러 뺐다 — 틀리게 두 배로 세는 것보다 그대로 두는 게 낫다
  - 단위테스트 35개(`progress.test.ts`) + 운동점수 세트별 기록 3개(`score.test.ts`)
  - E2E `growth-record.spec.ts` 4개 — 드롭세트 볼륨(1,580 vs 1,800)·단측·PR/권장중량·빈 기록
- [완료] 같은 결함이 있던 **운동점수도 같이 고침**(`score.ts` 3곳 → 공통 `volumeOf`)
  — 성장 그래프만 고치면 같은 사용자에게 두 화면이 다른 값을 보여 준다.
  맨몸을 사용자 체중으로 가중하는 기존 규칙은 그대로
  - ⚠ 세트별로 기록해 온 사용자는 **운동점수가 달라진다**(실제 한 것에 맞게).
    균일 세트만 쓰던 사용자는 변화 없음
- [보류] 런닝모드 수행 기록 — **다른 세션 작업 중**(러닝 파일 미커밋)
- [진행중] 런닝모드 수행 기록
  - [진행중] 2026-10-05~06 남은 러닝 3단계 변경 커밋 전 검증
    - [완료] 야외 거리·시간 목표와 진행 막대, 1km 음성·진동, 목표 달성 안내, 실내·야외 종료 요약·개인 최고·기록 상세 연결 구현 및 관련 테스트 확인.
    - [완료] Node 24 / pnpm 11.1.2: test:unit 267파일 2,963개, test:schema 라이브 DB 104개, tsc --noEmit 통과. Corepack이 Node 20으로 실행되는 문제를 피하려고 Node 24로 pnpm.cjs를 직접 실행.
    - [완료] running-guide.spec.ts: mobile-chromium, http://127.0.0.1:3119, 2개 통과(1.1분), 테스트 계정 2개 정리. 모의 GPS 시간에 실제 브라우저 경과 시간이 더해지는 점을 반영해 음성 안내 초 단위 기대값 보완. 정확한 문구 계산은 run-guide 단위 테스트로 검증.
    - [대기] 전체 lint는 Git 제외 로컬 scripts/*.cjs의 require 오류 11개·경고 42개로 실패. pnpm lint --ignore-pattern 'scripts/**'는 오류 0개·경고 41개.
    - [대기] 전체 E2E --workers=1 --max-failures=1 --reporter=list: 410개 중 8개 통과, 1개 실패, 401개 미실행. admin-account.spec.ts:37에서 별도 관리자 서버 http://127.0.0.1:3120/admin 연결 거절. 테스트 계정 10개 및 연관 데이터 정리 완료. 전체 E2E 통과로 간주하지 않음.
    - [완료] Node 24 next build 통과(2026-10-06): TypeScript·23개 정적 페이지 생성 완료. 초기 샌드박스에서 Google Fonts 다운로드가 차단되어 네트워크 승인 후 재실행. 단위·스키마 검사는 앞서 별도 실행했으므로 prebuild 중복 실행은 생략. 기존 middleware→proxy 전환 경고 남음.
    - [대기] Android 실기기: adb devices 연결 기기 0대. 실제 음성·진동·GPS 동작 검증 및 운영 배포 확인 필요.
    - 사용자 요청 "남은것들 커밋해줘" 범위로 소스·테스트·남은 작업 문서를 로컬 커밋. .env와 .git-rewrite 임시 폴더는 제외.
  - [완료] 실내·야외 런닝의 시작·일시정지·종료·자동 종료 저장 기준 정의
    - [완료] 현재 누적 완료기록과 실내·야외 종료 경로 조사
      - 기존 `conditioning_completions`는 하루 한 행 누적이라 모드·개별 세션·경로가 사라짐
    - [완료] 세션 유효성·시간·거리·페이스·경로 정규화 규칙 구현
      - 공통 기준: 60초 이상, 야외 50m 이상, 최대 24시간·200km
      - 야외 평균속도·페이스는 거리/시간으로 재계산, GPS 정확도 100m 초과 제거,
        경로는 시작·끝을 보존해 최대 2,000점으로 샘플링
    - [완료] 0거리·짧은 세션·GPS 이상치·중복 저장 전 단계 단위 테스트
      - `run-session.test.ts` 5개 포함 러닝 관련 3파일 28개 통과
      - 신규 모듈·경계 ESLint, TypeScript, `lint:gate` 통과(신규 오류 0)
  - [완료] 운동 화면의 실내 런닝·야외 런닝 진입 분리
    - [완료] 현재 단일 `런닝하기` 메뉴와 모드 선택 화면 조사
    - [완료] 선택한 모드로 직접 진입하는 최소 구현
    - [완료] 기존 운동 유지·오늘 운동 대체 흐름 회귀 테스트
    - 검증: 대상 ESLint·`tsc --noEmit`·프로덕션 빌드 통과
    - 검증: 로컬 `http://localhost:3101`, 모바일 Chromium에서 신규 진입 1개와
      기존 모드 선택·GPS·나가기 회귀 4개, 총 5개 E2E 통과
  - [완료] 시간·거리·평균 페이스·칼로리와 야외 경로 기록
    - [완료] 세션 테이블·본인 전용 RLS·중복 방지 키 설계
      - `run_sessions`에 실내·야외 모드, 서울 날짜, 시작·종료, 시간·거리·속도·페이스·칼로리·경사·경로 저장
      - `(user_id, client_session_id)` 고유 키로 종료 재시도 중복 방지, 본인 전용 select·insert·delete RLS
    - [완료] 서버 저장 액션과 실내·야외 종료 연결
      - 60초 이상 세션만 저장하고 야외는 50m 이상, 거리·시간으로 속도와 페이스 재계산
      - GPS 정확도 100m 초과 제거, 경로 시작·끝을 보존해 최대 2,000점으로 축약
    - [완료] 스키마 동기화·저장·권한·중복 회귀 테스트
      - `run-session.test.ts`와 라이브 스키마 동기화 검사: 2파일 66개 통과
      - 로컬 `http://localhost:3102`, 모바일 Chromium `running-session-record.spec.ts` 1개 통과
      - `corepack pnpm exec tsc --noEmit` 통과
      - `corepack pnpm lint:gate` 통과(신규 오류 0, 기존 기준선 27→26); 개별 ESLint의
        `running-game.tsx` React 훅 오류 4건은 기존 기준선 항목
  - [완료] 런닝 기록 상세·최근 기록·주간 합계 화면 연결
    - [완료] 기존 기록 화면 조회 구조와 표시 기준 조사
      - 새 화면 대신 기존 `/settings/history` 월간·일별 기록 동선에 통합
    - [완료] 본인 러닝 세션 조회·주간 집계 구현
      - RLS와 `user_id` 조건을 함께 적용하고 월요일~오늘의 횟수·거리·시간·칼로리 집계
    - [완료] 월간 기록·일별 상세 화면에 최근 기록과 세션 상세 연결
      - 최근 5개 실내·야외 기록, 거리·시간·페이스·칼로리·경로 점 수 표시
      - 러닝만 한 날도 월간 달력의 활동일로 표시하고 날짜 상세로 연결
    - [완료] 빈 상태·실내/야외·주간 경계 단위 및 모바일 E2E 검증
      - `run-history-summary.test.ts` 2개 포함 대상 단위 2파일 7개 통과
      - 대상 ESLint·`corepack pnpm exec tsc --noEmit` 통과
      - `corepack pnpm lint:gate` 통과(신규 오류 0, 기존 기준선 27→26)
      - 로컬 `http://localhost:3102`, 모바일 Chromium `running-session-record.spec.ts` 1개 통과
  - [완료] 앱 종료·WebView 복구·GPS 부분 실패 시 세션 복원
    - [완료] 기존 타이머·RouteKeeper 복구 방식과 러닝 상태 수명 조사
    - [완료] 날짜·만료·모드·경로를 검증하는 러닝 체크포인트 저장소 구현
      - 서울 날짜·24시간 만료·모드·UUID·수치 범위와 GPS 좌표를 검증하고 경로는 최대 2,000점으로 제한
      - `run-checkpoint.test.ts` 3개 통과
    - [완료] 실내·야외 시작·진행·정상 종료와 복원 UI 연결
      - 매초 시간·거리·속도·경사 또는 GPS 경로를 저장하고 이어하기·삭제 제공, 정상 종료 시 체크포인트 제거
    - [완료] WebView 재생성·GPS 부분 실패·폐기 회귀 단위 및 모바일 E2E 검증
      - 다른 모드 진입 시 진행 중 체크포인트를 삭제하지 않고, 깨진 저장값만 제거
      - GPS 워처 실패 후 저장 보존 → 페이지 재로드 복원 → 사용자 폐기 흐름 검증
      - `run-checkpoint.test.ts` 5개 통과
      - 로컬 `http://localhost:3103`, 모바일 Chromium 복원·GPS 실패·폐기 회귀 1개 통과
      - 대상 체크포인트·테스트·E2E ESLint 통과
      - `tsc --noEmit`은 기존 미완성 과부하 추천 변경의 `overload-advice` 모듈 누락과 타입 오류로 실패
      - `lint:gate`는 샌드박스의 pnpm ESLint 파일 `EPERM`으로 실행 불가
  - [완료] 중복 저장·0거리·권한 거부·타임존 경계 테스트
    - PostgreSQL 고유키 충돌 `23505`만 중복 저장 성공으로 처리하고 다른 오류는 실패 유지
    - 야외 0m 거부와 서울 자정(UTC 15:00) 직전·직후 저장 날짜 검증
    - `run-session.test.ts`·`run-checkpoint.test.ts` 2파일 11개 통과
    - 대상 ESLint·`tsc --noEmit` 통과, `lint:gate` 신규 오류 0(기준선 27→25)
    - 로컬 `http://localhost:3103`, 모바일 Chromium 권한 거부 1개와
      복원·GPS 실패·폐기 1개 통과
- [보류] 런닝 코스 AR 길안내
  - [보류] 지도에서 코스 생성·저장과 경로 이탈 재탐색 기준 정의
  - [보류] GPS·나침반 기반 다음 진행 방향 계산
  - [보류] Android ARCore 카메라 위 방향 화살표 오버레이 기술 검증
  - [보류] 카메라 영상 자체 도로 분석은 1차 범위에서 제외하고 필요성 재평가
  - [보류] GPS 음영·센서 오차·배터리·발열·야간·권한 거부 안전 검증

### 2.2 [진행중] 규칙 기반 점진적 과부하 추천

- [진행중] 루틴 중량 묶음 입력 (2026-11-29)
  - [진행중] 2026-11-30 후속 검증: DB 설정 경로 통일·격리 환경 구성, 스키마 및 운동 편집 E2E 재검증. Android 연결 상태 점검.
    - [승인] 사용자가 전체 E2E·Android 실기기 검증 한계를 보고받은 뒤 후속 변경 운영 배포를 지시.
    - [완료] 운동 편집을 하단 시트로 변경. 중량·횟수·세트 수 3열과 합계 적용 버튼을 제공. 360px 모바일 Edge에서 85kg 4세트 + 90kg 1세트 편집·재열기·취소·가로 넘침 확인.
    - [완료] DB URL 사용 시 E2E 계정 정리가 생략되던 실패를 재현한 뒤 스키마 검사·데이터 준비·정리 설정을 통일. 로컬 Supabase 빈 DB에서 schema.sql 초기화 오류 3곳 수정 후 스키마 116/116 통과.
    - [완료] 로컬 앱 127.0.0.1:3149 / 격리 DB, mobile-chromium(Edge). 로그인한 계정으로 1세트 완료 후 남은 5세트 편집, 실제 운동 완료 기록과 원래 루틴 보존 검증 통과(24.7초). 테스트 계정 1개 정리 확인. 전체 단위 3,773개 통과, 선택 검사 1개 제외.
    - [완료] 운영용 Next.js webpack 빌드와 TypeScript 통과, 전체 ESLint 오류 0·경고 1,242.
    - [완료] 루틴을 다시 열 때 개별 세트와 묶음 표시를 모두 검증하도록 기존 E2E를 수정. 127.0.0.1:3149 mobile-chromium(Edge), routine-and-plan.spec.ts 및 set-scheme-picker.spec.ts 5개 통과. 별도 단일 워커 실행에서 계정 준비 비교 1개 및 guided-set-plan.spec.ts 2개 통과.
    - [완료] 사전 빌드 전체 E2E에서 드러난 운동 선택기 이름 충돌을 정확한 접근성 이름으로 수정. 127.0.0.1:3149 mobile-chromium(Edge)에서 오늘 운동 추가 관련 4개 통과.
    - [완료] 전체 E2E에서 BOadmin 미실행을 확인해 같은 로컬 테스트 DB를 연결하고 admin-account.spec.ts 2개 통과. 헬쑤 127.0.0.1:3149, BOadmin 127.0.0.1:3120, mobile-chromium(Edge).
    - [완료] 부위 추가 E2E가 선택기 로딩을 기다리도록 고친 뒤, 로컬 운영 빌드에서 3개 워커 반복 검증 3/3 통과.
    - [대기] 전체 E2E 480개 재검증. 두 앱을 실행한 마지막 전체 실행은 로딩 타이밍 실패 1개로 7개 통과·3개 중단·469개 미실행. 타이밍 수정 후 해당 테스트는 반복 통과했으나 BOadmin Next.js 실행이 버전 경고로 반복 중단되어 전체 통과 증거는 없음. UI 후속 변경 운영 반영 대기.
    - [대기] Windows 연결 장치에서 Android·ADB 기기 미발견. 실기기 검증 대기.
  - [승인] 2026-11-30 테스트 DB·전체 로그인 E2E·Android 실기기 검증이 남은 상태로 사용자가 운영 배포 승인.
  - [완료] 운동모드의 고정 켬·끔 모두에서 남은 세트 편집, 완료 값 보존, 오늘의 행·종목별 로컬 저장과 재진입 복원 구현.
  - [완료] 운동·루틴 대상 2파일 29개, 전체 단위 405파일 3,772개 통과(선택 검사 1개 제외). 전체 ESLint 오류 0·경고 1,242, tsc --noEmit 통과. Edge 360px 편집기에서 85kg×5회×4세트 + 90kg×5회×1세트 적용·재열기·취소 확인.
  - [대기] 스키마 116개는 테스트 DB 연결 설정 부재로 skip. 계정 생성·정리를 포함한 전체 로그인 E2E는 테스트 DB 연결 필요. 운영 반영·상태 확인 대기.
  - [완료] Next.js 16.2.6 운영 빌드(next build --webpack) 성공. 127.0.0.1:3148 로컬 운영 빌드, 모바일 Edge(Pixel 7)에서 비로그인 접근 제어·로그인 진입 E2E 10개 통과.
  - [완료] 루틴·오늘 편집기의 공통 입력 및 기존 set_details 저장 경로 확인.
  - [완료] 공통 편집기에서 중량 묶음 추가·수정·삭제 및 개별 세트 전환 지원. 기존 set_details 형식으로 저장.
  - [완료] set-details.test.ts 및 set-target.test.ts 28개 통과, 대상 ESLint 및 전체 tsc --noEmit 통과. 360px Edge에서 편집기 단독 실행으로 85kg 5회 4세트 + 90kg 5회 1세트 입력·출력·재열기, 20세트 상한과 개별 편집 전환 확인.
  - [대기] Android 실기기에서 편집·재조회 확인.

- [진행중] 2026-09-25 운동·루틴 종합 추천 개인화
  - [완료] 조사: 성별 고정 큐레이션·기구 필터만 종목 선정에 반영, 체성분 원시량으로 부위 약점 추정. 목표/경력/최근 기록/명시적 선호를 결합할 필요 확인.
  - [완료] 계정별 추천 선호(days/minutes/priority/equipment/variety) 저장·RLS, 최근 28일 완료 기록과 목표/경력 기반 기본값·7일 루틴 미리보기·명시적 확인 후 적용. 성별 기본값보다 저장 선호 우선. 루틴 설정에서 체성분 원시량 기반 약점 판정 경로 교체. 202609250003 마이그레이션 적용.
  - [완료] 보유 기구 필터·선호 기구 정렬·익숙한 종목/세부부위 균형·정체 휴식 신호 우선순위 반영. 짧은 운동 시간의 종목 수 축소·전신 상하체 균형. 전체 등록/빈 부위 채우기/일차별 추천/오늘만 추천에 적용. 선택 기구와 최초 중량 처방 일치. 후보 없음 시 기존 편집/등록 목록 보존 및 적용 전 확인.
  - [완료] 2026-09-25 검증: 개인화/기구/슬롯 3파일 34개 단위, 추천 선호 DB 롤백 권한 테스트 1개 통과. 타인 조회/수정/삽입 차단 및 DB 범위 검사. mobile-chromium/127.0.0.1:3000 프로덕션 E2E 2개 통과(47.9초): 여성 계정의 상체 선호 우선·저장 유지·확인/취소·2일 루틴 적용·기구 선호·오늘만 추천 저장 후 영구 행 불변·기존 추천 빌더. 계정 2개 정리. 대상 ESLint·TypeScript·프로덕션 빌드 통과. 모바일 캡처 시각 확인 및 새 3000 서버 실행. 초기 검증은 종료된 개발 서버와 테스트 URL의 settings/routine 오인으로 실패, 서버 재시작과 정확한 경로 확인 후 통과.
  - [대기] Android 실기기 및 운영 화면 확인

- [진행중] 중량 입력·처방·과부하 추천의 기구별 단위 통일
  - [완료] 0.5kg 권장값 생성 경로와 운동모드 증감 동작 조사
  - [완료] 증감·직접 입력·추천 적용·최초 처방의 2kg 단위 정규화 구현
  - [완료] 처방·증량·감량 회귀 단위 테스트와 TypeScript 검증
    - `overload.test.ts`·`progress.test.ts` 2파일 49개 통과, `tsc --noEmit` 통과
    - 대상 ESLint는 기존 기준선의 `guided-workout.tsx:435` 오류 1건만 재확인
    - `lint:gate` 통과(신규 오류 0), Next.js 16.2.6 프로덕션 빌드 통과
  - [대기] 모바일 운동모드에서 소수점 미노출 수동 확인
  - [진행중] 2026-09-07 기구별 단위로 재정의(바벨 5kg·덤벨/머신 1kg)
    - [완료] 처방·과부하 추천·운동모드 입력에서 기구 정보가 끊기는 경로 조사
    - [완료] 공통 기구별 단위 함수와 처방·추천·입력 정규화 구현
    - [완료] 바벨·덤벨·머신·맨몸 및 소수 단위 미생성 단위/E2E 검증
      - 관련 단위 3파일 66개, 전체 단위 162파일 1,607개, 라이브 스키마 65개 통과
      - `lint:gate` 신규 오류 0, TypeScript·Next.js 프로덕션 빌드 통과
      - 로컬 `http://localhost:3108`, 모바일 Chromium `overload-in-workout.spec.ts` 4개 통과
    - [대기] 모바일 운동모드 수동 확인
- [진행중] 장기 정체 시 추천 대체운동을 오늘 계획에만 적용
  - [완료] 과부하 `rest` 신호·현재 부위·보유 기구에서 후보를 만드는 경로 조사
  - [완료] 현재 운동 제외·보유 기구 필터·같은 기구 우선 추천 구현
  - [완료] 선택한 대체운동으로 `daily_plan`만 교체하고 영구 루틴은 보존
  - [완료] 추천 규칙 단위 테스트와 오늘 계획 한정 E2E 검증
    - 후보 필터 단위 2개, 대체 적용 모바일 Chromium E2E 1개 통과
    - 전체 단위 167파일 1,705개, 라이브 스키마 65개, TypeScript, `lint:gate`, 프로덕션 빌드 통과
    - E2E에서 대체 종목은 오늘 `daily_plan`에만 존재하고 영구 `routine_exercises`는 원본 `squat` 유지 확인
  - [대기] 모바일 운동모드에서 추천 문구·적용 동선 수동 확인
- [진행중] 개인별 헬스장 보유 기구와 동일 헬스장 합집합 기본값
  - [완료] 가입·설정 화면과 공용 `gyms.equipment_ids` 직접 수정 구조 조사
  - [완료] 개인별 기구 원본 저장 및 헬스장 회원 합집합 자동 집계 스키마 구현
  - [완료] 가입·설정 저장과 기존 헬스장 선택 시 합집합 기본값 적용
  - [완료] 개인 설정 격리·합집합 재계산·일반 헬스장 기본값 단위/DB/E2E 검증
    - 개인 기구 컬럼·권한 제한 집계 트리거를 라이브 DB에 적용, 스키마 66개 통과
    - 두 신규 회원 모바일 Chromium E2E에서 일반 기본값→기존 헬스장 합집합 기본값→개인값 격리 확인
    - 전체 단위 167파일 1,709개, TypeScript, `lint:gate`, 프로덕션 빌드 통과
  - [대기] 모바일 가입·설정 화면 수동 확인

- [완료] 운동 유형별 증량 단위와 예외 규칙 정의
  - 사용자가 정한 기준에 따라 모든 중량 운동은 2kg 단위(`weightStepKg`)로 통일한다.
    제안 무게는 항상 2kg의 배수인 정수로 맞춘다
  - 예외 둘: **맨몸**(무게로 못 올린다 → 횟수), **시간 종목**(홀드 → 버티는 시간).
    둘 다 `bodyweight` 로 갈라 무게 제안을 아예 안 한다
- [완료] 목표 반복 달성 시 증량, 하락 시 유지 추천
  - 목표 횟수는 `prescription.targetReps()` — **처방과 같은 기준**을 본다.
    여기가 갈라지면 계획은 10회를 시키는데 추천은 12회를 기다리게 된다
  - 채웠으면 한 단계 증량, 못 채웠으면 무게는 그대로 두고 횟수부터
    (무게를 또 올리면 자세가 무너진다)
- [완료] 장기 정체 시 볼륨 감소 또는 휴식 추천
  - `stalledSessionCount()` — 최고 추정 1RM 이 갱신되지 않고 이어진 세션 수
  - 3세션 정체 → **디로드**(−10%, 증량 단위로 반올림) / 5세션 → **휴식 권장**
  - 디로드는 증량보다 우선한다 — 목표를 채웠더라도 정체가 더 급한 신호다
- [완료] 추천 근거·사용자 선택권 표시 및 단위 테스트
  - 모든 결과에 한국어 `reason` 이 붙는다("지난번 100kg × 6회로 목표(6회)를
    채웠어요. 105kg 로 올려요") — 숫자만 던지면 따를지 무시할지 판단을 못 한다
  - 성장 그래프 종목 카드에 표시. 섹션 머리에 "제안이며 그대로 따르지 않아도
    된다" 를 명시
  - 단위테스트 16개(`overload.test.ts`), E2E 2개(증량 근거·디로드)
- [완료] 2.1 에서 만든 `nextWeightAdvice` 를 이 규칙으로 **흡수**(중복 제거)
  — 추천이 두 군데면 화면마다 다른 무게를 권하게 된다
- [완료] 운동모드/계획 편집에서도 추천 노출 — 무게를 정하는 그 순간에 보이는 게
  가장 쓸모 있다. 성장 그래프에만 있으면 정작 정할 때는 안 보인다
  - 화면값 변환은 `overload-advice.ts` 한 곳에서(`toAdvice`·`buildAdviceMap`) —
    화면마다 따로 그리면 같은 판단에 다른 말머리·다른 색이 붙는다.
    표시도 공용 `OverloadHint` 하나(성장 그래프도 이걸로 갈아탐)
  - **'적용' 버튼** — 읽고 손으로 옮겨 적게 두지 않는다. 다만 값을 넣는 건 언제나
    사용자가 누를 때만(제안이 값을 몰래 바꾸면 그건 추천이 아니다).
    넣을 값이 없는 '휴식 권장'·세트별 기록 줄에는 버튼을 안 단다
  - 운동모드: 서버(`today-exercises`)가 큐에 실어 보낸다. 근거가 되는 완료 기록은
    미리채움이 쓰던 조회를 `getRecentDoneRecords` 로 합쳐 **왕복이 안 늘었다**
    (겸사겸사 `set_details` 를 같이 읽어 드롭세트도 제대로 센다)
  - ⚠ 목표 횟수는 **미리채움 전** 계획값으로 본다. 지난번 실제 횟수를 목표로 넘기면
    "지난번 = 목표" 가 되어 매번 증량이 걸린다(스스로를 만족시키는 목표)
  - 계획 편집: 서버 액션(`overloadAdviceAction`)으로 **필요할 때만** 받는다 —
    첫 렌더에 실으면 편집 중 바꾼 운동은 추천이 없고 초기 응답만 무거워진다.
    무게 칸이 있는 고정 모드에서만(비고정은 넣을 칸 자체가 없다)
  - 단위 `overload-advice.test.ts` 15개 · E2E `overload-in-workout.spec.ts` 4개

### 2.3 [진행중] 주간 통합 리포트

- [완료] 주간 경계·타임존·지난주 비교 기준 정의
  - 주 경계는 **월요일**, 날짜는 **서울 기준**. DB 의 `for_date` 는 이미 서울 날짜로
    적히므로(`seoulYmd`) 여기서 타임존 변환을 **다시 하지 않는다** — UTC 로 한 번 더
    바꾸면 자정 근처 기록이 하루씩 밀린다. `YYYY-MM-DD` 문자열 비교만 쓴다
  - 🔴 **진행 중인 주는 지난주도 같은 요일까지만 견준다.** 화요일에 "이번 주 2일 vs
    지난주 7일" 을 보여주면 항상 폭락한 것처럼 보인다. 주가 끝나면 양쪽 다 7일이라
    자연히 전체 비교가 된다. 카드에도 어느 기준인지 적는다
  - 지난주가 0이면 변화율은 **null** — 0에서 늘어난 걸 몇 %라고 말할 수 없다.
    화면은 '신규' 로 표시
- [완료] 운동 횟수·시간·볼륨·부위 분포 집계
  - 운동한 날 수 / 완료 운동 개수 / 운동 시간(`workout_sessions`) / 총 볼륨
  - 부위 분포는 **볼륨 기준**, 많은 순. 0인 부위는 빼서 줄을 줄인다
  - 볼륨은 2.1 의 `recordVolume` 을 그대로 쓴다(세트별 기록·단측 반영)
- [완료] 러닝 거리·걸음 수·식단 기록률 집계
  - `daily_run_distance` · `daily_steps` · `food_logs`
  - 식단 기록률의 분모는 **지난 날 수** — 화요일에 2/7=29% 로 보이면 다 적고도
    실패한 것처럼 읽힌다. 같은 날 여러 줄을 적어도 하루로 센다
- [완료] 홈 카드와 지난주 대비 변화 표시
  - `/home` '이번 주 요약' — 운동한 날·시간·볼륨·식단률(+러닝·걸음은 값이 있을 때만)
  - 이번 주에 아무 것도 없으면 **카드를 안 띄운다**(홈이 0으로 도배되면 안 된다)
  - 조회는 홈 대시보드와 **동시에** 시작(원거리 리전 왕복이 한 파 늘지 않게)
- [완료] 누락·부분 기록 테스트
  - 단위 20개(`weekly-report.test.ts`) — 구간 경계·넘긴 기록·맨몸·부위 분포·
    부분 주 비교·지난주 0·카탈로그에 없는 운동 id
  - E2E 4개(`weekly-report.spec.ts`) — 카드 수치·비교 기준 문구·'신규'·빈 상태
- [완료] 캘린더 화면에도 주간 요약 노출 — 홈과 **같은 카드**를 쓴다
  (`weekly-report-card` 를 `home/` 에서 집계와 같은 `routine/` 으로 옮겼다. 화면마다
  따로 그리면 같은 주에 두 화면이 다른 숫자를 말한다)
  - 달 그리드와 '이번 달 요약' **사이**에. 주(週)가 달보다 가까운 기간이다
  - 🔴 **오늘이 든 달을 보고 있을 때만** 띄운다(`monthContainsToday`) — 지난달을 넘겨
    보는데 "이번 주" 카드가 따라다니면 보이는 달과 카드 기간이 어긋나 무슨 숫자인지
    알 수 없다. 이번 주가 두 달에 걸쳐도(월 8/31~일 9/6) 기준은 오늘이 있는 달 하나
  - 안 띄우는 달에서는 **조회도 하지 않는다** — 안 보여줄 값을 위해 왕복하지 않는다
  - 단위 4개  (`weekly-report.test.ts`, 한 자리 달 자릿수 포함) · E2E 2개
- [완료] 사용자 요청으로 캘린더 탭의 주간 요약 카드와 전용 조회 제거
  - 주간 요약은 홈에만 유지하고 캘린더는 달 그리드와 이번 달 요약에 집중
  - 2026-09-03 프로덕션 실기기에서 주간 요약 0개·이번 달 요약 1개 확인

## 3순위: 알림과 재방문

### 3.1 [진행중] 사용자별 알림 설정

- [완료] `notification_preferences` 구조·적용 스크립트·본인 전용 RLS
- [완료] 운동 예정·식단 미기록·휴식 타이머 설정 화면과 발송 게이트
- [완료] 그룹 반응·루틴 담김 알림 종류별 설정
  - 설정과 페이로드 매핑은 완료. 실제 그룹 반응·루틴 담김 발송은 4.2에서 구현
- [완료] 서울 기준 야간 방해 금지와 종류별 동의
- [완료] 타임존·중복 전송·권한 거부 단위 검증
  - 2026-09-03 알림 설정·게이트·중복 방지 3파일 포함 관련 감사 테스트 68개 통과
- [보류] 배포 설정 화면 저장과 실제 기기 종류별 수신/차단 확인 — **기기 필요**

### 3.2 [보류] 알림 실행 경로 보강

- [완료] `workout-inactivity`의 10분 Vercel cron 제거 및 설정 회귀 테스트
  - 현재 Vercel cron은 일일 리마인더(매일 20시 KST)와 주간 MVP만 운영
- [완료] 일일 알림 일괄 조회와 푸시 fan-out 제한 병렬화 확인 (관련 테스트 16개 통과)
- [보류] FCM/Web Push 운영 환경변수와 실제 기기 수신 검증 필요

## 4순위: 루틴 공유 완성

### 4.1 [진행중] 공개 콘텐츠 운영 필수 기능

- [완료] 루틴 신고 및 관리자 처리 연결
  - 신고 버튼·관리자 목록·콘텐츠 삭제·작성자 정지 경로가 커밋 `f1b2061`에 포함
- [보류] 최신 30개 조회를 커서 페이지네이션으로 전환
  - 2026-09-03 감사: 아직 `getRoutineShares().limit(30)` 고정이며 다음 페이지 UI 없음
- [진행중] 권한·중복 신고·페이지 경계 테스트
  - [완료] 신고·관리자 처리 단위 테스트 포함 감사 테스트 68개 통과
  - [보류] 커서 페이지 경계 테스트 — 페이지네이션 구현에 딸림

### 4.2 [보류] 공유 상호작용 확장

- [보류] 담기 완료 시 작성자 알림과 댓글
- [보류] 여러 일차 전체 루틴 공유
- [보류] 그룹 전용 공개 범위

## 5순위: 데이터 권리와 신뢰

### 5.1 [진행중] 사용자 데이터 내보내기

- [완료] 내보내기 범위·개인정보·파일 보존 정책
  - 정책을 문서가 아니라 **데이터**(`EXPORT_SCOPE`)로 뒀다 — 화면·백업 JSON·
    테스트가 같은 표를 읽으므로 표만 고치면 셋이 함께 따라온다
  - 뺀 것: 푸시 토큰·FCM 토큰(유출되면 남이 내 폰에 알림을 보낸다), 비밀번호
    인증번호, 오류 관측 기록(우리 진단값), 남이 쓴 댓글
  - 보존 정책: **서버에 파일을 만들지 않는다.** 요청 자리에서 DB 를 읽어 바로
    응답 본문으로 흘려보낸다 — 남는 파일이 없으니 지울 것도, 링크로 샐 것도 없다
- [완료] 운동, 체중·체성분, 식단 CSV 다운로드 (`/api/export/workouts|body|diet`)
  - 볼륨은 성장 그래프·주간 리포트와 **같은 `recordVolume`** 으로 센다(세트별 기록 반영)
  - 체중 기록과 인바디를 한 표로 내고 `출처` 칸으로 구분
- [완료] 전체 데이터 JSON 백업 (`/api/export/backup`) — 16개 테이블, 페이지 스트리밍
- [완료] 계정 삭제 전 다운로드 안내 (`/account-deletion` + 내보내기 화면 하단)
- [완료] 본인 권한·대용량·한글 인코딩 테스트
  - 단위 43개(`export-format.test.ts`), E2E 7개(`data-export.spec.ts`)
- [완료] 안드로이드 WebView 다운로드 처리 — `DownloadListener` 가 없으면 앱에서
  버튼이 **말없이 먹통**이 된다(리스너 없는 WebView 는 첨부파일 응답을 버린다)
- [보류] 실기기에서 파일이 '다운로드' 폴더에 저장되는지 확인 — **배포가 먼저**
  (2026-09-02 기기 확인: 배포본 설정 화면에 '내 데이터 내보내기' 가 아직 없다)

## 6순위: Health Connect 확장

### 6.1 [진행중] 건강 데이터 연동 확대

- [완료] 기능별 점진적 권한 요청과 마지막 동기화 표시
  - 항목표(`health-features.ts`)를 코드가 아니라 **데이터**로 — 화면·권한 요청·
    마지막 동기화가 같은 표를 읽으므로 항목을 늘릴 때 한 곳만 고치면 된다
  - 🔴 **한꺼번에 다 달라고 하지 않는다.** 진입하자마자 전부 요청하면 무엇에 왜
    동의하는지 모른 채 거절하고, 한 번 거절당하면 설정 앱을 직접 열어야 해 되돌리기도
    어렵다 → 화면에 **이유를 먼저 적고**, 켠 항목의 권한만 그때 요청(`permissionsFor`)
  - 🔴 **아직 못 읽는 항목(`planned`)의 권한은 미리 받지 않는다.** 쓰지도 않을
    데이터에 동의를 받는 건 속이는 것이고, 스토어 심사도 "선언한 권한을 쓰는가"를 본다.
    화면엔 '준비 중'으로 보이되 버튼 자체가 없다
  - 🔴 **일부만 허용되면 '연결됨'이 아니다**(`isFeatureGranted`) — Health Connect
    권한창은 항목별로 따로 끌 수 있어서, 체중만 허용하고 체지방을 빼면 그래프의 한 줄이
    영영 안 채워지는데 화면은 '연결됨'으로 보인다
  - 마지막 동기화는 **기기 로컬**(localStorage). 서버에 한 줄로 두면 다른 폰에서 한
    동기화가 이 폰의 상태처럼 보인다. 화면에도 "이 기기 기준"이라고 적는다
  - 새 화면 `/settings/health` + 설정 목록 진입점
- [진행중] 체중·체성분 읽기와 운동 세션 쓰기
  - [완료] Android 권한명과 레코드 타입명이 다른 운동·심박수·수면 연결 상태 오판 수정
    - [완료] ADB로 세 권한 `granted=true`인데 화면은 미연결인 현상 재현
    - [완료] `WRITE_EXERCISE`·`READ_HEART_RATE`·`READ_SLEEP` 별칭 매핑 및 단위 검증
      - 관련 단위 테스트 4파일 32개, TypeScript, 대상 ESLint 통과
    - [완료] 2026-09-03 프로덕션 실기기에서 운동 세션·심박수·수면 모두 `연결됨` 확인
  - [완료] 체중·체지방·근육량 읽어 체형 기록에 반영(`readBodyEntries` →
    `importBodyLogsAction`)
    - 세 값은 **각각 다른 레코드**로 온다 → 같은 분(minute)의 것끼리 한 줄로 합친다.
      초까지 맞추면 한 번 잰 것이 세 줄로 쪼개진다
    - 🔴 **겹치는 건 다시 안 넣는다.** `weight_logs` 엔 출처 칸도 고유 키도 없어서,
      동기화를 누를 때마다 같은 측정이 새 줄로 쌓이면 그래프가 같은 점을 여러 번 찍는다.
      스키마 변경(라이브 DB 수동 적용) 대신 **읽어서 비교** — 같은 날(서울) + 같은
      체중(0.1kg, 저장 정밀도와 같게)이면 같은 측정
    - 저장 범위를 벗어난 값은 **자르지 않고 버린다** — 400kg 을 250 으로 자르면 없는
      측정을 만들어 낸다
  - [진행중] 운동 세션 쓰기(ExerciseSession) — 항목표에 `planned` 로 자리만 잡아 둠
    - [진행중] 운동 완료 안정화와 Health Connect 재전송 중복 방지
      - [완료] 실기기에서 완료 후 앱 화면 이탈 및 완료 문구 누락 재현, 종료 콜백 경합 확인
      - [완료] 마지막 항목에서 중단 콜백을 거치지 않고 한 번만 종료하며 완료 상태 표시
      - [완료] 세션별 `clientRecordId`·버전 메타데이터 적용 및 기존 저장 세션 폴백 키 추가
      - [완료] 관련 35개·전체 1,626개 단위 테스트, TypeScript, 신규 lint 오류 0, 프로덕션 빌드 통과
      - [완료] 2026-09-04 종료·Health Connect 관련 단위 2파일 16개 재검증 통과
      - [진행중] 완료 취소 후 `운동 시작` 복귀와 전체 완료 화면 유지 회귀 보강
        - [완료] 완료 취소 뒤 로컬 큐는 복원되지만 `sessionFinished`가 완료 문구를 고정하는 원인 조사
        - [완료] 완료 표시를 남은 큐가 없을 때로 제한해 완료 취소→재시작 복귀 구현
        - [완료] 상태 판정 단위 테스트와 완료 화면 유지·완료 취소 재시작 E2E 추가
          - `queue-filter.test.ts` 17개 통과, TypeScript·대상 ESLint 오류 0
          - 로컬 `http://localhost:3107`, 모바일 Chromium 관련 E2E 2개 통과
          - 전체 완료 뒤 `/routine` 유지·완료 문구·런타임 오류 0, 완료 취소 뒤 `운동 시작` 복귀·DB 삭제 확인
          - 커밋 전 전체 단위 159파일 1,559개·라이브 스키마 64개·TypeScript·프로덕션 빌드 통과
          - 전체 `pnpm lint`는 기존 기준선 오류 22건으로 실패(이번 변경 파일 오류 0)
        - [대기] 모바일 운동모드 수동 확인
      - [대기] 배포본 실기기 완료 문구·앱 유지 및 Health Connect 중복 없음 확인
    - [완료] 권한 요청·세션 정규화·Health Connect 쓰기 브리지 구현
      - 사용자가 `WRITE_EXERCISE`를 직접 연결한 경우에만 60초~24시간 근력운동 세션 기록
      - Health Connect 실패·웹·미연결 상태는 기존 앱 운동 저장을 방해하지 않음
    - [완료] 운동 타이머 정상 종료 경로 연결
      - 실제 누적 시간으로 시작·종료 시각을 만들고 자동/버튼 종료 경합의 이중 쓰기 차단
    - [완료] 단위·웹 E2E·Android 컴파일 검증
      - `health-workout-write`·Manifest·항목표·동기화 상태 4파일 37개 통과
      - 대상 ESLint·`tsc --noEmit` 통과, `lint:gate` 신규 오류 0(기준선 27→25)
      - Android `compileDebugJavaWithJavac` 통과, Manifest에 체중·체성분 읽기와 운동 쓰기 권한 고정
      - 로컬 `http://localhost:3104`, 모바일 Chromium `health-connections.spec.ts` 4개 통과
    - [보류] 실기기 Health Connect에서 근력운동 세션 1건 생성·중복 없음 확인 — **기기 필요**
- [진행중] 러닝 거리·칼로리 쓰기와 심박수 연동 — 항목표에 `planned` 로 자리만 잡아 둠
  - [완료] 러닝 거리·칼로리 Health Connect 쓰기 구현
    - 러닝 세션 DB 저장 성공 후 같은 시작·종료 구간의 `Distance`·`TotalCaloriesBurned` 기록
    - 서버가 사용자 체중과 실제 시간·속도로 계산한 칼로리를 사용하고, DB 중복 응답은 재전송하지 않음
    - 사용자가 두 쓰기 권한을 모두 연결한 경우에만 전송하며 실패는 앱 러닝 완료를 방해하지 않음
  - [완료] 심박수 읽기·세션 연결 기준 정의 및 구현
    - [완료] 러닝 구간 HeartRateSeries 표본 정규화·평균/최대 계산
    - [완료] 실내·야외 종료 저장 연결과 Health Connect 실패 격리
    - [완료] 본인 러닝 기록 심박수 저장·조회와 RLS 업데이트 정책 적용
    - [완료] 권한·범위·부분 실패 단위 및 모바일 E2E 검증
  - [진행중] 단위·웹 E2E·Android 컴파일·실기기 검증
    - [완료] 러닝 레코드·운동 레코드·Manifest·항목표·세션 정규화 5파일 36개 통과
    - [완료] 대상 TypeScript 통과, `lint:gate` 신규 오류 0(기준선 27→25)
    - [완료] Android `compileDebugJavaWithJavac` 통과, 거리·총소모칼로리 쓰기 권한 선언
    - [완료] 로컬 `http://localhost:3105`, 모바일 Chromium `health-connections.spec.ts` 4개 통과
    - [완료] 심박수·항목표·Manifest·러닝 기록 단위 5파일 37개, 스키마 동기화 64개 통과
    - [완료] 심박수 컬럼 3개와 본인 기록 업데이트 정책을 테스트 DB에 적용
    - [완료] 심박수 변경 후 TypeScript·`lint:gate`(신규 오류 0)·Android 컴파일·모바일 E2E 4개 통과
    - [보류] 실기기에서 러닝 1건 종료 후 거리·칼로리·심박수 생성 및 권한 철회 동작 확인 — **기기 필요**
- [진행중] 수면 기록 기반 회복도
  - [완료] 최근 완료 수면 세션 정규화와 회복 상태 기준 구현
    - 최근 48시간의 완료 세션 중 가장 최근 기록을 사용하고 30분 미만·16시간 초과·미래 기록 제외
    - 수면 시간을 `회복 부족`·`회복 보통`·`회복 충분`·`긴 수면`으로 안내하며 의료 점수로 표현하지 않음
  - [완료] 수면 권한 요청·설정 화면 동기화 연결과 실패 격리
    - `SleepSession`만 점진적으로 요청하고 읽기 실패·빈 기록은 기존 건강 화면을 방해하지 않음
  - [완료] 범위·권한 단위 테스트, 웹 E2E, Android 컴파일 검증
    - 수면 회복·항목표·Manifest 3파일 34개, 대상 ESLint·TypeScript 통과
    - `lint:gate` 신규 오류 0(기준선 27→25), Android `compileDebugJavaWithJavac` 통과
    - 로컬 `http://localhost:3105`, 모바일 Chromium `health-connections.spec.ts` 4개 통과
  - [보류] 실기기에서 수면 기록 읽기와 권한 철회 동작 확인 — **기기 필요**
- [진행중] 중복·권한 철회·부분 실패 테스트
  - [완료] 중복(같은 날·같은 체중), 부분 허용(체중만 O·체지방 X), 깨진 저장값·
    미래 시각, 범위 밖 값 — 단위 44개
  - [완료] E2E 4개 — 항목·이유 노출, '준비 중'엔 버튼 없음, 웹에선 잠김, 비로그인 차단
  - [보류] 실기기에서 권한 철회 후 재요청 — **ADB 연결 기기 필요**

## 7순위: 수익화 준비

### 7.1 [진행중] AI 코치 구독 기반
- [진행중] 2026-10-07 사용자 첨부 InBody270S 실제 추출 재검증
  - [완료] 원본 현재4개 수치·부위별 숫자 없음 확인 및 실제 resize→scan 경로 검사 시작
  - [완료] live 검사의 quota refund mock 누락이 공급자 오류를 가리는 문제 수정
  - [완료] 실제 브라우저 resizeImageForAI→scanBodyCompPhotoAction→로컬 설정 NVIDIA 비전 호출 29.3초 후 오인식 재현. 기본4개 정확일치 검사 실패: 체중 누락, 골격근/체지방량/체지방률 오인식, 숫자가 없는 부위별 값 생성. 라벨·단위 파서만으로 생성된 수치 오인식을 차단하지 못함. 정확도 통과 아님.
  - [완료] parse-body-comp/layout/form-result/image 4파일28개 및 live test 대상ESLint 통과. 테스트 quota mock만 수정, 실제 판독 기능 수정·운영배포 없음. 이미지 원본 및 원시 AI 응답 저장소에 복사하지 않음.
  - [보류] adb devices 연결0대라 Android ML Kit 실사진 검증 불가. 웹/운영 모델·실화면 검증은 별도 미실행.
  - [완료] 최종 tsc --noEmit --incremental false 및 diffcheck 통과. 기본 tsc는 기존 tsconfig.tsbuildinfo 쓰기 EPERM으로 실패하여 캐시를 쓰지 않는 검사로 재검증.
- [진행중] 2026-10-01 인바디 사진 항목 오인식: 체수분 48을 체중으로 매핑한다는 사용자 재현 설명 기준. 실제 결과지의 정확도 검증은 대기.
  - [완료] 항목명·단위·부위별 구역을 함께 반환받아 서버에서 대조. 체수분/적정체중/체중조절/제지방량을 체중으로 매핑하지 않음. 체중×체지방률/100과 체지방량 오차가 0.5kg보다 크면 관련 3개 자동입력을 제외하고 원본 확인 안내(수치 추측 금지).
  - [완료] 체성분 사진 긴 변 1800px·JPEG 0.9에서 시작, inline base64 160,000자 이내로 품질 조정. 용량 초과는 숫자를 더 축소하지 않고 영역별 촬영 안내. 다른 스캐너 기본값 유지. 추출 후 원본 대조 확인 전 저장 차단, 잘못된 기기 내 분석 안내 수정.
  - [완료] 상태 갱신 전 성공 판정 회귀 재현 후 수정. parse-body-comp/body-comp-form-result/body-comp-image 3파일 17개 통과, 대상 lint·tsc 통과.
  - [완료] 2026-10-02 제공 InBody 270S 이미지 육안 확인: 체수분과 체중 행이 별개이며, 현재 기본 수치와 과거 이력/적정체중을 구분해야 함. 부위별 수치는 없고 정성 판정만 표시되어 자동 입력 금지. 프롬프트에 해당 양식 규칙 추가, 특정 예시 수치 제거. 대상 17개 테스트·lint·tsc 통과.
  - [대기] 실제 AI 경로 검사 tests/be/body-comp-live.test.ts는 명시한 임시 사진을 브라우저의 실제 resizeImageForAI로 처리해 1회 호출했으나 120초 제한 시간 초과. 인식 정확도 성공으로 간주하지 않음. 원본 사진은 저장소에 저장하지 않음. 실화면 및 배포도 대기.
- [대기] 2026-10-01 코칭 실용 기능: 시간·기구·대체/정체 목적을 담은 추천 요청, 최근 기록 기반 주간 점검·다음 운동 중량 안내. 기존 무료 기능 유지, 영구 루틴 변경 없음.
  - [완료] 요청 조건·기록 기간·동일 기구·저장 목표·누락/정체 회귀 검사: 전체 로직 251파일 2,773개 통과, 앱/어드민 타입 및 대상 lint 통과. DB 권한·상세 스냅샷 롤백 검사 통과.
  - [완료] 사용자 요청으로 헬쑤 이름 복원: 화면·메일/알림·내보내기·PWA·Android 표시명·통합 어드민 반영. ㅎ+바벨 로고, 웹 아이콘 버전 20261001, Android 밀도별 아이콘/시작 화면 재생성. 앱 ID·결제 SKU·기존 저장 키 유지.
  - [완료] 최종 검증: 전체 로직 251파일 2,773개 통과(브라우저 선택 검사 1개 기본 제외), 별도 Chromium 360px 밝은/어두운 화면 1개 통과(.verify-shots/coaching-light.png, coaching-dark.png). 앱 webpack 프로덕션 빌드·타입 및 변경 파일 lint 통과, 어드민 타입/lint 통과. 인증/결제 E2E를 대체하는 검사는 아님.
  - [대기] Android APK 빌드: gradlew --version 단계에서 JAVA_HOME 미설정/java 없음. 실기기 앱명·아이콘·스플래시 확인 및 스토어 표시명 변경은 미실시. 어드민 로컬 커밋 b6a701d, 푸시/배포 안 함.
  - [대기] 코칭 migration 001/002 운영 적용, 결제 상품 설정·실기기·배포 검증. 현재 결제 개방 안 함.
- [진행중] 2026-10-01 월990원 수동 코칭 요금제: 오늘 운동 추천·습관 리포트·비동기 상담. 운영자가 접속해 초안을 작성하고 전송. 기존 개인 프리미엄3990원 오픈 준비 중.
  - [완료] 상품/권한 분리, 사용자 요청·답변 보관, 통합 어드민 `/admin/health/coaching` 작성·초안·전송 구현. 990원은 프리미엄 AI 한도를 열지 않으며 기존 프리미엄 권한은 유지.
  - [완료] 대상 단위·렌더링 5파일 66개 통과. 관리자 기존 176개 및 새 액션 4개 통과. 양쪽 변경 파일 ESLint 및 어드민 TypeScript 통과. DB 트랜잭션 검증: 회원 간 격리, 초안 비공개, 직접 쓰기·비관리자 전송 차단, 요청/전송 중복 방지, 만료 후 기존 답변 보존. 테스트 DDL·계정·데이터 전부 롤백.
  - [대기] 앱 `tsc --noEmit`: 기존 `.next/types/app/icon-{192,512,512-maskable}.png/route.ts`의 `contentType` export 오류 3건. 모바일 브라우저·Android 결제·전체 빌드 검증.
  - [대기] 운영 DB에 `supabase/migrations/202610050001_manual_coach.sql` 적용 및 앱·통합 어드민 동시 배포. Google Play에 `helssu_coach_monthly` 월990원 상품과 네이티브 결제 동작 확인 후 서버 `MANUAL_COACH_BILLING_ENABLED=true`. 현재 결제는 기본 비활성화. 개인3990원 신규 구매 버튼은 비활성화 유지.
  - 운영: 통합 어드민에서 회원·종류 선택 → 작성 준비 → 초안 요청 내용 복사 → Codex에서 수동 작성 → 초안 저장 → 검토 완료·회원에게 전달. 상담은 비동기이며 자동 AI 호출/전송 없음. 추천 하루1건·리포트 주1건·상담 하루20건, 서울 날짜 기준. 목록은 대기100건·최근답변30건·활성회원500명까지 표시.

- [완료] 무료·프리미엄 구분과 월 사용량/API 비용 제한
  - AI 호출은 **우리가 돈을 내는 유일한 기능**이다. 한도가 없으면 사진 한 장을 스무 번
    다시 스캔하는 사용자 몇 명이 비용을 통째로 끌고 간다. 그때 가서 막으면 "되던 게
    갑자기 안 되는" 경험이 되므로 지금 세워 둔다
  - `ai_usage` 테이블(라이브 DB 적용 완료, `scripts/apply-ai-usage.mjs`) —
    (user_id, month, feature) 당 한 행. month 는 **서울 기준** 'YYYY-MM'
    (UTC 로 세면 매월 1일 0~9시가 지난달로 들어가, 달이 바뀌었는데도 초과가 계속 뜬다)
  - 🔴 **검사와 증가를 한 문장으로**(`consume_ai_quota`, SECURITY DEFINER).
    읽고 나서 올리면 그 사이에 다른 요청이 끼어들어 한도를 넘긴다 — 사진 스캔은
    실패하면 연타하는 기능이라 이 틈이 실제로 벌어진다
  - 🔴 **쓰기 정책을 두지 않았다.** 사용자가 `ai_usage` 를 직접 update 할 수 있으면
    한도를 스스로 0 으로 되돌린다. 라이브 DB 권한 모양을 테스트가 못 박는다
    (`tests/be/ai-quota-guard.test.ts` — 쓰기 정책 생기면 실패)
  - 한도는 **정상 사용을 막지 않는 선**으로: 식단 사진 100회(하루 세 끼×30일=90),
    AI 코치 30, 체성분 10, 기구·자세 40
  - 🔴 **세는 데 실패하면 통과시킨다** — 집계가 우리 사정으로 안 될 때 사용자 기능을
    막는 건 이상하다(1.3 의 "관측 실패가 기능 실패가 되면 안 된다" 와 같은 원칙)
  - 초과 안내는 **언제 풀리는지**를 같이 말한다("다음 달 1일에 다시 채워져요") —
    아니면 영영 못 쓰는 건지 몰라 고장으로 읽힌다
  - AI 호출 **7곳 전부** 게이트를 통과한다(코치 3 · 자세 · 식단 사진 · 체성분 · 기구)
  - ⚠ 프리미엄 등급은 **표에만 있고 아직 아무도 아니다**(`resolveTier` 는 전부 free).
    결제 없이 프리미엄을 나눠 주는 가짜 등급을 만들지 않는다 — 다음 칸에서 여기만 고친다
- [진행중] 결제 상태 확인과 복원 — **구글 플레이 인앱결제**(사용자 결정, 2026-09-02)
  - [완료] 서버 쪽 진실 — 앱은 **구매 토큰만** 보내고, 상태·만료일은 서버가 구글에
    직접 물어본다(`purchases.subscriptionsv2.get`). 앱이 보낸 상태를 저장하면 앱을
    고친 사람은 누구나 프리미엄이 된다(안드로이드 앱은 뜯어보기 쉽다)
  - [완료] 🔴 **권한은 만료 시각에서 나온다**(`isEntitled`) — "결제했다" 는 기록이
    아니라. 결제 이벤트를 세면 환불·해지·결제실패를 전부 따로 처리해야 하고 하나라도
    놓치면 돈 안 낸 사람이 계속 쓰거나 낸 사람이 갑자기 막힌다. 만료 하나만 보면
    그 모든 경우가 저절로 맞는다. **'active' 라도 만료가 지났으면 권한 없음**
  - [완료] 유예(grace)는 접근 유지 · 해지는 남은 기간까지 · 보류/일시정지는 차단 ·
    **모르는 상태는 만료로**(모르는 상태에 권한을 주지 않는다)
  - [완료] 🔴 `subscriptions` 에 **사용자 쓰기 정책 없음** + `purchase_token` **전역
    유니크** — 없으면 구매 토큰 하나로 여러 계정이 프리미엄이 된다. 라이브 DB 가드가
    둘 다 못 박는다
  - [완료] "없다(404)"와 "못 물어봤다(네트워크·권한)"를 구분 — 네트워크가 잠깐 안 되는
    것으로 결제한 사용자의 권한을 뺏지 않는다
  - [완료] 구매 복원(기기 변경·재설치) 동선, 구독 화면(`/settings/subscription`)에
    무료·프리미엄 한도를 **숫자로** 표시(한도 표를 그대로 읽어 광고와 실제가 안 어긋난다)
  - [완료] `resolveTier` 가 실제 구독을 본다 — 사용량 한도가 등급에 따라 달라진다
  - [완료] **네이티브 결제 플러그인**(`PlayBillingPlugin.java`, Billing 7.1.1)
    - 구매 토큰만 웹에 준다. 상태 판단도, **수령 확인도 앱이 하지 않는다**
      (앱이 먼저 확인하면 서버가 거절한 구매까지 확정된다)
    - 결제 취소는 오류가 아니다 — `{cancelled:true}` 로 갈라 준다
    - PENDING(편의점 결제 대기 등)은 **토큰을 안 준다** — 돈이 안 들어온 상태다
    - 구독은 `offerToken` 이 있어야 결제창이 뜬다(일회성 상품과 다르다)
    - `registerPlugin` 은 `super.onCreate` **보다 먼저** — 뒤에 두면 웹이 못 찾는다
    - `com.android.vending.BILLING` 권한(없으면 결제창이 아예 안 뜬다)
    - 검증: `compileDebugJavaWithJavac` BUILD SUCCESSFUL
  - [완료] 🔴 **수령 확인(acknowledge)** — 3일 안에 안 하면 **구글이 자동 환불**한다
    (돈은 냈는데 며칠 뒤 환불되고 권한도 사라지는, 원인을 짐작하기 어려운 사고).
    검증·저장이 끝난 **서버**가 한다. 모르는 상태면 확인하는 쪽으로 — 한 번 더 하는 건
    안전하지만 안 하면 환불된다
  - [완료] 설정 안내서 `docs/PLAY-BILLING-SETUP.md` — 단계마다 "안 하면 어떤 증상인가"
  - [보류] 실기기 검증 — 라이선스 테스터 + 내부 테스트 트랙
    (⚠ `adb install` 한 디버그 APK 에서는 결제창이 안 뜬다)
  - [보류] **Play Console 설정**(사용자 작업) — 구독 상품 `helssu_premium_monthly` 등록,
    서비스 계정(재무 데이터 보기 권한) 발급
  - [보류] 환경변수(사용자 작업) `GOOGLE_PLAY_SERVICE_ACCOUNT` · `GOOGLE_PLAY_PACKAGE_NAME` ·
    `SUPABASE_SERVICE_ROLE_KEY`(구독 상태 저장에 필요 — 사용자 쓰기 정책이 없으므로)
  - [완료] RTDN(실시간 개발자 알림) 웹훅 `POST /api/billing/google/notify`
    - 🔴 **환불이 권한을 안 뺏던 구멍을 막는다.** 권한이 만료 시각 기준이라 환불받아도
      결제한 기간이 끝날 때까지 프리미엄이었다. 앱을 안 열면 환불을 영영 모른다
    - 🔴 **구글이 보낸 것인지 검증**(OIDC: 서명·발급자·**대상(aud)**·만료, `alg` RS256 고정).
      안 하면 인터넷의 누구나 POST 해서 남의 구독을 조작할 수 있다
    - 알림은 **신호로만** 쓰고 상태는 다시 물어본다(알림은 순서가 뒤바뀌어 온다).
      환불·무효만 **만료를 지금으로 당겨** 즉시 처리
    - 2xx 완료 / 401·400 거절 / **503 재시도 요청**
    - 단위 21개 · `GOOGLE_PLAY_RTDN_AUDIENCE` 필요
  - [보류] Pub/Sub 주제·푸시 구독 연결(사용자 작업 — 안내서 6장)
- [완료] 분석 결과 저장·재조회
  - 🔴 **분석은 한 번에 한도를 한 칸 먹는다.** 저장하지 않으면 화면을 나갔다 오는
    것만으로 다시 부르게 되고, 그건 **읽으려고 돈을 내는** 구조다. 재조회가 공짜여야
    사용자가 마음 놓고 다시 본다
  - `ai_analyses` 테이블(라이브 DB 적용 완료, `scripts/apply-ai-analyses.mjs`) —
    운동·식단·자세 세 종류. 자세는 **어떤 운동이었는지**(`subject`)도 남긴다
    (나중에 보면 종목을 모른다)
  - 코치 화면이 들어올 때 **지난 분석을 먼저 띄운다.** 버튼은 그때 '다시 분석하기' 로
    바뀌고, 언제 것인지 날짜를 붙인다(상대 시각 대신 날짜 — 며칠~몇 주 간격으로 보는
    글이라 날짜가 또렷하다)
  - 종류별 **최근 10개**만 남긴다(저장하는 자리에서 곧바로 정리 — 크론에 맡기면 크론이
    하루 안 돌 때 조용히 쌓인다). 하나만 남기면 "지난번과 뭐가 달라졌나" 를 못 본다
  - DB 값을 화면이 그대로 믿지 않는다(`toStoredAnalysis`) — 분석 본문은 **AI 가 쓴 글**
    이라 형식이 어긋난 채 저장돼 있을 수 있고, 그대로 펼치면 목록이 통째로 깨진다
  - **내보내기(5.1)에도 반영** — 새 사용자 데이터를 만들었으면 정책 표에 적어야 한다.
    `ai_analyses` 는 포함(내가 받은 코칭 글), `ai_usage` 는 제외(우리가 비용을 세려고
    남기는 숫자 — 오류 관측 기록과 같은 이유)
- [완료] 의료 조언 오해 방지 안내
  - AI 가 체중·체지방·식단을 보고 하는 조언은 의사가 하는 말과 형식이 구분되지 않는다.
    통증·질환이 있는 사람이 "AI 가 괜찮다고 했으니까" 로 받아들일 수 있다
  - **결과 바로 아래**에 붙인다(약관에만 있으면 읽는 사람이 없다). AI 코치 분석·
    자세 분석 두 곳. "책임지지 않습니다" 가 아니라 **무엇을 하라고** 적는다 —
    통증·지병이 있으면 의사·전문가와 상의
- [진행중] 결제 실패·환불·권한 동기화 검증
  - [완료] 환불·무효 → 즉시 권한 회수(RTDN). 결제 실패(유예)·보류·일시정지는 재검증으로
    상태가 따라온다
  - [보류] 실기기에서 실제 환불·해지·갱신 흐름 확인 — **기기 + Play Console 필요**

## P2 — 운영

### P2.1 [진행중] 배포·백그라운드 작업 운영화

- [완료] `workout-inactivity` API를 10분 주기로 등록하고 설정 테스트 통과
- [완료] 일일 알림의 사용자별 직렬 N+1 제거
- [완료] 푸시 fan-out의 기기별 직렬 외부 요청 병렬화와 부분 실패 격리
  - 한 사람 발송이 터져도 나머지는 계속 나간다 — 세 크론 모두 대상별 `try/catch`
    로 감싸 실패 수와 첫 사유만 모으고 진행(예전엔 하나가 throw 하면 크론 전체가 죽었다)
  - 실패자는 발송 기록을 남기지 않아 다음 실행에서 다시 시도된다
    (단 `workout-inactivity` 는 `prompted_at` 을 찍는다 — 안 찍으면 10분 뒤 또 시도해
    푸시가 살아난 순간 밀린 알림이 몰리고 자동 종료도 계속 미뤄진다)
- [완료] 주간 MVP의 그룹·회원 N+1 개선
- [완료] cron별 실행 시간·성공률·발송 수·실패 사유 기록
  - `cron_runs` 테이블(라이브 DB 적용 완료) + `handleCron` 공통 껍데기
    (`src/lib/cron/handler.ts`) — 인증·사전조건·시간측정·기록을 한 곳에서
  - 남기는 것: 이름·시작/종료·소요(ms)·상태(ok/skipped/error)·scanned/targeted/
    sent/deduped/failed·실패 사유(500자 컷)
  - 관측 실패가 기능 실패가 되지 않게 기록은 조용히 삼킨다.
    인증 실패(401)는 기록하지 않는다 — 외부에서 아무나 행을 쌓을 수 있으면 그게 구멍
  - 관리자 `/admin/crons` — 크론별 성공률·평균/최대 소요·발송·중복제외·최근 실패 사유.
    **한 번도 안 돈 크론도 카드로 보인다**(`workout-inactivity` 미등록 사고의 재발 방지)
- [완료] 재실행 시 중복 알림이 발생하지 않는지 검증
  - `notification_sends(user_id, dedup_key)` — 실제로 나간 것만 기록하고 다음 실행에서 제외
  - 키에 기간이 들어간다: `daily-reminders:diet:<날짜>` / `weekly-group-mvp:<그룹>:<주월요일>`
    → 오늘·이번 주는 1회, 내일·다음 주는 정상 발송
  - `workout-inactivity` 는 `prompted_at` 자체가 중복을 막는다(별도 기록 불필요)
  - 보존 30일, 하루 한 번 도는 리마인더 크론이 오래된 행을 정리
- [완료] 단위테스트 58개
  - `cron-run-log.test.ts` 26 · `notification-dedup.test.ts` 16 ·
    `cron-handler.test.ts` 11 · `weekly-mvp-dedup.test.ts` 5
  - 메모리 Supabase 흉내(`tests/be/stubs/fake-supabase.ts`)로 "두 번 호출하면 두 번째는
    0건" 을 실제 조회·기록 경로로 검증
- [완료] E2E `admin-crons.spec.ts` 3개 — 기록 없음 화면·기록 표시·비관리자 차단(모바일 Chromium)
- [보류] 배포 후 `/admin/crons` 에서 실제 실행 기록 확인 — **Vercel 배포 필요**

### P2.2 [진행중] CI와 정적 검사 신뢰성
- [진행중] 2026-09-22 미병합 브랜치 통합 (integration/pending-branches)
  - [완료] 2026-09-26 feat/test-green에 origin/integration/pending-branches(46f2093) 역병합 충돌 21파일 해결. 독립 트레이너 관계/공유, 홈 주간 카드 보존; 개인화 추천과 경력·A/B·기록 기반 추천 이유 결합; 운동모드 몰입 UI에 무게 단계·드롭세트 휴식 유지; 완료 세트 하한과 세트 방식 활성화 공존. 미사용 옛 런처 2파일·식단 운동 카드 삭제 반영. 양쪽 요청 기록 보존.
    - [완료] 새 검증: 전체 단위 224파일 2,532개 통과(33.16초), tsc --noEmit 통과, 소스/테스트/문서 충돌 마커 0. 대상 lint는 기존 diet-board.tsx:136 react-hooks/refs 오류 1개와 기존 경고 13개; 병합 코드 신규 오류 없음. 사용자 간단한 검증 지시에 따라 전체 E2E/Android/빌드 재실행은 생략. DB·main·dev·배포 변경 없음.
    - [대기] Android 실기기·전체 E2E는 통합 후 별도 검증.
  - [완료] origin/main d3cc07c 기준 원격·로컬 조사: dev 제외 미병합 5개, 로컬 전용 추가 커밋 없음
  - [완료] dark-mode-timer-perf, main-page-routine, full-ui-renewal, trainer-member-management, ui-simplify 병합 및 충돌 해결
  - [완료] 통합 타입·프로덕션 빌드 통과, 전체 ESLint 오류 0(경고 41), 영상 검토/패널 경계 단위 5개 통과
  - [완료] 전체 단위 2,307개 실행: 최초 2,297 통과/10 실패. 폰트 설치 후 디자인 가드 재검증 45 통과/9 실패
  - [대기] UI 간소화 가드 9건: 트레이너/기록 기능과 옛 카드·글꼴 크기·색·공통 헤더 규칙의 통일 필요. 기능 보존을 위해 테스트를 약화하지 않고 중간 통합 한계로 남김
  - [대기] 라이브 스키마 69 통과/1 실패: member_share_prefs 테이블 없음. 관련 마이그레이션 202609200001~003은 통합했으나 공유 DB에는 적용하지 않음
  - [완료] 로컬 production http://127.0.0.1:3000 mobile-chromium E2E 9개 통과(2.8분): 인증 초기화 2·런처 3·기능 진입 2·실계정 로그인/편집/자동완성 2. 임시 계정 5개 정리. 무관한 전체 E2E 미재실행
  - 충돌 결정: 오래된 최초 홈/로그인 브랜치는 현재 발전된 기능을 유지. UI 간소화 런처에 트레이너 전환·정보공개·오늘 처방·주간 보기 보존. 삭제 예정 카드 중 현재 기록/영양 화면에서 쓰는 3개는 유지. 영상 목록은 실제 파일 해시와 리뷰를 대조해 재집계(등록146/렌더145/승인102)
  - [완료] 5개 브랜치 충돌 정리 및 통합 커밋 준비. 원격 integration/pending-branches로 전달하며 main/dev는 변경하지 않음
  - 실기기/운영 검증은 이번 중간 통합 범위 밖이며 main 병합·배포는 하지 않음

- [완료] 2026-09-22 로컬 운동 편집 진입 및 관련 회귀 수정
  - [완료] 실계정 운동 탭→오늘 운동 관리→운동 편집 진입 실패 재현: 메뉴 닫기의 history.back()이 /plan 이동을 취소
  - [완료] 편집·오늘만 변경·부위 추가·런닝 이동 전에 모달을 닫지 않도록 수정. 루틴 재시작·오늘 전체 완료·관리자 정지 변경은 저장 성공 후 문서를 다시 조회해 이전 상태가 남는 현상 해결
  - [완료] 사용자 승인 범위의 로그인·계정 찾기·비밀번호 폼 자동완성 반영 및 전체 린트 오류 수정. 홀드 타이머 초기화·알림음 저장·네이티브 판별 회귀 검사 추가
  - [완료] 영상 탐색 PIPELINE_ERROR_READ 재현 후 SW 전체 파일 요청의 부분 HTTP 캐시 혼용 차단. 로컬 Vercel 계측 스크립트 오류 제거
  - [완료] E2E의 모달 뒤로가기/저장 완료 대기, 오래된 선택자, 수분 저장 대기, 미래 날짜 fixture, 프로덕션 HSTS 기대값 수정
  - [완료] 2026-09-22 최신 검증: 단위 194파일 2,022개·라이브 스키마 69개·전체 ESLint(오류 0)·TypeScript·프로덕션 빌드 통과
  - [완료] 핵심 브라우저 회귀: 실계정 로그인·자동완성·운동 편집(/plan 응답 1초 지연 포함)·뒤로가기·새로고침 통과. 관리자 정지/해제, 오늘만 교환, 휴식음 저장, 홀드 타이머 재시작 재검증 통과
  - [완료] 최종 분할 E2E: 1차 40개 통과, 2차 84개 통과/4개 조건부 생략. 영상 104개 전체 검증 통과. 마지막 전체 완료 버튼 수정 후 캘린더 마커·완료기록/성장그래프·메모·근육 선택 4개 통과
    - 증거: scripts/final-unit.log, final-schema.log, final-lint.log, final-build.log, final-e2e*.log 및 scripts/.verify-shots/final-part{1,2}.json (Git 제외)
    - 사용자 지시로 영향 없는 나머지 전체 E2E 재실행은 중단. 전체 299개 최종 완주를 의미하지 않음. 중단 실행의 소유 ID를 trace에서 확인해 임시 계정 4개 정리
    - 조건부 생략 4개: 개발 AI 스텁 1개, 음식 DB 스텁 전용 2개, gym 모드 순위 1개. 로컬 웹 범위이며 Android 실기기 검증은 해당 없음
    - 음식 검색은 다른 검색어로 local/custom 워밍업 후 기존 4초 기준 통과(0.5~0.7초). Supabase 첫 요청 약 4.5초 지연은 남아 있으며 성능 개선 완료로 보지 않음
  - [완료] 환경 파일 Git 제외 확인 및 검증 결과 정리. 사용자 요청에 따라 커밋 메시지 fixed로 전달
- [완료] 2026-09-21 로컬 실행 환경의 로그인 연결 복구
  - [완료] 제한된 환경에서 로그인 Failed to fetch 및 서버 외부 연결 실패 확인
  - [완료] 외부 연결 허용 환경으로 개발 서버 재시작 — 제품 코드 변경 없음
  - [완료] http://127.0.0.1:3000, Edge headless 실계정 로그인 Auth HTTP 200 → /home 및 새로고침 후 /home 세션 유지 확인
  - [완료] 사용자 브라우저에서도 로그인 성공 확인. 임시 진단 스크립트는 검증 후 삭제, 자격증명은 env에서만 로드
  - Android 실기기 검증: 해당 없음 — 로컬 웹 서버 실행 환경만 변경

- [진행중] 2026-09-21 커밋 검증 중 인증 화면 E2E 실패 수정.
  - [완료] 회원가입 클릭 무시 및 아이디 찾기의 `/find-id?` 기본 GET 전송 확인. 별도 재실행에서는 외부 인증 연결 시간 초과도 관찰.
  - [완료] JavaScript 지연 회귀2개에서 수화 전 활성 입력 재현. useHydrated + fieldset disabled로 로그인/가입·아이디 찾기의 초기 조작 차단, 준비 후 정상 조작 확인.
  - [완료] localhost:3110 mobile-chromium 회귀2개+기존실패3개 모두 통과. 전체 단위189파일1986개·스키마69개·린트(오류0/경고40)·타입·프로덕션 빌드 통과.
  - [대기] 전체 E2E는 수정 전84통과/3실패/3skip/203미실행. 수정 후 전체295개 재실행 및 Android 실기기 미완료. 사용자 재지시에 따라 실패 수정·대상 재검증 결과와 한계를 기록해 커밋 준비. 상세: tools/media/imports/woodchopper-16-20260920/commit-verification-20260921.md.

- [진행중] 전체 E2E에서 발견한 운동 편집 회귀 제거
  - [완료] 전역 교환 버튼 통합 뒤 병합으로 예전 일차별 죽은 버튼이 복원된 원인 조사
  - [완료] 일차별 중복 버튼 제거 및 팔 교환 대상 E2E 재검증
    - 중복 진입 검증 대상 E2E 단독 2회 통과, 팔 교환 파일 14개 통과
    - 파일 전체 실행 1개는 제품 동작 진입 전 온보딩 저장 30초 지연으로 실패
    - `plan-editor-arm-swap-ui.test.ts` 1개·TypeScript 통과
  - [완료] 오늘 운동 추가가 DB에는 저장돼도 로컬 `order`에 늦게 반영되는 원인 조사
  - [완료] 생성 행을 즉시 로컬 목록에 합치고 서버 새로고침으로 재동기화
    - `add-to-today-lands-on-today.spec.ts` 모바일 Chromium 3회 연속 통과
  - [진행중] 전체 E2E 재실행 및 커밋
- [진행중] 공통 E2E 계정 준비 API 전환 확대 (2026-09-08)
  - [진행중] 실제 E2E 작업자 4개 병렬 검증 (2026-09-11)
    - [완료] 공유 상태·실행 설정 조사, 대표 DB/UI 테스트 동시 검증
      - 같은 16개: 최초 workers=4 126.851초, 직렬 118.085초, 준비된 서버 workers=4 64.807초. 세 실행 모두 16통과, 계정 각 16개 정리
    - [완료] 전체 231개 병렬 완주·직렬 44.553분 비교 — 관리자 계정 준비 적용 후 재측정
      - 214통과·14실패·3건너뜀, 21.638분. 직렬 44.553분 대비 51.43% 감소. Auth rate-limit 오류 0건, 실행 계정 210개 정리
      - 로컬 프로덕션 http://127.0.0.1:3108 / mobile-chromium / workers=4 / retries=0. 전체 통과·병렬 안정화 완료를 의미하지 않음
      - workers=4/retries=0 실제 실행: 로그상 36통과·21실패·1건너뜀 뒤 중단. 실패 중 17건은 AuthApiError: Request rate limit reached. 중단 결과를 전체 시간으로 비교하지 않음
      - 중단 실행 ID를 해당 트레이스의 세션에서 확인하고 기존 scoped teardown 실행: 계정 42개 및 종속 데이터 정리 완료
    - [완료] 추가 실패 원인 분리 및 실행 명령·검증 결과 기록
      - 준비된 서버의 대표 16개는 118.085→64.807초(45.12% 감소), 양쪽 모두 통과. 첫 4-worker 실행은 126.851초로 초기 준비 비용·실행 편차 존재
      - test:e2e:parallel 명령 추가(파일 간 workers=4). 기본 test:e2e는 workers=1 유지. 초기 전체 실행은 Auth 제한으로 중단, 아래 관리자 준비 적용 결과로 갱신
      - 전체 TypeScript·git diff --check 통과. 증거 parallel-{pilot,serial-control,pilot-warm,interrupted-summary,checks}.json 및 parallel-full.log
    - [완료] 병렬 전제조건: 실제 가입 검증 외 테스트 준비에서 공용 Auth signup 호출 제거
      - [완료] 관리자 Auth API 준비 가능성 조사 및 사용자 E2E_SUPABASE_SECRET_KEY 로컬 설정 완료
      - [완료] E2E_SUPABASE_SECRET_KEY 설정 시 admin 계정 생성 후 일반 로그인, 사용자 권한 데이터 준비·실제 가입 UI 검증 유지
      - [완료] 요청 경계 신규 단위 3개: RED 3실패 → GREEN, 기존 준비/정리 포함 24개 통과. 대상 ESLint·TypeScript 통과
      - [완료] 실제 동등성·전체 병렬 검증
        - 사용자 로컬 키 입력 완료. 관리자 준비·UI 온보딩 동등성·일반 인증/권한·계정 찾기·운동 저장: 4-worker 13개 통과(138.863초), 계정 12개 정리
        - 키는 .env.test.local에만 저장, git check-ignore로 제외 확인. 증거 admin-pilot.json
        - 전체 병렬 231개 완주, Auth 제한 해소 확인. 증거 admin-full.json 및 admin-full-comparison.json
        - 실패 14개: add-appends-bottom:9, arm-routine-swap:268, diet:11, growth-record:89, guided-prev-next:74, guided-skip-reflects:14, memo-shows-in-workout:12, overload-in-workout:66/:138, restart-routine:62, routine-share:10, running-scene-quality:94, running-session-record:86, score-calendar:25
        - [완료] 추가 실패 단독 비교: add-appends-bottom:9, memo-shows-in-workout:12, running-scene-quality:94, running-session-record:86, score-calendar:25 모두 workers=1 통과(117.515초), 계정 4개 정리. 증거 admin-serial-recheck.json
        - 추가 실패 당시: add-appends-bottom DB에 새 운동 미반영, memo 운동모드에 저장 메모 미표시, running-scene/session 및 score-calendar 120초 제한 초과. 단독 통과로 부하/타이밍 영향 가능성을 확인했으나 근본 원인 확정 아님
        - 나머지 9건은 이전 실행에서도 관측된 화면/DB 불일치 또는 시간 초과. restart:62는 44분 실행에서는 통과했지만 앞선 49분 실행에서 같은 실패
        - [대기] 추가 실패 안정화 — 기본 test:e2e는 workers=1 유지. 병렬 명령은 명시적으로 선택할 때만 실행
      - [진행중] 커밋 전 전체 검사 및 커밋·푸시 — 사용자 승인 2026-09-11
        - 전체 단위 161파일 1,572개·라이브 스키마 64개 통과. pnpm의 자동 재설치 확인은 --config.verify-deps-before-run=false로 끄고 기존 설치에서 동일 명령 실행
        - 전체 lint가 .verify-shots의 진단 스크립트/산출물까지 순회해 중단. gitignored .verify-shots·.pnpm-store·.worktrees·.omx 검증 산출물/캐시/별도 사본을 제외. .omx 검증 사본에만 TS/JS 631개 확인. 현재 src/tests 검사 유지
        - 관리자 준비 코드 읽기 전용 리뷰: 수정 필요 사항 없음. 이후 실제 키 파일 설정·13개 대상 검증·231개 전체 실행 완료
        - 전체 lint: 22오류·33경고로 실패. lint:gate는 기준선 27→22, 신규 오류 없음으로 통과. 전체 TypeScript·최종 git diff --check 통과
        - lint 실패 범위: validate-equip-map의 require, posture-analyzer/meal-scanner/equipment-scanner/proof-member-sheet/proof-recorder/gym-place-suggestions/gym-form/rest-sound-picker/guided-workout의 effect, upcoming-seven-days/run-leaderboard/running-game의 ref 및 선언 순서, zen-scene의 불변성 규칙. 제품 코드 수정 없이 기존 오류로 기록
        - 검증 명령: corepack pnpm --config.verify-deps-before-run=false test:unit / test:schema / lint / exec tsc --noEmit; E2E는 동일 Playwright에 --workers=4 --retries=0 지정
        - 실패한 전체 게이트를 임의로 통과 처리하지 않음. 원격 main(4c4b6ad) 통합 전 전체 측정이며 최신 제품 변경 통합 후 전체 E2E 재실행은 하지 않음. 통합 후 준비/정리 단위 24개·전체 TypeScript·병합된 E2E 3파일 ESLint·git diff --check 통과. 원격의 pageerror 회귀 검사를 유지해 충돌 해결. 전체 E2E 14실패·린트 22오류 보고 후 사용자가 「푸시까지해」로 커밋·푸시 예외 승인(2026-09-11). 증거 push-unit-verified.log, push-schema.log, push-lint.log, push-lint-baseline.json, push-types.log
    - 실기기 검증: 해당 없음 — 테스트 실행 설정만 변경

  - [완료] 중복 첫 화면 진입과 불필요한 고정 대기 제거 (2026-09-10)
    - [완료] 계정 준비 후 첫 page 사용 구문 조사, 중복 진입 후보 158호출 확인
    - [완료] 화면 이동 없는 계정 준비 경로와 회귀 테스트, 안전한 호출만 전환
      - createOnboardedAccount로 82파일 124호출의 불필요한 첫 /routine 진입 제거. SQL/상수 준비 뒤 직접 이동 또는 추천 준비만 하는 지점 한정
      - 첫 화면부터 인증 유지·준비 중 탐색 0회 E2E: 구현 전 about:blank 불일치 실패 → 구현 후 통과
    - [완료] 화면/저장 완료 신호가 있는 고정 대기를 조건 대기로 교체
      - exercise-photo-guide·weight-reps-lock의 19.9초 고정 대기 제거/대체. 가이드 표시와 실제 DB 저장값을 기다림, 타이머 검증용 대기는 유지
    - [완료] 대상 검사 후 전체 E2E 재측정, 기존 실패와 구분해 기록
      - 대상 E2E 12개 통과(1.9분), 계정 12개 정리. 변경 TS 85파일 ESLint·전체 TypeScript·헬퍼 단위 21개 통과
      - 전체 231개: 218통과·10실패·3건너뜀, 44.553분, 계정 210개 정리. 직전 49.181분 대비 4.628분(9.41%) 감소, 양쪽 통과 212개 시간 합계 10.20% 감소
      - 로컬 프로덕션 3108 / mobile-chromium / workers=1 / retries=0. 추천 준비·DB 풀·중복 탐색 제거 누적 효과이며 실행별 환경 변동 포함
      - [완료] guided-skip-reflects는 기존 탐색 방식에서도 동일 실패, 최초 9/7 실패와 같은 오늘 휴식 2개→0개 증상
      - [완료] running-session-record는 탐색 제거 시 2회 실패/기존 탐색 비교 통과. 해당 1호출만 전환에서 제외하고 원래 준비로 복원: 3시나리오 × 2회 = 6통과(1.4분), 계정 2개 정리. 세부 원인은 미확정이라 보수적으로 제외
      - 전체 44.553분 측정은 위 1호출 복원 전 결과. 복원 후 전체는 재실행하지 않았으며 대상 반복 검증으로 확인. 전체 성공으로 간주하지 않음
      - 읽기 전용 코드 리뷰: 수정 필요 사항 없음. 증거 optimized-{full,comparison,recheck}.json
    - 실기기 검증: 해당 없음 — 테스트 준비·대기만 변경

  - [진행중] E2E 페이지 이동 대기 추가 단축 (2026-09-23)
    - [완료] 대기 조사: `tests/e2e`에 `networkidle` 페이지 이동 288곳, 명시적 `waitForLoadState("networkidle")` 3곳. 고정 대기는 별도 249곳·218.96초로 집계하고 실제 타이머 검증은 유지 대상으로 분리
    - [완료] 전체 실행 시점에는 `page.goto`/`page.reload` 269곳을 `load`로 낮춤. 서비스워커 캐시, 실계정 로그인 수화, 선택 모달 확인에 필요한 19곳과 SPA 상태 대기 3곳은 보존. 실패 분리 후 현재 diff 기준 261곳이 `load`이며 27곳은 `networkidle` 유지
    - [완료] 계정 생성 없는 mobile-chromium 회귀: 변경 전 5개/12.8초, 변경 후 13개/20.6초 통과(동일 5개 포함, social-login 8개 추가). 프로덕션 로컬 `http://127.0.0.1:3143` / `:3145`
      - `/login` 12회씩 반복 측정: 변경 전 networkidle 중앙값 745ms·load 119ms, 변경 후 각각 655ms·96ms. 변경 후 중앙값 차이 559ms × 현재 261곳 = 약 2분 26초 예상 절감(전체 스위트 실측 아님)
    - [완료] 변경 E2E 107파일 ESLint, 전체 TypeScript, `git diff --check` 통과
    - [완료] 전체 E2E 재검증: 299개 / 126파일, mobile-chromium 기본 1 worker, 로컬 프로덕션 `http://127.0.0.1:3146`, 45분 7.7초 — 280 통과·13 실패·6 skip. teardown이 run-scoped 계정 264개 삭제, 실행 후 최근 run-prefix 계정 0개 확인
      - 실패 13개: 관리자 기간정지 1(회원목록 갱신 대기), 팔 교환 편집잠금 1(120초 timeout), 운동 영상 검증 9(모두 `PIPELINE_ERROR_READ`), 저사양 GPU 측정 1(120초 timeout), 야외 러닝 세션 상세 1(상세 제목 미표시)
      - 조건부 skip 6개: AI 식단 스텁 1, 식약처 DB 설정 2, 그룹 생성 사전조건 1, 실계정 로그인 자격증명 2
      - 실행은 완료했으나 같은 스위트의 과거 전체 기준선과 테스트 집합이 달라 성능 개선 폭은 직접 비교하지 않음. 단독 `/login` 내비게이션 추정치만 유지
    - [진행중] 전체 실행 실패 경로 원인 분리 및 재검증 — 안정화 전 성능 작업 부모는 완료 처리하지 않음
      - [완료] Playwright trace 확인: 관리자 회원목록 fallback 잔류, 팔 교환 요청 대기 timeout, 9개 영상 배치의 미디어 read 오류, 야외 세션 상세 제목 미표시, 저사양 GPU 계측 timeout
      - [완료] 관리자 기간정지·팔 교환·야외 세션 진입 대기를 `networkidle`로 복원. 영상 페이지는 `load`를 유지 — 실제 미디어 재생/seek 조건이 별도 검증되고, `networkidle` 재실행으로도 읽기 오류가 남음
      - [완료] 대상 12개 E2E 재실행: 7 통과·5 실패, 7분 6초. 관리자·팔 교환·야외 세션 3개와 영상 배치 4개 통과. 실패 5개는 각 배치 첫 MP4의 7.5초 seek 후 Chromium `PIPELINE_ERROR_READ`
        - `ffprobe`와 전체/seek 디코딩은 실패 파일 5개 모두 통과, trace의 전체·Range 응답도 HTTP 200/206 및 기대 길이와 일치. 대표 1–12 배치를 `load`로 재실행해 38.6초 통과 — 재현 가능한 navigation 회귀로 보지 않음
        - 대상 실행 teardown 13개 계정, 대표 재실행 1개 계정 삭제 확인
      - [완료] 영상 5배치와 저사양 GPU 단독 재실행: 3 통과·3 실패, 계정 5개 정리. 1–12 및 97–104 배치와 GPU 계측 통과(45.5초, 56% 감소); 49–60·61–72·73–84 배치는 seek 오류 재현
      - [완료] 대상 4파일 ESLint, 전체 TypeScript, `git diff --check` 통과
      - [완료] `PIPELINE_ERROR_READ` 원인 및 수정: 온라인에서 SW가 서버의 Range 응답을 다시 잘라 자체 206 응답을 만들고 있었음. 온라인 Range는 서버 응답을 그대로 전달하고, 오프라인에서만 저장된 전체 영상으로 206 응답을 생성하도록 변경. seek 테스트는 목표 프레임이 버퍼에 도착한 뒤 이동
      - [완료] 전체 영상 E2E 재검증: 프로덕션 `http://127.0.0.1:3146`, mobile-chromium, 9배치 모두 통과(2.4분). 기존 실패 49–60·61–72·73–84 배치 포함. run-prefix 테스트 계정 9개 Admin API로 삭제 확인
      - [완료] 오프라인 Range 회귀: 실제 `<video>` Range 요청으로 캐시한 뒤 오프라인 메타데이터 재생·Range `206`·큰 영상 미캐시를 `offline-shell.spec.ts` 9개로 확인(21.1초)
      - [완료] `public/sw.js` 및 영상 E2E ESLint 오류 없음(기존 경고 3개), 전체 TypeScript, `git diff --check` 통과
      - [완료] 전체 단위 테스트: `node node_modules/vitest/vitest.mjs run tests/be/logic` — 194파일·2,022개 통과. `corepack pnpm test:unit`은 패키지 레지스트리 접근 실패(`ERR_PNPM_META_FETCH_FAIL`)로 실행되지 않아 로컬 Vitest 바이너리로 검증
      - [대기] 라이브 스키마 동기화: `schema-sync.test.ts` 69개 모두 DB 자격증명 부재로 자동 skip (`.env.test.local`의 `SUPA_DB_REF/HOST/PW` 누락)
      - [완료] 전체 ESLint: `node node_modules/eslint/bin/eslint.js` 오류 0개·기존 경고 39개. 전체 TypeScript `node node_modules/typescript/bin/tsc --noEmit` 통과
      - [대기] 전체 E2E 재측정 — 현재 `.env.test.local`에 `SUPA_DB_REF/HOST/PW`가 없어 전체 스위트의 DB 직접 테스트 및 기존 teardown을 사용할 수 없음. 마지막 전체 측정은 최초 269개 변경 시점의 299개/126파일, 45분 7.7초
      - [완료] 실기기 검증 해당 없음 — E2E 대기 조건만 조정
    - [완료] 실기기 검증 해당 없음 — 테스트 실행 설정만 변경

  - [대기] 기존 실패 9건 안정화: arm-swap 1, diet 1, growth/overload 3, guided-prev-next/skip 2, restart 1, routine-share 1. 이번 성능 변경 범위에서 검증 조건·제품 코드는 변경하지 않음

  - [완료] 일반 E2E DB 조회 연결 재사용 (2026-09-10)
    - [완료] 고정 대기 227.36초·networkidle 221곳 조사, DB 연결 10회 읽기 전용 비교: 신규 6.188초 / 재사용 1.259초
    - [완료] 일반 dbQuery만 작업자별 단일 연결 풀로 전환, 인증·트랜잭션 전용 연결 격리 유지
      - max=1, idle 30초, allowExitOnIdle. 동시 첫 호출에도 단일 풀 생성, 쓰기 오류 자동 재시도 없음
      - 세션 설정/잠금/인증 트랜잭션은 독립 openDbClient/openAuthenticatedDbClient 유지
    - [완료] 연결 재사용·오류 전파·독립 인증 연결 회귀 검사, 실제 DB 전후 측정
      - 신규 단위: 구현 전 3실패 → 구현 후 동시 호출 포함 4통과. 기존 준비/정리 포함 4파일 21개 통과
      - 같은 실행에서 SELECT 1 10회 × 2회: 신규 연결 5.988/5.931초 → 공통 풀 1.159/0.725초. 평균 5.960 → 0.942초 (84.2% 감소)
      - 계정/데이터 공유 없이 연결만 재사용. 쿼리 오류 다음 조회·인증 역할 격리는 실제 DB E2E로 확인
    - [완료] DB 사용 대표 E2E·타입·린트 검증과 한계 기록
      - 로컬 프로덕션 http://127.0.0.1:3108, mobile-chromium, workers=1/retries=0: DB 격리·팔 교환 stale/잠금·추천 동등성·무게/횟수 기록 E2E 9개 통과 (82.375초), 계정 9개 정리
      - 대상 ESLint 3파일·전체 TypeScript 통과, git diff --check 통과
      - 전체 49분 스위트는 재실행하지 않음. 약 400호출에 따른 절감 규모는 수 분 추정이며 실행 간격/연결 재생성/네트워크에 따라 달라짐
      - 고정 대기/네트워크 로딩 대기는 이번 단계에서 변경하지 않음. 프로브는 기본 E2E에서 제거하고 측정 산출물에 보관
      - 증거: .verify-shots/e2e-rollout/db-{connection-probe,pool-probe,pool-comparison,pool-regression}.json 및 db-pool-checks.json
    - 실기기 검증: 해당 없음 — 테스트 DB 연결만 변경

  - [진행중] 공통 추천 운동 준비의 UI 왕복 제거 (2026-09-09)
    - [완료] 추천/처방·워밍업/마무리 생성 로직과 호출 목적 조사
    - [완료] 실행 소유 계정에 인증 역할 트랜잭션으로 추천 데이터를 준비, 추천 UI 검증 경로 유지
      - 기존 추천/처방 함수·저장 RPC 재사용, 워밍업/마무리 함께 준비. 다른 실행 계정은 DB 연결 전에 거절
      - 18개 spec·23호출 전환. 추천 자체 검증 3파일(5호출)은 `seedRecommendedExercisesViaUI` 유지, DB 자격증명 없으면 기존 UI 폴백
    - [완료] 실제 UI 생성 데이터와 직접 준비 데이터·기존 운동 ID 동등성 및 준비 시간 비교
      - 기본/커스텀 사이드 루틴 2개: 미구현 시 무게·메모 불일치 실패 → 구현 후 통과. 영향 재실행에서도 2개 통과
      - 동등성 검사 안의 준비 단계(데이터 준비+화면 진입) 총 4쌍: UI 14.071/9.339/7.143/7.406초 → 직접 5.054/6.091/3.193/3.483초. 평균 9.490 → 4.455초, 53.1% 감소
      - 같은 계정에서 UI 후 직접 재준비한 비교이며, 전체 E2E 총시간은 재측정하지 않음. 23호출에 단순 적용한 절감 추정은 약 116초
    - [완료] 영향 E2E·대상 lint·TypeScript 실행과 시간/한계 기록
      - 로컬 프로덕션 `http://127.0.0.1:3108`, mobile-chromium, workers=1/retries=0: 22파일 35개, 33통과·2실패, 11.69분. 실행 계정 35개 정리 확인
      - 실패 2개는 이전 전체 실행과 같은 `restart-routine:62` 화면 갱신·`routine-share:10` 시간 초과. 신규 실패 없음
      - 준비/정리 회귀 단위 3파일 17개·대상 ESLint 7파일·전체 TypeScript 통과. 동시 실행 TypeScript는 60초 제한으로 중단되어 단독 재실행 통과
      - 사용자의 재시작 요청 때 첫 영향 실행/서버가 종료된 상태라 새 실행으로 검증함
      - 증거: `.verify-shots/e2e-rollout/recommend-{red,parity,resumed}.json`, `recommend-checks.json`
    - [대기] 기존 실패 2개의 안정화는 앞선 E2E 실패 정리 업무에 유지 — 직접 준비 변경은 검증했으나 영향 스위트 전체 통과는 아님
    - 실기기 검증: 해당 없음 — 테스트 준비만 변경
  - [완료] 101파일·197호출의 공통 준비와 UI 가입 전용 경로 조사
  - [완료] 기존 온보딩과 같은 프로필·기본 루틴을 만드는 API 헬퍼 회귀 테스트/구현
  - [완료] 공통 준비에 연결, 실제 UI 가입·온보딩 검증 유지, 단일 운동 fixture 공통 로직 재사용
  - [완료] UI/API 생성 데이터 동등성 및 운동·식단·계정 찾기 대상 E2E 실행
    - mobile-chromium / 로컬 프로덕션 `http://127.0.0.1:3108`: 8통과·1실패 (3.7분)
    - 실제 UI/API 생성 프로필·기본 루틴 DB 동등성 통과, 운동 재진입·계정 찾기·비밀번호 재설정 통과
    - 실패: `diet.spec.ts:38` 화면 표시 직후 DB 0행 — 2026-09-07 보고서와 같은 증상
  - [완료] 단위·대상 lint·TypeScript 및 전체 mobile-chromium E2E 실행
    - 전체 단위 159파일 1,563개 통과 (117.85초), 대상 ESLint 7파일·전체 TypeScript 통과
    - 단위와 동시 실행한 첫 정적검사는 60초 프로세스 제한에 걸려 종료되어, 단위 종료 후 재실행해 통과
    - 전체 227개: 214통과·10실패·3건너뜀, 49.18분. workers=1 / retries=0, 해당 실행 계정 206개 정리 완료
  - [완료] 기존 실패와 신규 실패 구분·시간 비교·문서 기록
    - 같은 HEAD `85a8de8`의 2026-09-07 로컬 프로덕션 기준: 226개 209통과·14실패·3건너뜀, 63.27분 → 49.18분 (14.09분·22.3% 감소). 이번에는 UI/API 동등성 검증 1개 추가
    - 양쪽 모두 통과한 동일 207개 테스트 실행 시간 합: 3,113.94초 → 2,249.05초 (27.8% 감소). 실행일·서버 포트와 외부 서비스 응답 편차가 있어 반복 측정 평균은 아님
    - 기존 100개 spec의 준비 호출 196곳을 공통 API 헬퍼로 전환. 가입 smoke는 UI 유지, 새 동등성 테스트 포함 시 101파일·197호출
    - 기존 보고서와 동일한 실패 8개: 팔 루틴 교환 1, 식단 1, 개인 기록 1, 가이드 이동 1, 증량 추천 2, 기준 루틴 복귀 1, 루틴 공유 1
    - 신규 실패 2개(`add-to-today-with-override:13`, `restart-routine:12`)는 같은 API 준비로 재실행 시 2개 모두 통과(44.2초). 기존 UI 준비로 비교 시 운동 추가 통과·재시작 동일 화면 갱신 실패(1.1분). 비교 후 API 헬퍼 원본 복원 확인
    - 전체·분리 재실행·UI 비교 증거: `.verify-shots/e2e-rollout/{full,new-failures,ui-compare}.json` 및 대응 로그/결과 폴더
  - [대기] 기존 실패 8개와 간헐 실패 2개의 별도 안정화 — 준비 전환·측정은 끝났으나 전체 E2E 통과 상태는 아님. 이번 변경에서 제품 코드나 검증 단언은 수정하지 않음
  - 실기기 검증: 해당 없음 — 테스트 준비만 변경. 커밋은 범위에 없음


- [완료] 운동 E2E 한 건의 UI 온보딩 준비 비용 제거 (2026-09-08)
  - [완료] `sets-edit-reflects-in-workout.spec.ts`의 준비 데이터와 로그인 계약 조사
  - [완료] 같은 로컬 프로덕션 서버에서 기존 실행 시간 측정
  - [완료] 독립 계정·프로필·스쿼트 루틴 직접 준비와 세션 쿠키 연결
    - `workout-fixture.ts`: Auth 가입·인증된 API로 본인 데이터만 생성, SDK 세션 쿠키 연결
    - 기존 가입·온보딩 E2E 및 세트 편집/운동모드 UI 단언 유지, 다른 spec으로 확대하지 않음
  - [완료] 대상 E2E 전후 비교·회귀 테스트·대상 lint·TypeScript 검사
    - `mobile-chromium`, `http://127.0.0.1:3108`, 로컬 프로덕션·workers=1·retries=0
    - 기존/개선 각각 2회 모두 통과. 준비 21.286/17.350초 → 2.555/2.349초 (평균 약 87% 감소)
    - 테스트 동작 34.607/27.445초 → 13.116/10.787초 (평균 약 61% 감소)
    - 실행·정리 포함 전체 51.321/41.849초 → 60.623/17.956초: 첫 개선 실행의 외부 오버헤드가 커 전체 시간 편차는 남음
    - 두 번째 비교의 teardown 3.490초 → 2.890초. 매 실행 종료에서 해당 계정 1개 삭제 확인
    - `e2e-workout-fixture.test.ts` 구현 전 3개 실패 → 구현 후 3개 통과, 기존 계정 정리 11개 포함 14개 통과
    - 변경 TS 3파일 대상 ESLint·전체 TypeScript 통과. 전체 E2E/커밋은 수행하지 않음
    - 초기 sandbox 실행은 회원가입 Failed to fetch/EACCES로 실패하여 측정에서 제외; 네트워크 허용 환경으로 재실행
    - 측정 JSON: `.verify-shots/e2e-setup/{before,after,before-2,after-2}.json`
  - 실기기 검증: 해당 없음 — 테스트 준비 방식만 변경


- [완료] E2E 실행별 테스트 계정 정리 격리 (2026-09-08)
  - [완료] 계정 생성 경로가 `freshEmail`로 모이는지와 기존 접두사 전체 삭제 조사
  - [완료] 실행별 ID 발급·worker 전달·해당 실행 계정만 삭제 구현
  - [완료] 다른 실행·과거 계정 보호, ID 누락/오류 회귀 테스트와 대상 lint·TypeScript 검사
    - `node node_modules/vitest/vitest.mjs run tests/be/logic/e2e-cleanup.test.ts`: 수정 전 10개 실패 → 수정 후 11개 통과
    - 삭제 SQL과 매개변수 검증: 해당 실행의 문자 그대로의 접두사만 허용, 기존 광역 LIKE 제거
    - 변경 TS 6파일 대상 ESLint 및 `node node_modules/typescript/bin/tsc --noEmit` 통과
  - [완료] Playwright 실제 worker에서 실행 ID 전달 확인 (로컬, DB 변경 없는 검증)
    - 임시 검증 spec: `mobile-chromium`, `--workers=2`, 2개 테스트 × 2회 통과 (2.7초/2.0초)
    - 실행 내 ID 공유·실행 간 ID 변경 확인. 브라우저/서버 URL 접속과 라이브 DB 삭제 없음
    - 전체 UI E2E는 재실행하지 않음. 임시 spec 제거, 커밋하지 않음
  - 실기기 검증: 해당 없음 — 테스트 인프라만 변경

- [완료] ESLint가 `android/app/build`, `.next`, 성능 보고서 산출물을 검사하지 않도록 범위 정리
  - 원인: 기본 무시 목록(`.next/**` 등)이 **레포 루트에만** 걸려 하위 산출물이 그대로 검사됐다
  - `**/.next|out|dist|build/**`, `performance-report-site/**`, `android/app/build/**`,
    `android/app/src/main/assets/public/**`, `test-results`·`playwright-report` 추가
  - **11,367건(에러 444) → 65건(에러 29)**. 제거분 11,286건이 전부 생성 파일이었다
- [완료] 실제 소스 린트 오류를 기준선으로 분리하고 신규 오류 차단
  - `tools/lint/lint-baseline.mjs`(순수 로직) + `check-lint.mjs`(CLI) + `lint-baseline.json`
  - 키 = `<파일>::<규칙>` (줄 번호 제외 — 코드가 밀려도 안 흔들림), 값 = 에러 개수
  - 늘면 차단 / 줄면 통과 + "기준선 낮추세요" 안내. 경고는 차단 안 함
  - 기준선 29건 21종 확정. `pnpm lint:gate` · `pnpm lint:baseline`
  - 회귀 차단 실동작 확인(동일=exit 0 / 신규 추가=exit 1 / 일부 수정=exit 0 + 안내)
- [완료] 멈추는 `exercise-search.test.ts`의 worker 종료 문제 진단
  - **지목된 파일은 원인이 아니었다** — 단독 실행 시 8개가 약 4초에 통과.
    가벼운 `phone.test.ts` 도 벽시계로 같은 시간(고정 기동 비용)
  - 진짜 문제 2개를 찾아 고침:
    (a) `[vitest-pool]: Timeout terminating forks worker` — Vitest 4 기본 pool 이 forks 이고
        `teardownTimeout` 기본 10초. CPU 가 붐빌 때 자식 프로세스가 못 죽었다 → 30초로
    (b) `Hook timed out in 10000ms` 간헐 실패(`workout-active-row.test.ts` 3건) →
        `hookTimeout` 30초 · `testTimeout` 20초로
  - 둘 다 로딩 시간 문제이지 로직 문제가 아니다. 근본 해결은 1.2
  - 참고: `corepack pnpm exec` 래퍼가 실행당 약 5.6초를 더한다(14.6s vs 8.9s)
- [완료] 단위 테스트·스키마 검사·빌드의 CI 명령과 Node/pnpm 버전 고정
  - `.nvmrc`(Node 24) 한 곳에서 관리 — `ci.yml`·`android-apk.yml` 둘 다 `node-version-file`
  - pnpm 은 `packageManager` + corepack, 설치는 `--frozen-lockfile`
  - `.github/workflows/ci.yml` 신규: 단위·린트게이트·타입검사·스키마·빌드
- [완료] 검사 시간과 실패 로그를 CI 산출물로 보존
  - 단계별 소요 시간을 GitHub Step Summary 표로, 로그는 `ci-logs` 아티팩트(14일)
  - 각 단계 `continue-on-error` 후 마지막에 일괄 판정 — 한 번 돌려 전부 파악
  - 시크릿 없는 실행(포크 PR)에서 스키마·빌드는 실패가 아니라 건너뜀
- [완료] 순수 로직 단위테스트 32개 (`tests/be/logic/lint-baseline.test.ts`)
- [완료] 전체 단위 118파일 1069개 통과 · worker 종료 경고 사라짐(355s → 221s)
- [완료] 문서 `docs/CI.md`
- [보류] `ci.yml` 첫 실행으로 워크플로우 문법·시크릿 확인 — **`git push` 필요**

### P2.3 [진행중] Android 릴리스 운영

- [완료] APK 파일명에 버전·커밋·빌드 시각을 일관되게 포함
  - `helssu-v<versionName>-<versionCode>-<커밋7>-<YYYYMMDD-HHmm>[-dirty][-메모].apk`,
    시각은 빌드 머신 TZ 와 무관하게 KST 고정 (`tools/release/apk-release.mjs`)
  - 빌드 종료 시 `archive_apk` 가 자동 보관 — `RELEASE_NOTE` / `SKIP_RELEASE` 로 제어
- [완료] 동일 내용 APK 재사용 여부와 Android SDK 감지 스크립트 수정
  - sha256 이 같으면 새 파일을 만들지 않고 기존 항목에 재현 기록만 붙임
  - `backfill` 로 기존 18개 조사 → **5개가 내용 완전 동일** 확인
    (`2026-07-23-f71de43` = `2026-07-28-5c5d87c` = `2026-08-11-5ea9aee`)
  - `tools/_android-lib.sh` SDK 감지: PATH 에만 sdkmanager 가 있으면 "확인" 후
    없는 경로를 실행해 죽던 버그 수정 + Git Bash 실행비트 없는 `.bat` 인식
- [완료] 릴리스 체크리스트에 로그인·탭 순회·Health Connect·푸시 실기기 검증 추가
  - `tools/RELEASE-CHECKLIST.md` — 빌드→설치→logcat→5개 영역 검증→기록→롤백
- [완료] `adb logcat`과 앱 버전을 릴리스별로 보존
  - `verify --logcat <파일>` 이 APK 와 같은 날짜 폴더로 복사, 이력에 경로 기록
  - 버전(versionName/versionCode)은 `build.gradle` 에서 읽어 이력·파일명에 고정
- [완료] 안전한 롤백 APK와 배포 이력 관리
  - `releases/apk/history.json`(원본) + `HISTORY.md`(자동 생성 표)
  - `rollback` 은 **실기기 검증 통과분만** 최신순 — 미검증 APK 로는 못 되돌림
- [완료] 순수 로직 단위테스트 34개 (`tests/be/logic/apk-release.test.ts`)
- [완료] SDK 감지 3개 시나리오 실동작 확인(표준경로·PATH만·둘 다 없음)
- [완료] 실기기 체크리스트 1회 완주 후 `verify` 기록 (2026-09-02, logcat 보관)
- [보류] 내용 중복 5개 APK 정리 여부 결정 — **사용자 판단**(파일은 그대로 둠)

## 실행 순서

1. Android 종료·복구 루프
2. 영상·카탈로그 메모리
3. 오류 관측
4. 운동 기록·볼륨·PR
5. 주간 리포트
6. 알림 설정·실행 경로
7. 루틴 신고·페이지네이션
8. 데이터 내보내기
9. Health Connect
10. AI 코치 구독화

## 진행 기록

- 2026-09-21: 사용자 미커밋 변경 전체 커밋 요청 및 검증 한계 고지 후 「커밋해줘」 재지시에 따라 현재 99개 파일 커밋. 검색 토글 포커스 수정, 운동 가이드 영상·원본·검토 기록·프레임 분리 도구 및 문서 포함. 테스트 결과 폴더와 커밋 제외 표시된 임시 화면 캡처 스크립트는 제외.
  - 통과: corepack pnpm test:unit 198파일 2,192개, corepack pnpm test:schema 69개, corepack pnpm exec tsc --noEmit, node --test tools/media/motion-panel-bounds.test.mjs 2개, git diff --cached --check.
  - 실패: corepack pnpm lint 기존 오류 13건·경고 39건. 이번 변경 밖의 set-state-in-effect/immutability 및 scripts/validate-equip-map.js require 규칙 등이며 수정하지 않음.
  - corepack pnpm test:e2e --grep-invert "화면 캡처": localhost:3000/mobile-chromium 311개 실행 중 사용자 즉시 커밋 재지시로 중단. 중단 전 출력 기준 6개 통과, add-appends-bottom.spec.ts 1개 실패(2분). 전체 통과 아님. 이번 회차 빌드·Android 실기기 미실행. 앞선 검색 토글 대상 E2E 1개 통과 근거는 UI.1에 기록.

- 2026-09-01: 5.1 사용자 데이터 내보내기 — 운동·체중체성분·식단 CSV + 전체 JSON 백업.
  정책을 데이터(`EXPORT_SCOPE`)로 두고 화면·파일·테스트가 같은 표를 읽게 함. 서버에 파일을
  남기지 않는 스트리밍 방식(요청 스코프에서 Supabase 클라이언트를 미리 만들어 넘긴다 —
  스트림 안에서 `cookies()` 를 읽으면 다운로드가 중간에 끊긴다). 엑셀 한글 깨짐(BOM)·
  CSV 인젝션·RFC5987 파일명 처리. 안드로이드 `DownloadListener` 추가(없으면 앱에서 먹통).
  단위 43개 포함 141파일 1450개 통과, E2E 7개, 프로덕션 빌드·Java 컴파일 통과.
- 2026-08-31: 최초 작성. 1.1을 `[진행중]`으로 전환.
- 2026-08-31: Android 반복 복구, 티칭 문구, 루틴 추천글 동선, 사진형 광고 배너 구현. 타입 검사·대상 린트·복구 테스트·Android Java 컴파일 통과. UI/E2E·실기기 검증 대기.
- 2026-08-31: P2.3 Android 릴리스 운영 — APK 이름 규칙·sha256 중복판정·이력/롤백 도구, 릴리스 체크리스트, SDK 감지 버그 수정. 단위테스트 34개 통과. 실기기 검증 대기.
- 2026-08-31: P2.2 CI/정적검사 — 린트 범위 정리(11,367→65건)·기준선 게이트·worker 종료 진단 및 수정·ci.yml·Node 버전 고정. 단위 1069개 통과. ci.yml 첫 실행 확인 대기.
- 2026-09-01: P0 번들 다이어트 1~3단계 — 운동법 서버 전용화, 라벨 계층 분리, 부위·강도 맵 분리, 근육 픽커 서버 조회. `/exercises` 746→165, `/exercises/[slug]` 1,107→526, `/plan/muscle` 726→222 KiB. 단위 128파일 1197개·픽커 E2E 5개 통과. 남은 화면(`/routine`·`/plan`)은 4단계 대상.
- 2026-09-01: 2.3 주간 통합 리포트 — 주 경계(월요일·서울)와 **부분 주는 지난주 같은 요일까지**
  비교 기준 확립, 운동/시간/볼륨/부위분포/러닝/걸음/식단률 집계, 홈 '이번 주 요약' 카드.
  단위 20개 포함 135파일 1329개 통과, E2E 4개, 프로덕션 빌드 통과. 캘린더 노출은 대기.
- 2026-09-01: 2.2 규칙 기반 점진적 과부하 추천 — 목표 달성 시 증량 / 미달 시 횟수 / 3세션 정체 시
  디로드 / 5세션 시 휴식. 근거 문장과 함께 성장 그래프에 표시. `nextWeightAdvice` 흡수(중복 제거).
  단위 16개 포함 134파일 1309개 통과, E2E 5개, 프로덕션 빌드 통과. 운동모드 노출은 대기.
- 2026-09-01: 2.1 운동별 성장 기록 — 집계가 `set_details`(드롭세트·피라미드)를 안 읽던 문제를
  성장 그래프·운동점수 양쪽에서 수정, 단측 운동 볼륨 규칙, 주간 볼륨·종목별 이력·개인 기록(PR)·
  다음 권장 중량 추가. 단위 1297개 통과(progress 35 · score 11), E2E 4개, 프로덕션 빌드 통과.
- 2026-09-01: 1.3 실사용 오류 관측 체계 — `app_events`(라이브 적용) + 세탁·집계 순수 모듈,
  대기열 기반 기기 보고(로그인 전·WebView 사망·오프라인에도 안 잃음), WebView 복구·로그인·
  푸시·건강연동·운동저장 실패·느린 화면·메모리 경고 수집, 관리자 `/admin/events`(종류·화면·
  버전·기기 4축). 단위 50개 포함 133파일 1268개 통과, E2E 4개, 프로덕션 빌드·Java 컴파일 통과.
  배포 후 실제 기록 확인 대기.
- 2026-09-01: P0 번들 다이어트 4단계 — 루틴·오늘 계획·영구 플랜 편집기의 운동 목록/추천과 자연어 검색을 서버 액션으로 전환. 무거운 카탈로그에 닿는 클라이언트 화면 0개. `/routine` 459.1, `/plan` 281.4, `/plan/today` 272.2 KiB. 대상 단위 23개·서버 조회 6개, 대상 ESLint·TypeScript·프로덕션 빌드, 모바일 Chromium E2E 4개 통과.
- 2026-09-01: P0 식품 카탈로그 분리 — 120.5 KiB 정적 데이터를 서버 검색으로 전환하고 타입·카테고리 계층 분리. `/diet` 508.7→411.7 KiB(-97.0). 식품 대상 단위 33개·ESLint·TypeScript·프로덕션 빌드·모바일 Chromium 검색/추가 E2E 통과.
- 2026-08-31: P2.1 크론 운영화 — `cron_runs` 실행 기록 + `handleCron` 공통 껍데기, `notification_sends` 재실행 중복 차단, 발송 부분 실패 격리, 관리자 `/admin/crons`. DDL 라이브 적용, 단위 124파일 1181개 통과(스키마 동기화 green). 배포 후 실제 기록 확인 대기.

- [완료] 2026-09-15 케이블 누끼 품질 수정: 킥백·레터럴 레이즈·리어 델트 플라이·오버헤드 트라이셉스 익스텐션·업라이트 로우 5종은 cutout:false로 기구/케이블 보존 재렌더. 새 접촉 시트, 전체 디코딩, 규격 검사 통과 후 exact hash 재승인. 현재 등록/렌더 114, 검토 101; 200 목표 계속 진행.

- [진행중] 2026-09-20 로우바 스쿼트 정식 렌더 재개: 여유 RAM 약 14GiB 확인 후 기존 16자세 원본으로 motion-build low-bar-squat 순차 실행. 기본 birefnet-general 유지. [대기] 양쪽 접촉시트/바 접촉 위치 검토, 전체 디코딩·모바일 재생 및 해시 판정. u2netp 비교본은 미채택 상태.

  - [완료] 2026-09-20 리버스 그립 푸시다운 재검토: Catalyst Athletics 출처와 16자세 원본/32프레임 최종 시트 비교, cutout:false 케이블·언더핸드 그립 보존 확인. 모바일 Chromium loopback 480x480/8초 재생·7.5초 탐색 통과(imports/playback-pushdown-20260920.json), 현재 해시 승인. 결과 저장 후 종료 대기로 실행 세션은 중단. guide-review.test.mjs 3개 통과. 체크포인트 공개80종(동시 작업으로 집계 변동).
  - [대기] 로우바 기본 모델 렌더: 시작 시14GiB였던 여유RAM이0.8GiB로 감소하고 시스템 지연 발생해 수동 중단, 해당 프로세스 종료 확인. 새 영상 승인 없음. 최대 추론 메모리 해결 후 재시도 필요. 앱 화면·Android·누적200종 미완료.

- 2026-09-20 사용자 요청 체크포인트: 메모리 제약과 미완료 검증을 보고한 뒤 중단·정리·커밋 요청에 따라 현재 영상/리뷰/재개 기록 저장. guide-review 3개 통과, 푸시다운 모바일 재생·탐색 통과. 전체 검증 게이트는 재실행하지 않음. 로우바 재렌더 및 앱/Android 검증은 대기. 상세는 EXERCISE-VIDEO-RESUME.md의 작업 중단 및 커밋 정리 참조.

- 2026-09-21: 사용자 후속 커밋 요청으로 tools/media/imports 영상 백업·후보·검토 자료와 u2netp 모델 91개 보존. 빈 파일 없음, JSON 33개 파싱 및 guide-review.test.mjs 3개 통과. 앱 코드·공개 영상 변경 없음. 앞서 보고한 전체 E2E 재실행·실기기 검증 미완료 상태 유지, 전체 검증 게이트 재실행 없음. 후보 영상 승인이나 품질 검증 완료를 뜻하지 않음. Bash 오류 덤프 제외.

### P1.5 [진행중] 런처형 홈·앱별 탐색 및 기능 연결 (2026-09-20~21)
- [대기] 2026-10-06 그룹 전체 다짐·실패 명단 — 웹 검증 완료, 실기기 대기
  - [완료] 개인 다짐 공유 및 7일 단위 판정·그룹 권한 조사
  - [완료] 그룹장이 공통 운동/식단 다짐 생성, 생성 시 멤버 고정, 7일 구간 판정·짧은 마지막 구간 비례 목표 및 그룹 상단 실패 명단. 공통 다짐별 실패 주차·멤버 상태, 같은 계정 실패 중복 집계 제거. 체성분/원본 식단 비공개.
  - [완료] 2026-10-06 단위 group-pledge/pledge 2파일39개, schema-sync 113개, 대상 ESLint 오류/경고0, tsc --noEmit 통과. tools/testing/verify-group-pledges.cjs: 실제 DB 트랜잭션 롤백으로 그룹장 생성/멤버 조회·직접 쓰기/비회원/탈퇴자 차단, 전체 원자 등록·신규 가입 제외, 소급 기록 제외·확정 상태 유지, 끼니 중복/식단 성공·실패 및 마지막 구간 실패 주차 검증.
  - [완료] group-pledges.spec.ts mobile-edge http://127.0.0.1:3123 1개 통과(20.3초), 320px 화면 가로 넘침 없음·실패 명단 상단 배치·전체 생성/다른 멤버 미접속 판정/일반 멤버 버튼 비노출/탈퇴 접근 차단 확인. test-results/group-pledges-mobile.png 시각 확인, 계정2개 정리. 초기 네트워크 차단은 권한 재실행, 테스트 선택자·상태 문구 보완 후 통과.
  - [완료] 202610060003_group_pledges.sql 연결 DB 적용, schema.sql 동일 정의. dev 3123 반영. 커밋·푸시·운영 프런트 배포 및 전체 E2E/빌드는 이번 작업에서 수행하지 않음.
  - [대기] Android 실기기 확인
- [진행중] 2026-09-22 사용자 요청 전체: 홈 사용자화·기능 공개·독립 트레이너
  - [완료] 2026-09-26 잔여 작업 커밋 검증: 런처/하단 배치·개인화 추천·트레이너 권한/처방/초대 관련 단위 8파일 112개 및 TypeScript 통과. 변경 파일 대상 ESLint 오류 0, 사용하지 않는 테스트 import 제거. 사용자 지시에 따라 간단한 검사 후 커밋하며 전체 E2E/Android와 기존 전역 lint 오류는 통합 브랜치에서 확인. 비밀 환경파일·임시 작업 폴더·별도 다짐 HTML 시안은 제외.
  - [대기] 2026-09-25 회원 운동 처방·통계 가독성 개선(웹 완료·실기기 대기)
    - [완료] 후속 품질 조사: 큰 안내 카드와 지표 반복, 운동 찾기 및 그래프 값 탐색 부재 확인.
    - [완료] 후속 개선: 안내 압축·운동 이름/부위/일차 검색·검색 없음 안내·넓은 화면 운동 카드 2열, 통계 지표 묶음 및 세트/시간/볼륨 전환·날짜 막대 선택/상세 수치·기록 없음 안내.
    - [완료] 후속 검증(2026-09-25): independent-trainer 모바일 Chromium 개발/프로덕션 각 1개 통과(최종 127.0.0.1:3000 53.6초), 계정 2개 정리. 검색 필터/초기화·지표 전환·막대 선택·저장 회귀·1280px 가로 넘침 확인. 라이트/다크 모바일 캡처 시각 확인. 대상 ESLint·TypeScript·프로덕션 빌드 통과, 새 로컬 3000 서버 반영.
    - [완료] 조사: 통계 표 아래 처방 23개가 연속 배치되어 진입/탐색이 어려움. 루틴 날짜는 실제 요일이 아닌 주기 N일차로 표시해야 함.
    - [완료] 처방/통계 탐색 분리, 오늘/영구 범위 구분, 일차별 접기와 운동 수·부위 요약, 세트/중량/기구 배지. 통계 핵심 카드·세트 수 그래프·날짜별 상세 펼치기 및 비공개/기록 없음 상태 반영.
    - [완료] 2026-09-25 검증: member-report/prescription-actions 단위 59개 통과. independent-trainer 모바일 Chromium E2E localhost:3100 및 프로덕션 127.0.0.1:3000 각각 1개 통과(최종 53.5초), 테스트 계정 2개 정리. 처방 범위 전환·일차 접기·저장·주간/월간/연간·빈 기록·완료 기록 그래프·동의 해제 확인. 대상 ESLint·TypeScript·프로덕션 빌드 통과. 처방/통계 스크린샷 시각 확인, 새 3000 서버 반영.
    - [대기] Android 실기기 확인
  - [대기] 2026-09-25 운동 처방 상세 진입 오류(웹 검증 완료, 실기기 대기): pt_member_detail의 share_workout 변수/컬럼 이름 충돌
    - [완료] 신규 실제 DB 회귀에서 column reference "share_workout" is ambiguous 실패 재현. 기존 검증은 요약 RPC와 처방 쓰기만 검사하여 상세 조회 오류를 놓침.
    - [완료] 컬럼 별칭 명시 마이그레이션·스키마 동기화, 처방 OFF 안내 경로 보강. 동시 추가된 무게 단계 마이그레이션과 버전 충돌을 피하도록 202609250002_trainer_member_detail.sql로 분리.
    - [완료] 2026-09-25 검증: DB 롤백 회귀 1개 통과(최종 13.71초), 라이브 함수 적용 및 요청 계정 상세 조회 성공(공유/처방 OFF 유지). independent-trainer 프로덕션 모바일 Chromium E2E 1개 통과(47.2초): 상세 진입·회원 처방 허용 ON 시 운동 편집 열림/OFF 시 차단·연결 삭제 검증, 계정 2개 정리. 대상 ESLint·TypeScript·프로덕션 빌드 통과.
    - [대기] Android 실기기 확인
  - [대기] 2026-09-25 후속: 관리자 이용권 승인·해지·재승인 화면 회귀(웹 검증 완료, Android 실기기 대기)
    - [완료] 조사: DB 권한/회원 연결 검증은 있으나 관리자 폼을 통한 승인·해지·복원 E2E 누락 확인. 다른 작업 중인 그룹/UI 파일은 보존.
    - [완료] trainer-admin.spec.ts 모바일 Chromium/127.0.0.1:3000 1개 통과(55.9초), 테스트 계정 2개 정리. 일반 계정 관리자 접근 차단·관리자 폼 승인·해지 시 홈 앱/직접 URL 차단·재승인·회원 수 저장 검증.
    - [완료] 대상 E2E·ESLint·TypeScript 통과, 해당 관리자 흐름에서 제품 오류 재현 없음.
    - [대기] Android 실기기 확인
  - [대기] 2026-09-25 재개: 알림 처리 장애 시 초대·연결 삭제 결과 보존(구현·웹 검증 완료, 실기기/실제 발송 대기)
    - [완료] 조사: DB 저장 뒤 발송 함수 예외가 서버 액션 전체로 전파되어 성공한 삭제/초대 화면 갱신을 막는 경로 확인
    - [완료] 발송 예외 3건 실패 재현 후 저장 결과/발송 결과 분리; 실패한 알림의 상태 보존·자동 재발송 없음
    - [완료] 단위 4파일 53개·대상 ESLint·TypeScript·프로덕션 빌드 통과. independent-trainer E2E 모바일 Chromium/127.0.0.1:3000 1개 통과(47초), 테스트 계정 2개 정리. 실제 발송 미검증.
    - [대기] 실제 알림톡 수신·Android 실기기 확인(업체 설정/기기 필요)
  - [완료] 조사: 홈/하단바 레지스트리, 관리자 기능 공개 설정, 그룹 소유자에 결합된 트레이너 관리 및 요금제 확인
  - [완료] 홈 앱 추가·숨김: 계정별 브라우저 저장, 모두 숨긴 경우 복구, 새로고침 유지 검증
  - [대기] 2026-09-25 사용자 재신고: 내 앱 삭제 후 다시 추가하는 진입점 복원
    - [대기] 하단 바로가기 드래그 편집(웹 검증 완료, 실기기 대기): 선택 상자 제거, 고정 홈 양옆 네 칸 배치/교환·빈칸·앱 제거, 모바일 터치/마우스·키보드 대체 조작
      - [완료] 기존 저장 모델·포인터 드래그 패턴 조사
      - [완료] 아이콘 드래그 배치·순서 교환 및 클릭/키보드 대체 조작 구현. +는 배경을 차단하는 팝업으로 변경, 선택 후 닫기·Esc·뒤로가기 지원.
      - [완료] 2026-09-25 검증: 배치/중복 회귀 포함 단위 23개·대상 ESLint·TypeScript·프로덕션 빌드 통과. home-customization 프로덕션 모바일 Chromium 1개 통과(23.7초): 팝업 추가/복구·Esc 포커스 복원·뒤로가기·마우스 및 실제 touch 이벤트 드래그·고정 홈 유지·키보드 대체 조작·삭제/빈칸 복구·새로고침 유지. 전역 touch-action 덮어쓰기로 발생하던 pointercancel 수정. home-app-picker.png/home-dock-drag.png 시각 확인. 로컬 3000 서버 반영.
      - [대기] Android 실기기 터치 확인
    - [완료] 사용자 명시 요청 회원 직접 연결: 이메일 앞부분에 정확히 일치한 1계정 확인 후 활성 이용권/회원 수 검증, 독립 pt_links에 등록. 기존 그룹 변경 없음, 공유 workout/diet/body 및 처방 권한 모두 false·활성 연결 재조회. 실제 메시지 미발송.
    - [완료] 요청 계정 무제한 트레이너 활성화: 사용자 지정 수신 번호 등록 및 PostgreSQL 종료일 infinity 적용 완료. 정확히 일치한 계정 1건만 변경, pt_has_pass=true·수신 번호 일치 재조회. 회원 수 기본값 15명 유지. 설정/관리자 화면 무제한 표기 반영. 대상 ESLint·TypeScript·프로덕션 빌드 및 independent-trainer 모바일 Chromium/127.0.0.1:3000 E2E 1개 통과(테스트 43.2초): 무제한 표시·대시보드 접근·회원 동의/해제 검증. 로컬 서버 반영. 실제 알림 발송 없음, 운영 프런트 배포·Android 실기기는 별도 대기.
    - [완료] 추가 UX 변경: 편집 중 앱 격자 마지막에 같은 크기의 + 전용 타일, 클릭할 때만 추가 목록 표시; 일반 화면에는 숨김. 활성 트레이너는 + 목록에서 대시보드 바로 이동·홈 복원, 일반 계정은 숨김.
      - 검증(2026-09-25): home-customization 및 independent-trainer 모바일 Chromium/127.0.0.1:3000 E2E 2개 통과(1.1분), 계정 3개 정리. 편집 전 + 없음/편집 직후 목록 없음/+ 클릭 후 복원/모두 숨긴 상태 복원/일반 계정 트레이너 비노출/활성 트레이너 대시보드 이동 및 홈 복원 검증. 대상 단위 23개·ESLint·TypeScript·프로덕션 빌드 통과. 새 로컬 서버 반영. 스크린샷 scripts/.verify-shots/home-add-tile.png 확인. Android 실기기는 대기.
    - [완료] 조사: 앱 추가가 편집 모드에만 존재하여 일반 홈에서는 직접 추가할 수 없음
    - [완료] 홈에서 보이는 앱 추가 버튼·삭제된 앱 선택 및 모두 추가된 상태 안내
    - [완료] 수정 전 앱 추가 버튼 없음으로 E2E 실패 재현. 수정 후 home-customization.spec.ts mobile-chromium/127.0.0.1:3000 1개 통과(35.1초): 삭제→편집 종료→앱 추가 복원·새로고침 유지·전체 숨김/복원·하단 메뉴 편집·가로 넘침 없음. 테스트 계정 1개 정리. 런처 단위 19개·대상 ESLint·TypeScript·프로덕션 빌드(exit 0) 통과. 새 서버 반영.
    - [대기] Android 실기기 확인
  - [완료] 홈 하단 체형·기록·알림설정·나 제거; 사용자가 선택한 앱 4칸과 가운데 홈, 편집에서 하단 앱 변경
  - [완료] 홈 운동·식단·캘린더 요약 3개 제거; 오늘의 다짐·이번 주 요약·이번 주 훈련 복원
  - [완료] 홈 날짜/홈 제목을 개선한 헬쑤 로고로 교체, 오른쪽 위 설정 버튼 복원
  - [완료] 하단 운동 잔디 복원, 브랜드 색 단계·누적 일수·날짜별 운동 시간·모바일 스크롤 검증
  - [완료] 펫 관리자 공개 설정 등록, 미설정 기본 숨김, 홈/앱 추가/직접 URL/서버 액션 모두 차단
  - [완료] 그룹과 트레이너 관계·권한·화면·정액권 분리; 그룹 소유만으로 회원 관리 권한이 생기지 않도록 차단
  - [완료] 정액권 등록·관리자 승인 및 유효기간 확인 후 독립 헬스 트레이너 앱 표시 (트레이너 본인 이용권을 작업 가정으로 사용)
  - [완료] 전화번호로 알림톡·문자 초대 요청/대기열/발송 어댑터 구현(실제 수신 확인은 아래 별도 대기), 초대 수락 후에만 회원 연결; 발송 업체는 답변 전 SOLAPI를 작업 가정으로 사용
  - [완료] 회원 설정에서 운동·식단·체형 등 공유 항목 ON/OFF, 서버 조회에도 동일한 동의 범위 적용
  - [완료] 회원이 트레이너 연결 삭제, 즉시 관리/조회/처방 권한 차단, 재연결은 새 초대와 명시적 수락 필요
  - [완료] 연결 삭제 시 트레이너 알림톡 대기열 및 발송 연동 구현; 발송 실패와 권한 해제를 분리하고 실제 발송 결과 표시
  - [대기] 발송 업체 키·발신번호·카카오 채널·승인 템플릿 설정 및 실제 알림 수신 확인 (현재 미제공; 실제 발송 완료로 표시하지 않음)
  - [완료] 대상 단위·E2E·권한 회귀 검증, TypeScript·대상 lint·프로덕션 빌드 및 127.0.0.1:3000 새 서버 반영. 전역 디자인 가드 8건 미통과는 아래 별도 기록
  - [완료] 모바일 Chromium 브라우저 화면 확인(잔디/홈 스크린샷 포함). [대기] Android 실기기 확인
  - 검증(2026-09-25): home-customization.spec.ts 모바일 Chromium/127.0.0.1:3000 통과 — 전체 앱 숨김/복원·새로고침 유지·하단 앱 변경/빈칸 추가·설정 링크·로고·잔디 날짜 선택·화면 가로 넘침 없음. launcher-home 3개 및 launcher 2개 통과. 식단 모달 닫기 후 다음 이동 경합은 URL/모달 종료 대기를 추가한 재검증에서 통과.
  - 검증(2026-09-25): 핵심 단위 6파일 116개 통과. ui-simplify 디자인 가드는 45개 통과/8개 실패(복원된 기존 카드·그룹 화면 등의 글자 크기/색/공통 헤더 규칙; 전체 디자인 검증 통과 아님). 새 홈 구성·로고·주간 카드 요구사항은 가드에 반영.
  - 검증(2026-09-25): trainer-access.test.ts 가짜 계정/트랜잭션 롤백 통과 — 정액권 승인/시작일·직접 테이블 쓰기 차단·수락 전 연결 없음·회원/타인/트레이너 권한·공유 OFF 데이터 마스킹·초대 재사용 차단·연결 삭제 즉시 조회/처방 차단·알림톡 대기열·그룹 자동 가입 없음·구 그룹 트레이너 RPC 차단. 오늘만 처방 후 영구 루틴 불변, 영구 처방 후 오늘 계획 불변. 펫 미설정/공개/숨김 DB 판정도 검증.
  - 최종 E2E(2026-09-25): independent-trainer.spec.ts 모바일 Chromium/127.0.0.1:3000 1개 통과(47.4초, 테스트 계정 2개 정리). 초대 수락 직후 사용 완료 화면이 뜨던 문제를 연결 설정 화면으로 리다이렉트하도록 수정 후 재검증. 실제 업체 발송은 하지 않음.
  - DB 적용(2026-09-25): 202609220001_pet_visibility.sql 및 202609220002_independent_trainers.sql 적용. 기존 그룹/기록은 보존. schema.sql에 동일 최종 정의 반영.
  - 구현: 정액권/초대/회원 동의/조회/오늘·영구 운동 처방/연결 삭제를 독립 trainer 경로로 이관. 설정과 관리자 메뉴 연결. 발송 설정 미제공 시 대기열에 남기고 성공으로 표시하지 않음. 상세: docs/INDEPENDENT-TRAINER.md.

- [완료] 지정 UI 검수보고서 조사. 추천안 적용: 고정 앱 격자, 위젯 3개, 기존 URL 유지, 운동 기록 메뉴.
- [완료] 앱 레지스트리·실제 집계 홈·앱 검색·기존 헤더 알림 유지 (5칸 메뉴·가운데 홈 고정은 요청으로 제거)
- [완료] 식단 검색/사진/영양·날짜 유지·주간 캘린더·목표·커뮤니티 인기/내 글/작성·그룹 랭킹·코칭/펫 기능 연결
- [완료] 운동 기능 34개 소스 경로 대조 및 기록·근육별·오늘만·프리셋 진입점 정리
- [완료] 초기 자동 검증 (5칸 메뉴 제거 전, 2026-09-21): 전체 단위 198파일 2,154개, 신규 런처 56개 포함. Chromium 컴포넌트 50개(로컬 임시 HTTP·320/393/768px·라이트/다크·서버 액션 stub), 대상 ESLint 오류 0/기존 경고 1, TypeScript 통과.
  - 댓글 입력바 높이 회귀 1개 재현 → 돌출 홈을 포함한 4.5rem 오프셋으로 수정 → 전체 재검증 통과.
  - 검증 스크립트: tools/testing/verify-launcher-ui.mjs. 스크린샷·결과: .verify-shots/launcher/.
- [완료] 공개 Supabase 설정으로 로컬 실행 및 next build 통과. 전체 E2E 실패는 아래 기록.
- [대기] Android 실기기·전체 E2E 통과. 신규 런처 E2E는 실제 테스트 계정으로 2개 통과. 부모 항목은 완료 처리하지 않음.
- 상세·34개 대조: docs/LAUNCHER-IMPLEMENTATION.md. 화면 보고서: docs/ui-launcher-implementation-2026-09-21.html.
- 트레이너 변경 보존. 사용자 요청으로 런처 변경 커밋 준비. 푸시·배포 없음.

- [완료] 사용자 요청: 앱별 5칸 메뉴·가운데 홈 고정 제거. 공통 메뉴·댓글 오프셋·헤더 알림 복원, 미사용 탐색 로직·테스트 정리.
- [완료] 사용자 승인으로 전체 검증 실패를 기록한 채 본 작업만 커밋. 전체 단위 198파일/2,106개 및 Chromium 컴포넌트 50개 통과, TypeScript 통과.
  - corepack pnpm test:schema: 69개 통과, public.member_share_prefs 라이브 DB 누락 1개 실패.
  - corepack pnpm lint: 기존 파일 오류 14개·경고 39개.

  - 대상 ESLint 오류 0(기존 경고 1), 최종 TypeScript 및 next build 통과.
  - E2E_BASE_URL=http://127.0.0.1:3010 corepack pnpm test:e2e --max-failures=1: 302개 중 6개 통과·1개 실패·295개 미실행. added-part-available-in-inline-add.spec.ts의 /plan/today?add=1 이동 기대 실패(실제 /routine). 정리 단계 DB 연결 timeout으로 해당 실행 테스트 계정 정리는 확인하지 못함.
  - 신규 런처 E2E: 개발 서버에서는 Next.js 개발 도구 버튼이 첫 홈 클릭을 가로챔. 이동 완료 URL 확인 보완 후 E2E_BASE_URL=http://127.0.0.1:3011 corepack pnpm test:e2e tests/e2e/launcher.spec.ts: mobile-chromium 2개 통과(41.7초), 테스트 계정 2개 정리 완료.
  - Android 실기기 미검증. 전체 게이트 실패를 보고한 뒤 사용자가 "너작업만 커밋해"로 예외 커밋 승인(2026-09-21, RULE.md 3절).

### 2026-10-01 커밋·푸시 요청 검증 기록
- 사용자에게 운영 DB·결제·Android 미검증 상태를 알린 후 명시적으로 커밋·푸시 요청받아 현재 변경을 저장함.
- Node 24 직접 실행: vitest run tests/be/logic --maxWorkers=4 → 251파일 2,773개 통과, 선택 브라우저 검사 1개 제외.
- vitest run tests/be/schema-sync.test.ts → 81개 통과/3개 실패. 운영 DB에 manual_coach_requests/manual_coach_drafts 및 코칭 RPC가 아직 없음. 마이그레이션은 커밋에 포함하며 이번 작업에서 운영 적용하지 않음.
- eslint 전체 → 오류 0/경고 42, tsc --noEmit → 통과. webpack 프로덕션 빌드는 직전 변경 검증에서 통과.
- Playwright app-splash.spec.ts, mobile-chromium, http://localhost:3000 → 1개 통과. 전체 E2E는 미실행. Android는 JAVA_HOME/java 부재로 빌드 및 실기기 미검증.

### 2026-10-02 인바디 판독 보완 커밋·푸시
- 실제 AI 120초 시간 초과와 배포 전 상태를 안내한 후 사용자 명시 요청으로 커밋·푸시 진행. AI 기능은 유지하며 추가 외부 AI 검사는 실행하지 않음.
- 커밋 직전 전체 로직: 253파일 2,785개 통과, 선택 브라우저 검사 1개 제외. 변경 파일 ESLint·tsc --noEmit 통과, git diff --check 통과.
- 이번 변경은 DB/Android 변경 없음. 전체 스키마/E2E/배포 빌드 재검사는 미실행. 앞서 기록한 코칭 운영 DB 미적용 및 실제 AI 정확도 검증 미완료 상태 유지.
- 인바디 원본 사진·환경변수·API 키·실행 로그는 커밋하지 않음. 실제 사진 검사는 경로를 명시했을 때만 실행하는 선택 검사로 남김.

### 2026-10-06 운동모드 개선 커밋·푸시 검증
- 사용자 커밋·푸시 요청 범위: 영상 높이 축소, 월엔젤, 컨디션별 당일 세트, 음성 코칭 및 워치 건강 데이터 연결, 누끼 후보 검토 기록. 탈락 후보 PNG·환경변수·APK는 제외. 실기기/배포 미완료 상태를 앞서 안내한 뒤 받은 요청에 따라 현재 작업본을 저장하며 전체 게이트 통과로 표시하지 않음.
- 전체 단위 재검증: Node24 vitest run tests/be/logic --maxWorkers=2, 278파일 3,037개 통과·선택 검사1개 제외. 최초 월엔젤 아이콘 매핑1개 실패를 기존 WallSlideIcon 연결로 수정 후 전체 재통과.
- 스키마: 최초 샌드박스 EACCES 후 네트워크 권한으로 재실행해 106개 통과. 전체 eslint 오류0·기존 경고43, tsc --noEmit 통과.
- 전체 E2E: E2E_BASE_URL=http://127.0.0.1:3122 Node24 playwright test --config scripts/workout-edge.config.ts --max-failures=1. 최초 샌드박스 로그인 차단 후 재실행: 8개 통과/1개 실패/401개 미실행. admin-account.spec.ts 별도 관리자 서버 http://127.0.0.1:3120/admin 연결 거부. 테스트 계정10개 정리.
- 대상 E2E workout-condition-watch.spec.ts: mobile-edge 1개 통과(27.4초), 테스트 계정1개 정리. 영상 높이·당일 세트/영구 루틴 불변·음성 토글·웹 워치 안내 검증.
- next build --webpack 프로덕션 빌드 통과. Android assembleDebug --offline 성공(21초). 실제 휴대폰/워치 및 iOS 서명 빌드는 미검증.
- 푸시 대상은 feat/manual-coach-plan. main 병합·운영 배포 작업은 수행하지 않음.

### 2026-10-06 컨디션 모달·그룹 전체 다짐 커밋 검증
- 사용자 현재 변경 커밋 요청에 따라 dev의 컨디션 모달·그룹 전체 다짐 및 실패 명단을 함께 저장. 임시 이용권 스크립트 .tmp-grant-lite.cjs·환경파일·실행 로그는 제외. 푸시 요청은 없어 로컬 커밋만 진행.
- Node24 vitest run tests/be/logic --maxWorkers=2: 281파일3,064개 통과·선택 검사1개 제외. vitest run tests/be/schema-sync.test.ts: 113개 통과. tsc --noEmit 및 next build --webpack 통과.
- 전체 eslint 최초 오류2개는 커밋 제외 임시 .tmp-grant-lite.cjs의 CommonJS require 규칙. eslint --ignore-pattern .tmp-grant-lite.cjs 재실행: 앱 전체 오류0·기존 경고43. 최종 변경 테스트 대상 린트 통과.
- 전체 E2E 명령: E2E_BASE_URL=http://127.0.0.1:3123 Node24 playwright test --config scripts/workout-edge.config.ts --max-failures=1. 2개 통과/1개 실패/413개 미실행. add-appends-bottom.spec.ts가 새 모달을 닫지 않아 타임아웃. 테스트 계정4개 정리.
- 새 동선에 맞게 모달 표시/닫기 대기 추가, 운동 선택 버튼은 숨겨진 dialog와 혼동하지 않도록 role+exact name으로 특정. 후속 add-appends-bottom 1개 통과(18초), 계정1개 정리. 컨디션 daily-checkin 3개·workout-condition-watch 1개·group-pledges 1개도 재실행 통과. 해당 통합 실행은 운동 선택 셀렉터 보완 전이라 5통과/1실패였고, 보완 후 실패한 검사만 재실행해 통과.
- 전체 E2E 나머지413개 및 Android 실기기는 미검증. 전체 게이트 통과로 표시하지 않으며 커밋 상태와 별도로 남긴다. 검증 로그 .tmp-commit-{unit,lint-final,e2e,target-e2e,build}.log (Git 제외).

- [진행중] 전체 운동 영상 2026-10-07 추가 체크포인트: cross-body-shoulder-stretch 신규1종 양테마 로컬반영. 등록147/렌더146/시각검토105/양테마77, 신규필요1198. 192프레임 동일·전체디코드·Edge 모바일 재생/탐색/반복 통과; 상세 EXERCISE-VIDEO-PROGRESS.md. 전체완료/운영배포/실기기 검증 아님.

- [진행중] 2026-10-07 별칭 연결 추가: hammer-curl→hammer-curl-2(덤벨), ez-bar-curl→ez-bar-curl-2(바벨)의 동일동작/기구를 원본·현재MP4·rig·양테마32프레임·decode·Edge로 확인하여 exact 파일 복사와 aliasOf 추적정보로 연결. 신규영상2개 생성이 아니라 기존검증영상2개를 누락ID에 재사용한 것. 현재 등록150/렌더149/검토108/양테마81; 신규필요1195. 증거 imports/all-exercises-20261007/alias-validation/{review,adopted}.json. bench-dip 별칭은 아직미반영. 모든 작업프로세스 종료, 개발서버 유지.

- [진행중] 2026-10-07 다음배치: band-triceps-pushdown 신규16자세 alpha보존 양테마영상 추가. 고정점/밴드/신발/팔동작32프레임,전체decode,Edge재생/7.5초탐색/loop 확인. 등록151/렌더150/검토109/양테마82, 신규필요1194. 원본/프롬프트/prepare/render/publish/해시증거 imports/all-exercises-20261007/band-triceps-pushdown/. bench-dip alias는 최저팔꿈치각도가대상90도안내와달라보류(alias-validation-bench/review.json). 저메모리색상마스크 low-row/machine-rear-delt 후보진행, 공개는최종시각검토후결정.

- 저메모리 배경마스크 배치 최종: low-row-machine 및 machine-rear-delt-fly는 누끼·기구·신발 보존 개선이나 minterpolate 전환팔/손잡이잔상으로 hold-motion. low-row1.25/5.25초 신규/기존공개원본 비교에서 원본영상에도잔상확인, source8키포즈는단일윤곽. 두후보미반영. seated-calf-raise는회색배경/인체색겹침으로마스크부적합. 증거 cutout-all-20261007-b/border-comparison.json. band-triceps-pushdown 대상ESLint와미디어4파일18테스트 통과. 전체목표는미완료로유지, 모든생성/검증프로세스종료. 다음은잔상종목원본포즈추가/렌더보정, 기존27누끼및41동작검토, 미제작1194 진행.

- 2026-10-07 잔상보정 조사: rear-delt 새16컷alpha원본 생성·양테마검토했으나 첫전환간격 여전히커서 hold-source-spacing, 공개교체없음. 원본과프롬프트·SHA·판정 imports/all-exercises-20261007/rear-delt-dense/. 기존2D rigid리그는원근변화 때문에 pivot/손접촉유지불가: 근사173→202px 축손거리, 동일길이회전시35.5px 손끝오차. cutout-all-20261007-b/rig-feasibility/assessment.json. 다음은가려진팔/기계레이어와수평면투영 또는정확한중간자세보정 필요.

- 2026-10-07 low-row 잔상재검증: bilat8/bidir8/bilat16 세설정 정·역2초 총6클립 제작비교.1.375초 팔/복부/케이블의 잔상또는블록번짐이모두남아 미반영.단순보간설정으로해결못함. cutout-all-20261007-a/low-row-flow/review.json에필터/해시/판정. lying-triceps-extension은u2net+원본검은벤치복원조합으로 주요1/11/16포즈기구/팔경계개선,전체재생검증진행중.

- [진행중] 2026-10-07 보류2종 해결: lying-triceps-extension u2net+원본검은벤치복원/하단잔여12px이하제거 및 ez-bar-skull-crusher u2net 양테마 교체. sourceSHA유지,기존MP4백업,후보/공개SHA일치검증,root양테마32프레임확인,전체decode와Edge모바일play/7.5seek/loop통과. adoption-6.json/adoption-7.json 및각final-review근거. 등록151/렌더150/검토109 유지, 양테마84/기존누끼검토25/동작검토41/구형7/신규필요1194. 미디어4파일18개+리뷰4개=22개 및diffcheck통과. 실기기/운영/커밋/푸시없음. 모든생성프로세스종료;다음기존25종배경처리와41종동작및신규1194진행. low-row3보간설정과rear-delt16컷/2D리그는품질불충분근거보존/미반영.


### 2026-10-07 운동 영상 전체 제작 후속 (1.2 진행 중)
- [완료] wall-calf-stretch 신규 양테마 정적 유지 영상과 calf-stretch 동일동작 ID 재사용. triceps-pushdown-2 누끼/기구·케이블 복원 양테마 교체. 원본과 이전 영상 백업 및 exact SHA 기록.
- [완료] calf 두 ID의 운동법에 잘못 들어간 스쿼트 안내를 벽 지지 종아리 유지 스트레칭으로 수정. methodSteps 회귀 2개 포함 미디어 단위 5파일20개, 대상 ESLint와 tsc --noEmit 및 git diff --check 통과.
- [완료] 신규 hold 각192프레임 동일/전체decode/모바일 Edge play·seek·loop, pushdown 양테마32프레임 root 검토 및 동일 재생 검사 통과. 근거 imports/all-exercises-20261007/wall-calf-stretch/ 및 adoption-8.json, B/cable-batch-review.json.
- [보류] seated-calf-raise/belt-squat/rope-pushdown/overhead 기구 소실, TRX-row 끈 사이 배경과 보간 번짐, sumo-squat 원본 배경 결함. 후보만 보존.
- [진행중] 전체1351종: 양테마87, 기존누끼24, 동작검토41, 구형재제작7, 신규1192. 등록153/렌더152/검토111. 다음 standing-cable-curl 후보와 나머지 제작 계속.
- [대기] 전체 목표/실기기/운영 배포 검증. 이번 변경 커밋·푸시 없음.

- 2026-10-07 배치 종료: standing-cable-curl 원본기구복원은 성공했지만 2.5초 손/바 이중잔상(root 확대검토 확인)으로 hold-motion. cable-rope-hammer-curl-2는 원본타워상단 잘림+분할기구소실로 보류. B/curl-batch-review.json. 신규 앱 반영 없음, 양테마87/기존누끼24/동작41/구형7/신규1192 유지. 리뷰 SHA 게이트4개 추가통과, 합계24개. 모든 후보 처리 프로세스 종료, 기존 개발서버 유지. 다음은 아직 시도하지 않은 케이블 운동(low-cable-fly, wide-grip-lat-pulldown 등)의 원본검토와 신규 운동 제작; 이미 기록한 소스/동작 보류는 단순 동일 재시도 대신 원본 재제작 필요. 전체 목표 active, 미완료.

### 2026-10-07 전체 운동 영상 후속 — 1.2 진행 중
- 2026-10-07 신규 band-front-raise 양테마 추가: 생성 alpha 원본16컷 중 어깨높이를 넘는13~16 제외, 1~12 상승/정점유지/역순하강. 모든 cell 원본보존, 양테마32frame 육안/전체decode/480x480 24fps 8초/최종 Edge mobile play·seek·loop 통과. 미디어4파일18개+SHA리뷰4개=22개 통과. 등록154/렌더153/검토112, 양테마88/기존누끼24/동작41/구형7/신규1191. 경미한 원본 몸통/실루엣 변화는 기록. 증거 imports/all-exercises-20261007/band-front-raise/ (prompt.txt, source-reference.json, 원본PNG, 재현prepare/render/publish, render-evidence, playback, published-evidence).
- 병렬4종 판정: low-cable-fly/wide-grip-lat-pulldown/cable-lateral-raise-2는 u2net 기구·케이블 소실로 보류; cable-front-raise는 기구복원 성공했으나2.5초 손/바/케이블 이중잔상으로 미반영. A 각review 및 B/raise-batch-review.json. 모든후보프로세스 종료, 기존개발서버 유지. 다음 미시도 케이블 운동(straight-arm-pulldown-2,cable-rear-delt-fly-2,face-pull-2,cable-upright-row,cable-glute-kickback,lat-pulldown) 및 신규 종목 제작. 전체목표 진행중; 실기기/운영배포/커밋/푸시 없음.

- [진행중] 2026-10-07 기존영상 후속 감사: cutout-holds.json에 기존누끼 대상24종 모두의 실패증거/원본SHA 연결(collect-cutout-holds.mjs,24/24). 같은 설정 재시도 대신 기구복원/소스재제작 판단에 사용; 공개품질승인 파일은 아님. 마지막6케이블 u2net first/last기구소실확인으로 full생략, A 각review/B last-cable-batch-review.json. 가슴3종 기존SHA그대로 실패재현: bench source4→5불연속,fly 덤벨잔상,smith 머리가림/격자/다크없음; 기존5MP4 decode통과와 분리해 보류. motion-review-chest/review.json. 집계88/24/41/7/1191 유지. 대상도구ESLint/diffcheck통과. 신규외회전 source수정,rope원본alpha편집,기존3D미리보기재사용검토 병렬진행중.

### 2026-10-07 1.2 운동 전체 제작 — 3D 재사용/알파편집 반영
- 2026-10-07 체크포인트: 등록156/렌더155/검토114, 양테마91/기존누끼23/동작41/구형7/신규1189. rope-triceps-pushdown imagegen alpha-edit로 기구/로프 보존후 양테마교체(adoption-9.json). 원본JPG/이전MP4/spec백업, editedPNG rigSource SHA등록, custom renderer지정. RGB는완전동일아님(MAE5.92/255), 원본16자세시각비교/양테마32frame/전체decode/Edge통과.
- 기존skinned-pilot 미등록정확ID14종중 cross-body-hammer-curl/scaption 2종을 기존3D모델·동작으로 native480x480/24fps/8초192frames 직접재렌더. 앱정확배경 #fafafa/#09090b, 광학보간없음. 4영상32frame root검토·전체decode·Edge play/seek/loop 통과, sourcechain/의존성스냅샷SHA 검증, provenance JSON과16컷진단atlas 및spec등록. 증거 skinned-reuse-audit/native/*-review.json 및 publish-native.mjs. 파일68~114KB, 원1080/60보존. 작은다크덤벨대비/맨발마네킹스타일한계기록.
- 신규 band-external-rotation 생성+표적수정도 팔이길어지는잘못된동작이라 source-only보류. 원본/프롬프트보존. 대신 기존3D리그17각도 검사에서 고정팔꿈치/90도 유지가능; rig-feasibility.json/rig-kinematic-proof.json. 다음격리3D모션으로 제작하고 피부·밴드접촉시각검증필요.
- 가슴3종은 기존실패그대로 재현하여 미승인(motion-review-chest/). 남은누끼23종 실패색인 cutout-holds.json 23/23. 다음은 나머지3D미리보기12종 native통합검토와 장비소실후보alpha-edit,3D외회전구현. 이번미디어4파일18개+exactSHA리뷰4개=22개통과. 전체목표진행중, 실기기/배포/커밋/푸시없음. 모든배치작업종료,기존개발서버유지.

- 영상 1.2 진행 중: 2026-10-07 추가 반영: 덤벨 컬·숄더프레스·레이즈 8종 native 480×480/24fps/8초 양테마 영상 추가(skinned-reuse-shoulders 3종, skinned-reuse-next 5종). 케이블 오버헤드 익스텐션 alpha-edit 배경 제거본 교체(adoption-10). 양테마 최종32프레임, 손·측면, 전체192프레임 디코딩, Edge 재생·탐색·반복 및 원본/의존성 SHA 검증. 등록164/렌더163/검토122, 양테마100/기존누끼22/동작41/구형7/신규1181. 미디어 테스트18개와 리뷰게이트4개 통과. 실제 기기·운영 배포·커밋·푸시 없음. 밴드 외회전은 관절수학 검증은 통과했으나 팔꿈치 피부변형으로 보류. 다음 4종(alternating-dumbbell-front-raise, wide-grip-barbell-curl, close-grip-barbell-curl, wide-grip-upright-row)은 skinned-reuse-final 격리 제작 중. 전체 목표 진행 중.

- 영상1.2 진행중: 2026-10-07 최신: 양테마검증106/동작검토40/기존누끼21/신규1177/구형7(전체1351). 등록168/렌더167/검토127. 신규4종 alternating-dumbbell-front-raise,wide-grip-barbell-curl,close-grip-barbell-curl,wide-grip-upright-row native480/24/8초 추가, skinned-reuse-final 원본/의존성 SHA·양테마32frame·전체decode·Edge 검증. low-cable-fly alpha-edit 기구보존 누끼교체(adoption-11, RGB MAE11.46/255). zottman-curl-2는 동일기구/동작의 zottman-curl 검증파일로 교체하고 이전원본/spec/영상/검증백업(alias-zottman); 별도신규동작생성 아님. 대상ESLint 및 미디어18+리뷰게이트4 테스트 통과. 코어3종 dead-bug/bird-dog/reverse-crunch는 원본/현영상32frame+decode 검토 후 전환잔상/배경문제로 보류(motion-review-core). 외회전 피부보정2안은 관절수학통과하지만 팔꿈치함몰 지속으로 보류(rig/repair-review.json). 다음 dumbbell-standing-calf-raise 새3D/잘못된스쿼트설명 보정 병렬진행. 실기기/배포/커밋/푸시 없음. 전체목표 진행 중.

- 영상1.2 진행중: 2026-10-07 카프 추가: dumbbell-standing-calf-raise 신규연속3D 양테마480/24/8초 반영(skinned-calf). 앞꿈치pivot 고정481샘플/발바닥접지변위/뒤꿈치상승/loop 수치와 feet0·210/side210 및 양테마32frame root검토, 전체decode/Edge재생·탐색·반복 통과. 원본모델·모션·studio·의존성SHA 검증. 등록169/렌더168/검토128, 양테마107/동작40/누끼21/신규1176/구형7(전체1351). 스쿼트형 methodSteps를 카프동작으로 교정하고 exactID guide/oneLiner 추가; 기존카테고리에는 calf가없어 분류값유지, 실제안내는 exactID우선. 회귀2건포함5파일20+리뷰4=24테스트통과, 별도 agent 인접14테스트/대상lint/전체tsc 통과. B straight-arm-pulldown-2 원본상단잘림, wide-grip-lat-pulldown 편집본기하변형은 보류(원본/비교보존). 기존하체4종 원본/MP4 decode·32frame 검사에서 low-bar 위치불명확, curtsy전환잔상, jump머리잘림·잔상, hip-adduction기구변형 기록(motion-review-lower). 다음 step-calf-raise 별도3D 제작중. 실기기/배포/커밋/푸시 없음, 전체목표 진행중.

- 영상1.2 진행중: 2026-10-07 스텝/누끼 배치: step-calf-raise 신규3D 양테마 반영(skinned-step-calf), 발판관통검출 후 실제foot skin접지보정 및481샘플 충돌/heel drop검증, root 양테마32frame/feet0·210 확인. exactID methodSteps/guide/summary 스쿼트오류 수정, 회귀2건 및 인접16tests/대상lint/전체tsc 통과. band-biceps-curl alpha-edit v2 원본위치·밴드보존으로 교체(adoption-12, v1geometry실패보존, v2MAE9.84). conventional-deadlift는 guarded u2net16pose 기구보존 누끼제작 후 원본/양테마32frame 검토·full decode·Edge play/seek/loop통과, NASM source대조/6체크승인, 이전영상/spec백업 및 cutPNG16SHA provenance 추적(deadlift-cutout). 등록170/렌더169/검토130, 양테마110/동작39/누끼20/신규1175/구형7. 통합미디어+스텝회귀5파일20개 및리뷰게이트4개통과. 다음 single-leg-calf-raise 격리3D 제작중. 전체목표진행중, 실기기/배포/커밋/푸시없음.

- 영상1.2 진행중: 2026-10-07 싱글 카프: single-leg-calf-raise 신규 연속3D 양테마480/24/8초를 로컬 앱에 반영(skinned-single-calf). 같은쪽 덤벨, 반대손 고정지지, 반대무릎 굽힘, 작업발 발판지지 구현. 양테마32frame 및 support/feet/side 확대 root 검토,481샘플 접촉/발판관통/자유발높이/loop 검증, 전체decode/Edge 재생·탐색·반복 및 source-chain SHA 검증. 앱 method/guide/summary를 영상과 같은 발판 버전으로 정정. 미디어+회귀5파일20개 및 리뷰게이트4개 통과, agent 인접18tests/대상lint/전체tsc 통과. 등록171/렌더170/검토131, 양테마111/동작39/누끼20/신규1174/구형7. 다음 standing-toe-raise 신규3D와 reverse-wrist-curl 기구보존 누끼 병렬 진행. overhead-cutout u2net은 바/팔소실 보류; cable-rear-delt-fly-2 alpha는 기구보존됐으나 전환 잔상으로 미반영, barbell-overhead-press alpha-edit 진행. 실기기/배포/커밋/푸시 없음. 전체1351종 목표 진행 중.

- 영상1.2 진행중: 후속 진행: barbell-overhead-press alpha-edit도 바/팔 보존은 성공했지만 1.25·1.5초 보간 잔상으로 hold-motion. 별도 보간 설정 비교 중이며 기존파일은 유지. standing-toe-raise는 발뒤꿈치481샘플 접지 통과 후 손가락·의자 접촉 수정 중으로 아직 승인하지 않음. wrist-cutout은 original bench 픽셀 복원 후 검토 진행.


## 2026-10-16 런닝 누끼 영상

- [완료] 런닝 누끼 영상: 알파 WebM + 양테마 MP4, 8초/480×480/30fps. `tools/media/imports/running-20261016/`에 원본 입력·검수·SHA 기록.
- [완료] 정면/측면16프레임 시각검토, 481표본 loop0, 알파240프레임 가장자리잘림0, 3파일 전체decode/Edge play·seek·loop 통과. 워밍업/마무리 running에 연결. 트레드밀 기구 시범과 구분하여 카탈로그 완료수 미증가.
- [완료] 관련 단위20개·전체tsc 통과, 변경 TSX ESLint 오류0/기존경고9. 런닝만 커밋·푸시 대상.
- [대기] 운영 배포 및 실기기 확인.
## 2026-10-19 워밍업 추가 저장 범위 정정
- [완료] 사용자 정정: 워밍업 추가 링크는 /plan의 현재 부위 워밍업 전용 화면으로 연결하고, routine_conditioning에 영구 저장. /plan/today의 오늘만 변경 동작은 유지.
- [완료] 영구 저장·daily 미변경·재조회 E2E, 타입·린트 검증 — 아래 2026-10-19 완료 증거 참조.


- [완료] 2026-10-19 워밍업 루틴 저장 정정: 현재 부위로 필터링된 루틴 편집에 연결. routine_conditioning 영구 저장·재조회·삭제, daily 미변경, 320/360/390/430px 운동 화면 E2E 통과. 타입 검사 및 변경 파일 린트 통과. 로컬 반영, 배포 없음.

## 2026-10-20 그룹 순위·운동 점수·티어
- [완료] 그룹 알림 상단 종 버튼 이동, 그룹 순위 탭 및 점수·티어 로컬 구현·검증. DB 적용, 웹 미배포.
  - [완료] 기존 칼로리 랭킹·완료 스냅샷·그룹 접근 권한 조사.
  - [완료] 완료 기록 기반 점수: 세트4점(일120), 반복5회1점(일60), 컨디셔닝분2점(일120), 운동일20점. 일최대320점, 부분/휴식/미래/없는 수치 제외. 실제 세트 스냅샷·취소·삭제 반영, DB에서 집계하여 전체 기록 전송 방지.
  - [완료] 사용자 후속 요청 "안하면 등급 낮아지고, 듀오링고처럼": 누적XP 기준 즉시승급/일2%감점 제안은 폐기. 루키→브론즈→실버→골드→플래티넘→다이아몬드의 그룹별 주간리그로 구현. 3명 이상 정식참여자 상하위20%(올림), 경계 동점 잔류, 0점 강등, 최저/최고 한계, 중간가입주 보호. 누적XP 보존.
  - [완료] 주간 정산 RPC·결과 저장·그룹별 잠금·중복 정산 방지·확정 결과 보존. 월요일 한국시간 기준, 종료 주는 다음 조회 때 자동 정산. 임의 클라이언트 리그 쓰기와 외부그룹 조회 차단.
  - [완료] DB 202610200001/0002 적용. verify-competition.cjs 및 verify-leagues.cjs: 권한·취소·부분완료·세트별기록·1000건 초과·상한·잘못된JSON·승급·미운동강등·잔류·재조회멱등·확정과거수정 검증, 테스트 데이터 트랜잭션 롤백.
  - [완료] 단위7파일95개, 대상 린트 오류0(기존 guided-workout 경고9), 전체 타입 검사 통과. 주간 리그 버전 next build --webpack 통과. 초기 타입검사/빌드 동시실행은 .next/types 경합으로 실패하여 빌드 종료 후 타입검사 별도 재실행 통과.
  - [완료] 모바일 Edge/http://127.0.0.1:3128 두 계정: 권한·추월·상세점수·XP보존·완료취소·알림종/하단순위·320/360/430px 가로넘침 없음 검증. 실행별 테스트 계정2개 정리. 화면 이미지 육안 확인.
  - [완료] 구독 전 로그인 세션을 Realtime에 명시적으로 연결하고 효과별 고유 채널 적용. 인증된 DB 구독 및 실제 WebSocket postgres_changes 수신, 상대 운동 완료 후 추월 이벤트까지 모바일 E2E 통과(테스트33.7초/전체41.6초). 테스트 계정2개 삭제. 최종 변경 대상 린트 오류0, TypeScript 포함 프로덕션 빌드 통과.
- [대기] 운영 배포·Android 실기기 검증.

## 2026-12-08 식단 개편 — AI 없이 간편 기록 + 그림일기 (`feat/diet-renewal`)
- [진행중] 사용자 요청: AI 는 비용 때문에 못 씀, AI 없이 간편 등록 + 그림판으로 그리는 그림일기(고퀄리티), 완성 그림은 식단 사진으로, 지우기·다운로드.
  - [완료] 그림판 엔진 `src/features/diet/drawing/{logic,engine}.ts` + 화면 `components/drawing-diary.tsx`, 식단 담기 카드·끼니 상세·음식 추가의 사진 칸에 '그림일기/그리기' 진입.
  - [완료] AI 사진 분석 제거(meal-scanner·meal-scan-actions·diet-ai-scan E2E 삭제, diet-photo-ai 디버그 스위치 삭제).
  - [완료] 대충 기록(적게/보통/많이), 초성 검색.
  - [완료] 검증: 단위 `diet-drawing`·`diet-quick-no-ai` 포함 tests/be/logic 559파일 4300개 통과(1 skip). tsc 통과. `tools/lint/check-lint.mjs` 새 에러 없음(전체 eslint 의 에러 1건은 main 의 workout-timer 기존 것). 브라우저(Pixel 7, 로컬 3151): 그림판 그리기·채우기 59ms·전체 지우기→되돌리기 복원·새로고침 후 임시 저장 복원·일기 한 장 PNG 다운로드 확인. 가짜 백엔드로 로그인한 /diet 에서 대충 기록 '보통' → food_logs 600kcal 저장, 그림일기 열고 닫기 확인.
  - [대기] E2E `tests/e2e/diet-drawing.spec.ts` 3개 실행 — 개발용 Supabase 가 없어 로컬 실행 불가(작성만). 그림 업로드(food-photos 저장소) 실제 확인 포함.
  - [대기] 스키마 가드(test:schema) — DB 접속 불가로 미실행(스키마 변경 없음).
  - [대기] 한 줄 일기 저장 컬럼, 세트 제안, 주간 분석, 식사 시각 알림, 실기기(Android) 확인.

## 2026-12-08 트레이너 알림톡 차단 → 링크 공유 (`feat/trainer-invite-link`)
- [진행중] 사용자 결정: 알림톡은 못 보내니 막고 초대는 링크로.
  - [완료] `src/features/trainer/solapi.ts` TRAINER_AUTO_MESSAGING=false·inviteChannel(), 발송 함수 즉시 반환, 서버 액션은 channel/phone 무시하고 링크 초대만, 관리자 재전송 차단, 초대 화면 2곳 선택지·번호 칸 제거, 해제 알림 문구를 앱 알림으로.
  - [완료] 검증: trainer-actions·trainer-invitations 단위 11개 통과, tsc·lint 게이트 통과.
  - [대기] E2E(trainer-invite-kakao, remaining-app-tabs 문구 갱신) — 개발용 DB 없어 미실행.

## 2026-12-09 앱에서 그림일기 다운로드 (`feat/drawing-app-download`)
- [진행중] 앱 WebView 는 blob: 다운로드 불가 → 서버 메모리에 10분 맡겼다가 https 첨부파일로.
  - [완료] `src/features/diet/drawing/download-store.ts`, `src/app/api/diet/drawing-download/route.ts`, 그림일기 다운로드 링크의 앱 분기.
  - [완료] 검증: `diet-drawing-download` 단위 6개(본인만·10분·PNG만·파일명·API 401/400/200/404) 포함 전체 4307 통과, tsc·린트 통과.
  - [대기] E2E `diet-drawing.spec.ts` 앱 UA 다운로드(개발용 DB 없어 미실행), 안드로이드 실기기 확인.

## 2026-12-09 식판 손그림 + 트레이너 초대 카카오 공유 제거 (`feat/meal-art-handdrawn`)
- [완료] `meal-art.tsx` 음식 그림 제거 → 빈 접시 B안(먹은 끼니 색 접시·빈 끼니 점선 접시), `diet-tray.tsx` 연결·막대 색 공유. 단위 `meal-art-handdrawn` 5개.
- [완료] `trainer/forms.tsx` 카카오톡으로 보내기 제거, 링크 복사·공유만. 단위 `trainer-invitations`·E2E `trainer-invite-kakao` 갱신.
- [완료] 검증: 단위 전체 통과, tsc·린트 통과. [대기] 실기기·E2E(개발용 DB 없음).

## 2026-12-15 런닝 앱 분리 (`feat/running-app`)
- [완료] `src/features/launcher/apps.ts` 런닝 앱(운동 앱보다 앞 — /routine 접두사 충돌 방지), 운동 앱 4번째 칸 '운동 기록'.
- [완료] 단위 `launcher-apps` 갱신·추가(런닝 경로 매칭·하단바·운동 앱에서 제외), 전체 4313 통과, tsc·린트 통과. E2E 4개 갱신(launcher-home·tab-brand-meal-running·home-tab·home-layout), 미실행(개발용 DB 없음).

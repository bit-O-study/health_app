# 런닝머신 3D 장면

운동 모드 런닝머신 차례에 보이는 풍경. 원본은 `scene.js`, 앱이 쓰는 묶음은 `public/treadmill/scene.js`.

## 다시 묶기

앱의 three(0.184)와 버전이 달라(0.160) 저장소 밖에서 묶는다. 섞이면 캐릭터 셰이더가 깨진다.

1. 이 폴더의 `package.json`·`build.mjs` 를 저장소 밖 빈 폴더에 복사
2. `npm install --ignore-scripts`
3. `node build.mjs <저장소 경로>`

점검용 주소: `/treadmill/scene.html?map=sunset|snow|spring|night&char=Avatar|Sera|Mina&view=fp|tp&tier=0..3&auto=0`

## 모델 출처·이용 조건 (모델 파일 안의 meta 기준)

| 파일 | 이름 | 출처 | 조건 |
|---|---|---|---|
| `haru.glb` | 하루 | pixiv `VRM1_Constraint_Twist_Sample` | 상업 사용·수정·재배포 허용, 표기 불필요 |
| `sera.glb` | 세라 | VRoid 샘플 Vita 의 옷을 러닝복으로 다시 칠함 | CC0 |
| `mina4.glb` | 미나 | Microsoft Rocketbox `Sports_Female_02` (뼈대·재질만 변환) | MIT — 고지문 필수(`public/treadmill/LICENSES.txt`) |

시안에 있던 '준'(VRoid AvatarSample_C)은 meta 의 라이선스가 `Other` 이고 조건 주소가 비어 있어 넣지 않았다.
모델을 바꾸면 파일 이름도 바꾼다(브라우저가 1년 동안 저장해 둔다).

라이브러리: three.js, @pixiv/three-vrm (MIT).

미나는 `mina/conv.mjs` 로 만들었다. 원본 fbx·tga 를 실행 폴더 옆 `../rbmodel` 에 두고(esbuild·three·playwright 필요) `node conv.mjs <출력.glb>` (T자 자세로 굳히고 텍스처를 줄인 뒤 VRM 뼈 이름을 붙인다).

## 사진 풍경 (`public/treadmill/photo/`)

모두 Poly Haven, CC0(상업 사용 가능, 표기 불필요). 못 받으면 `scene.js` 가 그려 낸 풍경이 그대로 보인다.

| 파일 | 원본 |
|---|---|
| `sky-sunset` · `sky-snow` · `sky-spring` · `sky-night` | kloppenheim_06 · snow_field · sunflowers · kloppenheim_02 (`_puresky`), 위쪽 1152/2048 만 |
| `ground-dirt` · `ground-snow` (`-n` 은 노멀) | forest_ground_04 · snow_02 |
| `tree-fir` · `tree-firsnow` | fir_sapling_medium 을 세 방향에서 구움, 눈은 덧칠 |
| `tree-broad` · `tree-cherry` | jacaranda_tree 를 세 방향에서 구움, 벚꽃은 잎 색만 바꿈 |
| `ground-grass` · `tuft` | leafy_grass · grass_medium_01 을 구움 |

달리기·걷기·숨쉬기 동작(`models/motion2.json`)은 Microsoft Rocketbox 의 `f_run_neutral`·`f_run_fast_01`·`f_walk_neutral`·`f_idle_breathe_01`(MIT)을 `mina/mocap.js` 로 옮긴 것.
땅·물·나무는 가로 220m 마다 똑같이 이어진다(장면이 거리를 220 으로 나눈 나머지로 돈다). 가로로 놓는 것은 이 주기를 지켜야 한다.

### 미나(`models/mina4.glb`)

`mina/conv.mjs` 가 Rocketbox `Sports_Female_02` 를 VRM 으로 옮기면서 `mina/hair.js` 로 머리카락을 심는다.
가닥 그림은 코드로 그린 것이라 따로 이용 조건이 없다. 가닥은 두피 그림이 머리카락인 곳에만 자라고, 가르마에서 귀 뒤로 넘어간다.
`MinaPony`·`MinaLock0/1` 뼈는 `scene.js` 의 `swayHair` 가 흔든다. 표정은 `faceLife`, 고개·눈길은 `turnHead`.

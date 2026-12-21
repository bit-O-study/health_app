import { readFileSync, readdirSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * UI 검수 보고서(2026-11-11) 1단계 — 작은 수정 묶음 가드.
 * 눈으로만 지키면 다음 기능 추가 때 슬그머니 되돌아오므로 소스로 막는다.
 */
const read = (rel: string) => readFileSync(resolve(process.cwd(), rel), "utf8");

describe("UI 검수 1단계", () => {
  it("3D 마네킹: 카메라가 몸 전체를 담고, 없는 anatomy.glb 를 매 방문 요청하지 않는다", () => {
    const src = read("src/features/routine/components/muscle-mannequin-3d.tsx");
    const m = src.match(/MANNEQUIN_CAMERA_POSITION: \[number, number, number\] = \[0, ([\d.]+), ([\d.]+)\]/);
    expect(m, "카메라 상수").not.toBeNull();
    // fov 42 에서 보이는 세로 높이 ≥ 몸 전체(약 -1.2 ~ +1.6, 여백 포함 3.2)
    const visibleHeight = 2 * Number(m![2]) * Math.tan((42 / 2) * (Math.PI / 180));
    expect(visibleHeight).toBeGreaterThanOrEqual(3.2);
    expect(src).not.toContain("[0, 0.25, 3.6]");
    expect(src).toMatch(/ANATOMY_MODEL_URL: string \| null = null/);
    // 설명 문구는 머리 위가 아니라 아래에 둔다
    expect(src).not.toContain("absolute left-3 top-3");
    // 설명 문구는 캔버스 안(발을 가리는 오버레이)이 아니라 캔버스 아래 일반 문단
    expect(src).not.toContain("absolute bottom-3 left-3");
    expect(src.match(/<p className="mt-2 px-1 text-xs text-muted">/g)?.length).toBe(2);
  });

  it("다가오는 7일: 스냅 스크롤이 왼쪽 안쪽 여백(16px)을 지킨다", () => {
    expect(read("src/features/routine/components/upcoming-seven-days.tsx")).toContain("snap-x scroll-px-4");
  });

  it("활동 격자: 왼쪽 끝이 반쪽 칸으로 보이지 않게 흐려 준다", () => {
    expect(read("src/features/home/components/contribution-graph.tsx")).toContain("[mask-image:linear-gradient(to_right,transparent,#000_20px)]");
  });

  it("로그인/회원가입 전환 탭은 높이 44px(h-11)", () => {
    const src = read("src/features/auth/components/auth-form.tsx");
    expect(src).toContain('"h-11 rounded-lg text-sm font-semibold transition"');
  });

  it("공개 3화면(개인정보·도움말·계정삭제)에는 카드 박스가 없다", () => {
    for (const rel of ["src/app/privacy/page.tsx", "src/app/help/page.tsx", "src/app/account-deletion/page.tsx"]) {
      expect(read(rel), rel).not.toContain("app-card");
    }
  });

  it("개인정보처리방침 문구는 그대로다(핵심 문장 보존)", () => {
    const src = read("src/app/privacy/page.tsx");
    for (const s of ["1. 수집하는 개인정보 항목", "5. 보유 및 이용 기간, 파기", "8. 고지의 의무", "국외 이전"]) {
      expect(src).toContain(s);
    }
  });

  it("버튼·링크의 h-8 은 누르는 영역을 44px 로 늘린다(보이는 크기는 그대로)", () => {
    // 대표 사용처 — 높이 32px 알약 버튼과 32px 정사각 아이콘 버튼
    expect(read("src/app/plan/page.tsx")).toMatch(/relative h-8 after:absolute after:-inset-y-1\.5 after:inset-x-0/);
    expect(read("src/app/calendar/page.tsx")).toMatch(/relative h-8 w-8 after:absolute after:-inset-1\.5/);
    expect(read("src/features/routine/components/plan-editor.tsx")).toMatch(/inline-flex relative h-8 after:absolute|relative h-8 after:absolute/);
  });

  it("근육별 운동선택의 추가 버튼은 이름(aria-label)이 있고 44px 로 눌린다", () => {
    const src = read("src/features/routine/components/muscle-exercise-picker.tsx");
    expect(src).toMatch(/aria-label=\{`\$\{ex\.name\} \$\{on \? "선택 해제" : "추가"\}`\}/);
    expect(src).toContain("after:-inset-2.5");
  });

  it("순위·경쟁 화면은 이모지 대신 아이콘을 쓴다", () => {
    const board = read("src/features/groups/components/group-leaderboard.tsx");
    for (const e of ["🥇", "🥈", "🥉", "👑", "✨"]) expect(board).not.toContain(e);
    expect(board).toContain("<Crown");
    const comp = read("src/features/groups/components/competition-board.tsx");
    for (const e of ["🏆", "🚀", "🛡", "🌱", "🎉", "⬇"]) expect(comp).not.toContain(e);
  });

  it("도움말 링크는 48px(min-h-12) 한 줄 행", () => {
    const src = read("src/app/help/page.tsx");
    expect(src).toContain("min-h-12");
    for (const href of ["/login", "/support"]) expect(src).toContain(`href="${href}"`);
  });
});

describe("UI 검수 3단계(박스 정리) — 운동 선택·기록", () => {
  it("근육별 운동선택: 운동 행은 테두리 박스가 아니라 구분선 행", () => {
    const src = read("src/features/routine/components/muscle-exercise-picker.tsx");
    expect(src).toContain('<section className="border-t border-line px-1 pt-4">');
    expect(src).toContain("border-t border-line py-3 transition first:border-t-0");
    expect(src).not.toContain("rounded-lg border p-3 transition");
    // 담기/해제 동작에 쓰는 testid 는 그대로
    expect(src).toContain("data-testid={`pick-${ex.id}`}");
  });

  it("운동 기록: 링크 3개가 박스 타일 없이 48px 행이다", () => {
    const src = read("src/app/routine/records/page.tsx");
    expect(src).not.toContain("app-card");
    expect(src).toContain("min-h-12");
    for (const href of ["/settings/progress", "/settings/score", "/settings/history"]) expect(src).toContain(`href="${href}"`);
  });
});

describe("UI 검수 4단계 — 러닝 화면 이모지", () => {
  it("화면에 보이는 문구에는 이모지를 쓰지 않는다(주석 제외)", () => {
    const files = [
      "src/features/running/running-mobile-gate.tsx",
      "src/features/running/running-game.tsx",
      "src/features/running/zen-run.tsx",
      "src/features/running/outdoor-run.tsx",
      "src/features/running/components/run-leaderboard.tsx",
      "src/features/running/components/run-finish-summary.tsx",
    ];
    for (const rel of files) {
      const code = read(rel)
        .split("\n")
        .filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l))
        .join("\n");
      expect(code, rel).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
    }
    expect(read("src/features/running/running-mobile-gate.tsx")).toContain("<Smartphone");
  });
});

describe("UI 검수 3단계 — 운동 등록(/plan)", () => {
  it("본운동 섹션은 바깥 카드 없이 구분선으로 묶는다(카드 3단 → 2단)", () => {
    const src = read("src/features/routine/components/plan-editor.tsx");
    expect(src).toContain('<section className="border-t border-line px-1 pt-4">');
    expect(src).not.toContain('<section className="app-card p-3">');
  });
});

describe("UI 검수 3단계 — 루틴 설정", () => {
  it("루틴 설정 바깥 큰 카드를 걷는다(칩·요일 블록이 카드 안의 카드가 되지 않게)", () => {
    const src = read("src/features/routine/components/routine-planner.tsx");
    expect(src).toContain('<section className="px-1">');
    expect(src).not.toContain('<section className="app-card p-4">');
  });
});

describe("UI 검수 5-1 — 보조 글자색", () => {
  it("다크용 짝 없는 text-zinc-400 대신 두 테마를 통과하는 text-muted 를 쓴다(정리한 파일)", () => {
    const files = [
      "src/app/groups/[id]/member/[uid]/page.tsx",
      "src/features/billing/components/team-admin-list.tsx",
      "src/features/billing/components/team-plan-form.tsx",
      "src/features/commitments/components/prediction-card.tsx",
      "src/features/cycle/components/cycle-board.tsx",
      "src/features/groups/components/trainer-comment-form.tsx",
    ];
    for (const rel of files) {
      const lines = read(rel).split("\n").filter((l) => /(^|[ "'`])text-zinc-400/.test(l) && !/dark:text-|hover:|group-/.test(l));
      expect(lines, rel).toEqual([]);
    }
  });
});

describe("UI 검수 1-5 — 상태바(안전영역)·스크롤바", () => {
  it("body 가 상태바 높이만큼 padding-top 을 가지므로 페이지 최소 높이에서 그만큼 뺀다(짧은 화면 스크롤 방지)", () => {
    const css = read("src/styles/globals.css");
    expect(css).toMatch(/body \{\s*padding-top: env\(safe-area-inset-top\);/);
    expect(css).toMatch(/\.app-page \{[^}]*min-height: calc\(100dvh - env\(safe-area-inset-top\) - var\(--app-nav-pad, 0px\)\);/);
    expect(css).not.toMatch(/\.app-page \{[^}]*min-height: 100dvh;/);
  });

  it("고정 헤더·배너는 상태바 띠 밑에 붙는다(top: 0 이면 띠 뒤로 가려진다)", () => {
    const css = read("src/styles/globals.css");
    expect(css).toMatch(/\.app-header \{[^}]*top: env\(safe-area-inset-top\);/);
    expect(read("src/components/offline-banner.tsx")).toContain("sticky top-[env(safe-area-inset-top)]");
  });

  it("전체 높이를 쓰는 화면은 상단 안전영역을 함께 뺀다", () => {
    expect(read("src/app/login/page.tsx")).toContain("min-h-[calc(100dvh-env(safe-area-inset-top))]");
    expect(read("src/app/suspended/page.tsx")).toContain("min-h-[calc(100dvh-env(safe-area-inset-top))]");
    expect(read("src/app/groups/[id]/page.tsx")).toContain("100dvh-var(--nav-h)-env(safe-area-inset-top)-env(safe-area-inset-bottom)");
    expect(read("src/features/community/components/community-board.tsx")).not.toContain("min-h-screen");
  });

  it("터치 기기에서는 스크롤바를 그리지 않는다", () => {
    const css = read("src/styles/globals.css");
    expect(css).toMatch(/@media \(pointer: coarse\) \{\s*html,\s*body,\s*\* \{\s*scrollbar-width: none;/);
    expect(css).toContain("*::-webkit-scrollbar");
  });
});

describe("UI 검수 — 하단 탭 여백이 최소 높이에서 빠진다", () => {
  it("탭이 보일 때 body 에 --app-nav-pad 를 설정하고 언마운트 때 지운다(짧은 화면 60px 스크롤 방지)", () => {
    const nav = read("src/components/bottom-nav.tsx");
    expect(nav).toContain('document.body.style.setProperty("--app-nav-pad", navPad)');
    expect(nav).toContain('document.body.style.removeProperty("--app-nav-pad")');
    expect(read("src/styles/globals.css")).toContain("var(--app-nav-pad, 0px)");
  });
});

describe("UI 검수 1-6·체형 정보", () => {
  it("하단 탭·고정 헤더의 유리 배경은 본문 글자가 비치지 않게 94% 불투명", () => {
    const css = read("src/styles/globals.css");
    expect(css).not.toContain("var(--background) 78%, transparent");
    expect(css.match(/var\(--background\) 94%, transparent/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it("체형 정보: 그래프 카드들을 또 감싸는 바깥 카드가 없다", () => {
    const src = read("src/app/settings/profile/page.tsx");
    expect(src).toMatch(/<h2 className="app-section-label">추이 그래프<\/h2>\s*<BodyChart logs=\{logs\} \/>/);
  });
});

describe("UI 검수 — 작은 터치 영역 확장(2차)", () => {
  const has = (rel: string, re: RegExp) => expect(read(rel), rel).toMatch(re);

  it("근육별 운동선택: '자세히' 링크와 부위 칩이 44px 로 눌린다", () => {
    const rel = "src/features/routine/components/muscle-exercise-picker.tsx";
    has(rel, /relative mt-1 after:absolute after:-inset-y-3\.5 after:-inset-x-2 after:content-\[''\] inline-flex/);
    has(rel, /relative rounded-full after:absolute after:-inset-y-1\.5/);
  });

  it("운동 등록: 드래그 핸들·슈퍼세트 토글·h-7 버튼이 44px 로 눌린다", () => {
    has("src/features/routine/components/plan-editor.tsx", /relative h-9 w-6 after:absolute after:-inset-x-2\.5 after:-inset-y-1/);
    has("src/features/routine/components/superset-link.tsx", /relative h-6 after:absolute after:-inset-y-2\.5/);
    has("src/features/routine/components/conditioning-editor.tsx", /relative h-7 after:absolute after:-inset-y-2/);
  });

  it("설정: 스위치·장비 칩·루틴 칩·부위 제거 버튼이 44px 로 눌린다", () => {
    has("src/features/profile/components/pref-toggle.tsx", /relative inline-flex h-7 after:absolute after:-inset-y-2/);
    has("src/features/gym/components/gym-equipment-picker.tsx", /rounded-full after:absolute after:-inset-y-1\.5/);
    has("src/features/routine/components/routine-planner.tsx", /relative h-4 w-4 after:absolute after:-inset-3\.5/);
  });

  it("이미 44px 이상인 요소와 달력 날짜 칸에는 확장 영역을 덧대지 않는다(이웃 칸과 겹침 방지)", () => {
    expect(read("src/features/diet/components/diet-board.tsx")).not.toMatch(/min-h-11 relative rounded-full after:absolute/);
    expect(read("src/app/calendar/page.tsx")).not.toMatch(/mx-auto mt-0\.5 flex relative h-7 w-7 after:absolute/);
  });
});

describe("UI 검수 3단계 — 내 운동 점수", () => {
  it("근육 밸런스 3D 를 또 감싸던 바깥 카드가 없다(3D 캔버스가 이미 테두리를 가진다)", () => {
    const src = read("src/app/settings/score/page.tsx");
    expect(src).not.toMatch(/<div className="app-card p-3">\s*<p className="mb-3 text-xs/);
  });
});

describe("UI 검수 3단계 — 홈 알림 안내", () => {
  it("닫을 수 있는 알림 안내는 박스 대신 얇은 구분선 행이다(홈의 같은 무게 박스 줄이기)", () => {
    const src = read("src/features/notifications/components/permission-nudge.tsx");
    expect(src).toContain('className="flex items-center gap-3 border-b border-line px-1 py-2"');
    expect(src).not.toContain("app-card flex items-center gap-3 py-2 pl-3.5 pr-2");
  });
});

describe("UI 검수 5-1 — 보조 글자색 전체 가드", () => {
  // 항상 어두운 바탕(영상·카메라·게임형·운동 모드)은 text-muted(라이트 기준 회색)가 안 보이므로 예외.
  const ALWAYS_DARK = /teaching-reels|guided-workout|indoor-run-panel|indoor-run-manual-form|rest-timer|running-mobile-gate|proof-member-sheet|gym-room|muscle-body-view|pet-studio|meal-scanner|try-workout-sheet|reel-single|reports-manager|workout-session-timer/;

  function walk(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(resolve(process.cwd(), dir))) {
      const rel = `${dir}/${name}`;
      const st = statSync(resolve(process.cwd(), rel));
      if (st.isDirectory()) walk(rel, out);
      else if (rel.endsWith(".tsx")) out.push(rel);
    }
    return out;
  }

  it("다크용 짝 없는 text-zinc-400 은 항상 어두운 화면에만 남는다", () => {
    const offenders: string[] = [];
    for (const rel of walk("src")) {
      if (ALWAYS_DARK.test(rel)) continue;
      read(rel).split("\n").forEach((l, i) => {
        if (/(^|[ "'`])text-zinc-400/.test(l) && !/dark:text-|hover:|group-/.test(l)) offenders.push(`${rel}:${i + 1}`);
      });
    }
    expect(offenders).toEqual([]);
  });
});

describe("UI 검수 1-4 — 하단 탭 높이는 변수 하나", () => {
  it("--nav-h 를 정의하고, 높이 계산식은 3.75rem 을 직접 쓰지 않는다", () => {
    expect(read("src/styles/globals.css")).toMatch(/--nav-h: calc\(3\.75rem \+ 1px\);/);
    for (const rel of [
      "src/app/groups/page.tsx",
      "src/app/groups/[id]/page.tsx",
      "src/features/community/components/community-board.tsx",
      "src/features/community/components/post-detail.tsx",
      "src/features/community/components/reel-single.tsx",
    ]) {
      const calcs = read(rel).split("\n").filter((l) => /calc\(/.test(l) && /3\.75rem/.test(l));
      expect(calcs, rel).toEqual([]);
      expect(read(rel), rel).toContain("var(--nav-h)");
    }
    // 하단 탭 본문 여백(JS)도 같은 변수
    expect(read("src/components/bottom-nav.tsx")).toContain('const navPad = "calc(var(--nav-h) + env(safe-area-inset-bottom))"');
  });
});

describe("UI 검수 3단계 — 다짐 생성", () => {
  it("그룹 공유 행은 카드 안의 테두리 박스가 아니라 44px 구분선 행이다", () => {
    const src = read("src/features/commitments/components/pledge-form.tsx");
    expect(src).toContain('<label className="flex min-h-11 items-center justify-between border-t border-line px-1 text-sm">');
    expect(src).not.toContain("rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700");
    expect(src).toContain('data-testid="share-groups"');
  });
});

describe("UI 검수 3단계 — 오늘 운동(루틴) 빈 상태", () => {
  it("워밍업·마무리의 '비어 있어요' 안내는 카드가 아니라 48px 구분선 행이다", () => {
    const src = read("src/features/routine/components/today-exercises.tsx");
    expect(src).toContain('<p className="flex min-h-12 items-center justify-between border-t border-line px-1 text-sm text-zinc-500 dark:text-zinc-400">');
    expect(src).not.toContain('<p className="app-card flex items-center justify-between px-4 py-3 text-sm');
  });
});

describe("UI 검수 4단계 — 문구 끝 이모지", () => {
  it("화면에 보이는 안내 문구 끝에 이모지를 붙이지 않는다", () => {
    const files = [
      "src/features/diet/components/water-card.tsx",
      "src/features/community/components/teaching-reels.tsx",
      "src/features/community/components/report-button.tsx",
      "src/features/teaching/components/teaching-compose.tsx",
      "src/features/lite/components/goals-card.tsx",
      "src/features/routine/components/today-goal-card.tsx",
      "src/features/account/components/withdraw-button.tsx",
    ];
    for (const rel of files) {
      const code = read(rel).split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join("\n");
      expect(code.match(/[\u{1F300}-\u{1FAFF}]/gu) ?? [], rel).toEqual([]);
    }
  });
});

describe("UI 검수 4단계 — 휴식 알림 문구", () => {
  it("휴식 완료 알림 제목에 이모지를 붙이지 않는다", () => {
    const code = read("src/features/workout-timer/rest-timer.tsx").split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join("\n");
    expect(code).not.toContain("휴식 완료! 💪");
    expect(code.match(/[\u{1F4AA}]/gu) ?? []).toEqual([]);
  });
});

describe("UI 검수 — 커뮤니티 목록 최소 높이에서도 탭 여백을 뺀다", () => {
  it(".app-page 최소 높이를 덮어쓰는 곳은 --app-nav-pad 도 함께 뺀다(61px 스크롤 방지)", () => {
    const src = read("src/features/community/components/community-board.tsx");
    expect(src).toContain("min-h-[calc(100dvh-env(safe-area-inset-top)-var(--app-nav-pad,0px))]");
    expect(src).not.toContain('"app-page mx-auto flex min-h-[calc(100dvh-env(safe-area-inset-top))] w-full');
  });
});

describe("UI 검수 — 안드로이드 WebView 네이티브 스크롤바", () => {
  it("MainActivity 가 WebView 의 가로·세로 네이티브 스크롤바를 끈다(CSS 로는 안 꺼진다)", () => {
    const java = read("android/app/src/main/java/app/helssu/twa/MainActivity.java");
    expect(java).toContain("webView.setVerticalScrollBarEnabled(false);");
    expect(java).toContain("webView.setHorizontalScrollBarEnabled(false);");
    // 웹 쪽(모바일 브라우저·PWA)은 터치 기기에서 CSS 로 숨긴다
    expect(read("src/styles/globals.css")).toMatch(/@media \(pointer: coarse\) \{\s*html,\s*body,\s*\* \{\s*scrollbar-width: none;/);
  });
});

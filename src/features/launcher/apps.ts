import {
  Apple,
  Bell, Star, ChartColumn, ClipboardList, MessageCircle, User, BookOpen,
  CalendarDays,
  CalendarHeart,
  Footprints,
  Flame,
  House,
  ListChecks,
  Newspaper,
  PlusCircle,
  Search,
  Sparkles,
  Trophy,
  Users,
  UsersRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  AiTrainerGlyph, CalendarGlyph, CoachGlyph, CommitmentsGlyph, CommunityGlyph, DietGlyph, FitGlyph,
  GroupsGlyph, PetGlyph, RunningGlyph, SupportGlyph, TrainerGlyph, WorkoutGlyph,
} from "@/features/launcher/app-icons";
import type { AppGlyph } from "@/features/launcher/app-icons";

/**
 * 런처형 홈 — 앱 레지스트리 (2026-09-20).
 *
 * 헬쑤를 "앱 하나"가 아니라 **작은 앱 여러 개를 담은 런처**로 본다.
 * 홈은 앱 아이콘 판이고, 앱에 들어가면 화면도 하단 메뉴바도 그 앱 것으로 통째로 바뀐다.
 *
 * 🔴 **가운데(3번째) 칸은 언제나 홈**이다(사용자 결정 2026-09-20).
 * 그래서 각 앱은 `tabs` 에 **양옆 4칸만** 적는다 — 홈은 `bottomTabsForPath()` 가
 * 한가운데에 직접 끼워 넣는다. 앱이 실수로 홈을 빠뜨리는 일이 구조적으로 불가능하다.
 *
 * 🔴 **하단바 4칸은 '입구'일 뿐이고, 기능이 4개라는 뜻이 아니다.**
 * 지금도 `/jog`·`/plan/muscle` 은 하단바에 없고 화면 안에서 들어간다 —
 * 그 방식 그대로다. 운동 기능 34개 전수 대조는
 * `docs/ui-launcher-review-2026-09-20.html` 06장 참고.
 */

export type AppTab = {
  href: string;
  label: string;
  /** 앱 안쪽 탭은 루시드 아이콘, 런처 바로가기(앱 자체)는 헬쑤 앱 그림. */
  icon: LucideIcon | AppGlyph;
  /** 이 탭이 활성인지 — 없으면 href 접두사로 판단한다. */
  match?: (pathname: string) => boolean;
};

export type LauncherApp = {
  id: string;
  /** 런처 아이콘 아래 글자 · 앱 안 머리글 제목 */
  label: string;
  /** 헬쑤 앱 그림(`app-icons.tsx`) — 흰 선 + 밝은 포인트 한 곳. */
  icon: AppGlyph;
  /** 런처 타일 바탕색 — 앱마다 다른 색(2026-12-17 아이콘 개편). */
  tile: string;
  /** 그림의 밝은 포인트 색 — 바탕과 같은 색 계열. */
  accent: string;
  /** 아이콘을 눌렀을 때 가는 곳(= 그 앱의 홈). */
  home: string;
  /**
   * 이 앱이 책임지는 경로 접두사. 여기 걸리면 하단바가 이 앱 것으로 바뀐다.
   * 순서가 곧 우선순위 — 먼저 걸리는 앱이 이긴다(`/plan` 이 `/pet` 보다 앞).
   */
  owns: string[];
  /**
   * 양옆 칸 — **그 앱이 실제로 가진 화면만** 적는다(가운데 홈은 여기 넣지 않는다).
   *
   * 🔴 **없는 화면을 만들어 넣지 않는다**(2026-09-21). 예전엔 칸을 4개로 맞추려고
   * `/diet?tab=search` 같은 걸 넣었는데, 그 페이지는 `tab` 을 읽지도 않아서
   * **버튼 4개가 전부 같은 화면**으로 갔다. 화면 안에 이미 있는 탭·버튼과도 겹쳤다.
   *
   * 0·2·4개만 허용한다 — 홈이 언제나 정확히 한가운데 오게(3칸 또는 5칸).
   * **0개면 런처 바를 그대로 쓴다**(화면이 하나뿐인 앱).
   */
  tabs: AppTab[];
  /** 이 디버그 기능이 켜진 사용자에게만 런처에 보인다. */
  debugFlag?: string;
};

/** 가운데 고정석 — 어느 앱에서도 3번째 칸은 이것이다. 앱이 바꿀 수 없다. */
export const HOME_TAB: AppTab = {
  href: "/home",
  label: "홈",
  icon: House,
  match: (p) => p === "/" || p.startsWith("/home"),
};

/** 하단바에 올 수 있는 칸 수 — 양옆 2칸(+홈) 또는 4칸(+홈). */
export const BOTTOM_SLOT_COUNTS = [3, 5] as const;
/** 앱이 가질 수 있는 양옆 칸 수. */
export const SIDE_TAB_COUNTS = [0, 2, 4] as const;
/** 가운데 홈이 들어가는 자리 — 양옆 칸 수의 절반(2칸→1, 4칸→2). */
export function homeSlotIndex(sideTabCount: number): number {
  // 하단바 앱을 지워 홀수 칸이 되면 홈은 가운데에서 왼쪽 쪽으로(3칸 → 앱 · 홈 · 앱 · 앱).
  return Math.floor(sideTabCount / 2);
}

export const LAUNCHER_APPS: LauncherApp[] = [
  { id: "trainer", label: "헬스 트레이너", icon: TrainerGlyph, tile: "#1F2A2E", accent: "#63E6BE", home: "/trainer", owns: ["/trainer"], tabs: [
    { href: "/trainer", label: "대시보드", icon: ChartColumn, match: p => p === "/trainer" },
    { href: "/trainer/members", label: "회원 관리", icon: Users },
    { href: "/trainer/prescriptions", label: "운동 처방", icon: ClipboardList },
    { href: "/trainer/notifications", label: "관리 알림", icon: Bell },
  ], debugFlag: "trainer-pass" },
  {
    // 런닝(2026-12-15 사용자 요청) — 운동 앱 안에 있던 런닝을 따로 떼어 낸 앱.
    // 🔴 운동 앱보다 **앞**에 둔다 — 운동 앱이 `/routine` 을 가져가서, 뒤에 두면
    //   `/routine/running-records` 가 운동 앱으로 잡힌다(먼저 걸리는 앱이 이긴다).
    // 런닝 화면(`/running`)·힐링 런닝(`/jog`)은 풀스크린이라 하단바가 숨는다.
    id: "running",
    label: "런닝",
    icon: RunningGlyph,
    tile: "#5C940D",
    accent: "#D8F5A2",
    // 2026-12-16: 하단바 달리기 · 기록 · (홈) · 함께 · 도전. 첫 화면은 '달리기'(/run) — 이번 주 거리·목표·GPS·시작.
    home: "/run",
    owns: ["/run", "/routine/running-records", "/running", "/jog"],
    tabs: [
      { href: "/run", label: "달리기", icon: Footprints, match: (p) => p === "/run" || p === "/running" || p === "/jog" },
      { href: "/routine/running-records", label: "기록", icon: ChartColumn },
      { href: "/run/together", label: "함께", icon: Users },
      { href: "/run/challenge", label: "도전", icon: Trophy },
    ],
  },
  {
    id: "workout",
    label: "운동",
    icon: WorkoutGlyph,
    tile: "#E8590C",
    accent: "#FFD8A8",
    home: "/routine",
    // /plan/* 는 루틴 등록·오늘만 바꾸기·근육별 선택이라 전부 운동 앱이다.
    // 런닝은 2026-12-15 자기 앱(런닝)으로 나갔다.
    owns: ["/routine", "/plan", "/exercises", "/conditioning"],
    tabs: [
      {
        href: "/routine",
        label: "오늘",
        icon: Flame,
        match: (p) => p === "/routine" || p.startsWith("/conditioning"),
      },
      {
        href: "/plan",
        label: "루틴",
        icon: ListChecks,
        match: (p) => p.startsWith("/plan") || p.startsWith("/settings/routine"),
      },
      { href: "/exercises", label: "운동찾기", icon: Search },
      // 런닝 기록 칸은 런닝 앱으로 갔다 — 그 자리는 이미 있던 '나의 운동 기록' 화면.
      { href: "/routine/records", label: "운동 기록", icon: ClipboardList },
    ],
  },
  {
    id: "diet",
    label: "식단",
    icon: DietGlyph,
    tile: "#2B8A3E",
    accent: "#B2F2BB",
    home: "/diet",
    owns: ["/diet"],
    tabs: [
      { href: "/diet", label: "오늘 식단", icon: Apple, match: p => p === "/diet" },
      { href: "/diet/history", label: "식단 기록", icon: CalendarDays },
      { href: "/diet/favorites", label: "즐겨찾기", icon: Star },
      { href: "/diet/nutrition", label: "영양 분석", icon: ChartColumn },
    ],
  },
  {
    id: "calendar",
    label: "캘린더",
    icon: CalendarGlyph,
    tile: "#1971C2",
    accent: "#A5D8FF",
    home: "/calendar",
    owns: ["/calendar", "/cycle"],
    tabs: [
      { href: "/calendar", label: "월간", icon: CalendarDays, match: (p) => p.startsWith("/calendar") && !p.startsWith("/calendar/week") },
      { href: "/calendar/week", label: "주간", icon: CalendarHeart },
    ],
  },
  {
    id: "groups",
    label: "그룹",
    icon: GroupsGlyph,
    tile: "#B35C00",
    accent: "#FFE066",
    home: "/groups",
    owns: ["/groups"],
    // 찾기·랭킹은 `/groups` 화면 안에 있다 — 하단바엔 실제 화면 둘만.
    tabs: [
      { href: "/groups", label: "내 그룹", icon: UsersRound, match: (p) => p === "/groups" },
            { href: "/groups/find", label: "그룹 찾기", icon: Search },
      { href: "/groups/ranking", label: "그룹 순위", icon: ChartColumn },
      { href: "/groups/activity", label: "내 활동", icon: User },
    ],
  },
  {
    id: "community",
    label: "커뮤니티",
    icon: CommunityGlyph,
    tile: "#6741D9",
    accent: "#D0BFFF",
    home: "/community",
    owns: ["/community"],
    tabs: [
      { href: "/community", label: "피드", icon: Newspaper, match: p => p === "/community" || /^\/community\/[0-9a-f-]{36}$/.test(p) },
      { href: "/community/teaching", label: "운동 영상", icon: MessageCircle },
      { href: "/community/routines", label: "루틴 공유", icon: BookOpen },
      { href: "/community/mine", label: "내 글", icon: User },
    ],
  },
  {
    id: "coach",
    label: "헬쑤쌤",
    icon: CoachGlyph,
    tile: "#3B5BDB",
    accent: "#BAC8FF",
    home: "/coach",
    owns: ["/coach"],
    debugFlag: "helssu-coach",
    // 화면이 `/coach` 하나뿐이다.
    tabs: [],
  },
  {
    // 맞춤 운동(라이트 990원, 2026-10-01) — 세부 부위 추천·부위·균형. 라이트 이상이거나 `fit` 스위치가 켜졌을 때.
    id: "fit",
    label: "맞춤 운동",
    icon: FitGlyph,
    tile: "#0C8599",
    accent: "#99E9F2",
    home: "/fit",
    owns: ["/fit"],
    debugFlag: "fit",
    // 2026-10-07 한 화면 개편 — 탭 4개 → 2개. 추천·균형은 '한눈에' 한 화면(균형 상세는 시트),
    // 성장·리포트는 '기록' 하나. 옛 주소는 next.config 에서 넘긴다(fit-redirects.ts).
    tabs: [
      { href: "/fit", label: "한눈에", icon: Sparkles, match: (p) => p === "/fit" },
      { href: "/fit/report", label: "기록", icon: ChartColumn, match: (p) => p.startsWith("/fit/report") || p.startsWith("/fit/year") || p.startsWith("/fit/records") },
    ],
  },
  {
    // AI 트레이너(2026-09-30 2단계) — 오늘의 운동을 짜 주고 [적용]으로 '오늘만 운동 변경'에 넘긴다.
    // 아직 공개 전 — 자기 스위치(`ai-trainer`)를 따른다.
    id: "ai-trainer",
    label: "AI 트레이너",
    icon: AiTrainerGlyph,
    tile: "#087F5B",
    accent: "#63E6BE",
    home: "/ai-trainer",
    owns: ["/ai-trainer"],
    debugFlag: "ai-trainer",
    tabs: [],
  },
  {
    // 다짐(2026-10-06 개편) — 앱이 기록으로 판정하는 행동 다짐. 리스트·생성·현황·그룹별.
    id: "commitments",
    label: "다짐",
    icon: CommitmentsGlyph,
    tile: "#C92A2A",
    accent: "#FFC9C9",
    home: "/commitments",
    owns: ["/commitments"],
    tabs: [
      { href: "/commitments", label: "다짐 리스트", icon: ListChecks, match: (p) => p === "/commitments" || /^\/commitments\/[0-9a-f-]{36}/.test(p) },
      { href: "/commitments/new", label: "다짐 생성", icon: PlusCircle },
      { href: "/commitments/status", label: "다짐 현황", icon: ChartColumn },
      { href: "/commitments/groups", label: "그룹별 다짐", icon: UsersRound },
    ],
  },
  {
    id: "support",
    label: "고객센터",
    icon: SupportGlyph,
    tile: "#495057",
    accent: "#A5D8FF",
    home: "/support",
    owns: ["/support"],
    tabs: [],
  },
  {
    id: "pet",
    debugFlag: "pet",
    label: "펫",
    icon: PetGlyph,
    tile: "#C2255C",
    accent: "#FCC2D7",
    home: "/pet",
    owns: ["/pet"],
    // 다짐은 2026-10-06 자기 앱(다짐)으로 나갔다 — 펫은 화면이 하나뿐이라 런처 바를 쓴다.
    tabs: [],
  },
];

/** 홈 하단 기본 앱 바로가기 — 사용자 편집값이 있으면 교체한다. */
export const LAUNCHER_TABS: AppTab[] = ["workout", "diet", "calendar", "groups"].map(id => {
  const app = LAUNCHER_APPS.find(app => app.id === id)!;
  return { href: app.home, label: app.label, icon: app.icon };
});

/** 홈 위젯으로 요약을 내려 보내는 앱 — 3개 고정(사용자 결정 2026-09-20). */
export const WIDGET_APP_IDS = ["workout", "diet", "calendar"] as const;

/**
 * 경로가 어느 앱에 속하는지. 런처 자신(홈·설정 등)이면 `null`.
 *
 * `owns` 접두사는 **경계까지 본다** — `/plan` 은 `/planner` 에 걸리면 안 된다.
 */
export function appForPath(pathname: string): LauncherApp | null {
  for (const app of LAUNCHER_APPS) {
    for (const prefix of app.owns) {
      if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return app;
    }
  }
  return null;
}

/** 탭이 현재 경로에서 활성인지. */
export function isTabActive(tab: AppTab, pathname: string): boolean {
  if (tab.match) return tab.match(pathname);
  const base = tab.href.split("?")[0];
  return pathname === base || pathname.startsWith(`${base}/`);
}

/**
 * 하단바 5칸 — 현재 경로가 속한 앱의 4칸 사이에 **홈을 한가운데로** 끼워 넣는다.
 * 앱에 속하지 않으면 런처 자신의 4칸을 쓴다.
 */
export function bottomTabsForPath(
  pathname: string,
  launcherTabs: readonly AppTab[] = LAUNCHER_TABS,
  /** 런처(하단바 사용자 배치)일 때 홈 자리 — 홈 기준 왼쪽 앱 수. 없으면 가운데. */
  launcherHomeIndex?: number,
): AppTab[] {
  const app = appForPath(pathname);
  // 화면이 하나뿐인 앱(탭 0개)은 런처 바를 그대로 쓴다 — 없는 화면을 만들어 채우지 않는다.
  const inApp = !!app && app.tabs.length > 0;
  const side: readonly AppTab[] = inApp ? app!.tabs : launcherTabs;
  const mid = !inApp && launcherHomeIndex !== undefined ? launcherHomeIndex : homeSlotIndex(side.length);
  return [...side.slice(0, mid), HOME_TAB, ...side.slice(mid)];
}

/** 하단바 탭 + 홈이 들어갈 자리(왼쪽 탭 수). */
export type DockLayout = { tabs: AppTab[]; homeIndex: number };

/**
 * 하단바에 놓은 앱(빈칸 포함 4자리: 왼쪽 0·1 · 오른쪽 2·3) → 실제 하단 탭(2026-10-08).
 * - 빈칸·지금 못 쓰는 앱은 빼고 **그쪽 안에서만** 당겨 채운다 — 지운 자리에 '앱 추가'를 남기지 않는다.
 * - 🔴 **홈 기준 왼쪽은 왼쪽, 오른쪽은 오른쪽.** 남은 앱을 반으로 다시 나누면 오른쪽 하나를 지웠을 때
 *   왼쪽 앱이 오른쪽으로 넘어갔다("왜 왼쪽에 있는 애가 오른쪽에 채워지는 거야? 홈버튼 기준").
 */
export function dockLayoutFor(ids: readonly (string | null)[], apps: readonly LauncherApp[]): DockLayout {
  const tab = (id: string | null): AppTab[] => {
    const app = id ? apps.find((a) => a.id === id) : undefined;
    return app ? [{ href: app.home, label: app.label, icon: app.icon }] : [];
  };
  const left = ids.slice(0, 2).flatMap(tab);
  const right = ids.slice(2, 4).flatMap(tab);
  return { tabs: [...left, ...right], homeIndex: left.length };
}

/** 하단바 탭만(순서대로). */
export function dockTabsFor(ids: readonly (string | null)[], apps: readonly LauncherApp[]): AppTab[] {
  return dockLayoutFor(ids, apps).tabs;
}

/** 런처 격자에 보일 앱들 — 디버그 기능이 꺼져 있으면 그 앱은 빠진다. */
export function visibleApps(enabledFlags: readonly string[] = []): LauncherApp[] {
  return LAUNCHER_APPS.filter((a) => !a.debugFlag || enabledFlags.includes(a.debugFlag));
}

/**
 * 홈 앱 메뉴의 큰 칸에 적는 '오늘 상태' — 순수 모듈.
 * 홈이 이미 읽는 기록(운동 시간·오늘 식단·주간 리포트)만 쓴다. 새 조회는 없다.
 */
export type AppStatus = {
  /** 크게 보일 값이나 할 일. */
  value: string;
  /** 아래 한 줄. */
  sub: string;
  done: boolean;
};

export function buildAppStatus({
  days,
  todayYmd,
  dietLoggedToday,
  dietDaysThisWeek,
}: {
  /** 잔디의 날짜별 운동 시간(분). */
  days: readonly { date: string; minutes: number }[];
  todayYmd: string;
  dietLoggedToday: boolean;
  dietDaysThisWeek: number;
}): { workout: AppStatus; diet: AppStatus } {
  // 잔디는 주 단위라 오늘 뒤의 빈 칸이 섞일 수 있다.
  const upToToday = days.filter((d) => d.date <= todayYmd);
  const minutes = upToToday.find((d) => d.date === todayYmd)?.minutes ?? 0;
  const recent = upToToday.slice(-7).filter((d) => d.minutes > 0).length;
  return {
    workout: {
      value: minutes > 0 ? `${minutes}분` : "시작하기",
      sub: `${minutes > 0 ? "오늘 완료" : "오늘 아직"} · 최근 7일 ${recent}일`,
      done: minutes > 0,
    },
    diet: {
      value: dietLoggedToday ? "기록 완료" : "기록하기",
      sub: `${dietLoggedToday ? "오늘 적었어요" : "오늘 기록 전"} · 이번 주 ${dietDaysThisWeek}일`,
      done: dietLoggedToday,
    },
  };
}

/** 화면에 보이는 날짜 — "11월 30일 (월)". 올해가 아니면 연도를 붙인다. 모양이 다르면 그대로. */
export function koreanDate(ymd: string, todayYmd: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!match) return ymd;
  const [, y, m, d] = match;
  const weekday = "일월화수목금토"[new Date(`${ymd}T00:00:00Z`).getUTCDay()];
  const year = todayYmd.startsWith(`${y}-`) ? "" : `${y}년 `;
  return `${year}${Number(m)}월 ${Number(d)}일 (${weekday})`;
}

/** 탈퇴 계정 영구 삭제 규칙(2026-12-01) — 순수 로직. 화면 안내와 삭제 작업이 같은 값을 쓴다. */
export const PURGE_AFTER_DAYS = 30;

/**
 * 이 시각 **뒤에** 탈퇴한 계정만 자동 삭제한다. 그전에 탈퇴한 사람에게는
 * "보관, 요청하면 삭제"라고 안내했으므로 자동으로 지우지 않는다.
 */
export const PURGE_POLICY_START = "2026-12-02T00:00:00+09:00";

/** withdrawn_at 이 [from, until] 사이인 계정이 삭제 대상. 아직 대상 기간이 없으면 null. */
export function purgeWindow(now: Date): { from: string; until: string } | null {
  const from = new Date(PURGE_POLICY_START);
  const until = new Date(now.getTime() - PURGE_AFTER_DAYS * 86_400_000);
  return until > from ? { from: from.toISOString(), until: until.toISOString() } : null;
}

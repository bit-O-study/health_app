/** 예전 설정은 숨긴 앱 배열이다. 그때 없던 고객센터는 직접 추가할 때까지 숨긴다. */
export function readHiddenApps(stored: string): string[] {
  try {
    const saved = JSON.parse(stored);
    const legacy = Array.isArray(saved);
    const ids: unknown = legacy ? saved : saved?.hidden;
    if (Array.isArray(ids)) {
      const hidden = ids.filter((id): id is string => typeof id === "string");
      return legacy ? [...new Set([...hidden, "support"])] : hidden;
    }
  } catch { /* 처음 방문했거나 저장값이 손상된 경우 */ }
  return ["support"];
}

/** 가운데 홈을 제외한 왼쪽 두 칸, 오른쪽 두 칸. */
export const DEFAULT_DOCK_IDS = ["workout", "diet", "calendar", "groups"] as const;
export function normalizeDock(value: unknown): (string | null)[] {
  if (!Array.isArray(value) || value.length !== 4) return [...DEFAULT_DOCK_IDS];
  const seen = new Set<string>();
  return value.map(id => {
    if (typeof id !== "string" || seen.has(id)) return null;
    seen.add(id);
    return id;
  });
}
/** Move an existing shortcut by swapping slots; a new app replaces the destination. */
export function placeDockApp(ids: (string | null)[], id: string, target: number): (string | null)[] {
  const next = [...ids];
  if (target < 0 || target >= next.length) return next;
  const source = next.indexOf(id);
  if (source === target) return next;
  if (source >= 0) next[source] = next[target];
  next[target] = id;
  return next;
}

/** 홈에서 끌어 바꾼 앱 순서. 저장한 적이 없으면 빈 목록(기본 순서). */
export function readAppOrder(stored: string): string[] {
  try {
    const order: unknown = JSON.parse(stored)?.order;
    if (Array.isArray(order)) return [...new Set(order.filter((id): id is string => typeof id === "string"))];
  } catch { /* 처음 방문했거나 저장값이 손상된 경우 */ }
  return [];
}

/** 저장한 순서대로 놓고, 순서에 없는 앱(새로 생긴 앱)은 기본 순서로 뒤에 붙인다. */
export function orderApps<T extends { id: string }>(apps: readonly T[], order: readonly string[]): T[] {
  const rank = new Map(order.map((id, i) => [id, i]));
  return [...apps].sort((a, b) => (rank.get(a.id) ?? order.length) - (rank.get(b.id) ?? order.length));
}

/** id 를 끌어 targetId 위에 놓았을 때 — targetId 자리로 옮기고 나머지는 밀린다. */
export function moveApp(ids: readonly string[], id: string, targetId: string): string[] {
  const from = ids.indexOf(id);
  const to = ids.indexOf(targetId);
  if (from < 0 || to < 0 || from === to) return [...ids];
  const next = ids.filter((value) => value !== id);
  next.splice(to, 0, id);
  return next;
}

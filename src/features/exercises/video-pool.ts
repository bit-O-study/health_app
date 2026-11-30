/**
 * 화면에 올려 둘 영상 목록 — [지금 영상, 다음 영상]. 순수 모듈.
 * 지금 영상이 항상 맨 앞이다. 다음 영상은 숨겨 둔 채 준비하고, 차례가 되면 같은 요소를 그대로 보여 준다.
 */
export function videoPool(current: string | undefined, next: string | null | undefined): string[] {
  if (!current) return [];
  return next && next !== current ? [current, next] : [current];
}

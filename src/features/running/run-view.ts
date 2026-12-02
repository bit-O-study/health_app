/** 러닝 화면의 작은 그림(흐름 선·달성 링)을 그리는 순수 계산 — 화면 없이 테스트한다. */

/** 속도 기록(km/h)을 width×height 안의 선과 면 경로로. 두 점 미만이면 null. */
export function sparkPath(values: readonly number[], width: number, height: number): { line: string; area: string } | null {
  const clean = values.filter((v) => Number.isFinite(v) && v >= 0);
  if (clean.length < 2) return null;
  const max = Math.max(...clean, 1);
  const step = width / (clean.length - 1);
  const points = clean.map((v, i) => `${(i * step).toFixed(1)},${(height - 2 - (v / max) * (height - 4)).toFixed(1)}`);
  return {
    line: `M${points.join(" L")}`,
    area: `M0,${height} L${points.join(" L")} L${width},${height} Z`,
  };
}

export const RING_RADIUS = 18;
export const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/** 달성 링의 stroke-dashoffset — 0이면 가득, 둘레만큼이면 빈 링. */
export function ringOffset(ratio: number): number {
  const safe = Number.isFinite(ratio) ? Math.max(0, Math.min(1, ratio)) : 0;
  return RING_CIRCUMFERENCE * (1 - safe);
}

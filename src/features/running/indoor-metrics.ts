import { runMetersPerSecond } from "./controls";

export const INDOOR_SIGNAL_MAX_AGE_MS = 1_000;

/** Camera motion is an estimate, not a measurement of belt or ground speed. */
export function indoorDistanceDelta(speedKmh: number, intensity: number, from: number, to: number, lastSignal: number): number {
  if (![speedKmh, intensity, from, to, lastSignal].every(Number.isFinite) || lastSignal <= 0 || to <= from || lastSignal > to) return 0;
  // Do not bridge suspended tabs or use the last pose after the camera disappears.
  if (to - from > 2_000 || to - lastSignal > INDOOR_SIGNAL_MAX_AGE_MS) return 0;
  return runMetersPerSecond(speedKmh, intensity) * (to - from) / 1_000;
}

export function indoorAverageKmh(meters: number, activeSeconds: number): number {
  return Number.isFinite(meters) && Number.isFinite(activeSeconds) && meters >= 0 && activeSeconds > 0 ? meters / activeSeconds * 3.6 : 0;
}

export function indoorMilestone(meters: number): { reached: number; remaining: number; progress: number } {
  const safe = Number.isFinite(meters) ? Math.max(0, meters) : 0;
  const reached = Math.floor(safe / 100) * 100;
  return { reached, remaining: Math.ceil(100 - (safe - reached)), progress: (safe - reached) / 100 };
}

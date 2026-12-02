import { haversineMeters, type GeoPoint } from "./geo";

export const SPEED_EXPIRES_MS = 5_000;
export type SpeedFix = GeoPoint & { speedMps: number | null };
export type SpeedState = { last: SpeedFix | null; samples: { t: number; mps: number }[]; mps: number };
export const emptySpeed = (): SpeedState => ({ last: null, samples: [], mps: 0 });

/** Invalid, delayed or out-of-order fixes cannot move the route or resume a paused run. */
export function updateSpeed(state: SpeedState, fix: SpeedFix, now: number): { accepted: boolean; state: SpeedState } {
  const valid = Number.isFinite(fix.lat) && Math.abs(fix.lat) <= 90 &&
    Number.isFinite(fix.lng) && Math.abs(fix.lng) <= 180 && Number.isFinite(fix.t) &&
    now - fix.t <= SPEED_EXPIRES_MS && fix.t <= now + 1_000 &&
    (fix.acc === undefined || (Number.isFinite(fix.acc) && fix.acc >= 0 && fix.acc <= 30));
  if (!valid || (state.last && fix.t <= state.last.t)) return { accepted: false, state };
  const gap = state.last ? fix.t - state.last.t : Infinity;
  const previous = gap <= SPEED_EXPIRES_MS ? state.last : null;
  const derived = previous ? haversineMeters(previous, fix) / (gap / 1_000) : 0;
  if (previous && derived > 12) return { accepted: false, state };
  const reported = fix.speedMps;
  const mps = reported !== null && Number.isFinite(reported) && reported >= 0 && reported <= 12 ? reported : derived;
  // A true device stop should not retain a rolling average of the previous run.
  const samples = mps < 0.5 ? [{ t: fix.t, mps: 0 }] : [
    ...(previous ? state.samples.filter(s => fix.t - s.t < 3_000) : []), { t: fix.t, mps },
  ];
  const values = samples.map(s => s.mps).sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  const smoothed = values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
  return { accepted: true, state: { last: fix, samples, mps: smoothed } };
}

export function currentSpeedKmh(state: SpeedState, now: number): number {
  return !state.last || now - state.last.t > SPEED_EXPIRES_MS ? 0 : state.mps * 3.6;
}

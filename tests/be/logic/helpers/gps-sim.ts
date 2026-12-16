/**
 * 가짜 GPS 달리기 — 실외 런닝 GPS 처리를 밖에 안 나가고 시험한다(2026-12-16).
 * 진짜 경로(1초마다)를 만들고, 휴대폰 GPS 가 실제로 내는 문제를 섞어 좌표를 낸다:
 * 처음 대충 위치, 빌딩 반사로 튄 점(정확도는 좋다고 거짓말), 신호등 정지 중 떠도는 좌표, 터널 끊김, 흐린 신호.
 * 같은 씨앗(seed)이면 늘 같은 좌표가 나온다 — 고치기 전·후를 같은 달리기로 비교한다.
 */
import { haversineMeters, type GeoPoint } from "@/features/running/geo";
import { emptyGpsFilter, filterFix } from "@/features/running/gps-filter";
import { addPoint, bridgeTrack, emptyTrack, reanchorTrack, type RunTrack } from "@/features/running/geo";
import { SPEED_EXPIRES_MS, emptySpeed, updateSpeed } from "@/features/running/run-speed";

export type SimFix = GeoPoint & { speedMps: number | null };
export type SimRun = { name: string; truth: GeoPoint[]; fixes: SimFix[]; trueMeters: number; stillMs: [number, number][] };

const BASE = { lat: 37.5665, lng: 126.978 };
const M_LAT = 111_320;
const M_LNG = M_LAT * Math.cos((BASE.lat * Math.PI) / 180);
const toGeo = (x: number, y: number, t: number): GeoPoint => ({ lat: BASE.lat + y / M_LAT, lng: BASE.lng + x / M_LNG, t });
const toXY = (p: GeoPoint) => ({ x: (p.lng - BASE.lng) * M_LNG, y: (p.lat - BASE.lat) * M_LAT });

function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(next() || 1e-9)) * Math.cos(2 * Math.PI * next());
  return { next, gauss };
}

/** 직사각형 공원 둘레(400m × 200m)를 3m/s 로 달린다. stops: [시작초, 길이초] 동안 제자리. */
function truePath(seconds: number, stops: [number, number][] = []) {
  const W = 400, H = 200, per = 2 * (W + H);
  const out: { x: number; y: number; t: number; v: number }[] = [];
  let s = 0;
  for (let i = 0; i <= seconds; i++) {
    const still = stops.some(([a, len]) => i > a && i <= a + len);
    if (i > 0 && !still) s += 3;
    const u = s % per;
    const [x, y] = u < W ? [u, 0] : u < W + H ? [W, u - W] : u < 2 * W + H ? [W - (u - W - H), H] : [0, H - (u - 2 * W - H)];
    out.push({ x, y, t: i * 1000, v: still ? 0 : 3 });
  }
  return out;
}

type Opts = {
  seconds?: number;
  acc?: [number, number];
  coarseStart?: number;
  jumpsEvery?: number;
  /** [시작초, 길이초] — 고층 빌딩 사이: 정확도 25~40m 로 흐려지고 오차도 커진다. */
  weak?: [number, number];
  /** [시작초] — 반사로 6초에 걸쳐 30m 옆으로 끌려갔다가 6초 머물고 6초에 걸쳐 돌아온다(정확도 10~15m). */
  drag?: number[];
  stops?: [number, number][];
  tunnel?: [number, number];
};

export function simulate(name: string, seed: number, o: Opts = {}): SimRun {
  const r = rng(seed);
  const path = truePath(o.seconds ?? 600, o.stops);
  const [accLo, accHi] = o.acc ?? [5, 9];
  const fixes: SimFix[] = [];
  let jumpLeft = 0, jx = 0, jy = 0;
  // 휴대폰 GPS 오차는 매초 새로 튀지 않고 천천히 떠돈다(칩이 이미 걸러서 낸다) — 느린 표류 + 작은 떨림.
  let dx = 0, dy = 0;
  for (const p of path) {
    if (o.tunnel && p.t / 1000 > o.tunnel[0] && p.t / 1000 <= o.tunnel[0] + o.tunnel[1]) continue;
    let acc = accLo + r.next() * (accHi - accLo);
    const rho = 0.95, sd = acc * 0.5;
    dx = rho * dx + Math.sqrt(1 - rho * rho) * sd * r.gauss();
    dy = rho * dy + Math.sqrt(1 - rho * rho) * sd * r.gauss();
    let ex = dx + r.gauss() * 0.8, ey = dy + r.gauss() * 0.8;
    const i = p.t / 1000;
    if (o.coarseStart && i < o.coarseStart) {
      // 처음 대충 위치 — 50m 어긋났다가 점점 맞아진다. 정확도도 크게(하지만 일부는 30m 안쪽).
      const fade = 1 - i / o.coarseStart;
      acc = 18 + 50 * fade;
      ex += 50 * fade; ey -= 35 * fade;
    }
    if (o.jumpsEvery && i > 20 && i % o.jumpsEvery === 0) {
      jumpLeft = 1 + Math.floor(r.next() * 3);
      const ang = r.next() * Math.PI * 2, far = 35 + r.next() * 45;
      jx = Math.cos(ang) * far; jy = Math.sin(ang) * far;
    }
    if (o.weak && i > o.weak[0] && i <= o.weak[0] + o.weak[1]) {
      acc = 25 + r.next() * 15;
      ex += r.gauss() * 12; ey += r.gauss() * 12;
    }
    for (const d0 of o.drag ?? []) {
      const k = i - d0;
      const amt = k < 0 || k > 18 ? 0 : k < 6 ? k / 6 : k < 12 ? 1 : (18 - k) / 6;
      if (amt > 0) { ex += 30 * amt; ey += 10 * amt; acc = 10 + r.next() * 5; }
    }
    if (jumpLeft > 0) { jumpLeft--; ex += jx; ey += jy; acc = 8 + r.next() * 4; } // 반사 — 정확도는 좋다고 나온다.
    const g = toGeo(p.x + ex, p.y + ey, p.t);
    fixes.push({ ...g, acc: Math.round(acc * 10) / 10, speedMps: Math.max(0, p.v + r.gauss() * 0.3) });
  }
  const truth = path.map((p) => toGeo(p.x, p.y, p.t));
  let trueMeters = 0;
  for (let i = 1; i < truth.length; i++) trueMeters += haversineMeters(truth[i - 1], truth[i]);
  const stillMs = (o.stops ?? []).map(([a, len]) => [a * 1000, (a + len) * 1000] as [number, number]);
  return { name, truth, fixes, trueMeters, stillMs };
}

/** 표준 시나리오 6개 — 고치기 전·후 비교에 같이 쓴다. */
export const SCENARIOS: SimRun[] = [
  simulate("맑은 날 공원 한 바퀴", 1),
  simulate("처음 잡힌 대충 위치", 2, { coarseStart: 12 }),
  simulate("빌딩 사이 튄 점", 3, { jumpsEvery: 37 }),
  simulate("신호등 60초 정지", 4, { stops: [[200, 60]], acc: [6, 12] }),
  simulate("터널 25초 끊김", 5, { tunnel: [250, 25] }),
  simulate("흐린 신호(정확도 12~20m)", 6, { acc: [12, 20] }),
  simulate("고층 빌딩 사이 30초", 7, { weak: [180, 30], acc: [7, 12] }),
  simulate("반사로 천천히 끌려감", 8, { drag: [120, 330] }),
];

// ── 처리 방식 두 가지 ─────────────────────────────────────────────

/** 고치기 전 그대로(2026-12-15 운영 코드) — addPoint 도 옛 동작(버린 점도 선에 넣음)을 여기 복사해 둔다. */
function legacyAddPoint(track: RunTrack, p: GeoPoint): RunTrack {
  if (p.acc != null && p.acc > 30) return track;
  const prev = track.lastMovingPoint;
  if (!prev) return { points: [p], totalMeters: 0, lastMovingPoint: p };
  const d = haversineMeters(prev, p);
  const mps = d / Math.max(0.001, (p.t - prev.t) / 1000);
  if (d < 1.5 || mps > 12) return { ...track, points: [...track.points, p] };
  return { points: [...track.points, p], totalMeters: track.totalMeters + d, lastMovingPoint: p };
}

function legacyRaw(sp: ReturnType<typeof emptySpeed>, f: SimFix) {
  // 옛 updateSpeed 는 정확도 30m 까지 받았다.
  const valid = f.acc === undefined || f.acc <= 30;
  if (!valid || (sp.last && f.t <= sp.last.t)) return { accepted: false, state: sp };
  const gap = sp.last ? f.t - sp.last.t : Infinity;
  const prev = gap <= SPEED_EXPIRES_MS ? sp.last : null;
  if (prev && haversineMeters(prev, f) / (gap / 1000) > 12) return { accepted: false, state: sp };
  return { accepted: true, state: { last: f, samples: [], mps: f.speedMps ?? 0 } };
}

export type Pipeline = "before" | "after";

export function runPipeline(run: SimRun, kind: Pipeline): { route: GeoPoint[]; meters: number; firstPoint: GeoPoint | null } {
  let track = emptyTrack();
  let speed = emptySpeed();
  let filter = emptyGpsFilter();
  for (const f of run.fixes) {
    let p: SimFix = f;
    if (kind === "after") {
      const r = filterFix(filter, f, f.speedMps);
      filter = r.state;
      if (!r.point) continue;
      p = { ...r.point, speedMps: f.speedMps };
      if (r.reason === "relocated") { track = reanchorTrack(track, p); speed = emptySpeed(); continue; }
    }
    const previous = speed.last;
    const res = kind === "before" ? legacyRaw(speed, p) : updateSpeed(speed, p, p.t);
    if (!res.accepted) continue;
    speed = res.state;
    const gap = previous && p.t - previous.t > SPEED_EXPIRES_MS;
    if (gap && kind === "after") track = bridgeTrack(track, p);
    else if (gap || (p.speedMps === 0 && track.lastMovingPoint)) track = reanchorTrack(track, p);
    else track = kind === "before" ? legacyAddPoint(track, p) : addPoint(track, p).track;
  }
  return { route: track.points, meters: track.totalMeters, firstPoint: track.points[0] ?? null };
}

// ── 채점 ─────────────────────────────────────────────────────

function distToPath(p: GeoPoint, truth: readonly GeoPoint[]): number {
  const q = toXY(p);
  let best = Infinity;
  for (let i = 1; i < truth.length; i++) {
    const a = toXY(truth[i - 1]), b = toXY(truth[i]);
    const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy;
    const u = L === 0 ? 0 : Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / L));
    best = Math.min(best, Math.hypot(q.x - (a.x + u * dx), q.y - (a.y + u * dy)));
  }
  return best;
}

export type Score = {
  distanceErrPct: number;
  meanOffM: number;
  p95OffM: number;
  maxOffM: number;
  startOffM: number;
  points: number;
};

export function score(run: SimRun, kind: Pipeline): Score {
  const { route, meters, firstPoint } = runPipeline(run, kind);
  const offs = route.map((p) => distToPath(p, run.truth)).sort((a, b) => a - b);
  const mean = offs.reduce((s, x) => s + x, 0) / Math.max(1, offs.length);
  const round = (x: number) => Math.round(x * 10) / 10;
  return {
    distanceErrPct: round(((meters - run.trueMeters) / run.trueMeters) * 100),
    meanOffM: round(mean),
    p95OffM: round(offs[Math.floor(offs.length * 0.95)] ?? 0),
    maxOffM: round(offs[offs.length - 1] ?? 0),
    // 출발점 — 선이 시작된 그 시각에 실제로 있던 곳과 얼마나 떨어졌나(정확한 위치를 기다리면 늦게 시작한다).
    startOffM: round(firstPoint ? haversineMeters(firstPoint, run.truth.find((q) => q.t >= firstPoint.t) ?? run.truth[0]) : NaN),
    points: route.length,
  };
}

import { EFFECT_REGIONS as REGION_LIST, type EffectRegion as Region } from "@/features/workout-effect/types";
import { BACK_SHAPES, FRONT_SHAPES, type BodyShape } from "@/features/workout-effect/body-shapes";

/**
 * 운동 완료 연출의 **시간표와 한 장면 계산** — 순수 함수(화면·이미지가 같이 쓴다).
 * 좌표는 인체 도형의 viewBox "0 0 100 200" 기준이다.
 */

export type BodyView = "front" | "back";
type Pt = [number, number];

export const REGION_LABEL: Record<Region, string> = {
  chest: "가슴",
  back: "등",
  shoulder: "어깨",
  arm: "팔",
  leg: "다리",
  core: "코어",
};

const FRONT_REGION: Record<string, Region> = {
  chest: "chest",
  "front-deltoids": "shoulder",
  biceps: "arm",
  triceps: "arm",
  forearm: "arm",
  abs: "core",
  obliques: "core",
  quadriceps: "leg",
  abductors: "leg",
  calves: "leg",
  knees: "leg",
};

const BACK_REGION: Record<string, Region> = {
  trapezius: "back",
  "upper-back": "back",
  "lower-back": "back",
  "back-deltoids": "shoulder",
  triceps: "arm",
  forearm: "arm",
  gluteal: "leg",
  adductor: "leg",
  hamstring: "leg",
  calves: "leg",
  knees: "leg",
  "left-soleus": "leg",
  "right-soleus": "leg",
};

export function shapesOf(view: BodyView): BodyShape[] {
  return view === "front" ? FRONT_SHAPES : BACK_SHAPES;
}

export function regionOfMuscle(view: BodyView, muscle: string): Region | null {
  return (view === "front" ? FRONT_REGION : BACK_REGION)[muscle] ?? null;
}

/** 등을 쓴 날(등 점수가 가슴+코어보다 큼)은 뒷면, 그 밖엔 앞면. */
export function pickView(regions: Record<Region, number>): BodyView {
  return regions.back > regions.chest + regions.core ? "back" : "front";
}

function parsePoints(points: string): Pt[] {
  const n = points.trim().split(/\s+/).map(Number);
  const out: Pt[] = [];
  for (let i = 0; i + 1 < n.length; i += 2) out.push([n[i], n[i + 1]]);
  return out;
}

const mean = (pts: Pt[]): Pt => [
  pts.reduce((s, p) => s + p[0], 0) / pts.length,
  pts.reduce((s, p) => s + p[1], 0) / pts.length,
];

export type RegionAnchor = { centers: Pt[]; chip: Pt };

const anchorCache = new Map<BodyView, Record<Region, RegionAnchor | null>>();

/** 부위마다 충격파가 퍼질 자리(좌·우)와 점수 칩 자리. 도형 좌표에서 직접 계산한다. */
export function regionAnchors(view: BodyView): Record<Region, RegionAnchor | null> {
  const cached = anchorCache.get(view);
  if (cached) return cached;
  const out = {} as Record<Region, RegionAnchor | null>;
  for (const region of REGION_LIST) {
    const centroids: Pt[] = [];
    for (const shape of shapesOf(view)) {
      if (regionOfMuscle(view, shape.muscle) !== region) continue;
      for (const poly of shape.svgPoints) centroids.push(mean(parsePoints(poly)));
    }
    if (centroids.length === 0) {
      out[region] = null;
      continue;
    }
    const left = centroids.filter((c) => c[0] < 50);
    const right = centroids.filter((c) => c[0] >= 50);
    let centers: Pt[] = [left, right].filter((g) => g.length > 0).map(mean);
    if (centers.length === 2 && Math.abs(centers[0][0] - centers[1][0]) < 24) centers = [mean(centers)];
    // 어깨·팔은 오른쪽 바깥으로, 나머지는 한가운데 — 칩이 몸을 덜 가리게.
    const sideChip = (region === "shoulder" || region === "arm") && right.length > 0;
    // 가슴은 조금 위, 코어는 조금 아래로 — 가운데 몸에 칩이 둘 겹치지 않게.
    const dy = region === "chest" ? -3 : region === "core" ? 7 : 0;
    const chip: Pt = sideChip
      ? (() => { const c = mean(right); return [Math.min(88, c[0] + 8), c[1] - 6] as Pt; })()
      : (() => { const c = mean(centroids); return [c[0], c[1] + dy] as Pt; })();
    out[region] = { centers, chip };
  }
  anchorCache.set(view, out);
  return out;
}

const ease = (x: number) => 1 - Math.pow(1 - x, 3);
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const MINT = "95,240,184";

export type Timeline = {
  order: { region: Region; pts: number; at: number }[];
  max: number;
  countStart: number;
  countMs: number;
  climaxAt: number;
  endAt: number;
};

/** 점수가 큰 부위부터 0.35초 간격으로 점화한다. */
export function timelineOf(regions: Record<Region, number>): Timeline {
  const active = REGION_LIST.filter((r) => regions[r] > 0)
    .sort((a, b) => regions[b] - regions[a])
    .map((region, i) => ({ region, pts: regions[region], at: 500 + 350 * i }));
  const lastAt = active.length ? active[active.length - 1].at : 500;
  const climaxAt = lastAt + 550;
  return {
    order: active,
    max: Math.max(1, ...active.map((a) => a.pts)),
    countStart: 500,
    countMs: 1800,
    climaxAt,
    endAt: Math.max(climaxAt + 1300, 500 + 1800 + 800),
  };
}

export type FramePolygon = { points: string; fill: string; style: string };
export type FrameChip = { region: Region; label: string; value: number; left: number; top: number; scale: number; opacity: number };
export type FrameRow = { region: Region; label: string; text: string; bar: number; lit: boolean };
export type EffectFrame = {
  polygons: FramePolygon[];
  rings: { cx: number; cy: number; r: number; opacity: number; width: number }[];
  sparks: { x: number; y: number; r: number; opacity: number }[];
  chips: FrameChip[];
  rows: FrameRow[];
  total: number;
  /** 총점이 완성된 뒤 잠깐 커졌다 줄어드는 값(0~1). */
  pulse: number;
  /** 후광 세기(0~1). */
  glow: number;
  /** 몸이 쿵 하고 부푸는 정도. */
  thump: number;
  /** 전체 섬광 세기(0~0.5). */
  flash: number;
  /** 빛줄기 회전 각도(도). */
  rotation: number;
};

const DARK = "#1d2924";
const HEAD = "#2a3832";

export function effectFrame(
  t: number,
  data: { regions: Record<Region, number>; total: number },
  view: BodyView,
  timeline: Timeline = timelineOf(data.regions),
): EffectFrame {
  const anchors = regionAnchors(view);
  const lit = new Map<Region, { fill: string; style: string }>();
  const rows: FrameRow[] = [];
  const chips: FrameChip[] = [];
  const rings: EffectFrame["rings"] = [];
  const sparks: EffectFrame["sparks"] = [];
  let thump = 0;

  for (const region of REGION_LIST) {
    const slot = timeline.order.find((o) => o.region === region);
    if (!slot) {
      rows.push({ region, label: REGION_LABEL[region], text: "—", bar: 0, lit: false });
      continue;
    }
    const p = clamp((t - slot.at) / 700);
    const e = ease(p);
    const intensity = (slot.pts / timeline.max) * e;
    lit.set(region, {
      fill: `rgba(${MINT},${(0.2 + 0.72 * intensity).toFixed(3)})`,
      style: intensity > 0 ? `filter:drop-shadow(0 0 ${(0.8 + 3.2 * intensity).toFixed(2)}px rgba(${MINT},${(0.95 * intensity).toFixed(2)}))` : "",
    });
    rows.push({
      region,
      label: REGION_LABEL[region],
      text: `+${Math.round(slot.pts * e)}`,
      bar: Math.round((slot.pts / timeline.max) * 100 * e),
      lit: true,
    });
    if (t < slot.at) continue;
    const since = (t - slot.at) / 1000;
    if (since < 0.5) thump += Math.sin((since / 0.5) * Math.PI) * 0.014;
    const pr = clamp((t - slot.at) / 900);
    const anchor = anchors[region];
    if (anchor && pr < 1) {
      anchor.centers.forEach((c, ci) => {
        rings.push({ cx: c[0], cy: c[1], r: 4 + 38 * ease(pr), opacity: (1 - pr) * 0.9, width: 0.3 + 1.6 * (1 - pr) });
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2 + ci * 0.5 + slot.at * 0.001;
          const dist = 14 + (i % 3) * 7;
          sparks.push({
            x: c[0] + Math.cos(a) * dist * ease(pr),
            y: c[1] + Math.sin(a) * dist * ease(pr) - 9 * ease(pr),
            r: 1.1 * (1 - pr) + 0.15,
            opacity: 1 - pr,
          });
        }
      });
    }
    if (anchor) {
      const scale = p <= 0 ? 0 : p < 0.5 ? 0.3 + 1.0 * ease(p / 0.5) : 1.3 - 0.3 * ease((p - 0.5) / 0.5);
      chips.push({
        region,
        label: REGION_LABEL[region],
        value: slot.pts,
        left: anchor.chip[0],
        top: ((anchor.chip[1] + 6.5 - 12 * e) / 200) * 100,
        scale,
        opacity: Math.min(1, p * 5),
      });
    }
  }

  const pc = clamp((t - timeline.climaxAt) / 1000);
  if (t >= timeline.climaxAt && pc < 1) {
    rings.push({ cx: 50, cy: 70, r: 10 + 120 * ease(pc), opacity: (1 - pc) * 0.9, width: 0.6 + 2.4 * (1 - pc) });
    thump += Math.sin(Math.min(1, (t - timeline.climaxAt) / 500) * Math.PI) * 0.03;
  }

  const polygons: FramePolygon[] = [];
  for (const shape of shapesOf(view)) {
    const region = regionOfMuscle(view, shape.muscle);
    const state = region ? lit.get(region) : undefined;
    const base = shape.muscle === "head" || shape.muscle === "neck" ? HEAD : DARK;
    for (const points of shape.svgPoints) {
      polygons.push({ points, fill: state ? state.fill : base, style: state ? state.style : "" });
    }
  }

  const countEnd = timeline.countStart + timeline.countMs;
  const glow = ease(clamp(t / (timeline.climaxAt + 200)));
  return {
    polygons,
    rings,
    sparks,
    chips,
    rows,
    total: Math.round(data.total * ease(clamp((t - timeline.countStart) / timeline.countMs))),
    pulse: t > countEnd ? Math.max(0, 1 - (t - countEnd) / 500) : 0,
    glow,
    thump,
    flash: 0.5 * Math.max(0, 1 - Math.abs(t - timeline.climaxAt) / 240),
    rotation: t / 45,
  };
}

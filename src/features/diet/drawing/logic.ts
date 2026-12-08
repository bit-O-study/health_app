/**
 * 그림일기 그림판 — 순수 로직(캔버스 없이 테스트 가능한 부분). 2026-12-08.
 *
 * 그림은 **획 기록(명령 목록)** 으로 남긴다. 되돌리기·다시는 이 목록을 처음부터 다시 그려서
 * 복원하고, 임시 저장도 이 목록만 JSON 으로 둔다(픽셀보다 훨씬 작다).
 * 그림 크기는 화면과 상관없이 DRAW_W×DRAW_H 고정 — 회전·크기 변경에도 깨지지 않는다.
 */

export const DRAW_W = 1200;
export const DRAW_H = 744;
export const PAPER = "#fffdf6";
export const OUTLINE_INK = "#5b5348";

export type BrushId = "pencil" | "brush" | "crayon" | "marker" | "eraser";
export type ToolId = BrushId | "fill";

export type Brush = {
  label: string;
  /** 선 층(연필·붓펜)이냐 그 아래 색칠 층이냐. 지우개는 둘 다. */
  layer: "line" | "color" | "both";
  alpha: number;
  /** 종이 결로 비워지는 질감. */
  grain: "coarse" | "fine" | null;
  size: number;
  /** 빠르게 긋거나 살살 누를 때 줄어드는 최소 굵기 비율. */
  min: number;
  /** 시작·끝이 가늘어진다(붓펜). */
  taper?: boolean;
  /** 다른 획과 겹치면 곱하기로 진해진다(마커). */
  multiply?: boolean;
};

export const BRUSHES: Record<BrushId, Brush> = {
  pencil: { label: "연필", layer: "line", alpha: 0.92, grain: "fine", size: 5, min: 0.5 },
  brush: { label: "붓펜", layer: "line", alpha: 1, grain: null, size: 9, min: 0.22, taper: true },
  crayon: { label: "크레용", layer: "color", alpha: 0.95, grain: "coarse", size: 26, min: 0.72 },
  marker: { label: "마커", layer: "color", alpha: 0.42, grain: null, size: 30, min: 1, multiply: true },
  eraser: { label: "지우개", layer: "both", alpha: 1, grain: null, size: 34, min: 1 },
};

export const TOOL_ORDER: ToolId[] = ["pencil", "brush", "crayon", "marker", "fill", "eraser"];
export const TOOL_LABEL: Record<ToolId, string> = { ...mapLabels(), fill: "채우기" };
function mapLabels() {
  return Object.fromEntries(Object.entries(BRUSHES).map(([k, v]) => [k, v.label])) as Record<BrushId, string>;
}

/** 음식 색 크레용 12개. */
export const CRAYONS: ReadonlyArray<readonly [string, string]> = [
  ["고추장", "#d2452f"], ["김치", "#e0663a"], ["계란", "#f2b632"], ["단무지", "#f5d94a"],
  ["채소", "#4f9a3a"], ["깻잎", "#2f6b34"], ["고기", "#8a4b2a"], ["밥", "#cdbb94"],
  ["김", "#2b2b2b"], ["물", "#3b7fc4"], ["딸기", "#e98aa6"], ["흰색", "#ffffff"],
];

/** 획: p 는 [x, y, 굵기] 를 이어 붙인 배열. 채우기: 누른 점. 지우기: 전부. */
export type StrokeCmd = { k: "s"; b: BrushId; c: string; p: number[] };
export type FillCmd = { k: "f"; x: number; y: number; c: string };
export type ClearCmd = { k: "x" };
export type DrawCmd = StrokeCmd | FillCmd | ClearCmd;

export const MIN_SIZE = 2;
export const MAX_SIZE = 60;

/**
 * 한 점의 굵기 비율. 펜(애플펜슬·S펜)은 누르는 힘, 손가락·마우스는 빠르기(px/ms)로 정한다.
 * 붓펜은 처음 몇 점이 가늘게 시작한다.
 */
export function widthFactor(
  brush: Brush,
  input: { pen: boolean; pressure: number; speed: number; index: number },
): number {
  let f =
    input.pen && input.pressure > 0
      ? brush.min + (1 - brush.min) * Math.pow(Math.min(1, input.pressure), 0.8)
      : Math.min(1, Math.max(brush.min, 1.08 - input.speed * 0.16));
  if (brush.taper && input.index < 6) f *= 0.35 + 0.11 * input.index;
  return f;
}

/** 붓펜 끝 가늘게 — 마지막 다섯 점의 굵기를 줄인다(배열을 고친다). */
export function taperEnd(p: number[]): void {
  const n = p.length / 3;
  for (let i = 0; i < Math.min(5, n - 1); i++) {
    const at = (n - 1 - i) * 3 + 2;
    p[at] = round1(p[at] * (0.3 + 0.14 * i));
  }
}

export const round1 = (v: number) => Math.round(v * 10) / 10;

export function clampSize(v: number): number {
  return Math.max(MIN_SIZE, Math.min(MAX_SIZE, Math.round(v)));
}

/** "#rrggbb" → [r,g,b]. 형식이 틀리면 null. */
export function hexRgb(hex: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * 선 안 채우기 — 누른 곳과 같은 색으로 이어진 칸을 찾는다. 결과는 칠할 픽셀 표시(1).
 *
 * - `color` 는 색칠 층 RGBA, `lineAlpha` 는 선 층의 알파만(W*H).
 * - 선은 알파 24 이상을 벽으로 보고 1px 두껍게 만든다: 연필은 종이 결 때문에 자잘한 틈이
 *   있어서, 그대로 두면 칠이 그 틈으로 새어 나간다(시제품에서 그릇 안을 눌렀는데 종이 전체가 칠해졌다).
 * - 찾은 칸은 2px 더 넓혀 선 밑으로 파고들게 한다 — 선과 색 사이 흰 틈이 안 생긴다.
 * - 선 위를 누르면 null.
 */
export function floodFillMask(
  color: Uint8ClampedArray | Uint8Array,
  lineAlpha: Uint8Array,
  w: number,
  h: number,
  x0: number,
  y0: number,
): Uint8Array | null {
  if (x0 < 0 || y0 < 0 || x0 >= w || y0 >= h) return null;
  const wall = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (lineAlpha[i] > 24) wall[i] = 1;
  grow(wall, w, h, 1);
  const s = (y0 * w + x0) * 4;
  const tr = color[s], tg = color[s + 1], tb = color[s + 2], ta = color[s + 3];
  const same = (i: number) => {
    if (wall[i]) return false;
    const k = i * 4;
    const a = color[k + 3];
    if (ta < 40) return a < 90;
    return a >= 40 && Math.abs(color[k] - tr) + Math.abs(color[k + 1] - tg) + Math.abs(color[k + 2] - tb) < 96;
  };
  if (!same(y0 * w + x0)) return null;
  const m = new Uint8Array(w * h);
  const stack = [x0, y0];
  while (stack.length) {
    const y = stack.pop()!;
    let x = stack.pop()!;
    let i = y * w + x;
    if (m[i]) continue;
    while (x > 0 && !m[i - 1] && same(i - 1)) { x--; i--; }
    let up = false, down = false;
    while (x < w && !m[i] && same(i)) {
      m[i] = 1;
      if (y > 0) {
        const j = i - w;
        if (!m[j] && same(j)) { if (!up) { stack.push(x, y - 1); up = true; } } else up = false;
      }
      if (y < h - 1) {
        const j = i + w;
        if (!m[j] && same(j)) { if (!down) { stack.push(x, y + 1); down = true; } } else down = false;
      }
      x++; i++;
    }
  }
  grow(m, w, h, 2);
  return m;
}

/** 표시된 칸을 상하좌우로 r 번 넓힌다(제자리). */
export function grow(m: Uint8Array, w: number, h: number, r: number): void {
  for (let pass = 0; pass < r; pass++) {
    const src = m.slice();
    for (let y = 0; y < h; y++) {
      const o = y * w;
      for (let x = 0; x < w; x++) {
        const i = o + x;
        if (src[i]) continue;
        if ((x > 0 && src[i - 1]) || (x < w - 1 && src[i + 1]) || (y > 0 && src[i - w]) || (y < h - 1 && src[i + w])) m[i] = 1;
      }
    }
  }
}

/** "2026-12-08" → "2026년 12월 8일 화요일". */
export function diaryDateLabel(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const day = "일월화수목금토"[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${y}년 ${m}월 ${d}일 ${day}요일`;
}

/** 원고지 칸에 들어갈 글자 — 줄바꿈은 띄어쓰기로, 최대 cols*rows 칸. */
export function manuscriptCells(text: string, cols = 20, rows = 2): string[] {
  return [...text.replace(/\s*\n\s*/g, " ")].slice(0, cols * rows);
}

/** 저장해 둔 그림 기록이 맞는 모양인지 — 깨진 임시 저장은 버린다. */
export function parseCommands(raw: unknown): DrawCmd[] | null {
  if (!Array.isArray(raw)) return null;
  const out: DrawCmd[] = [];
  for (const c of raw) {
    if (!c || typeof c !== "object") return null;
    const v = c as Record<string, unknown>;
    if (v.k === "x") out.push({ k: "x" });
    else if (v.k === "f" && typeof v.x === "number" && typeof v.y === "number" && typeof v.c === "string" && hexRgb(v.c)) out.push({ k: "f", x: v.x, y: v.y, c: v.c });
    else if (v.k === "s" && typeof v.b === "string" && v.b in BRUSHES && typeof v.c === "string" && Array.isArray(v.p) && v.p.length >= 3 && v.p.length % 3 === 0 && v.p.every((n) => typeof n === "number" && Number.isFinite(n))) out.push({ k: "s", b: v.b as BrushId, c: v.c, p: v.p as number[] });
    else return null;
  }
  return out;
}

/* ---------- 밑그림(접시·밥공기·국그릇·컵·도시락) ---------- */

export type StampId = "plate" | "bowl" | "soup" | "cup" | "box";
export const STAMP_LABEL: Record<StampId, string> = { plate: "접시", bowl: "밥공기", soup: "국그릇", cup: "컵", box: "도시락" };

/** 손으로 그린 듯 살짝 떨리게 — 같은 씨앗이면 늘 같은 모양(되돌리기 후 다시 그려도 같다). */
function wobble(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 2.4;
}

function ellipse(cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = Math.PI * 2, seed = 3): number[] {
  const j = wobble(seed);
  const n = Math.max(16, Math.round((Math.abs(a1 - a0) * Math.max(rx, ry)) / 14));
  const out: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push(cx + Math.cos(a) * rx + j(), cy + Math.sin(a) * ry + j());
  }
  return out;
}

function polyline(pts: Array<[number, number]>, seed = 5): number[] {
  const j = wobble(seed);
  const out: number[] = [];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i - 1], [c, d] = pts[i];
    const n = Math.max(2, Math.round(Math.hypot(c - a, d - b) / 14));
    for (let t = 0; t <= n; t++) out.push(a + ((c - a) * t) / n + j(), b + ((d - b) * t) / n + j());
  }
  return out;
}

/** [x,y,x,y…] → 연필 획. */
export function outline(xy: number[], brush: BrushId = "pencil", color = OUTLINE_INK, width = 4.5): StrokeCmd {
  const p: number[] = [];
  for (let i = 0; i + 1 < xy.length; i += 2) p.push(round1(xy[i]), round1(xy[i + 1]), width);
  return { k: "s", b: brush, c: color, p };
}

export function stamp(id: StampId): StrokeCmd[] {
  switch (id) {
    case "plate":
      return [outline(ellipse(600, 380, 420, 280)), outline(ellipse(600, 380, 310, 195, 0, Math.PI * 2, 8))];
    case "bowl":
      return [outline(ellipse(600, 300, 250, 62)), outline(ellipse(600, 300, 250, 290, 0, Math.PI, 4)), outline(ellipse(600, 598, 95, 26, 0, Math.PI, 6))];
    case "soup":
      return [outline(ellipse(600, 320, 310, 72)), outline(ellipse(600, 320, 310, 230, 0, Math.PI, 4)), outline(ellipse(600, 560, 110, 26, 0, Math.PI, 6))];
    case "cup":
      return [outline(ellipse(600, 170, 105, 24)), outline(polyline([[495, 170], [520, 640], [680, 640], [705, 170]])), outline(ellipse(712, 390, 62, 110, -Math.PI / 2, Math.PI / 2, 7))];
    case "box":
      return [
        outline(polyline([[200, 140], [1000, 140], [1000, 650], [200, 650], [200, 140]])),
        outline(polyline([[600, 140], [600, 400]], 6)),
        outline(polyline([[200, 400], [1000, 400]], 7)),
        outline(polyline([[470, 400], [470, 650]], 8)),
        outline(polyline([[735, 400], [735, 650]], 9)),
      ];
  }
}

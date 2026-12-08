/**
 * 그림일기 그림판 엔진(브라우저 전용) — 캔버스 다섯 장을 겹쳐 그린다. 2026-12-08.
 *
 *   종이(결) → 색칠 층 → 색칠 미리보기 → 선 층 → 선 미리보기
 *
 * - 연필·붓펜은 선 층, 크레용·마커·채우기는 그 아래 색칠 층: 아무리 칠해도 선이 덮이지 않는다.
 * - 크레용·연필은 **종이에 고정된 결 무늬**로 비워진다(destination-in). 겹쳐 칠해도 같은 자리가
 *   비어서 진짜 크레용처럼 보인다.
 * - 긋는 동안은 미리보기 캔버스에 획 전체를 다시 그리고(획 안 겹침이 진해지지 않게), 손을 떼면
 *   층에 한 번 합친다. 지우개만 바로 층을 지운다.
 * - 되돌리기는 명령 목록을 처음부터 다시 그린다. 순수 계산은 `logic.ts`.
 */
import {
  BRUSHES,
  DRAW_H as H,
  DRAW_W as W,
  PAPER,
  floodFillMask,
  hexRgb,
  type DrawCmd,
  type StrokeCmd,
} from "@/features/diet/drawing/logic";

type Layers = { color: CanvasRenderingContext2D; line: CanvasRenderingContext2D };
type Box = [number, number, number, number];

function canvas(w = W, h = H): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function ctx2d(c: HTMLCanvasElement, read = false): CanvasRenderingContext2D {
  const g = c.getContext("2d", read ? { willReadFrequently: true } : undefined);
  if (!g) throw new Error("이 기기에서는 그림판을 열 수 없어요.");
  return g;
}

/** 종이 결 — 낮은 해상도 잡음을 늘려서 알갱이를 만든다. 씨앗이 같으면 늘 같은 결. */
function grain(scale: number, lo: number, hi: number, seed: number): HTMLCanvasElement {
  const sw = Math.ceil(W / scale), sh = Math.ceil(H / scale);
  const small = canvas(sw, sh), g = ctx2d(small), d = g.createImageData(sw, sh);
  let s = seed;
  for (let i = 0; i < sw * sh; i++) {
    const v = (s = (s * 16807) % 2147483647) / 2147483647;
    d.data[i * 4 + 3] = v < lo ? 0 : v > hi ? 255 : Math.round(((v - lo) / (hi - lo)) * 255);
  }
  g.putImageData(d, 0, 0);
  const out = canvas(), o = ctx2d(out);
  o.imageSmoothingEnabled = true;
  o.drawImage(small, 0, 0, W, H);
  return out;
}

let grains: { coarse: HTMLCanvasElement; fine: HTMLCanvasElement; paper: HTMLCanvasElement; tex: Uint8ClampedArray } | null = null;
function getGrains() {
  if (!grains) {
    const coarse = grain(2.6, 0.2, 0.48, 11);
    grains = {
      coarse,
      fine: grain(1.1, 0.1, 0.7, 29),
      paper: grain(1.6, 0, 1, 7),
      tex: ctx2d(coarse, true).getImageData(0, 0, W, H).data,
    };
  }
  return grains;
}

/** 획 모양을 단색으로 — 점 사이를 중점 곡선으로 이어 매끈하게, 굵기는 구간마다. */
function shape(g: CanvasRenderingContext2D, cmd: StrokeCmd): void {
  const p = cmd.p, n = p.length / 3;
  g.fillStyle = g.strokeStyle = cmd.c;
  g.lineCap = "round";
  g.lineJoin = "round";
  if (n === 1) {
    g.beginPath();
    g.arc(p[0], p[1], p[2] / 2, 0, Math.PI * 2);
    g.fill();
    return;
  }
  let px = p[0], py = p[1];
  for (let i = 1; i < n; i++) {
    const x0 = p[i * 3 - 3], y0 = p[i * 3 - 2], mx = (x0 + p[i * 3]) / 2, my = (y0 + p[i * 3 + 1]) / 2;
    g.lineWidth = Math.max(0.6, (p[i * 3 - 1] + p[i * 3 + 2]) / 2);
    g.beginPath();
    g.moveTo(px, py);
    g.quadraticCurveTo(x0, y0, mx, my);
    g.stroke();
    px = mx;
    py = my;
  }
  g.lineWidth = Math.max(0.6, p[n * 3 - 1]);
  g.beginPath();
  g.moveTo(px, py);
  g.lineTo(p[n * 3 - 3], p[n * 3 - 2]);
  g.stroke();
}

function boxOf(cmd: StrokeCmd): Box {
  const p = cmd.p;
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity, w = 0;
  for (let i = 0; i < p.length; i += 3) {
    a = Math.min(a, p[i]); b = Math.min(b, p[i + 1]);
    c = Math.max(c, p[i]); d = Math.max(d, p[i + 1]);
    w = Math.max(w, p[i + 2]);
  }
  const m = w / 2 + 3;
  const x = Math.max(0, Math.floor(a - m)), y = Math.max(0, Math.floor(b - m));
  return [x, y, Math.max(1, Math.min(W, Math.ceil(c + m)) - x), Math.max(1, Math.min(H, Math.ceil(d + m)) - y)];
}

export class DrawingEngine {
  private paper: CanvasRenderingContext2D;
  readonly main: Layers;
  private liveColor: CanvasRenderingContext2D;
  private liveLine: CanvasRenderingContext2D;
  private tmp = canvas();
  private tx: CanvasRenderingContext2D;
  private msk = canvas();
  private mx: CanvasRenderingContext2D;

  constructor(c: { paper: HTMLCanvasElement; color: HTMLCanvasElement; liveColor: HTMLCanvasElement; line: HTMLCanvasElement; liveLine: HTMLCanvasElement }) {
    for (const el of Object.values(c)) { el.width = W; el.height = H; }
    this.paper = ctx2d(c.paper);
    this.main = { color: ctx2d(c.color, true), line: ctx2d(c.line, true) };
    this.liveColor = ctx2d(c.liveColor);
    this.liveLine = ctx2d(c.liveLine);
    this.tx = ctx2d(this.tmp);
    this.mx = ctx2d(this.msk);
    const gr = getGrains();
    this.paper.fillStyle = PAPER;
    this.paper.fillRect(0, 0, W, H);
    this.paper.globalAlpha = 0.05;
    this.paper.drawImage(gr.paper, 0, 0);
    this.paper.globalAlpha = 1;
  }

  /** 단색 획에 종이 결을 씌운 결과(msk 의 box 영역). */
  private masked(cmd: StrokeCmd, b: Box): HTMLCanvasElement {
    this.tx.clearRect(...b);
    shape(this.tx, cmd);
    this.mx.clearRect(...b);
    this.mx.drawImage(this.tmp, ...b, ...b);
    const kind = BRUSHES[cmd.b].grain;
    if (kind) {
      this.mx.globalCompositeOperation = "destination-in";
      this.mx.drawImage(getGrains()[kind], ...b, ...b);
      this.mx.globalCompositeOperation = "source-over";
    }
    return this.msk;
  }

  private erase(cmd: StrokeCmd, L: Layers): void {
    const b = boxOf(cmd);
    this.tx.clearRect(...b);
    shape(this.tx, { ...cmd, c: "#000" });
    for (const g of [L.color, L.line]) {
      g.globalCompositeOperation = "destination-out";
      g.drawImage(this.tmp, ...b, ...b);
      g.globalCompositeOperation = "source-over";
    }
  }

  private fill(cmd: Extract<DrawCmd, { k: "f" }>, L: Layers): void {
    const rgb = hexRgb(cmd.c);
    if (!rgb) return;
    const cd = L.color.getImageData(0, 0, W, H);
    const ld = L.line.getImageData(0, 0, W, H).data;
    const alpha = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) alpha[i] = ld[i * 4 + 3];
    const m = floodFillMask(cd.data, alpha, W, H, Math.round(cmd.x), Math.round(cmd.y));
    if (!m) return;
    const c = cd.data, tex = getGrains().tex;
    for (let i = 0; i < W * H; i++) {
      if (!m[i]) continue;
      const k = i * 4;
      c[k] = rgb[0]; c[k + 1] = rgb[1]; c[k + 2] = rgb[2];
      c[k + 3] = 215 + ((tex[k + 3] / 255) * 40) | 0;
    }
    L.color.putImageData(cd, 0, 0);
  }

  /** 명령 하나를 층에 그린다. */
  apply(cmd: DrawCmd, L: Layers = this.main): void {
    if (cmd.k === "f") return this.fill(cmd, L);
    if (cmd.k === "x") {
      L.color.clearRect(0, 0, W, H);
      L.line.clearRect(0, 0, W, H);
      return;
    }
    if (cmd.b === "eraser") return this.erase(cmd, L);
    const br = BRUSHES[cmd.b], b = boxOf(cmd), m = this.masked(cmd, b), g = br.layer === "line" ? L.line : L.color;
    g.globalAlpha = br.alpha;
    if (br.multiply) g.globalCompositeOperation = "multiply";
    g.drawImage(m, ...b, ...b);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
  }

  redraw(cmds: DrawCmd[]): void {
    this.main.color.clearRect(0, 0, W, H);
    this.main.line.clearRect(0, 0, W, H);
    for (const c of cmds) this.apply(c);
  }

  /** 긋는 중인 획 — 지우개는 새로 들어온 구간만 바로 지우고, 나머지는 미리보기에 다시 그린다. */
  live(cmd: StrokeCmd, fromIndex: number): { canvas: "color" | "line" | null; alpha: number; multiply: boolean } {
    const br = BRUSHES[cmd.b];
    if (cmd.b === "eraser") {
      const n = cmd.p.length / 3;
      if (n === 1 && fromIndex === 0) this.erase(cmd, this.main);
      for (let i = Math.max(1, fromIndex); i < n; i++) this.erase({ ...cmd, p: cmd.p.slice(i * 3 - 3, i * 3 + 3) }, this.main);
      return { canvas: null, alpha: 1, multiply: false };
    }
    const g = br.layer === "line" ? this.liveLine : this.liveColor;
    const b = boxOf(cmd);
    g.clearRect(0, 0, W, H);
    g.drawImage(this.masked(cmd, b), ...b, ...b);
    return { canvas: br.layer === "line" ? "line" : "color", alpha: br.alpha, multiply: !!br.multiply };
  }

  clearLive(): void {
    this.liveColor.clearRect(0, 0, W, H);
    this.liveLine.clearRect(0, 0, W, H);
  }

  /** 종이+색+선을 합친 그림. 잘라낼 영역(sx..)을 주면 그 부분만 cw×ch 로. */
  compose(cw = W, ch = H, sx = 0, sy = 0, sw = W, sh = H): HTMLCanvasElement {
    const out = canvas(cw, ch), g = ctx2d(out);
    g.fillStyle = PAPER;
    g.fillRect(0, 0, cw, ch);
    for (const c of [this.paper.canvas, this.main.color.canvas, this.main.line.canvas]) g.drawImage(c, sx, sy, sw, sh, 0, 0, cw, ch);
    return out;
  }

  /** 화면에 아무것도 안 그렸는지(종이만). */
  isBlank(): boolean {
    for (const g of [this.main.color, this.main.line]) {
      const d = g.getImageData(0, 0, W, H).data;
      for (let i = 3; i < d.length; i += 4 * 7) if (d[i] > 0) return false;
    }
    return true;
  }
}

/** 그림일기 한 장 — 날짜·날씨·끼니·그림·원고지 두 줄. */
export function renderDiaryPage(
  drawing: HTMLCanvasElement,
  info: { dateLabel: string; weather: string; meal: string; cells: string[] },
): HTMLCanvasElement {
  const PW = 1200, M = 40, IW = PW - M * 2, ih = Math.round((H * IW) / W), cell = IW / 20;
  const PH = M + 90 + 70 + ih + 24 + cell * 2 + M;
  const c = canvas(PW, PH), g = ctx2d(c);
  const font = "Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
  g.fillStyle = PAPER;
  g.fillRect(0, 0, PW, PH);
  g.strokeStyle = g.fillStyle = "#2a2620";
  g.lineWidth = 3;
  g.textBaseline = "middle";
  g.strokeRect(M, M, IW, 90);
  g.strokeRect(M, M + 90, IW, 70);
  g.font = `700 36px ${font}`;
  g.fillText(info.dateLabel, M + 24, M + 45);
  g.font = `600 32px ${font}`;
  g.textAlign = "right";
  g.fillText(`날씨: ${info.weather}`, M + IW - 24, M + 45);
  g.textAlign = "left";
  g.fillText(`끼니: ${info.meal}`, M + 24, M + 125);
  g.drawImage(drawing, M, M + 160, IW, ih);
  g.strokeRect(M, M + 160, IW, ih);
  const ty = M + 160 + ih + 24;
  g.strokeStyle = "#e8b4a2";
  g.lineWidth = 2;
  for (let r = 0; r < 2; r++) for (let k = 0; k < 20; k++) g.strokeRect(M + k * cell, ty + r * cell, cell, cell);
  g.strokeStyle = "#2a2620";
  g.lineWidth = 3;
  g.strokeRect(M, ty, IW, cell * 2);
  g.font = `500 36px ${font}`;
  g.textAlign = "center";
  info.cells.forEach((ch, k) => g.fillText(ch, M + ((k % 20) + 0.5) * cell, ty + (Math.floor(k / 20) + 0.5) * cell + 2));
  return c;
}

export function toBlob(c: HTMLCanvasElement, type: "image/png" | "image/jpeg" | "image/webp", quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error("그림을 저장하지 못했어요."))), type, quality),
  );
}

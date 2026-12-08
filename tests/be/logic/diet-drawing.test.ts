import { describe, expect, it } from "vitest";

import {
  BRUSHES,
  DRAW_H,
  DRAW_W,
  clampSize,
  diaryDateLabel,
  floodFillMask,
  grow,
  hexRgb,
  manuscriptCells,
  parseCommands,
  stamp,
  taperEnd,
  widthFactor,
  type StampId,
} from "@/features/diet/drawing/logic";

/** w×h 빈 색칠 층(투명). */
const blank = (w: number, h: number) => new Uint8ClampedArray(w * h * 4);
/** 사각 테두리 선(알파 255). */
function boxLine(w: number, h: number, x0: number, y0: number, x1: number, y1: number, gapEvery = 0) {
  const a = new Uint8Array(w * h);
  for (let x = x0; x <= x1; x++) for (const y of [y0, y1]) a[y * w + x] = gapEvery && x % gapEvery === 0 ? 0 : 255;
  for (let y = y0; y <= y1; y++) for (const x of [x0, x1]) a[y * w + x] = gapEvery && y % gapEvery === 0 ? 0 : 255;
  return a;
}
const count = (m: Uint8Array) => m.reduce((s, v) => s + v, 0);

describe("그림일기 — 선 안 채우기", () => {
  it("닫힌 칸 안을 누르면 칸 안만(선 밑으로 2px 파고들어) 칠한다", () => {
    const w = 40, h = 40;
    const m = floodFillMask(blank(w, h), boxLine(w, h, 10, 10, 30, 30), w, h, 20, 20)!;
    expect(m).not.toBeNull();
    expect(m[20 * w + 20]).toBe(1);
    expect(m[5 * w + 5]).toBe(0); // 바깥은 안 칠함
    expect(m[10 * w + 20]).toBe(1); // 선 밑까지 파고듦(흰 틈 방지)
    expect(m[8 * w + 20]).toBe(0); // 선 너머 바깥까지는 아님
    expect(count(m)).toBeLessThan(w * h / 2);
  });

  it("연필 결처럼 한 칸씩 빈 선도 벽으로 본다(시제품에서 종이 전체가 칠해지던 버그)", () => {
    const w = 40, h = 40;
    const m = floodFillMask(blank(w, h), boxLine(w, h, 10, 10, 30, 30, 4), w, h, 20, 20)!;
    expect(m[2 * w + 2]).toBe(0);
  });

  it("선 위를 누르면 아무것도 칠하지 않는다", () => {
    const w = 40, h = 40;
    expect(floodFillMask(blank(w, h), boxLine(w, h, 10, 10, 30, 30), w, h, 10, 20)).toBeNull();
    expect(floodFillMask(blank(w, h), new Uint8Array(w * h), w, h, -1, 3)).toBeNull();
  });

  it("이미 칠한 색 위를 누르면 같은 색으로 이어진 곳만 바꾼다", () => {
    const w = 20, h = 10;
    const c = blank(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < 10; x++) { const k = (y * w + x) * 4; c[k] = 200; c[k + 3] = 255; }
    const m = floodFillMask(c, new Uint8Array(w * h), w, h, 2, 2)!;
    expect(m[5 * w + 3]).toBe(1);
    expect(m[5 * w + 18]).toBe(0); // 투명한 오른쪽은 다른 칸
  });

  it("grow 는 상하좌우로 넓힌다", () => {
    const m = new Uint8Array(25);
    m[12] = 1;
    grow(m, 5, 5, 1);
    expect([7, 11, 13, 17].every((i) => m[i] === 1)).toBe(true);
    expect(m[6]).toBe(0);
  });
});

describe("그림일기 — 굵기", () => {
  it("펜은 누르는 힘, 손가락은 빠르기로 굵기가 변한다", () => {
    const pencil = BRUSHES.pencil;
    expect(widthFactor(pencil, { pen: true, pressure: 1, speed: 0, index: 9 })).toBeCloseTo(1);
    expect(widthFactor(pencil, { pen: true, pressure: 0.1, speed: 0, index: 9 })).toBeLessThan(0.7);
    expect(widthFactor(pencil, { pen: false, pressure: 0.5, speed: 0, index: 9 })).toBe(1);
    expect(widthFactor(pencil, { pen: false, pressure: 0.5, speed: 20, index: 9 })).toBe(pencil.min);
  });

  it("붓펜은 시작과 끝이 가늘다, 마커는 늘 같은 굵기", () => {
    const brush = BRUSHES.brush;
    expect(widthFactor(brush, { pen: false, pressure: 0, speed: 0, index: 0 })).toBeLessThan(0.4);
    const p = [0, 0, 10, 1, 0, 10, 2, 0, 10, 3, 0, 10];
    taperEnd(p);
    expect(p[11]).toBeLessThan(p[8]);
    expect(widthFactor(BRUSHES.marker, { pen: false, pressure: 0, speed: 50, index: 0 })).toBe(1);
  });

  it("굵기는 2~60", () => {
    expect(clampSize(0)).toBe(2);
    expect(clampSize(99)).toBe(60);
    expect(clampSize(12.4)).toBe(12);
  });
});

describe("그림일기 — 기록·글", () => {
  it("임시 저장은 맞는 모양만 받는다", () => {
    expect(parseCommands([{ k: "s", b: "crayon", c: "#ff0000", p: [1, 2, 3] }, { k: "f", x: 1, y: 2, c: "#00ff00" }, { k: "x" }])).toHaveLength(3);
    expect(parseCommands([{ k: "s", b: "laser", c: "#ff0000", p: [1, 2, 3] }])).toBeNull();
    expect(parseCommands([{ k: "s", b: "pencil", c: "#ff0000", p: [1, 2] }])).toBeNull();
    expect(parseCommands([{ k: "f", x: 1, y: 2, c: "red" }])).toBeNull();
    expect(parseCommands("nope")).toBeNull();
  });

  it("밑그림은 그림 크기 안의 연필 획이다", () => {
    for (const id of ["plate", "bowl", "soup", "cup", "box"] as StampId[]) {
      const cmds = stamp(id);
      expect(cmds.length).toBeGreaterThan(0);
      for (const c of cmds) {
        expect(c.b).toBe("pencil");
        expect(c.p.length % 3).toBe(0);
        for (let i = 0; i < c.p.length; i += 3) {
          expect(c.p[i]).toBeGreaterThanOrEqual(0);
          expect(c.p[i]).toBeLessThanOrEqual(DRAW_W);
          expect(c.p[i + 1]).toBeGreaterThanOrEqual(0);
          expect(c.p[i + 1]).toBeLessThanOrEqual(DRAW_H);
        }
      }
      expect(stamp(id)).toEqual(cmds); // 늘 같은 모양(되돌리기 후 다시 그려도 같다)
    }
  });

  it("원고지 칸·날짜·색", () => {
    expect(manuscriptCells("오늘\n점심")).toEqual([..."오늘 점심"]);
    expect(manuscriptCells("가".repeat(50))).toHaveLength(40);
    expect(diaryDateLabel("2026-12-08")).toBe("2026년 12월 8일 화요일");
    expect(hexRgb("#087f5b")).toEqual([8, 127, 91]);
    expect(hexRgb("green")).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import {
  feedGait,
  gaitSnapshot,
  initialGait,
  observeGait,
  type GaitPoint,
  type GaitState,
} from "@/features/workout-timer/indoor-gait";

function poseAt(t: number, spm: number, scale = 1, kind = "walk"): GaitPoint[] {
  const points = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.2,
    visibility: 0.99,
  }));
  const swing =
    kind === "still" || kind === "nod" || kind === "bounce"
      ? 0
      : 0.045 * Math.sin((Math.PI * spm * t) / 60_000);
  const bounce = kind === "bounce" ? 0.04 * Math.sin(t / 90) : 0;
  for (const [left, right, y] of [
    [11, 12, 0.25],
    [23, 24, 0.5],
    [25, 26, 0.7],
    [27, 28, 0.9],
  ]) {
    points[left] = {
      x: 0.4,
      y: y + bounce - (left >= 25 ? swing : 0),
      visibility: 0.99,
    };
    points[right] = {
      x: 0.6,
      y: y + bounce + (left >= 25 ? swing : 0),
      visibility: 0.99,
    };
  }
  if (kind === "nod") points[0].y += 0.1 * Math.sin(t / 120);
  return points.map((p) => ({
    ...p,
    x: 0.5 + (p.x - 0.5) * scale,
    y: 0.5 + (p.y - 0.5) * scale,
  }));
}

function trace(
  spm: number,
  frameMs: number,
  scale = 1,
  kind = "walk",
  seconds = 30
) {
  let s = initialGait();
  for (let t = 0; t < seconds * 1000; t += frameMs)
    s = feedGait(s, t, observeGait(poseAt(t, spm, scale, kind)));
  return s;
}

describe("실내 보행 — 전신 교대 움직임", () => {
  for (const spm of [60, 80, 110, 168, 210]) {
    for (const frameMs of [40, 100]) {
      it(`${spm}걸음/분, ${frameMs}ms: 걷기·뛰기 누적`, () => {
        const result = gaitSnapshot(trace(spm, frameMs), 30_000);
        expect(result.steps).toBeGreaterThanOrEqual(spm / 2 - 3);
        expect(result.steps).toBeLessThanOrEqual(spm / 2 + 2);
        expect(result.seconds).toBeGreaterThan(27);
        expect(result.seconds).toBeLessThanOrEqual(30);
        expect(result.movement).toBe(spm >= 140 ? "running" : "walking");
      });
    }
  }
  it("멀리 서도 몸통 크기로 보정", () => {
    expect(gaitSnapshot(trace(100, 50, 0.5), 30_000).steps).toBe(
      gaitSnapshot(trace(100, 50), 30_000).steps
    );
  });
  for (const kind of ["still", "nod", "bounce"]) {
    it(`${kind}: 정지·고개 흔들기·양발 동시 뜀은 걸음 아님`, () => {
      expect(gaitSnapshot(trace(168, 50, 1, kind), 30_000).steps).toBe(0);
    });
  }
  it("정지 시 시간·걸음 고정, 인식 만료, 다시 걷기", () => {
    let s = trace(100, 50);
    const before = gaitSnapshot(s, 30_000);
    for (let t = 30_000; t < 35_000; t += 50)
      s = feedGait(s, t, observeGait(poseAt(t, 0, 1, "still")));
    const paused = gaitSnapshot(s, 35_000);
    expect(paused.steps).toBe(before.steps);
    expect(paused.seconds).toBe(before.seconds);
    expect(paused.movement).toBe("stopped");
    for (let t = 35_000; t < 45_000; t += 50)
      s = feedGait(s, t, observeGait(poseAt(t, 100)));
    const resumed = gaitSnapshot(s, 45_000);
    expect(resumed.seconds - before.seconds).toBeGreaterThan(7);
    expect(resumed.seconds - before.seconds).toBeLessThan(10);
    expect(gaitSnapshot(s, 60_000).active).toBe(false);
  });
  it("발목이 가려지면 상체 모드, 어깨가 프레임 밖·몸 미검출을 구분하고 공백을 누적하지 않음", () => {
    const pose = poseAt(0, 100);
    pose[27].visibility = 0.2;
    expect(observeGait(pose)).toMatchObject({ quality: "ready", mode: "upper" });
    pose[27].y = 1.1;
    expect(observeGait(pose)).toMatchObject({ quality: "ready", mode: "upper" });
    pose[11].y = -0.1;
    expect(observeGait(pose).quality).toBe("out-of-frame");
    const hidden = poseAt(0, 100);
    hidden[11].visibility = 0.2;
    expect(observeGait(hidden).quality).toBe("uncertain");
    expect(observeGait(undefined).quality).toBe("no-body");
    expect(observeGait(poseAt(0, 100)).mode).toBe("legs");
    let s = trace(100, 50);
    const before = gaitSnapshot(s, 30_000);
    s = feedGait(s, 30_000, observeGait(undefined));
    s = feedGait(s, 35_000, observeGait(poseAt(35_000, 100)));
    expect(gaitSnapshot(s, 35_000).seconds).toBe(before.seconds);
    expect(gaitSnapshot(s, 35_000).steps).toBe(before.steps);
  });
  it("중복·역순·잘못된 타임스탬프는 무시", () => {
    const s = trace(100, 50);
    for (const t of [s.sampleAt!, s.sampleAt! - 1, NaN])
      expect(feedGait(s, t, observeGait(poseAt(t, 100)))).toBe(s);
  });
  it("낮은 신뢰도·작은 잡음은 계수하지 않음", () => {
    let s: GaitState = initialGait();
    for (let t = 0; t < 30_000; t += 50)
      s = feedGait(s, t, { quality: "ready", signal: 0.03 * Math.sin(t / 70) });
    expect(s.steps).toBe(0);
  });
});

/** 런닝머신 계기판에 다리가 가려진 상체 — 걸음마다 어깨가 한 번 오르내린다(진폭 cm, 어깨 너비 약 38cm 기준). */
function upperAt(t: number, spm: number, kind = "walk", scale = 1): GaitPoint[] {
  const points = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.1 }));
  const width = 0.24 * scale;
  const ampCm = kind === "run" ? 4 : kind === "walk" ? 2 : 0;
  const bob = (ampCm / 38) * width * Math.sin((2 * Math.PI * spm * t) / 60_000);
  // 천천히 몸을 숙이거나 앞뒤로 움직이는 것(걸음 아님)
  const drift = kind === "lean" ? 0.08 * width * Math.sin(t / 2500) : 0;
  const jitter = kind === "still" ? 0.004 * Math.sin(t * 1.7) + 0.003 * Math.sin(t * 0.9) : 0;
  points[11] = { x: 0.5 - width / 2, y: 0.4 + bob + drift + jitter, visibility: 0.99 };
  points[12] = { x: 0.5 + width / 2, y: 0.4 + bob + drift - jitter, visibility: 0.99 };
  points[0] = { x: 0.5, y: 0.25 + bob, visibility: 0.99 };
  return points;
}
function upperTrace(spm: number, frameMs: number, kind = "walk", scale = 1, seconds = 30) {
  let s = initialGait();
  for (let t = 0; t < seconds * 1000; t += frameMs)
    s = feedGait(s, t, observeGait(upperAt(t, spm, kind, scale)));
  return s;
}

describe("실내 보행 — 상체 흔들림 (런닝머신, 다리가 가려질 때)", () => {
  for (const [spm, kind] of [[70, "walk"], [110, "walk"], [165, "run"], [185, "run"]] as const) {
    for (const frameMs of [50, 100]) {
      it(`${kind} ${spm}걸음/분, ${frameMs}ms: 시간이 쌓이고 걸음은 한 번씩만`, () => {
        const result = gaitSnapshot(upperTrace(spm, frameMs, kind), 30_000);
        expect(observeGait(upperAt(0, spm, kind)).mode).toBe("upper");
        expect(result.seconds).toBeGreaterThan(26);
        expect(result.seconds).toBeLessThanOrEqual(30);
        expect(result.steps).toBeGreaterThanOrEqual(spm / 2 - 4);
        expect(result.steps).toBeLessThanOrEqual(spm / 2 + 2);
      });
    }
  }
  it("멀리 서도 어깨 너비로 보정", () => {
    const near = gaitSnapshot(upperTrace(110, 50), 30_000);
    const far = gaitSnapshot(upperTrace(110, 50, "walk", 0.5), 30_000);
    expect(Math.abs(far.steps - near.steps)).toBeLessThanOrEqual(1);
  });
  for (const kind of ["still", "lean"]) {
    it(`${kind}: 가만히 서 있거나 천천히 숙이는 건 걸음 아님`, () => {
      const result = gaitSnapshot(upperTrace(0, 50, kind), 30_000);
      expect(result.steps).toBe(0);
      expect(result.seconds).toBe(0);
    });
  }
  it("걷다 멈추면 시간이 멈춘다", () => {
    let s = upperTrace(110, 50);
    const before = gaitSnapshot(s, 30_000);
    for (let t = 30_000; t < 36_000; t += 50)
      s = feedGait(s, t, observeGait(upperAt(t, 0, "still")));
    const after = gaitSnapshot(s, 36_000);
    expect(after.seconds).toBe(before.seconds);
    expect(after.active).toBe(false);
  });
});

describe("상체 모드 — 인식 좌표 떨림", () => {
  function noisy(amp: number, spm: number, kind: string) {
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    let s = initialGait();
    for (let t = 0; t < 30_000; t += 50) {
      const pose = upperAt(t, spm, kind);
      pose[11] = { ...pose[11], y: pose[11].y + amp * rand() };
      pose[12] = { ...pose[12], y: pose[12].y + amp * rand() };
      s = feedGait(s, t, observeGait(pose));
    }
    return gaitSnapshot(s, 30_000);
  }
  it("가만히 서 있을 때 좌표가 떨려도(±0.006) 걸음 아님", () => {
    expect(noisy(0.006, 0, "still").seconds).toBe(0);
  });
  it("걸을 때 좌표가 떨려도 시간은 대부분 쌓인다", () => {
    expect(noisy(0.004, 110, "walk").seconds).toBeGreaterThan(22);
  });
});

import { describe, expect, it } from "vitest";
import {
  feedGait,
  frameView,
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
  it("발목이 가려짐·프레임 밖·몸 미검출을 구분하고 공백을 누적하지 않음", () => {
    const pose = poseAt(0, 100);
    pose[27].visibility = 0.2;
    expect(observeGait(pose).quality).toBe("uncertain");
    pose[27].y = 1.1;
    expect(observeGait(pose).quality).toBe("out-of-frame");
    expect(observeGait(undefined).quality).toBe("no-body");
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

describe("frameView — 위치 맞추기 안내", () => {
  const body = (legs: number) => {
    const p = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.1 }));
    p[11] = { x: 0.4, y: 0.3, visibility: 0.99 };
    p[12] = { x: 0.6, y: 0.3, visibility: 0.99 };
    for (const i of [23, 24, 25, 26, 27, 28]) p[i] = { x: i % 2 ? 0.45 : 0.55, y: 0.6 + (i - 23) * 0.05, visibility: legs };
    return p;
  };
  it("어깨와 골반·무릎·발목이 다 보이면 full", () => expect(frameView(body(0.99))).toBe("full"));
  it("어깨만 보이고 다리가 가려지면 upper (런닝머신 계기판)", () => expect(frameView(body(0.1))).toBe("upper"));
  it("어깨가 안 보이면 none", () => expect(frameView(undefined)).toBe("none"));
});

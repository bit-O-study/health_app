import { describe, expect, it } from "vitest";

import {
  approxMetersFromSteps,
  cadenceDetect,
  feedRunDetect,
  initialRunDetect,
  isRunningDetect,
  normalizedNose,
  runSecondsDetect,
} from "@/features/workout-timer/indoor-run-detect";
import { accrueRunSeconds, isRunningNow } from "@/features/workout-timer/indoor-run-progress";
import { runIntensityFromBounce } from "@/features/running/controls";

/**
 * 가짜 움직임 기록으로 '스톱워치와 차이 없는지' 시험한다(2026-12-17, 보고서 03장).
 * 카메라는 초당 20장(50ms). 얼굴 크기(faceH, 화면 대비)는 카메라 거리 — 멀면 0.12, 가까우면 0.35.
 * 코끝 높이 = 0.45 + 흔들림. 흔들림 크기는 '얼굴 크기 대비'로 주고 화면 좌표로 바꾼다(실제 카메라처럼).
 */
type Part =
  | { kind: "run"; sec: number; spm: number; amp: number }
  | { kind: "still"; sec: number }
  | { kind: "walk"; sec: number; spm: number; amp: number }
  | { kind: "talk"; sec: number }
  | { kind: "nod"; sec: number }
  | { kind: "away"; sec: number };

type Frame = { t: number; noseY: number | null; faceH: number };

let seed = 7;
function rand() {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
}

function trace(parts: Part[], faceH = 0.22): Frame[] {
  const frames: Frame[] = [];
  let t = 0;
  let phase = 0;
  for (const p of parts) {
    const n = Math.round((p.sec * 1000) / 50);
    for (let i = 0; i < n; i++, t += 50) {
      const noise = (rand() - 0.5) * 0.02 * faceH;
      let off = 0;
      if (p.kind === "run" || p.kind === "walk") {
        phase += (2 * Math.PI * (p.spm / 60) * 50) / 1000;
        off = (p.amp / 2) * Math.sin(phase) * faceH;
      } else if (p.kind === "talk") {
        off = 0.025 * Math.sin(t / 90) * faceH + (rand() - 0.5) * 0.03 * faceH;
      } else if (p.kind === "nod") {
        off = 0.15 * Math.sin((2 * Math.PI * t) / 1000) * faceH;
      }
      frames.push({ t, noseY: p.kind === "away" ? null : 0.45 + off + noise, faceH });
    }
  }
  return frames;
}

function truthSec(parts: Part[]) {
  return parts.filter((p) => p.kind === "run").reduce((a, p) => a + p.sec, 0);
}
function truthSteps(parts: Part[]) {
  return parts
    .filter((p): p is Extract<Part, { kind: "run" }> => p.kind === "run")
    .reduce((a, p) => a + (p.sec * p.spm) / 60, 0);
}

/** 새 판정기 — 화면과 같은 순서로 장면을 넣는다. */
function measureNew(frames: Frame[]) {
  let s = initialRunDetect();
  for (const f of frames) {
    const nose = f.noseY == null ? null : f.noseY / f.faceH;
    s = feedRunDetect(s, f.t, nose);
  }
  const end = (frames.at(-1)?.t ?? 0) + 3000;
  s = feedRunDetect(s, end, null);
  return { sec: runSecondsDetect(s, end), steps: s.steps };
}

/** 예전 판정(흔들림 크기, 0.5초마다) — 고치기 전·후 비교용. */
function measureOld(frames: Frame[]) {
  const ys: number[] = [];
  let intensity = 0;
  let lastFace = 0;
  let runSec = 0;
  let lastTick = 0;
  for (const f of frames) {
    if (f.noseY != null) {
      lastFace = f.t;
      ys.push(f.noseY);
      if (ys.length > 18) ys.shift();
      intensity = runIntensityFromBounce(ys);
    } else {
      intensity = 0;
      ys.length = 0;
    }
    if (f.t - lastTick >= 500) {
      runSec = accrueRunSeconds(runSec, isRunningNow(intensity, lastFace || -1e9, f.t), f.t - lastTick);
      lastTick = f.t;
    }
  }
  return { sec: runSec };
}

const RUN = (sec: number, spm = 168, amp = 0.28): Part => ({ kind: "run", sec, spm, amp });

const SCENARIOS: { name: string; parts: Part[]; faceH?: number }[] = [
  { name: "꾸준히 제자리 뛰기 3분", parts: [RUN(180)] },
  { name: "멀리 서서 뛰기(2.5m)", parts: [RUN(120)], faceH: 0.12 },
  { name: "가까이 서서 뛰기(1m)", parts: [RUN(120)], faceH: 0.35 },
  { name: "아주 멀리 서서 뛰기(3.5m)", parts: [RUN(120)], faceH: 0.08 },
  { name: "뛰다 쉬다 반복", parts: [RUN(20), { kind: "still", sec: 10 }, RUN(20), { kind: "still", sec: 10 }, RUN(20), { kind: "still", sec: 10 }, RUN(20)] },
  { name: "화면 밖에 나갔다 오기", parts: [RUN(30), { kind: "away", sec: 5 }, RUN(30)] },
  { name: "느린 조깅", parts: [RUN(90, 132, 0.2)] },
  { name: "빠른 전력", parts: [RUN(60, 204, 0.38)] },
];

describe("운동 모드 실내 런닝 — 스톱워치와 차이 없게", () => {
  for (const sc of SCENARIOS) {
    it(`${sc.name}: 시간 오차 ±3%, 걸음 ±5%`, () => {
      seed = 7;
      const frames = trace(sc.parts, sc.faceH);
      const truth = truthSec(sc.parts);
      const got = measureNew(frames);
      expect(Math.abs(got.sec - truth) / truth, `${got.sec.toFixed(1)}초 / 실제 ${truth}초`).toBeLessThanOrEqual(0.03);
      const steps = truthSteps(sc.parts);
      expect(Math.abs(got.steps - steps) / steps, `${got.steps}걸음 / 실제 ${steps.toFixed(0)}`).toBeLessThanOrEqual(0.05);
    });
  }

  it("걷기·가만히 말하기·고개 끄덕이기·가만히 서 있기는 0초", () => {
    for (const parts of [
      [{ kind: "walk", sec: 60, spm: 100, amp: 0.07 }],
      [{ kind: "talk", sec: 60 }],
      [{ kind: "nod", sec: 60 }],
      [{ kind: "still", sec: 60 }],
    ] as Part[][]) {
      seed = 11;
      expect(measureNew(trace(parts)).sec, parts[0].kind).toBe(0);
    }
  });

  it("예전 판정은 멀리 서면 덜 차고, 말하기에도 시간이 찼다(고친 이유)", () => {
    seed = 7;
    const far = measureOld(trace([RUN(120)], 0.08)).sec;
    seed = 7;
    const near = measureOld(trace([RUN(120)], 0.35)).sec;
    seed = 7;
    const nodNear = measureOld(trace([{ kind: "nod", sec: 60 }], 0.35)).sec;
    // 같은 2분을 뛰었는데 거리에 따라 결과가 크게 다르고, 끄덕이기에도 시간이 찬다.
    expect(Math.abs(near - far)).toBeGreaterThan(10);
    expect(nodNear).toBeGreaterThan(10);
  });

  it("달리는 중 표시·분당 걸음 — 뛰는 동안 '달리는 중', 1.5초 넘게 멈추면 꺼진다", () => {
    seed = 3;
    let s = initialRunDetect();
    for (const f of trace([RUN(10, 168)])) s = feedRunDetect(s, f.t, f.noseY == null ? null : f.noseY / f.faceH);
    const t = 10_000;
    expect(isRunningDetect(s, t)).toBe(true);
    expect(Math.abs(cadenceDetect(s, t) - 168)).toBeLessThanOrEqual(6);
    expect(isRunningDetect(s, t + 2_000)).toBe(false);
    // 멈춘 뒤에도 숫자가 뒤로 가지 않는다.
    expect(runSecondsDetect(s, t + 2_000)).toBeGreaterThanOrEqual(runSecondsDetect(s, t) - 0.01);
  });

  it("얼굴 크기 계산 — 너무 작거나 없으면 null", () => {
    expect(normalizedNose({ y: 0.5 }, { y: 0.4 }, { y: 0.6 })).toBeCloseTo(2.5);
    expect(normalizedNose({ y: 0.5 }, { y: 0.5 }, { y: 0.51 })).toBeNull();
    expect(normalizedNose(undefined, { y: 0.4 }, { y: 0.6 })).toBeNull();
  });

  it("걸음 환산 거리 — 키 170cm 1,000걸음 ≈ 850m, 키 없으면 170cm 로", () => {
    expect(approxMetersFromSteps(1000, 170)).toBe(850);
    expect(approxMetersFromSteps(1000, null)).toBe(850);
    expect(approxMetersFromSteps(-5, 170)).toBe(0);
  });
});

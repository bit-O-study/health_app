import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BRIDGE_MAX_MS, addPoint, bridgeTrack, emptyTrack, haversineMeters, type GeoPoint } from "@/features/running/geo";
import { GPS_FILTER, emptyGpsFilter, filterFix } from "@/features/running/gps-filter";
import { GPS_LOG_MAX, gpsLogFile, parseGpsLogFile, pushGpsLog, syncGpsLogSwitch, type GpsLogFix } from "@/features/running/gps-log";
import { SCENARIOS, score, simulate } from "./helpers/gps-sim";

const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
// 북쪽으로 m 미터 — 위도 1도 ≈ 111,320m.
const at = (northM: number, t: number, acc = 5): GeoPoint => ({ lat: 37.5 + northM / 111_320, lng: 127, t, acc });

describe("GPS 거르기 — 출발점", () => {
  it("정확도 15m 넘는 첫 좌표로는 출발하지 않고 기다린다", () => {
    const r = filterFix(emptyGpsFilter(), at(0, 0, 40));
    expect(r.reason).toBe("warming");
    expect(r.point).toBeNull();
    const r2 = filterFix(r.state, at(0, 1000, 8));
    expect(r2.reason).toBe("start");
    expect(r2.point).not.toBeNull();
  });

  it("20초를 기다려도 정확한 게 안 오면, 그동안 가장 정확했던(20m 이하) 곳에서 출발", () => {
    let s = emptyGpsFilter();
    s = filterFix(s, at(0, 0, 19)).state;
    s = filterFix(s, at(30, 5000, 17)).state;
    const r = filterFix(s, at(60, GPS_FILTER.START_WAIT_MS, 50));
    expect(r.reason).toBe("start");
    expect(r.point!.lat).toBeCloseTo(at(30, 0).lat, 6);
  });
});

describe("GPS 거르기 — 튄 점·흐린 좌표", () => {
  function started() {
    return filterFix(emptyGpsFilter(), at(0, 0, 5)).state;
  }

  it("정확도 20m 넘는 좌표는 쓰지 않는다", () => {
    expect(filterFix(started(), at(3, 1000, 25)).reason).toBe("inaccurate");
  });

  it("사람이 못 가는 거리로 옮겨 간 좌표(빌딩 반사)는 버린다", () => {
    const r = filterFix(started(), at(80, 1000, 8));
    expect(r.reason).toBe("jump");
    expect(r.point).toBeNull();
  });

  it("같은 쪽에서 6초 넘게 계속 오면 진짜 이동으로 보고 선을 끊고 옮긴다", () => {
    let s = started();
    const reasons: string[] = [];
    for (let i = 1; i <= 7; i++) {
      const r = filterFix(s, at(200 + i * 3, i * 1000, 6));
      s = r.state;
      reasons.push(r.reason);
      if (r.reason === "relocated") expect(r.point!.breakBefore).toBe(true);
    }
    expect(reasons.slice(0, 3)).toEqual(["jump", "jump", "jump"]);
    expect(reasons).toContain("relocated");
  });

  it("시간이 거꾸로 온 좌표는 버린다", () => {
    const s = filterFix(started(), at(3, 2000)).state;
    expect(filterFix(s, at(4, 1000)).reason).toBe("stale");
  });

  it("휴대폰이 멈춰 있다고(속도 0) 하면 떠도는 좌표에 거의 안 끌려간다", () => {
    const moving = filterFix(started(), at(6, 1000, 5), 3).point!;
    const still = filterFix(started(), at(6, 1000, 5), 0).point!;
    const base = at(0, 0);
    expect(haversineMeters(base, still)).toBeLessThan(haversineMeters(base, moving) / 3);
  });
});

describe("거리 — 버린 점은 선에도 안 들어가고, 끊긴 구간은 곧은 거리로 잇는다", () => {
  it("지터·점프는 선(points)에 넣지 않는다", () => {
    let t = addPoint(emptyTrack(), at(0, 0)).track;
    t = addPoint(t, at(0.5, 1000)).track; // 지터
    t = addPoint(t, at(500, 2000)).track; // 점프
    expect(t.points).toHaveLength(1);
  });

  it("터널 25초 — 달리기로 말이 되면 곧은 거리를 더하고 선은 끊는다", () => {
    let t = addPoint(emptyTrack(), at(0, 0)).track;
    t = bridgeTrack(t, at(75, 25_000));
    expect(Math.round(t.totalMeters)).toBe(75);
    expect(t.points.at(-1)!.breakBefore).toBe(true);
  });

  it("너무 오래 끊겼거나 달리기로 불가능한 속도면 거리 없이 옮긴다", () => {
    const t0 = addPoint(emptyTrack(), at(0, 0)).track;
    expect(bridgeTrack(t0, at(100, BRIDGE_MAX_MS + 1000)).totalMeters).toBe(0);
    expect(bridgeTrack(t0, at(500, 30_000)).totalMeters).toBe(0); // 16m/s
  });
});

describe("가짜 GPS 달리기 8가지 — 고치기 전보다 좋아야 하고, 한도 안이어야 한다", () => {
  it("같은 씨앗이면 같은 좌표(비교가 공정하다)", () => {
    expect(simulate("x", 9).fixes).toEqual(simulate("x", 9).fixes);
  });

  for (const run of SCENARIOS) {
    it(run.name, () => {
      const before = score(run, "before");
      const after = score(run, "after");
      // 거리 오차 ±5% 안(전에는 +9~48% 부풀었다).
      expect(Math.abs(after.distanceErrPct)).toBeLessThanOrEqual(5);
      expect(Math.abs(after.distanceErrPct)).toBeLessThan(Math.abs(before.distanceErrPct));
      // 선이 실제 길에서 벗어난 정도 — 평균·최대 둘 다 전보다 작거나 같다.
      expect(after.meanOffM).toBeLessThanOrEqual(before.meanOffM);
      expect(after.maxOffM).toBeLessThanOrEqual(before.maxOffM);
      expect(after.maxOffM).toBeLessThan(23);
      // 출발점 — 그 시각 실제 위치에서 6m 안.
      expect(after.startOffM).toBeLessThan(6);
    });
  }
});

describe("GPS 원본 기록", () => {
  const mem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  };

  it("?gpslog=1 로 켜면 계속 켜져 있고 ?gpslog=0 으로 끈다", () => {
    const st = mem();
    expect(syncGpsLogSwitch("", st)).toBe(false);
    expect(syncGpsLogSwitch("?gpslog=1", st)).toBe(true);
    expect(syncGpsLogSwitch("?day=1", st)).toBe(true);
    expect(syncGpsLogSwitch("?gpslog=0", st)).toBe(false);
  });

  it("2시간치를 넘으면 앞부분을 버리고, 파일은 다시 읽힌다", () => {
    let log: GpsLogFix[] = Array.from({ length: GPS_LOG_MAX }, (_, i) => ({ lat: 37.5, lng: 127, t: i, acc: 5, speedMps: 3 }));
    log = pushGpsLog(log, { lat: 37.5000001234, lng: 127, t: 99_999, acc: 5.55, speedMps: null });
    expect(log).toHaveLength(GPS_LOG_MAX);
    expect(log[0].t).toBe(1);
    expect(log.at(-1)).toEqual({ lat: 37.5000001, lng: 127, t: 99_999, acc: 5.6, speedMps: null });
    expect(parseGpsLogFile(gpsLogFile(log, 1))).toHaveLength(GPS_LOG_MAX);
    expect(parseGpsLogFile("{}")).toBeNull();
    expect(parseGpsLogFile("not json")).toBeNull();
  });
});

describe("화면 연결", () => {
  it("실외 런닝은 거른 좌표로 위치·선·거리를 쓰고, 끊긴 구간은 bridgeTrack 으로 잇는다", () => {
    const src = read("src/features/running/outdoor-run.tsx");
    expect(src).toContain("const filtered = filterFix(gpsFilterRef.current, raw, fix.speedMps);");
    expect(src).toContain('if (filtered.reason === "warming") {');
    expect(src).toContain("const p = filtered.point;");
    expect(src).toContain("trackRef.current = bridgeTrack(trackRef.current, p);");
    expect(src).toContain("gpsFilterRef.current = emptyGpsFilter();");
    expect(src).toContain('data-testid="gps-log-download"');
  });
});

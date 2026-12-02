import { describe, it, expect } from "vitest";
import { currentSpeedKmh, emptySpeed, updateSpeed, type SpeedFix } from "@/features/running/run-speed";
const fix = (t: number, meters: number, speedMps: number | null = 3): SpeedFix => ({ lat: 37 + meters / 111195, lng: 127, acc: 5, t, speedMps });
describe("outdoor speed quality", () => {
  it("rejects inaccurate fixes even when they advertise a running speed", () => {
    const r = updateSpeed(emptySpeed(), { ...fix(1000,0,10), acc: 100 }, 1000);
    expect(r.accepted).toBe(false); expect(currentSpeedKmh(r.state,1000)).toBe(0);
  });
  it("rejects delayed, future, nonfinite and backwards samples", () => {
    const s = updateSpeed(emptySpeed(),fix(10000,0),10000).state;
    for (const p of [fix(1000,1),fix(20000,1),fix(9999,1),{...fix(11000,1),lat:NaN}]) expect(updateSpeed(s,p,11000).accepted).toBe(false);
  });
  it("ignores a coordinate teleport despite a plausible sensor speed", () => {
    const s = updateSpeed(emptySpeed(),fix(1000,0),1000).state;
    expect(updateSpeed(s,fix(2000,200),2000).accepted).toBe(false);
  });
  it("uses the recent median to reject a single speed spike", () => {
    let s=emptySpeed();
    for (const [t,m,v] of [[1000,0,3],[2000,3,3],[3000,6,10]]) s=updateSpeed(s,fix(t,m,v),t).state;
    expect(currentSpeedKmh(s,3000)).toBeCloseTo(10.8);
  });
  it("expires the shown speed when no fresh fix arrives", () => {
    const s=updateSpeed(emptySpeed(),fix(1000,0),1000).state;
    expect(currentSpeedKmh(s,6001)).toBe(0);
  });
  it("a device stop clears old speed immediately", () => {
    const s=updateSpeed(emptySpeed(),fix(1000,0),1000).state;
    expect(updateSpeed(s,fix(2000,0,0),2000).state.mps).toBe(0);
  });
  it("derives speed when the device has none, but never bridges an outage", () => {
    let s=updateSpeed(emptySpeed(),fix(1000,0,null),1000).state;
    s=updateSpeed(s,fix(3000,6,null),3000).state;
    expect(s.mps).toBeGreaterThan(0);
    expect(updateSpeed(s,fix(20000,200,null),20000).state.mps).toBe(0);
  });
  it("invalid reported speed cannot yield infinity or extreme displayed speed", () => {
    const s=updateSpeed(emptySpeed(),fix(1000,0),1000).state;
    for(const v of [Infinity,NaN,100,-1]) expect(updateSpeed(s,fix(2000,3,v),2000).state.mps).toBeCloseTo(3,1);
  });
});

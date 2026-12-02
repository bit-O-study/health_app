import { it, expect } from "vitest";
import { mapPixel, nearbyPixel } from "@/features/running/live-map-geometry";
it("centers the position and maps north upwards",()=>{
 const p={lat:37.5,lng:127};expect(nearbyPixel(p,p,16)).toEqual({x:0,y:0});
 expect(nearbyPixel({lat:37.501,lng:127},p,16).y).toBeLessThan(0);
});
it("wraps the date line locally rather than across the entire world",()=>{
 expect(Math.abs(nearbyPixel({lat:0,lng:-179.999},{lat:0,lng:179.999},16).x)).toBeLessThan(100);
 expect(Number.isFinite(mapPixel({lat:90,lng:0},16).y)).toBe(true);
});

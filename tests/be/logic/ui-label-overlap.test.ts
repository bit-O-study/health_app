import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");

describe("그래프 숫자는 선과 겹치지 않는다", () => {
  it("추이 그래프의 마지막 값은 위쪽 자리에 둔다", () => {
    const chart = read("src/features/routine/components/line-chart.tsx");
    expect(chart).toContain("t: 24");
    expect(chart).toContain("y={12}");
  });
  it("체형 그래프는 최대·최소 값 자리를 비운다", () => {
    const chart = read("src/features/profile/components/body-chart.tsx");
    expect(chart).toContain("w-[calc(100%-3.5rem)]");
    expect(chart).toContain("mr-14");
  });
});

describe("운동 찾기 머리글", () => {
  it("하단 탭 화면이라 뒤로 줄 없이 로고 한 줄", () => {
    expect(read("src/app/exercises/page.tsx")).toContain('<PageHeader branded title="운동 종목" />');
  });
});

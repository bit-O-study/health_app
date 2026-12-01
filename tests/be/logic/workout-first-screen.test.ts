import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");

describe("운동 중 첫 화면에 무게·횟수가 보인다", () => {
  const guided = read("src/features/workout-timer/guided-workout.tsx");
  const at = (text: string) => {
    const index = guided.indexOf(text);
    expect(index, text).toBeGreaterThan(-1);
    return index;
  };

  it("영상은 화면 높이의 18% 까지", () => {
    expect(read("src/features/exercises/components/media-embed.tsx")).toContain('compact ? "min(18dvh, 9.5rem)"');
  });
  it("세트 편집은 무게 칸 위에서 열고 지난 기록은 무게 칸 아래에 둔다", () => {
    const weight = at('label="무게"');
    expect(at('data-testid="workout-history-open"')).toBeGreaterThan(weight);
    expect(at("<RemainingSetsEditor key=")).toBeLessThan(weight);
  });
});

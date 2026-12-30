import { afterEach, describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";

const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const KEY = "heltch.treadmill.companion";

function storage(initial: Record<string, string> = {}, blocked = false) {
  const data = new Map(Object.entries(initial));
  const guard = () => {
    if (blocked) throw new Error("blocked");
  };
  return {
    getItem: (k: string) => (guard(), data.get(k) ?? null),
    setItem: (k: string, v: string) => (guard(), void data.set(k, v)),
  };
}
async function load(s: ReturnType<typeof storage>) {
  vi.resetModules();
  vi.stubGlobal("localStorage", s);
  return import("@/features/workout-timer/companion");
}

describe("런닝머신 캐릭터 고르기", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("저장한 게 없거나 모르는 값이면 미나", async () => {
    expect((await load(storage())).readCompanion()).toBe("Mina");
    expect((await load(storage({ [KEY]: "Jun" }))).readCompanion()).toBe("Mina");
  });

  it("예전에 고른 친구(하루의 키는 Avatar)를 그대로 읽는다", async () => {
    expect((await load(storage({ [KEY]: "Avatar" }))).readCompanion()).toBe("Avatar");
  });

  it("고르면 저장되고 다시 읽힌다", async () => {
    const s = storage();
    const c = await load(s);
    expect(c.saveCompanion("Sera")).toBe(true);
    expect(s.getItem(KEY)).toBe("Sera");
    expect(c.readCompanion()).toBe("Sera");
  });

  it("저장소가 막히면 false 를 돌려주고 화면이 떠 있는 동안은 기억한다", async () => {
    const c = await load(storage({}, true));
    expect(c.readCompanion()).toBe("Mina");
    expect(c.saveCompanion("Avatar")).toBe(false);
    expect(c.readCompanion()).toBe("Avatar");
  });

  it("얼굴 사진이 모두 있다", async () => {
    const { COMPANIONS } = await load(storage());
    for (const c of COMPANIONS) expect(existsSync(`public${c.portrait}`)).toBe(true);
  });

  it("개인설정에 있고, 운동 화면과 같은 저장값을 쓴다 — 설정에 3D 를 끌어오지 않는다", () => {
    expect(read("src/app/settings/personal/page.tsx")).toContain("<CompanionPicker />");
    expect(read("src/features/workout-timer/indoor-run-panel.tsx")).toContain("useCompanion() ?? DEFAULT_COMPANION");
    for (const f of ["src/features/workout-timer/companion.ts", "src/features/profile/components/companion-picker.tsx"]) {
      expect(read(f)).not.toMatch(/from "(three|@react-three)|from ".*treadmill-scene-view"/);
    }
  });
});

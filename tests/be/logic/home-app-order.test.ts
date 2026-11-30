import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { moveApp, orderApps, readAppOrder, readHiddenApps } from "@/features/launcher/home-preferences";

const apps = ["workout", "diet", "calendar", "groups"].map((id) => ({ id }));
const ids = (list: { id: string }[]) => list.map((a) => a.id);

describe("홈 앱 순서", () => {
  it("저장한 적이 없으면 기본 순서", () => {
    expect(readAppOrder("")).toEqual([]);
    expect(readAppOrder('{"hidden":["diet"]}')).toEqual([]);
    expect(ids(orderApps(apps, []))).toEqual(ids(apps));
  });
  it("끌어 놓은 자리로 옮긴다(앞으로도 뒤로도)", () => {
    expect(moveApp(ids(apps), "calendar", "workout")).toEqual(["calendar", "workout", "diet", "groups"]);
    expect(moveApp(ids(apps), "workout", "calendar")).toEqual(["diet", "calendar", "workout", "groups"]);
    expect(moveApp(ids(apps), "workout", "workout")).toEqual(ids(apps));
    expect(moveApp(ids(apps), "none", "diet")).toEqual(ids(apps));
  });
  it("순서에 없는 새 앱은 뒤에 붙는다", () => {
    expect(ids(orderApps(apps, ["calendar", "workout"]))).toEqual(["calendar", "workout", "diet", "groups"]);
  });
  it("순서를 저장해도 숨긴 앱 설정은 그대로 읽힌다", () => {
    const stored = JSON.stringify({ hidden: ["diet"], order: ["groups"] });
    expect(readHiddenApps(stored)).toEqual(["diet"]);
    expect(readAppOrder(stored)).toEqual(["groups"]);
  });
});

describe("편집에서 드래그로 순서 변경", () => {
  const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");
  it("아이콘 위에 놓으면 순서, 하단바에 놓으면 지금처럼 배치", () => {
    const editor = read("src/features/launcher/home-dock-editor.tsx");
    expect(editor).toContain("[data-home-app]");
    expect(editor).toContain("onReorder(current.id, over)");
    expect(editor).toContain("place(current.id, target);");
    expect(read("src/features/launcher/components/app-grid.tsx")).toContain("data-home-app={app.id}");
  });
});

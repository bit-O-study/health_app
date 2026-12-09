import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { DRAWING_TTL_MS, drawingDisposition, getDrawing, isPng, putDrawing, safeDrawingName } from "@/features/diet/drawing/download-store";

// 앱(WebView)은 blob: 을 못 내려받는다 → 서버 메모리에 10분 맡겼다가 https 로 받는다(2026-12-09).
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);

describe("그림일기 앱 다운로드 보관", () => {
  it("PNG 만 받는다", () => {
    expect(isPng(png)).toBe(true);
    expect(isPng(new TextEncoder().encode("<html>hello</html>"))).toBe(false);
    expect(isPng(png.slice(0, 8))).toBe(false);
  });
  it("맡긴 본인만, 10분 안에만 받을 수 있다", () => {
    const now = 1_000_000;
    const t = putDrawing("u1", png, "그림일기-2026-12-08.png", now);
    expect(t).toMatch(/^[a-f0-9]{48}$/);
    expect(getDrawing(t, "u1", now + 1000)?.name).toBe("그림일기-2026-12-08.png");
    expect(getDrawing(t, "u1", now + 2000)).not.toBeNull(); // 다운로드 관리자 재시도 허용
    expect(getDrawing(t, "u2", now + 1000)).toBeNull();
    expect(getDrawing(t, "u1", now + DRAWING_TTL_MS + 1)).toBeNull();
    expect(getDrawing("nope", "u1", now)).toBeNull();
  });
  it("한 사람이 다시 누르면 앞의 것은 버린다", () => {
    const a = putDrawing("u3", png, "a.png", 5);
    const b = putDrawing("u3", png, "b.png", 6);
    expect(getDrawing(a, "u3", 7)).toBeNull();
    expect(getDrawing(b, "u3", 7)).not.toBeNull();
  });
  it("파일 이름은 정해진 모양만, 한글 이름은 filename* 로", () => {
    expect(safeDrawingName("식단그림-2026-12-08.png")).toBe("식단그림-2026-12-08.png");
    expect(safeDrawingName("../../evil.exe")).toBe("그림일기.png");
    expect(safeDrawingName(null)).toBe("그림일기.png");
    const d = drawingDisposition("그림일기-2026-12-08.png");
    expect(d).toContain('filename="drawing-diary-2026-12-08.png"');
    expect(d).toContain("filename*=UTF-8''" + encodeURIComponent("그림일기-2026-12-08.png"));
  });
  it("화면은 앱에서만 서버를 거치고, 브라우저는 blob 그대로 받는다", () => {
    const src = readFileSync("src/features/diet/components/drawing-diary.tsx", "utf8");
    expect(src).toContain("onClick={downloadInApp}");
    expect(src).toContain(String.raw`isNativeApp() || /\bwv\b/.test(navigator.userAgent)`);
    expect(src).toContain('fetch(`/api/diet/drawing-download?name=');
  });
});

describe("그림일기 다운로드 API", () => {
  it("로그인 없으면 401, PNG 아니면 400, 맡긴 뒤 첨부파일로 내려준다", async () => {
    const user = vi.fn();
    vi.doMock("@/lib/supabase/server", () => ({ getCurrentUser: user }));
    const { POST, GET } = await import("@/app/api/diet/drawing-download/route");
    const { NextRequest } = await import("next/server");
    const post = (body: Uint8Array) => new NextRequest("https://h.test/api/diet/drawing-download?name=" + encodeURIComponent("그림일기-2026-12-08.png"), { method: "POST", body: Buffer.from(body) });
    user.mockResolvedValue(null);
    expect((await POST(post(png))).status).toBe(401);
    user.mockResolvedValue({ id: "api-user" });
    expect((await POST(post(new TextEncoder().encode("not png!!")))).status).toBe(400);
    const res = await POST(post(png));
    const { url } = await res.json() as { url: string };
    expect(url).toMatch(/^\/api\/diet\/drawing-download\?t=[a-f0-9]{48}$/);
    const got = await GET(new NextRequest("https://h.test" + url));
    expect(got.status).toBe(200);
    expect(got.headers.get("content-type")).toBe("image/png");
    expect(got.headers.get("content-disposition")).toMatch(/^attachment;/);
    expect(new Uint8Array(await got.arrayBuffer())).toEqual(png);
    user.mockResolvedValue({ id: "someone-else" });
    expect((await GET(new NextRequest("https://h.test" + url))).status).toBe(404);
    user.mockResolvedValue(null);
    expect((await GET(new NextRequest("https://h.test" + url))).status).toBe(401);
  });
});

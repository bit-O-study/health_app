import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/supabase/server";
import { DRAWING_MAX_BYTES, drawingDisposition, getDrawing, isPng, putDrawing, safeDrawingName } from "@/features/diet/drawing/download-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * 앱에서 그림일기 다운로드(설명은 download-store.ts).
 * POST: PNG 를 맡기고 받을 주소를 돌려준다. GET ?t=: 맡긴 본인에게 첨부파일로 내려준다.
 * 로그인 없으면 401 — 파일 요청에 로그인 HTML 을 주면 그게 파일로 저장된다.
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  const size = Number(req.headers.get("content-length") ?? 0);
  if (size > DRAWING_MAX_BYTES) return NextResponse.json({ error: "그림이 너무 커요." }, { status: 413 });
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length > DRAWING_MAX_BYTES) return NextResponse.json({ error: "그림이 너무 커요." }, { status: 413 });
  if (!isPng(bytes)) return NextResponse.json({ error: "그림 파일이 아니에요." }, { status: 400 });
  const name = safeDrawingName(req.nextUrl.searchParams.get("name"));
  const token = putDrawing(user.id, bytes, name);
  return NextResponse.json({ url: `/api/diet/drawing-download?t=${token}` });
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("로그인이 필요합니다.", { status: 401 });
  const hit = getDrawing(req.nextUrl.searchParams.get("t") ?? "", user.id);
  if (!hit) return new NextResponse("다운로드 시간이 지났어요. 다시 눌러 주세요.", { status: 404 });
  return new NextResponse(Buffer.from(hit.bytes), {
    headers: { "Content-Type": "image/png", "Content-Disposition": drawingDisposition(hit.name), "Cache-Control": "private, no-store" },
  });
}

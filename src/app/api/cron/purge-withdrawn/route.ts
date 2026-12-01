import { NextResponse } from "next/server";

import { purgeWithdrawnAccounts } from "@/features/account/purge.server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * 탈퇴 30일 지난 계정 영구 삭제 — 서버 예약 작업이 하루 한 번 부른다.
 * 되돌릴 수 없는 작업이라 다른 크론과 달리 비밀키가 **없으면 거절**한다. `?dryRun=1` 은 세기만 한다.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ ok: false, reason: "admin not configured" }, { status: 503 });

  try {
    const dryRun = new URL(req.url).searchParams.get("dryRun") === "1";
    const result = await purgeWithdrawnAccounts(admin, { dryRun });
    return NextResponse.json({ ok: result.failed === 0, dryRun, ...result }, { status: result.failed ? 500 : 200 });
  } catch (err) {
    console.error("[purge-withdrawn]", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

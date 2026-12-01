import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { purgeWindow } from "@/features/account/purge";

/** `<버킷>/<사용자 id>/파일` 로 쌓는 곳. support-private 는 하위 폴더가 있어 표에서 경로를 읽는다. */
const USER_FOLDER_BUCKETS = [
  "body-composition-images",
  "body-photos",
  "community-photos",
  "food-photos",
  "group-proofs",
] as const;

/** 한 번에 지우는 계정 수 — 잘못돼도 피해가 한꺼번에 번지지 않게. */
const BATCH = 20;

async function removeFiles(admin: SupabaseClient, userId: string): Promise<void> {
  for (const bucket of USER_FOLDER_BUCKETS) {
    const store = admin.storage.from(bucket);
    for (;;) {
      const listed = await store.list(userId, { limit: 100 });
      if (listed.error) throw listed.error;
      if (!listed.data.length) break;
      const removed = await store.remove(listed.data.map((f) => `${userId}/${f.name}`));
      if (removed.error) throw removed.error;
      if (!removed.data.length) throw new Error(`파일이 지워지지 않음: ${bucket}`);
    }
  }
  const support = await admin.from("support_attachments").select("path").eq("user_id", userId);
  if (support.error) throw support.error;
  const paths = (support.data ?? []).map((row) => row.path as string);
  if (paths.length) {
    const removed = await admin.storage.from("support-private").remove(paths);
    if (removed.error) throw removed.error;
  }
}

export type PurgeResult = { targeted: number; deleted: number; failed: number };

/** 탈퇴 30일이 지난 계정의 파일과 인증 계정을 지운다(앱 데이터는 FK cascade). */
export async function purgeWithdrawnAccounts(
  admin: SupabaseClient,
  { dryRun = false, now = new Date() }: { dryRun?: boolean; now?: Date } = {},
): Promise<PurgeResult> {
  const range = purgeWindow(now);
  if (!range) return { targeted: 0, deleted: 0, failed: 0 };

  // 정지된 계정은 부정 이용 방지를 위해 남긴다(처리방침 5항).
  const { data, error } = await admin
    .from("profiles")
    .select("user_id")
    .gte("withdrawn_at", range.from)
    .lte("withdrawn_at", range.until)
    .is("banned_at", null)
    .order("withdrawn_at")
    .limit(BATCH);
  if (error) throw error;

  const result: PurgeResult = { targeted: data?.length ?? 0, deleted: 0, failed: 0 };
  if (dryRun) return result;

  for (const { user_id } of (data ?? []) as { user_id: string }[]) {
    try {
      // 파일 먼저 — 계정부터 지우면 주인을 알 수 없는 사진이 남는다.
      await removeFiles(admin, user_id);
      const removed = await admin.auth.admin.deleteUser(user_id);
      if (removed.error) throw removed.error;
      result.deleted += 1;
    } catch (err) {
      result.failed += 1;
      console.error("[purge-withdrawn]", user_id, err instanceof Error ? err.message : err);
    }
  }
  return result;
}

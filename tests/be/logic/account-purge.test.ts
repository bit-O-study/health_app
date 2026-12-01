import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

vi.mock("server-only", () => ({}));

import { PURGE_AFTER_DAYS, PURGE_POLICY_START, purgeWindow } from "@/features/account/purge";
import { purgeWithdrawnAccounts } from "@/features/account/purge.server";

const day = 86_400_000;
const start = new Date(PURGE_POLICY_START).getTime();
const later = new Date(start + (PURGE_AFTER_DAYS + 5) * day);

function fakeAdmin({ fileError = false } = {}) {
  const deleteUser = vi.fn(async () => ({ error: null }));
  const remove = vi.fn(async (paths: string[]) => ({ data: paths, error: null }));
  const listed = new Set<string>();
  const profiles = {
    select: () => profiles, gte: () => profiles, lte: () => profiles, is: () => profiles, order: () => profiles,
    limit: async () => ({ data: [{ user_id: "u1" }], error: null }),
  };
  const admin = {
    from: (table: string) => table === "profiles" ? profiles
      : { select: () => ({ eq: async () => ({ data: [], error: null }) }) },
    storage: {
      from: (bucket: string) => ({
        remove,
        list: async () => {
          if (fileError) return { data: null, error: new Error("storage down") };
          const first = !listed.has(bucket);
          listed.add(bucket);
          return { data: first ? [{ name: "a.jpg" }] : [], error: null };
        },
      }),
    },
    auth: { admin: { deleteUser } },
  } as unknown as SupabaseClient;
  return { admin, deleteUser, remove };
}

describe("탈퇴 계정 영구 삭제", () => {
  it("정책 시작 전 탈퇴자는 대상이 아니고, 30일이 안 지나면 대상 기간이 없다", () => {
    expect(purgeWindow(new Date(start + PURGE_AFTER_DAYS * day - 1))).toBeNull();
    expect(purgeWindow(later)).toEqual({
      from: new Date(start).toISOString(),
      until: new Date(start + 5 * day).toISOString(),
    });
  });

  it("파일을 지운 뒤 계정을 지운다", async () => {
    const { admin, deleteUser, remove } = fakeAdmin();
    expect(await purgeWithdrawnAccounts(admin, { now: later })).toEqual({ targeted: 1, deleted: 1, failed: 0 });
    expect(remove).toHaveBeenCalledWith(["u1/a.jpg"]);
    expect(deleteUser).toHaveBeenCalledWith("u1");
  });

  it("파일 삭제에 실패하면 계정은 남긴다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { admin, deleteUser } = fakeAdmin({ fileError: true });
    expect(await purgeWithdrawnAccounts(admin, { now: later })).toEqual({ targeted: 1, deleted: 0, failed: 1 });
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("미리보기는 아무것도 지우지 않는다", async () => {
    const { admin, deleteUser, remove } = fakeAdmin();
    expect(await purgeWithdrawnAccounts(admin, { now: later, dryRun: true })).toEqual({ targeted: 1, deleted: 0, failed: 0 });
    expect(remove).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });
});

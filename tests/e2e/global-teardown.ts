import { testDbConfig, testEnv } from "../test-db-config";
import { runEmailPrefix } from "./helpers/run-scope";

// Deletes only this invocation's accounts; app data cascades from auth.users.
// No-op when run ownership or .env.test.local credentials are absent.

export default async function globalTeardown() {
  const prefix = runEmailPrefix();
  if (!prefix) {
    console.warn("[teardown] missing/invalid E2E_RUN_ID — skipping cleanup");
    return;
  }
  const config = testDbConfig(testEnv());
  if (!config) {
    console.warn("[teardown] no DB creds (.env.test.local) — skipping cleanup");
    return;
  }
  const { default: pg } = await import("pg");
  const client = new pg.Client(config);
  try {
    await client.connect();
    // Literal prefix matching: SQL LIKE would interpret underscores as wildcards.
    const where = "starts_with(email, $1)";
    const params = [prefix];
    // admins 는 auth.users 에 FK 가 없어 cascade 안 됨 — 테스트 관리자 이메일 별도 정리.
    await client.query(`delete from public.admins where ${where}`, params).catch(() => {});
    const res = await client.query(`delete from auth.users where ${where}`, params);
    console.log(`[teardown] deleted ${res.rowCount} test account(s) + cascaded data`);
  } catch (e) {
    console.warn("[teardown] cleanup failed:", e instanceof Error ? e.message : e);
  } finally {
    await client.end();
  }
}

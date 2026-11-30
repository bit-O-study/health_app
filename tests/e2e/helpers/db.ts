import { testDbConfig, testEnv } from "../../test-db-config";

const env = testEnv();
export const hasDb = !!testDbConfig(env);

/**
 * 실계정 스모크 테스트용 자격증명 — .env.test.local 의 E2E_REAL_EMAIL/E2E_REAL_PW.
 * (gitignore 되는 파일이라 소스에 비밀번호를 하드코딩하지 않는다.) 없으면 null → 스킵.
 */
export const realAccount =
  env.E2E_REAL_EMAIL && env.E2E_REAL_PW
    ? { email: env.E2E_REAL_EMAIL, pw: env.E2E_REAL_PW }
    : null;

export async function openDbClient(applicationName?: string) {
  const { default: pg } = await import("pg");
  const config = testDbConfig(env, applicationName);
  if (!config) throw new Error("Missing test DB connection settings");
  const client = new pg.Client(config);
  await client.connect();
  if (applicationName) {
    await client.query("select set_config('application_name', $1, false)", [
      applicationName,
    ]);
  }
  return client;
}

export async function openAuthenticatedDbClient(
  email: string,
  applicationName?: string,
) {
  const client = await openDbClient(applicationName);
  const user = await client.query<{ id: string }>(
    `select id::text from auth.users where lower(email)=lower($1)`,
    [email],
  );
  const userId = user.rows[0]?.id;
  if (!userId) {
    await client.end();
    throw new Error(`test user not found: ${email}`);
  }
  await client.query("begin");
  await client.query(
    `select set_config('request.jwt.claim.sub', $1, true),
            set_config('request.jwt.claims', $2, true)`,
    [userId, JSON.stringify({ sub: userId, role: "authenticated", email })],
  );
  await client.query("set local role authenticated");
  return client;
}

// Each Playwright worker owns one pool. Transaction/RLS helpers above always
// open dedicated clients so their session state never enters this pool.
let queryPool: Promise<import("pg").Pool> | undefined;
function getQueryPool() {
  return queryPool ??= import("pg").then(({ default: pg }) => {
    const config = testDbConfig(env);
    if (!config) throw new Error("Missing test DB connection settings");
    const pool = new pg.Pool({
      ...config, max: 1, idleTimeoutMillis: 30_000, allowExitOnIdle: true,
    });
    // pg removes a lost idle client; report it without crashing the worker.
    pool.on("error", () => console.warn("[e2e-db] idle connection lost"));
    return pool;
  });
}

/** Stateless queries only; use openDbClient for transactions or session settings. */
export async function dbQuery<T = unknown>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  const pool = await getQueryPool();
  const res = await pool.query(sql, params);
  return res.rows as T[];
}

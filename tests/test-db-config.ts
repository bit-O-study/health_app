import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnv(): Record<string, string> {
  try {
    const txt = readFileSync(resolve(process.cwd(), ".env.test.local"), "utf8");
    const out: Record<string, string> = {};
    for (const line of txt.split(/\r?\n/)) {
      if (line.trim().startsWith("#")) continue;
      const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m) out[m[1]] = m[2];
    }
    return out;
  } catch {
    return {};
  }
}

export function testEnv() {
  return { ...loadEnv(), ...process.env };
}

export function testDbConfig(env: NodeJS.ProcessEnv, applicationName?: string) {
  if (!env.SUPA_DB_URL && !(env.SUPA_DB_REF && env.SUPA_DB_HOST && env.SUPA_DB_PW)) return undefined;
  return env.SUPA_DB_URL
      ? {
          connectionString: env.SUPA_DB_URL,
          ssl: env.SUPA_DB_SSL === "false" ? false : { rejectUnauthorized: false },
          connectionTimeoutMillis: 10_000,
          application_name: applicationName,
        }
      : {
          host: env.SUPA_DB_HOST,
          port: Number(env.SUPA_DB_PORT ?? 5432),
          user: `postgres.${env.SUPA_DB_REF}`,
          password: env.SUPA_DB_PW,
          database: "postgres",
          ssl: { rejectUnauthorized: false },
          connectionTimeoutMillis: 10_000,
          application_name: applicationName,
        };
}

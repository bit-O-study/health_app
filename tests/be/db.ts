import pg from "pg";
import { testDbConfig, testEnv } from "../test-db-config";

const config = testDbConfig(testEnv());
export const hasDbCreds = !!config;

export function makeClient(): pg.Client {
  return new pg.Client(config);
}

/** Email prefixes used by E2E helpers for throwaway accounts. */
export const TEST_EMAIL_PREFIXES = ["e2e_", "full_", "vf_", "verify_"];

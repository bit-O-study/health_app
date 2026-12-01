import "server-only";

import { headers } from "next/headers";

import { storePlatformFrom, type StorePlatform } from "@/lib/platform/store-platform";

export async function requestStorePlatform(): Promise<StorePlatform | null> {
  return storePlatformFrom((await headers()).get("user-agent") ?? "");
}

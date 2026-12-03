#!/usr/bin/env node
/**
 * iOS 아이콘(1024, 투명 없음)과 시작 화면 이미지를 만든다 — 안드로이드와 같은 도형(render-icons.mjs).
 * 사용: node tools/brand/render-ios-assets.mjs   (ios/ 프로젝트가 있어야 한다)
 */
import { existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import { iconSvg } from "./render-icons.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CATALOG = resolve(ROOT, "ios/App/App/Assets.xcassets");
if (!existsSync(CATALOG)) throw new Error("ios/ 프로젝트가 없다 — 먼저 `cap add ios`");

async function main() {
  // App Store 아이콘: 1024×1024, 모서리·투명 없음(iOS 가 직접 둥글게 자른다).
  const icon = resolve(CATALOG, "AppIcon.appiconset/AppIcon-512@2x.png");
  await sharp(Buffer.from(iconSvg({ bg: true, radius: 0, scale: 0.82 })), { density: 72 * 11 })
    .resize(1024, 1024)
    .flatten({ background: "#0a6b4e" })
    .png()
    .toFile(icon);
  console.log("✓", icon);

  // 시작 화면: 웹 시작 화면과 같은 어두운 바탕 가운데 로고(2732 정사각, 어느 기기든 가운데가 보인다).
  const size = 2732;
  const logo = await sharp(Buffer.from(iconSvg({ bg: true, radius: 22, scale: 0.82 })), { density: 72 * 8 })
    .resize(560, 560)
    .png()
    .toBuffer();
  const dir = resolve(CATALOG, "Splash.imageset");
  mkdirSync(dir, { recursive: true });
  for (const name of ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"]) {
    await sharp({ create: { width: size, height: size, channels: 3, background: "#0b0f0d" } })
      .composite([{ input: logo, gravity: "center" }])
      .png()
      .toFile(resolve(dir, name));
    console.log("✓", name);
  }
}

await main();

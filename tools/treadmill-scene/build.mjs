// 런닝머신 3D 장면을 public/treadmill/scene.js 한 파일로 묶는다(외부 CDN 없음).
// 앱 의존성과 분리: 이 폴더를 저장소 밖에 복사해 `npm install` 후 `node build.mjs <저장소 경로>`.
import { readFileSync } from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const root = path.resolve(process.argv[2] ?? "../..");
const result = await build({
  // 🔴 stdin + resolveDir: 저장소 안 파일을 entry 로 주면 앱의 three(0.184)가 섞여 캐릭터 셰이더가 깨진다.
  stdin: {
    contents: readFileSync(path.join(root, "tools/treadmill-scene/scene.js"), "utf8"),
    resolveDir: process.cwd(),
    sourcefile: "scene.js",
  },
  outfile: path.join(root, "public/treadmill/scene.js"),
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  legalComments: "inline",
  charset: "utf8",
  metafile: true,
});
const three = Object.keys(result.metafile.inputs).filter((f) => /three\.(module|core)(\.min)?\.js$|three\/src\//.test(f));
if (three.length !== 1) throw new Error(`three 가 하나가 아니다: ${three.join(", ")}`);
console.log("three:", three[0]);

import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMMetaLoaderPlugin, VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { AfterimagePass } from 'three/addons/postprocessing/AfterimagePass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const Q = new URLSearchParams(location.search);
let view = Q.get("view") === "tp" ? "tp" : "fp";
let speed = Number(Q.get("kmh") || 6) / 3.6, dist = 0;
/* 부모 화면(런닝머신 패널)에 상태를 알린다: ready · char · charError · lost(그래픽이 끊김, 다시 띄울 수 있음) · unavailable */
const tell = (type, extra = {}) => { if (parent !== window) parent.postMessage({ source: "treadmill-scene", type, ...extra }, location.origin); };

/* ---------- 절차적 노이즈 ---------- */
const fract = (x) => x - Math.floor(x);
const hash = (i, j) => fract(Math.sin(i * 127.1 + j * 311.7) * 43758.5453);
const fade = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function vnoise(x, y, P = 0) {
  let i = Math.floor(x), j = Math.floor(y);
  const fx = fade(x - i), fy = fade(y - j);
  const w = (a) => (P ? ((a % P) + P) % P : a);
  const a = hash(w(i), w(j)), b = hash(w(i + 1), w(j)), c = hash(w(i), w(j + 1)), d = hash(w(i + 1), w(j + 1));
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy) * 2 - 1;
}
function fbm(x, y, oct = 5, P = 0) {
  let s = 0, amp = 0.5, f = 1;
  for (let o = 0; o < oct; o++) { s += vnoise(x * f, y * f, P ? P * f : 0) * amp; amp *= 0.5; f *= 2; }
  return s;
}

/* 이어 붙여도 이음새가 없는 노멀 맵 텍스처 */
function makeNormalTexture(size = 256, period = 8, strength = 6) {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = fbm(x / size * period, y / size * period, 4, period);
  const data = new Uint8Array(size * size * 4);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
    data[k] = (-dx / l * 0.5 + 0.5) * 255; data[k + 1] = (-dy / l * 0.5 + 0.5) * 255; data[k + 2] = (1 / l * 0.5 + 0.5) * 255; data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/* ---------- 렌더러 ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  tell('unavailable');
  throw e;
}
let pixelRatio = Math.min(devicePixelRatio, 1.5);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.5;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const fogColor = new THREE.Color(0xd7a77c);
scene.fog = new THREE.FogExp2(fogColor, 0.0018);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 12000);
camera.position.set(0, 4, 70);

/* 해: 호수 건너편 낮은 각도 */
const sunDir = new THREE.Vector3();
{ const el = THREE.MathUtils.degToRad(4.5), az = 0.18; sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize(); }
const U = { sunView: { value: new THREE.Vector3() }, sss: { value: 1 }, time: { value: 0 } };

/* ---------- HDRI 하늘 + 환경광 ---------- */
const skyParams = (s) => { const u = s.material.uniforms; u.turbidity.value = 6; u.rayleigh.value = 2.2; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.86; u.sunPosition.value.copy(sunDir); };
const sky = new Sky(); sky.scale.setScalar(5000); skyParams(sky); scene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene(); const envSky = new Sky(); envSky.scale.setScalar(50); skyParams(envSky); envScene.add(envSky);
let envMap = null;

const sun = new THREE.DirectionalLight(0xffc48a, 3.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 300 });
sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);
let hemiBase = 0.25, waterNormalBase = 1;
const fill = new THREE.DirectionalLight(0xffe2c8, 0.7); scene.add(fill); scene.add(fill.target);
const hemi = new THREE.HemisphereLight(0x9cbad6, 0x3b2a1c, 0.25);
scene.add(hemi);

/* ---------- 표면하 산란(SSS) 재질 ---------- */
function sssMaterial(color, sssColor, opts = {}, k = 1) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.62, ...opts });
  const sc = new THREE.Color(sssColor);
  m.userData.sss = { value: sc.clone().multiplyScalar(k) };
  m.onBeforeCompile = (s) => {
    s.uniforms.uSunView = U.sunView; s.uniforms.uSSS = U.sss; s.uniforms.uSSSColor = m.userData.sss;
    s.fragmentShader = 'uniform vec3 uSunView;\nuniform float uSSS;\nuniform vec3 uSSSColor;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      {
        vec3 V = normalize(vViewPosition);
        vec3 L = normalize(uSunView);
        vec3 Hs = normalize(L + normal * 0.45);
        float back = pow(clamp(dot(V, -Hs), 0.0, 1.0), 3.0) * 2.2;
        float wrap = clamp((dot(normal, L) + 0.6) / 1.6, 0.0, 1.0) * 0.18;
        outgoingLight += uSSS * uSSSColor * (back + wrap) * diffuseColor.rgb * 2.0;
      }
      #include <opaque_fragment>`);
  };
  return m;
}

/* ---------- 절차적 노이즈 지형 + 노멀 맵 ---------- */
const PATH_Z = 46, ROAD_Z = -75;
/* 달린 거리를 220m 로 나눈 나머지로 돌기 때문에, 땅·물·나무가 220m 마다 똑같이 이어져야 튀지 않는다. */
/** 땅·물·숲의 가로 길이 = 주기의 6배(정점도 주기마다 80칸). 짧으면 한 바퀴 돌 때 먼 물가 끝이 사라졌다 나타난다. */
const LAND = 1320;
const LOOP = 220, inLoop = (x) => x - LOOP * Math.floor((x + LOOP / 2) / LOOP);
function loopNoise(x, z, k, ox, oz, oct) { const u = inLoop(x), w = (u + LOOP / 2) / LOOP; return lerp(fbm(u * k + ox, z * k + oz, oct), fbm((u - LOOP) * k + ox, z * k + oz, oct), w); }
const lakeD = (x, z) => Math.hypot(0.6875 * Math.sin(Math.PI * x / LOOP), (z + 12) / 52);
function heightAt(x, z, noise) {
  const base = noise
    ? (loopNoise(x, z, 0.011, 0, 0, 5) * 0.5 + 0.5) * 14 + Math.max(0, loopNoise(x, z, 0.004, 7.3, -2.1, 5) * 0.5 + 0.5 - 0.3) * 55 * smooth(120, 280, -z)
    : 1.5 + 30 * smooth(120, 260, -z);
  const d = lakeD(x, z);
  const shore = smooth(0.92, 1.12, d);
  const near = z < PATH_Z ? smooth(PATH_Z - 15, PATH_Z - 70, z) : 1;
  const land = 1.2 + base * near + (noise ? loopNoise(x, z, 0.04, 0, 0, 3) * 0.8 : 0);
  let h = lerp(-5, land, shore);
  h = lerp(h, 2.2, Math.exp(-(((z - ROAD_Z) / 6) ** 2)));
  h = lerp(h, 1.3, z > PATH_Z ? 1 - smooth(PATH_Z + 14, PATH_Z + 45, z) : Math.exp(-(((z - PATH_Z) / 3.5) ** 2)));
  return h;
}
const terrainNormal = makeNormalTexture(256, 8, 7);
const tNormal = terrainNormal.clone(); tNormal.needsUpdate = true; tNormal.repeat.set(LAND * 86 / 220, 560 * 86 / 220);
const terrainGeo = new THREE.PlaneGeometry(LAND, 560, 480, 255); terrainGeo.rotateX(-Math.PI / 2); terrainGeo.translate(0, 0, -60);
const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, normalMap: tNormal, normalScale: new THREE.Vector2(0.28, 0.28), envMapIntensity: 0.55 });
/* 땅 사진: 정점 색(모래·풀·눈)에 사진의 결만 곱한다. 두 크기를 섞어 반복 무늬를 깬다. */
const G = { on: { value: 0 }, tex: { value: null }, mean: { value: new THREE.Vector3(1, 1, 1) }, grass: { value: null }, gmean: { value: new THREE.Vector3(1, 1, 1) }, gk: { value: 0 } };
terrainMat.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, { uGOn: G.on, uGTex: G.tex, uGMean: G.mean, uHTex: G.grass, uHMean: G.gmean, uHK: G.gk });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround; attribute float aGrass; varying float vGrass;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz; vGrass = aGrass;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround; uniform float uGOn; uniform sampler2D uGTex; uniform vec3 uGMean; varying float vGrass; uniform sampler2D uHTex; uniform vec3 uHMean; uniform float uHK;').replace('#include <color_fragment>', `#include <color_fragment>
    if (uGOn > 0.5) {
      vec3 a = texture2D(uGTex, vGround * (62.0 / 220.0)).rgb / uGMean;
      vec3 b = texture2D(uGTex, vec2(12.0 * vGround.x - 9.0 * vGround.y, 9.0 * vGround.x + 12.0 * vGround.y) / 220.0).rgb / uGMean;
      // 결이 진한 곳부터 풀이 먹어 들어가 경계가 자연스럽다.
      float gw = smoothstep(0.25, 0.75, vGrass + (dot(b, vec3(0.333)) - 1.0) * 0.5) * uHK;
      float wob = sin(vGround.x * 6.2831853 * 9.0 / 220.0) * 0.18 + sin(vGround.x * 6.2831853 * 23.0 / 220.0) * 0.1;
      float path = 1.0 - smoothstep(0.75, 1.7, abs(vGround.y - 46.3 + wob) + (dot(a, vec3(0.333)) - 1.0) * 0.35);
      vec3 ga = texture2D(uHTex, vGround * (55.0 / 220.0)).rgb / uHMean, gb = texture2D(uHTex, vec2(8.0 * vGround.x - 6.0 * vGround.y, 6.0 * vGround.x + 8.0 * vGround.y) / 220.0).rgb / uHMean;
      float blot = dot(texture2D(uHTex, vec2(vGround.x * 4.0, vGround.y * 4.0 + 31.0) / 220.0).rgb / uHMean, vec3(0.333)) * 0.6 + dot(texture2D(uHTex, vec2(vGround.y * 11.0, vGround.x * 11.0) / 220.0).rgb / uHMean, vec3(0.333)) * 0.4;
      ga *= mix(1.0, clamp(blot, 0.45, 1.7), 0.75);
      a = mix(a, ga, gw); b = mix(b, gb, gw);
      a = mix(a, mix(vec3(1.0), a, 0.45), path);   // 밟혀 다져진 길은 결이 약하고 조금 어둡다
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.66, 0.6), path * mix(0.35, 1.0, uHK));
      vec3 dt = a * mix(vec3(1.0), b, 0.6); float dl = dot(dt, vec3(0.3, 0.6, 0.1));
      // 풀·모래 색은 조금 눌러 사진처럼, 사진의 색은 절반만 — 다 곱하면 형광색이 된다.
      diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), diffuseColor.rgb, 0.62) * clamp(mix(vec3(dl), dt, 0.35), 0.5, 2.2);
    }`);
};
const terrain = new THREE.Mesh(terrainGeo, terrainMat);
terrain.receiveShadow = true;
scene.add(terrain);
const C = (hex) => new THREE.Color(hex);
const PAL = { sand: C(0xc8b088), grass: C(0x5a7a2e), grass2: C(0x3f5a22), rock: C(0x7d7369), road: C(0x222326), dirt: C(0x9a7652), mud: C(0x4a3a2a) };
let shape = null;
function buildTerrain(noise) {
  const p = terrainGeo.attributes.position;
  // 높이는 맵마다 같다 — 처음 한 번만 만들고 색만 다시 칠한다.
  if (!shape) {
    shape = { g: new Float32Array(p.count), t: new Float32Array(p.count) }; const grass = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = heightAt(x, z, noise); p.setY(i, y); shape.g[i] = loopNoise(x, z, 0.05, 0, 0, 3); shape.t[i] = loopNoise(x, z, 0.012, 3.1, -7.7, 3);
      grass[i] = Math.max(smooth(0.9, 3.8, y + shape.g[i] * 2.6), 0.85 * smooth(-0.05, 0.3, loopNoise(x, z, 0.12, 5, 9, 3))) * smooth(1.8, 4.5, Math.abs(z - PATH_Z)) * smooth(0.98, 1.12, lakeD(x, z)); }
    p.needsUpdate = true; terrainGeo.computeVertexNormals(); terrainGeo.setAttribute('aGrass', new THREE.BufferAttribute(grass, 1));
  }
  const n = terrainGeo.attributes.normal;
  const col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), slope = 1 - n.getY(i);
    c.copy(PAL.grass).lerp(PAL.grass2, shape.g[i] * 0.5 + 0.5);
    if (y < 1.7) c.copy(PAL.sand).lerp(PAL.mud, smooth(0.6, -2.5, y)).lerp(PAL.grass2, 0.75 * smooth(0.2, 0.8, terrainGeo.attributes.aGrass.getX(i)));
    if (slope > 0.22 || y > 38) c.lerp(PAL.rock, smooth(0.22, 0.42, slope) + smooth(38, 55, y));
    c.lerp(PAL.road, Math.exp(-(((z - ROAD_Z) / 3.2) ** 2)) * 0.95);
    c.lerp(PAL.dirt, Math.exp(-(((z - PATH_Z) / 1.6) ** 2)) * 0.9);
    c.multiplyScalar(1 + shape.t[i] * 0.16);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

/* 나무: 잎은 SSS(역광에 빛이 스며듦) */
const treeSpots = [];
{ let seed = 1; const rnd = () => fract(Math.sin(seed++ * 91.17) * 4791.37), base = [];
  while (base.length < 230) {
    const x = (rnd() - 0.5) * LOOP, z = -200 + rnd() * 330;
    if ((z > PATH_Z - 6 && z < PATH_Z + 20) || Math.abs(z - ROAD_Z) < 8 || lakeD(x, z) < 1.15) continue;
    if (z > 30 && z < 80 && rnd() < 0.55) continue;
    base.push([x, z, 0.75 + rnd() * 0.8, rnd() * 6.28, (rnd() - 0.5) * 0.14, (rnd() - 0.5) * 0.14]);
  }
  for (const k of [-3, -2, -1, 0, 1, 2, 3]) for (const [x, ...o] of base) if (Math.abs(x + k * LOOP) < LAND / 2 - 8) treeSpots.push([x + k * LOOP, ...o]); }
const TREES = treeSpots.length;
const leafMat = sssMaterial(0x3d6b2a, 0xb8e05a, { vertexColors: true });
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3426, roughness: 1 });
const treeGeo = (() => {
  const tiers = [[1.75, 2.6, 0.0], [1.35, 2.3, 1.35], [0.95, 2.0, 2.55]], parts = [];
  for (const [r, h, y0] of tiers) {
    const g = new THREE.ConeGeometry(r, h, 12, 3).toNonIndexed(); g.translate(0, y0 - 1.1, 0);
    const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const t = THREE.MathUtils.clamp((p.getY(i) - (y0 - 1.1 - h / 2)) / h, 0, 1);   // 0 아래 → 1 꼭대기
      const k = 0.55 + 0.45 * t + 0.12 * Math.max(0, n.getX(i) * 0.3 + n.getZ(i) * -0.95);
      col[i * 3] = k; col[i * 3 + 1] = k * 1.02; col[i * 3 + 2] = k * 0.95;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); parts.push(g);
  }
  return mergeGeometries(parts);
})();
const leaves = new THREE.InstancedMesh(treeGeo, leafMat, TREES);
const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 1.6, 6), trunkMat, TREES);
leaves.castShadow = trunks.castShadow = true;
scene.add(leaves, trunks);
/* 사진 나무: 실제 나무 모델을 구운 그림을 늘 카메라 쪽으로 세운다(세 방향 중 하나). */
const billMat = new THREE.MeshBasicMaterial({ alphaTest: 0.35, alphaToCoverage: true, side: THREE.DoubleSide });
billMat.onBeforeCompile = (sh) => {
  // 가장자리를 한 픽셀 폭으로 부드럽게(MSAA 가 나눠 덮는다).
  sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', 'diffuseColor.a = clamp((diffuseColor.a - 0.3) / max(fwidth(diffuseColor.a), 0.0001) + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.2) discard;');
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCell;').replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = vec2((uv.x + aCell) / 3.0, uv.y);\n#endif')
    .replace('#include <project_vertex>', `
      vec3 org = instanceMatrix[3].xyz; float sc = length(instanceMatrix[1].xyz), wd = length(instanceMatrix[0].xyz);
      vec3 to = cameraPosition - org; vec3 rt = normalize(vec3(to.z, 0.0, -to.x));
      vec4 mvPosition = viewMatrix * vec4(org + rt * position.x * wd + vec3(0.0, position.y * sc, 0.0), 1.0);
      gl_Position = projectionMatrix * mvPosition;`);
};
const tuftMat = billMat.clone(); tuftMat.onBeforeCompile = billMat.onBeforeCompile; tuftMat.alphaTest = 0.22;
let bills = null, tufts = null;
function placeBills(aspect, height) {
  if (bills) { scene.remove(bills); bills.geometry.dispose(); bills.dispose(); }
  const g = new THREE.PlaneGeometry(aspect, 1); g.translate(0, 0.5, 0);
  bills = new THREE.InstancedMesh(g, billMat, TREES); bills.frustumCulled = false;
  const m = new THREE.Matrix4(), cell = new Float32Array(TREES), c = new THREE.Color();
  treeSpots.forEach(([x, z, k, r], i) => {
    const h = height * k; m.makeScale(h, h, h); m.setPosition(x, heightAt(x, z, on.noise) - 0.015 * h, z); bills.setMatrixAt(i, m);
    cell[i] = Math.floor(r * 10) % 3; const v = 0.78 + (r * 7 % 1) * 0.32; bills.setColorAt(i, c.setRGB(v, v, v * 0.97));
  });
  g.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 1));
  scene.add(bills);
}
/* 길가 풀포기 — 화면 가까이라 땅이 평평해 보이지 않게 한다. */
function placeTufts() {
  let seed = 7; const rnd = () => fract(Math.sin(seed++ * 57.31) * 9173.13), spots = [];
  for (let i = 0; i < 9500; i++) {
    const x = (rnd() - 0.5) * LOOP, side = rnd() < 0.5 ? -1 : 1, z = PATH_Z + side * ((side < 0 ? 2 : 3.2) + rnd() ** 1.5 * (side < 0 ? 15 : 34)), k = 0.07 + rnd() ** 3 * 0.42, c = rnd(), w = 0.7 + rnd() * 0.8, y = heightAt(x, z, true);
    if (lakeD(x, z) < 1.1 || loopNoise(x, z, 0.12, 5, 9, 2) < -0.05 + rnd() * 0.25 - 0.45 * smooth(0.6, 1.8, y)) continue;
    for (const q of [-1, 0, 1]) if (Math.abs(x + q * LOOP) < 190) spots.push([x + q * LOOP, z, k, c, w, y]);
  }
  const g = new THREE.PlaneGeometry(1.5, 1); g.translate(0, 0.5, 0);
  tufts = new THREE.InstancedMesh(g, tuftMat, spots.length); tufts.frustumCulled = false; tufts.userData.n = spots.length;
  const m = new THREE.Matrix4(), cell = new Float32Array(spots.length), col = new THREE.Color();
  spots.forEach(([x, z, k, c, w, y], i) => { m.makeScale(k * w, k, k); m.setPosition(x, y - 0.06 * k - 0.01, z); tufts.setMatrixAt(i, m); cell[i] = Math.floor(c * 3); tufts.setColorAt(i, c > 0.72 ? col.setRGB(1.25, 0.98, 0.6) : col.setRGB(0.55 + c * 0.6, 0.62 + c * 0.45, 0.5 + c * 0.2)); });
  g.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 1)); scene.add(tufts);
}
function placeTrees(noise) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), e = new THREE.Euler();
  treeSpots.forEach(([x, z, k, r, tx = 0, tz = 0], i) => {
    const y = heightAt(x, z, noise);
    q.setFromEuler(e.set(tx, r, tz));
    m.compose(v.set(x, y + 0.8 * k, z), q, s.set(k, k, k)); trunks.setMatrixAt(i, m);
    m.compose(v.set(x, y + 3.6 * k, z), q, s.set(k, k * (0.9 + (r % 1) * 0.4), k)); leaves.setMatrixAt(i, m);
  });
  leaves.instanceMatrix.needsUpdate = trunks.instanceMatrix.needsUpdate = true;
}

/* ---------- 호수: 평면 반사 + 물결 노멀 맵 ---------- */
const waterNormal = makeNormalTexture(256, 6, 5);
const LakeShader = {
  name: 'LakeShader',
  uniforms: { ...THREE.UniformsLib.fog, color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tNormal: { value: null }, uTime: { value: 0 }, uNormalAmt: { value: 1 }, uDeep: { value: new THREE.Color(0x0a2633) }, uSunDir: { value: new THREE.Vector3() }, uSunColor: { value: new THREE.Color(1.0, 0.75, 0.5) } },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 vUv; varying vec3 vWorld;
    #include <common>
    #include <fog_pars_vertex>
    #include <logdepthbuf_pars_vertex>
    void main(){
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 w = modelMatrix * vec4(position, 1.0);
      vWorld = w.xyz;
      vec4 mvPosition = viewMatrix * w;
      gl_Position = projectionMatrix * mvPosition;
      #include <logdepthbuf_vertex>
      #include <fog_vertex>
    }`,
  fragmentShader: `
    uniform vec3 color; uniform sampler2D tDiffuse; uniform sampler2D tNormal;
    uniform float uTime; uniform float uNormalAmt; uniform vec3 uDeep; uniform vec3 uSunDir; uniform vec3 uSunColor;
    varying vec4 vUv; varying vec3 vWorld;
    #include <fog_pars_fragment>
    #include <logdepthbuf_pars_fragment>
    void main(){
      #include <logdepthbuf_fragment>
      vec2 p = vWorld.xz;
      vec3 n1 = texture2D(tNormal, p * vec2(7.0 / 220.0, 0.03) + vec2(uTime * 0.010, uTime * 0.007)).xyz * 2.0 - 1.0;
      vec3 n2 = texture2D(tNormal, p * vec2(24.0 / 220.0, 0.11) - vec2(uTime * 0.018, -uTime * 0.013)).xyz * 2.0 - 1.0;
      vec2 t = (n1.xy + n2.xy * 0.6) * uNormalAmt;
      vec3 N = normalize(vec3(t.x * 0.35, 1.0, t.y * 0.35));
      vec4 uv = vUv; uv.xy += t * 0.045 * uv.w;
      vec3 refl = texture2DProj(tDiffuse, uv).rgb;
      vec3 V = normalize(cameraPosition - vWorld);
      float fres = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
      vec3 H = normalize(uSunDir + V);
      float spec = pow(max(dot(N, H), 0.0), 600.0) * 40.0;
      vec3 col = mix(uDeep, refl * color, clamp(fres + 0.2, 0.0, 1.0)) + uSunColor * spec;
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`
};
const lakeGeo = new THREE.PlaneGeometry(LAND, 130);
const reflector = new Reflector(lakeGeo, { color: 0xcfd8dc, clipBias: 0.003, textureWidth: Math.round(innerWidth * pixelRatio * 0.5), textureHeight: Math.round(innerHeight * pixelRatio * 0.5), shader: LakeShader });
reflector.rotation.x = -Math.PI / 2;
reflector.position.z = -12;
reflector.material.fog = true;
const RU = reflector.material.uniforms;
RU.tNormal.value = waterNormal; RU.uSunDir.value.copy(sunDir);
const plainWaterNormal = waterNormal.clone(); plainWaterNormal.needsUpdate = true; plainWaterNormal.repeat.set(LAND * 10 / 220, 6);
const plainWater = new THREE.Mesh(lakeGeo, new THREE.MeshStandardMaterial({ color: 0x123b4c, roughness: 0.22, metalness: 0, normalMap: plainWaterNormal, normalScale: new THREE.Vector2(0.18, 0.18) }));
const SHORE = { uShoreK: { value: 0 }, uShoreS: { value: 1 }, uShoreCol: { value: new THREE.Color(0x202418) } };
plainWater.material.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, SHORE);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLakeW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLakeW = (modelMatrix * vec4(position, 1.0)).xyz;');
  // 비친 시선이 건너편 물가(z=-66)의 숲 높이 아래에 닿으면 숲 색, 위면 하늘 그대로.
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLakeW; uniform float uShoreK; uniform float uShoreS; uniform vec3 uShoreCol;').replace('#include <opaque_fragment>', `
    { vec3 R = normalize(vLakeW - cameraPosition); vec2 wb = normal.xy * 0.22; R = vec3(R.x + wb.x, -R.y + abs(wb.y) * 0.3, R.z);
      if (uShoreK > 0.0 && R.z < -0.02) { float tt = (-66.0 - vLakeW.z) / R.z, hx = (vLakeW.x + R.x * tt) * 6.2831853 / 220.0, hy = R.y * tt;
        float H = 8.0 + 2.2 * sin(hx * 7.0) + 1.8 * sin(hx * 17.0 + 1.3) + uShoreS * (1.4 * sin(hx * 41.0 + 0.4) + 0.8 * sin(hx * 83.0)) + (1.0 - uShoreS) * 2.4 * sqrt(abs(sin(hx * 19.0 + 0.4)));
        outgoingLight = mix(outgoingLight, uShoreCol, step(0.0, tt) * smoothstep(H + 1.2, H - 1.6, hy) * uShoreK); } }
    #include <opaque_fragment>`);
};
plainWater.rotation.x = -Math.PI / 2;
plainWater.position.z = -12;
scene.add(reflector, plainWater);

/* ---------- 사진 하늘·땅·나무 (Poly Haven, CC0) ---------- */
const SKY_GLSL = { v: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }',
  f: `uniform sampler2D tSky; uniform float uShift; uniform float uGain; uniform float uBoost; uniform float uSoft; uniform vec3 uTint; varying vec3 vDir;
    void main(){ vec3 d = normalize(vDir); float el = asin(clamp(d.y, -1.0, 1.0)) / 3.14159265;
      // 그림은 하늘 전체와 지평선 아래 조금(위에서 1152/2048)만 담고 있다.
      float v = (0.5 - max(el, -0.06)) * 2048.0 / 1152.0; vec2 uv = vec2(fract(atan(d.z, d.x) / 6.2831853 + 0.5 + uShift), 1.0 - v);
      vec3 c = textureLod(tSky, uv, 0.0).rgb;
      if (uSoft > 0.0) { float a = fract(sin(dot(gl_FragCoord.xy, vec2(39.35, 11.13))) * 23421.63) * 6.2831853; vec3 q = vec3(0.0);
        for (int i = 0; i < 8; i++) { float k = float(i); vec2 o = vec2(cos(a + k * 2.4), sin(a + k * 2.4)) * sqrt((k + 0.5) / 8.0) * uSoft; q += textureLod(tSky, uv + o * vec2(0.5, 0.89), 0.0).rgb; }
        q *= 0.125; c = mix(c, q, 1.0 - smoothstep(0.06, 0.2, abs(max(c.r, max(c.g, c.b)) - max(q.r, max(q.g, q.b))))); }   // 별은 또렷하게 남긴다
      float l = max(c.r, max(c.g, c.b));
      c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.006;   // 하늘 색 띠 풀기
      gl_FragColor = vec4(max(c, 0.0) * uTint * uGain * (1.0 + uBoost * pow(l, 8.0)), 1.0); }` };
const skyU = { tSky: { value: null }, uShift: { value: 0 }, uGain: { value: 1 }, uBoost: { value: 1.5 }, uSoft: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) } };
const skyMat = new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: SKY_GLSL.v, fragmentShader: SKY_GLSL.f, side: THREE.BackSide, depthWrite: false, fog: false });
const skyPhoto = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), skyMat); skyPhoto.frustumCulled = false; skyPhoto.renderOrder = -1; skyPhoto.visible = false; scene.add(skyPhoto);
const envPhoto = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 24), new THREE.ShaderMaterial({ uniforms: { ...skyU, uBoost: { value: 10 } }, vertexShader: SKY_GLSL.v, fragmentShader: SKY_GLSL.f, side: THREE.BackSide }));
const envPhotoScene = new THREE.Scene(); envPhotoScene.add(envPhoto);
{ const g = new THREE.Mesh(new THREE.CircleGeometry(38, 32), new THREE.MeshBasicMaterial({ color: 0x4a4238 })); g.rotation.x = -Math.PI / 2; g.position.y = -3; envPhotoScene.add(g); envPhotoScene.userData.ground = g; }
const PHOTO = {
  sunset: { shore: 0x2c2414, ground: 'dirt', tree: 'broad', aspect: 1, h: 10, tuft: 0xd8b47c, tint: 0xf0c8a0, gain: 1.5, sun: [0xffb070, 3.4], hemi: 0.25, exp: 0.8 },
  snow: { shore: 0x59646c, shoreK: 0.35, lake: [0.75, 0.7], ground: 'snow', tree: 'firsnow', aspect: 0.6, h: 10, tint: 0xd4dae2, gain: 1.7, sun: [0xf2f0ec, 1.2], hemi: 0.3, exp: 0.7 },
  spring: { shore: 0x5a3c40, ground: 'dirt', tree: 'cherry', aspect: 1, h: 9, tuft: 0xc4c48c, tint: 0xe6dcda, gain: 1.7, sun: [0xfff1dc, 3.2], hemi: 0.3, exp: 0.72 },
  night: { shore: 0x04080e, ground: 'dirt', tree: 'fir', aspect: 0.6, h: 11, lake: [0.16, 0.07], tuft: 0x6a7c94, fill: 2.2, tint: 0xb0c4ea, gain: 0.16, skyTint: [0.42, 0.62, 1.15], sun: [0xb4c8ff, 2.2], hemi: 0.7, exp: 1.15 }
};
const texLoader = new THREE.TextureLoader();
const loadTex = (name, srgb, repeat) => texLoader.loadAsync(`photo/${name}.webp`).then((x) => {
  if (srgb) x.colorSpace = THREE.SRGBColorSpace; if (repeat) { x.wrapS = x.wrapT = THREE.RepeatWrapping; } x.anisotropy = 8; return x; });
const pixels = (img, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
let photo = null, photoSettled = false; const photoWait = {};
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const meanOf = (img) => { const q = pixels(img, 32, 32), m = [0, 0, 0]; for (let i = 0; i < q.length; i += 4) for (let k = 0; k < 3; k++) m[k] += lin(q[i + k]) / 1024; return m; };
/** 맵의 사진을 받아 둔다(미리 받기와 같이 쓴다). 못 받으면 null — 다음에 다시 받는다. */
function fetchPhoto(key) {
  const P = PHOTO[key];
  return photoWait[key] ??= Promise.allSettled([loadTex('sky-' + key, true), loadTex('ground-' + P.ground, true, true), loadTex(`ground-${P.ground}-n`, false, true), loadTex('tree-' + P.tree, true), loadTex('ground-grass', true, true), loadTex('tuft', true)]).then((rs) => {
    const got = rs.map((x) => x.value); // 하늘·땅·나무만 있으면 쓴다. 풀은 없어도 된다.
    if (got[0] && got[1] && got[2] && got[3]) return { key, got };
    got.forEach((x) => x && x.dispose()); delete photoWait[key]; return null; });
}
function dropPhoto() {
  if (!photo) return; photo.got.forEach((x) => x && x.dispose()); delete photoWait[photo.key]; photo = null;
  // 버린 사진을 가리키고 있으면 three 가 다시 올려 메모리가 샌다.
  SHORE.uShoreK.value = 0; G.on.value = 0; G.tex.value = G.grass.value = skyU.tSky.value = billMat.map = tuftMat.map = terrainMat.normalMap = null; terrainMat.normalScale.set(0.28, 0.28);
}
/** 사진으로 바꿔 끼운다. 못 받으면 그려 낸 풍경이 그대로 남는다. */
async function loadPhoto(key) {
  const P = PHOTO[key], got0 = await fetchPhoto(key);
  if (!got0 || key !== mapKey || photo === got0) { if (key === mapKey) photoSettled = true; return; }
  try {
    photo = got0; const [skyT, ground, normal, tree, grass, tuft] = got0.got;
    skyT.generateMipmaps = false; skyT.minFilter = THREE.LinearFilter; skyT.wrapS = THREE.RepeatWrapping;
    // 해(가장 밝은 곳)를 조명 방향에 맞추고, 지평선 색을 안개로 쓴다.
    const sw = 256, sh = 72, px = pixels(skyT.image, sw, sh); let best = -1, bu = 0; const hz = [0, 0, 0];
    for (let y = 0; y < 62; y++) for (let x = 0; x < sw; x++) { const i = (y * sw + x) * 4, l = px[i] + px[i + 1] + px[i + 2]; if (l > best) { best = l; bu = (x + 0.5) / sw; } }
    for (let x = 0; x < sw; x++) { const i = (60 * sw + x) * 4; for (let k = 0; k < 3; k++) hz[k] += lin(px[i + k]) / sw; }
    skyU.tSky.value = skyT; skyU.uGain.value = P.gain; skyU.uTint.value.setRGB(...(P.skyTint || [1, 1, 1])); skyU.uShift.value = bu - (Math.atan2(lightDir.z, lightDir.x) / 6.2831853 + 0.5);
    { const k = skyU.uTint.value; fogColor.setRGB(hz[0] * P.gain * k.r, hz[1] * P.gain * k.g, hz[2] * P.gain * k.b); } scene.fog.color.copy(fogColor);
    G.tex.value = ground; G.mean.value.fromArray(meanOf(ground.image)); G.grass.value = grass; if (grass) G.gmean.value.fromArray(meanOf(grass.image)); G.gk.value = P.ground === 'snow' || !grass ? 0 : 1; G.on.value = 1;
    tuftMat.map = tuft || null; tuftMat.color.set(P.tuft || 0).multiplyScalar(1.5 / Math.max(0.4, P.exp)); tuftMat.needsUpdate = true; if (!tufts) placeTufts();
    fill.intensity = P.fill || 0.7; { const m = plainWater.material; m.roughness = P.lake ? P.lake[0] : 0.22; m.envMapIntensity = P.lake ? P.lake[1] : 1; SHORE.uShoreK.value = P.shoreK ?? 0.6; SHORE.uShoreCol.value.set(P.shore); SHORE.uShoreS.value = /fir/.test(P.tree) ? 1 : 0.15; skyU.uSoft.value = key === 'night' ? 0.012 : 0; } grade.uniforms.uWarm.value = key === 'snow' ? 0 : 1; if (key === 'snow') RU.uSunColor.value.setScalar(0.03);
    normal.repeat.set(LAND * 62 / 220, 560 * 62 / 220); terrainMat.normalMap = normal; terrainMat.normalScale.set(0.9, 0.9);
    billMat.map = tree; billMat.color.set(P.tint).multiplyScalar(1 / Math.max(0.4, P.exp)); billMat.needsUpdate = true; placeBills(P.aspect, P.h);
    envPhotoScene.userData.ground.material.color.copy(PAL.dirt).multiplyScalar(0.35 * P.gain);
    if (envRT) envRT.dispose(); envRT = pmrem.fromScene(envPhotoScene, 0, 0.1, 100); envMap = envRT.texture;
    sun.color.set(P.sun[0]); sun.intensity = P.sun[1]; hemiBase = P.hemi; renderer.toneMappingExposure = P.exp;
    apply();
  } catch { dropPhoto(); apply(); }
  photoSettled = true;
}

const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };

/* ---------- 왼쪽으로 지나가는 자동차 한 대 ---------- */
const car = new THREE.Group();
const paint = new THREE.MeshPhysicalMaterial({ color: 0xb3121b, roughness: 0.35, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.05 });
const glass = new THREE.MeshPhysicalMaterial({ color: 0x0c1418, roughness: 0.05, metalness: 0.2 });
const tire = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
car.add(mesh(new THREE.BoxGeometry(4.3, 0.72, 1.85), paint, 0, 0.78, 0));
car.add(mesh(new THREE.BoxGeometry(2.3, 0.62, 1.65), glass, 0.15, 1.42, 0));
const wheels = [];
for (const [x, z] of [[-1.35, -0.92], [-1.35, 0.92], [1.35, -0.92], [1.35, 0.92]]) {
  const w = mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 20), tire, x, 0.38, z); w.rotation.x = Math.PI / 2; car.add(w); wheels.push(w);
}
const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1d6, emissiveIntensity: 14 });
const tailMat = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff1a10, emissiveIntensity: 9 });
for (const z of [-0.65, 0.65]) { car.add(mesh(new THREE.BoxGeometry(0.06, 0.16, 0.36), headMat, -2.17, 0.86, z)); car.add(mesh(new THREE.BoxGeometry(0.06, 0.13, 0.4), tailMat, 2.17, 0.9, z)); }
scene.add(car);

/* ---------- 파티클 (꽃가루·반딧불) ---------- */
const PCOUNT = 900;
const pg = new THREE.BufferGeometry();
{ const pos = new Float32Array(PCOUNT * 3), seed = new Float32Array(PCOUNT);
  for (let i = 0; i < PCOUNT; i++) { pos[i * 3] = (Math.random() - 0.5) * 220; pos[i * 3 + 1] = 0.5 + Math.random() * 20; pos[i * 3 + 2] = -90 + Math.random() * 155; seed[i] = Math.random(); }
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1)); }
const pmat = new THREE.ShaderMaterial({
  uniforms: { uTime: U.time, uPR: { value: pixelRatio }, uCenter: { value: new THREE.Vector3() }, uColor: { value: new THREE.Vector3(1, 0.78, 0.42) }, uGlow: { value: 2.6 }, uFall: { value: 0 }, uSize: { value: 1 }, uHero: { value: new THREE.Vector3(0, -99, 0) }, uDim: { value: 1 } },
  vertexShader: `attribute float aSeed; uniform float uTime; uniform float uPR; uniform vec3 uCenter; uniform float uFall; uniform float uSize; uniform vec3 uHero; varying float vA;
    void main(){ vec3 p = position;
      p.x = mod(p.x - uCenter.x + 110.0, 220.0) - 110.0 + uCenter.x;
      p.y = mod(p.y - 0.5 - uTime * uFall * (0.6 + aSeed), 20.0) + 0.5;
      p.x += sin(uTime * 0.3 + aSeed * 6.0) * 2.0; p.y += sin(uTime * 0.5 + aSeed * 10.0); p.z += cos(uTime * 0.25 + aSeed * 4.0) * 2.0;
      vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
      gl_PointSize = min((2.0 + aSeed * 3.0) * uSize * uPR * (60.0 / -mv.z), 10.0 * uPR) * smoothstep(1.2, 1.8, length(p.xz - uHero.xz)) * smoothstep(1.5, 3.0, -mv.z);
      vA = uFall > 0.0 ? 0.9 : 0.5 + 0.5 * sin(uTime * 2.0 + aSeed * 40.0); }`,
  fragmentShader: `uniform vec3 uColor; uniform float uGlow; uniform float uDim; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA; gl_FragColor = vec4(uColor * uGlow, a * uDim); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
});
const particles = new THREE.Points(pg, pmat);
scene.add(particles);

/* ---------- 후처리: 볼류메트릭 라이트, 블룸, 모션 블러, 컬러 그레이딩 ---------- */
const composer = new EffectComposer(renderer);
composer.setPixelRatio(pixelRatio);
composer.addPass(new RenderPass(scene, camera));
const godrays = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uSun: { value: new THREE.Vector2(0.5, 0.5) }, uVis: { value: 1 }, uStrength: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uSun; uniform float uVis; uniform float uStrength; varying vec2 vUv;
    // 숫자가 아닌 픽셀 하나가 블룸을 거치면 검은 사각형으로 번진다 — 여기서 걸러 낸다.
    vec3 safe(vec3 c) { return all(lessThan(abs(c), vec3(6.0e4))) ? c : vec3(0.0); }
    void main(){
      vec3 base = safe(texture2D(tDiffuse, vUv).rgb);
      if (uStrength * uVis <= 0.0) { gl_FragColor = vec4(base, 1.0); return; }
      vec2 delta = (vUv - uSun) / 72.0; vec2 p = vUv; vec3 acc = vec3(0.0); float decay = 1.0;
      for (int i = 0; i < 72; i++) { p -= delta; vec3 s = safe(texture2D(tDiffuse, p).rgb); float l = max(dot(s, vec3(0.299, 0.587, 0.114)) - 4.0, 0.0); acc += min(s, vec3(40.0)) * l * decay; decay *= 0.955; }
      gl_FragColor = vec4(base + acc * 0.0009 * uStrength * uVis, 1.0);
    }`
});
composer.addPass(godrays);
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.28, 0.5, 2.5);
composer.addPass(bloom);
const blur = new AfterimagePass(0.68);
composer.addPass(blur);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: U.time, uWarm: { value: 1 }, uPx: { value: new THREE.Vector2(1 / 400, 1 / 400) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform float uWarm; uniform vec2 uPx; varying vec2 vUv;
    const vec3 LU = vec3(0.299, 0.587, 0.114);
    vec3 tap(vec2 o) { return texture2D(tDiffuse, vUv + o * uPx).rgb; }
    // 톤을 입힌 뒤의 계단을 푼다(FXAA). MSAA 는 밝은 하늘과 어두운 나무가 맞닿은 곳에서 잘 안 듣는다.
    vec3 smoothEdge() {
      vec3 m = texture2D(tDiffuse, vUv).rgb; float M = dot(m, LU), a = dot(tap(vec2(-1.0, -1.0)), LU), b = dot(tap(vec2(1.0, -1.0)), LU), c = dot(tap(vec2(-1.0, 1.0)), LU), d = dot(tap(vec2(1.0, 1.0)), LU);
      float lo = min(M, min(min(a, b), min(c, d))), hi = max(M, max(max(a, b), max(c, d)));
      if (hi - lo < max(0.06, hi * 0.25)) return m;
      vec2 dir = vec2(-((a + b) - (c + d)), (a + c) - (b + d));
      dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((a + b + c + d) * 0.03125, 0.0078)), -4.0, 4.0);
      vec3 A = 0.5 * (tap(dir * -0.16667) + tap(dir * 0.16667)), B = A * 0.5 + 0.25 * (tap(dir * -0.5) + tap(dir * 0.5)); float lb = dot(B, LU);
      return lb < lo || lb > hi ? A : B;
    }
    void main(){
      vec3 c = smoothEdge();
      c *= mix(vec3(0.97, 1.0, 1.05), vec3(1.05, 1.0, 0.93), uWarm);
      c += vec3(0.0, 0.012, 0.035) * (1.0 - c);
      float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, 1.05);
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.35);
      vec2 d = vUv - 0.5; c *= 1.0 - dot(d, d) * 0.85;
      float g = fract(sin(dot(vUv * vec2(1280.0, 720.0) + fract(uTime) * 91.0, vec2(12.9898, 78.233))) * 43758.5453);
      c += (g - 0.5) * 0.022;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`
});
grade.uniforms.uTime = U.time;
composer.addPass(grade);

/* ---------- 맵(런닝머신 배경) ---------- */
const MAPS = {
  sunset: { name: '노을 호숫가', sun: [4.5, 0.18], sky: [6, 2.2, 0.006], light: [0xffc48a, 3.2], lightAt: null, hemi: [0x9cbad6, 0x5a4430, 0.35], fog: [0xd7a77c, 0.0018], exp: 0.62,
    pal: { sand: 0xc8b088, grass: 0x5a7a2e, grass2: 0x3f5a22, rock: 0x7d7369, dirt: 0x9a7652, mud: 0x4a3a2a }, leaf: [0x3d6b2a, 0xb8e05a], water: [0x0a2633, 1, 0xffbf80],
    part: { color: [1, 0.78, 0.42], glow: 1.2, fall: 0, size: 0.45 }, stars: false },
  snow: { name: '눈 내리는 숲', sun: [12, -0.7], sky: [12, 1.2, 0.012], light: [0xe2eaff, 1.7], lightAt: null, hemi: [0xdfe8f5, 0x7d8a99, 0.7], fog: [0xc6d0db, 0.0065], exp: 0.55,
    pal: { sand: 0xdde2e8, grass: 0xf0f4f8, grass2: 0xd9e1ea, rock: 0x6c7178, dirt: 0xc4beb6, mud: 0x8d949c }, leaf: [0x2c4636, 0xd6ecff], water: [0x34505f, 0.25, 0xffffff],
    part: { color: [1, 1, 1], glow: 0.8, fall: 1.7, size: 1.3 }, stars: false },
  spring: { name: '벚꽃 강변', sun: [34, 0.9], sky: [2, 1.6, 0.003], light: [0xfff3e2, 2.9], lightAt: null, hemi: [0xbcd6ff, 0x5a6a3a, 0.35], fog: [0xd3e3f2, 0.0016], exp: 0.55,
    pal: { sand: 0xd8c9a2, grass: 0x6e9a3c, grass2: 0x4e7d2c, rock: 0x857b70, dirt: 0xa98a64, mud: 0x5b4a36 }, leaf: [0xf0a6c2, 0xffd3e2], water: [0x1b5468, 1, 0xfff4e0],
    part: { color: [1, 0.7, 0.82], glow: 1.2, fall: 0.6, size: 2.2 }, stars: false },
  night: { name: '달밤 호수', sun: [-5, 0.18], sky: [2, 0.6, 0.004], light: [0xa9c0ff, 1.4], lightAt: [32, -0.75], hemi: [0x3a4c78, 0x141a26, 0.9], fog: [0x101a2e, 0.0026], exp: 1.25,
    pal: { sand: 0x8a8070, grass: 0x3d5a2c, grass2: 0x2c4422, rock: 0x5e5a56, dirt: 0x76624c, mud: 0x3a3026 }, leaf: [0x23402a, 0x7fb874], water: [0x04101c, 1, 0xbfd0ff],
    part: { color: [0.75, 1, 0.45], glow: 1.8, fall: 0, size: 0.55 }, stars: true }
};
const lightDir = new THREE.Vector3();
const dirFrom = (v, elDeg, az) => { const el = THREE.MathUtils.degToRad(elDeg); return v.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize(); };
let envRT = null, mapKey = 'sunset';
const stars = (() => {
  const n = 1600, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = Math.random() * 6.283, v = Math.random() * 0.95 + 0.04; const r = 3000; pos[i * 3] = Math.cos(u) * Math.sqrt(1 - v * v) * r; pos[i * 3 + 1] = v * r; pos[i * 3 + 2] = Math.sin(u) * Math.sqrt(1 - v * v) * r; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 }));
  p.visible = false; scene.add(p); return p;
})();
function setMap(key) {
  const M = MAPS[key]; mapKey = key; 
  dirFrom(sunDir, M.sun[0], M.sun[1]);
  if (M.lightAt) dirFrom(lightDir, M.lightAt[0], M.lightAt[1]); else lightDir.copy(sunDir);
  for (const s of [sky, envSky]) { const u = s.material.uniforms; [u.turbidity.value, u.rayleigh.value, u.mieCoefficient.value] = M.sky; u.sunPosition.value.copy(sunDir); }
  if (envRT) envRT.dispose();
  envRT = pmrem.fromScene(envScene); envMap = envRT.texture;
  sun.color.set(M.light[0]); sun.intensity = M.light[1];
  hemi.color.set(M.hemi[0]); hemi.groundColor.set(M.hemi[1]); hemiBase = M.hemi[2];
  fogColor.set(M.fog[0]); scene.fog.color.copy(fogColor); scene.fog.density = M.fog[1];
  renderer.toneMappingExposure = M.exp;
  // 눈 맵은 흐린 하늘 전체가 밝아 빛줄기가 화면을 하얗게 덮는다 → 빛줄기 끄고 번짐도 줄인다
  godrays.uniforms.uStrength.value = key === "snow" ? 0 : 1; bloom.strength = key === "snow" ? 0.12 : 0.28;
  for (const k in M.pal) PAL[k].set(M.pal[k]);
  leafMat.color.set(M.leaf[0]); leafMat.userData.sss.value.set(M.leaf[1]);
  RU.uDeep.value.set(M.water[0]); waterNormalBase = M.water[1]; RU.uSunColor.value.set(M.water[2]); RU.uSunDir.value.copy(lightDir);
  const P = pmat.uniforms; P.uColor.value.fromArray(M.part.color); P.uGlow.value = M.part.glow; P.uFall.value = M.part.fall; P.uSize.value = M.part.size;
  stars.visible = M.stars;
  noiseBuilt = null;
  // 이전 맵 사진은 내려놓고, 새 사진이 올 때까지 그려 낸 풍경을 보인다.
  if (photo && photo.key !== key) dropPhoto();
  fill.intensity = 0.7; grade.uniforms.uWarm.value = 1;
  tintAvatar();
  apply();
  loadPhoto(key);
}

/* ---------- 효과 스위치(화질 단계가 끈다) ---------- */
const on = { noise: true, normal: true, hdri: true, lake: true, reflect: true, sss: true, particles: true, volumetric: true, car: true, blur: false, grade: true, bloom: true };
let noiseBuilt = null;
function apply() {
  if (noiseBuilt !== on.noise) { buildTerrain(on.noise); placeTrees(on.noise); noiseBuilt = on.noise; }
  leaves.visible = trunks.visible = !photo; if (bills) bills.visible = !!photo; if (tufts) tufts.count = tier < 2 ? tufts.userData.n : Math.min(tufts.userData.n, 4500), tufts.visible = !!photo && !!photo.got[5] && G.gk.value > 0 && on.particles;
  terrainMat.normalMap = !on.normal ? null : photo ? photo.got[2] : tNormal; terrainMat.needsUpdate = true;
  plainWater.material.normalMap = on.normal ? plainWaterNormal : null; plainWater.material.needsUpdate = true;
  RU.uNormalAmt.value = on.normal ? waterNormalBase : 0;
  sky.visible = on.hdri && !photo; skyPhoto.visible = !!photo; stars.visible = MAPS[mapKey].stars && !photo;
  scene.environment = on.hdri ? envMap : null;
  scene.background = on.hdri || photo ? null : fogColor;
  hemi.intensity = on.hdri ? hemiBase : hemiBase + 0.85;
  reflector.visible = on.lake && on.reflect;
  plainWater.visible = on.lake && !on.reflect;
  U.sss.value = on.sss ? 1 : 0;
  particles.visible = on.particles;
  godrays.enabled = on.volumetric || on.bloom;
  car.visible = on.car && !photo;   // 상자 자동차는 사진 풍경에 안 어울린다
  blur.enabled = on.blur;
  grade.enabled = on.grade;
  bloom.enabled = on.bloom;
}
function setQuality(pr, shadows, aa) {
  // 후처리 화면에는 브라우저 계단 줄이기가 안 걸려서 직접 켠다.
  for (const rt of [composer.renderTarget1, composer.renderTarget2]) if (rt.samples !== aa) { rt.samples = aa; rt.dispose(); }
  pixelRatio = pr; renderer.setPixelRatio(pr); composer.setPixelRatio(pr); pmat.uniforms.uPR.value = pr;
  renderer.shadowMap.enabled = shadows; sun.castShadow = shadows;
  scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
  resize();
}
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let playing = !reduce.matches;
reduce.addEventListener('change', () => { playing = !reduce.matches; });
function resize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
  reflector.getRenderTarget().setSize(Math.round(innerWidth * pixelRatio * 0.5), Math.round(innerHeight * pixelRatio * 0.5));
  renderer.getDrawingBufferSize(grade.uniforms.uPx.value); grade.uniforms.uPx.value.set(1 / grade.uniforms.uPx.value.x, 1 / grade.uniforms.uPx.value.y);
}
addEventListener('resize', resize);

/* ---------- 같이 뛰는 친구 ---------- */
const chars = {}; let hero = null;
/* VRM 아바타 (pixiv VRM1 샘플, 상업 사용·수정 허용) — 달리기·응원은 뼈를 직접 돌려 만든다 */
const vrmLoader = new GLTFLoader(); 
/* 미나는 Microsoft Rocketbox(MIT)라 VRM 표준 라이선스 주소가 아니다. */
const LICENSES = ["https://vrm.dev/licenses/1.0/", "https://github.com/microsoft/Microsoft-Rocketbox/blob/master/LICENSE.md"];
vrmLoader.register((p) => new VRMLoaderPlugin(p, { metaPlugin: new VRMMetaLoaderPlugin(p, { acceptLicenseUrls: LICENSES }) }));
/* 출처·이용 조건은 tools/treadmill-scene/README.md. VRM 은 glb 와 같은 형식이라 확장자만 glb. */
const AVATARS = { Avatar: "models/haru.glb", Sera: "models/sera.glb", Mina: "models/mina4.glb" };
function loadAvatar(key = "Avatar") {
  if (chars[key] && chars[key].loading) return;
  chars[key] = { loading: true, root: new THREE.Group() };
  vrmLoader.load(AVATARS[key], (g) => {
    const vrm = g.userData.vrm;
    const vrm0 = vrm.meta && vrm.meta.metaVersion === "0";
    if (vrm0) VRMUtils.rotateVRM0(vrm);
    VRMUtils.removeUnnecessaryVertices(g.scene); VRMUtils.combineSkeletons(g.scene);
    vrm.scene.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) if (m.map) m.map.anisotropy = 4; o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
      for (const m of [].concat(o.material)) { if (!m || !m.isMToonMaterial) continue;
        const nm = m.name || "";
        m.parametricRimColorFactor.setRGB(0.55, 0.35, 0.2); m.parametricRimFresnelPowerFactor = 4.5; m.parametricRimLiftFactor = 0; m.rimLightingMixFactor = 0.6;
        if (/Bottoms|Shoes/.test(nm)) { m.parametricRimColorFactor.setRGB(0, 0, 0); if (m.matcapFactor) m.matcapFactor.setRGB(0, 0, 0); }
        if (/_SKIN/.test(nm)) m.shadeColorFactor.setRGB(0.86, 0.62, 0.58);
        if (/Tops/.test(nm)) { m.shadeColorFactor.setRGB(0.82, 0.80, 0.88); m.color.multiplyScalar(0.88); }
        m.shadingToonyFactor = 0.9; m.shadingShiftFactor = 0;
        if (/Tops/.test(nm)) { m.shadingToonyFactor = 0.8; m.shadingShiftFactor = -0.05; }
        if (m.isOutline && /Face|Eye|Brow|Mouth/.test(nm)) { m.outlineWidthFactor = 0; }
        else if (m.isOutline) { m.outlineWidthMode = "screenCoordinates"; m.outlineWidthFactor = 0.0035; m.outlineColorFactor.setRGB(0.18, 0.1, 0.08); m.outlineLightingMixFactor = 0.5; }
        m.userData.base = { rim: m.parametricRimColorFactor.clone(), mix: m.rimLightingMixFactor, col: m.color.clone(), ol: m.outlineColorFactor ? m.outlineColorFactor.clone() : null };
        m.needsUpdate = true; } });
    const holder = new THREE.Group(); holder.add(vrm.scene); holder.rotation.y = Math.PI / 2;
    const k = 1.0; vrm.scene.scale.setScalar(k);
    { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const x = cv.getContext("2d"); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.55, depthWrite: false })); blob.renderOrder = 1; blob.scale.set(1, 0.6, 1);
      blob.rotation.x = -Math.PI / 2; blob.position.y = 0.02; holder.add(blob); holder.userData.blob = blob;
      holder.userData.feet = [0, 1].map(() => { const f = new THREE.Mesh(blob.geometry, blob.material.clone()); f.rotation.x = -Math.PI / 2; f.scale.set(0.26, 0.44, 1); f.renderOrder = 2; holder.add(f); return f; }); }
    scene.add(holder);
    if (key === 'Mina') dressMina(vrm);
    const B = (n) => vrm.humanoid.getNormalizedBoneNode(n);
    if (key !== "Avatar") vrm.scene.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (!m || !m.isMToonMaterial || !m.userData.base) continue;
      const hair = /HAIR/i.test(m.name); m.parametricRimColorFactor.setRGB(0.45, 0.3, 0.2); m.rimLightingMixFactor = hair ? 0.3 : 0.35; m.outlineLightingMixFactor = 0.3;
      if (/_SKIN/.test(m.name)) m.shadeColorFactor.setRGB(0.84, 0.6, 0.58);
      m.userData.base.rim.copy(m.parametricRimColorFactor); m.userData.base.mix = m.rimLightingMixFactor; } });
    let legK = 1; { vrm.scene.updateMatrixWorld(true); const a = new THREE.Vector3(), b = new THREE.Vector3();
      const hip = vrm.humanoid.getRawBoneNode("leftUpperLeg"), ft = vrm.humanoid.getRawBoneNode("leftFoot");
      if (hip && ft) { hip.getWorldPosition(a); ft.getWorldPosition(b); const len = a.y - b.y; legK = Math.min(1, 0.78 / len); } }
    if (key !== "Avatar") vrm.scene.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (!m || !m.isMToonMaterial || !m.userData.base) continue;
      const c = m.color, luma = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, hair = /HAIR/i.test(m.name);
      if (luma < 0.06 && !/EYE|Face|Brow|Mouth/i.test(m.name)) { c.lerp(new THREE.Color(0x2e3038), 0.85); m.shadeColorFactor.copy(c).multiplyScalar(0.65); m.parametricRimColorFactor.setRGB(0.35, 0.38, 0.45); m.rimLightingMixFactor = 0.3; }
      else m.rimLightingMixFactor = (hair ? 0.3 : 0.35) * Math.min(1, Math.max(0.2, luma * 2));
      if (key === "Sera") m.outlineLightingMixFactor = 0.2;
      if (key === "Sera" && hair) { m.parametricRimColorFactor.setRGB(0.5, 0.45, 0.42); m.shadeColorFactor.setRGB(0.78, 0.8, 0.88); }
      m.userData.base.rim.copy(m.parametricRimColorFactor); m.userData.base.mix = m.rimLightingMixFactor; m.userData.base.col.copy(m.color); } });
    chars[key] = { root: holder, vrm, B, vrm0, legK, cheering: false, avatar: true, w: 0 };
    // 받는 사이 다른 친구로 바꿨으면 버린다 — 지금 뛰는 친구는 건드리지 않는다.
    if (current !== key) { dropChar(key); return; }
    tintAvatar();
    for (const k2 in chars) chars[k2].root.visible = false;
    hero = chars[key]; hero.root.visible = true; tell('char', { key });
  }, undefined, () => { delete chars[key]; if (current === key) current = null; tell('charError', { key }); });
}
/* ---------- 미나: 머리카락 결 반사, 표정, 눈길, 찰랑이는 머리 ---------- */
function dressMina(vrm) {
  vrm.scene.traverse((o) => { if (!o.isMesh || !/Strand|Hair/.test(o.material.name)) return; const m = o.material; m.alphaToCoverage = true;
    if (m.name !== 'Strand') return;
    // 머리카락은 가닥 방향으로 길게 빛난다.
    o.material = new THREE.MeshPhysicalMaterial({ name: 'Strand', map: m.map, roughness: 0.46, metalness: 0, alphaTest: 0.32, alphaToCoverage: true, side: THREE.DoubleSide, anisotropy: 0.8, specularIntensity: 0.55, envMapIntensity: 0.55 }); m.dispose(); });
}
const near = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
/** 불규칙한 눈 깜빡임, 숨에 맞춰 벌어지는 입, 가끔 이쪽을 보고 웃기. */
function faceLife(h, em, cheerW, dt) {
  const F = h.face ??= { t: 0, blinkAt: 1.5, blink: -1, lookAt: 5, look: 0, lookW: 0, sx: 0, sy: 0, sacAt: 1, ex: 0, ey: 0, smile: 0.3, yaw: 0 };
  F.t += dt;
  if (F.t > F.blinkAt) { F.blink = 0; F.blinkAt = F.t + (Math.random() < 0.15 ? 0.32 : 2 + Math.random() * 3.6); }
  let bl = 0; if (F.blink >= 0) { const was = F.blink; F.blink += dt / 0.2; bl = F.blink < 0.35 ? F.blink / 0.35 : Math.max(0, 1 - (F.blink - 0.35) / 0.65); if (was < 0.35 && F.blink >= 0.35) { bl = 1; F.blink = Math.min(F.blink, 0.5); }   // 느린 화면에서도 한 번은 꼭 감긴다
    if (F.blink >= 1) F.blink = -1; }
  if (F.t > F.lookAt) { F.look = F.t + 1.8 + Math.random() * 1.2; F.lookAt = F.look + 8 + Math.random() * 8; }
  const looking = F.t < F.look; F.lookW = near(F.lookW, looking ? 1 : 0, looking ? 5 : 3.5, dt);
  if (F.t > F.sacAt) { F.sx = (Math.random() - 0.5) * 0.2; F.sy = (Math.random() - 0.5) * 0.09; F.sacAt = F.t + 0.7 + Math.random() * 2; }
  F.smile = near(F.smile, Math.max(looking ? 0.95 : 0.42 + 0.12 * Math.sin(F.t * 0.37), cheerW), 4, dt);
  const effort = smooth(1.8, 4.5, speed) * (1 - h.idle), breath = 0.5 + 0.5 * Math.sin(F.t * Math.PI * 2 * lerp(0.28, 0.72, effort));
  em.setValue('happy', F.smile); em.setValue('relaxed', 0.8 * (1 - cheerW)); em.setValue('ih', (0.12 + breath * lerp(0.12, 0.6, effort)) * (1 - 0.4 * F.smile)); em.setValue('aa', cheerW * 0.55);
  em.setValue('surprised', Math.max(cheerW * 0.6, 0.05 + 0.05 * Math.sin(F.t * 0.61 + 1) + F.lookW * 0.18)); em.setValue('blink', Math.min(1, bl) * (1 - 0.6 * cheerW));
}
const hv = new THREE.Vector3(), hq = new THREE.Quaternion(), UPY = new THREE.Vector3(0, 1, 0), AXX = new THREE.Vector3(1, 0, 0);
function turnHead(h, dt) {
  const F = h.face, B = h.B; hv.copy(camera.position); h.root.updateWorldMatrix(true, false); h.root.worldToLocal(hv);
  const far = view === 'fp' ? 1.35 : 1;   // 뒤에서 볼 땐 어깨 너머로 더 돌아본다
  const want = Math.max(-1.25, Math.min(1.25, Math.atan2(hv.x, hv.z))) * far * F.lookW; F.yaw = near(F.yaw, want, 7, dt);
  for (const [n, k] of [['upperChest', 0.12], ['neck', 0.3], ['head', 0.38]]) { const b = B(n); if (b) b.quaternion.premultiply(hq.setFromAxisAngle(UPY, F.yaw * k)); }
  F.ex = near(F.ex, F.sx * (1 - F.lookW) + F.yaw * 0.2, 28, dt); F.ey = near(F.ey, F.sy * (1 - F.lookW), 28, dt);
  for (const n of ['leftEye', 'rightEye']) { const b = B(n); if (b) b.quaternion.setFromAxisAngle(UPY, Math.max(-0.4, Math.min(0.4, F.ex))).multiply(hq.setFromAxisAngle(AXX, F.ey)); }
}
/* 묶은 머리·옆머리: 끝에 추를 단 줄처럼 관성으로 흔들고, 달리는 만큼 바람에 눕힌다. */
const sA = new THREE.Vector3(), sB = new THREE.Vector3(), sQ = new THREE.Quaternion();
// 뼈, 늘어진 방향, 길이, 바람, 목 앞으로 못 오게, 최대 각도(라디안), 감쇠
const SWAY = [['MinaPony', [0.03, -0.94, -0.33], 0.2, 1, -0.16, 0, 3.2], ['MinaLock0', [0, -1, 0], 0.1, 0.45, null, 0.6, 7], ['MinaLock1', [0, -1, 0], 0.1, 0.45, null, 0.6, 7]];
function swayHair(h, dt) {
  h.sway ??= SWAY.map(([n, d, len, wind, back, max, damp]) => ({ max, damp, b: h.vrm.scene.getObjectByName(n), d: new THREE.Vector3(...d).normalize(), len, wind, back, p: null, v: new THREE.Vector3() }));
  h.root.updateMatrixWorld(true); const air = 1.1 * speed * (1 - h.idle);
  for (const o of h.sway) {
    if (!o.b) continue;
    h.root.worldToLocal(o.b.getWorldPosition(sA)); o.b.parent.getWorldQuaternion(sQ).premultiply(hq.copy(h.root.quaternion).invert());
    const rest = sB.copy(o.d).applyQuaternion(sQ); if (!o.p) o.p = sA.clone().addScaledVector(rest, o.len);
    const st = Math.min(dt, 0.05), n = Math.max(1, Math.ceil(st / 0.009)), e = st / n;
    for (let i = 0; i < n && e > 0; i++) {
      o.v.y -= 9.8 * e; o.v.z -= air * o.wind * 0.9 * e;
      hv.copy(sA).addScaledVector(rest, o.len).sub(o.p); o.v.addScaledVector(hv, 38 * e); o.v.multiplyScalar(Math.exp(-o.damp * e));
      hv.copy(o.p); o.p.addScaledVector(o.v, e); o.p.sub(sA).setLength(o.len); if (o.back != null) { o.p.z = Math.min(o.p.z, o.back * o.len); o.p.setLength(o.len); }
      if (o.max && o.p.angleTo(rest) > o.max) { o.p.addScaledVector(rest, -o.p.dot(rest)).setLength(o.len * Math.sin(o.max)).addScaledVector(rest, o.len * Math.cos(o.max)); }
      o.p.add(sA); o.v.copy(o.p).sub(hv).divideScalar(e);
    }
    hv.copy(o.p).sub(sA).normalize().applyQuaternion(sQ.invert()); o.b.quaternion.setFromUnitVectors(o.d, hv); o.b.updateMatrixWorld(true);
  }
}
function poseAvatar(h, cheerW, dt) {
  h.idle = (h.idle || 0) + ((running ? 0 : 1) - (h.idle || 0)) * Math.min(1, dt * 6 + (running ? 0 : 0.02));
  const kI = 1 - h.idle;
  const B = h.B, run = (1 - cheerW * 0.1) * kI;
  h.ph = (h.ph || 0) + dt * Math.PI * 2 * (1.4 - 2.6 * cheerW) * kI;       // 분당 약 168걸음
  const ph = h.ph, amp = (0.45 + speed * 0.05) * kI * (1 - 0.2 * cheerW) * (h.legK || 1);
  const leg = (side, o) => {
    const sn = Math.sin(ph + o), cs = Math.cos(ph + o);
    B(side + "UpperLeg").rotation.set(run * (-0.1 - amp * sn + (sn < 0 ? 0.15 * sn : 0)), 0, (side === "left" ? 1 : -1) * 0.07 * cheerW);
    B(side + "LowerLeg").rotation.set(run * (0.35 + 0.18 * Math.max(0, sn) * (h.legK < 1 ? 1 : 0) + 0.25 * Math.max(0, -cs) + 1.3 * (1 - 0.5 * cheerW) * Math.pow(Math.max(0, cs), 1.4)), 0, 0);
    B(side + "Foot").rotation.set(run * (sn < 0 ? -0.35 * sn : -0.15 * sn), 0, 0);
  };
  leg("left", 0); leg("right", Math.PI);
  const s = Math.sin(ph);
  // 팔은 반대쪽 다리와 함께: 왼다리 앞(s>0) → 왼팔 뒤(+x)
  const ca = 1 - cheerW;
  const wave = Math.sin(performance.now() / 150) * 0.45;
  const fw = (v) => (v < 0 ? 0.7 * v : v);   // 앞으로는 덜, 뒤로는 크게
  B("leftUpperArm").rotation.set(amp * 0.95 * fw(s), 0, -1.35);
  B("leftLowerArm").rotation.set(0, -(1.3 + 0.35 * Math.max(0, -s)) * kI - 0.2, 0);
  B("rightUpperArm").rotation.set(ca * amp * 0.95 * fw(-s) - cheerW * 0.3, 0, ca * 1.35 - cheerW * 0.55);
  B("rightLowerArm").rotation.set(0, ca * (1.3 + 0.35 * Math.max(0, s)) * kI + 0.2 * ca + cheerW * 0.3, -cheerW * (1.1 + 0.45 * wave));
  const lh = B("leftHand"), rh = B("rightHand"); if (lh) lh.rotation.set(0, 0, -0.25); if (rh) rh.rotation.set(0, 0, 0.25 * ca + cheerW * 0.3 * wave);
  B("leftShoulder").rotation.set(0, 0, ca * 0.06 * s);
  B("rightShoulder").rotation.set(0, 0, 0.06 * s);
  // 몸통: 골반과 가슴이 반대로 비틀림, 응원 땐 상체만 카메라 쪽으로
  B("hips").rotation.set((0.08 - 0.08 * cheerW) * kI, 0.15 * s * kI, 0);
  B("spine").rotation.set((0.16 - 0.21 * cheerW) * kI, -0.08 * s * kI, 0);
  B("chest").rotation.set(0.03, -0.15 * s * ca * kI, cheerW * 0.08 * Math.sin(2 * wave));
  const uc = B("upperChest"); if (uc) uc.rotation.set(0.05, 0, 0);
  B("neck").rotation.set(-0.12 + 0.17 * cheerW, -cheerW * 0.1, 0);
  B("head").rotation.set(-0.04 - cheerW * 0.08, -cheerW * 0.15, cheerW * 0.12);
  const hip = B("hips"); hip.position.y = (hip.userData.y0 ??= hip.position.y) + (0.05 * Math.abs(Math.cos(ph)) - 0.09) * kI;
  // 손: 느슨한 주먹
  for (const [side, sg] of [["left", -1], ["right", 1]]) {
    for (const f of ["Index", "Middle", "Ring", "Little"]) {
      const p = B(side + f + "Proximal"), m = B(side + f + "Intermediate"), d = B(side + f + "Distal");
      const open = cheerW * (side === "right" ? 1 : 0);
      if (p) p.rotation.set(0, 0, sg * (0.9 * (1 - open) + 0.15 * open));
      if (m) m.rotation.set(0, 0, sg * (1.0 * (1 - open) + 0.1 * open));
      if (d) d.rotation.set(0, 0, sg * 0.6 * (1 - cheerW * (side === "right" ? 1 : 0)));
    }
    const th = B(side + "ThumbMetacarpal"); if (th) th.rotation.set(0, -sg * (0.5 - 0.8 * (side === "right" ? cheerW : 0)), 0);
  }
  const em = h.vrm.expressionManager;
  if (em && h === chars.Mina) faceLife(h, em, cheerW, dt);
  else if (em) { em.setValue("happy", 0.3 + cheerW * 0.7); em.setValue("aa", cheerW * 0.3); const bl = (performance.now() % 3800) < 140 ? 1 : 0; em.setValue("blink", bl * (1 - cheerW)); }
  if (MO) motionPose(h, cheerW, dt);
  if (h.face) turnHead(h, dt);
  if (h.vrm0) { const nb = h.vrm.humanoid.normalizedHumanBones; for (const k in nb) { const r = nb[k].node.rotation; r.x = -r.x; r.z = -r.z; } }
  h.vrm.update(dt);
  if (MO || h !== chars.Avatar) groundAvatar(h, dt);
  if (h === chars.Mina) swayHair(h, dt);
  footShadows(h);
  if (h.vrm0) { const nb = h.vrm.humanoid.normalizedHumanBones; for (const k in nb) { const r = nb[k].node.rotation; r.x = -r.x; r.z = -r.z; } }
}
/* ---------- 촬영한 동작(Microsoft Rocketbox, MIT) ---------- */
let MO = null;
fetch('models/motion2.json').then((x) => (x.ok ? x.json() : null)).then((d) => { MO = d; }).catch(() => {});   // 못 받으면 수식 동작으로 달린다
const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qC = new THREE.Quaternion();
function sampleQ(c, b, at, out) {
  const f = (((at % 1) + 1) % 1) * c.n, i = Math.floor(f) % c.n, j = (i + 1) % c.n, a = c.q[i], z = c.q[j], k = b * 4;
  out.set(a[k], a[k + 1], a[k + 2], a[k + 3]).normalize(); return out.slerp(qC.set(z[k], z[k + 1], z[k + 2], z[k + 3]).normalize(), f - Math.floor(f));
}
const sampleHip = (c, at) => { const f = (((at % 1) + 1) % 1) * c.n, i = Math.floor(f) % c.n; return lerp(c.hip[i], c.hip[(i + 1) % c.n], f - Math.floor(f)); };
/** 걷기↔달리기를 속도로 섞고, 멈추면 숨쉬기로. 응원할 땐 상체를 응원 자세로. */
/* 두 동작을 섞으면 보폭이 중간값이 아니다 → 이 캐릭터가 속도마다 디딘 발을 얼마나 미는지 직접 재서 발이 안 미끄러지게 한다. */
const STRIDE_V = Array.from({ length: 21 }, (_, i) => 0.75 + i * 0.25);
const flipVrm0 = (h) => { if (!h.vrm0) return; const nb = h.vrm.humanoid.normalizedHumanBones; for (const k in nb) { const r = nb[k].node.rotation; r.x = -r.x; r.z = -r.z; } };
function measureStride(h) {
  const keep = [speed, h.idle, h.mp, h.ip], N = 40, hum = h.vrm.humanoid, out = [], p = new THREE.Vector3(); h.stride = STRIDE_V.map(() => 2);
  for (const v of STRIDE_V) {
    speed = v; h.idle = 0; const tr = [[], []];
    for (let i = 0; i < N; i++) {
      h.mp = i / N; motionPose(h, 0, 0); flipVrm0(h); hum.update(); h.root.updateMatrixWorld(true);
      ['left', 'right'].forEach((sd, k) => { const n = hum.getRawBoneNode(sd + 'Toes') || hum.getRawBoneNode(sd + 'Foot'); n.getWorldPosition(p); h.root.worldToLocal(p); tr[k].push([p.y, p.z]); });
      flipVrm0(h);
    }
    // 땅에 닿아 있는 동안(가장 낮은 곳에서 2.5cm 안) 발끝이 뒤로 밀린 평균 — 앞으로 나가는 방향은 캐릭터마다 같다(+z).
    let sum = 0, cnt = 0; const lo = Math.min(...tr.flat().map((x) => x[0]));
    for (const a of tr) a.forEach((x, i) => { if (x[0] < lo + 0.025) { sum += (a[(i + N - 1) % N][1] - x[1]) * N; cnt++; } });
    out.push(Math.max(0.6, Math.abs(sum / cnt)));
  }
  [speed, h.idle, h.mp, h.ip] = keep; return out;
}
const B0 = (h) => { const hip = h.B('hips'); return (hip.userData.y0 ??= hip.position.y); };
function motionPose(h, cheerW, dt) {
  const { run, fast, walk, idle } = MO.clips, w = smooth(1.55, 2.15, speed), f = smooth(2.8, 5.0, speed), still = h.idle;
  if (!h.stride) h.stride = measureStride(h);
  const at0 = Math.min(STRIDE_V.length - 1.001, Math.max(0, (speed - STRIDE_V[0]) / 0.25)), i0 = Math.floor(at0);
  const cps = Math.min(2, speed / lerp(h.stride[i0], h.stride[i0 + 1], at0 - i0));
  h.mp = (h.mp || 0) + dt * cps * (1 - still); h.ip = (h.ip || 0) + dt / idle.dur;
  const B = h.B, at = (c) => h.mp + c.lead;   // 왼발이 가장 앞일 때를 0 으로 맞춰야 섞을 때 다리가 엉키지 않는다
  MO.bones.forEach((n, b) => {
    const node = B(n); if (!node) return;
    sampleQ(walk, b, at(walk), qA).slerp(sampleQ(run, b, at(run), qB), w).slerp(sampleQ(fast, b, at(fast), qB), /Arm|Hand/.test(n) ? f * 0.2 : f).slerp(sampleQ(idle, b, h.ip, qB), still);
    const upper = !/Leg|Foot|Toes|hips/.test(n);
    if (upper && cheerW > 0.001) qA.slerp(node.quaternion, cheerW);
    node.quaternion.copy(qA);
  });
  const hip = B('hips'); hip.position.y = B0(h) * lerp(lerp(lerp(sampleHip(walk, at(walk)), sampleHip(run, at(run)), w), sampleHip(fast, at(fast)), f), sampleHip(idle, h.ip), still);
}
const fp = new THREE.Vector3();
/** 발밑 그림자 — 발이 땅에 가까울수록 진하다. */
function footShadows(h) {
  const list = h.root.userData.feet; if (!list) return; h.root.updateMatrixWorld(true);
  ['left', 'right'].forEach((side, i) => { const n = h.vrm.humanoid.getRawBoneNode(side + 'Foot'); if (!n) return;
    n.getWorldPosition(fp); h.root.worldToLocal(fp); list[i].position.set(fp.x, 0.025, fp.z + 0.06); list[i].material.opacity = 0.85 * (1 - smooth(0.1, 0.4, fp.y)); });
}
function groundAvatar(h, dt) {
  const hum = h.vrm.humanoid; h.root.updateMatrixWorld(true);
  const toe = hum.getRawBoneNode("leftToes") ? "Toes" : "Foot", sole = toe === "Toes" ? 0.025 : 0.075;
  let low = Infinity; const v = new THREE.Vector3();
  for (const side of ["left", "right"]) { const n = hum.getRawBoneNode(side + toe); if (n) { n.getWorldPosition(v); low = Math.min(low, v.y); } }
  if (!isFinite(low)) return;
  const local = low - h.root.position.y - h.vrm.scene.position.y;
  h.fm = h.fm == null ? local : Math.min(h.fm + dt * 0.12, local);   // 한 걸음 동안의 최저점(천천히 풀림)
  const target = sole - h.fm; h.gy = h.gy == null ? target : h.gy + (target - h.gy) * Math.min(1, dt * 4);
  h.vrm.scene.position.y = h.gy;
}
function tintAvatar() {
  for (const key in chars) tintOne(chars[key]);
}
function tintOne(a) {
  if (!a || !a.vrm) return; const snow = mapKey === "snow";
  const bl = a.root.userData.blob; if (bl) { bl.material.color.setRGB(snow ? 0.18 : 0, snow ? 0.22 : 0, snow ? 0.35 : 0); bl.material.opacity = snow ? 0.6 : 0.55; }
  a.vrm.scene.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { const b = m && m.userData.base; if (!b) continue;
    if (snow && /HAIR/.test(m.name)) { m.parametricRimColorFactor.setRGB(0.5, 0.45, 0.45); m.rimLightingMixFactor = 0.3; }
    else if (snow && !/Bottoms|Shoes/.test(m.name)) { m.parametricRimColorFactor.setRGB(0.35, 0.45, 0.65); m.rimLightingMixFactor = 0.5; } else { m.parametricRimColorFactor.copy(b.rim); m.rimLightingMixFactor = b.mix; }
    m.color.copy(b.col); if (snow && /Tops/.test(m.name)) m.color.multiplyScalar(0.95);
    if (b.ol) { if (snow) m.outlineColorFactor.setRGB(0.2, 0.12, 0.1); else m.outlineColorFactor.copy(b.ol); } } });
}
/* 바꾼 친구는 바로 내려놓는다 — 모델 하나가 텍스처까지 수십 MB. */
function dropChar(key) {
  const c = chars[key]; delete chars[key];
  if (hero === c) hero = null;
  scene.remove(c.root); VRMUtils.deepDispose(c.root);
}
function setChar(name) {
  if (!(name in AVATARS)) name = "Mina";
  current = name;
  for (const k in chars) if (k !== name && chars[k].vrm) dropChar(k);
  if (chars[name] && chars[name].vrm) { hero = chars[name]; hero.root.visible = true; tell('char', { key: name }); } else { hero = null; loadAvatar(name); }
}
let current = null;

const setView = (v) => { view = v === "tp" ? "tp" : "fp"; };
let mapAsk = null, told = false; const bornAt = performance.now();
let running = Q.get("running") !== "0", cheerUntil = -1, distTarget = null;

/* ---------- 화질 단계: 느린 휴대폰은 스스로 한 단계씩 내려간다(올라가지는 않는다) ---------- */
const TIERS = [
  { pr: 2, aa: 4, shadows: true, on: { reflect: true, volumetric: true, bloom: true, grade: true } },
  { pr: 1.5, aa: 4, shadows: true, on: { reflect: true, volumetric: false, bloom: true, grade: true } },
  { pr: 1.25, aa: 4, shadows: false, on: { reflect: false, volumetric: false, bloom: false, grade: true } },
  { pr: 0.75, aa: 0, shadows: false, on: { reflect: false, volumetric: false, bloom: false, grade: false, particles: false } },
];
let tier = 0;
const autoTier = Q.get("auto") !== "0";   // 점검용: ?auto=0 이면 화질 단계를 고정한다
function setTier(i) {
  tier = Math.max(0, Math.min(TIERS.length - 1, i));
  const T = TIERS[tier];
  Object.assign(on, T.on);
  setQuality(Math.min(devicePixelRatio, T.pr), T.shadows, T.aa);
  apply();
}

/* 부모 화면이 부르는 유일한 창구 */
window.sceneAPI = {
  /** 달린 거리(m) — 장면은 스스로 앞으로 가다가 이 값에 부드럽게 맞춘다. */
  setDist(m) { if (!playing) return; if (distTarget == null || Math.abs(m - dist) > 30) dist = m; distTarget = m; },
  setRunning(r) { running = r; pmat.uniforms.uDim.value = r ? 1 : 0.3; if (!r) cheerUntil = -1; },
  setSpeed(kmh) { speed = kmh / 3.6; },
  cheer(sec = 2.6) { cheerUntil = t + sec; },
  /** 사진이 올 때까지(최대 3초) 기다렸다 바꾼다 — 부모는 그동안 화면을 가린다. */
  async setMap(key) {
    if (!(key in MAPS)) return; mapAsk = key; await Promise.race([fetchPhoto(key), wait(3000)]);
    if (mapAsk === key && key !== mapKey) { setMap(key); await wait(60); }
  },
  preload(key) { if (key in MAPS && key !== mapKey) fetchPhoto(key); },
  setChar(key) { if (key !== current) setChar(key); },
  setView,
  setTier,
  getState: () => ({ stride: hero && hero.stride,  map: mapKey, char: hero ? current : null, view, tier, dist, running, moving: running && playing, calls: renderer.info.render.calls }),
};

/* ---------- 애니메이션 ---------- */
let t = 0, frames = 0, fpsT = 0, slow = 0, settle = 0;
let drawnAt = 0;
const clock = new THREE.Clock();
const tmp = new THREE.Vector3(), look = new THREE.Vector3(), camDir = new THREE.Vector3(), fillOff = new THREE.Vector3(-2.5, 0.8, 2.5);
setMap(Q.get("map") in MAPS ? Q.get("map") : "sunset");
setTier(Number(Q.get("tier")) || 0);
setChar(Q.get("char") || "Mina");
renderer.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); renderer.setAnimationLoop(null); tell("lost"); });

renderer.setAnimationLoop(() => {
  // 멈춰 있을 땐 초당 10번만 그린다(배터리).
  const now = performance.now();
  if (!(playing && running) && now - drawnAt < 95) return;
  drawnAt = now;
  const raw = clock.getDelta(), dt = Math.min(raw, 0.05);
  if (playing && running) {
    t += dt; dist += dt * speed;
    if (distTarget != null) { distTarget += dt * speed; dist += (distTarget - dist) * Math.min(1, dt * 2); }
  }
  U.time.value = t; RU.uTime.value = t;

  const rx = -110 + (dist % 220);
  const pacerX = view === "fp" ? rx + 3.4 : rx;
  const pacerZ = view === "fp" ? PATH_Z + 0.55 : PATH_Z;
  if (hero) {
    hero.root.position.set(pacerX, 1.3, pacerZ);
    const want = view === "fp" && playing && t < cheerUntil;
    hero.w += ((want ? 1 : 0) - hero.w) * Math.min(1, dt * 5);
    const targetRot = want ? -Math.PI / 2 + 0.25 : Math.PI / 2;
    hero.root.rotation.y += (targetRot - hero.root.rotation.y) * Math.min(1, dt * 7);
    poseAvatar(hero, hero.w, playing ? dt : 0);
  }

  const cx = 220 - ((t * 19) % 440);
  car.position.set(cx, heightAt(cx, ROAD_Z, on.noise) + 0.02, ROAD_Z + 1.6);
  for (const w of wheels) w.rotation.y = t * 19 / 0.38;

  if (view === "fp") {
    const step = dist * Math.PI / 1.1;
    camera.position.set(rx, 2.8 + Math.abs(Math.sin(step)) * 0.05, PATH_Z + 0.4 + Math.sin(step * 0.5) * 0.025);
    look.set(rx + 12, 2.45, PATH_Z);
  } else {
    camera.position.set(rx + 2.4 + Math.sin(t * 0.3) * 0.15, 2.35 + Math.sin(t * 0.7) * 0.03, PATH_Z + 2.0);
    look.set(rx - 0.2, 2.15, PATH_Z);
  }
  camera.lookAt(look);
  { const fov = view === "tp" ? 40 : 50; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } }
  camera.updateMatrixWorld();
  fill.position.copy(camera.position).add(fillOff); fill.target.position.set(pacerX, 2.2, pacerZ);
  pmat.uniforms.uHero.value.set(pacerX, 2.0, pacerZ);

  sun.target.position.set(rx, 0, PATH_Z - 10);
  sun.position.copy(sun.target.position).addScaledVector(lightDir, 150);
  pmat.uniforms.uCenter.value.set(rx, 0, 0); skyPhoto.position.copy(camera.position);
  U.sunView.value.copy(lightDir).transformDirection(camera.matrixWorldInverse);

  tmp.copy(sunDir).multiplyScalar(1000).add(camera.position).project(camera);
  godrays.uniforms.uSun.value.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5);
  camera.getWorldDirection(camDir);
  const facing = THREE.MathUtils.clamp(camDir.dot(sunDir) * 2.5, 0, 1);
  const edge = 1 - THREE.MathUtils.smoothstep(Math.max(Math.abs(tmp.x), Math.abs(tmp.y)), 1.0, 1.6);
  godrays.uniforms.uVis.value = on.volumetric ? facing * edge : 0;

  composer.render(dt);
  if (!told && (photoSettled || now - bornAt > 6000)) { told = true; tell("ready"); }

  /* 1초마다 속도를 재고, 26fps 아래가 3초 이어지면 한 단계 내린다. 캐릭터를 받는 동안과 1초 넘는 멈춤은 뺀다. */
  if (raw > 1 || !(playing && running)) { frames = 0; fpsT = 0; slow = 0; }
  frames++; fpsT += Math.min(raw, 1);
  if (fpsT >= 1) {
    const fps = frames / fpsT; frames = 1; fpsT = 0; settle++;
    if (autoTier && hero && settle > 3) { slow = fps < 26 ? slow + 1 : 0; if (slow >= 3 && tier < TIERS.length - 1) { slow = 0; settle = 1; setTier(tier + 1); }
      // 가장 낮은 단계로도 초당 8장이 안 되면 3D 를 끈다 — 부모가 그림 바탕으로 바꾼다.
      else if (slow >= 5 && fps < 8) { renderer.setAnimationLoop(null); tell("unavailable"); } }
  }
});

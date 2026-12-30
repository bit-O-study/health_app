import * as THREE from 'three';
/* 미나 머리카락: 매끈한 두피 그림 위에 가닥 다발을 심고, 묶은 머리·옆머리는 따로 흔들릴 뼈에 묶는다. */
const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** 가닥 그림. 왼쪽 3칸은 촘촘한 다발, 오른쪽 1칸은 성긴 잔머리. 위가 뿌리. */
export function strandTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d'), r = rng(77);
  for (let cell = 0; cell < 4; cell++) {
    const thin = cell === 3, n = thin ? 16 : 150;
    for (let i = 0; i < n; i++) {
      const e = r() * 2 - 1, x0 = cell * 128 + 64 + e * (thin ? 30 : 46), len = (thin ? 0.55 : 0.62 + 0.36 * (1 - e * e)) * 512 * (0.75 + r() * 0.27), bend = (r() - 0.5) * (thin ? 46 : 20);
      const x1 = Math.min(cell * 128 + 124, Math.max(cell * 128 + 4, x0 + bend)), t = r(), L = 0.62 + t * 0.75;
      const y0 = (thin ? 0.02 : 0.02 + 0.2 * Math.abs(e) + r() * 0.13) * 512, g = x.createLinearGradient(0, y0, 0, len); const col = `${Math.round(84 * L)},${Math.round(57 * L)},${Math.round(42 * L)}`;
      g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.07, `rgba(${col},1)`); g.addColorStop(0.75, `rgba(${col},0.95)`); g.addColorStop(1, `rgba(${col},0)`);
      x.strokeStyle = g; x.lineWidth = thin ? 1.5 : 1.6 + r() * 1.8; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(x0, len * 0.5, x1, len); x.stroke();
    }
  }
  // 투명한 곳의 색이 검으면 테두리가 까맣게 뜬다 → 머리색으로 채운다.
  const im = x.getImageData(0, 0, 512, 512), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = 76; d[i + 1] = 52; d[i + 2] = 38; } x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.userData.mimeType = 'image/png'; return t;
}
/** scalp: {tri:[[a,b,c]…], isHair(i)}, 위치는 미터, 얼굴은 +z. 반환: 다발 지오메트리 배열 자료 */
export function growHair({ mesh, seeds, hairline, tie, tailEnd, center, bones, isHairUv, part }) {
  const r = rng(4242), P = [], NN = [], UV = [], TN = [], SI = [], SW = [], IX = [], ray = new THREE.Raycaster();
  const onScalp = (p, lift) => {   // 머리 가운데에서 바깥으로 본 두피 위치
    const d = p.clone().sub(center).normalize(); ray.set(center.clone().addScaledVector(d, 0.4), d.clone().negate()); ray.far = 0.4;
    const h = ray.intersectObject(mesh, false)[0]; return h && isHairUv(h.uv) ? { p: h.point.clone().addScaledVector(d, lift), n: d } : null;
  };
  /** 점들을 따라 폭 있는 띠를 만든다. sway(t) 만큼 흔들 뼈에 묶는다. */
  const ribbon = (pts, nor, width, cell, bone, sway) => {
    const n = pts.length; if (n < 3) return; const base = P.length / 3, flip = r() < 0.5;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), T = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), S = T.clone().cross(nor[i]).normalize(), w = width * (0.75 + 0.35 * Math.sin(Math.PI * Math.min(1, t * 1.1))) / 2;
      for (const s of [-1, 1]) {
        const q = pts[i].clone().addScaledVector(S, s * w).addScaledVector(nor[i], -Math.abs(w) * 0.12); P.push(q.x, q.y, q.z);
        const m = nor[i].clone().addScaledVector(S, s * 0.45).normalize(); NN.push(m.x, m.y, m.z); TN.push(T.x, T.y, T.z, 1);
        UV.push((cell + ((s > 0) !== flip ? 0.97 : 0.03)) / 4, t * 0.985 + 0.005);
        const k = bone == null ? 0 : sway(t); SI.push(bones.head, bone ?? 0, 0, 0); SW.push(1 - k, k, 0, 0);
      }
      if (i) { const a = base + i * 2; IX.push(a - 2, a - 1, a, a - 1, a + 1, a); }
    }
  };
  // 1) 두피 다발: 뿌리에서 묶은 곳을 향해 두피를 따라 눕는다
  const lay = (s, len, width, lift, cell) => {
    const pts = [], nor = []; let p = s.clone(); const st = len / 6, wob = (r() - 0.5) * 0.25;
    for (let i = 0; i <= 6; i++) {
      const h = onScalp(p, lift * Math.sin(Math.PI * Math.min(1, (i + 0.4) / 5)) + 0.0016); if (!h) break; pts.push(h.p); nor.push(h.n);
      const goal = tie.clone(), sd = h.p.x > part ? 1 : -1, fr = Math.min(1, Math.max(0, (h.p.z - center.z + 0.015) / 0.05));   // 앞머리는 가르마에서 귀 뒤쪽으로 먼저 넘긴다
      goal.lerp(V(sd * 0.088, center.y - 0.005, center.z - 0.02), fr);
      const d = goal.sub(h.p); if (tie.distanceTo(h.p) < 0.022) break; d.addScaledVector(h.n, -d.dot(h.n)).normalize(); d.addScaledVector(h.n.clone().cross(d), wob * (1 - i / 6)); p = h.p.clone().addScaledVector(d, st);
    }
    ribbon(pts, nor, width, cell);
  };
  for (const s of seeds) lay(s, 0.075 + r() * 0.055, 0.017 + r() * 0.012, 0.0020 + r() ** 2 * 0.0028, Math.floor(r() * 3));
  // 매끈한 윤곽을 깨는 뜬 머리
  for (const s of seeds) if (r() < 0.1) lay(s, 0.06 + r() * 0.05, 0.018 + r() * 0.01, 0.003 + r() * 0.005, 3);
  // 2) 이마선 잔머리: 짧고 성기게, 조금 떠서
  for (const s of hairline) { for (let k = 0; k < 2; k++) lay(s, 0.05 + r() * 0.035, 0.008 + r() * 0.006, 0.0012 + r() * 0.002, Math.floor(r() * 3)); if (r() < 0.55) lay(s, 0.05 + r() * 0.04, 0.02, 0.005 + r() * 0.006, 3); }
  // 3) 묶은 머리: 묶은 곳에서 아래로 퍼졌다 모인다
  const ax = tailEnd.clone().sub(tie), L = ax.length(); ax.normalize(); const sx = V(1, 0, 0), sy = ax.clone().cross(sx).normalize();
  for (let i = 0; i < 84; i++) {
    const a = r() * 6.283, R = (0.35 + 0.65 * Math.sqrt(r())) * 0.024, l = L * (0.68 + r() * 0.34), pts = [], nor = [], ph = r() * 6.28;
    const out = sx.clone().multiplyScalar(Math.cos(a)).addScaledVector(sy, Math.sin(a));
    for (let j = 0; j <= 8; j++) { const t = j / 8, w = R * (0.3 + 1.05 * Math.sin(Math.PI * Math.min(1, t * 0.72 + 0.06))) ;
      pts.push(tie.clone().addScaledVector(ax, l * t).addScaledVector(out, w).add(V(Math.sin(t * 4 + ph) * 0.004 * t, 0, Math.cos(t * 3.4 + ph) * 0.005 * t))); nor.push(out.clone().addScaledVector(ax, -0.15).normalize()); }
    ribbon(pts, nor, 0.02 + r() * 0.012, i % 9 === 0 ? 3 : Math.floor(r() * 3), bones.pony, (t) => Math.min(1, t * 1.6));
  }
  return { P, NN, UV, TN, SI, SW, IX, ribbon, onScalp, r };
}
/** 관자놀이에서 귀 앞으로 내려오는 옆머리 */
export function sideLocks(H, spots, bones) {
  const { r } = H;
  spots.forEach(({ from, side }, k) => {
    for (let i = 0; i < 6; i++) {
      const len = 0.06 + r() * 0.045, pts = [], nor = [], o = (r() - 0.5) * 0.012, ph = r() * 1.5;
      for (let j = 0; j <= 7; j++) { const t = j / 7;
        pts.push(from.clone().add(V(side * (0.0005 + 0.011 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + r() * 0.0008), 0.012 - (len + 0.012) * t, o * (1 - t * 0.5) + 0.010 * Math.sin(t * 3.2 + ph) - 0.006 * t))); nor.push(V(side, 0.05, 0.35).normalize()); }
      H.ribbon(pts, nor, 0.0055 + r() * 0.004, i % 3 === 0 ? 3 : Math.floor(r() * 3), bones.locks[k], (t) => t);
    }
  });
}

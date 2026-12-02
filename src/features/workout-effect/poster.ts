import type { WorkoutEffectData } from "@/features/workout-effect/types";
import { REGION_LABEL, effectFrame, pickView, regionAnchors, timelineOf } from "@/features/workout-effect/frame";
import { EFFECT_REGIONS as REGION_LIST } from "@/features/workout-effect/types";

/**
 * 운동 완료 화면을 **한 장의 이미지**(1080×1920)로 그린다 — 저장·공유용.
 * 화면 연출의 마지막 장면과 같은 계산(effectFrame)을 쓴다. 브라우저 캔버스만 쓰므로 서버가 필요 없다.
 */

const W = 1080;
const H = 1920;
const FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
const MINT = "95,240,184";

function polygonPath(points: string): Path2D {
  const n = points.trim().split(/\s+/).map(Number);
  const path = new Path2D();
  for (let i = 0; i + 1 < n.length; i += 2) {
    if (i === 0) path.moveTo(n[i], n[i + 1]);
    else path.lineTo(n[i], n[i + 1]);
  }
  path.closePath();
  return path;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function posterFileName(ymd: string): string {
  return `helssu-workout-${ymd.replaceAll("-", "")}.jpg`;
}

export async function renderWorkoutPoster(data: WorkoutEffectData, dateLabel: string): Promise<Blob> {
  // 버튼의 "만드는 중…" 이 먼저 그려지도록 한 박자 양보한다.
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  if (typeof document !== "undefined" && document.fonts?.ready) await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("이미지를 만들 수 없는 환경이에요.");

  const view = pickView(data.regions);
  const timeline = timelineOf(data.regions);
  const frame = effectFrame(timeline.endAt, data, view, timeline);

  ctx.fillStyle = "#040706";
  ctx.fillRect(0, 0, W, H);

  // 후광과 빛줄기
  const cx = W / 2;
  const cy = 1050;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 950);
  glow.addColorStop(0, `rgba(${MINT},0.38)`);
  glow.addColorStop(1, `rgba(${MINT},0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  const rays = ctx.createRadialGradient(cx, cy, 0, cx, cy, 1000);
  rays.addColorStop(0, `rgba(${MINT},0.2)`);
  rays.addColorStop(1, `rgba(${MINT},0)`);
  ctx.fillStyle = rays;
  for (let i = 0; i < 22; i++) {
    const a0 = (i / 22) * Math.PI * 2;
    const a1 = a0 + (Math.PI * 2) / 22 / 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a0) * 1100, cy + Math.sin(a0) * 1100);
    ctx.lineTo(cx + Math.cos(a1) * 1100, cy + Math.sin(a1) * 1100);
    ctx.closePath();
    ctx.fill();
  }

  // 제목
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = "#e6efe9";
  ctx.font = `700 70px ${FONT}`;
  ctx.fillText("오늘 운동 끝!", 80, 150);
  ctx.fillStyle = "#93a39b";
  ctx.font = `400 38px ${FONT}`;
  const sub = [dateLabel, data.minutes > 0 ? `${data.minutes}분` : null, `운동 ${data.exercises}개`, `${data.sets}세트`].filter(Boolean).join(" · ");
  ctx.fillText(sub, 80, 212);

  // 총점
  ctx.textAlign = "center";
  ctx.fillStyle = "#93a39b";
  ctx.font = `400 36px ${FONT}`;
  ctx.fillText("오늘 얻은 점수", cx, 330);
  ctx.save();
  ctx.shadowColor = `rgba(${MINT},0.8)`;
  ctx.shadowBlur = 70;
  ctx.fillStyle = "#5ff0b8";
  ctx.font = `800 210px ${FONT}`;
  ctx.fillText(`+${data.total}`, cx, 540);
  ctx.restore();

  // 몸
  const scale = 4.5;
  const x0 = (W - 100 * scale) / 2;
  const y0 = 600;
  ctx.save();
  ctx.translate(x0, y0);
  ctx.scale(scale, scale);
  ctx.lineWidth = 0.35;
  ctx.strokeStyle = "#040706";
  // 번짐(shadowBlur)은 그릴 때마다 계산되어 느리다 — 같은 색끼리 한 경로로 묶어 부위당 한 번만 그린다.
  const groups = new Map<string, Path2D>();
  const outline = new Path2D();
  for (const p of frame.polygons) {
    const path = polygonPath(p.points);
    outline.addPath(path);
    const group = groups.get(p.fill) ?? new Path2D();
    group.addPath(path);
    groups.set(p.fill, group);
  }
  for (const [fill, path] of groups) {
    ctx.save();
    if (fill.startsWith("rgba")) {
      ctx.shadowColor = `rgba(${MINT},0.9)`;
      ctx.shadowBlur = 26;
    }
    ctx.fillStyle = fill;
    ctx.fill(path);
    ctx.restore();
  }
  ctx.stroke(outline);
  // 충격파 고리(첫 부위 둘레)
  const first = timeline.order[0];
  const anchor = first ? regionAnchors(view)[first.region] : null;
  if (anchor) {
    anchor.centers.forEach((c) => {
      for (const [r, a] of [[18, 0.6], [30, 0.3]] as const) {
        ctx.beginPath();
        ctx.arc(c[0], c[1], r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${MINT},${a})`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
    });
  }
  ctx.restore();

  // 점수 칩
  for (const chip of frame.chips) {
    const x = x0 + chip.left * scale;
    const y = y0 + (chip.top / 100) * 200 * scale;
    const text = `+${chip.value}`;
    ctx.font = `800 44px ${FONT}`;
    const w = ctx.measureText(text).width + 48;
    const h = 70;
    ctx.save();
    ctx.shadowColor = `rgba(${MINT},0.95)`;
    ctx.shadowBlur = 36;
    const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
    g.addColorStop(0, "#9dffdc");
    g.addColorStop(1, "#3fd9a0");
    ctx.fillStyle = g;
    roundRect(ctx, x - w / 2, y - h / 2, w, h, h / 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#04211a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y + 2);
  }

  // 부위별 점수 칸
  ctx.textBaseline = "alphabetic";
  const colW = 300;
  const gap = 30;
  const startX = (W - (colW * 3 + gap * 2)) / 2;
  REGION_LIST.forEach((region, i) => {
    const x = startX + (i % 3) * (colW + gap);
    const y = 1560 + Math.floor(i / 3) * 110;
    const row = frame.rows.find((r) => r.region === region);
    ctx.fillStyle = "#0d1411";
    roundRect(ctx, x, y, colW, 88, 24);
    ctx.fill();
    ctx.strokeStyle = "#24322b";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#c4d1ca";
    ctx.font = `500 34px ${FONT}`;
    ctx.fillText(REGION_LABEL[region], x + 28, y + 57);
    ctx.textAlign = "right";
    ctx.fillStyle = row?.lit ? "#5ff0b8" : "#7d8c85";
    ctx.font = `700 40px ${FONT}`;
    ctx.fillText(row?.text ?? "—", x + colW - 28, y + 58);
  });

  ctx.textAlign = "center";
  ctx.fillStyle = "#93a39b";
  ctx.font = `600 36px ${FONT}`;
  ctx.fillText("헬쑤", cx, 1860);

  return await new Promise<Blob>((resolve, reject) => {
    // JPEG — 이 장면은 그라데이션이 많아 PNG 는 2MB 가 넘고 만드는 데도 오래 걸린다.
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("이미지를 저장하지 못했어요."))), "image/jpeg", 0.92);
  });
}

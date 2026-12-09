"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Download, Loader2, Redo2, Share2, Undo2, X } from "lucide-react";

import { useBackClose } from "@/lib/platform/use-back-close";
import { MEAL_LABEL, MEALS, type Meal } from "@/features/diet/meal";
import { uploadFoodPhoto } from "@/features/diet/upload-photo";
import { isNativeApp } from "@/lib/platform/is-native-app";
import { DrawingEngine, renderDiaryPage, toBlob } from "@/features/diet/drawing/engine";
import {
  BRUSHES,
  CRAYONS,
  DRAW_H,
  DRAW_W,
  OUTLINE_INK,
  STAMP_LABEL,
  TOOL_LABEL,
  TOOL_ORDER,
  clampSize,
  diaryDateLabel,
  manuscriptCells,
  parseCommands,
  round1,
  stamp,
  taperEnd,
  widthFactor,
  type BrushId,
  type DrawCmd,
  type StampId,
  type StrokeCmd,
  type ToolId,
} from "@/features/diet/drawing/logic";

const WEATHER = ["맑음", "흐림", "비", "눈"] as const;
const DRAFT_KEY = "diet-drawing-draft";

type Draft = { date: string; meal: Meal; cmds: DrawCmd[]; text: string; weather: string };

function readDraft(date: string): Draft | null {
  try {
    const v = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as Partial<Draft> | null;
    if (!v || v.date !== date || !MEALS.includes(v.meal as Meal)) return null;
    const cmds = parseCommands(v.cmds);
    if (!cmds) return null;
    return { date, meal: v.meal as Meal, cmds, text: String(v.text ?? "").slice(0, 40), weather: WEATHER.includes(v.weather as (typeof WEATHER)[number]) ? String(v.weather) : "맑음" };
  } catch {
    return null;
  }
}

/**
 * 그림일기 — 먹은 걸 손가락으로 그리고 원고지에 한 줄. 2026-12-08.
 * '식단 사진으로 넣기'를 누르면 그림을 JPEG 로 올려 고른 끼니의 식단 사진에 넣는다(기존 사진 칸 그대로,
 * 서버·DB·AI 추가 없음). 한 줄 글은 사진 칸에 자리가 없어 '일기 한 장' 다운로드 이미지에만 들어간다.
 */
export function DrawingDiaryDialog({
  date,
  initialMeal,
  onSave,
  onClose,
}: {
  date: string;
  initialMeal: Meal;
  /** 올린 그림 주소를 끼니 사진으로 넣는다(낙관적 추가·서버 저장은 식단 보드가). */
  onSave: (meal: Meal, url: string) => void;
  onClose: () => void;
}) {
  useBackClose(true, onClose);
  const [initial] = useState<Draft>(() => readDraft(date) ?? { date, meal: initialMeal, cmds: [], text: "", weather: "맑음" });

  const [meal, setMeal] = useState<Meal>(initial.meal);
  const [weather, setWeather] = useState(initial.weather);
  const [text, setText] = useState(initial.text);
  const [tool, setTool] = useState<ToolId>("pencil");
  const [color, setColor] = useState(OUTLINE_INK);
  const [sizes, setSizes] = useState<Record<BrushId, number>>(() => Object.fromEntries(Object.entries(BRUSHES).map(([k, v]) => [k, v.size])) as Record<BrushId, number>);
  const [count, setCount] = useState(() => ({ undo: initial.cmds.length, redo: 0 }));
  const [armedClear, setArmedClear] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ src: string; file: File; name: string } | null>(null);

  const paperRef = useRef<HTMLDivElement>(null);
  const cv = {
    paper: useRef<HTMLCanvasElement>(null),
    color: useRef<HTMLCanvasElement>(null),
    liveColor: useRef<HTMLCanvasElement>(null),
    line: useRef<HTMLCanvasElement>(null),
    liveLine: useRef<HTMLCanvasElement>(null),
  };
  const ringRef = useRef<HTMLDivElement>(null);
  const engine = useRef<DrawingEngine | null>(null);
  const cmds = useRef<DrawCmd[]>(initial.cmds);
  const redo = useRef<DrawCmd[]>([]);
  // 포인터 처리기는 한 번만 붙인다 — 바뀌는 값은 ref 로 읽는다.
  const toolRef = useRef(tool);
  const colorRef = useRef(color);
  const sizesRef = useRef(sizes);
  useEffect(() => { toolRef.current = tool; colorRef.current = color; sizesRef.current = sizes; }, [tool, color, sizes]);

  const persist = useCallback(() => {
    try {
      const s = JSON.stringify({ date, meal, cmds: cmds.current, text, weather });
      if (s.length < 3_000_000) localStorage.setItem(DRAFT_KEY, s);
    } catch {
      // 저장 공간이 없으면 임시 저장만 건너뛴다.
    }
  }, [date, meal, text, weather]);
  const persistRef = useRef(persist);
  useEffect(() => { persistRef.current = persist; persist(); }, [persist]);

  const changed = useCallback(() => {
    setError(null);
    setCount({ undo: cmds.current.length, redo: redo.current.length });
    persistRef.current();
  }, []);

  useEffect(() => {
    const [p, c, lc, l, ll] = [cv.paper, cv.color, cv.liveColor, cv.line, cv.liveLine].map((r) => r.current);
    const box = paperRef.current;
    if (!p || !c || !lc || !l || !ll || !box) return;
    let eng: DrawingEngine;
    try {
      eng = new DrawingEngine({ paper: p, color: c, liveColor: lc, line: l, liveLine: ll });
    } catch (e) {
      // 렌더 중 상태 연쇄를 피하려고 다음 틱에 알린다.
      const msg = e instanceof Error ? e.message : "그림판을 열 수 없어요.";
      queueMicrotask(() => setError(msg));
      return;
    }
    engine.current = eng;
    eng.redraw(cmds.current);

    let cur: { id: number; pen: boolean; t: number; v: number; done: number; cmd: StrokeCmd } | null = null;
    let penSeen = false;
    let raf = 0;
    const touches = new Set<number>();
    const point = (e: PointerEvent): [number, number] => {
      const r = box.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * DRAW_W, ((e.clientY - r.top) / r.height) * DRAW_H];
    };
    const addPoint = (e: PointerEvent) => {
      if (!cur) return;
      let [x, y] = point(e);
      const p = cur.cmd.p, n = p.length / 3, br = BRUSHES[cur.cmd.b];
      if (n) {
        const lx = p[n * 3 - 3], ly = p[n * 3 - 2], d = Math.hypot(x - lx, y - ly);
        if (d < 1.5) return;
        // 살짝 늦게 따라가 손떨림을 줄인다(칠하는 도구는 덜).
        const k = br.layer === "color" ? 0.75 : 0.55;
        x = lx + (x - lx) * k;
        y = ly + (y - ly) * k;
        cur.v = cur.v * 0.75 + (d / Math.max(1, e.timeStamp - cur.t)) * 0.25;
      }
      cur.t = e.timeStamp;
      const f = widthFactor(br, { pen: cur.pen, pressure: e.pressure, speed: cur.v, index: n });
      p.push(round1(x), round1(y), round1(sizesRef.current[cur.cmd.b] * f));
    };
    const paint = () => {
      raf = 0;
      if (!cur) return;
      const r = eng.live(cur.cmd, cur.done);
      cur.done = cur.cmd.p.length / 3;
      if (r.canvas === "color") {
        lc.style.opacity = String(r.alpha);
        lc.style.mixBlendMode = r.multiply ? "multiply" : "normal";
      } else if (r.canvas === "line") ll.style.opacity = String(r.alpha);
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(paint); };
    const cancel = () => {
      if (!cur) return;
      const was = cur.cmd.b;
      cur = null;
      eng.clearLive();
      if (was === "eraser") eng.redraw(cmds.current);
    };
    const commit = (cmd: DrawCmd, applied: boolean) => {
      cmds.current.push(cmd);
      redo.current = [];
      if (!applied) eng.apply(cmd);
      changed();
    };
    const finish = () => {
      if (!cur) return;
      if (raf) { cancelAnimationFrame(raf); paint(); }
      const cmd = cur.cmd;
      cur = null;
      if (BRUSHES[cmd.b].taper) taperEnd(cmd.p);
      eng.clearLive();
      commit(cmd, cmd.b === "eraser");
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType === "pen") penSeen = true;
      if (e.pointerType === "touch") {
        touches.add(e.pointerId);
        if (penSeen) return; // 펜을 쓰는 중엔 손바닥 무시
        if (touches.size > 1) { cancel(); return; } // 두 손가락 = 그리던 획 취소
      }
      if (e.button > 0) return;
      e.preventDefault();
      try { box.setPointerCapture(e.pointerId); } catch { /* 일부 브라우저는 캡처를 못 한다 */ }
      const t = toolRef.current;
      if (t === "fill") {
        const [x, y] = point(e);
        commit({ k: "f", x: Math.round(x), y: Math.round(y), c: colorRef.current }, false);
        return;
      }
      cur = { id: e.pointerId, pen: e.pointerType === "pen", t: e.timeStamp, v: 0, done: 0, cmd: { k: "s", b: t, c: t === "eraser" ? "#000" : colorRef.current, p: [] } };
      addPoint(e);
      schedule();
    };
    const move = (e: PointerEvent) => {
      const ring = ringRef.current;
      if (ring && e.pointerType !== "touch") {
        const r = box.getBoundingClientRect();
        ring.style.display = "block";
        ring.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px) translate(-50%, -50%)`;
      }
      if (!cur || e.pointerId !== cur.id) return;
      const list = e.getCoalescedEvents?.() ?? [];
      for (const ev of list.length ? list : [e]) addPoint(ev);
      schedule();
    };
    const up = (e: PointerEvent) => {
      touches.delete(e.pointerId);
      if (cur && e.pointerId === cur.id) (e.type === "pointercancel" ? cancel : finish)();
    };
    const leave = () => { if (ringRef.current) ringRef.current.style.display = "none"; };
    box.addEventListener("pointerdown", down);
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerup", up);
    box.addEventListener("pointercancel", up);
    box.addEventListener("pointerleave", leave);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      box.removeEventListener("pointerdown", down);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerup", up);
      box.removeEventListener("pointercancel", up);
      box.removeEventListener("pointerleave", leave);
      engine.current = null;
    };
    // 캔버스는 한 번만 만든다. 바뀌는 도구·색은 ref 로 읽는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 브러시 크기 원 — 화면 배율에 맞춘다.
  useEffect(() => {
    const ring = ringRef.current, box = paperRef.current;
    if (!ring || !box) return;
    const fit = () => {
      const scale = box.clientWidth / DRAW_W;
      const s = tool === "fill" ? 14 : Math.max(6, sizes[tool] * scale);
      ring.style.width = ring.style.height = `${s}px`;
      ring.style.borderRadius = tool === "fill" ? "3px" : "50%";
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, [tool, sizes]);

  useEffect(() => {
    if (!armedClear) return;
    const t = setTimeout(() => setArmedClear(false), 3000);
    return () => clearTimeout(t);
  }, [armedClear]);

  const undo = useCallback(() => {
    const c = cmds.current.pop();
    if (!c) return;
    redo.current.push(c);
    engine.current?.redraw(cmds.current);
    changed();
  }, [changed]);
  const redoOne = useCallback(() => {
    const c = redo.current.pop();
    if (!c) return;
    cmds.current.push(c);
    engine.current?.apply(c);
    changed();
  }, [changed]);
  function push(list: DrawCmd[]) {
    for (const c of list) { cmds.current.push(c); engine.current?.apply(c); }
    redo.current = [];
    changed();
  }
  function clearAll() {
    if (!cmds.current.length) return;
    if (!armedClear) { setArmedClear(true); return; }
    setArmedClear(false);
    push([{ k: "x" }]); // 지우기도 기록 — 되돌리기로 살릴 수 있다.
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest("textarea,input")) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && (k === "z" || k === "y")) {
        e.preventDefault();
        if (k === "y" || e.shiftKey) redoOne(); else undo();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const map: Record<string, ToolId> = { b: "pencil", n: "brush", c: "crayon", m: "marker", g: "fill", e: "eraser" };
      if (map[k]) setTool(map[k]);
      if ((k === "[" || k === "]") && toolRef.current !== "fill") {
        const t = toolRef.current as BrushId;
        setSizes((s) => ({ ...s, [t]: clampSize(s[t] + (k === "]" ? 2 : -2)) }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redoOne]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.src); }, [preview]);

  async function save() {
    const eng = engine.current;
    if (!eng || busy) return;
    if (eng.isBlank()) { setError("먼저 그림을 그려 주세요."); return; }
    setBusy(true);
    setError(null);
    try {
      const blob = await toBlob(eng.compose(), "image/jpeg", 0.9);
      const url = await uploadFoodPhoto(new File([blob], `drawing-${date}.jpg`, { type: "image/jpeg" }));
      onSave(meal, url);
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* 무시 */ }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "그림을 올리지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  async function makeDownload(kind: "drawing" | "page") {
    const eng = engine.current;
    if (!eng) return;
    setError(null);
    try {
      const img = kind === "page"
        ? renderDiaryPage(eng.compose(), { dateLabel: diaryDateLabel(date), weather, meal: MEAL_LABEL[meal], cells: manuscriptCells(text) })
        : eng.compose();
      const blob = await toBlob(img, "image/png");
      const name = `${kind === "page" ? "그림일기" : "식단그림"}-${date}.png`;
      if (preview) URL.revokeObjectURL(preview.src);
      setPreview({ src: URL.createObjectURL(blob), file: new File([blob], name, { type: "image/png" }), name });
    } catch (e) {
      setError(e instanceof Error ? e.message : "이미지를 만들지 못했어요.");
    }
  }

  /**
   * 앱(안드로이드 WebView)은 blob: 주소를 내려받지 못한다 — 다운로드 관리자는 https 만 받는다.
   * 앱에서는 그림을 서버에 잠깐(10분, 메모리) 맡기고 https 주소로 받게 한다. 브라우저는 그대로 blob.
   */
  async function downloadInApp(e: MouseEvent<HTMLAnchorElement>) {
    if (!preview || !(isNativeApp() || /\bwv\b/.test(navigator.userAgent))) return;
    e.preventDefault();
    setError(null);
    try {
      const res = await fetch(`/api/diet/drawing-download?name=${encodeURIComponent(preview.name)}`, { method: "POST", headers: { "Content-Type": "image/png" }, body: preview.file });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !body.url) throw new Error(body.error ?? "다운로드를 준비하지 못했어요.");
      window.location.href = body.url;
    } catch (err) {
      setPreview(null);
      setError(err instanceof Error ? err.message : "다운로드를 준비하지 못했어요.");
    }
  }

  const canShare = typeof navigator !== "undefined" && !!preview && !!navigator.canShare?.({ files: [preview.file] });
  const brushSize = tool === "fill" ? null : sizes[tool];

  return (
    <div role="dialog" aria-modal="true" aria-label="그림일기" data-testid="drawing-diary" className="fixed inset-0 z-[80] overflow-y-auto bg-[#f3eee2] text-[#2a2620]">
      <div className="mx-auto max-w-xl px-3 pb-10 pt-[max(12px,env(safe-area-inset-top))]">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-bold">그림일기</h2>
          <button type="button" onClick={onClose} aria-label="닫기" className="flex h-11 w-11 items-center justify-center rounded-full active:bg-black/5">
            <X aria-hidden="true" size={20} />
          </button>
        </div>

        <div className="rounded-[20px] border border-[#e3dac6] bg-[#fffdf6] p-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-[1.5px] border-[#2a2620] px-2.5 py-1.5">
            <b className="text-sm">{diaryDateLabel(date)}</b>
            <Chips label="날씨" options={WEATHER} value={weather} onChange={setWeather} />
          </div>
          <div className="flex flex-wrap items-center gap-2 border-[1.5px] border-t-0 border-[#2a2620] px-2.5 py-1.5">
            <Chips label="끼니" options={MEALS.map((m) => MEAL_LABEL[m])} value={MEAL_LABEL[meal]} onChange={(v) => setMeal(MEALS.find((m) => MEAL_LABEL[m] === v) ?? meal)} />
          </div>

          <div ref={paperRef} data-testid="drawing-paper" className="relative cursor-none touch-none select-none overflow-hidden border-[1.5px] border-t-0 border-[#2a2620] bg-[#fffdf6]" style={{ aspectRatio: `${DRAW_W} / ${DRAW_H}` }}>
            {(["paper", "color", "liveColor", "line", "liveLine"] as const).map((k) => (
              <canvas key={k} ref={cv[k]} data-layer={k} className="pointer-events-none absolute inset-0 h-full w-full" />
            ))}
            <div ref={ringRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 hidden border-[1.5px] border-[#2a2620] shadow-[0_0_0_1px_#fffdf6]" />
          </div>

          <div className="mt-3 grid gap-2.5">
            <div role="group" aria-label="도구" className="grid grid-cols-6 gap-1">
              {TOOL_ORDER.map((t) => (
                <button key={t} type="button" aria-pressed={tool === t} data-tool={t} onClick={() => setTool(t)}
                  className={`flex min-h-[60px] flex-col items-center justify-center gap-0.5 rounded-xl border text-xs font-semibold ${tool === t ? "border-[#d9cfba] bg-[#f1ead9]" : "border-transparent"}`}>
                  <ToolIcon tool={t} color={color} lifted={tool === t} />
                  {TOOL_LABEL[t]}
                </button>
              ))}
            </div>
            <div role="group" aria-label="색" className="flex flex-wrap gap-1.5">
              {CRAYONS.map(([name, c]) => (
                <button key={c} type="button" aria-label={name} title={name} aria-pressed={color === c} data-color={c}
                  onClick={() => { setColor(c); if (tool === "eraser") setTool("crayon"); }}
                  className="h-10 w-10 rounded-full border-[3px] border-[#fffdf6]"
                  style={{ background: c, boxShadow: color === c ? "0 0 0 2.5px #2a2620" : "0 0 0 1px #d9cfba" }} />
              ))}
              <label title="다른 색" className="relative h-10 w-10 cursor-pointer rounded-full border-[3px] border-[#fffdf6] shadow-[0_0_0_1px_#d9cfba]" style={{ background: "conic-gradient(#d2452f,#f2b632,#4f9a3a,#3b7fc4,#8a5ab8,#d2452f)" }}>
                <input type="color" aria-label="다른 색 고르기" value={color} onChange={(e) => { setColor(e.target.value); if (tool === "eraser") setTool("crayon"); }} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex min-h-11 flex-[1_1_200px] items-center gap-2">
                <span className="flex h-8 w-8 flex-none items-center justify-center" aria-hidden="true">
                  <i className="block rounded-full" style={{ width: Math.max(3, Math.min(28, (brushSize ?? 6) * 0.5)), height: Math.max(3, Math.min(28, (brushSize ?? 6) * 0.5)), background: tool === "eraser" ? "#fffdf6" : color, border: tool === "eraser" ? "1.5px solid #2a2620" : 0 }} />
                </span>
                <input type="range" min={2} max={60} value={brushSize ?? 10} disabled={brushSize === null} aria-label="굵기"
                  onChange={(e) => { if (tool !== "fill") setSizes((s) => ({ ...s, [tool]: clampSize(Number(e.target.value)) })); }}
                  className="h-8 flex-1 accent-[#2a2620]" />
                <b className="w-7 text-right text-xs tabular-nums">{brushSize ?? "—"}</b>
              </label>
              <div className="flex gap-1">
                <PadButton onClick={undo} disabled={!count.undo} label="되돌리기"><Undo2 aria-hidden="true" size={16} />되돌리기</PadButton>
                <PadButton onClick={redoOne} disabled={!count.redo} label="다시 하기"><Redo2 aria-hidden="true" size={16} />다시</PadButton>
                <PadButton onClick={clearAll} disabled={!count.undo} label="전체 지우기" on={armedClear}>{armedClear ? "정말 지울까요?" : "전체 지우기"}</PadButton>
              </div>
            </div>
            <div role="group" aria-label="밑그림 놓기" className="flex flex-wrap items-center gap-1">
              <span className="mr-1 text-xs text-[#7a7262]">밑그림</span>
              {(Object.keys(STAMP_LABEL) as StampId[]).map((s) => (
                <PadButton key={s} onClick={() => push(stamp(s))} label={`${STAMP_LABEL[s]} 밑그림`}>{STAMP_LABEL[s]}</PadButton>
              ))}
            </div>
          </div>

          <label htmlFor="diary-line" className="mb-1 mt-3 block text-xs text-[#7a7262]">한 줄 일기 (일기 한 장 다운로드에 들어가요)</label>
          <textarea id="diary-line" rows={2} maxLength={40} value={text} onChange={(e) => setText(e.target.value)} placeholder="오늘 점심은 제육덮밥. 매웠지만 맛있었다."
            className="w-full resize-none rounded-none border-[1.5px] border-[#2a2620] bg-[#fffdf6] pl-[5px] text-lg leading-9 tracking-[10px] text-[#2a2620] placeholder:text-[#b5ad9b]"
            style={{ backgroundImage: "linear-gradient(90deg,#e8b4a2 1px,transparent 1px),linear-gradient(#e8b4a2 1px,transparent 1px)", backgroundSize: "28px 36px", backgroundPosition: "-1px -1px" }} />

          {error ? <p role="alert" className="mt-2 text-sm font-semibold text-[#b4321f]">{error}</p> : null}
          <button type="button" onClick={save} disabled={busy} data-testid="drawing-save"
            className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#087f5b] text-base font-bold text-white disabled:opacity-60">
            {busy ? <Loader2 aria-hidden="true" size={18} className="animate-spin" /> : null}
            {busy ? "올리는 중…" : `${MEAL_LABEL[meal]} 식단 사진으로 넣기`}
          </button>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <PadButton onClick={() => makeDownload("drawing")} label="그림 다운로드" wide><Download aria-hidden="true" size={16} />그림 다운로드</PadButton>
            <PadButton onClick={() => makeDownload("page")} label="일기 한 장 다운로드" wide><Download aria-hidden="true" size={16} />일기 한 장</PadButton>
          </div>
          <p className="mt-2 text-xs text-[#7a7262]">그리던 그림은 이 기기에 임시로 남아요. 칼로리는 음식 이름을 붙이면 계산돼요.</p>
        </div>
      </div>

      {preview ? (
        <div role="dialog" aria-modal="true" aria-label="다운로드할 이미지" data-testid="drawing-preview" className="fixed inset-0 z-[81] flex items-center justify-center bg-black/80 p-4" onClick={() => setPreview(null)}>
          <div className="flex w-full max-w-sm flex-col gap-3 rounded-2xl bg-[#fffdf6] p-3" onClick={(e) => e.stopPropagation()}>
            {/* blob 미리보기 — next/image 최적화 대상이 아니다. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview.src} alt="다운로드할 그림" className="max-h-[60dvh] w-full rounded-xl border border-[#e3dac6] object-contain" />
            <div className="flex gap-2">
              <a href={preview.src} download={preview.name} onClick={downloadInApp} data-testid="drawing-download" className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2a2620] text-sm font-semibold text-[#fffdf6]">
                <Download aria-hidden="true" size={16} />다운로드
              </a>
              {canShare ? (
                <button type="button" onClick={() => { void navigator.share({ files: [preview.file], title: "그림일기" }).catch(() => undefined); }} className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#087f5b] text-sm font-bold text-white">
                  <Share2 aria-hidden="true" size={16} />사진첩·공유
                </button>
              ) : null}
            </div>
            <p className="text-center text-xs text-[#7a7262]">다운로드가 안 되면 이미지를 길게 눌러 저장해 주세요.</p>
            <button type="button" onClick={() => setPreview(null)} className="min-h-11 text-sm font-semibold text-[#7a7262]">닫기</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: string; onChange: (v: T) => void }) {
  return (
    <span role="group" aria-label={label} className="flex flex-wrap gap-1">
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(o)}
          className={`min-h-10 rounded-[10px] border px-2.5 text-sm font-semibold ${value === o ? "border-[#2a2620] bg-[#2a2620] text-[#fffdf6]" : "border-[#d9cfba] bg-white"}`}>
          {o}
        </button>
      ))}
    </span>
  );
}

function PadButton({ children, onClick, disabled, label, on, wide }: { children: ReactNode; onClick: () => void; disabled?: boolean; label: string; on?: boolean; wide?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label}
      className={`flex min-h-11 items-center justify-center gap-1 rounded-[10px] border px-2.5 text-sm font-semibold disabled:opacity-40 ${wide ? "w-full" : ""} ${on ? "border-[#2a2620] bg-[#2a2620] text-[#fffdf6]" : "border-[#d9cfba] bg-white"}`}>
      {children}
    </button>
  );
}

/** 도구 그림 — 끝에 지금 고른 색이 묻어 있다. */
function ToolIcon({ tool, color, lifted }: { tool: ToolId; color: string; lifted: boolean }) {
  const s = { stroke: "#2a2620", strokeWidth: 1.6, strokeLinejoin: "round" as const };
  const tilt = "rotate(45 20 20)";
  const body: Record<ToolId, ReactNode> = {
    pencil: (
      <g transform={tilt} {...s}>
        <rect x="16" y="3" width="8" height="25" rx="1" fill="#f2b632" />
        <rect x="16" y="3" width="8" height="5" fill="#e98aa6" />
        <path d="M16 28h8l-4 8z" fill="#ead9b5" />
        <path d="M18.6 33.2 20 36l1.4-2.8z" fill={color} stroke="none" />
      </g>
    ),
    brush: (
      <g transform={tilt} {...s}>
        <rect x="16" y="3" width="8" height="21" rx="2" fill="#2b2b2b" />
        <path d="M16 24h8c0 5-2 9-4 13-2-4-4-8-4-13z" fill={color} />
      </g>
    ),
    crayon: (
      <g transform={tilt} {...s}>
        <rect x="15" y="6" width="10" height="24" rx="2" fill={color} />
        <rect x="15" y="12" width="10" height="12" fill="#fffdf6" fillOpacity=".85" />
        <path d="M15 30h10l-2 6h-6z" fill={color} />
      </g>
    ),
    marker: (
      <g transform={tilt} {...s}>
        <rect x="14" y="3" width="12" height="22" rx="3" fill="#e9e3d4" />
        <rect x="14" y="3" width="12" height="7" rx="2" fill={color} />
        <path d="M16 25h8v4l-2 7h-4l-2-7z" fill={color} />
      </g>
    ),
    fill: (
      <g {...s}>
        <path d="M7 18 19 7l12 12-12 12z" fill="#e9e3d4" />
        <path d="M7 18c4 3 16 4 24 1" fill="none" />
        <path d="M33 22c2.5 4 3 8 .5 9s-3.5-3.5-.5-9z" fill={color} />
      </g>
    ),
    eraser: (
      <g transform={tilt} {...s}>
        <rect x="13" y="5" width="14" height="30" rx="3" fill="#f3a7b5" />
        <path d="M13 23h14v9a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3z" fill="#7fa7e6" />
      </g>
    ),
  };
  return (
    <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true" className={`transition-transform ${lifted ? "-translate-y-[3px]" : ""}`}>
      {body[tool]}
    </svg>
  );
}

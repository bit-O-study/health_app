"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import { useBackClose } from "@/lib/platform/use-back-close";
import { clockLabel, MIN_RUN_RECORD_SEC } from "./indoor-run-progress";
import {
  averageIncline,
  clampSetting,
  kmLabel,
  paceLabel,
  parseSetting,
  SETTING_RANGE,
  type RunTotals,
  type SettingKind,
} from "./indoor-run-session";
import { COMPANIONS, type CompanionKey } from "./companion";

const MAIN = "h-14 w-full rounded-full bg-brand text-base font-bold text-zinc-950 disabled:opacity-40";
const SUB = "h-14 w-full rounded-full bg-white/10 text-base font-semibold text-zinc-50";

/** 아래에서 올라오는 시트 — 네이티브 dialog 라 포커스가 갇히고 뒤 화면은 눌리지 않는다. */
function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useBackClose(true, onClose);
  useEffect(() => {
    const el = ref.current;
    const opener = document.activeElement;
    if (el && !el.open) el.showModal();
    return () => {
      el?.close();
      // 열기 전에 누른 버튼으로 포커스를 돌려준다.
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
  // 운동 모드의 영상 자리 규칙(모서리·테두리 지우기)이 시트에 걸리지 않게 body 에 그린다.
  return createPortal(
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      // 운동 모드의 스와이프·Esc(운동 끝내기)로 새지 않게.
      onKeyDown={stop}
      onPointerDown={stop}
      onPointerMove={stop}
      onPointerUp={stop}
      className="dark fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border-0 bg-zinc-900 p-0 text-zinc-50 backdrop:bg-black/60"
    >
      <div className="flex flex-col gap-3 p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)]">{children}</div>
    </dialog>,
    document.body,
  );
}

export function FinishSheet({ totals, isLast, onConfirm, onClose }: {
  totals: RunTotals;
  isLast: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const pace = totals.distanceM > 0 ? totals.sec / (totals.distanceM / 1000) : null;
  const rows: [string, string, string][] = [
    ["달린 거리", kmLabel(totals.distanceM), "km"],
    ["칼로리", String(Math.floor(totals.kcal)), "kcal"],
    ["평균 페이스", paceLabel(pace), "/km"],
    ["평균 경사", averageIncline(totals).toFixed(1), "%"],
  ];
  return (
    <Sheet label="런닝 끝내기" onClose={onClose}>
      <h3 className="text-xl font-bold">런닝을 끝낼까요?</h3>
      <dl className="grid grid-cols-2 gap-2" data-testid="indoor-run-summary">
        <div className="col-span-2 rounded-2xl bg-white/5 px-4 py-3 text-center">
          <dt className="text-xs text-zinc-300">운동 시간</dt>
          <dd className="text-4xl font-bold tabular-nums">{clockLabel(totals.sec)}</dd>
        </div>
        {rows.map(([name, value, unit]) => (
          <div key={name} className="rounded-2xl bg-white/5 px-4 py-2.5">
            <dt className="text-xs text-zinc-300">{name}</dt>
            <dd className="text-2xl font-bold tabular-nums">
              {value}
              <small className="ml-1 text-sm font-semibold text-zinc-300">{unit}</small>
            </dd>
          </div>
        ))}
      </dl>
      {totals.sec < MIN_RUN_RECORD_SEC ? (
        <p className="text-sm leading-6 text-zinc-300">1분이 안 돼서 런닝 기록에는 남지 않고, 운동 완료만 표시돼요.</p>
      ) : null}
      <button type="button" data-testid="indoor-run-save" className={MAIN} onClick={onConfirm}>
        {isLast ? "기록하고 종료" : "기록하고 다음 운동으로"}
      </button>
      <button type="button" className={SUB} onClick={onClose}>계속 달리기</button>
    </Sheet>
  );
}

const PRESETS: Record<SettingKind, [string, number][]> = {
  speed: [["걷기", 5], ["빠르게 걷기", 6.5], ["조깅", 8], ["달리기", 10]],
  incline: [["평지", 0], ["", 2], ["", 5], ["", 8], ["", 12]],
};

export function SettingSheet({ kind, value, onApply, onClose }: {
  kind: SettingKind;
  value: number;
  onApply: (v: number) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState(value.toFixed(1));
  const [error, setError] = useState<string | null>(null);
  const name = kind === "speed" ? "속도" : "경사";
  const unit = kind === "speed" ? "km/h" : "%";
  const { min, max } = SETTING_RANGE[kind];
  const parsed = parseSetting(kind, text);
  const current = "value" in parsed ? parsed.value : null;
  const put = (v: number) => {
    setText(clampSetting(kind, v).toFixed(1));
    setError(null);
  };
  const bump = "flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-full bg-white/10 text-xl font-bold leading-none";
  return (
    <Sheet label={`${name} 맞추기`} onClose={onClose}>
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if ("error" in parsed) setError(parsed.error);
          else onApply(parsed.value);
        }}
      >
        <h3 className="text-xl font-bold">{name} 맞추기</h3>
        <p id="indoor-setting-desc" className="text-sm text-zinc-300">
          런닝머신 계기판 숫자를 그대로 넣어요 · {min}–{max} {unit}
        </p>
        <div className="flex items-center gap-2.5">
          <button type="button" aria-label={`${name} 0.1 내리기`} className={bump} onClick={() => put((current ?? value) - 0.1)}>
            −<span className="mt-1 text-xs font-semibold text-zinc-300">0.1</span>
          </button>
          <label className="flex h-16 min-w-0 flex-1 items-center justify-center gap-1 rounded-2xl border border-white/20 bg-zinc-950 focus-within:border-brand">
            <span className="sr-only">{`${name} ${unit}`}</span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              autoFocus
              value={text}
              aria-invalid={error ? true : undefined}
              aria-describedby="indoor-setting-desc"
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => {
                setText(e.target.value);
                setError(null);
              }}
              className="w-24 bg-transparent text-right text-3xl font-bold tabular-nums outline-none"
            />
            <span aria-hidden="true" className="text-sm font-semibold text-zinc-300">{unit}</span>
          </label>
          <button type="button" aria-label={`${name} 0.1 올리기`} className={bump} onClick={() => put((current ?? value) + 0.1)}>
            +<span className="mt-1 text-xs font-semibold text-zinc-300">0.1</span>
          </button>
        </div>
        {error ? <p role="alert" className="text-sm text-red-300">{error}</p> : null}
        <div role="group" aria-label="자주 쓰는 값" className="flex flex-wrap gap-2">
          {PRESETS[kind].map(([label, v]) => (
            <button
              key={v}
              type="button"
              aria-pressed={current === v}
              onClick={() => put(v)}
              className={`h-11 flex-auto rounded-full border px-3 text-sm font-semibold ${current === v ? "border-brand text-brand" : "border-white/20"}`}
            >
              {label ? `${label} ${v}` : `${v}%`}
            </button>
          ))}
        </div>
        <button type="submit" className={MAIN}>적용</button>
        <button type="button" className={SUB} onClick={onClose}>취소</button>
      </form>
    </Sheet>
  );
}

export function CompanionSheet({ value, onPick, onClose }: {
  value: CompanionKey;
  onPick: (key: CompanionKey) => void;
  onClose: () => void;
}) {
  return (
    <Sheet label="같이 뛰는 친구" onClose={onClose}>
      <h3 className="text-xl font-bold">같이 뛸 친구를 골라요</h3>
      {COMPANIONS.map((c) => (
        <button
          key={c.key}
          type="button"
          aria-pressed={c.key === value}
          onClick={() => onPick(c.key)}
          className={`flex h-14 w-full items-center gap-3 rounded-2xl border px-2 text-left text-base font-semibold ${c.key === value ? "border-brand text-brand" : "border-white/20"}`}
        >
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-zinc-700 text-zinc-200">
            <span aria-hidden="true">{c.name[0]}</span>
            <Image src={c.portrait} alt="" fill unoptimized sizes="40px" className="object-cover text-transparent" />
          </span>
          {c.name}
        </button>
      ))}
    </Sheet>
  );
}

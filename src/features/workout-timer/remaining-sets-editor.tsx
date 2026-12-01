"use client";

import { useRef, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { expandSetGroups, groupConsecutiveSets, isValidSetDetails, type SetDetail } from "@/features/routine/set-details";

type Row = { id: number; weight: string; reps: string; sets: string };

export function RemainingSetsEditor({ getRemaining, completed, onApply }: {
  getRemaining: () => SetDetail[];
  completed: number;
  onApply: (details: SetDetail[]) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const nextId = useRef(0);
  const [rows, setRows] = useState<Row[]>([]);
  const max = 20 - completed;
  const groups = rows.map(row => ({
    weightKg: row.weight === "" ? null : Number(row.weight),
    reps: Number(row.reps),
    count: Number(row.sets),
  }));
  const total = groups.reduce((sum, group) => sum + group.count, 0);
  const countsValid = groups.every(group => Number.isInteger(group.count) && group.count >= 1);
  const valid = countsValid && total <= max && isValidSetDetails(groups);

  function openEditor() {
    setRows(groupConsecutiveSets(getRemaining()).map(group => ({
      id: nextId.current++,
      weight: String(group.weightKg ?? ""),
      reps: String(group.reps),
      sets: String(group.count),
    })));
    dialog.current?.showModal();
  }

  function change(id: number, key: "weight" | "reps" | "sets", value: string) {
    setRows(current => current.map(row => row.id === id ? { ...row, [key]: value } : row));
  }

  const columns = "grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_2.5rem] items-center gap-2";
  const input = "h-12 w-full min-w-0 rounded-xl border border-white/10 bg-white/[0.055] px-1 text-center text-lg font-semibold tabular-nums text-white outline-none focus:border-brand focus:ring-1 focus:ring-brand";

  return <>
    <button type="button" onClick={openEditor}
      className="mt-2 inline-flex h-9 items-center gap-1.5 self-start rounded-full bg-white/10 px-3 text-xs font-medium text-zinc-200 transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
      <Pencil size={13} aria-hidden="true" /> 남은 세트 편집
    </button>
    <dialog ref={dialog} aria-label="남은 세트 편집" onPointerDown={event => event.stopPropagation()}
      onClick={event => { if (event.target === dialog.current) dialog.current?.close(); }}
      className="fixed inset-x-0 bottom-0 top-auto mx-auto mb-0 w-full max-w-md rounded-t-3xl bg-zinc-900 p-0 text-zinc-100 shadow-2xl backdrop:bg-black/65 sm:inset-y-0 sm:my-auto sm:rounded-3xl">
      <div className="flex max-h-[85dvh] flex-col">
        <header className="flex items-start justify-between px-5 pb-4 pt-5">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">남은 세트 편집</h2>
            <p className="mt-1 text-sm text-muted">오늘 운동 · {completed + 1}세트부터</p>
          </div>
          <button type="button" aria-label="취소" autoFocus onClick={() => dialog.current?.close()}
            className="grid size-10 place-items-center rounded-full bg-white/5 text-zinc-300"><X size={18} /></button>
        </header>
        <div className="overflow-y-auto px-5 pb-3">
          <div aria-hidden="true" className={columns + " mb-2 text-center text-xs font-medium text-muted"}>
            <span>중량 (kg)</span><span>횟수</span><span>세트 수</span>
          </div>
          {rows.map((row, index) => (
            <div key={row.id} className={columns + " mb-2"}>
              <input className={input} aria-label={`${index + 1}묶음 무게(kg)`} type="number" inputMode="decimal" min="0" max="1000" step="any" placeholder="맨몸"
                value={row.weight} onChange={e => change(row.id, "weight", e.target.value)} />
              <input className={input} aria-label={`${index + 1}묶음 횟수`} type="number" inputMode="numeric" min="1" max="100"
                value={row.reps} onChange={e => change(row.id, "reps", e.target.value)} />
              <input className={input} aria-label={`${index + 1}묶음 세트 수`} type="number" inputMode="numeric" min="1" max={max}
                value={row.sets} onChange={e => change(row.id, "sets", e.target.value)} />
              <button type="button" aria-label={`${index + 1}묶음 삭제`} disabled={rows.length === 1}
                className="grid h-12 place-items-center text-muted disabled:invisible"
                onClick={() => setRows(rows.filter(r => r.id !== row.id))}><Trash2 size={16} /></button>
            </div>
          ))}
          <button type="button" disabled={!valid || total >= max}
            onClick={() => setRows([...rows, { ...rows[rows.length - 1], id: nextId.current++, sets: "1" }])}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand disabled:opacity-35">
            <Plus size={16} /> 중량 묶음 추가
          </button>
          {rows.length > 0 && !valid && <p role="status" className="text-sm text-amber-300">
            {total > max ? `남은 세트는 최대 ${max}세트예요.` : "중량은 0~1000kg, 횟수는 1~100회, 세트 수는 1 이상의 정수로 입력해 주세요."}
          </p>}
        </div>
        <footer className="border-t border-white/10 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <button type="button" disabled={!valid} className="h-12 w-full rounded-xl bg-brand font-semibold text-zinc-950 disabled:opacity-35"
            onClick={() => { onApply(expandSetGroups(groups)); dialog.current?.close(); }}>
            {valid ? `남은 ${total}세트 적용` : "남은 세트 적용"}
          </button>
        </footer>
      </div>
    </dialog>
  </>;
}

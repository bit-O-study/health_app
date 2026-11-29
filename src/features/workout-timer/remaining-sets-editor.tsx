"use client";

import { useState } from "react";
import { SetDetailsEditor } from "@/features/routine/components/set-details-editor";
import { isValidSetDetails, type SetDetail } from "@/features/routine/set-details";

export function RemainingSetsEditor({ getRemaining, completed, onApply }: {
  getRemaining: () => SetDetail[];
  completed: number;
  onApply: (details: SetDetail[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [uniform, setUniform] = useState({ sets: 1, reps: 5, weight: "" });
  const [details, setDetails] = useState<SetDetail[] | null>(null);
  const max = 20 - completed;
  if (!open) {
    return <button type="button" className="min-h-10 rounded-full bg-white/10 px-3 text-sm font-semibold text-zinc-100"
      onClick={() => {
        const remaining = getRemaining();
        const first = remaining[0];
        setUniform({ sets: remaining.length, reps: first.reps, weight: String(first.weightKg ?? "") });
        setDetails(remaining.every(s => s.weightKg === first.weightKg && s.reps === first.reps) ? null : remaining);
        setOpen(true);
      }}>남은 세트 편집</button>;
  }
  const draft = details ?? (Number.isInteger(uniform.sets) && uniform.sets > 0 && uniform.sets <= max
    ? Array.from({ length: uniform.sets }, () => ({
        weightKg: uniform.weight === "" ? null : Number(uniform.weight), reps: uniform.reps,
      }))
    : []);
  return <section aria-label="남은 세트 편집" onPointerDown={e => e.stopPropagation()}
    className="w-full rounded-xl border app-field p-3 text-foreground">
    <p className="mb-2 text-sm font-semibold">오늘 {completed + 1}세트부터 · 최대 {max}세트</p>
    <SetDetailsEditor {...uniform} setDetails={details}
      onUniformChange={patch => setUniform(prev => ({ ...prev, ...patch }))}
      onSetDetailsChange={setDetails} />
    <div className="mt-3 flex items-center gap-3">
      <button type="button" disabled={!isValidSetDetails(draft) || draft.length > max}
        className="min-h-10 rounded-lg bg-brand px-3 text-sm font-semibold text-zinc-950 disabled:opacity-40"
        onClick={() => { onApply(draft); setOpen(false); }}>오늘 운동에 적용</button>
      <button type="button" className="min-h-10 px-2 text-sm" onClick={() => setOpen(false)}>취소</button>
    </div>
  </section>;
}

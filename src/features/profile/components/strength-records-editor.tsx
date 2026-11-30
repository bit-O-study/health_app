"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Pencil } from "lucide-react";

import { saveStrengthRecordsAction } from "@/features/profile/actions";
import {
  STRENGTH_EXERCISES,
  strengthWeightTotal,
  type StrengthRecords,
} from "@/features/profile/strength-records";

export function StrengthEditor({ records }: { records: StrengthRecords }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const total = strengthWeightTotal(records);
  const hasRecords = STRENGTH_EXERCISES.some(({ key }) => records[key] !== null);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await saveStrengthRecordsAction(formData);
      if (result.ok) setEditing(false);
      else setError(result.error);
    });
  }

  return (
    <div className="app-card p-3">
      {editing ? (
        <form onSubmit={save}>
          <p className="mb-2 text-xs text-muted">중량은 최고 1회(1RM), 풀업은 한 세트 최다 횟수를 입력하세요.</p>
          <fieldset disabled={pending}>
            <div className="grid grid-cols-6 gap-2 [&>*]:col-span-2 [&>:nth-last-child(-n+2)]:col-span-3">
              {STRENGTH_EXERCISES.map(({ key, label, unit }) => (
                <label key={key} className="block min-w-0 text-xs text-muted">
                  {label} ({unit})
                  <input
                    name={key}
                    inputMode={unit === "kg" ? "decimal" : "numeric"}
                    defaultValue={records[key] ?? ""}
                    placeholder="—"
                    className="mt-1 block h-10 w-full rounded-[10px] bg-zinc-100 px-2 text-base text-zinc-950 outline-none focus:ring-2 focus:ring-brand/40 dark:bg-white/[0.08] dark:text-zinc-100"
                  />
                </label>
              ))}
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-10 rounded-[10px] px-3 text-sm font-semibold text-muted disabled:opacity-50"
              >
                취소
              </button>
              <button
                type="submit"
                className="min-h-10 rounded-[10px] bg-brand px-3 text-sm font-semibold text-white disabled:opacity-50 dark:text-zinc-950"
              >
                {pending ? "저장 중…" : "저장"}
              </button>
            </div>
          </fieldset>
          {error ? <p role="alert" className="mt-2 text-xs text-danger">{error}</p> : null}
        </form>
      ) : (
        <>
          <div className="grid grid-cols-6 gap-y-3 [&>*]:col-span-2 [&>:nth-last-child(-n+2)]:col-span-3">
            {STRENGTH_EXERCISES.map(({ key, label, unit }) => (
              <div key={key} className="min-w-0 px-1 text-center">
                <p className="text-xs text-muted">{label}</p>
                <p className="mt-0.5 text-base font-semibold tabular-nums">
                  {records[key] ?? "—"}
                  {records[key] !== null ? <span className="ml-0.5 text-xs text-muted">{unit}</span> : null}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-[var(--line)] pt-2">
            <p className="text-sm font-semibold tabular-nums">
              {total !== null ? `3대 합계 ${total} kg` : <span className="text-xs font-normal text-muted">스쿼트·벤치프레스·데드리프트 입력 시 3대 합계 표시</span>}
            </p>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setEditing(true);
              }}
              className="inline-flex min-h-9 items-center gap-1 rounded-[10px] px-2 text-sm font-semibold text-brand"
            >
              <Pencil aria-hidden="true" size={13} />
              {hasRecords ? "기록 수정" : "기록 입력"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

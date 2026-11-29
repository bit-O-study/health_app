"use client";

import { useState } from "react";
import { Plus, Wand2, X } from "lucide-react";

import { PlateHint } from "@/features/routine/components/plate-hint";
import { SetSchemePicker } from "@/features/routine/components/set-scheme-picker";
import { describeSetPattern } from "@/features/routine/set-scheme";
import { expandSetGroups, groupConsecutiveSets, type SetDetail } from "@/features/routine/set-details";

type Draft = { weight: string; reps: string; count: number };

/**
 * 무게·횟수 고정이 꺼진 상태에서 세트 방식을 쓰려 할 때의 입구.
 *
 * 고정은 **개인설정 전체에 걸리는 값**이라(운동모드에서 무게를 정하던 흐름이 바뀐다)
 * 말없이 켜지 않는다 — 무엇이 바뀌는지 알리고 한 번 더 누르게 한다.
 */
function EnableWeightsPrompt({
  disabled,
  onEnable,
}: {
  disabled: boolean;
  onEnable: () => void | Promise<void>;
}) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        disabled={disabled}
        className="inline-flex min-h-10 items-center gap-1 rounded-md border app-field px-3 text-xs font-semibold text-zinc-600 transition hover:border-brand/40 hover:text-brand disabled:opacity-50 dark:text-zinc-300"
      >
        <Wand2 aria-hidden="true" size={12} />
        세트 방식
      </button>
    );
  }

  return (
    <div className="basis-full rounded-[10px] bg-zinc-100 p-2 dark:bg-white/[0.06]">
      <p className="text-xs text-zinc-600 dark:text-zinc-300">
        드롭세트·피라미드는 기준 무게가 있어야 만들 수 있어요. 계획에서 무게·횟수를
        정하도록 <b>무게·횟수 고정</b>을 켤까요? (설정에서 다시 끌 수 있어요)
      </p>
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onEnable();
            } finally {
              setBusy(false);
            }
          }}
          className="inline-flex relative h-8 after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] items-center rounded-full bg-brand px-3 text-xs font-semibold text-white transition disabled:opacity-50 dark:text-zinc-950"
        >
          {busy ? "켜는 중…" : "켜고 계속"}
        </button>
        <button
          type="button"
          onClick={() => setAsking(false)}
          disabled={busy}
          className="text-xs font-semibold text-zinc-500 underline-offset-2 hover:underline dark:text-zinc-400"
        >
          취소
        </button>
      </div>
    </div>
  );
}

function draftsToDetails(rows: Draft[]): SetDetail[] {
  return expandSetGroups(rows.map((r) => ({
    count: r.count,
    weightKg: r.weight.trim() === "" ? null : Number(r.weight),
    reps: Number(r.reps),
  })));
}

/**
 * 한 운동의 세트·횟수·무게 입력 위젯. "세트별 다르게" 토글로 균일 ↔ 세트별
 * (드롭세트·피라미드) 모드를 전환한다. 세트별 모드의 입력 초안(빈칸=맨몸 허용)은
 * 내부 string state 로 보관하고, 변경 시마다 부모에 SetDetail[] 로 올린다.
 *
 * plan-editor / daily-main-editor 의 운동 행에서 공통으로 사용.
 */
export function SetDetailsEditor({
  sets,
  reps,
  weight,
  setDetails,
  exerciseId,
  equipment,
  disabled = false,
  onlySets = false,
  onEnableWeightReps,
  minSets = 1,
  onUniformChange,
  onSetDetailsChange,
}: {
  sets: number;
  reps: number;
  /** 균일 모드 무게 입력값(문자열, 빈칸=맨몸) */
  weight: string;
  setDetails: SetDetail[] | null;
  /** 세트 방식의 증량 단위 판단용(종목 크기). 없으면 기구만 보고 정한다. */
  exerciseId?: string;
  /** 원판 안내용 기구. 바벨·스미스·랜드마인이 아니면 안내를 안 그린다. */
  equipment?: string | null;
  disabled?: boolean;
  /** 무게·횟수 '고정' 끔 — 세트 수만 입력받고 무게/횟수/세트별은 숨긴다(운동모드에서 설정). */
  onlySets?: boolean;
  /**
   * 고정이 꺼진 상태에서 세트 방식을 쓰려 할 때 — 무게·횟수 고정을 켠다.
   * 넘기지 않으면 예전처럼 아무것도 그리지 않는다.
   */
  onEnableWeightReps?: () => void | Promise<void>;
  /**
   * 고를 수 있는 총 세트 수의 하한 — 오늘 이미 완료한 세트 수(운동모드와 같은 규칙).
   * 세트 완료를 취소하기 전엔 이 아래로 못 줄인다. 기본 1.
   */
  minSets?: number;
  onUniformChange: (patch: {
    sets?: number;
    reps?: number;
    weight?: string;
  }) => void;
  onSetDetailsChange: (sd: SetDetail[] | null) => void;
}) {
  const [perSet, setPerSet] = useState(
    !onlySets && !!setDetails && setDetails.length > 0,
  );
  const [grouped, setGrouped] = useState(() =>
    !!setDetails && groupConsecutiveSets(setDetails).length < setDetails.length,
  );
  const [rows, setRows] = useState<Draft[]>(() =>
    setDetails && setDetails.length > 0
      ? groupConsecutiveSets(setDetails).map((s) => ({
          count: s.count,
          weight: s.weightKg === null ? "" : String(s.weightKg),
          reps: String(s.reps),
        }))
      : [{ weight, reps: String(reps), count: 1 }],
  );

  function emit(next: Draft[]) {
    setRows(next);
    onSetDetailsChange(draftsToDetails(next));
  }
  const totalSets = rows.reduce((total, row) => total + row.count, 0);

  function enable(asGroups: boolean) {
    const n = Math.min(20, Math.max(1, sets || 1));
    const seeded = Array.from({ length: asGroups ? 1 : n }, () => ({
      count: asGroups ? n : 1,
      weight,
      reps: String(reps),
    }));
    if (asGroups && n < 20) seeded.push({ ...seeded[0], count: 1 });
    setGrouped(asGroups);
    setRows(seeded);
    setPerSet(true);
    onSetDetailsChange(draftsToDetails(seeded));
  }
  function disable() {
    setPerSet(false);
    onSetDetailsChange(null);
  }
  function addRow() {
    if (totalSets >= 20) return;
    const last = rows[rows.length - 1];
    emit([...rows, { ...last, count: 1 }]);
  }
  function removeRow(i: number) {
    if (totalSets - rows[i].count < Math.max(1, minSets)) return;
    emit(rows.filter((_, idx) => idx !== i));
  }
  function patch(i: number, key: "weight" | "reps", val: string) {
    emit(rows.map((r, idx) => (idx === i ? { ...r, [key]: val } : r)));
  }

  /** 세트 방식으로 한 번에 채우기 — 세트별 모드로 바꾸면서 값을 넣는다. */
  function applyScheme(details: SetDetail[]) {
    setGrouped(false);
    const next = details.map((d) => ({
      count: 1,
      weight: d.weightKg === null ? "" : String(d.weightKg),
      reps: String(d.reps),
    }));
    setRows(next);
    setPerSet(true);
    onSetDetailsChange(details);
  }

  const patternLabel = describeSetPattern(draftsToDetails(rows));

  const numCls =
    "h-9 w-14 rounded-md border app-field px-2 text-center text-sm";
  const wCls =
    "h-9 w-16 rounded-md border app-field px-2 text-center text-sm";

  // 무게·횟수 고정 끔 → 편집기에선 수치 입력도, 안내 문구도 안 보인다.
  // 세트·무게·횟수 모두 운동모드에서 그때그때 설정·기록한다.
  //
  // 다만 **세트 방식(드롭·피라미드…)은 기준 무게가 있어야 성립한다.** 그래서 이 모드에서도
  // 입구만 열어 두고, 누르면 "무게·횟수 고정을 켤까요?" 를 물어본 뒤 켠다.
  if (onlySets) {
    if (!onEnableWeightReps) return null;
    return <EnableWeightsPrompt disabled={disabled} onEnable={onEnableWeightReps} />;
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5 basis-full sm:basis-auto">
      {minSets > 1 ? (
        <p data-testid="sets-min-hint" className="text-xs text-zinc-500 dark:text-zinc-400">
          {minSets}세트 완료 — 완료를 취소하기 전엔 {minSets}세트 아래로 못 줄여요.
        </p>
      ) : null}
      {perSet ? (
        <>
          {/* 저장된 건 숫자뿐이라, 무게 흐름을 읽어 방식 이름을 되짚어 보여준다. */}
          {patternLabel ? (
            <span className="text-xs font-semibold text-brand">
              {patternLabel}
            </span>
          ) : null}
          {rows.map((row, i) => (
            <div key={i} className="flex flex-wrap items-center gap-1.5">
              <span className="w-9 shrink-0 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                {i + 1}{grouped ? "묶음" : "세트"}
              </span>
              <input
                aria-label={`${i + 1}${grouped ? "묶음" : "세트"} 무게(kg)`}
                type="number"
                inputMode="decimal"
                placeholder="kg"
                value={row.weight}
                onChange={(e) => patch(i, "weight", e.target.value)}
                disabled={disabled}
                className={wCls}
              />
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                kg ×
              </span>
              <input
                aria-label={`${i + 1}${grouped ? "묶음" : "세트"} 횟수`}
                type="number"
                inputMode="numeric"
                value={row.reps}
                onChange={(e) => patch(i, "reps", e.target.value)}
                disabled={disabled}
                className={numCls}
              />
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                회
              </span>
              {grouped && (
                <select
                  aria-label={`${i + 1}묶음 세트 수`}
                  value={row.count}
                  disabled={disabled}
                  onChange={(e) => emit(rows.map((r, idx) =>
                    idx === i ? { ...r, count: Number(e.target.value) } : r,
                  ))}
                  className="h-9 rounded-md border app-field px-1 text-sm"
                >
                  {Array.from({ length: 20 - totalSets + row.count }, (_, idx) => (
                    <option key={idx} value={idx + 1} disabled={totalSets - row.count + idx + 1 < minSets}>
                      {idx + 1}세트
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                aria-label={grouped ? `${i + 1}묶음 삭제` : "세트 삭제"}
                onClick={() => removeRow(i)}
                disabled={disabled || totalSets - row.count < Math.max(1, minSets)}
                className="flex relative h-8 w-8 after:absolute after:-inset-1.5 after:content-[''] items-center justify-center rounded-md text-zinc-400 dark:text-zinc-500 transition hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 disabled:opacity-40"
              >
                <X aria-hidden="true" size={15} />
              </button>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={addRow}
              disabled={disabled || totalSets >= 20}
              className="inline-flex relative h-8 after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] items-center gap-1 rounded-md border border-dashed border-zinc-300 dark:border-zinc-600 px-2.5 text-xs font-semibold text-zinc-600 dark:text-zinc-300 transition hover:border-brand/40 hover:text-brand disabled:opacity-50"
            >
              <Plus aria-hidden="true" size={13} />
              {grouped ? "중량 묶음 추가" : "세트 추가"}
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                if (grouped) {
                  setRows(rows.flatMap((row) =>
                    Array.from({ length: row.count }, () => ({ ...row, count: 1 })),
                  ));
                } else {
                  setRows(groupConsecutiveSets(draftsToDetails(rows)).map((group) => ({
                    weight: group.weightKg === null ? "" : String(group.weightKg),
                    reps: String(group.reps),
                    count: group.count,
                  })));
                }
                setGrouped(!grouped);
              }}
              className="min-h-9 text-xs font-semibold text-brand"
            >
              {grouped ? "세트별 다르게" : "중량 묶음 편집"}
            </button>
            <SetSchemePicker
              sets={totalSets}
              reps={Number(rows[0]?.reps) || reps}
              weightKg={
                rows[0]?.weight.trim() ? Number(rows[0].weight) : null
              }
              exerciseId={exerciseId ?? ""}
              equipment={equipment}
              disabled={disabled}
              onApply={applyScheme}
            />
            <button
              type="button"
              onClick={disable}
              disabled={disabled}
              className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 underline-offset-2 hover:underline"
            >
              균일하게
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            aria-label="세트"
            type="number"
            inputMode="numeric"
            min={Math.max(1, minSets)}
            value={sets}
            // 완료한 세트 아래로는 못 내린다 — 입력하면 하한으로 올린다(운동모드 clampTotalSets 와 같은 규칙).
            onChange={(e) => {
              const v = Number(e.target.value);
              onUniformChange({ sets: minSets > 1 && v < minSets ? minSets : v });
            }}
            disabled={disabled}
            className={numCls}
          />
          <span className="text-xs text-zinc-500 dark:text-zinc-400">세트</span>
          <input
            aria-label="횟수"
            type="number"
            inputMode="numeric"
            value={reps}
            onChange={(e) => onUniformChange({ reps: Number(e.target.value) })}
            disabled={disabled}
            className={numCls}
          />
          <span className="text-xs text-zinc-500 dark:text-zinc-400">회</span>
          <input
            aria-label="무게(kg)"
            type="number"
            inputMode="decimal"
            placeholder="kg"
            value={weight}
            onChange={(e) => onUniformChange({ weight: e.target.value })}
            disabled={disabled}
            className={wCls}
          />
          <button
            type="button"
            onClick={() => enable(false)}
            disabled={disabled}
            className="inline-flex relative h-7 after:absolute after:-inset-y-2 after:inset-x-0 after:content-[''] items-center rounded-md border app-field px-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300 transition hover:border-brand/40 hover:text-brand"
          >
            세트별 다르게
          </button>
          <button
            type="button"
            onClick={() => enable(true)}
            disabled={disabled || !Number.isInteger(sets) || sets < 1 || sets > 20}
            className="inline-flex min-h-9 items-center gap-1 rounded-md border app-field px-2 text-xs font-semibold text-brand disabled:opacity-50"
          >
            <Plus aria-hidden="true" size={13} />
            {sets === 20 ? "중량 묶음 편집" : "중량 묶음 추가"}
          </button>
          {/* 균일 모드에서도 방식만 고르면 바로 세트별로 채워진다 —
              드롭세트를 하려고 먼저 '세트별 다르게' 를 누를 필요가 없다. */}
          <SetSchemePicker
            sets={sets}
            reps={reps}
            weightKg={weight.trim() === "" ? null : Number(weight)}
            exerciseId={exerciseId ?? ""}
            equipment={equipment}
            disabled={disabled}
            onApply={applyScheme}
          />
          {/* 원판 구성 — 바벨·스미스·랜드마인일 때만. 세트별 모드에서는 안 그린다:
              세트마다 무게가 다른데 줄마다 안내를 붙이면 20세트에서 화면이 안내로 덮인다.
              그 경우 필요한 안내는 실제로 끼우는 순간(운동모드)에 나온다. */}
          <div className="basis-full">
            <PlateHint
              weightKg={weight.trim() === "" ? null : Number(weight)}
              equipment={equipment}
              compact
            />
          </div>
        </div>
      )}
    </div>
  );
}

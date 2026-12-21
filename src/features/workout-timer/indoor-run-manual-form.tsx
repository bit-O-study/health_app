"use client";
import { useState } from "react";
import { treadmillError, type TreadmillSettings } from "./indoor-run-manual";

export function IndoorRunManualForm({
  initial,
  disabled,
  onComplete,
  onTimer,
  onCancel,
}: {
  initial: TreadmillSettings;
  disabled?: boolean;
  onComplete: (v: TreadmillSettings) => void;
  onTimer: (v: TreadmillSettings) => void;
  onCancel: () => void;
}) {
  const [incline, setIncline] = useState(String(initial.incline));
  const [speed, setSpeed] = useState(String(initial.speedKmh));
  const [minutes, setMinutes] = useState(String(initial.minutes));
  const [error, setError] = useState<string | null>(null);
  const values = {
    incline: incline.trim() ? Number(incline) : NaN,
    speedKmh: speed.trim() ? Number(speed) : NaN,
    minutes: minutes.trim() ? Number(minutes) : NaN,
  };
  const invalid = treadmillError(values);
  function submit(timer: boolean) {
    if (disabled) return;
    if (invalid) {
      setError(invalid);
      return;
    }
    (timer ? onTimer : onComplete)(values);
  }
  return (
    <form
      data-testid="indoor-run-manual-form"
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
      noValidate
      className="space-y-4 rounded-2xl border border-white/20 bg-zinc-900 p-4 text-zinc-100"
    >
      <h3 className="font-semibold">수동으로 운동 기록</h3>
      <p className="text-sm leading-6 text-zinc-400">
        런닝머신에 표시된 높이·평균 속도·운동 시간을 입력해 주세요. 자동 인식
        기록 대신 이 값으로 저장해요.
      </p>
      <div className="grid grid-cols-3 gap-2">
        <label className="text-xs">
          높이(경사도 %)
          <input
            aria-label="높이(경사도 %)"
            type="number"
            inputMode="numeric"
            min="0"
            max="15"
            step="1"
            value={incline}
            onChange={(e) => setIncline(e.target.value)}
            className="mt-2 min-h-12 w-full rounded-xl bg-zinc-800 px-3 text-base"
          />
        </label>
        <label className="text-xs">
          속도(km/h)
          <input
            aria-label="속도(km/h)"
            type="number"
            inputMode="decimal"
            min="0.1"
            max="30"
            step="0.1"
            value={speed}
            onChange={(e) => setSpeed(e.target.value)}
            className="mt-2 min-h-12 w-full rounded-xl bg-zinc-800 px-3 text-base"
          />
        </label>
        <label className="text-xs">
          시간(분)
          <input
            aria-label="시간(분)"
            type="number"
            inputMode="decimal"
            min="1"
            max="300"
            step="0.1"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            className="mt-2 min-h-12 w-full rounded-xl bg-zinc-800 px-3 text-base"
          />
        </label>
      </div>
      {!invalid ? (
        <p data-testid="indoor-run-manual-distance" className="text-sm">
          계산 거리 {((values.speedKmh * values.minutes) / 60).toFixed(2)}km ·
          걸음 수는 기록하지 않아요
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-amber-200">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={disabled}
        className="min-h-12 w-full rounded-full bg-brand px-4 font-semibold text-zinc-950 disabled:opacity-40"
      >
        이 값으로 완료
      </button>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => submit(true)}
          disabled={disabled}
          className="min-h-12 flex-1 rounded-full bg-white/10 px-3 text-sm"
        >
          이 설정으로 타이머 시작
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-12 rounded-full bg-white/10 px-4 text-sm"
        >
          취소
        </button>
      </div>
    </form>
  );
}

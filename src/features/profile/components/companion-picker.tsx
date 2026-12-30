"use client";

import Image from "next/image";
import { useState } from "react";
import { Check, Users } from "lucide-react";

import { COMPANIONS, saveCompanion, useCompanion } from "@/features/workout-timer/companion";

/** 런닝머신 3D 화면에서 같이 뛸 캐릭터. 이 기기에만 저장하고, 운동 중 고르기와 같은 값을 쓴다. */
export function CompanionPicker() {
  const companion = useCompanion();
  const [notSaved, setNotSaved] = useState(false);
  const [broken, setBroken] = useState<string[]>([]);

  return (
    <div className="px-3 py-2.5" data-testid="companion-picker">
      <div className="flex items-center gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600 dark:bg-white/[0.08] dark:text-zinc-300">
          <Users aria-hidden="true" size={16} />
        </span>
        <span id="companion-title" className="min-w-0 flex-1 text-base text-zinc-900 dark:text-zinc-100">
          런닝머신 캐릭터
        </span>
      </div>

      <div role="radiogroup" aria-labelledby="companion-title" className="mt-3 grid grid-cols-3 gap-[8px]">
        {COMPANIONS.map((c) => {
          const active = companion === c.key;
          return (
            <label
              key={c.key}
              className={`relative flex min-w-0 cursor-pointer flex-col items-center gap-[8px] rounded-2xl p-[8px] ring-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-brand ${
                active ? "bg-brand/10 ring-brand" : "ring-transparent"
              }`}
            >
              <input
                type="radio"
                name="treadmill-companion"
                value={c.key}
                checked={active}
                onChange={() => setNotSaved(!saveCompanion(c.key))}
                className="sr-only"
              />
              <span className="relative flex aspect-square w-full max-w-[96px] items-center justify-center overflow-hidden rounded-xl bg-zinc-200 text-xl font-semibold text-zinc-600 dark:bg-zinc-700 dark:text-zinc-200">
                {/* 사진을 못 받으면 첫 글자가 보인다. */}
                <span aria-hidden="true">{c.name[0]}</span>
                {broken.includes(c.key) ? null : (
                  <Image
                    src={c.portrait}
                    alt=""
                    fill
                    unoptimized
                    sizes="96px"
                    onError={() => setBroken((keys) => [...keys, c.key])}
                    className="object-cover text-transparent"
                  />
                )}
              </span>
              <span
                className={`text-sm text-zinc-900 dark:text-zinc-100 ${active ? "font-semibold" : ""}`}
              >
                {c.name}
              </span>
              {active ? (
                <span className="absolute right-[4px] top-[4px] flex h-[24px] w-[24px] items-center justify-center rounded-full bg-brand text-white dark:text-zinc-950">
                  <Check aria-hidden="true" size={16} strokeWidth={3} />
                </span>
              ) : null}
            </label>
          );
        })}
      </div>

      <p role="status" className="text-xs text-danger">
        {notSaved ? <span className="mt-2 block">이 기기에 저장되지 않아요</span> : null}
      </p>
    </div>
  );
}

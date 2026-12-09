"use client";
import { useActionState, useState, type ReactNode } from "react";
import { trainerAction } from "./actions";
import { SHARE_FIELDS, SHARE_LABELS, type Sharing } from "./types";

/**
 * 만든 초대 링크 보내기 — 링크 공유(휴대폰 공유창) · 링크 복사.
 * 2026-12-09 사용자 요청: 카카오톡 보내기(카카오 공유 카드)는 막는다. 알림톡도 꺼져 있다.
 * 트레이너가 링크를 복사하거나 공유창에서 원하는 앱을 골라 직접 보낸다.
 */
function InviteShare({ link }: { link: string }) {
  const [note, setNote] = useState("");
  async function share() {
    setNote("");
    // 공유창이 없는 곳(일부 앱 화면·PC)에서는 복사로 대신한다.
    if (typeof navigator.share !== "function") return copy();
    try {
      await navigator.share({ title: "헬쑤 · 트레이너 초대", text: "트레이너가 연결을 요청했어요. 공유할 항목을 확인하고 수락해 주세요. (7일 동안 쓸 수 있어요)", url: link });
    } catch {
      /* 공유창을 닫은 경우 — 아무것도 안 한다. */
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setNote("링크를 복사했어요. 회원에게 붙여 넣어 보내 주세요.");
    } catch {
      setNote("복사하지 못했어요. 아래 링크를 길게 눌러 복사해 주세요.");
    }
  }
  const btn = "min-h-11 flex-1 rounded-xl px-4 py-2 text-sm font-semibold";
  return <div className="space-y-2" data-testid="trainer-invite-share">
    <div className="flex gap-2">
      <button type="button" onClick={copy} className={`${btn} bg-brand text-white dark:text-zinc-950`}>링크 복사</button>
      <button type="button" onClick={share} className={`${btn} border border-line`}>링크 공유</button>
    </div>
    {note && <p role="status" className="text-sm">{note}</p>}
    <label className="block space-y-1 text-sm">초대 링크 (7일 유효)<input readOnly value={link} onFocus={event => event.target.select()} className="min-h-11 w-full rounded-lg border border-line px-2" /></label>
  </div>;
}
export function TrainerForm({ intent, label, children }: { intent: string; label: string; children?: ReactNode }) {
  const [state, action, pending] = useActionState(trainerAction, { ok: false, message: "" });
  return <form action={action} className="space-y-3">
    <input type="hidden" name="intent" value={intent} />
    <fieldset disabled={pending} className="space-y-3 disabled:opacity-60">{children}
      <button className="min-h-11 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white dark:text-zinc-950" type="submit">{pending ? "처리 중…" : label}</button>
    </fieldset>
    {state.message && <p role={state.ok ? "status" : "alert"} className="text-sm leading-6">{state.message}</p>}
    {state.link && <InviteShare link={state.link} />}
  </form>;
}
export function SharingFields({ initial }: { initial?: Sharing }) {
  return <fieldset className="space-y-2"><legend className="mb-2 text-sm font-semibold">트레이너에게 허용할 정보</legend>
    {SHARE_FIELDS.map(key => <label key={key} className="flex min-h-11 items-center gap-3 text-sm">
      <input type="checkbox" name={key} defaultChecked={initial?.[key] ?? false} className="h-5 w-5 accent-brand" />{SHARE_LABELS[key]}
    </label>)}
  </fieldset>;
}
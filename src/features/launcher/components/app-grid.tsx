"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { visibleApps } from "@/features/launcher/apps";
import { moveApp, orderApps, readAppOrder, readHiddenApps } from "@/features/launcher/home-preferences";
import { AppPickerDialog } from "@/features/launcher/app-picker-dialog";
import { HomeDockEditor, useDockPlacement } from "@/features/launcher/home-dock-editor";
import { useHydrated } from "@/lib/use-hydrated";
import type { AppStatus } from "@/features/home/app-status";

const CHANGE_EVENT = "launcher-apps-changed";
// 작은 아이콘의 옅은 바탕 — 앱의 원래 색 계열. 편집·추가 화면은 원래 진한 색.
const SOFT: Partial<Record<string, string>> = {
  calendar: "bg-sky-100 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
  groups: "bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
  community: "bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300",
  commitments: "bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
};
const serverSnapshot = () => "";
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** 홈 아이콘 선택은 계정별로 이 브라우저에 저장한다. 권한은 visibleApps가 결정한다. */
export function AppGrid({ userId, enabledFlags = [], initialEditing = false, status = {} }: { userId: string; enabledFlags?: readonly string[]; initialEditing?: boolean; status?: Partial<Record<string, AppStatus>> }) {
  const [editing, setEditing] = useState(initialEditing);
  const [addingOpen, setAddingOpen] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const hydrated = useHydrated();
  const storageKey = `helssu:home-hidden-apps:${userId}`;
  const stored = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(storageKey) ?? ""; } catch { return ""; }
  }, serverSnapshot);
  const hidden = readHiddenApps(stored);
  const available = visibleApps(enabledFlags);
  const order = readAppOrder(stored);
  const ordered = orderApps(available, order);
  const apps = ordered.filter(app => !hidden.includes(app.id));
  // 트레이너 앱도 다른 앱과 같다 — 숨겼을 때만 '앱 추가'에 같은 이름으로 나온다.
  // (예전엔 '트레이너 대시보드'라는 바로가기를 늘 따로 띄워 앱이 두 개처럼 보였다, 2026-10-07 정리.)
  const removed = ordered.filter(app => hidden.includes(app.id));
  // 편집 중 내 앱 아이콘을 끌어(또는 눌러 고른 뒤) 아래 하단바 미리보기에 놓는다(2026-10-08).
  function save(nextHidden: string[], nextOrder: string[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ hidden: nextHidden, order: nextOrder }));
      setError(null);
      window.dispatchEvent(new Event(CHANGE_EVENT));
      return true;
    } catch {
      setError("앱 구성을 저장하지 못했어요. 브라우저 저장 공간 설정을 확인해 주세요.");
      return false;
    }
  }

  // 다른 아이콘 위에 놓으면 순서를 바꾼다. 숨긴 앱의 자리도 같이 기억한다.
  const placement = useDockPlacement(userId, available, (id, targetId) => {
    save(hidden, moveApp(ordered.map(app => app.id), id, targetId));
  });

  // 앞의 두 앱은 오늘 상태를 크게 알려 주는 칸, 나머지는 작은 아이콘 줄.
  function big(app: (typeof available)[number], primary: boolean) {
    const Icon = app.icon;
    const st = status[app.id];
    const statusId = `home-status-${app.id}`;
    return <li key={app.id}>
      <Link href={app.home} prefetch={false} data-app={app.id} aria-label={app.label} aria-describedby={st ? statusId : undefined} className={`relative flex min-h-[136px] flex-col justify-between overflow-hidden rounded-3xl p-4 transition-transform active:scale-[0.97] ${primary ? "bg-brand text-white dark:text-zinc-950" : "app-card"}`}>
        <Icon aria-hidden="true" size={104} strokeWidth={1.3} className={`pointer-events-none absolute -bottom-5 -right-5 ${primary ? "opacity-[0.16]" : "text-brand opacity-[0.1]"}`} />
        <span className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-sm font-bold"><Icon aria-hidden="true" size={16} className={primary ? "" : "text-brand"} />{app.label}</span>
          {st?.done ? <span aria-hidden="true" className={`flex h-6 w-6 items-center justify-center rounded-full ${primary ? "bg-white text-brand dark:bg-zinc-950" : "bg-brand text-white dark:text-zinc-950"}`}><Check size={14} strokeWidth={3} /></span> : null}
        </span>
        <span id={statusId} className="relative">
          {st ? <span className="block text-[28px] font-bold leading-tight tracking-tight">{st.value}</span> : <span className="block text-sm font-semibold text-muted">열기 ›</span>}
          {st ? <span className={`mt-1 block truncate text-xs font-medium ${primary ? "opacity-85" : "text-muted"}`}>{st.sub}</span> : null}
        </span>
      </Link>
    </li>;
  }

  const shownStatus = apps.slice(0, 2).flatMap((app) => status[app.id] ?? []);

  function toggle(id: string, hide: boolean) {
    const next = hide ? [...new Set([...hidden, id])] : hidden.filter(value => value !== id);
    return save(next, order);
  }

  function tile(app: (typeof available)[number], adding = false) {
    const Icon = app.icon;
    const content = <>
      <span aria-hidden="true" className={`relative flex h-12 w-12 items-center justify-center rounded-2xl ${!editing && !adding ? SOFT[app.id] ?? "bg-brand/10 text-brand" : `text-white shadow-sm ${app.tone}`}`}>
        <Icon size={22} strokeWidth={1.9} />
        {(editing || adding) && <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-zinc-800 text-white ring-2 ring-white dark:bg-zinc-200 dark:text-zinc-900 dark:ring-zinc-900">
          {adding ? <Plus size={14} /> : <Minus size={14} />}
        </span>}
      </span>
      <span className="max-w-full truncate px-0.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">{app.label}</span>
    </>;
    const className = "flex w-full flex-col items-center gap-1.5 rounded-xl py-1 transition-transform active:scale-90";
    if (editing && !adding) {
      // 편집 중 — 아이콘은 하단바에 놓기(끌기·누르기), 오른쪽 위 − 는 홈에서 숨기기.
      const picked = placement.selected === app.id;
      const over = placement.drag?.over === app.id;
      return <li key={app.id} data-home-app={app.id} className={`relative rounded-xl ${over ? "bg-brand/15 ring-2 ring-brand" : ""}`}>
        <button type="button" aria-label={`${app.label} 하단에 놓기`} aria-pressed={picked} className={`${className} select-none cursor-grab active:cursor-grabbing ${picked ? "ring-2 ring-brand" : ""}`} {...placement.handlers(app.id, { holdOnTouch: true })} onClick={event => placement.click(app.id, undefined, event.detail === 0)}>
          <span aria-hidden="true" className={`flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm ${app.tone}`}><Icon size={22} strokeWidth={1.9} /></span>
          <span className="max-w-full truncate px-0.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">{app.label}</span>
        </button>
        <button type="button" aria-label={`${app.label} 숨기기`} onClick={() => { toggle(app.id, true); placement.cancel(); }} className="absolute left-1/2 top-[-0.6rem] ml-3 flex h-8 w-8 items-center justify-center rounded-full">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-800 text-white ring-2 ring-white dark:bg-zinc-200 dark:text-zinc-900 dark:ring-zinc-900"><Minus size={14} /></span>
        </button>
      </li>;
    }
    return <li key={app.id}>
      {adding ? <button type="button" className={className} aria-label={`${app.label} 추가`} onClick={() => { if (toggle(app.id, false)) setAddingOpen(false); }}>{content}</button>
        : <Link href={app.home} prefetch={false} data-app={app.id} className={className}>{content}</Link>}
    </li>;
  }

  return (
    <nav id="home-apps" aria-label="앱" className="space-y-2">
      <div className="-mb-1 flex items-center justify-between">
        <span className="px-1 text-sm font-bold text-zinc-800 dark:text-zinc-100">내 앱{!editing && shownStatus.length ? <span className="ml-2 text-xs font-semibold text-muted">오늘 {shownStatus.filter((s) => s.done).length}/{shownStatus.length} 완료</span> : null}</span>
        <button type="button" disabled={!hydrated} aria-pressed={editing} onClick={() => { setEditing(!editing); setAddingOpen(false); }} className="min-h-11 rounded-lg px-3 text-sm font-semibold text-brand disabled:opacity-50">{editing ? "완료" : "편집"}</button>
      </div>
      {!editing && apps.length > 0 ? <ul className="grid grid-cols-2 gap-2">{apps.slice(0, 2).map((app, i) => big(app, i === 0))}</ul> : null}
      {editing || apps.length > 2 ? <ul className={editing ? "grid grid-cols-4 gap-x-1 gap-y-3" : "app-card grid grid-cols-4 gap-x-1 gap-y-3 px-2 py-3"}>
        {(editing ? apps : apps.slice(2)).map(app => tile(app))}
        {editing && <li>
          <button type="button" aria-label="앱 추가" aria-expanded={addingOpen} aria-haspopup="dialog" onClick={() => setAddingOpen(!addingOpen)} className="flex w-full flex-col items-center gap-1.5 rounded-xl py-1 transition-transform active:scale-90">
            <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10 text-brand shadow-sm ring-1 ring-inset ring-brand/20"><Plus size={24} strokeWidth={1.9} /></span>
          </button>
        </li>}
      </ul> : null}
      {!editing && apps.length === 0 ? <p className="py-3 text-center text-sm text-muted">편집을 눌러 홈에 앱을 추가해 보세요.</p> : null}
      {editing && <p className="sentences text-xs text-muted"><span>아이콘을 꾹 눌러 끌어 다른 아이콘 위에 놓으면 순서가 바뀌어요.</span><span>앞의 두 앱이 큰 칸이에요.</span><span>아래 하단바로 끌어 놓을 수도 있어요.</span><span>− 는 홈에서 숨기기, + 는 다시 추가예요.</span></p>}
      {editing && addingOpen && <AppPickerDialog onClose={() => setAddingOpen(false)}>
        {removed.length > 0
          ? <ul className="grid grid-cols-4 gap-x-1 gap-y-3">{removed.map(app => tile(app, true))}</ul>
          : <p className="py-5 text-center text-sm text-muted">추가할 수 있는 앱이 모두 홈에 있어요.</p>}
        {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      </AppPickerDialog>}
      {editing && <HomeDockEditor apps={available} placement={placement} />}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </nav>
  );
}

"use server";
import { createHash, randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient, getCurrentUser } from "@/lib/supabase/server";
import { isAdminUser } from "@/features/admin/admin";
import { pushTrainerDisconnect } from "./trainer-push";
import { normalizePhone } from "./types";
import { inviteChannel } from "./solapi";
export type TrainerResult = { ok: boolean; message: string; link?: string };
export async function trainerAction(_previous: TrainerResult, form: FormData): Promise<TrainerResult> {
  if (!(await getCurrentUser())) return { ok: false, message: "로그인이 필요해요." };
  const db = await createSupabaseServerClient();
  const text = (key: string) => String(form.get(key) ?? "");
  const intent = text("intent");
  const sharing = { p_workout: form.get("workout") === "on", p_diet: form.get("diet") === "on", p_body: form.get("body") === "on", p_prescription: form.get("prescription") === "on" };
  let rpc: string;
  let args: Record<string, unknown>;
  let link: string | undefined;
  if (intent === "request") {
    const phone = normalizePhone(text("phone"));
    if (!phone) return { ok: false, message: "휴대폰 번호를 확인해 주세요." };
    rpc = "pt_request_pass"; args = { p_name: text("name"), p_phone: phone };
  } else if (intent === "approve" || intent === "cancel") {
    if (!(await isAdminUser())) return { ok: false, message: "관리자만 변경할 수 있어요." };
    rpc = "pt_admin_pass"; args = { p_trainer: text("trainer"), p_start: text("start"), p_end: text("end"), p_seats: Number(text("seats")), p_active: intent === "approve" };
  } else if (intent === "invite") {
    // 알림톡·문자는 막아 둠(2026-12-08) — 초대는 언제나 링크. 받는 사람은 트레이너가 카카오톡 등에서 고른다.
    const channel = inviteChannel();
    const phone = null;
    const token = randomBytes(32).toString("hex");
    const origin = process.env.NEXT_PUBLIC_SITE_URL;
    if (!origin) return { ok: false, message: "관리자가 앱 주소를 먼저 설정해야 해요." };
    link = new URL(`/trainer/invite/${token}`, origin).toString();
    rpc = "pt_create_invite"; args = { p_hash: createHash("sha256").update(token).digest("hex"), p_phone: phone ?? null, p_channel: channel, p_url: link };
  } else if (intent === "accept") {
    if (form.get("consent") !== "on") return { ok: false, message: "트레이너 연결에 동의해 주세요." };
    rpc = "pt_accept_invite"; args = { p_hash: createHash("sha256").update(text("token")).digest("hex"), ...sharing };
  } else if (intent === "share") {
    rpc = "pt_update_sharing"; args = { p_link: text("connection"), ...sharing };
  } else if (intent === "disconnect") {
    if (form.get("confirm") !== "on") return { ok: false, message: "연결 삭제를 확인해 주세요." };
    rpc = "pt_disconnect"; args = { p_link: text("connection") };
  } else if (intent === "retry") {
    if (!(await isAdminUser())) return { ok: false, message: "관리자만 재전송할 수 있어요." };
    return { ok: false, message: "알림톡·문자 발송은 꺼져 있어요. 초대는 링크로 보내 주세요." };
  } else return { ok: false, message: "지원하지 않는 요청이에요." };
  const { data, error } = await db.rpc(rpc, args);
  if (error) return { ok: false, message: error.code === "P0001" ? error.message : "요청을 처리하지 못했어요. 입력 내용을 확인하고 다시 시도해 주세요." };
  let message = intent === "disconnect" ? "트레이너 연결을 삭제했어요. 관리 권한도 해제됐고, 트레이너에게 앱 알림으로 알렸어요." : intent === "request" ? "신청했어요. 관리자 승인 후 트레이너 앱이 나타나요." : "저장했어요.";
  // 연결을 끊으면 트레이너 앱 푸시(무료)로만 알린다 — 알림톡은 꺼 둠.
  if (intent === "disconnect" && typeof data === "string") await pushTrainerDisconnect(data).catch(() => {});
  // 링크 초대 — 서버가 보낼 것이 없다(발송 행 없음). 아래 버튼으로 트레이너가 직접 보낸다.
  else if (intent === "invite") message = "초대 링크를 만들었어요. 카카오톡으로 보내거나 링크를 복사해 회원에게 전해 주세요.";
  for (const path of ["/home", "/trainer", "/settings/trainers", "/settings/trainer-pass", "/admin/trainers"]) revalidatePath(path);
  revalidatePath("/", "layout");
  if (intent === "accept") redirect("/settings/trainers");
  return { ok: true, message, link };
}
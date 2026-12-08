import { createHmac } from "node:crypto";
/**
 * 알림톡·문자 자동 발송 — 2026-12-08 사용자 결정으로 막아 둠(발송 업체 설정이 없어 보낼 수 없다).
 * 초대는 링크(카카오톡 공유·링크 복사)로만, 연결 해제는 트레이너 앱 알림(푸시)으로만 알린다.
 * 다시 켜려면 true 로 바꾸고 초대 화면의 보내는 방법 선택지를 되살린다.
 */
export const TRAINER_AUTO_MESSAGING = false;
/** 초대는 언제나 링크 공유 — 화면이나 요청에 알림톡·문자가 와도 무시한다. */
export function inviteChannel(): "KAKAO" { return "KAKAO"; }
export function solapiAuthorization(apiKey: string, secret: string, date: string, salt: string) {
  const signature = createHmac("sha256", secret).update(date + salt).digest("hex");
  return `HMAC-SHA256 apiKey=${apiKey}, date=${date}, salt=${salt}, signature=${signature}`;
}
export type Notification = { id: string; kind: "invite" | "disconnect"; channel: "ATA" | "LMS"; phone: string; payload: { trainer: string; member?: string; url?: string } };
export function solapiMessage(note: Notification, config: { from?: string; pfId?: string; inviteTemplate?: string; disconnectTemplate?: string }) {
  if (note.channel === "LMS") {
    if (!config.from || !note.payload.url || note.kind !== "invite") return null;
    return { to: note.phone, from: config.from, type: "LMS", text: `[헬쑤] ${note.payload.trainer} 트레이너의 초대입니다. 공유 항목을 확인하고 수락해 주세요. ${note.payload.url}` };
  }
  const templateId = note.kind === "invite" ? config.inviteTemplate : config.disconnectTemplate;
  if (!config.pfId || !templateId) return null;
  return { to: note.phone, type: "ATA", kakaoOptions: {
    pfId: config.pfId, templateId, disableSms: true,
    variables: note.kind === "invite"
      ? { "#{트레이너}": note.payload.trainer, "#{초대링크}": note.payload.url }
      : { "#{트레이너}": note.payload.trainer, "#{회원}": note.payload.member },
  } };
}
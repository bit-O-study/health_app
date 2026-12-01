/**
 * 인증 오류 원문(영어) → 사용자에게 보여 줄 한글 문구(2026-12-01).
 * 원문이 그대로 뜨면("User already registered", PKCE 설명문) 심사에서도 사용자에게도 고장으로 보인다.
 */
const MESSAGES: [RegExp, string][] = [
  [/invalid login credentials/i, "이메일 또는 비밀번호가 올바르지 않습니다."],
  [/already (been )?registered|already exists/i, "이미 가입된 이메일이에요. 로그인해 주세요."],
  [/email not confirmed/i, "메일 인증을 마친 뒤 로그인해 주세요."],
  [/access_denied|cancel/i, "로그인을 취소했어요."],
  [/pkce|code verifier|flow state|expired|invalid.*code/i, "로그인 시간이 지났거나 다른 브라우저에서 이어졌어요. 다시 시도해 주세요."],
  [/different from the old|same as the old/i, "이전과 다른 비밀번호를 입력해 주세요."],
  [/password should|weak.?password/i, "비밀번호가 너무 짧거나 쉬워요. 6자 이상으로 다시 정해 주세요."],
  [/rate limit|too many|only request this after/i, "요청이 너무 잦아요. 잠시 후 다시 시도해 주세요."],
  [/valid(ate)? email|email address.*invalid/i, "이메일 주소를 확인해 주세요."],
  [/provider is not enabled|unsupported provider/i, "지금은 사용할 수 없는 로그인 방식이에요."],
];

/** 목록에 없는 오류도 원문은 보여 주지 않는다 — 주소창(?error=)으로 임의 문구를 띄울 수도 없다. */
export function authErrorMessage(raw: string): string {
  return MESSAGES.find(([pattern]) => pattern.test(raw))?.[1]
    ?? "로그인하지 못했어요. 잠시 후 다시 시도해 주세요.";
}

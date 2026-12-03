import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { siteConfig } from "@/lib/seo";
import { CONTACT_EMAIL, OPERATOR, POLICY_EFFECTIVE_DATE as EFFECTIVE_DATE } from "@/lib/legal";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description: `${siteConfig.name} 개인정보처리방침`,
  robots: { index: true, follow: true },
};

/**
 * 개인정보처리방침 — Google Play(특히 Health Connect 건강데이터 사용) 제출에 필수.
 * 로그인 없이 접근 가능한 공개 URL(/privacy). Play 콘솔 '개인정보처리방침 URL' 에 등록.
 * ⚠️ 운영자·문의 이메일은 `src/lib/legal.ts` 에서 실제 값으로 반드시 교체.
 */
export default function PrivacyPage() {
  return (
    <div className="app-page">
    <PageHeader title="개인정보처리방침" />
    {/* 공통 머리글 + 읽기 좋은 본문(2026-09-16 8단계) — 방침 문구는 한 글자도 줄이지 않는다. */}
    <main className="app-container text-sm leading-6 text-zinc-800 dark:text-zinc-200">
      <p className="px-1 text-xs text-zinc-500 dark:text-zinc-400">
        시행일: {EFFECTIVE_DATE} · 서비스명: {siteConfig.name}
      </p>

      <p className="mt-3 px-1">
        {OPERATOR}(이하 “운영자”)은(는) 「개인정보 보호법」 등 관련 법령을 준수하며,
        {siteConfig.name}(이하 “서비스”) 이용자의 개인정보를 보호하기 위해 다음과 같은
        처리방침을 둡니다.
      </p>

      <Section title="1. 수집하는 개인정보 항목">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <b>계정 정보</b>: 이메일 주소, 이름, 닉네임, (선택) 전화번호, (구글·카카오·Apple 로그인 시) 해당 계정
            식별자와 이름.
          </li>
          <li>
            <b>건강·운동 데이터</b>: 걸음 수·체중·체성분(Android Health Connect 를 통해
            사용자가 허용한 경우에만 읽음), 운동 기록·루틴, 식단 기록, 체성분(인바디)
            기록, 수분 섭취 기록, 운동 전 컨디션(수면·근육통·피로)과 이용자가 입력한 통증
            부위, 사용자가 허용한 경우 Health Connect 로 내보내는 운동 세션.
          </li>
          <li>
            <b>위치(선택)</b>: 야외 러닝을 시작하면 달린 경로와 거리를 기록하기 위해 위치를 수집합니다. 기록 중에는
            안드로이드에서는 화면이 꺼져 있어도 알림을 띄운 채 수집하며, 기록을 멈추면 수집도 멈춥니다. 지도를 보여 주기 위해 현재 위치 근처의 지도 조각을 지도 제공처(아래 4항)에 요청합니다.
          </li>
          <li>
            <b>기타 건강 정보(선택)</b>: 허용한 경우의 심박수·수면·운동 기록, 이용자가 직접 입력한 생리 기록.
          </li>
          <li>
            <b>알림</b>: 알림을 켠 경우 기기의 푸시 토큰.
          </li>
          <li>
            <b>이미지</b>: 이용자가 촬영/업로드한 식단 사진, 운동 자세 영상, 인바디 결과지
            사진(AI 분석 목적). 「카메라로 횟수 세기」의 카메라 영상은 이용자의 기기 안에서만
            자세 인식에 쓰이고, 저장하거나 서버로 전송하지 않습니다.
          </li>
          <li>
            <b>몸 사진(선택)</b>: 이용자가 「몸 사진」에 직접 올린 사진(앞·옆·뒤)과 찍은 날. 처음 올릴 때
            동의를 받고, 본인만 볼 수 있는 비공개 저장소에 보관하며 AI 분석이나 다른 회원·트레이너
            공개에 쓰지 않습니다. 이용자가 언제든 지울 수 있고, 회원 탈퇴 시 즉시 삭제합니다.
          </li>
          <li>
            <b>서비스 이용 정보</b>: 접속 로그, 기기·브라우저 정보, 오류 로그 등 서비스
            운영 과정에서 자동 생성되는 정보.
          </li>
        </ul>
      </Section>

      <Section title="2. 개인정보의 이용 목적">
        <ul className="list-disc space-y-1 pl-5">
          <li>회원 식별 및 로그인, 서비스 제공(운동 루틴 추천·기록·통계).</li>
          <li>걸음 수·운동·식단·체성분 데이터 기반의 개인 맞춤 기록/분석 제공.</li>
          <li>업로드한 이미지의 AI 분석(식단 인식, 자세 코칭, 인바디 인식).</li>
          <li>
            AI 맞춤 추천(운동·식단·다짐): 운동·식단·수분·체중·체성분 기록을 숫자 요약으로 만들어
            AI 에 보내 추천을 받습니다. 이름·이메일·연락처는 보내지 않으며, 처음 이용할 때 별도로
            동의를 받습니다.
          </li>
          <li>서비스 개선, 오류 대응, 문의 응대, 부정 이용 방지.</li>
        </ul>
      </Section>

      <Section title="3. Health Connect(건강 데이터) 처리">
        <p>
          서비스는 Android Health Connect 로부터 <b>걸음 수·체중·체성분</b>을 읽고,
          이용자가 별도로 허용하면 완료한 <b>운동 세션</b>을 Health Connect 로 내보냅니다.
          각 데이터는 이용자가 기기에서 해당 항목의 권한을 명시적으로 허용한 경우에만
          접근하며, 다음을 준수합니다.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>건강 데이터는 오직 이용자에게 서비스를 제공하기 위한 목적으로만 사용합니다.</li>
          <li>건강 데이터를 광고·마케팅 목적으로 사용하거나 제3자에게 판매하지 않습니다.</li>
          <li>
            이용자는 언제든 기기의 Health Connect 설정에서 권한을 철회할 수 있으며, 철회 시
            해당 건강 데이터를 더 이상 읽거나 쓰지 않습니다.
          </li>
        </ul>
      </Section>

      <Section title="3-1. Apple 건강(HealthKit) 처리">
        <p>
          아이폰에서는 이용자가 허용한 경우에만 Apple 건강에서 <b>걸음 수·심박·운동 기록</b>을 읽기 전용으로 가져옵니다.
          건강 데이터는 이용자에게 서비스를 제공하는 목적으로만 쓰며, 광고·마케팅 목적으로 쓰거나 제3자에게 판매하지 않습니다.
          Apple 건강의 접근 허용은 기기의 설정 ▸ 건강 ▸ 데이터 접근에서 언제든 철회할 수 있습니다.
        </p>
      </Section>

      <Section title="4. 제3자 처리 위탁 및 제공">
        <p>
          서비스는 운영을 위해 아래 사업자에 개인정보 처리를 위탁할 수 있으며, 위탁 범위 내에서만
          처리됩니다.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            데이터베이스·인증·파일은 운영자가 직접 운영하는 서버에 저장합니다.
          </li>
          <li>
            <b>Cloudflare</b>(국외) — 접속 중계와 보안. 접속 정보와 전송 데이터가 경유합니다.
          </li>
          <li>
            <b>Google / Apple</b>(국외) — 소셜 로그인, 앱 결제, 푸시 알림 전달(이용 시).
          </li>
          <li>
            <b>OpenStreetMap 재단</b>(국외) — 러닝 지도 이미지 제공. 지도를 불러올 때 현재 위치 근처의 지도 조각 요청과 기기의
            접속 정보(IP 주소)가 전달됩니다. 이용자의 계정 정보는 전달하지 않습니다.
          </li>
          <li>
            <b>Resend / Google Gmail</b>(국외) — 인증번호 등 안내 메일 발송.
          </li>
          <li>
            <b>Kakao</b> — 카카오 로그인 및 공유 기능(이용 시).
          </li>
          <li>
            <b>Google(Gemini) / NVIDIA / Anthropic</b> — AI 분석. 업로드 이미지(식단·자세·인바디)와
            AI 맞춤 추천에 필요한 기록 요약(이름·연락처 제외)이 해당 AI 처리 서버로 전송될 수
            있으며, 각 사업자의 API 이용약관에 따라 처리됩니다.
          </li>
          <li>
            <b>Solapi</b> — 트레이너 알림톡 발송(트레이너가 입력한 휴대폰 번호).
          </li>
        </ul>
        <p className="mt-2">
          <b>국외 이전</b>: 위 AI 사업자(Google·NVIDIA·Anthropic)의 처리 서버는 국외(미국 등)에
          있어, AI 분석을 요청할 때 위 항목이 네트워크로 전송됩니다. 이용자는 AI 기능을 쓰지 않거나
          AI 맞춤 추천 동의를 철회해 전송을 거부할 수 있으며, 이 경우 AI 기능만 이용할 수 없습니다.
        </p>
      </Section>

      <Section title="5. 보유 및 이용 기간, 파기">
        <p>
          회원 탈퇴 시 계정은 즉시 비활성화되고, 몸 사진은 즉시 삭제됩니다. 나머지 계정 정보·기록·사진은 30일 동안 보관한
          뒤 복구 불가능한 방식으로 자동 파기합니다. 30일 전에 삭제를 요청하면 본인 확인 후 지체 없이 파기합니다. 다만 부정 이용 방지·분쟁 대응 또는
          관련 법령상 보관이 필요한 정보는 해당 목적/기간에 한해 보관될 수 있습니다. 삭제 요청
          방법은{" "}
          <a href="/account-deletion" className="text-brand underline">
            계정 삭제 안내
          </a>
          를 참고하세요.
        </p>
      </Section>

      <Section title="6. 이용자의 권리와 계정 삭제">
        <p>
          이용자는 언제든 자신의 개인정보를 조회·수정할 수 있고, 회원 탈퇴(계정 삭제)를 요청할 수
          있습니다.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <b>앱 내 삭제</b>: 설정 → 계정 → “회원 탈퇴”에서 직접 탈퇴할 수 있습니다.
          </li>
          <li>
            <b>웹/이메일 요청</b>: 계정 삭제 안내는{" "}
            <a href="/account-deletion" className="text-brand underline">
              계정 삭제 페이지
            </a>
            를 참고하거나 {CONTACT_EMAIL} 로 요청할 수 있습니다.
          </li>
        </ul>
      </Section>

      <Section title="7. 개인정보 보호책임자 및 문의">
        <p>
          개인정보 처리에 관한 문의·불만은 아래로 연락해 주세요.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>운영자: {OPERATOR}</li>
          <li>문의: {CONTACT_EMAIL}</li>
        </ul>
      </Section>

      <Section title="8. 고지의 의무">
        <p>
          본 방침은 관련 법령·서비스 변경에 따라 개정될 수 있으며, 개정 시 서비스 내 공지 또는 본
          페이지를 통해 사전 고지합니다.
        </p>
      </Section>
    </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 border-t border-line px-1 pt-4">
      <h2 className="mb-2.5 text-base font-semibold tracking-tight text-zinc-950 dark:text-white">{title}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

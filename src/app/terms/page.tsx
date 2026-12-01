import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { CONTACT_EMAIL, OPERATOR, POLICY_EFFECTIVE_DATE } from "@/lib/legal";
import { siteConfig } from "@/lib/seo";

export const metadata: Metadata = {
  title: "이용약관",
  description: `${siteConfig.name} 이용약관`,
  robots: { index: true, follow: true },
};

/**
 * 이용약관 — 스토어 심사용 공개 URL(/terms).
 * 게시물이 있는 앱은 금지 콘텐츠·신고·차단·연락처를 약관에 밝혀야 한다(App Store 1.2).
 */
export default function TermsPage() {
  return (
    <div className="app-page">
      <PageHeader title="이용약관" />
      <main className="app-container text-sm leading-6 text-zinc-800 dark:text-zinc-200">
        <p className="px-1 text-xs text-muted">
          시행일: {POLICY_EFFECTIVE_DATE} · 서비스명: {siteConfig.name}
        </p>

        <Section title="1. 목적과 동의">
          <p>
            이 약관은 {OPERATOR}(이하 “운영자”)이 제공하는 {siteConfig.name} 서비스의 이용 조건을 정합니다.
            가입하거나 서비스를 계속 이용하면 이 약관과{" "}
            <Link href="/privacy" className="text-brand underline">개인정보처리방침</Link>에 동의한 것으로 봅니다.
          </p>
        </Section>

        <Section title="2. 계정">
          <p>
            계정은 본인만 사용해야 하며, 로그인 정보를 관리할 책임은 이용자에게 있습니다. 만 14세 미만은 가입할 수
            없습니다. 설정에서 언제든 탈퇴할 수 있으며 탈퇴 30일 뒤 데이터가 영구 삭제됩니다(<Link href="/account-deletion" className="text-brand underline">계정 삭제 안내</Link>).
          </p>
        </Section>

        <Section title="3. 게시물과 커뮤니티 규칙">
          <p>다음 게시물·댓글·사진·행동은 <b>허용하지 않습니다</b>.</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>욕설, 혐오, 차별, 괴롭힘, 위협</li>
            <li>음란물, 노출이 과한 사진, 폭력적이거나 자해를 부추기는 내용</li>
            <li>불법 약물·금지 약물의 거래나 권유, 광고·도배, 사기</li>
            <li>다른 사람의 개인정보·사진·저작물을 허락 없이 올리는 행위</li>
          </ul>
          <p>
            이용자는 게시물을 <b>신고</b>하고 상대를 <b>차단</b>할 수 있습니다. 운영자는 신고를 접수하면 24시간 안에
            확인해 위반 게시물을 지우고 해당 계정의 이용을 제한하거나 해지합니다.
          </p>
        </Section>

        <Section title="4. 건강 정보에 관한 안내">
          <p>
            {siteConfig.name}의 운동·식단·체성분 정보와 추천은 <b>참고용이며 의학적 진단이나 치료가 아닙니다.</b> 질환,
            부상, 통증, 임신 등이 있다면 운동이나 식단을 바꾸기 전에 <b>의사 등 전문가와 상담</b>하세요. 운동 중
            어지럼이나 통증이 있으면 즉시 중단하세요.
          </p>
        </Section>

        <Section title="5. 유료 서비스">
          <p>
            앱에서 파는 구독은 해당 앱 스토어를 통해 결제되며, 해지하기 전까지 자동으로 갱신됩니다. 해지와 환불은
            결제한 스토어의 정책을 따릅니다. 탈퇴해도 스토어 구독은 자동으로 해지되지 않으니 먼저 해지해 주세요.
          </p>
        </Section>

        <Section title="6. 서비스의 변경과 책임 제한">
          <p>
            운영자는 서비스를 개선하기 위해 기능을 바꾸거나 중단할 수 있으며, 중요한 변경은 서비스 안에서 알립니다.
            법령이 허용하는 범위에서, 이용자의 고의·과실이나 천재지변으로 생긴 손해에는 책임을 지지 않습니다.
          </p>
        </Section>

        <Section title="7. 문의">
          <ul className="list-disc space-y-1 pl-5">
            <li>운영자: {OPERATOR}</li>
            <li>문의·신고: {CONTACT_EMAIL}</li>
          </ul>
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

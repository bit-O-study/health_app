import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { siteConfig } from "@/lib/seo";

export const metadata: Metadata = {
  title: "오픈소스 라이선스",
  description: `${siteConfig.name}에서 쓰는 오픈소스 소프트웨어 고지`,
  robots: { index: true, follow: true },
};

const MIT_TEXT = `MIT License

Copyright (c) 2020 GV79

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

/** 오픈소스 고지 — 운동 완료 화면의 근육 인체 도형(MIT 라이선스는 고지 의무가 있다). */
export default function LicensesPage() {
  return (
    <div className="app-page">
      <PageHeader title="오픈소스 라이선스" back />
      <main className="app-container space-y-4 text-sm leading-6 text-zinc-800 dark:text-zinc-200">
        <section className="border-t border-line px-1 pt-4">
          <h2 className="mb-2 text-base font-semibold tracking-tight text-zinc-950 dark:text-white">react-body-highlighter</h2>
          <p>
            운동 완료 화면의 근육 인체 도형은 react-body-highlighter 2.0.5 (GV79) 의 도형 데이터를 사용합니다. 이 도형은
            react-native-body-highlighter 에서 가져온 것입니다.
          </p>
          <p className="mt-2 text-xs text-muted">https://github.com/GV79/react-body-highlighter</p>
          <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-xl bg-zinc-100 p-3 text-xs leading-5 dark:bg-white/[0.06]">{MIT_TEXT}</pre>
        </section>
      </main>
    </div>
  );
}

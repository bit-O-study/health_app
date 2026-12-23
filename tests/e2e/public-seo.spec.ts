import { expect, test } from "@playwright/test";

const origin = "https://helthssu.co.kr";

test("비로그인 웹은 공개 소개와 대표 주소를 제공한다", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("오늘의 운동 루틴");
  await expect(page.locator('link[rel="canonical"]')).toHaveJSProperty("href", origin + "/");
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  await expect(page.getByRole("link", { name: "내 루틴 시작하기" })).toHaveAttribute("href", "/login?redirect=%2Fhome");
  await expect(page.locator('a[href^="/conditioning/"]')).toHaveCount(3);
});

test("앱은 기존 홈으로 이동한다", async ({ request }) => {
  const response = await request.get("/", { headers: { "user-agent": "Android helssu-app" }, maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(new URL(response.headers().location, origin).pathname).toBe("/home");
});

test("검색 로봇과 공개 운동 가이드는 대표 도메인을 사용한다", async ({ request }) => {
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap: " + origin + "/sitemap.xml");
  const xml = await (await request.get("/sitemap.xml")).text();
  const urls = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (match) => match[1]);
  expect(urls).toContain(origin + "/");
  for (const id of ["shoulder-circle", "cat-cow", "walking"]) {
    expect(urls).toContain(origin + "/conditioning/" + id);
  }
  expect(urls.every((url) => url === origin + "/" || url.startsWith(origin + "/conditioning/"))).toBe(true);
});

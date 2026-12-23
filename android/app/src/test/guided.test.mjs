import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const script = readFileSync(new URL("../main/assets/guided.js", import.meta.url), "utf8");
let browser;
before(async () => {
  browser = await chromium.launch(process.platform === "win32" ? { channel: "msedge" } : {});
});
after(async () => browser?.close());

async function setup(t, origin = "https://health-app-five-iota.vercel.app") {
  const page = await browser.newPage();
  t.after(() => page.close());
  await page.route("**/*", route => route.fulfill({ contentType: "text/html; charset=utf-8", body: `
    <div>
      <span data-testid="guided-progress">1 / 4</span>
      <div><button data-testid="voice-toggle">음성 코치</button><span>01:04</span></div>
      <div data-testid="guided-scroll">
        <h2>스쿼트</h2><p data-testid="current-set">세트 1/3</p>
        <div role="slider" aria-label="무게" aria-valuenow="75"></div>
        <div role="slider" aria-label="횟수" aria-valuenow="8"></div>
      </div>
      <button id="save" onclick="this.textContent='휴식 끝내기';document.querySelector('p').textContent='세트 2/3'">세트 완료</button>
    </div>` }));
  await page.goto(origin + "/routine");
  return { page, run: (action = null, key = null) =>
    page.evaluate(script + "(" + JSON.stringify(action) + "," + JSON.stringify(key) + ")") };
}

test("current web values, clock, completion and stale tap", async t => {
  const { run } = await setup(t);
  const step = await run();
  assert.equal(step.name, "스쿼트");
  assert.equal(step.goal, "75kg × 8회");
  assert.equal(step.seconds, 64);
  assert.equal(await run("COMPLETE", step.key), true);
  assert.equal(await run("COMPLETE", step.key), false);
  assert.equal((await run()).set, "세트 2/3");
});

test("production layout ignores the closed editor heading and blocks actions during edits", async t => {
  const { page, run } = await setup(t);
  await page.locator('[data-testid="guided-scroll"]').evaluate(scroll => {
    const heading = scroll.querySelector("h2");
    const row = document.createElement("div");
    const title = document.createElement("div");
    title.append(heading);
    row.append(title, scroll.querySelector('[data-testid="current-set"]'));
    scroll.prepend(row);
    scroll.insertAdjacentHTML("afterbegin",
      '<button>남은 세트 편집</button><dialog><h2>남은 세트 편집</h2></dialog>');
  });
  const step = await run();
  assert.equal(step.name, "스쿼트");
  await page.locator("dialog").evaluate(el => el.showModal());
  assert.equal(await run(), null);
  assert.notEqual(await run("COMPLETE", step.key), true);
  await page.locator("dialog").evaluate(el => el.close());
  assert.equal((await run()).name, "스쿼트");
  assert.equal((await run()).set, "세트 1/3");
  await page.locator("h2").last().evaluate(el => el.remove());
  assert.equal(await run(), null);
});

test("rest notification can skip but cannot extend the current rest", async t => {
  const { page, run } = await setup(t);
  await run("COMPLETE", (await run()).key);
  await page.evaluate(() => document.body.insertAdjacentHTML("beforeend",
    `<div><div><div><button onclick="document.querySelector('#left').textContent='1:00'">30초</button><button aria-label="휴식 건너뛰기"></button></div></div><div><span id="left">0:30</span></div></div>`));
  const rest = await run();
  assert.equal(rest.seconds, 30);
  assert.equal(await run("MORE", rest.key), false);
  assert.equal((await run()).seconds, 30);
  assert.equal(await run("SKIP", rest.key), true);
});

test("native rest replaces only the web triple pulse and tracks web extensions", async t => {
  const { page, run } = await setup(t);
  await page.evaluate(() => {
    window.pulses = [];
    navigator.vibrate = pattern => window.pulses.push(pattern);
    document.body.insertAdjacentHTML("beforeend",
      '<div><button id="extra">30초</button><button aria-label="휴식 건너뛰기"></button></div>');
  });
  await run("COMPLETE", (await run()).key);
  await run();
  await run();
  await page.click("#extra");
  assert.equal((await run()).extras, 1);
  await page.evaluate(() => {
    navigator.vibrate([180,80,180,80,260]);
    navigator.vibrate(40);
    document.querySelector("#save").textContent = "세트 완료";
  });
  assert.deepEqual(await page.evaluate(() => window.pulses), [40]);
  await run();
  assert.equal(await page.evaluate(() => !!navigator.vibrate.helssuRest), false);
});

test("rest stays at zero while the finished card has no buttons", async t => {
  const { page, run } = await setup(t);
  await run("COMPLETE", (await run()).key);
  await page.evaluate(() => document.body.insertAdjacentHTML("beforeend",
    '<div><div><div><span>휴식 완료</span></div></div><div><span>0:00</span></div></div>'));
  const rest = await run();
  assert.equal(rest.seconds, 0);
  assert.equal(rest.extras, 0);
});

test("changed goal, disabled control and offline reject writes", async t => {
  const { page, run } = await setup(t);
  const step = await run();
  await page.locator("h2").evaluate(el => el.insertAdjacentHTML("afterend", '<span data-testid="set-plan-now">80kg × 6회</span>'));
  assert.equal(await run("COMPLETE", step.key), false);
  const changed = await run();
  assert.equal(changed.goal, "80kg × 6회");
  await page.context().setOffline(true);
  assert.equal(await run("COMPLETE", changed.key), false);
  await page.locator("#save").evaluate(el => el.disabled = true);
  assert.deepEqual(await run(), { waiting: true });
});

test("a stale rest tap after wake never clicks the next set", async t => {
  const { page, run } = await setup(t);
  const first = await run();
  await run("COMPLETE", first.key);
  const rest = await run();
  await page.locator("#save").evaluate(button => {
    button.textContent = "세트 완료";
    button.onclick = () => { button.textContent = "unexpected"; };
  });
  assert.equal(await run("SKIP", rest.key), false);
  assert.equal((await run()).label, "세트 완료");
});

test("a temporarily disabled web button is a transition, not the end of the session", async t => {
  const { page, run } = await setup(t);
  const first = await run();
  await page.locator("#save").evaluate(button => button.disabled = true);
  assert.deepEqual(await run(), { waiting: true });
  assert.equal(await run("COMPLETE", first.key), false);
  await page.locator("#save").evaluate(button => button.disabled = false);
  assert.equal((await run()).key, first.key);
});

test("automatic monitoring reads without saving and stops when the workout closes", async t => {
  const { page, run } = await setup(t);
  const active = await run();
  assert.equal(active.set, "세트 1/3");
  assert.equal((await run()).key, active.key);
  await page.locator('[data-testid="guided-scroll"]').evaluate(el => el.remove());
  assert.equal(await run(), null);
  assert.notEqual(await run("COMPLETE", active.key), true);
  assert.equal(await page.locator("#save").textContent(), "세트 완료");
});

test("reset reports a new workout session even on the same set", async t => {
  const { page, run } = await setup(t);
  await restOptions(page);
  const before = await run();
  await page.evaluate(() => {
    localStorage.setItem("heltch.workout.timer", JSON.stringify({forDate:"2026-12-18",sessionId:"two"}));
    document.querySelector('[data-testid="voice-toggle"] + span').textContent = "00:00";
  });
  const after = await run();
  assert.equal(after.seconds, 0);
  assert.notEqual(after.session, before.session);
  assert.equal(after.session, JSON.stringify(["2026-12-18","two"]));
});

async function restOptions(page) {
  await page.evaluate(() => {
    localStorage.setItem("heltch.workout.timer", JSON.stringify({forDate:"2026-12-18",sessionId:"one"}));
    localStorage.setItem("rest:defaultSec", "90");
    const row = document.createElement("div");
    document.querySelector("#save").before(row);
    for (const sec of [30,60,90,120,180]) {
      const button = document.createElement("button");
      button.textContent = Math.floor(sec/60) + ":" + String(sec%60).padStart(2,"0");
      button.setAttribute("aria-pressed", String(sec === 90));
      button.onclick = () => {
        for (const b of row.children) b.setAttribute("aria-pressed", String(b === button));
        localStorage.setItem("rest:defaultSec", String(sec));
      };
      row.append(button);
    }
  });
}

test("session rest follows the next exercise without changing the saved default", async t => {
  const { page, run } = await setup(t);
  await restOptions(page);
  const first = await run();
  assert.equal(first.restSec, 90);
  assert.equal(await run("REST_45", first.key), false);
  assert.equal(await run("REST_120", first.key), true);
  assert.equal(await page.locator('[aria-pressed=true]').textContent(), "2:00");
  await page.locator("h2").evaluate(el => el.textContent = "벤치프레스");
  assert.equal((await run()).restSec, 120);
  assert.equal(await run("REST_60", first.key), false);
  assert.equal(await page.evaluate(() => localStorage.getItem("rest:defaultSec")), "90");
  await page.evaluate(() => localStorage.setItem("heltch.workout.timer", JSON.stringify({forDate:"2026-12-18",sessionId:"two"})));
  assert.equal((await run()).restSec, 90);
  assert.equal(await page.locator('[aria-pressed=true]').textContent(), "1:30");
});

test("a choice during rest is deferred and does not change the running countdown", async t => {
  const { page, run } = await setup(t);
  await restOptions(page);
  await run("COMPLETE", (await run()).key);
  await page.evaluate(() => {
    window.row = document.querySelector("[aria-pressed]").parentElement;
    window.row.remove();
    localStorage.removeItem("rest:defaultSec");
  });
  const rest = await run();
  assert.equal(await run("REST_30", rest.key), true);
  assert.equal((await run()).restSec, 30);
  assert.equal((await run()).rest, true);
  await page.evaluate(() => {
    document.querySelector("#save").textContent = "세트 완료";
    document.querySelector("#save").before(window.row);
  });
  assert.equal((await run()).restSec, 30);
  assert.equal(await page.locator('[aria-pressed=true]').textContent(), "0:30");
  assert.equal(await page.evaluate(() => localStorage.getItem("rest:defaultSec")), null);
});

test("a later web preset tap takes priority even when it matches the original default", async t => {
  const { page, run } = await setup(t);
  await restOptions(page);
  assert.equal(await run("REST_180", (await run()).key), true);
  await page.getByRole("button", {name: "1:30"}).click();
  assert.equal((await run()).restSec, 90);
  assert.equal(await page.evaluate(() => localStorage.getItem("rest:defaultSec")), "90");
});

test("outside the app no workout is exposed", async t => {
  const { run } = await setup(t, "https://example.invalid");
  assert.equal(await run(), null);
});

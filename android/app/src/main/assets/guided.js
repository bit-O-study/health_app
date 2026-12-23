// Read the active guided exercise only. Never read forms or login state.
((action, expected) => {
  if (location.origin !== "https://health-app-five-iota.vercel.app") return null;
  const scroll = document.querySelector('[data-testid="guided-scroll"]');
  const root = scroll?.parentElement;
  if (!root || !root.querySelector('[data-testid="guided-progress"]') ||
      document.querySelector('dialog[open],[role="alertdialog"],[aria-modal="true"]') ||
      root.querySelector('[role="alert"]')) return null;
  const text = el => el?.textContent.trim() || "";
  // The closed remaining-sets editor also has an h2 before the exercise row.
  const current = scroll.querySelector('[data-testid="current-set"]');
  const headings = [...(current?.parentElement.querySelectorAll("h2") || [])]
    .filter(heading => !heading.closest("dialog"));
  if (headings.length !== 1) return null;
  const name = text(headings[0]);
  const set = text(current);
  if (!name || !set) return null;
  const buttons = [...root.querySelectorAll("button:not(:disabled)")];
  const skip = buttons.find(b => text(b) === "휴식 끝내기");
  // Only the native rest alarm should buzz. Pass unrelated web haptics through.
  if (skip && navigator.vibrate && !navigator.vibrate.helssuRest) {
    const original = navigator.vibrate;
    const filtered = pattern => {
      if (Array.isArray(pattern) && pattern.join(",") === "180,80,180,80,260" &&
          document.querySelector('[data-testid="guided-scroll"]')) return true;
      return original.call(navigator, pattern);
    };
    filtered.helssuRest = original;
    navigator.vibrate = filtered;
  } else if (!skip && navigator.vibrate?.helssuRest) {
    navigator.vibrate = navigator.vibrate.helssuRest;
  }
  const complete = buttons.find(b => /^(마지막 세트 완료|세트 완료( · 바로 다음)?)$/.test(text(b)));
  if (!skip && !complete) return action ? false : { waiting: true };
  const close = document.querySelector('button[aria-label="휴식 건너뛰기"]');
  const more = close?.previousElementSibling;
  const restCard = close?.parentElement?.parentElement?.parentElement;
  const clock = skip ? restCard : root.querySelector('[data-testid="voice-toggle"]')?.parentElement;
  const time = [...(clock?.querySelectorAll("span") || [])].map(text)
    .find(t => /^\d{1,3}:\d\d(?::\d\d)?$/.test(t));
  // The rest card drops its controls before it closes. Never use session time here.
  const ended = skip && !close && [...document.querySelectorAll("span")].some(el => text(el) === "휴식 완료");
  const seconds = time ? time.split(":").reduce((v, part) => v * 60 + Number(part), 0) : ended ? 0 : -1;
  const value = label => scroll.querySelector('[role="slider"][aria-label="'+label+'"]')?.getAttribute("aria-valuenow");
  const weight = value("무게");
  const reps = value("횟수");
  const duration = value("시간");
  const goal = text(scroll.querySelector('[data-testid="set-plan-now"]')) ||
    [weight && (weight === "0" ? "맨몸" : weight+"kg"), reps && reps+"회", duration && duration+"초"].filter(Boolean).join(" × ") ||
    [...scroll.querySelectorAll("p")].map(text).find(t => t.length < 65 && /\d(kg|회|초)/.test(t)) || "";
  const add = !!skip && more?.tagName === "BUTTON" && !more.disabled && text(more) === "30초";
  if (add && !more.dataset.pocExtend) {
    more.dataset.pocExtend = "true";
    more.addEventListener("click", event => {
      if (event.isTrusted) skip.dataset.pocExtras = String(Number(skip.dataset.pocExtras || 0) + 1);
    });
  }
  const extras = Number(skip?.dataset.pocExtras || 0);
  let session = "";
  try {
    const timer = JSON.parse(localStorage.getItem("heltch.workout.timer"));
    if (timer?.forDate && timer.sessionId) session = JSON.stringify([timer.forDate,timer.sessionId]);
  } catch { /* Older sessions still support normal set controls. */ }
  const key = JSON.stringify([session,name,set,goal,text(root.querySelector('[data-testid="guided-progress"]')),text(skip || complete)]);
  if (action && (key !== expected || !navigator.onLine)) return false;

  // The web preset updates both the live timer provider and the user's permanent
  // preference. Keep only the provider change for this workout.
  const choosing = action?.startsWith("REST_");
  let restSec = 0;
  if (session && (!action || choosing)) {
    const presets = [30,60,90,120,180];
    const requested = presets.find(sec => action === "REST_" + sec);
    const options = presets.map(sec => buttons.find(b => b.hasAttribute("aria-pressed") &&
      text(b) === Math.floor(sec/60) + ":" + String(sec%60).padStart(2,"0")));
    const ready = options.every(b => b && b.parentElement === options[0].parentElement);
    if (choosing && (!requested || (!skip && !ready))) return false;
    const store = "helssu.poc.sessionRest";
    try {
      const saved = localStorage.getItem("rest:defaultSec");
      const normal = Number(saved) || 90;
      const current = presets[options.findIndex(b => b?.getAttribute("aria-pressed") === "true")];
      let choice = JSON.parse(sessionStorage.getItem(store));
      if (choice && (choice.session !== session || choice.saved !== saved)) {
        sessionStorage.removeItem(store);
        if (current === choice.sec && ready && presets.includes(normal)) choice = {sec: normal};
        else choice = null;
      }
      if (choosing) {
        choice = {session, sec: requested, saved};
        sessionStorage.setItem(store, JSON.stringify(choice));
      }
      // An explicit tap in the app wins, even when it selects the saved default.
      if (choice && ready && !options[0].parentElement.dataset.pocRest) {
        const row = options[0].parentElement;
        row.dataset.pocRest = "true";
        row.addEventListener("click", event => {
          if (event.isTrusted && event.target.closest("button[aria-pressed]")) sessionStorage.removeItem(store);
        });
      }
      restSec = ready || skip ? choice?.sec || current || normal : 0;
      const button = options[presets.indexOf(restSec)];
      if (ready && button && current !== restSec) {
        try { button.click(); }
        finally {
          if (saved === null) localStorage.removeItem("rest:defaultSec");
          else localStorage.setItem("rest:defaultSec", saved);
        }
      }
      if (choosing) return true;
    } catch {
      if (choosing) return false;
    }
  }
  if (action) {
    const button = skip ? (action === "SKIP" ? skip : null)
                        : action === "COMPLETE" ? complete : null;
    if (!button) return false;
    button.click();
    return true;
  }
  return {name,set,goal,key,session,seconds,rest:!!skip,extras,restSec,label:text(skip || complete)};
})

/* The five-second test, taken alone: docs/five-second-test.md says what is
   asked and what counts as right; this file only shows, hides, times and
   writes down.

   Every answer is sent to this site as it is given (ADR 0033), so somebody
   who stops half way still says where. Nothing about it may get in the
   person's way: an answer that does not arrive is kept and sent again with
   the next one, and the last screen says if any never did. */

const SHOWN_FOR = 5000; // milliseconds: the five seconds

const $ = id => document.getElementById(id);
const steps = [...document.querySelectorAll("[data-step]")];
const questions = steps.filter(step => step.dataset.key);

const answers = {};
let at = 0;
let started = false; // past the first screen, so leaving loses something
let finished = false; // on the last screen: every question is answered
let copied = false;
let device = null; // "phone" or "desktop", decided once, at Start
let spots = null; // spots.json: the pictures' sizes and what is where on them
const pictures = {}; // "landing" and "results", loaded before they are shown

/* ------------------------------------------------------------- sending */

/* This run's number: eight letters and digits made up here, now. It is what
   ties one person's answers together, and it is on the last screen, so they
   can ask for them to be deleted. It has nothing to do with the site's
   cookie, and `credentials: "omit"` keeps the cookie from being sent. */
const taker = Array.from(crypto.getRandomValues(new Uint8Array(8)), n => "abcdefghijkmnpqrstuvwxyz23456789"[n % 32]).join("");

const unsent = {};
let sending = false;

function record(question, answer) {
  answers[question] = answer;
  unsent[question] = answer;
  send();
}

async function send() {
  if (sending || !Object.keys(unsent).length) return;
  sending = true;
  const batch = { ...unsent };
  let arrived = false;
  try {
    const response = await fetch("/five/answers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "omit",
      keepalive: true, // finishes even if the page is closed meanwhile
      body: JSON.stringify({ taker, answers: batch }),
    });
    arrived = response.ok;
  } catch {
    // No connection. The batch stays in `unsent`.
  }
  sending = false;
  if (arrived) for (const question of Object.keys(batch)) delete unsent[question];
  sayWhetherItArrived();
  // Something answered while this was on its way goes now. After a failure
  // the next answer tries again; on the last screen there is no next answer.
  if (arrived) send();
  else if (finished) setTimeout(send, 5000);
}

function sayWhetherItArrived() {
  const waiting = Object.keys(unsent).length > 0;
  $("arrived").hidden = waiting;
  $("waiting").hidden = !waiting;
}

/* ------------------------------------------------------------- language */

function speak(language) {
  document.documentElement.lang = language;
  const other = language === "zh" ? "en" : "zh";
  $("language").lang = other;
  $("language").textContent = other === "zh" ? "中文" : "English";
}

speak((navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en");
$("language").addEventListener("click", () => speak(document.documentElement.lang === "zh" ? "en" : "zh"));

/* ------------------------------------------------------------- pictures */

/* Both pictures are fetched AND decoded (unpacked into pixels) before
   either can be asked for. Otherwise a slow connection would spend part of
   somebody's five seconds on an empty screen, and their answers would look
   like the page's fault. */
async function loadPictures() {
  const response = await fetch("spots.json");
  if (!response.ok) throw new Error(`spots.json: ${response.status}`);
  spots = await response.json();
  for (const place of document.querySelectorAll(".first-problem")) place.textContent = spots.firstProblem;
  await Promise.all(["landing", "results"].map(async name => {
    const picture = new Image();
    picture.alt = "";
    picture.draggable = false;
    picture.src = `${name}-${device}.webp`;
    await picture.decode();
    pictures[name] = picture;
  }));
  for (const step of steps) {
    if (step.dataset.step === "show") step.querySelector(".go").disabled = false;
  }
}

/* Show a page for five seconds, then take it away. The landing page is one
   screen. The results page is the whole page, and can be scrolled: until
   2026-12-29 only its first screen was shown, which on a computer holds one
   of the five problems, and nobody uses a page without scrolling it.

   Writes down how long it was really up, whether the person switched to
   another tab or app meanwhile, and how many of the five they had scrolled
   far enough to see: each says what their answers are worth, and nobody is
   there to see it happen. */
function showForFiveSeconds(name, whenDone) {
  const flash = $("flash");
  const size = spots[device];
  const screen = document.createElement("div");
  const scrolls = name === "results";
  screen.className = `screen ${device}${scrolls ? " whole" : ""}`;
  screen.style.setProperty("--ratio", size.width / size.screen);
  screen.append(pictures[name]);
  flash.replaceChildren(screen);

  let lookedAway = false;
  const noticeLeaving = () => { if (document.hidden) lookedAway = true; };
  document.addEventListener("visibilitychange", noticeLeaving);

  // The landing page is short: its own yellow goes on to the window's edges,
  // as it does on the real page. The results page is white, like this one.
  flash.style.background = name === "landing" ? "var(--brand)" : "";
  document.documentElement.classList.add("showing");
  document.activeElement?.blur(); // so a phone's keyboard is out of the way
  flash.classList.toggle("scrolls", scrolls);
  flash.hidden = false;
  flash.scrollTop = 0;
  if (scrolls) flash.focus(); // so the arrow keys and the space bar scroll it
  let lowest = 0; // the lowest point that has been on the screen, in pixels
  const noticeScrolling = () => { lowest = Math.max(lowest, flash.scrollTop + flash.clientHeight); };
  noticeScrolling();
  flash.addEventListener("scroll", noticeScrolling);
  const from = performance.now();

  setTimeout(() => {
    // From pixels on this screen to pixels in the picture.
    const seenTo = lowest * (size.width / screen.clientWidth);
    const problems = size.spots.filter(spot => spot.what === "skip" && spot.y + spot.h <= seenTo).length;
    flash.removeEventListener("scroll", noticeScrolling);
    flash.hidden = true;
    flash.replaceChildren();
    document.documentElement.classList.remove("showing");
    document.removeEventListener("visibilitychange", noticeLeaving);
    const seconds = ((performance.now() - from) / 1000).toFixed(1);
    const saw = scrolls ? `, saw ${problems} of the five` : "";
    record(name, `${seconds} s${saw}${lookedAway ? ", LEFT THE PAGE meanwhile" : ""}`);
    whenDone();
  }, SHOWN_FOR);
}

/* The results page given back: the picture from the panel with the five
   downwards. The picture is pulled up by the part above the panel; a margin
   in % is a share of the width, which is what spots.json is measured in. */
function givePageBack(holder) {
  const size = spots[device];
  const top = size.panelTop;
  const picture = pictures.results.cloneNode();
  picture.style.marginTop = `${(-top / size.width) * 100}%`;
  holder.replaceChildren(picture);
  holder.style.aspectRatio = `${size.width} / ${size.panelBottom - top}`;
  return size;
}

/* T1: which thing they press, and after how long. The first press on
   something that can be pressed is the answer. A press on nothing is
   counted and the page waits, as the real one would. */
function askForPress(step, whenDone) {
  const holder = $("press-page");
  const size = givePageBack(holder);
  const height = size.panelBottom - size.panelTop;
  let from = 0;
  let onNothing = 0;

  const answer = what => {
    const seconds = ((performance.now() - from) / 1000).toFixed(1);
    const missed = onNothing ? `, after ${onNothing} press(es) on nothing` : "";
    record("T1", `${what}, ${seconds} s${missed}`);
    whenDone();
  };

  for (const spot of size.spots) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "spot";
    button.setAttribute("aria-label", spot.row ? `${spot.what}, problem ${spot.row}` : spot.what);
    button.style.left = `${(spot.x / size.width) * 100}%`;
    button.style.top = `${((spot.y - size.panelTop) / height) * 100}%`;
    button.style.width = `${(spot.w / size.width) * 100}%`;
    button.style.height = `${(spot.h / height) * 100}%`;
    button.addEventListener("click", event => {
      event.stopPropagation();
      answer(spot.row ? `"${spot.what}" on problem ${spot.row}` : `"${spot.what}"`);
    });
    holder.append(button);
  }
  holder.addEventListener("click", () => { onNothing += 1; });
  $("nothing").addEventListener("click", () => answer("nothing"));

  step.querySelector(".go").hidden = true;
  step.querySelector(".before-page").hidden = true;
  $("nothing").hidden = false;
  holder.hidden = false;
  from = performance.now();
}

/* ---------------------------------------------------------------- steps */

function go(to) {
  steps[at].hidden = true;
  at = to;
  const step = steps[at];
  step.hidden = false;
  const number = questions.indexOf(step);
  $("count").textContent = number < 0 ? "" : `${number + 1} / ${questions.length}`;
  if (step.dataset.key === "T2") givePageBack($("look-page"));
  if (step.dataset.step === "done") {
    finished = true;
    $("answers").value = written();
    $("taker").textContent = taker;
    sayWhetherItArrived();
    send();
  }
  scrollTo(0, 0);
  // preventScroll: on a small screen the browser would otherwise bring the
  // field to the middle and push the question off the top.
  if (step.dataset.step === "question") step.querySelector("textarea").focus({ preventScroll: true });
}

const next = () => go(at + 1);

/* What the person can copy. The labels are the answer sheet's own, in English
   whatever language they answered in; the number says which of the kept
   answers these are, so nobody is counted twice. */
function written() {
  const line = (key, label) => `${key} ${label}: ${answers[key]}`;
  return [
    `Five-second test ${taker}, pictures of ${spots.taken}`,
    `Rating: ${answers.band}`,
    `Device: ${answers.device}`,
    `Seen before: ${answers.seen}`,
    `First picture: ${answers.landing}`,
    `Second picture: ${answers.results}`,
    "",
    line("L1", "what it does"),
    line("L2", "first step"),
    line("L3", "remembered"),
    line("R1", "what the page showed"),
    line("R2", "the percentage"),
    line("T1", "couldn't solve it, pressed"),
    line("T2", "how a solve is found"),
  ].join("\n");
}

async function copy() {
  const field = $("answers");
  const chinese = document.documentElement.lang === "zh";
  try {
    await navigator.clipboard.writeText(field.value);
    copied = true;
    $("copied").textContent = chinese ? "已复制。" : "Copied.";
  } catch {
    // Some browsers, and most apps' built-in ones, refuse. Select it all, so
    // that copying by hand is one more press.
    field.focus();
    field.select();
    copied = true;
    $("copied").textContent = chinese ? "浏览器不允许自动复制。文字已选中，请手动复制。" : "This browser won't copy for you. The text is selected: copy it by hand.";
  }
}

const onSubmit = {
  intro(step) {
    // The site's own line between a phone's layout and the rest.
    device = matchMedia("(max-width: 640px)").matches ? "phone" : "desktop";
    started = true;
    // The tag on the link, as on the site's own links: ?from=reddit.
    const tag = (new URLSearchParams(location.search).get("from") || "").trim().toLowerCase();
    if (/^[a-z0-9-]{1,24}$/.test(tag)) record("from", tag);
    record("band", new FormData(step).get("band"));
    record("device", `${device} picture, window ${innerWidth}x${innerHeight}, ${document.documentElement.lang}`);
    loadPictures().catch(() => { $("broken").hidden = false; });
    next();
  },
  show(step) {
    showForFiveSeconds(step.dataset.picture, next);
  },
  question(step) {
    // On one line, so that the text that comes back has a line per answer.
    record(step.dataset.key, step.querySelector("textarea").value.trim().replace(/\s+/g, " ") || "(left empty)");
    next();
  },
  press(step) {
    askForPress(step, next);
  },
  seen(step) {
    record("seen", new FormData(step).get("seen"));
    next();
  },
  done: copy,
};

for (const step of steps) {
  step.addEventListener("submit", event => {
    event.preventDefault();
    onSubmit[step.dataset.step](step);
  });
}

// Leaving half way loses the rest of the test, and it cannot be taken twice:
// ask first. At the end, only if something has not arrived.
addEventListener("beforeunload", event => {
  const nothingToLose = finished && (copied || !Object.keys(unsent).length);
  if (started && !nothingToLose) event.preventDefault();
});

go(0);

// The challenge that is open now.
const today = { n: 1, closes: "2026-12-27T23:59:00Z" };
const HOUR = 3600e3, DAY = 24 * HOUR;

// This is a prototype with no server. Once challenge 1 has closed, the clock
// stays on 27 December so reviewers still see the page as it looks on a live day.
function now() {
  const real = Date.now(), closes = Date.parse(today.closes);
  return real <= closes ? real : Math.floor(closes / DAY) * DAY + (real % DAY);
}

function timeLeft(ms) {
  const m = Math.max(0, Math.floor(ms / 60e3));
  const d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24, min = m % 60;
  const unit = (v, w) => `${v} ${w}${v === 1 ? "" : "s"}`;
  if (d) return `${unit(d, "day")} ${unit(h, "hour")} left`;
  if (h) return `${unit(h, "hour")} ${min} min left`;
  return `${unit(min, "minute")} left`;
}

function closesOn(t) {
  const days = Math.floor(Date.parse(today.closes) / DAY) - Math.floor(t / DAY);
  return days === 0 ? "Closes tonight" : days === 1 ? "Closes tomorrow" : "Closes Sunday 27 December";
}

function tick() {
  const t = now(), hour = new Date(t).getUTCHours();
  const forced = new URLSearchParams(location.search).get("sky"); // ?sky=day or ?sky=night to preview
  document.documentElement.dataset.sky = forced || (hour >= 18 || hour < 6 ? "night" : "day");
  document.querySelectorAll("[data-left]").forEach(e => { e.textContent = timeLeft(Date.parse(today.closes) - t); });
  document.querySelectorAll("[data-closes]").forEach(e => { e.textContent = `${closesOn(t)}, 23:59 GMT`; });
}
tick();
setInterval(tick, 15e3);

// Kept until the tab closes: that you signed in, and the text of your entry.
if (sessionStorage.getItem("member")) {
  document.querySelectorAll("[data-guest]").forEach(e => {
    e.innerHTML = '<a class="btn" href="/challenges/1#submit">Go to your entry</a>';
    e.classList.add("one");
  });
}
if (sessionStorage.getItem("entered")) {
  document.querySelectorAll("[data-entered]").forEach(e => { e.hidden = false; });
  document.querySelectorAll("[data-not-entered]").forEach(e => { e.hidden = true; });
}

// Sign in and join: check the fields, then go to today's challenge. Nothing leaves the page.
const enter = document.querySelector("[data-enter]");
if (enter) {
  enter.addEventListener("submit", e => { e.preventDefault(); sessionStorage.setItem("member", "1"); location.href = "/challenges/1"; });
  const reveal = enter.querySelector("[data-reveal]"), pw = enter.querySelector("#password");
  reveal.addEventListener("click", () => {
    const show = pw.type === "password";
    pw.type = show ? "text" : "password";
    reveal.textContent = show ? "Hide" : "Show";
    reveal.setAttribute("aria-pressed", show);
  });
}

// The entry form
const entry = document.querySelector("[data-entry]");
if (entry) {
  const [file, link, about] = ["#file", "#link", "#about"].map(s => entry.querySelector(s));
  const error = entry.querySelector(".error"), done = document.querySelector(".done");
  const preview = entry.querySelector(".drop img"), title = document.querySelector("#entry-title");
  const dock = document.querySelector(".dock"), section = document.querySelector(".entry");

  const count = () => { entry.querySelector("#count").textContent = `${1000 - about.value.length} characters left`; };
  about.addEventListener("input", count);
  const saved = JSON.parse(sessionStorage.getItem("entered"));
  if (saved) { link.value = saved.link; about.value = saved.about; count(); }
  file.addEventListener("change", () => {
    const f = file.files[0];
    if (preview.src) URL.revokeObjectURL(preview.src);
    preview.hidden = !f || !f.type.startsWith("image/");
    if (preview.hidden) preview.removeAttribute("src"); else preview.src = URL.createObjectURL(f);
    entry.querySelector("[data-file]").textContent = f ? f.name : "Choose a file";
  });

  function problem() {
    const f = file.files[0], url = link.value.trim();
    if (!f && !url) return [file, "Add a file or a link first."];
    if (f && f.size > 10 * 1024 * 1024) return [file, "That file is over 10 MB. Choose a smaller one."];
    if (url && !(url.startsWith("https://") && URL.canParse(url))) return [link, "The link must be a full address that starts with https://."];
    if (!about.value.trim()) return [about, "Add a description so the executives can follow your reasoning."];
  }
  entry.addEventListener("submit", e => {
    e.preventDefault();
    [file, link, about].forEach(i => i.removeAttribute("aria-invalid"));
    const p = problem();
    error.hidden = !p;
    if (p) { error.textContent = p[1]; p[0].setAttribute("aria-invalid", "true"); p[0].focus(); return; }
    sessionStorage.setItem("entered", JSON.stringify({ link: link.value, about: about.value }));
    entry.hidden = true; done.hidden = false; title.focus();
  });
  document.querySelector("[data-edit]").addEventListener("click", () => {
    entry.hidden = false; done.hidden = true; title.focus();
  });
  const reflect = document.querySelector("[data-reflect]");
  reflect.addEventListener("submit", e => {
    e.preventDefault();
    reflect.hidden = true; document.querySelector(".thanks").hidden = false;
  });
  // The docked button steps aside once the form itself is on screen.
  new IntersectionObserver(([x]) => dock.classList.toggle("away", x.isIntersecting), { rootMargin: "0px 0px -25% 0px" }).observe(section);
}

// Rankings: sample rows, clearly labelled, until there are real results.
const board = document.querySelector(".board");
if (board) {
  const rows = [["Sample member A", [9, 8, 9]], ["Sample member B", [8, 9, 8]], ["You", [8, 7, 8]], ["Sample member C", [9, 0, 9]], ["Sample member D", [7, 0, 8]], ["Sample member E", [0, 9, 0]]];
  board.innerHTML = rows.map(([name, scores], i) => {
    const total = scores.reduce((a, b) => a + b);
    const cells = [0, 1, 2, 3, 4, 5].map(n => `<i class="${scores[n] ? "in" : ""}">${scores[n] || ""}</i>`).join("");
    return `<li class="${name === "You" ? "you" : ""}"><b class="rank">${i + 1}</b><span class="who">${name}</span>` +
      `<span class="cells" aria-hidden="true">${cells}</span><span class="sr">Entered ${scores.filter(Boolean).length} of 6, total</span><b class="total">${total}</b></li>`;
  }).join("");
  document.querySelectorAll("[data-sample]").forEach(b => b.addEventListener("click", () => {
    const show = document.querySelector("[data-board]").hidden;
    document.querySelector("[data-board]").hidden = !show;
    document.querySelector("[data-empty]").hidden = show;
  }));
}

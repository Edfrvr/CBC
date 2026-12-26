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
// ?holiday=off previews the site without the garland. The real switch is --holiday in site.css.
if (new URLSearchParams(location.search).get("holiday") === "off") {
  document.documentElement.style.setProperty("--holiday", "0");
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
  const [file, link] = ["#file", "#link"].map(s => entry.querySelector(s));
  const parts = [...entry.querySelectorAll("[data-part]")];
  const error = entry.querySelector(".error"), done = document.querySelector(".done");
  const preview = entry.querySelector(".drop img"), title = document.querySelector("#entry-title");
  const dock = document.querySelector(".dock"), section = document.querySelector(".entry");

  const saved = JSON.parse(sessionStorage.getItem("entered"));
  if (saved) [link, ...parts].forEach(i => { i.value = saved[i.id] || ""; });

  // The three answers share the 1000 characters the club allows for a description.
  const spare = () => 1000 - parts.map(p => p.value.trim()).filter(Boolean).join("\n\n").length;
  const goodLink = url => url.startsWith("https://") && URL.canParse(url);

  // The checklist ticks itself off as the form fills up.
  function check() {
    const ready = { work: Boolean(file.files[0]) || goodLink(link.value.trim()) };
    parts.forEach(p => { ready[p.id] = Boolean(p.value.trim()); });
    entry.querySelectorAll("[data-check]").forEach(li => li.classList.toggle("ok", ready[li.dataset.check]));
    const n = Object.values(ready).filter(Boolean).length;
    entry.querySelector("[data-ready]").textContent = n === 4 ? "Ready to submit" : `${n} of 4 ready`;
    const left = spare();
    entry.querySelector("#count").textContent = left < 0 ? `${-left} characters over the limit` : `${left} characters left across all three`;
  }
  entry.addEventListener("input", check);
  file.addEventListener("change", check);
  check();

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
    if (url && !goodLink(url)) return [link, "The link must be a full address that starts with https://."];
    const blank = parts.find(p => !p.value.trim());
    if (blank) return [blank, `Still to fill in: ${blank.labels[0].textContent.toLowerCase().replace("claude", "Claude")}.`];
    if (spare() < 0) return [parts[2], `Your three answers are ${-spare()} characters over the limit.`];
  }
  entry.addEventListener("submit", e => {
    e.preventDefault();
    [file, link, ...parts].forEach(i => i.removeAttribute("aria-invalid"));
    const p = problem();
    error.hidden = !p;
    if (p) { error.textContent = p[1]; p[0].setAttribute("aria-invalid", "true"); p[0].focus(); return; }
    sessionStorage.setItem("entered", JSON.stringify(Object.fromEntries([link, ...parts].map(i => [i.id, i.value]))));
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

// Community: cheer an entry on.
document.querySelectorAll("[data-cheer]").forEach(b => b.addEventListener("click", () => {
  const on = b.getAttribute("aria-pressed") !== "true";
  b.setAttribute("aria-pressed", on);
  b.textContent = on ? "Cheered" : "Cheer";
}));

// Christmas on the home page: Santa's sleigh drops presents and snow settles on the windows (snow-drift),
// while trees, stars, gifts and bells fall for 15 seconds at the top and again at the footer (canvas-confetti).
// --holiday: 0 in site.css turns it all off. It never runs for people who ask for less motion or are saving data.
const footer = document.querySelector("footer");
if (document.querySelector(".sky") && footer
  && getComputedStyle(document.documentElement).getPropertyValue("--holiday").trim() === "1"
  && !matchMedia("(prefers-reduced-motion: reduce)").matches
  && !navigator.connection?.saveData) {
  const load = src => new Promise((done, fail) => {
    document.head.append(Object.assign(document.createElement("script"), { src, onload: done, onerror: fail }));
  });
  const phone = innerWidth < 700;
  let paused = false, snow, sprinkle = () => {}, clear = () => {};

  load("/assets/snow-drift.js").then(() => {
    snow = document.createElement("snow-drift");
    const settings = {
      surfaces: ".pane, .sky .btn, .last .btn", controls: "false", floor: "false", "z-index": "4",
      mode: paused ? "off" : "light", santa: "on", "santa-elves": "1", "santa-scale": phone ? "0.8" : "1.1"
    };
    for (const name in settings) snow.setAttribute(name, settings[name]);
    document.body.append(snow);
    snow.seedDrifts(0.5);
    setTimeout(() => paused || snow.flySanta({ wake: true }), 1500);
  }).catch(() => {});

  load("/assets/confetti.js").then(() => {
    if (!window.OffscreenCanvas) return; // Older browsers can't draw the shapes.
    const canvas = document.createElement("canvas");
    canvas.className = "sprinkles";
    canvas.setAttribute("aria-hidden", "true");
    document.body.append(canvas);
    const density = Math.min(devicePixelRatio || 1, 2);
    const fit = () => { canvas.width = innerWidth * density; canvas.height = innerHeight * density; };
    fit();
    addEventListener("resize", fit);
    const drop = confetti.create(canvas);
    const random = (min, max) => Math.random() * (max - min) + min;
    const size = 2.8 * density;
    const shapes = ["🎄", "⭐", "🎁", "🔔"].map(text => confetti.shapeFromText({ text, scalar: size }));
    const gap = phone ? 400 : 180;
    let until = 0, last = 0, falling = false;
    const frame = now => {
      falling = !paused && now < until;
      if (!falling) return;
      if (now - last > gap) {
        last = now;
        drop({
          particleCount: 1, startVelocity: 0, ticks: 700, shapes, flat: true,
          origin: { x: Math.random(), y: random(-0.1, 0.1) },
          gravity: random(0.4, 0.6) * density, drift: random(-0.4, 0.4) * density, scalar: random(0.6, 1) * size
        });
      }
      requestAnimationFrame(frame);
    };
    sprinkle = () => {
      if (paused) return;
      until = performance.now() + 15000;
      if (!falling) { falling = true; requestAnimationFrame(frame); }
    };
    clear = () => drop.reset();
    sprinkle();
    new IntersectionObserver(([x]) => x.isIntersecting && sprinkle()).observe(footer);
  }).catch(() => {});

  // Anything that keeps moving needs a way to stop it.
  const button = Object.assign(document.createElement("button"), { type: "button", className: "pause", textContent: "Pause the snow" });
  button.addEventListener("click", () => {
    paused = !paused;
    button.textContent = paused ? "Let it snow" : "Pause the snow";
    if (snow) snow.mode = paused ? "off" : "light";
    paused ? clear() : sprinkle();
  });
  footer.querySelector(".bye + p").after(button);
}

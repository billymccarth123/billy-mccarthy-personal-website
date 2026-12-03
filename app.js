/* =========================================================================
   Billy McCarthy: timeline site logic. Content lives in data.js.
   ========================================================================= */
(() => {
  const S = window.SITE;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAGS = ["Life", "Education", "Sport", "Business", "Societies"];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  /* ---------------------------------------------------------- helpers */
  const esc = (s = "") =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Escape, then turn [TBC] / [TBC: note] into a visible placeholder chip
  const fmt = (s = "") =>
    esc(s).replace(/\[TBC(?::\s*([^\]]*))?\]/g, (_, note) => `<span class="tbc" title="To be confirmed">TBC${note ? ": " + note : ""}</span>`);

  const parseDate = (d) => {
    const [y, m = 1, day = 1] = String(d).split("-").map(Number);
    return new Date(y, m - 1, day);
  };
  const born = parseDate(S.person.born);
  const ageAt = (d) => {
    const t = parseDate(d);
    let a = t.getFullYear() - born.getFullYear();
    if (t.getMonth() < born.getMonth() || (t.getMonth() === born.getMonth() && t.getDate() < born.getDate())) a--;
    return Math.max(0, a);
  };
  const dateLabel = (d) => {
    const p = String(d).split("-").map(Number);
    if (p.length === 3) return `${p[2]} ${MONTHS[p[1] - 1]} ${p[0]}`;
    if (p.length === 2) return `${MONTHS[p[1] - 1]} ${p[0]}`;
    return String(p[0]);
  };
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);
  const animateNumber = (el, to, { prefix = "", suffix = "", duration = 1800 } = {}) => {
    if (reduced) { el.textContent = prefix + to.toLocaleString("en-IE") + suffix; return Promise.resolve(); }
    return new Promise((res) => {
      const t0 = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - t0) / duration);
        el.textContent = prefix + Math.round(to * easeOut(t)).toLocaleString("en-IE") + (t === 1 ? suffix : "");
        t < 1 ? requestAnimationFrame(tick) : res();
      };
      requestAnimationFrame(tick);
    });
  };

  /* ---------------------------------------------------------- theme */
  const themeBtn = $("#themeToggle");
  const setTheme = (t) => {
    document.documentElement.dataset.theme = t;
    $('meta[name="theme-color"]').content = t === "dark" ? "#0a0a0d" : "#f5f2ea";
    try { localStorage.setItem("theme", t); } catch (e) {}
  };
  themeBtn.addEventListener("click", () =>
    setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

  /* ---------------------------------------------------------- hero */
  const [first, ...rest] = S.person.name.split(" ");
  $("#heroName").innerHTML = `<span class="word"><span>${esc(first)}</span></span> <span class="word"><span>${esc(rest.join(" "))}</span></span>`;
  $("#heroIntro").innerHTML = fmt(S.person.intro);
  document.title = `${S.person.name}`;

  (function typewriter() {
    const el = $("#typewriter");
    const lines = S.person.typewriter;
    if (reduced) { el.textContent = lines[0]; return; }
    let i = 0, j = 0, deleting = false;
    const step = () => {
      const line = lines[i];
      j += deleting ? -1 : 1;
      el.textContent = line.slice(0, j);
      let wait = deleting ? 35 : 70 + Math.random() * 60;
      if (!deleting && j === line.length) { deleting = true; wait = 1700; }
      else if (deleting && j === 0) { deleting = false; i = (i + 1) % lines.length; wait = 300; }
      setTimeout(step, wait);
    };
    setTimeout(step, 900);
  })();

  /* ---------------------------------------------------------- stats */
  $("#stats").innerHTML = S.stats.map((s, i) => `
    <div class="stat reveal" data-i="${i}">
      <div class="stat__value">${s.value == null
        ? `<span class="tbc">${esc(s.placeholder || "TBC")}</span>`
        : `<span class="num">${esc(s.prefix || "")}0</span>`}</div>
      <div class="stat__label">${fmt(s.label)}</div>
      ${s.sub ? `<div class="stat__sub">${fmt(s.sub)}</div>` : ""}
    </div>`).join("");

  /* ---------------------------------------------------------- timeline */
  const timeline = $("#timeline");
  const chapterIndex = Object.fromEntries(S.chapters.map((c, i) => [c.id, i]));
  let html = `<div class="timeline__fill" id="timelineFill"></div>`;
  S.chapters.forEach((ch, ci) => {
    const entries = S.entries.filter((e) => e.chapter === ch.id);
    html += `<section class="group" data-chapter="${esc(ch.id)}" aria-labelledby="ch-${esc(ch.id)}">
      <header class="chapter reveal">
        <div class="chapter__num">Chapter ${String(ci + 1).padStart(2, "0")}</div>
        <h2 class="chapter__title" id="ch-${esc(ch.id)}">${esc(ch.title)}</h2>
        ${ch.kicker ? `<p class="chapter__kicker mono">${fmt(ch.kicker)}</p>` : ""}
      </header>`;
    entries.forEach((e) => { html += e.type === "twist" ? twistHTML(e) : entryHTML(e); });
    html += `</section>`;
  });
  timeline.innerHTML = html;
  const unknownChapters = S.entries.filter((e) => !(e.chapter in chapterIndex));
  if (unknownChapters.length) console.warn("[site] entries with unknown chapter:", unknownChapters.map((e) => e.id));

  function entryHTML(e) {
    const sp = e.special;
    const tag = TAGS.includes(e.tag) ? e.tag : "Life";
    return `<div class="entry reveal${sp ? " big" : ""}" data-id="${esc(e.id)}" data-tag="${tag}" data-date="${esc(e.date)}">
      <div class="entry__node" aria-hidden="true">${esc(e.emoji || "•")}</div>
      <article class="card" role="button" tabindex="0" aria-expanded="false">
        <div class="card__top">
          <span class="card__date">${e.approx ? `<abbr title="Approximate date, to confirm">≈</abbr> ` : ""}${dateLabel(e.date)} <span class="card__age">· age ${ageAt(e.date)}</span></span>
          <span class="tag" data-tag="${tag}">${tag}</span>
        </div>
        <h3 class="card__title">${fmt(e.title)}</h3>
        ${sp && sp.type === "counter"
          ? `<div class="counter"><span class="counter__num" data-to="${Number(sp.value)}" data-prefix="${esc(sp.prefix || "")}" data-suffix="${esc(sp.suffix || "")}" data-confetti="${sp.confetti ? 1 : 0}">${esc(sp.prefix || "")}0</span><span class="counter__label">${esc(sp.label || "")}</span></div>`
          : ""}
        <p class="card__summary">${fmt(e.summary)}</p>
        <div class="card__body"><div>
          <p class="card__story">${fmt(e.story || e.summary)}</p>
          ${e.photo ? `<img class="card__photo" src="${esc(e.photo)}" alt="${esc(e.title)}" loading="lazy" onerror="this.remove()">` : ""}
        </div></div>
        <span class="card__more"><i>+</i> <span class="card__more-text">Full story</span></span>
      </article>
    </div>`;
  }

  function twistHTML(e) {
    const b = e.before || {}, a = e.after || {};
    const grades = (b.lines || []).filter((l) => !l.startsWith("…"));
    const aside = (b.lines || []).find((l) => l.startsWith("…"));
    return `<div class="twist" data-twist aria-label="Plot twist">
      <div class="twist__stage">
        <div class="twist__layer twist__before">
          <div class="twist__report">
            <p class="mono">${esc(b.kicker || "")}</p>
            <div class="twist__grades">${grades.map((g, i) => `<span class="twist__grade" style="--r:${(i % 2 ? 1 : -1) * (4 + i * 2)}deg">${esc(g)}</span>`).join("")}</div>
            ${aside ? `<p class="twist__aside">${esc(aside)}</p>` : ""}
          </div>
          <div class="twist__lines"></div>
          <p class="twist__hint">keep scrolling</p>
        </div>
        <div class="twist__layer twist__after">
          <div>
            <p class="mono">${esc(a.kicker || "")}</p>
            <h3 class="twist__headline">${esc(a.headline || "")}</h3>
          </div>
          <div class="twist__lines"></div>
        </div>
      </div>
    </div>`;
  }

  /* ---------------------------------------------------------- sides (alternating) */
  const layoutSides = () => {
    let k = 0;
    $$(".entry").forEach((el) => {
      if (el.classList.contains("is-hidden")) return;
      el.classList.toggle("left", k % 2 === 0);
      el.classList.toggle("right", k % 2 === 1);
      k++;
    });
  };
  layoutSides();

  /* ---------------------------------------------------------- expand cards */
  const toggleCard = (card) => {
    const open = card.getAttribute("aria-expanded") !== "true";
    card.setAttribute("aria-expanded", String(open));
    $(".card__more-text", card).textContent = open ? "Close" : "Full story";
  };
  timeline.addEventListener("click", (ev) => {
    const card = ev.target.closest(".card");
    if (card) toggleCard(card);
  });
  timeline.addEventListener("keydown", (ev) => {
    const card = ev.target.closest(".card");
    if (card && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); toggleCard(card); }
  });
  timeline.addEventListener("pointermove", (ev) => {
    const card = ev.target.closest(".card");
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${ev.clientX - r.left}px`);
    card.style.setProperty("--my", `${ev.clientY - r.top}px`);
  });

  /* ---------------------------------------------------------- filters */
  const filters = $("#filters");
  const counts = Object.fromEntries(TAGS.map((t) => [t, $$(`.entry[data-tag="${t}"]`).length]));
  filters.innerHTML = ["All", ...TAGS].map((t) =>
    `<button class="chip" data-filter="${t}" aria-pressed="${t === "All"}">${t}<span class="count">${t === "All" ? $$(".entry").length : counts[t]}</span></button>`).join("");
  filters.addEventListener("click", (ev) => {
    const btn = ev.target.closest(".chip");
    if (!btn) return;
    const f = btn.dataset.filter;
    $$(".chip", filters).forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    $$(".entry").forEach((el) => el.classList.toggle("is-hidden", f !== "All" && el.dataset.tag !== f));
    $$("[data-twist]").forEach((el) => el.classList.toggle("is-hidden", f !== "All"));
    $$(".group").forEach((g) => g.classList.toggle("is-hidden", !$$(".entry:not(.is-hidden)", g).length));
    layoutSides();
    $$(".entry:not(.is-hidden)").forEach((el) => el.classList.add("in"));
    const top = timeline.getBoundingClientRect().top + scrollY - 70;
    if (scrollY > top) scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
    onScroll();
  });

  /* ---------------------------------------------------------- reveal + counters */
  const io = new IntersectionObserver((list) => {
    list.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      io.unobserve(en.target);
    });
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
  $$(".reveal").forEach((el) => io.observe(el));

  const counterIO = new IntersectionObserver((list) => {
    list.forEach((en) => {
      if (!en.isIntersecting) return;
      counterIO.unobserve(en.target);
      const el = en.target;
      const entry = el.closest(".entry");
      animateNumber(el, Number(el.dataset.to), { prefix: el.dataset.prefix, suffix: el.dataset.suffix, duration: 2200 })
        .then(() => {
          entry && entry.classList.add("done");
          if (el.dataset.confetti === "1") {
            const r = el.getBoundingClientRect();
            burst(r.left + r.width / 2, r.top + r.height / 2, { count: 140 });
          }
        });
    });
  }, { threshold: 0.9 });
  $$(".counter__num").forEach((el) => counterIO.observe(el));

  const statIO = new IntersectionObserver((list) => {
    list.forEach((en) => {
      if (!en.isIntersecting) return;
      statIO.unobserve(en.target);
      const s = S.stats[en.target.dataset.i];
      const num = $(".num", en.target);
      if (num && s.value != null) animateNumber(num, s.value, { prefix: s.prefix || "", suffix: s.suffix || "", duration: 1600 });
    });
  }, { threshold: 0.6 });
  $$(".stat").forEach((el) => statIO.observe(el));

  /* ---------------------------------------------------------- scroll engine */
  const root = document.documentElement;
  const bar = $("#progressBar");
  const pill = $("#agePill");
  const ageVal = $("#ageValue");
  const ageYear = $("#ageYear");
  const fill = $("#timelineFill");
  const ff = $("#ffButton");
  const twistEl = $("[data-twist]");
  let currentChapter = null, currentAge = null, twistFired = false, ticking = false;

  const setMood = (id) => {
    if (id === currentChapter) return;
    currentChapter = id;
    const ch = S.chapters[chapterIndex[id]];
    if (!ch) return;
    root.style.setProperty("--accent", ch.mood.accent);
    root.style.setProperty("--accent2", ch.mood.accent2);
  };

  function onScroll() {
    ticking = false;
    const vh = innerHeight;
    const max = root.scrollHeight - vh;
    const p = max > 0 ? scrollY / max : 0;
    bar.style.transform = `scaleX(${p})`;

    // chapter mood
    const mid = vh * 0.5;
    let active = S.chapters[0].id;
    for (const g of $$(".group:not(.is-hidden)")) {
      if (g.getBoundingClientRect().top < mid) active = g.dataset.chapter;
    }
    const nowTop = $("#now").getBoundingClientRect().top;
    if (nowTop < mid) active = "now";
    setMood(active);

    // timeline fill line
    const tr = timeline.getBoundingClientRect();
    fill.style.height = `${Math.max(0, Math.min(tr.height, vh * 0.6 - tr.top))}px`;

    // age pill
    const show = tr.top < vh * 0.4;
    pill.classList.toggle("show", show);
    let lastDate = S.person.born;
    for (const el of $$(".entry:not(.is-hidden)")) {
      if (el.getBoundingClientRect().top < vh * 0.6) lastDate = el.dataset.date; else break;
    }
    if (nowTop < vh * 0.6) lastDate = "2026-12-03";
    const age = ageAt(lastDate);
    if (age !== currentAge) {
      currentAge = age;
      ageVal.textContent = age;
      ageVal.animate?.([{ transform: "translateY(-6px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, easing: "ease-out" });
    }
    ageYear.textContent = String(lastDate).slice(0, 4);

    // fast-forward button
    ff.classList.toggle("show", scrollY > vh * 0.8);
    const nearEnd = nowTop < vh * 0.8;
    ff.dataset.mode = nearEnd ? "back" : "ff";
    $(".ff__icon", ff).textContent = nearEnd ? "⏪" : "⏩";
    $(".ff__text", ff).textContent = nearEnd ? "Back to the start" : "Fast forward to now";
    ff.setAttribute("aria-label", nearEnd ? "Back to the start" : "Fast forward to now");

    // plot twist
    if (twistEl && !twistEl.classList.contains("is-hidden")) {
      const r = twistEl.getBoundingClientRect();
      const tp = Math.max(0, Math.min(1, -r.top / (r.height - vh)));
      $$(".twist__grade", twistEl).forEach((g, i) => g.classList.toggle("show", tp > 0.02 + i * 0.06));
      $(".twist__aside", twistEl)?.classList.toggle("show", tp > 0.3);
      const rv = Math.max(0, Math.min(1, (tp - 0.42) / 0.3));
      twistEl.style.setProperty("--reveal", `${(easeOut(rv) * 150).toFixed(2)}%`);
      if (tp > 0.55 && !twistFired) {
        twistFired = true;
        if (!reduced) {
          $(".twist__headline", twistEl).classList.add("glitch");
          document.body.classList.add("shake");
          setTimeout(() => document.body.classList.remove("shake"), 500);
        }
      }
      if (tp < 0.3 && twistFired) { twistFired = false; $(".twist__headline", twistEl).classList.remove("glitch"); }
    }
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* ---------------------------------------------------------- fast forward */
  const smoothTo = (target, duration) => {
    if (reduced) { scrollTo(0, target); return; }
    const start = scrollY, dist = target - start, t0 = performance.now();
    root.style.scrollBehavior = "auto";
    document.body.classList.add("ffwd");
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / duration);
      scrollTo(0, start + dist * ease(t));
      if (t < 1) requestAnimationFrame(tick);
      else { document.body.classList.remove("ffwd"); root.style.scrollBehavior = ""; }
    };
    requestAnimationFrame(tick);
  };
  ff.addEventListener("click", () => {
    $$(".reveal").forEach((el) => el.classList.add("in"));
    if (ff.dataset.mode === "back") smoothTo(0, 1600);
    else smoothTo($("#now").getBoundingClientRect().top + scrollY - 40, 2000);
  });

  /* ---------------------------------------------------------- now section */
  $("#nowHeadline").innerHTML = fmt(S.now.headline);
  $("#nowBody").innerHTML = fmt(S.now.body);
  const icon = {
    in: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm7 0h3.8v1.6h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.65 4.77 6.1V21h-4v-4.9c0-1.17-.02-2.68-1.63-2.68-1.64 0-1.89 1.28-1.89 2.6V21h-4V9.75Z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    otto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17 17 7M8 7h9v9"/></svg>',
  };
  const L = S.links;
  const link = (href, label, ic, primary) => href
    ? `<a class="btn${primary ? " primary" : ""}" href="${esc(href)}" target="_blank" rel="noopener">${ic}${esc(label)}</a>`
    : `<span class="btn disabled" title="To be confirmed">${ic}${esc(label)} <span class="tbc">TBC</span></span>`;
  $("#nowLinks").innerHTML = [
    link(L.linkedin, "LinkedIn", icon.in, true),
    link(L.email ? `mailto:${L.email}` : "", "Email", icon.mail),
    link(L.instagram, "Instagram", icon.ig),
    link(L.otto, "Otto", icon.otto),
  ].join("");
  $("#year").textContent = new Date().getFullYear();

  /* ---------------------------------------------------------- confetti */
  const canvas = $("#confetti");
  const ctx = canvas.getContext("2d");
  let parts = [], running = false;
  const resize = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize(); addEventListener("resize", resize);
  function burst(x, y, { count = 100, emoji = null } = {}) {
    if (reduced) return;
    const cs = getComputedStyle(root);
    const colors = [cs.getPropertyValue("--accent").trim(), cs.getPropertyValue("--accent2").trim(), "#ffffff", "#ffd23d"];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 9;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
        s: 5 + Math.random() * 7, c: colors[i % colors.length], e: emoji, life: 0 });
    }
    if (!running) { running = true; requestAnimationFrame(draw); }
  }
  function draw() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((p) => p.life < 200 && p.y < innerHeight + 40);
    for (const p of parts) {
      p.life++; p.vy += 0.28; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.globalAlpha = Math.max(0, 1 - p.life / 200);
      if (p.e) { ctx.font = `${p.s * 2.6}px serif`; ctx.fillText(p.e, -p.s, p.s); }
      else { ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); }
      ctx.restore();
    }
    if (parts.length) requestAnimationFrame(draw); else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  /* ---------------------------------------------------------- easter egg ☕ */
  const toast = $("#toast");
  let toastTimer;
  const say = (msg) => {
    toast.textContent = msg; toast.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
  };
  const eggLines = [
    "☕ You found the coffee. Former manager here. Still judging your order.",
    "☕ Second cup? Respect. That's how 5th year went too.",
    "☕ Third cup. This is how the lock in started.",
    "☕☕☕ Barista mode unlocked. Oat flat white, on the house.",
  ];
  let eggCount = 0;
  const egg = $("#egg");
  egg.addEventListener("click", (ev) => {
    const r = egg.getBoundingClientRect();
    egg.classList.remove("brew"); void egg.offsetWidth; egg.classList.add("brew");
    say(eggLines[Math.min(eggCount, eggLines.length - 1)]);
    burst(r.left + r.width / 2, r.top, { count: eggCount >= 3 ? 60 : 18, emoji: eggCount >= 3 ? "☕" : "🫘" });
    eggCount++;
  });
})();

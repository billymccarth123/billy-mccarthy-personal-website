/* =========================================================================
   Billy McCarthy: Edition 2006. Site logic. Content lives in data.js.
   ========================================================================= */
(() => {
  const S = window.SITE;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAGS = ["Life", "Education", "Sport", "Business", "Societies"];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const root = document.documentElement;

  /* ---------------------------------------------------------- helpers */
  const esc = (s = "") =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (s = "") =>
    esc(s).replace(/\[TBC(?::\s*([^\]]*))?\]/g, (_, note) => `<span class="tbc" title="To be confirmed">TBC${note ? ": " + note : ""}</span>`);
  const pad = (n) => String(n).padStart(2, "0");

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
  const slideText = (label) =>
    `<span class="btn__text"><span>${esc(label)}</span><span aria-hidden="true">${esc(label)}</span></span>`;

  /* ---------------------------------------------------------- theme */
  // Light mode only (set on <html data-theme="light"> in index.html)

  /* ---------------------------------------------------------- hero */
  const [first, ...rest] = S.person.name.split(" ");
  $("#heroName").innerHTML = `<span class="line"><span>${esc(first)}</span></span><span class="line"><span>${esc(rest.join(" "))}</span></span>`;
  $("#heroIntro").innerHTML = fmt(S.person.intro);

  const spec = S.person.spec || [
    ["Origin", S.person.city],
    ["Edition", dateLabel(S.person.born)],
  ];
  $("#heroSpec").innerHTML = spec.map(([k, v]) => `<div class="spec__row"><dt>${esc(k)}</dt><dd>${fmt(v)}</dd></div>`).join("");

  (function typewriter() {
    const el = $("#typewriter");
    const lines = S.person.typewriter;
    if (reduced) { el.textContent = lines[0]; return; }
    let i = 0, j = 0, deleting = false;
    const step = () => {
      const line = lines[i];
      j += deleting ? -1 : 1;
      el.textContent = line.slice(0, j);
      let wait = deleting ? 30 : 60 + Math.random() * 50;
      if (!deleting && j === line.length) { deleting = true; wait = 1900; }
      else if (deleting && j === 0) { deleting = false; i = (i + 1) % lines.length; wait = 350; }
      setTimeout(step, wait);
    };
    setTimeout(step, 1200);
  })();

  /* ---------------------------------------------------------- ticker */
  // (ticker removed for a cleaner layout)

  /* ---------------------------------------------------------- specifications */
  $("#stats").innerHTML = S.stats.map((s, i) => `
    <div class="stat reveal" data-i="${i}">
      <div class="stat__value">${s.value == null
        ? `<span class="tbc">${esc(s.placeholder || "TBC")}</span>`
        : `<span class="num">${esc(s.prefix || "")}0</span>`}</div>
      <div class="stat__label">${fmt(s.label)}</div>
    </div>`).join("");

  /* ---------------------------------------------------------- the collection */
  const timeline = $("#timeline");
  const chapterIndex = Object.fromEntries(S.chapters.map((c, i) => [c.id, i]));
  let itemNo = 0;
  let html = `<div class="timeline__rail"></div><div class="timeline__fill" id="timelineFill"></div>`;
  S.chapters.forEach((ch, ci) => {
    const entries = S.entries.filter((e) => e.chapter === ch.id);
    const words = ch.title.split(" ");
    const title = words.length > 1 ? `${esc(words.slice(0, -1).join(" "))} <em>${esc(words.at(-1))}</em>` : esc(ch.title);
    html += `<section class="group" data-chapter="${esc(ch.id)}" aria-labelledby="ch-${esc(ch.id)}">
      <header class="plate reveal" style="--mood:${esc(ch.mood?.accent || "var(--accent)")}">
        <div class="plate__meta caps">
          <span>Collection N° ${pad(ci + 1)}</span>
          <span class="swatch"><i></i>${fmt(ch.kicker || "")}</span>
        </div>
        <h2 class="plate__title" id="ch-${esc(ch.id)}">${title}</h2>
      </header>`;
    entries.forEach((e) => { html += e.type === "twist" ? twistHTML(e) : entryHTML(e, ++itemNo); });
    html += `</section>`;
  });
  timeline.innerHTML = html;
  const orphans = S.entries.filter((e) => !(e.chapter in chapterIndex));
  if (orphans.length) console.warn("[site] entries with unknown chapter:", orphans.map((e) => e.id));

  function entryHTML(e, n) {
    const sp = e.special;
    const tag = TAGS.includes(e.tag) ? e.tag : "Life";
    return `<div class="entry reveal${sp ? " big" : ""}" data-id="${esc(e.id)}" data-tag="${tag}" data-date="${esc(e.date)}">
      <article class="row" role="button" tabindex="0" aria-expanded="false" aria-label="${esc(e.title.replace(/\[TBC[^\]]*\]/g, ""))}: show full story">
        <div class="row__meta">
          <span class="row__date">${e.approx ? String(e.date).slice(0, 4) : dateLabel(e.date)}</span>
        </div>
        <div class="row__main">
          <h3 class="row__title">${fmt(e.title)}</h3>
          ${sp && sp.type === "counter"
            ? `<div class="counter"><span class="counter__num" data-to="${Number(sp.value)}" data-prefix="${esc(sp.prefix || "")}" data-suffix="${esc(sp.suffix || "")}" data-confetti="${sp.confetti ? 1 : 0}">${esc(sp.prefix || "")}0</span></div>`
            : ""}
          <p class="row__summary">${fmt(e.summary)}</p>
        </div>
        <div class="row__side">
          <span class="row__tag caps">${tag}</span>
          <span class="row__plus" aria-hidden="true">+</span>
        </div>
        <div class="row__body"><div>
          <p class="row__story">${fmt(e.story || e.summary)}</p>
          ${e.photo ? `<img class="row__photo" src="${esc(e.photo)}" alt="${esc(e.title)}" loading="lazy" onerror="this.remove()">` : ""}
        </div></div>
      </article>
    </div>`;
  }

  function twistHTML(e) {
    const b = e.before || {}, a = e.after || {};
    const grades = (b.lines || []).filter((l) => !l.startsWith("…"));
    const aside = (b.lines || []).find((l) => l.startsWith("…"));
    const hw = (a.headline || "").split(" ");
    const headline = hw.length > 1 ? `${esc(hw.slice(0, -1).join(" "))} <em>${esc(hw.at(-1))}</em>` : esc(a.headline || "");
    return `<div class="twist" data-twist role="img" aria-label="Plot twist: ${esc(a.headline || "")}">
      <div class="twist__stage">
        <div class="twist__layer twist__before">
          <div class="twist__report">
            <p class="caps">${esc(b.kicker || "")}</p>
            <div class="twist__grades">${grades.map((g, i) => `<span class="twist__grade" style="--r:${(i % 2 ? 1 : -1) * (4 + i * 2)}deg">${esc(g)}</span>`).join("")}</div>
            ${aside ? `<p class="twist__aside">${esc(aside)}</p>` : ""}
          </div>
          <p class="twist__hint caps">Keep scrolling</p>
        </div>
        <div class="twist__layer twist__after">
          <div>
            <p class="caps">${esc(a.kicker || "")}</p>
            <h3 class="twist__headline">${headline}</h3>
          </div>
        </div>
      </div>
    </div>`;
  }

  /* ---------------------------------------------------------- expand rows */
  const toggleRow = (row) => row.setAttribute("aria-expanded", String(row.getAttribute("aria-expanded") !== "true"));
  timeline.addEventListener("click", (ev) => { const r = ev.target.closest(".row"); if (r) toggleRow(r); });
  timeline.addEventListener("keydown", (ev) => {
    const r = ev.target.closest(".row");
    if (r && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); toggleRow(r); }
  });

  /* ---------------------------------------------------------- filters */
  const filters = $("#filters");
  filters.innerHTML = `<span class="filters__label caps">View by</span>` + ["All", ...TAGS].map((t) =>
    `<button class="chip wipe" data-filter="${t}" aria-pressed="${t === "All"}">${t}</button>`).join("");
  filters.addEventListener("click", (ev) => {
    const btn = ev.target.closest(".chip");
    if (!btn) return;
    const f = btn.dataset.filter;
    $$(".chip", filters).forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    $$(".entry").forEach((el) => el.classList.toggle("is-hidden", f !== "All" && el.dataset.tag !== f));
    $$("[data-twist]").forEach((el) => el.classList.toggle("is-hidden", f !== "All"));
    $$(".group").forEach((g) => g.classList.toggle("is-hidden", !$$(".entry:not(.is-hidden)", g).length));
    $$(".entry:not(.is-hidden), .plate").forEach((el) => el.classList.add("in"));
    const top = timeline.getBoundingClientRect().top + scrollY - filters.offsetHeight - 64;
    if (scrollY > top) scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
    onScroll();
  });

  /* ---------------------------------------------------------- reveal + counters */
  const io = new IntersectionObserver((list) => {
    list.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -10% 0px", threshold: 0.1 });
  $$(".reveal").forEach((el) => io.observe(el));

  const counterIO = new IntersectionObserver((list) => {
    list.forEach((en) => {
      if (!en.isIntersecting) return;
      counterIO.unobserve(en.target);
      const el = en.target;
      animateNumber(el, Number(el.dataset.to), { prefix: el.dataset.prefix, suffix: el.dataset.suffix, duration: 2400 })
        .then(() => {
          if (el.dataset.confetti === "1") {
            const r = el.getBoundingClientRect();
            burst(r.left + r.width / 2, r.top + r.height / 2, { count: 90 });
          }
        });
    });
  }, { threshold: 0.8 });
  $$(".counter__num").forEach((el) => counterIO.observe(el));

  const statIO = new IntersectionObserver((list) => {
    list.forEach((en) => {
      if (!en.isIntersecting) return;
      statIO.unobserve(en.target);
      const s = S.stats[en.target.dataset.i];
      const num = $(".num", en.target);
      if (num && s.value != null) animateNumber(num, s.value, { prefix: s.prefix || "", suffix: s.suffix || "", duration: 1800 });
    });
  }, { threshold: 0.6 });
  $$(".stat").forEach((el) => statIO.observe(el));

  /* ---------------------------------------------------------- scroll engine */
  const bar = $("#progressBar");
  const tag = $("#agePill");
  const tagCard = $("#tagCard");
  const ageVal = $("#ageValue");
  const ageYear = $("#ageYear");
  const fill = $("#timelineFill");
  const ff = $("#ffButton");
  const nowEl = $("#now");
  const twistEl = $("[data-twist]");
  let currentAge = null, twistFired = false, ticking = false, ffMode = null;

  function onScroll() {
    ticking = false;
    const vh = innerHeight;
    const max = root.scrollHeight - vh;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;

    const tr = timeline.getBoundingClientRect();
    fill.style.height = `${Math.max(0, Math.min(tr.height, vh * 0.55 - tr.top))}px`;

    // swing tag: visible while inside the collection
    const nowTop = nowEl.getBoundingClientRect().top;
    tag.classList.toggle("show", tr.top < vh * 0.4 && nowTop > vh * 0.5);
    let lastDate = S.person.born;
    for (const el of $$(".entry:not(.is-hidden)")) {
      if (el.getBoundingClientRect().top < vh * 0.6) lastDate = el.dataset.date; else break;
    }
    const age = ageAt(lastDate);
    if (age !== currentAge) {
      const first = currentAge === null;
      currentAge = age;
      ageVal.textContent = age;
      if (!first && !reduced) { tagCard.classList.remove("swing"); void tagCard.offsetWidth; tagCard.classList.add("swing"); }
    }
    ageYear.textContent = String(lastDate).slice(0, 4);

    // skip button
    ff.classList.toggle("show", scrollY > vh * 0.9);
    const mode = nowTop < vh * 0.8 ? "back" : "ff";
    if (mode !== ffMode) {
      ffMode = mode;
      const label = mode === "back" ? "Back to the start" : "Skip to now";
      $$(".ff__text", ff).forEach((s) => (s.textContent = label));
      $(".ff__icon", ff).textContent = mode === "back" ? "↑" : "→";
      ff.setAttribute("aria-label", label);
    }

    // plot twist
    if (twistEl && !twistEl.classList.contains("is-hidden")) {
      const r = twistEl.getBoundingClientRect();
      const tp = Math.max(0, Math.min(1, -r.top / (r.height - vh)));
      $$(".twist__grade", twistEl).forEach((g, i) => g.classList.toggle("show", tp > 0.03 + i * 0.06));
      $(".twist__aside", twistEl)?.classList.toggle("show", tp > 0.3);
      const rv = Math.max(0, Math.min(1, (tp - 0.42) / 0.26));
      twistEl.style.setProperty("--inset", `${((1 - easeOut(rv)) * 50).toFixed(2)}%`);
      const head = $(".twist__headline", twistEl);
      if (tp > 0.5 && !twistFired) {
        twistFired = true;
        if (!reduced) {
          head.classList.add("hit");
          document.body.classList.add("shake");
          setTimeout(() => document.body.classList.remove("shake"), 450);
        }
      }
      if (tp < 0.3 && twistFired) { twistFired = false; head.classList.remove("hit"); }
    }
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* ---------------------------------------------------------- play my life preview */
  (function playPreview() {
    const frame = $("#playPreview");
    if (!frame) return;
    const send = (msg) => { try { frame.contentWindow && frame.contentWindow.postMessage({ flappy: msg }, "*"); } catch (e) { /* ignore */ } };
    let visible = false;
    frame.addEventListener("load", () => send(visible ? "show" : "hide"));
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame.src) frame.src = frame.dataset.src;   // load only when it's near
      send(visible ? "show" : "hide");
    }, { rootMargin: "200px 0px" }).observe(frame);
  })();

  /* ---------------------------------------------------------- skip / back */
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
    if (ffMode === "back") smoothTo(0, 1800);
    else smoothTo(nowEl.getBoundingClientRect().top + scrollY, 2200);
  });

  /* ---------------------------------------------------------- latest release */
  const hw = S.now.headline.split(" ");
  $("#now-title").innerHTML = hw.length > 1 ? `${fmt(hw.slice(0, -1).join(" "))} <em>${fmt(hw.at(-1))}</em>` : fmt(S.now.headline);
  $("#nowBody").innerHTML = fmt(S.now.body);
  const icon = {
    in: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm7 0h3.8v1.6h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.65 4.77 6.1V21h-4v-4.9c0-1.17-.02-2.68-1.63-2.68-1.64 0-1.89 1.28-1.89 2.6V21h-4V9.75Z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14"/><path d="m3 6 9 7 9-7"/></svg>',
    ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    otto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
  };
  const L = S.links;
  // Links left empty in data.js are simply not shown
  const link = (href, label, ic, solid) => href
    ? `<a class="btn${solid ? " solid" : ""}" href="${esc(href)}" ${href.startsWith("mailto:") ? "" : 'target="_blank" rel="noopener"'}>${ic}${slideText(label)}</a>`
    : "";
  $("#nowLinks").innerHTML = [
    link(L.linkedin, "LinkedIn", icon.in, true),
    link(L.email ? `mailto:${L.email}` : "", "Email", icon.mail),
    link(L.instagram, "Instagram", icon.ig),
    link(L.otto, "Otto", icon.otto),
  ].join("");
  $("#year").textContent = new Date().getFullYear();

  /* ---------------------------------------------------------- why hire me: pitch deck */
  (function pitchDeck() {
    const slides = S.pitch || [];
    const track = $("#deckTrack");
    if (!track || !slides.length) return;
    const N = slides.length;
    const L = S.links || {};
    const n2 = (i) => pad(i + 1) + " / " + pad(N);
    const title = (t) => t || "";            // titles are authored in data.js and may carry <em>
    const list = (items, cls) => `<ul class="${cls}">${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;

    const body = (s) => {
      switch (s.type) {
        case "cover":
          return `<h3>${title(s.title)}</h3><p class="slide__sub">${esc(s.sub)}</p>`;
        case "statement":
          return `<h3>${title(s.title)}</h3>${s.points ? `<ol class="slide__points">${s.points.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}`;
        case "numbers":
          return `<h3>${title(s.title)}</h3><div class="slide__nums">${s.items.map((x) => `<div><b>${esc(x.value)}</b><span>${esc(x.label)}</span></div>`).join("")}</div>`;
        case "columns":
          return `<h3>${title(s.title)}</h3><div class="slide__cols">${s.columns.map((c) => `<div><h4>${esc(c.head)}</h4>${list(c.items, "")}</div>`).join("")}</div>`;
        case "story":
          return `<div class="slide__story">
            <div class="before"><span>${esc(s.before.label)}</span><b>${esc(s.before.value)}</b><p>${esc(s.before.note)}</p></div>
            <span class="slide__arrow" aria-hidden="true">→</span>
            <div class="after"><span>${esc(s.after.label)}</span><b>${esc(s.after.value)}</b><p>${esc(s.after.note)}</p></div>
          </div>`;
        case "ask": {
          const links = [];
          if (L.email) links.push(`<a class="btn solid" href="mailto:${esc(L.email)}">${slideText("Email me")}<span class="arrow" aria-hidden="true">→</span></a>`);
          if (L.linkedin) links.push(`<a class="btn" href="${esc(L.linkedin)}" target="_blank" rel="noopener">${slideText("LinkedIn")}<span class="arrow" aria-hidden="true">↗</span></a>`);
          links.push(`<a class="btn" href="flappy/">${slideText("Play my life")}<span class="arrow" aria-hidden="true">→</span></a>`);
          return `<h3>${title(s.title)}</h3><p class="slide__sub">${esc(s.sub)}</p><div class="slide__links">${links.join("")}</div>${L.email ? `<p class="slide__sub">${esc(L.email)}</p>` : ""}`;
        }
        default:
          return `<h3>${title(s.title)}</h3>`;
      }
    };

    track.innerHTML = slides.map((s, i) => {
      const dark = s.type === "cover" || s.type === "ask";
      return `<article class="slide slide--${esc(s.type)}${dark ? " slide--dark" : ""}" role="group" aria-roledescription="slide" aria-label="${n2(i)}">
        <div class="slide__top caps"><span>${esc(s.kicker || "")}</span><span>${n2(i)}</span></div>
        <div class="slide__body">${body(s)}</div>
        <div class="slide__foot caps"><span>Billy McCarthy</span><span>Why you should hire me</span></div>
        ${s.type === "cover" ? `<span class="slide__mark" aria-hidden="true">B.</span>` : ""}
      </article>`;
    }).join("");

    const prev = $("#deckPrev"), next = $("#deckNext"), count = $("#deckCount"), bar = $("#deckBar");
    const stage = $("#deckStage");
    let current = 0;
    const width = () => track.clientWidth + parseFloat(getComputedStyle(track).columnGap || 0);
    const go = (i) => {
      current = Math.max(0, Math.min(N - 1, i));
      track.scrollTo({ left: current * width(), behavior: reduced ? "auto" : "smooth" });
      sync();
    };
    const sync = () => {
      count.textContent = n2(current);
      bar.style.width = `${((current + 1) / N) * 100}%`;
      prev.disabled = current === 0;
      next.disabled = current === N - 1;
    };
    let raf = 0;
    track.addEventListener("scroll", () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { current = Math.round(track.scrollLeft / width()); sync(); });
    }, { passive: true });
    prev.addEventListener("click", () => go(current - 1));
    next.addEventListener("click", () => go(current + 1));

    // keyboard: arrows when the deck has focus or is presenting
    document.addEventListener("keydown", (e) => {
      const presenting = document.fullscreenElement === stage;
      if (!presenting && !stage.contains(document.activeElement)) return;
      if (["ArrowRight", "PageDown", " "].includes(e.key)) { e.preventDefault(); go(current + 1); }
      else if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); go(current - 1); }
      else if (e.key === "Home") { e.preventDefault(); go(0); }
      else if (e.key === "End") { e.preventDefault(); go(N - 1); }
    });

    // present mode
    const present = $("#deckPresent");
    if (!stage.requestFullscreen) present.hidden = true;
    present.addEventListener("click", async () => {
      try { await stage.requestFullscreen(); track.focus({ preventScroll: true }); requestAnimationFrame(() => go(current)); } catch (e) { /* not allowed */ }
    });
    $("#deckExit").addEventListener("click", () => document.exitFullscreen && document.exitFullscreen());
    document.addEventListener("fullscreenchange", () => requestAnimationFrame(() => go(current)));
    window.addEventListener("resize", () => go(current));
    sync();
  })();

  /* ---------------------------------------------------------- confetti (gold leaf) */
  const canvas = $("#confetti");
  const ctx = canvas.getContext("2d");
  let parts = [], running = false;
  const resize = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize(); addEventListener("resize", resize);
  function burst(x, y, { count = 80, emoji = null } = {}) {
    if (reduced) return;
    const colors = ["#c9a86a", "#e3cc9a", "#a8864a", "#ece6da"];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 8;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.2,
        s: 4 + Math.random() * 8, c: colors[i % colors.length], e: emoji, life: 0, wob: Math.random() * 6 });
    }
    if (!running) { running = true; requestAnimationFrame(draw); }
  }
  function draw() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((p) => p.life < 240 && p.y < innerHeight + 40);
    for (const p of parts) {
      p.life++; p.vy = Math.min(p.vy + 0.18, 3.2); p.vx *= 0.97; p.x += p.vx + Math.sin((p.life + p.wob * 10) / 12) * 0.6; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.globalAlpha = Math.max(0, 1 - p.life / 240);
      if (p.e) { ctx.font = `${p.s * 2.4}px serif`; ctx.fillText(p.e, -p.s, p.s); }
      else { ctx.fillStyle = p.c; ctx.scale(1, Math.abs(Math.cos(p.life / 9 + p.wob))); ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); }
      ctx.restore();
    }
    if (parts.length) requestAnimationFrame(draw); else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  /* ---------------------------------------------------------- easter egg */
  const toast = $("#toast");
  let toastTimer;
  const say = (msg) => {
    toast.textContent = msg; toast.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 3400);
  };
  const eggLines = [
    "You found the coffee. Former manager here. Still judging your order.",
    "A second cup. That's how 5th year went too.",
    "Third cup. This is how the lock in started.",
    "Barista mode unlocked. Oat flat white, on the house.",
  ];
  let eggCount = 0;
  const egg = $("#egg");
  egg.addEventListener("click", () => {
    const r = egg.getBoundingClientRect();
    egg.classList.remove("brew"); void egg.offsetWidth; egg.classList.add("brew");
    say(eggLines[Math.min(eggCount, eggLines.length - 1)]);
    burst(r.left + r.width / 2, r.top, { count: eggCount >= 3 ? 40 : 14, emoji: eggCount >= 3 ? "☕" : null });
    eggCount++;
  });
})();

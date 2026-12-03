/* =========================================================================
   FLAPPY BILLY: play my life
   Canvas game, no dependencies. You start as a newborn flying out of a Dublin
   hospital; every pillar is a milestone from the main site's timeline (same
   order), your age ticks up as you pass them, and the last obstacle is a door
   that leads to the contact details.

   World is 640 units tall; width follows the container's aspect ratio, so it
   fits any size. Physics runs in units per second with sub-stepping, so speed
   is identical at 60, 90, 120 or 144 Hz.

   URL flags: ?autopilot (plays itself)  ?preview (autopilot, no UI, loops;
   used for the teaser on the main site)
   ========================================================================= */
(() => {
  "use strict";

  /* ------------------------------------------------------------ config */
  const H = 640;
  const GROUND = 72;
  const GROUND_Y = H - GROUND;
  const PLAYER_R = 21;
  const HIT_R = 16.5;            // collision radius (forgiveness margin)
  const GRAVITY = 1650;
  const FLAP_V = 500;
  const MAX_FALL = 760;
  const PILLAR_W = 76;
  const SPACING = 290;
  const MAX_STEP = 1 / 120;

  // Difficulty: forgiving at birth, tightens every few pillars, then caps.
  const DIFF = {
    every: 3,
    speed0: 150, speedStep: 8, speedMax: 235,
    gap0: 215, gapStep: 7, gapMin: 152,
    doorGap: 205,                // the final door is generous: it's the finale
  };

  const C = {
    skyTop: "#070b1e", skyMid: "#141b3d", skyLow: "#3a2550",
    far: "#1a2150", mid: "#0f1533",
    orange: "#d6b26e", neon: "#e8577f", ink: "#f3ede1", night: "#0a0e1f",
    water1: "#0c1434", water2: "#050817", quay: "#272b45", quayTop: "#4a4a5e",
  };

  const MILESTONES = (window.MILESTONES || []).filter((m) => m && m.title);
  const N = MILESTONES.length;
  const CONTACT = window.CONTACT || {};
  const params = new URLSearchParams(location.search);
  const PREVIEW = params.has("preview");
  const AUTO = PREVIEW || params.has("autopilot");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------ storage (never throws) */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { if (PREVIEW) return; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* blocked */ } },
  };

  /* ------------------------------------------------------------ DOM */
  const $ = (id) => document.getElementById(id);
  const stage = $("fb");
  const canvas = $("fbCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const ui = {
    score: $("fbScore"), age: $("fbAge"), ageWrap: $("fbAgeWrap"), unlocked: $("fbUnlocked"), bestHud: $("fbBestHud"),
    card: $("fbCard"), cardMeta: $("fbCardMeta"), cardTitle: $("fbCardTitle"), cardLine: $("fbCardLine"),
    start: $("fbStart"), paused: $("fbPaused"), over: $("fbOver"), finish: $("fbFinish"),
    final: $("fbFinal"), best: $("fbBest"), reached: $("fbReached"), list: $("fbList"), overAge: $("fbOverAge"),
    finishAge: $("fbFinishAge"), finishCount: $("fbFinishCount"), contact: $("fbContact"),
    cont: $("fbContinue"), contAge: $("fbContAge"), ad: $("fbAd"), adCount: $("fbAdCount"), adBar: $("fbAdBar"), adGo: $("fbAdGo"), adQuit: $("fbAdQuit"),
    mute: $("fbMute"), pause: $("fbPause"), resume: $("fbResume"), restart: $("fbRestart"), again: $("fbAgain"),
    shares: [...document.querySelectorAll(".fb__share")],
  };
  if (PREVIEW) stage.classList.add("fb--preview");

  /* ------------------------------------------------------------ view / resize */
  let cssW = 0, cssH = 0, dpr = 1, scale = 1, W = 360;
  const layers = { far: null, mid: null, sky: null };

  function resize() {
    const r = stage.getBoundingClientRect();
    cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    scale = cssH / H;
    W = cssW / scale;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    buildLayers();
    buildSprite();
    if (player && state === "ready") { player.x = playerX(); hospitalX = player.x - 150; }
    if (state !== "playing") render();
  }
  const playerX = () => Math.min(W * 0.3, 240);

  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  /* ------------------------------------------------------------ prerendered layers */
  function makeLayer(wUnits) {
    const c = document.createElement("canvas");
    c.width = Math.ceil(wUnits * scale * dpr);
    c.height = Math.ceil(H * scale * dpr);
    const g = c.getContext("2d");
    g.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    return { c, g, w: wUnits };
  }

  function buildLayers() {
    const sky = makeLayer(W + 24);
    const g = sky.g;
    const grad = g.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, C.skyTop); grad.addColorStop(0.55, C.skyMid); grad.addColorStop(1, C.skyLow);
    g.fillStyle = grad; g.fillRect(0, 0, W + 24, H);
    const glow = g.createRadialGradient(W * 0.5, GROUND_Y + 40, 10, W * 0.5, GROUND_Y + 40, Math.max(W, 500) * 0.7);
    glow.addColorStop(0, "rgba(255,138,61,0.38)"); glow.addColorStop(1, "rgba(255,138,61,0)");
    g.fillStyle = glow; g.fillRect(0, 0, W + 24, H);
    const r = rng(7);
    for (let i = 0; i < W * 0.12; i++) {
      const x = r() * W, y = r() * GROUND_Y * 0.55, a = 0.25 + r() * 0.6, s = r() < 0.1 ? 1.6 : 1;
      g.fillStyle = `rgba(244,239,230,${a})`; g.fillRect(x, y, s, s);
    }
    g.fillStyle = "rgba(244,239,230,0.9)";
    g.beginPath(); g.arc(W * 0.78, 92, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = C.skyTop; g.globalAlpha = 0.9;
    g.beginPath(); g.arc(W * 0.78 + 9, 86, 20, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
    layers.sky = sky;
    layers.far = buildFar();
    layers.mid = buildMid();
  }

  function buildFar() {
    const L = makeLayer(820), g = L.g, r = rng(11), base = GROUND_Y;
    g.fillStyle = C.far;
    let x = 0;
    while (x < L.w) {
      const w = 30 + r() * 60, h = 40 + r() * 90;
      g.fillRect(x, base - h, w + 1, h);
      g.fillStyle = "rgba(255,173,66,0.35)";
      for (let wy = base - h + 8; wy < base - 8; wy += 12)
        for (let wx = x + 5; wx < x + w - 6; wx += 9) if (r() < 0.12) g.fillRect(wx, wy, 3, 4);
      g.fillStyle = C.far;
      x += w + 4 + r() * 10;
    }
    const sx = 520;   // the Spire
    g.beginPath(); g.moveTo(sx - 5, base); g.lineTo(sx, 70); g.lineTo(sx + 5, base); g.closePath(); g.fill();
    g.fillStyle = "rgba(244,239,230,0.85)"; g.fillRect(sx - 1, 70, 2, 30);
    g.fillStyle = C.far;   // Poolbeg chimneys
    for (const cx of [720, 748]) {
      g.fillRect(cx, base - 200, 12, 200);
      g.fillStyle = "rgba(255,90,90,0.5)"; g.fillRect(cx, base - 200, 12, 10); g.fillRect(cx, base - 150, 12, 8);
      g.fillStyle = "rgba(255,90,90,0.9)"; g.fillRect(cx + 5, base - 204, 2, 3);
      g.fillStyle = C.far;
    }
    return L;
  }

  function buildMid() {
    const L = makeLayer(1100), g = L.g, r = rng(23), base = GROUND_Y;
    const terrace = (x0, x1, h) => {
      g.fillStyle = C.mid;
      g.fillRect(x0, base - h, x1 - x0, h);
      for (let x = x0 + 10; x < x1 - 14; x += 34 + r() * 10) { g.fillRect(x, base - h - 14, 12, 14); g.fillRect(x - 1, base - h - 16, 14, 3); }
      for (let y = base - h + 14; y < base - 26; y += 26)
        for (let x = x0 + 8; x < x1 - 14; x += 18) {
          g.fillStyle = r() < 0.32 ? "rgba(255,173,66,0.85)" : "rgba(60,70,120,0.55)";
          g.fillRect(x, y, 7, 12);
        }
      g.fillStyle = "rgba(255,173,66,0.5)";
      for (let x = x0 + 20; x < x1 - 20; x += 70) { g.beginPath(); g.arc(x + 6, base - 20, 6, Math.PI, 0); g.fill(); }
    };
    terrace(0, 170, 120); terrace(410, 560, 104); terrace(900, 1100, 128);
    // Trinity Campanile
    const cx = 260, cb = base;
    g.fillStyle = C.mid;
    g.fillRect(cx - 32, cb - 78, 64, 78); g.fillRect(cx - 38, cb - 84, 76, 8);
    g.fillRect(cx - 24, cb - 150, 48, 66); g.fillRect(cx - 28, cb - 156, 56, 8);
    g.beginPath(); g.ellipse(cx, cb - 156, 22, 26, 0, Math.PI, 0); g.fill();
    g.fillRect(cx - 1.5, cb - 200, 3, 22);
    g.fillStyle = "rgba(255,173,66,0.75)";
    g.beginPath(); g.arc(cx, cb - 40, 13, Math.PI, 0); g.lineTo(cx + 13, cb); g.lineTo(cx - 13, cb); g.fill();
    g.fillRect(cx - 12, cb - 136, 8, 26); g.fillRect(cx + 4, cb - 136, 8, 26);
    g.fillStyle = C.mid; g.fillRect(180, base - 60, 46, 60); g.fillRect(294, base - 56, 70, 56);
    // Ha'penny Bridge
    const bx0 = 610, bx1 = 850, bTop = base - 46;
    const arcY = (t) => (1 - t) * (1 - t) * base + 2 * (1 - t) * t * (bTop - 22) + t * t * base;
    g.strokeStyle = "rgba(244,239,230,0.92)"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(bx0, base); g.quadraticCurveTo((bx0 + bx1) / 2, bTop - 22, bx1, base); g.stroke();
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(bx0 + 4, base - 6); g.quadraticCurveTo((bx0 + bx1) / 2, bTop - 6, bx1 - 4, base - 6); g.stroke();
    g.lineWidth = 1; g.strokeStyle = "rgba(244,239,230,0.45)";
    for (let i = 1; i < 16; i++) { const t = i / 16, x = bx0 + (bx1 - bx0) * t, y = arcY(t); g.beginPath(); g.moveTo(x, y + 3); g.lineTo(x, Math.min(base, y + 18)); g.stroke(); }
    for (const t of [0.22, 0.5, 0.78]) {
      const x = bx0 + (bx1 - bx0) * t, y = arcY(t);
      g.strokeStyle = "rgba(244,239,230,0.85)"; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 16); g.stroke();
      const rg = g.createRadialGradient(x, y - 18, 0, x, y - 18, 18);
      rg.addColorStop(0, "rgba(255,173,66,0.9)"); rg.addColorStop(1, "rgba(255,173,66,0)");
      g.fillStyle = rg; g.fillRect(x - 18, y - 36, 36, 36);
      g.fillStyle = "#ffd59a"; g.beginPath(); g.arc(x, y - 18, 2.6, 0, Math.PI * 2); g.fill();
    }
    return L;
  }

  function drawLayer(L, offset) {
    const w = L.w;
    let x = -(((offset % w) + w) % w);
    for (; x < W; x += w) ctx.drawImage(L.c, x, 0, w, H);
  }

  /* ------------------------------------------------------------ the hospital (where it starts) */
  let hospitalX = 0;
  function drawHospital(x) {
    const w = 190, h = 300, top = GROUND_Y - h;
    if (x > W + 10 || x + w < -40) return;
    ctx.fillStyle = "#26305a"; ctx.fillRect(x, top, w, h);
    ctx.fillStyle = "#1d2549"; ctx.fillRect(x + w - 26, top, 26, h);
    ctx.fillStyle = "#33407a"; ctx.fillRect(x - 4, top - 8, w + 8, 10);
    const r = rng(404);
    for (let y = top + 22; y < GROUND_Y - 70; y += 30)
      for (let wx = x + 14; wx < x + w - 30; wx += 26) {
        const lit = r();
        ctx.fillStyle = lit < 0.55 ? "rgba(255,190,110,0.9)" : lit < 0.75 ? "rgba(170,205,255,0.55)" : "rgba(60,70,120,0.7)";
        ctx.fillRect(wx, y, 14, 18);
      }
    // rooftop sign: the blue H
    const sx = x + 22, sy = top - 46;
    ctx.fillStyle = "#2a2f45"; ctx.fillRect(sx + 18, sy + 30, 4, 10);
    ctx.fillStyle = "rgba(80,150,255,0.25)"; roundRect(sx - 4, sy - 4, 48, 42, 8); ctx.fill();
    ctx.fillStyle = "#1f6fe0"; roundRect(sx, sy, 40, 34, 6); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "800 26px 'Hanken Grotesk', system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("H", sx + 20, sy + 18);
    // name board
    ctx.fillStyle = "#f4efe6"; roundRect(x + 74, top - 34, 106, 24, 4); ctx.fill();
    ctx.fillStyle = C.night; ctx.font = "800 11px 'Hanken Grotesk', system-ui, sans-serif";
    ctx.fillText("HOSPITAL", x + 127, top - 26.5);
    ctx.font = "600 7.5px 'Hanken Grotesk', system-ui, sans-serif"; ctx.fillStyle = "#b9650f";
    ctx.fillText("DUBLIN · 6 APR 2006", x + 127, top - 16.5);
    // entrance with canopy and light spill
    const ex = x + 60, ew = 70;
    const spill = ctx.createRadialGradient(ex + ew / 2, GROUND_Y, 4, ex + ew / 2, GROUND_Y, 90);
    spill.addColorStop(0, "rgba(255,200,120,0.5)"); spill.addColorStop(1, "rgba(255,200,120,0)");
    ctx.fillStyle = spill; ctx.fillRect(ex - 60, GROUND_Y - 90, ew + 120, 90);
    ctx.fillStyle = "rgba(255,214,150,0.95)"; ctx.fillRect(ex + 10, GROUND_Y - 46, ew - 20, 46);
    ctx.fillStyle = "#1a2040"; ctx.fillRect(ex + ew / 2 - 1, GROUND_Y - 46, 2, 46);
    ctx.fillStyle = "#3a4a8a"; ctx.fillRect(ex, GROUND_Y - 56, ew, 10);
    ctx.fillStyle = "#f4efe6"; ctx.font = "700 7px 'Hanken Grotesk', system-ui, sans-serif";
    ctx.fillText("MATERNITY", ex + ew / 2, GROUND_Y - 50.5);
  }

  /* ------------------------------------------------------------ player sprite */
  let sprite = null, photo = null;
  function buildSprite() {
    const px = Math.ceil(PLAYER_R * 2 * scale * dpr) + 4;
    const c = document.createElement("canvas");
    c.width = c.height = px;
    const g = c.getContext("2d");
    const k = px / (PLAYER_R * 2 + 4);
    g.setTransform(k, 0, 0, k, 0, 0);
    const cx = PLAYER_R + 2, cy = PLAYER_R + 2;
    g.save();
    g.beginPath(); g.arc(cx, cy, PLAYER_R, 0, Math.PI * 2); g.clip();
    if (photo) {
      const s = Math.min(photo.naturalWidth, photo.naturalHeight);
      g.drawImage(photo, (photo.naturalWidth - s) / 2, (photo.naturalHeight - s) / 2, s, s, cx - PLAYER_R, cy - PLAYER_R, PLAYER_R * 2, PLAYER_R * 2);
    } else {
      const rg = g.createRadialGradient(cx - 6, cy - 8, 2, cx, cy, PLAYER_R);
      rg.addColorStop(0, "#f6ecd6"); rg.addColorStop(1, "#d6b26e");
      g.fillStyle = rg; g.fillRect(0, 0, PLAYER_R * 2 + 4, PLAYER_R * 2 + 4);
      g.fillStyle = C.night;
      g.font = `italic 400 ${PLAYER_R * 1.45}px "Instrument Serif", Georgia, serif`;
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("B", cx - 0.5, cy + 2.5);
    }
    g.restore();
    g.lineWidth = 1.5; g.strokeStyle = C.ink;
    g.beginPath(); g.arc(cx, cy, PLAYER_R - 0.5, 0, Math.PI * 2); g.stroke();
    sprite = { c, size: PLAYER_R * 2 + 4 };
  }
  (function loadPhoto() {
    const img = new Image();
    img.onload = () => { photo = img; buildSprite(); };
    img.onerror = () => { /* keep the B fallback */ };
    img.src = "assets/billy.png";
  })();

  /* ------------------------------------------------------------ audio (muted by default) */
  let muted = PREVIEW ? true : store.get("flappyBilly.muted", true);
  let actx = null;
  function audio() {
    if (muted) return null;
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (actx.state === "suspended") actx.resume();
    return actx;
  }
  function tone(freq, dur, { type = "sine", vol = 0.08, slide = 0, delay = 0 } = {}) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + delay;
    const o = a.createOscillator(), gn = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn).connect(a.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  const sfx = {
    flap: () => tone(380, 0.09, { type: "triangle", vol: 0.06, slide: 260 }),
    score: () => { tone(880, 0.09, { vol: 0.07 }); tone(1320, 0.14, { vol: 0.06, delay: 0.07 }); },
    crash: () => { tone(180, 0.35, { type: "sawtooth", vol: 0.08, slide: -120 }); tone(70, 0.4, { type: "square", vol: 0.05, slide: -20 }); },
    finish: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { vol: 0.07, delay: i * 0.09 })); },
  };
  function setMuted(m) {
    muted = m; store.set("flappyBilly.muted", m);
    ui.mute.setAttribute("aria-pressed", String(m));
    ui.mute.setAttribute("aria-label", m ? "Turn sound on" : "Mute sound");
    if (!m) audio();
  }

  /* ------------------------------------------------------------ game state */
  let state = "ready";            // ready | playing | paused | over | ad | resume | finishing | finished
  let player = null, pillars = [], particles = [];
  let score = 0, spawned = 0, unlocked = 0, age = 0;
  let best = store.get("flappyBilly.best", 0) || 0;
  let worldX = 0, shakeT = 0, flash = 0, warm = 0, overAt = 0, bobT = 0, time = 0, finishT = 0;
  let flapAt = -10;
  let doorPillar = null, cardTimer = 0, previewHidden = false;

  const speedAt = (n) => Math.min(DIFF.speedMax, DIFF.speed0 + Math.floor(n / DIFF.every) * DIFF.speedStep);
  const gapAt = (n) => Math.max(DIFF.gapMin, DIFF.gap0 - Math.floor(n / DIFF.every) * DIFF.gapStep);

  function reset() {
    player = { x: playerX(), y: H * 0.45, vy: 0, rot: 0, p: 0, pv: 0, k: 1 };
    hospitalX = player.x - 150;
    pillars = []; particles = [];
    score = 0; spawned = 0; unlocked = 0; age = 0;
    shakeT = 0; flash = 0; warm = 0; finishT = 0; doorPillar = null;
    ui.card.classList.remove("show");
    updateHud(true);
  }

  /* ------------------------------------------------------------ pillars + signs */
  const SIGN_MAX_W = PILLAR_W + 34;
  function layoutSign(text) {
    const maxW = SIGN_MAX_W - 16;
    const words = String(text).split(/\s+/);
    const passes = [[18, 13.5, 2], [16, 12, 3], [12, 10, 3]];
    for (const [hi, lo, maxLines] of passes)
      for (let size = hi; size >= lo; size -= 0.5) {
        ctx.font = `400 ${size}px "Instrument Serif", Georgia, serif`;
        const lines = [];
        let line = "", ok = true;
        for (const w of words) {
          const test = line ? line + " " + w : w;
          if (ctx.measureText(test).width <= maxW) line = test;
          else {
            if (line) lines.push(line);
            line = w;
            if (ctx.measureText(w).width > maxW) { ok = false; break; }
          }
        }
        if (line) lines.push(line);
        if (ok && lines.length <= maxLines) {
          const textW = Math.max(...lines.map((l) => ctx.measureText(l).width));
          const lh = size * 1.02;
          return { size, lines, lh, w: Math.min(SIGN_MAX_W, Math.max(PILLAR_W - 6, textW + 18)), h: 10 + 11 + lines.length * lh + 8 };
        }
      }
    ctx.font = '400 9px "Instrument Serif", Georgia, serif';
    let t = String(text);
    while (t.length > 3 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
    return { size: 9, lines: [t + "…"], lh: 10, w: SIGN_MAX_W, h: 10 + 11 + 10 + 8 };
  }

  function spawnPillar(x) {
    const n = spawned++;
    const isDoor = n === N;
    const m = isDoor
      ? { sign: "Say hello", title: "Say hello", year: "Now", theme: "contact", age: N ? MILESTONES[N - 1].age : 0 }
      : MILESTONES[n];
    const gap = isDoor ? DIFF.doorGap : gapAt(n);
    const minC = H * 0.25 + gap / 2;                   // keep gaps clear of the top card
    const maxC = GROUND_Y - 56 - gap / 2;
    const c = n === 0 || isDoor ? (minC + maxC) / 2 : minC + Math.random() * (maxC - minC);
    const sign = layoutSign(m.sign || m.title);
    const top = c - gap / 2, bottom = c + gap / 2;
    const roomBelow = GROUND_Y - (bottom + 22);
    const below = !isDoor && (roomBelow >= sign.h + 8 || roomBelow > top - 22);
    const p = { x, top, bottom, n, m, theme: isDoor ? "contact" : m.theme || "school", sign, signBelow: below, passed: false, door: isDoor, seed: (Math.random() * 1e9) | 0 };
    pillars.push(p);
    if (isDoor) doorPillar = p;
  }

  const CAP_H = { school: 16, uni: 20, events: 14, business: 20, finance: 12, contact: 16 };

  function drawPillarBody(theme, x, y, w, h, seed) {
    if (h <= 0) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    if (theme === "uni") {
      ctx.fillStyle = "#8f887b"; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "rgba(40,36,30,0.45)"; ctx.lineWidth = 1;
      ctx.beginPath();
      const y0 = y - (y % 26);
      for (let yy = y0, row = 0; yy < y + h; yy += 26, row++) {
        ctx.moveTo(x, yy); ctx.lineTo(x + w, yy);
        for (let xx = x + (row % 2 ? 19 : 0); xx < x + w; xx += 38) { ctx.moveTo(xx, yy); ctx.lineTo(xx, yy + 26); }
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      for (let i = 1; i <= 3; i++) ctx.fillRect(x + (w * i) / 4 - 1, y, 2, h);
    } else if (theme === "events") {
      ctx.fillStyle = "#120e22"; ctx.fillRect(x, y, w, h);
      const flick = 0.85 + 0.15 * Math.sin(time * 23 + seed);
      for (const lx of [x + 11, x + w - 11]) {
        ctx.beginPath(); ctx.moveTo(lx, y); ctx.lineTo(lx, y + h);
        ctx.strokeStyle = `rgba(255,61,139,${0.22 * flick})`; ctx.lineWidth = 9; ctx.stroke();
        ctx.strokeStyle = `rgba(255,61,139,${flick})`; ctx.lineWidth = 2.6; ctx.stroke();
        ctx.strokeStyle = "rgba(255,220,235,0.7)"; ctx.lineWidth = 0.8; ctx.stroke();
      }
    } else if (theme === "business") {
      ctx.fillStyle = "#163a2e"; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "rgba(217,164,65,0.55)"; ctx.lineWidth = 1.2;
      const y0 = y - (y % 64);
      for (let yy = y0; yy < y + h; yy += 64) { ctx.strokeRect(x + 8, yy + 8, w / 2 - 12, 48); ctx.strokeRect(x + w / 2 + 4, yy + 8, w / 2 - 12, 48); }
    } else if (theme === "finance") {
      ctx.fillStyle = "#18304b"; ctx.fillRect(x, y, w, h);
      const r = rng(seed);
      const y0 = y - (y % 15);
      for (let yy = y0; yy < y + h; yy += 15)
        for (let c = 0; c < 4; c++) {
          ctx.fillStyle = r() < 0.16 ? "rgba(255,173,66,0.85)" : "rgba(110,160,205,0.28)";
          ctx.fillRect(x + 6 + c * ((w - 12) / 4), yy + 3, (w - 12) / 4 - 4, 9);
        }
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w * 0.4, y); ctx.lineTo(x + w * 0.6, y); ctx.lineTo(x + w * 0.2, y + h); ctx.fill();
    } else {
      // school + contact: Georgian red brick
      ctx.fillStyle = theme === "contact" ? "#8a3a2b" : "#7a3427"; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "rgba(30,10,8,0.55)"; ctx.lineWidth = 1;
      ctx.beginPath();
      const y0 = y - (y % 12);
      for (let yy = y0, row = 0; yy < y + h; yy += 12, row++) {
        ctx.moveTo(x, yy); ctx.lineTo(x + w, yy);
        for (let xx = x + (row % 2 ? 13 : 0); xx < x + w; xx += 26) { ctx.moveTo(xx, yy); ctx.lineTo(xx, yy + 12); }
      }
      ctx.stroke();
    }
    const sh = ctx.createLinearGradient(x, 0, x + w, 0);
    sh.addColorStop(0, "rgba(255,173,66,0.16)"); sh.addColorStop(0.5, "rgba(255,173,66,0)"); sh.addColorStop(1, "rgba(0,0,0,0.28)");
    ctx.fillStyle = sh; ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  function drawCap(theme, x, y, w, atTop) {
    const ch = CAP_H[theme] || 16;
    const ext = theme === "uni" ? 8 : 6;
    const cy = atTop ? y : y - ch;
    const cx = x - ext, cw = w + ext * 2;
    if (theme === "events") {
      ctx.fillStyle = "#1a1430"; ctx.fillRect(cx, cy, cw, ch);
      ctx.strokeStyle = "rgba(255,61,139,0.3)"; ctx.lineWidth = 6; ctx.strokeRect(cx + 2, cy + 2, cw - 4, ch - 4);
      ctx.strokeStyle = C.neon; ctx.lineWidth = 2; ctx.strokeRect(cx + 2, cy + 2, cw - 4, ch - 4);
    } else if (theme === "business") {
      ctx.fillStyle = "#0d100f"; ctx.fillRect(cx, cy, cw, ch);
      ctx.strokeStyle = "#d9a441"; ctx.lineWidth = 1.5; ctx.strokeRect(cx + 3, cy + 3, cw - 6, ch - 6);
    } else if (theme === "finance") {
      ctx.fillStyle = "#8a97a8"; ctx.fillRect(cx, cy, cw, ch);
      ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(cx, atTop ? cy + ch - 2 : cy, cw, 2);
    } else if (theme === "uni") {
      ctx.fillStyle = "#b9b2a3"; ctx.fillRect(cx, cy, cw, ch);
      ctx.fillStyle = "#8f887b";
      const dy = atTop ? cy + ch - 6 : cy + 2;
      for (let dx = cx + 3; dx < cx + cw - 4; dx += 8) ctx.fillRect(dx, dy, 4, 4);
    } else {
      ctx.fillStyle = "#cfc6b5"; ctx.fillRect(cx, cy, cw, ch);
      ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(cx, atTop ? cy + ch - 3 : cy, cw, 3);
    }
  }

  // The final obstacle: an open Georgian door glowing in the gap
  function drawDoor(p) {
    const x = p.x, w = PILLAR_W, top = p.top, bot = p.bottom, h = bot - top;
    const cx = x + w / 2, pulse = 0.75 + 0.25 * Math.sin(time * 3);
    const halo = ctx.createRadialGradient(cx, (top + bot) / 2, 10, cx, (top + bot) / 2, h * 0.9);
    halo.addColorStop(0, `rgba(255,190,100,${0.45 * pulse})`); halo.addColorStop(1, "rgba(255,190,100,0)");
    ctx.fillStyle = halo; ctx.fillRect(cx - h, top - h * 0.3, h * 2, h * 1.6);
    const inner = ctx.createLinearGradient(0, top, 0, bot);
    inner.addColorStop(0, "#fff1d6"); inner.addColorStop(1, "#ffb453");
    ctx.fillStyle = inner;
    const fan = (w - 16) / 2;
    ctx.beginPath();
    ctx.moveTo(x + 8, bot); ctx.lineTo(x + 8, top + fan + 4);
    ctx.arc(cx, top + fan + 4, fan, Math.PI, 0);
    ctx.lineTo(x + w - 8, bot); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(120,70,20,0.45)"; ctx.lineWidth = 1.2;
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI + (i / 6) * Math.PI;
      ctx.beginPath(); ctx.moveTo(cx, top + fan + 4); ctx.lineTo(cx + Math.cos(a) * fan, top + fan + 4 + Math.sin(a) * fan); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(x + 8, top + fan + 4); ctx.lineTo(x + w - 8, top + fan + 4); ctx.stroke();
    ctx.fillStyle = "#efe7d8";
    ctx.fillRect(x + 2, top, 6, h); ctx.fillRect(x + w - 8, top, 6, h);
    // the door itself, swung open (classic Dublin red)
    ctx.fillStyle = "#b8322a";
    ctx.beginPath();
    ctx.moveTo(x + w - 8, top + fan + 6); ctx.lineTo(x + w + 10, top + fan + 18);
    ctx.lineTo(x + w + 10, bot - 8); ctx.lineTo(x + w - 8, bot); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#d9a441"; ctx.beginPath(); ctx.arc(x + w + 5, (top + bot) / 2 + 10, 2, 0, Math.PI * 2); ctx.fill();
  }

  // Signs are enamel plaques: ivory stock, square corners, a gold inset hairline, serif title
  function drawSign(p) {
    const s = p.sign, events = p.theme === "events", contact = p.theme === "contact";
    const cx = p.x + PILLAR_W / 2;
    const capH = CAP_H[p.theme] || 16;
    const sy = p.signBelow ? p.bottom + capH + 10 : p.top - capH - 10 - s.h;
    const sx = cx - s.w / 2;
    // brass fixings
    ctx.fillStyle = "rgba(214,178,110,0.7)";
    ctx.fillRect(sx + 12, sy + (p.signBelow ? -10 : s.h), 1.5, 10);
    ctx.fillRect(sx + s.w - 13.5, sy + (p.signBelow ? -10 : s.h), 1.5, 10);
    if (contact) {
      const g = 0.22 + 0.12 * Math.sin(time * 3);
      ctx.fillStyle = `rgba(214,178,110,${g})`; ctx.fillRect(sx - 6, sy - 6, s.w + 12, s.h + 12);
    }
    ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(sx + 2, sy + 3, s.w, s.h);           // soft drop
    ctx.fillStyle = events ? "#14101f" : contact ? C.orange : "#f3ede1";
    ctx.fillRect(sx, sy, s.w, s.h);
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = events ? C.neon : contact ? "rgba(10,14,31,0.55)" : "rgba(176,140,74,0.9)";
    ctx.strokeRect(sx + 3, sy + 3, s.w - 6, s.h - 6);
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    const hasLS = "letterSpacing" in ctx;
    if (hasLS) ctx.letterSpacing = "1.4px";
    ctx.font = '700 6.5px "Hanken Grotesk", system-ui, sans-serif';
    ctx.fillStyle = events ? "rgba(243,237,225,0.75)" : contact ? C.night : "#8a2a1c";
    ctx.fillText(contact ? "THE FINAL DOOR" : `${p.m.year} · AGE ${p.m.age}`, cx, sy + 8);
    if (hasLS) ctx.letterSpacing = "0px";
    ctx.font = `400 ${s.size}px "Instrument Serif", Georgia, serif`;
    ctx.fillStyle = events ? C.neon : C.night;
    s.lines.forEach((l, i) => ctx.fillText(l, cx, sy + 19 + i * s.lh));
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* ------------------------------------------------------------ particles */
  function burst(x, y, n, colors, spread = 170) {
    if (reducedMotion) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * spread;
      particles.push({ x, y, vx: Math.cos(a) * v - 60, vy: Math.sin(a) * v, life: 0, max: 0.45 + Math.random() * 0.35, s: 2 + Math.random() * 3, c: colors[i % colors.length] });
    }
  }

  /* ------------------------------------------------------------ actions */
  function flap() {
    player.vy = -FLAP_V;
    player.p = 0.24; player.pv = 0;
    flapAt = time;
    sfx.flap();
  }

  function hideScreens() { ui.start.hidden = ui.over.hidden = ui.paused.hidden = ui.finish.hidden = ui.ad.hidden = true; }

  function start() {
    reset();
    state = "playing";
    hideScreens();
    spawnPillar(Math.min(W + 60, player.x + 560));
    burst(player.x, player.y, 18, [C.ink, "#9fc4ff", C.orange]);   // out of the hospital
    flap();
  }

  function setPaused(p) {
    if (p && state === "playing") { state = "paused"; ui.paused.hidden = false; ui.resume.focus({ preventScroll: true }); }
    else if (!p && state === "paused") { state = "playing"; ui.paused.hidden = true; last = performance.now(); canvas.focus({ preventScroll: true }); }
  }

  function saveProgress() {
    if (score > best) { best = score; store.set("flappyBilly.best", best); }
  }

  function gameOver() {
    if (state !== "playing") return;
    state = "over";
    overAt = performance.now();
    shakeT = reducedMotion ? 0 : 0.4;
    flash = 1;
    sfx.crash();
    saveProgress();
    updateHud(true);
    if (PREVIEW) { setTimeout(() => { if (state === "over") start(); }, 1300); return; }
    setTimeout(showOver, 650);
  }

  function finishRun() {
    state = "finishing";
    finishT = 0;
    score++;
    unlocked = N;
    saveProgress();
    store.set("flappyBilly.finished", true);
    updateHud(true);
    ui.card.classList.remove("show");
    sfx.finish();
    burst(player.x, player.y, 40, [C.orange, C.ink, C.neon], 240);
  }

  function showOver() {
    ui.final.textContent = score;
    ui.best.textContent = best;
    ui.reached.textContent = `${unlocked} / ${N}`;
    ui.overAge.textContent = age;
    ui.contAge.textContent = age;
    ui.list.innerHTML = MILESTONES.map((m, i) => {
      const open = i < unlocked;
      return `<li class="${open ? "" : "locked"}">
        <span class="y">${esc(m.year)}</span>
        <span><span class="t">${esc(m.title)}</span>${open ? `<span class="d">Age ${m.age} · ${esc(m.description)}</span>` : ""}</span>
      </li>`;
    }).join("");
    ui.over.hidden = false;
    ui.restart.focus({ preventScroll: true });
  }

  const ICONS = {
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3V5Zm2 2v.5l7 5 7-5V7H5Zm14 3-7 5-7-5v7h14v-7Z"/></svg>',
    in: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm7 0h3.8v1.6h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.65 4.77 6.1V21h-4v-4.9c0-1.17-.02-2.68-1.63-2.68-1.64 0-1.89 1.28-1.89 2.6V21h-4V9.75Z"/></svg>',
    ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm0 2a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H7Zm5 3.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Zm0 2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM17.3 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6h-2V7.4l-7.3 7.3-1.4-1.4L16.6 6H14V4ZM5 6h6v2H6v10h10v-5h2v7H4V6h1Z"/></svg>',
  };

  function showFinish() {
    state = "finished";
    if (PREVIEW) { setTimeout(() => { if (state === "finished") start(); }, 1200); return; }
    ui.finishAge.textContent = age;
    ui.finishCount.textContent = N;
    const rows = [];
    if (CONTACT.email) rows.push(`<a href="mailto:${esc(CONTACT.email)}" target="_top">${ICONS.mail}<span>Email me<small>${esc(CONTACT.email)}</small></span></a>`);
    if (CONTACT.linkedin) rows.push(`<a href="${esc(CONTACT.linkedin)}" target="_blank" rel="noopener">${ICONS.in}<span>LinkedIn<small>Connect with me</small></span></a>`);
    if (CONTACT.instagram) rows.push(`<a href="${esc(CONTACT.instagram)}" target="_blank" rel="noopener">${ICONS.ig}<span>Instagram<small>Follow along</small></span></a>`);
    if (CONTACT.otto) rows.push(`<a href="${esc(CONTACT.otto)}" target="_blank" rel="noopener">${ICONS.link}<span>Otto<small>What I'm building</small></span></a>`);
    if (!rows.length) rows.push(`<a href="../#now" target="_top">${ICONS.link}<span>Contact details<small>On my site</small></span></a>`);
    ui.contact.innerHTML = rows.join("");
    ui.finish.hidden = false;
    const firstLink = ui.contact.querySelector("a");
    if (firstLink) firstLink.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------ "ad break": read the CV, then carry on */
  const AD_SECONDS = 10;
  let adLeft = 0, adTimer = 0;
  function openAd() {
    if (state !== "over") return;
    state = "ad";
    ui.over.hidden = true;
    ui.ad.hidden = false;
    ui.ad.querySelector(".cv").scrollTop = 0;
    adLeft = AD_SECONDS;
    tickAd();
    clearInterval(adTimer);
    adTimer = setInterval(() => {
      if (document.hidden) return;            // the clock only runs while the CV is actually on screen
      adLeft = Math.max(0, adLeft - 0.1);
      tickAd();
      if (adLeft <= 0) clearInterval(adTimer);
    }, 100);
    ui.ad.querySelector(".cv").focus({ preventScroll: true });
  }
  function tickAd() {
    const s = Math.ceil(adLeft - 1e-6);
    ui.adCount.textContent = s;
    ui.adBar.style.width = `${(1 - adLeft / AD_SECONDS) * 100}%`;
    const ready = adLeft <= 0;
    ui.adGo.disabled = !ready;
    ui.adGo.textContent = ready ? `Continue from age ${age}` : `Continue in ${s}s`;
  }
  function closeAd() {
    clearInterval(adTimer);
    ui.ad.hidden = true;
    state = "over";
    showOver();
  }
  // Put Billy back just before the obstacle that got him, with a moment to breathe
  function resumeRun() {
    if (state !== "ad" || adLeft > 0) return;
    clearInterval(adTimer);
    ui.ad.hidden = true;
    pillars = pillars.filter((p) => !p.passed);
    const next = pillars[0];
    if (next) {
      const shift = player.x + 230 - next.x;
      if (shift > 0) for (const p of pillars) p.x += shift;
    }
    player.y = next ? (next.top + next.bottom) / 2 : H * 0.45;
    player.vy = 0; player.rot = 0; player.p = 0; player.pv = 0; player.k = 1;
    particles = []; shakeT = 0; flash = 0;
    bobT = 0; resumeY = player.y;
    state = "resume";
    canvas.focus({ preventScroll: true });
  }
  let resumeY = 0;

  function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  function showCard(p) {
    const m = p.m;
    ui.card.dataset.theme = p.theme;
    ui.cardMeta.textContent = `${m.year} · Age ${m.age} · ${unlocked} / ${N}`;
    ui.cardTitle.textContent = m.title;
    ui.cardLine.textContent = m.description || "";
    ui.card.classList.add("show");
    clearTimeout(cardTimer);
    cardTimer = setTimeout(() => ui.card.classList.remove("show"), 2500);
  }

  let hudCache = "", lastAgeShown = -1;
  function updateHud(force) {
    const key = `${score}|${best}|${unlocked}|${age}`;
    if (key === hudCache && !force) return;
    hudCache = key;
    ui.score.textContent = score;
    ui.bestHud.textContent = best;
    ui.unlocked.textContent = `${unlocked} / ${N}`;
    ui.age.textContent = age;
    if (age !== lastAgeShown) {
      if (lastAgeShown >= 0 && age > lastAgeShown && !reducedMotion) { ui.ageWrap.classList.remove("bump"); void ui.ageWrap.offsetWidth; ui.ageWrap.classList.add("bump"); }
      lastAgeShown = age;
    }
  }

  /* ------------------------------------------------------------ autopilot */
  function autopilot() {
    const next = pillars.find((p) => p.x + PILLAR_W > player.x - HIT_R);
    const target = next ? (next.top + next.bottom) / 2 + 14 : H * 0.45;
    if (player.y > target && player.vy > -60) flap();
  }

  /* ------------------------------------------------------------ update */
  function update(dt) {
    time += dt;
    if (AUTO) autopilot();
    const v = speedAt(score);
    worldX += v * dt;
    hospitalX -= v * dt;

    player.vy = Math.min(MAX_FALL, player.vy + GRAVITY * dt);
    player.y += player.vy * dt;
    if (player.y < PLAYER_R) { player.y = PLAYER_R; player.vy = Math.max(0, player.vy); }
    const target = player.vy < 0 ? -0.42 : -0.42 + Math.min(1, player.vy / MAX_FALL) * 1.95;
    player.rot += (target - player.rot) * Math.min(1, dt * (player.vy < 0 ? 18 : 6));
    stepSpring(dt);

    for (const p of pillars) p.x -= v * dt;
    if (pillars.length && pillars[0].x < -PILLAR_W - 60) pillars.shift();
    const lastP = pillars[pillars.length - 1];
    if (spawned <= N && (!lastP || lastP.x < W + 40 - SPACING)) spawnPillar((lastP ? lastP.x : W) + SPACING);

    for (const p of pillars) {
      if (hitsPillar(p)) { gameOver(); return; }
      if (p.door) {
        if (!p.passed && player.x >= p.x + PILLAR_W * 0.5) { p.passed = true; finishRun(); return; }
        continue;
      }
      if (!p.passed && p.x + PILLAR_W < player.x - HIT_R) {
        p.passed = true;
        score++;
        unlocked = Math.min(N, unlocked + 1);
        age = p.m.age;
        updateHud();
        showCard(p);
        sfx.score();
        burst(player.x, player.y, 16, [C.orange, C.ink, "#ecd39f"]);
      }
    }
    if (player.y + HIT_R >= GROUND_Y) { player.y = GROUND_Y - HIT_R; gameOver(); }
  }

  function stepSpring(dt) {
    const k = 520, c = 16;
    player.pv += (-k * player.p - c * player.pv) * dt;
    player.p += player.pv * dt;
  }

  function circleRect(cx, cy, r, x, y, w, h) {
    const nx = Math.max(x, Math.min(cx, x + w)), ny = Math.max(y, Math.min(cy, y + h));
    const dx = cx - nx, dy = cy - ny;
    return dx * dx + dy * dy < r * r;
  }
  function hitsPillar(p) {
    if (p.x > player.x + HIT_R + 10 || p.x + PILLAR_W < player.x - HIT_R - 10) return false;
    return circleRect(player.x, player.y, HIT_R, p.x, -100, PILLAR_W, p.top + 100) ||
           circleRect(player.x, player.y, HIT_R, p.x, p.bottom, PILLAR_W, GROUND_Y - p.bottom + 10);
  }

  function updateFx(dt) {
    for (const q of particles) { q.life += dt; q.vy += 300 * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
    particles = particles.filter((q) => q.life < q.max);
    if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
    if (flash > 0) flash = Math.max(0, flash - dt * 3);
  }

  /* ------------------------------------------------------------ render */
  function render() {
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    let ox = 0, oy = 0;
    if (shakeT > 0) { const a = 9 * (shakeT / 0.4); ox = (Math.random() - 0.5) * a; oy = (Math.random() - 0.5) * a; }
    ctx.translate(ox, oy);

    if (layers.sky) ctx.drawImage(layers.sky.c, -12, -12, layers.sky.w, H + 24);
    if (layers.far) drawLayer(layers.far, worldX * 0.12);
    if (layers.mid) drawLayer(layers.mid, worldX * 0.35);

    drawHospital(hospitalX);

    for (const p of pillars) {
      if (p.x > W + 30 || p.x < -PILLAR_W - 60) continue;
      if (p.door) drawDoor(p);
      drawPillarBody(p.theme, p.x, -20, PILLAR_W, p.top + 20, p.seed);
      drawCap(p.theme, p.x, p.top, PILLAR_W, false);
      drawPillarBody(p.theme, p.x, p.bottom, PILLAR_W, GROUND_Y - p.bottom + 6, p.seed + 1);
      drawCap(p.theme, p.x, p.bottom, PILLAR_W, true);
      drawSign(p);
    }

    drawGround();

    for (const q of particles) {
      ctx.globalAlpha = 1 - q.life / q.max;
      ctx.fillStyle = q.c; ctx.fillRect(q.x - q.s / 2, q.y - q.s / 2, q.s, q.s);
    }
    ctx.globalAlpha = 1;

    drawPlayer();

    if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 0.35})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
    if (warm > 0) { ctx.fillStyle = `rgba(255,190,110,${warm * 0.55})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
  }

  function drawResumeHint() {
    const a = 0.65 + 0.35 * Math.sin(time * 4);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = 'italic 400 20px "Instrument Serif", Georgia, serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const y = Math.min(GROUND_Y - 40, player.y + 64);
    ctx.fillStyle = "rgba(6,9,24,0.6)"; roundRect(player.x + 40 - 92, y - 17, 184, 34, 17); ctx.fill();
    ctx.fillStyle = C.ink; ctx.fillText(`Age ${age} · tap to fly`, player.x + 40, y + 1);
    ctx.restore();
  }

  function drawGround() {
    ctx.fillStyle = C.quay; ctx.fillRect(-20, GROUND_Y, W + 40, 12);
    ctx.fillStyle = C.quayTop; ctx.fillRect(-20, GROUND_Y, W + 40, 2.5);
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 1;
    ctx.beginPath();
    const off = worldX % 34;
    for (let x = -off; x < W + 34; x += 34) { ctx.moveTo(x, GROUND_Y + 3); ctx.lineTo(x, GROUND_Y + 12); }
    ctx.stroke();
    const wg = ctx.createLinearGradient(0, GROUND_Y + 12, 0, H);
    wg.addColorStop(0, C.water1); wg.addColorStop(1, C.water2);
    ctx.fillStyle = wg; ctx.fillRect(-20, GROUND_Y + 12, W + 40, GROUND - 12 + 20);
    const R = rng(99);
    for (let i = 0; i < 26; i++) {
      const baseX = R() * 900, row = R(), len = 10 + R() * 26, neon = R() < 0.18;
      const x = ((baseX - worldX * (0.55 + row * 0.4)) % 900 + 900) % 900;
      const y = GROUND_Y + 18 + row * (GROUND - 24);
      const wob = Math.sin(time * 2 + i) * 3;
      ctx.fillStyle = neon ? "rgba(255,61,139,0.45)" : "rgba(255,173,66,0.42)";
      for (let k = x - 900; k < W; k += 900) ctx.fillRect(k + wob, y, len * (1 - row * 0.4), 1.6);
    }
  }

  /* The player: an original little bird in the site's palette (champagne body,
     ivory belly, oxblood beak, a "B" on the chest). If assets/billy.png exists,
     the face is set into the body instead. Wings beat hard after each flap,
     flutter while hovering, and fold up into a glide when falling. */
  function wingAngle() {
    if (state === "over" || state === "ad") return 0.6;
    const since = time - flapAt;
    if (since >= 0 && since < 0.34) return Math.sin(since * 46) * 0.95;
    if (state === "ready" || state === "resume" || state === "finishing") return Math.sin(time * 15) * 0.75;
    return player.vy > 160 ? -0.6 : Math.sin(time * 18) * 0.35;
  }

  function drawPlayer() {
    if (player.k <= 0.01) return;
    const R = PLAYER_R;
    const sx = (1 + player.p) * player.k, sy = (1 - player.p) * player.k;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.rot);
    ctx.scale(sx, sy);

    // soft halo
    ctx.fillStyle = "rgba(214,178,110,0.15)";
    ctx.beginPath(); ctx.arc(0, 0, R + 7, 0, Math.PI * 2); ctx.fill();

    // tail feathers
    ctx.fillStyle = "#b08c4a";
    for (const [a, l] of [[-0.35, 13], [0, 15], [0.35, 12]]) {
      ctx.save(); ctx.translate(-R + 3, 1); ctx.rotate(Math.PI + a);
      ctx.beginPath(); ctx.ellipse(l / 2, 0, l / 2, 3.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // body
    if (photo && sprite) {
      ctx.drawImage(sprite.c, -sprite.size / 2, -sprite.size / 2, sprite.size, sprite.size);
    } else {
      const body = ctx.createRadialGradient(-6, -8, 2, 0, 0, R);
      body.addColorStop(0, "#f6ecd6"); body.addColorStop(0.65, "#e2c48a"); body.addColorStop(1, "#c9a462");
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
      // ivory belly
      ctx.fillStyle = "rgba(250,245,234,0.92)";
      ctx.beginPath(); ctx.ellipse(4, 8, 13, 9.5, -0.2, 0, Math.PI * 2); ctx.fill();
      // monogram
      ctx.fillStyle = "#8a2a1c";
      ctx.font = 'italic 400 13px "Instrument Serif", Georgia, serif';
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("B", 4.5, 9.5);
      ctx.strokeStyle = "rgba(10,14,31,0.35)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(0, 0, R - 0.5, 0, Math.PI * 2); ctx.stroke();
      // eye
      ctx.fillStyle = "#fffaf0";
      ctx.beginPath(); ctx.arc(9, -7, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(10,14,31,0.4)"; ctx.stroke();
      ctx.fillStyle = C.night;
      ctx.beginPath(); ctx.arc(10.8, -6.6, 2.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(11.8, -7.8, 1, 0, Math.PI * 2); ctx.fill();
    }

    // beak
    ctx.fillStyle = "#8a2a1c";
    ctx.beginPath(); ctx.moveTo(R - 5, -3); ctx.lineTo(R + 9, 1.5); ctx.lineTo(R - 5, 5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(10,14,31,0.45)"; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(R - 4, 1.2); ctx.lineTo(R + 7, 1.6); ctx.stroke();

    // wing, hinged at the shoulder
    ctx.save();
    ctx.translate(-2, 0);
    ctx.rotate(wingAngle());
    const wg = ctx.createLinearGradient(-18, 0, 4, 0);
    wg.addColorStop(0, "#9c7a3c"); wg.addColorStop(1, "#d6b26e");
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.ellipse(-9, 3, 12, 7, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(10,14,31,0.35)"; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.strokeStyle = "rgba(250,245,234,0.55)";
    ctx.beginPath(); ctx.moveTo(-17, 3); ctx.lineTo(-4, 1); ctx.moveTo(-16, 6); ctx.lineTo(-5, 5); ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  /* ------------------------------------------------------------ loop */
  let last = performance.now();
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.1) dt = 0.1;
    if (dt < 0) dt = 0;

    if (previewHidden) { requestAnimationFrame(frame); return; }

    if (state === "playing") {
      const steps = Math.max(1, Math.ceil(dt / MAX_STEP));
      const h = dt / steps;
      for (let i = 0; i < steps && state === "playing"; i++) update(h);
      updateFx(dt);
      render();
    } else if (state === "ready") {
      time += dt; bobT += dt;
      player.y = H * 0.45 + Math.sin(bobT * 3) * 12;
      player.rot = Math.sin(bobT * 3 + 1) * 0.08;
      render();
    } else if (state === "resume") {
      time += dt; bobT += dt;
      player.y = resumeY + Math.sin(bobT * 3) * 8;
      player.rot = Math.sin(bobT * 3 + 1) * 0.08;
      render();
      drawResumeHint();
    } else if (state === "over" || state === "ad") {
      time += dt;
      if (player.y + HIT_R < GROUND_Y + 30) { player.vy = Math.min(MAX_FALL, player.vy + GRAVITY * dt); player.y += player.vy * dt; player.rot = Math.min(1.6, player.rot + dt * 6); }
      updateFx(dt);
      render();
    } else if (state === "finishing") {
      // glide into the doorway and shrink into the light; the world keeps drifting
      time += dt; finishT += dt;
      const d = doorPillar;
      if (d) {
        const drift = 60 * dt;
        for (const p of pillars) p.x -= drift;
        worldX += drift;
        const tx = d.x + PILLAR_W / 2, ty = (d.top + d.bottom) / 2;
        player.x += (tx - player.x) * Math.min(1, dt * 5);
        player.y += (ty - player.y) * Math.min(1, dt * 5);
      }
      player.rot += (0 - player.rot) * Math.min(1, dt * 8);
      player.k = Math.max(0, 1 - finishT / 0.8);
      warm = Math.min(1, finishT / 1.0);
      updateFx(dt);
      render();
      if (finishT > 1.05) showFinish();
    } else if (state === "finished") {
      time += dt;
      updateFx(dt);
      render();
    }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------ input */
  function primary() {
    if (PREVIEW) return;
    if (state === "ready") start();
    else if (state === "playing") flap();
    else if (state === "paused") setPaused(false);
    else if (state === "resume") { state = "playing"; last = performance.now(); flap(); }
    else if (state === "over" && performance.now() - overAt > 900 && !ui.over.hidden) start();
  }

  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, a, .fb__panel")) return;
    if (e.button !== undefined && e.button > 0) return;
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    if (state === "over" || state === "finished" || state === "finishing") return;
    primary();
  });

  window.addEventListener("keydown", (e) => {
    if (PREVIEW) return;
    const k = e.key;
    const onControl = e.target.closest && e.target.closest("button, a");
    if (k === " " || k === "Spacebar" || k === "ArrowUp" || e.code === "Space") {
      if (onControl && state !== "playing") return;
      e.preventDefault();
      if (!e.repeat && state !== "finished" && state !== "finishing") primary();
    } else if (k === "p" || k === "P" || k === "Escape") {
      if (state === "playing" || state === "paused") { e.preventDefault(); setPaused(state === "playing"); }
    } else if (k === "m" || k === "M") {
      setMuted(!muted);
    } else if (k === "Enter" && state === "over" && performance.now() - overAt > 900 && !onControl) {
      e.preventDefault(); start();
    } else if (k === "ArrowDown" || k === "PageDown" || k === "PageUp") {
      if (state === "playing") e.preventDefault();
    }
  }, { passive: false });

  stage.addEventListener("touchmove", (e) => { if (!e.target.closest(".fb__list, .fb__panel")) e.preventDefault(); }, { passive: false });

  ui.mute.addEventListener("click", () => setMuted(!muted));
  ui.pause.addEventListener("click", () => { if (state === "playing") setPaused(true); else if (state === "paused") setPaused(false); });
  ui.resume.addEventListener("click", () => setPaused(false));
  ui.restart.addEventListener("click", () => start());
  ui.again.addEventListener("click", () => start());
  ui.cont.addEventListener("click", openAd);
  ui.adGo.addEventListener("click", resumeRun);
  ui.adQuit.addEventListener("click", closeAd);
  ui.shares.forEach((btn) => btn.addEventListener("click", async () => {
    const url = /^https?:/.test(location.href) ? ` ${location.origin}${location.pathname}` : "";
    const text = state === "finished"
      ? `I flew all the way through Billy's life on Flappy Billy: score ${score}, all ${N} milestones unlocked.${url}`
      : `I got ${score} on Flappy Billy and made it to age ${age} of Billy's life.${url}`;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select(); ok = document.execCommand("copy"); ta.remove();
      } catch (e2) { ok = false; }
    }
    btn.textContent = ok ? "Copied!" : "Copy failed";
    setTimeout(() => (btn.textContent = "Share score"), 2000);
  }));

  if (!PREVIEW) {
    document.addEventListener("visibilitychange", () => { if (document.hidden) setPaused(true); });
    window.addEventListener("blur", () => setPaused(true));
  }
  // The main site tells the preview when it's on/off screen, so it doesn't burn battery
  window.addEventListener("message", (e) => {
    if (!PREVIEW || !e.data || typeof e.data !== "object") return;
    if (e.data.flappy === "hide") previewHidden = true;
    if (e.data.flappy === "show") { previewHidden = false; last = performance.now(); }
  });

  /* ------------------------------------------------------------ boot */
  setMuted(muted);
  reset();
  resize();
  new ResizeObserver(resize).observe(stage);
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load('400 15px "Instrument Serif"'), document.fonts.load('italic 400 15px "Instrument Serif"'), document.fonts.load('700 7px "Hanken Grotesk"')]).then(() => { for (const p of pillars) p.sign = layoutSign(p.m.sign || p.m.title); buildSprite(); }).catch(() => {});
  }
  requestAnimationFrame((t) => { last = t; requestAnimationFrame(frame); });
  if (AUTO) setTimeout(() => { if (state === "ready") start(); }, PREVIEW ? 900 : 600);
})();

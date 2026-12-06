/* Pouki le petit dragon arc-en-ciel : moteur du jeu (Canvas 2D, JS pur). */
(function () {
  "use strict";

  const W = 960, H = 540, T = 45;            // taille logique de l'écran et d'une tuile
  const STEP = 1 / 120;                      // pas fixe de la physique
  const RAINBOW = ["#ff4d6d", "#ff9f1c", "#ffd60a", "#4cd964", "#3fa9ff", "#a66bff"];
  const MAX_HEARTS = 5;

  // Réglages de Pouki (difficulté douce)
  const RUN = 330, ACC_G = 2600, ACC_A = 1800, FRICTION = 3200;
  const GRAV = 2100, MAX_FALL = 900, JUMP_V = 760, JUMP2_V = 690;
  const DASH_V = 720, DASH_T = 0.2, SPRING_V = 1180, STOMP_V = 640;

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const A = window.PoukiAudio, I = window.PoukiInput;
  const TM = window.PoukiTime || { tick() { return false; }, expired() { return false; }, remaining() { return Infinity; }, fraction() { return 1; }, limited() { return false; }, isOpen() { return false; } };
  const WORLDS = window.POUKI_WORLDS, CHUNKS = window.POUKI_CHUNKS, THEMES = window.POUKI_THEMES;
  let TH = THEMES.prairie;                   // thème du monde en cours

  /* ---------- Sauvegarde automatique (dans le navigateur) ---------- */
  const SAVE_KEY = "pouki.sauvegarde.v1";
  const NEW_SAVE = () => ({ debloque: 0, finis: WORLDS.map(() => false), monde: 0, niveau: 0, cp: -1 });
  function loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (_) { return {}; } }
  function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) {} }
  const save = Object.assign(NEW_SAVE(), loadSave());
  function post(msg) { try { if (window.parent && window.parent !== window) window.parent.postMessage(msg, "*"); } catch (_) {} }

  /* ---------- Mise à l'échelle ---------- */
  let baseTransform = [1, 0, 0, 1, 0, 0];
  function resize() {
    const top = parseFloat(getComputedStyle(document.body).paddingTop) || 0;
    const vw = window.innerWidth, vh = window.innerHeight - top;
    const s = Math.min(vw / W, vh / H);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = Math.floor(W * s) + "px";
    canvas.style.height = Math.floor(H * s) + "px";
    canvas.width = Math.round(W * s * dpr);
    canvas.height = Math.round(H * s * dpr);
    baseTransform = [canvas.width / W, 0, 0, canvas.height / H, 0, 0];
    // Paysage avec bandes sur les côtés : le dash monte au-dessus du saut, hors de la zone de jeu
    const jb = document.querySelector("#touch [data-btn=jump]");
    const bw = jb ? jb.getBoundingClientRect().width || parseFloat(getComputedStyle(jb).width) : 60;
    document.body.classList.toggle("bars", (vw - W * s) / 2 >= bw + 16);
  }
  window.addEventListener("resize", resize);
  resize();

  /* ---------- Couleurs : le monde gris se recolore ---------- */
  let PASS_T = 1;                 // 1 = couleurs vives, 0 = gris
  const colCache = new Map();
  function C(hex) {
    if (PASS_T >= 0.999) return hex;
    const k = hex + (PASS_T * 50 | 0);
    let v = colCache.get(k);
    if (!v) {
      const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
      const l = (r * 0.3 + g * 0.59 + b * 0.11) * 0.8 + 35;
      const t = (PASS_T * 50 | 0) / 50;
      v = "rgb(" + Math.round(l + (r - l) * t) + "," + Math.round(l + (g - l) * t) + "," + Math.round(l + (b - l) * t) + ")";
      colCache.set(k, v);
    }
    return v;
  }

  /* ---------- Outils ---------- */
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const hash = n => { n = (n * 374761393) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  function circle(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function ellipse(x, y, rx, ry, c, rot) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); ctx.fill(); }
  function rrect(x, y, w, h, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill(); }
  function heartPath(x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x, y, x - s * 0.5, y - s * 0.05, x - s * 0.5, y + s * 0.3);
    ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x - s * 0.1, y + s * 0.75, x, y + s * 0.95);
    ctx.bezierCurveTo(x + s * 0.1, y + s * 0.75, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
    ctx.bezierCurveTo(x + s * 0.5, y - s * 0.05, x, y, x, y + s * 0.35);
    ctx.closePath();
  }
  function gemShape(x, y, s, c) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.75, y - s * 0.2); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.75, y - s * 0.2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.3, y - s * 0.2); ctx.lineTo(x, y + s * 0.2); ctx.lineTo(x - s * 0.3, y - s * 0.2); ctx.closePath(); ctx.fill();
  }
  function star(x, y, r, c) {
    ctx.fillStyle = c; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  }

  /* ---------- Construction d'un niveau à partir des données ---------- */
  function buildLevel(wi, li) {
    const world = WORLDS[wi], rows = 12, lines = new Array(rows).fill("");
    for (const name of world.niveaux[li]) {
      const ch = CHUNKS[name];
      const w = Math.max.apply(null, ch.map(r => r.length));
      for (let r = 0; r < rows; r++) lines[r] += (ch[r] || "").padEnd(w, " ");
    }
    const cols = lines[0].length;
    const L = {
      cols, rows, w: cols * T, h: rows * T, tiles: new Uint8Array(cols * rows),
      gems: [], enemies: [], springs: [], plats: [], checkpoints: [], hearts: [],
      start: { x: 100, y: 300 }, bossX: null, goal: null, boss: world.boss, theme: THEMES[world.theme] || THEMES.prairie
    };
    let gi = 0;
    for (let ty = 0; ty < rows; ty++) for (let tx = 0; tx < cols; tx++) {
      const ch = lines[ty][tx], x = tx * T, y = ty * T;
      switch (ch) {
        case "#": L.tiles[ty * cols + tx] = 1; break;
        case "-": L.tiles[ty * cols + tx] = 2; break;
        case "o": L.gems.push({ x: x + T / 2, y: y + T / 2, c: RAINBOW[gi++ % 6], got: false, ph: rand(0, 6) }); break;
        case "h": L.hearts.push({ x: x + T / 2, y: y + T / 2, got: false }); break;
        case "e": L.enemies.push({ type: "walk", x: x + 4, y: y + T - 34, w: 38, h: 34, vx: -60, alive: true, ph: rand(0, 6) }); break;
        case "f": L.enemies.push({ type: "fly", x0: x, y0: y, x: x, y: y, w: 44, h: 32, alive: true, ph: rand(0, 6) }); break;
        case "^": L.springs.push({ x: x + 3, y: y + T - 24, w: T - 6, h: 24, anim: 0 }); break;
        case "m": L.plats.push({ axis: "x", cx: x + T / 2, cy: y + T / 2, amp: 135, w: 135, h: 22, x: 0, y: 0, dx: 0, dy: 0, ph: hash(tx) * 6 }); break;
        case "v": L.plats.push({ axis: "y", cx: x + T / 2, cy: y + T / 2, amp: 110, w: 120, h: 22, x: 0, y: 0, dx: 0, dy: 0, ph: 0 }); break;
        case "c": L.checkpoints.push({ x: x + 6, y: y + T, on: false, bloom: 0 }); break;
        case "P": L.start = { x: x + 8, y: y + T - 38 }; break;
        case "B": L.bossX = x; break;
        case "g": L.goal = { x: x, y: y + T, w: T * 2, h: T * 3 }; break;
      }
    }
    L.totalGems = L.gems.length;
    for (const p of L.plats) placePlat(p, 0);
    return L;
  }
  function placePlat(p, t) {
    const o = Math.sin(t * 1.4 + p.ph) * p.amp;
    const nx = p.cx - p.w / 2 + (p.axis === "x" ? o : 0);
    const ny = p.cy - p.h / 2 + (p.axis === "y" ? o : 0);
    p.dx = nx - p.x; p.dy = ny - p.y; p.x = nx; p.y = ny;
  }

  /* ---------- État du jeu ---------- */
  let worldIdx = 0, levelIdx = 0, L = null, P = null, boss = null, mapSel = 0;
  let mode = "title", time = 0, modeT = 0;
  let camX = 0, shake = 0, collected = 0, combo = 0, comboT = 0;
  let particles = [], splats = [], butterflies = [], drops = [], rockets = [];
  let prevMode = "play", warned = false, eyesClosed = false;
  let respawnPt = null, bossFight = false, barrierX = -1e9, finalColor = 0, flash = 0;

  function newPlayer(x, y) {
    return { x, y, w: 30, h: 38, vx: 0, vy: 0, face: 1, onGround: false, coyote: 0, jumpBuf: 0, dashBuf: 0,
      airJumps: 1, knockT: 0, dashT: 0, dashCd: 0, canDash: true, inv: 0, sx: 1, sy: 1, onPlat: null, run: 0, hearts: MAX_HEARTS, blink: 2 };
  }

  function startLevel(w, l, cp, preview) {
    worldIdx = w; levelIdx = l;
    L = buildLevel(w, l); TH = L.theme; A.setPitch(TH.musique);
    P = newPlayer(L.start.x, L.start.y);
    respawnPt = { x: L.start.x, y: L.start.y };
    particles = []; splats = []; butterflies = []; drops = []; rockets = [];
    collected = 0; combo = 0; bossFight = false; barrierX = -1e9; finalColor = 0; boss = null;
    camX = 0; time = 0;
    splats.push(makeSplat(P.x + 15, P.y + 10, 150));
    if (cp != null && cp >= 0 && cp < L.checkpoints.length) {     // reprise au dernier point de contrôle
      for (let i = 0; i <= cp; i++) { const c = L.checkpoints[i]; c.on = true; c.bloom = 1; const sp = makeSplat(c.x + 16, c.y - 60, 280); sp.r = 280; splats.push(sp); }
      const c = L.checkpoints[cp];
      respawnPt = { x: c.x + 4, y: c.y - P.h }; P.x = respawnPt.x; P.y = respawnPt.y;
      camX = clamp(P.x + 15 - W / 2, 0, L.w - W);
    }
    if (!preview) { save.monde = w; save.niveau = l; save.cp = cp >= 0 ? cp : -1; writeSave(); }
  }

  function makeSplat(x, y, R) {
    const pts = []; for (let i = 0; i < 20; i++) pts.push(rand(0.82, 1.12));
    return { x, y, r: 0, R, pts };
  }

  function burst(x, y, n, colors, opt) {
    opt = opt || {};
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), s = rand(opt.min || 60, opt.max || 260);
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (opt.up || 0), life: rand(0.4, opt.life || 0.9), max: 1,
        c: colors[(Math.random() * colors.length) | 0], s: rand(opt.smin || 3, opt.smax || 7), g: opt.g == null ? 500 : opt.g, star: !!opt.star });
      particles[particles.length - 1].max = particles[particles.length - 1].life;
    }
    if (particles.length > 700) particles.splice(0, particles.length - 700);
  }

  /* ---------- Collisions avec les tuiles ---------- */
  function tileAt(tx, ty) {
    if (tx < 0 || tx >= L.cols) return 1;
    if (ty < 0 || ty >= L.rows) return 0;
    return L.tiles[ty * L.cols + tx];
  }
  const solid = (tx, ty) => tileAt(tx, ty) === 1;

  /* ---------- Pouki ---------- */
  function hurt(srcX) {
    if (P.inv > 0 || mode !== "play") return;
    P.hearts--;
    A.play("hurt");
    shake = 0.25;
    burst(P.x + 15, P.y + 15, 14, ["#ffffff", "#ff8fab"], { g: 300 });
    if (P.hearts <= 0) { respawn(true); return; }
    P.inv = 1.6;
    P.vx = (P.x + 15 < srcX ? -1 : 1) * 380; P.vy = -480; P.dashT = 0; P.knockT = 0.25;
  }

  function respawn(refill) {
    P.x = respawnPt.x; P.y = respawnPt.y; P.vx = 0; P.vy = 0; P.dashT = 0; P.onPlat = null;
    if (refill) P.hearts = MAX_HEARTS;
    P.inv = 1.4; flash = 0.5; drops = [];
    burst(P.x + 15, P.y + 20, 24, RAINBOW, { star: true, g: 0, max: 220 });
    camX = clamp(P.x + 15 - W / 2, 0, L.w - W);
    if (bossFight) camX = L.w - W;
  }

  function updatePlayer(dt) {
    const inp = I.state, ctl = mode === "play";
    const ix = ctl ? (inp.right ? 1 : 0) - (inp.left ? 1 : 0) : 0;
    P.jumpBuf -= dt; P.dashBuf -= dt; P.dashCd -= dt; P.inv -= dt; P.coyote -= dt;

    // Porté par une plateforme mobile
    if (P.onPlat) { P.x += P.onPlat.dx; P.y += P.onPlat.dy; }

    // Dash arc-en-ciel
    if (ctl && P.dashBuf > 0 && P.canDash && P.dashCd <= 0) {
      P.dashBuf = 0; P.canDash = false; P.dashCd = 0.35; P.dashT = DASH_T;
      if (ix) P.face = ix;
      A.play("dash"); shake = Math.max(shake, 0.08);
    }
    if (P.dashT > 0) {
      P.dashT -= dt; P.vx = P.face * DASH_V; P.vy = 0;
      if (Math.random() < 0.9) for (let i = 0; i < 6; i++)
        particles.push({ x: P.x + 15 - P.face * 8, y: P.y + 6 + i * 5, vx: -P.face * rand(10, 60), vy: rand(-10, 10), life: 0.35, max: 0.35, c: RAINBOW[i], s: 5, g: 0 });
      if (P.dashT <= 0) P.vx = P.face * RUN;
    } else {
      if (ix && P.knockT <= 0) P.face = ix;
      const target = ix * RUN;
      const a = ix === 0 && P.onGround ? FRICTION : (P.onGround ? ACC_G : ACC_A);
      if (P.knockT > 0) P.knockT -= dt;
      else if (P.vx < target) P.vx = Math.min(target, P.vx + a * dt); else if (P.vx > target) P.vx = Math.max(target, P.vx - a * dt);
      let g = GRAV;
      if (P.vy < 0 && !P.noCut && !(ctl && inp.jump)) g *= 1.9;   // saut plus court si on relâche
      P.vy = Math.min(MAX_FALL, P.vy + g * dt);
      if (P.vy >= 0) P.noCut = false;
    }

    // Saut et double saut
    if (ctl && P.jumpBuf > 0) {
      if (P.onGround || P.coyote > 0) {
        P.vy = -JUMP_V; P.noCut = false; P.jumpBuf = 0; P.coyote = 0; P.onGround = false; P.onPlat = null; P.sx = 0.8; P.sy = 1.25;
        A.play("jump"); burst(P.x + 15, P.y + 38, 6, ["#ffffff"], { g: 200, max: 90 });
      } else if (P.airJumps > 0) {
        P.vy = -JUMP2_V; P.noCut = false; P.jumpBuf = 0; P.airJumps--; P.dashT = 0; P.sx = 0.8; P.sy = 1.25;
        A.play("jump2");
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; particles.push({ x: P.x + 15, y: P.y + 36, vx: Math.cos(a) * 140, vy: Math.sin(a) * 50, life: 0.4, max: 0.4, c: RAINBOW[i % 6], s: 4, g: 0 }); }
      }
    }

    // Déplacement horizontal
    P.x += P.vx * dt;
    const top = Math.floor(P.y / T), bot = Math.floor((P.y + P.h - 0.01) / T);
    if (P.vx > 0) {
      const tx = Math.floor((P.x + P.w) / T);
      for (let ty = top; ty <= bot; ty++) if (solid(tx, ty)) { P.x = tx * T - P.w; P.vx = 0; break; }
    } else if (P.vx < 0) {
      const tx = Math.floor(P.x / T);
      for (let ty = top; ty <= bot; ty++) if (solid(tx, ty)) { P.x = (tx + 1) * T; P.vx = 0; break; }
    }
    if (P.x < barrierX) { P.x = barrierX; if (P.vx < 0) P.vx = 0; }

    // Déplacement vertical
    const prevBottom = P.y + P.h, wasGround = P.onGround, fallSpeed = P.vy;
    P.y += P.vy * dt;
    P.onGround = false; P.onPlat = null;
    const lx = Math.floor((P.x + 2) / T), rx = Math.floor((P.x + P.w - 2) / T);
    if (P.vy >= 0) {
      const ty = Math.floor((P.y + P.h) / T);
      for (let tx = lx; tx <= rx; tx++) {
        const t = tileAt(tx, ty);
        if (t === 1 || (t === 2 && prevBottom <= ty * T + 1)) { P.y = ty * T - P.h; P.vy = 0; P.onGround = true; break; }
      }
      for (const p of L.plats) {
        if (P.x + P.w > p.x + 2 && P.x < p.x + p.w - 2 && prevBottom <= p.y + 8 && P.y + P.h >= p.y) {
          P.y = p.y - P.h; P.vy = 0; P.onGround = true; P.onPlat = p; break;
        }
      }
      for (const s of L.springs) {
        if (P.x + P.w > s.x + 6 && P.x < s.x + s.w - 6 && prevBottom <= s.y + s.h + 1 && P.y + P.h >= s.y + 6) {
          P.vy = -SPRING_V; P.noCut = true; P.onGround = false; P.airJumps = 1; P.canDash = true; P.dashT = 0; s.anim = 1; P.sx = 0.7; P.sy = 1.35;
          A.play("spring"); burst(s.x + s.w / 2, s.y, 16, RAINBOW, { up: 200, star: true });
          splats.push(makeSplat(s.x + s.w / 2, s.y, 140));
        }
      }
    } else {
      const ty = Math.floor(P.y / T);
      for (let tx = lx; tx <= rx; tx++) if (solid(tx, ty)) { P.y = (ty + 1) * T; P.vy = 0; break; }
    }
    if (P.onGround) {
      P.coyote = 0.1; P.airJumps = 1; P.canDash = true;
      if (!wasGround && fallSpeed > 350) { P.sx = 1.3; P.sy = 0.75; A.play("land"); burst(P.x + 15, P.y + 38, 8, ["#ffffff", "#e8e8e8"], { g: 300, max: 100 }); }
    }
    P.sx += (1 - P.sx) * Math.min(1, dt * 12); P.sy += (1 - P.sy) * Math.min(1, dt * 12);
    P.run += Math.abs(P.vx) * dt * 0.05;

    // Chute dans le vide : retour au dernier point de contrôle
    if (P.y > L.h + 80) {
      A.play("fall");
      P.hearts--;
      respawn(P.hearts <= 0);
    }
  }

  /* ---------- Monde ---------- */
  function defeatEnemy(e) {
    e.alive = false;
    A.play("stomp");
    burst(e.x + e.w / 2, e.y + e.h / 2, 20, RAINBOW, { star: true });
    splats.push(makeSplat(e.x + e.w / 2, e.y + e.h / 2, 130));
    butterflies.push({ x: e.x + e.w / 2, y: e.y + e.h / 2, t: 0, c: RAINBOW[(Math.random() * 6) | 0], vx: rand(-40, 40) });
  }

  function updateWorld(dt) {
    for (const p of L.plats) placePlat(p, time);
    for (const s of L.springs) s.anim = Math.max(0, s.anim - dt * 3);
    for (const s of splats) s.r += (s.R - s.r) * Math.min(1, dt * 7);
    comboT -= dt; if (comboT <= 0) combo = 0;

    // Ennemis
    for (const e of L.enemies) {
      if (!e.alive) continue;
      if (e.type === "walk") {
        if (Math.abs(e.x - P.x) > W * 1.2) continue;
        e.x += e.vx * dt;
        const dir = e.vx > 0 ? 1 : -1;
        const front = dir > 0 ? e.x + e.w : e.x;
        const ftx = Math.floor(front / T), fty = Math.floor((e.y + e.h / 2) / T), gty = Math.floor((e.y + e.h + 4) / T);
        if (solid(ftx, fty) || tileAt(ftx, gty) === 0) { e.vx = -e.vx; e.x += e.vx * dt * 2; }
      } else {
        e.x = e.x0 + Math.sin(time * 0.8 + e.ph) * 70;
        e.y = e.y0 + Math.sin(time * 2 + e.ph) * 35;
      }
      if (mode !== "play") continue;
      const hb = { x: P.x + 3, y: P.y + 3, w: P.w - 6, h: P.h - 3 };
      if (overlap(hb, e)) {
        if (P.dashT > 0) { defeatEnemy(e); }
        else if (P.vy > 0 && P.y + P.h - P.vy * STEP * 2 <= e.y + 16) {
          defeatEnemy(e); P.noCut = true; P.vy = I.state.jump ? -STOMP_V * 1.3 : -STOMP_V; P.airJumps = 1; P.canDash = true; P.sx = 1.3; P.sy = 0.75;
        } else hurt(e.x + e.w / 2);
      }
    }

    // Papillons (les Grisous libérés)
    for (const b of butterflies) { b.t += dt; b.x += b.vx * dt + Math.sin(b.t * 3) * 30 * dt; b.y -= 50 * dt; }
    butterflies = butterflies.filter(b => b.t < 8);

    if (mode !== "play") return;

    // Gemmes
    const pcx = P.x + P.w / 2, pcy = P.y + P.h / 2;
    for (const g of L.gems) {
      if (g.got) continue;
      const dx = g.x - pcx, dy = g.y - pcy;
      if (dx * dx + dy * dy < 34 * 34) {
        g.got = true; collected++;
        A.play("gem", combo); combo++; comboT = 1.2;
        burst(g.x, g.y, 14, [g.c, "#ffffff"], { star: true, g: 100, max: 180 });
        splats.push(makeSplat(g.x, g.y, 165));
      }
    }
    // Cœurs
    for (const h of L.hearts) {
      if (h.got) continue;
      if (Math.abs(h.x - pcx) < 32 && Math.abs(h.y - pcy) < 36) {
        h.got = true; P.hearts = Math.min(MAX_HEARTS, P.hearts + 1);
        A.play("heart"); burst(h.x, h.y, 16, ["#ff4d6d", "#ff8fab", "#ffffff"], { g: 0, max: 160 });
      }
    }
    // Points de contrôle
    for (const c of L.checkpoints) {
      if (c.on) { c.bloom = Math.min(1, c.bloom + dt * 2.5); continue; }
      if (P.x + P.w > c.x + 6 && Math.abs(P.y - c.y) < 220) {
        c.on = true; respawnPt = { x: c.x + 4, y: c.y - P.h };
        save.cp = L.checkpoints.indexOf(c); writeSave();
        if (P.hearts < 3) P.hearts = 3;
        A.play("checkpoint");
        burst(c.x + 16, c.y - 50, 40, RAINBOW, { star: true, up: 150 });
        splats.push(makeSplat(c.x + 16, c.y - 60, 280));
      }
    }
    // Arrivée (niveaux sans boss)
    if (L.goal && P.x + P.w > L.goal.x + 20) levelClear();

    // Déclenchement du boss
    if (L.bossX != null && !bossFight && P.x > L.bossX) startBoss();
    if (boss) updateBoss(dt);
  }

  /* ---------- Boss : un par monde ---------- */
  const GROUND_Y = 10 * T;
  const BOSS = {   // kind : fly = vole puis s'endort au sol, walk = charge puis a le tournis, hop = saute puis se repose
    nuage:    { kind: "fly",  w: 190, h: 110, speed: 120, drop: 1.5 },
    crabe:    { kind: "walk", w: 170, h: 86,  speed: 90,  charge: 360 },
    guimauve: { kind: "hop",  w: 130, h: 110, speed: 200 },
    golem:    { kind: "walk", w: 150, h: 120, speed: 75,  charge: 330 },
    orage:    { kind: "fly",  w: 200, h: 115, speed: 165, drop: 1.05 }
  };
  function startBoss() {
    bossFight = true;
    barrierX = L.w - W + 8;
    const cfg = BOSS[L.boss] || BOSS.nuage;
    boss = { type: L.boss, cfg, kind: cfg.kind, x: L.w - W / 2 - cfg.w / 2 + 120, y: -220, w: cfg.w, h: cfg.h, state: "intro", t: 0, hp: 3, dir: -1, dropT: 1.5, vx: 0, vy: 0, hops: 0, squash: 1 };
    A.play("bossRoar"); shake = 0.6;
    for (const e of L.enemies) if (e.alive && e.x > L.w - 2 * W) freeEnemy(e);
  }
  function freeEnemy(e) {   // un Grisou se transforme en papillon (sans bruit)
    e.alive = false;
    burst(e.x + e.w / 2, e.y + e.h / 2, 10, RAINBOW, { star: true, g: 0, max: 120 });
    butterflies.push({ x: e.x + e.w / 2, y: e.y + e.h / 2, t: 0, c: RAINBOW[(Math.random() * 6) | 0], vx: rand(-40, 40) });
  }
  function bossSet(s) { boss.state = s; boss.t = 0; }
  function bossVuln(b) { return b.state === (b.kind === "fly" ? "sleep" : "vuln"); }
  function bossLand(b) {
    shake = 0.35; A.play("land");
    burst(b.x + b.w / 2, GROUND_Y, 20, ["#d0d0d8", "#ffffff"], { up: 100 });
  }
  function updateBoss(dt) {
    const b = boss, c = b.cfg, anger = 3 - b.hp;
    const floatY = 40, groundTop = GROUND_Y - b.h;
    const minX = L.w - W + 30, maxX = L.w - 30 - b.w;
    b.t += dt; b.squash += (1 - b.squash) * Math.min(1, dt * 8);
    if (b.state === "hurt") {
      if (b.t > 0.8) bossSet(b.hp <= 0 ? "pop" : b.kind === "fly" ? "rise" : b.kind === "walk" ? "move" : "idle");
    } else if (b.state === "pop") {
      if (b.t < 0.05) {
        A.play("pop"); shake = 0.8;
        burst(b.x + b.w / 2, b.y + b.h / 2, 120, RAINBOW, { star: true, max: 500, life: 1.6, smax: 10 });
        drops = [];
        worldWin();
      }
    } else if (b.state === "intro" && b.kind !== "fly") {
      b.vy += 1800 * dt; b.y += b.vy * dt;
      if (b.y >= groundTop) { b.y = groundTop; b.vy = 0; b.squash = 1.3; bossLand(b); bossSet(b.kind === "walk" ? "move" : "idle"); }
    } else if (b.kind === "fly") {
      switch (b.state) {
        case "intro": b.y += (floatY - b.y) * Math.min(1, dt * 2.5); if (b.t > 1.6) bossSet("float"); break;
        case "float": {
          b.x += b.dir * (c.speed + anger * 45) * dt;
          if (b.x < minX) { b.x = minX; b.dir = 1; } if (b.x > maxX) { b.x = maxX; b.dir = -1; }
          b.y = floatY + Math.sin(b.t * 2) * 8;
          b.dropT -= dt;
          if (b.dropT <= 0) {
            b.dropT = Math.max(0.6, c.drop - anger * 0.25);
            drops.push({ x: b.x + b.w / 2 + rand(-50, 50), y: b.y + b.h - 10, vy: 60 });
            A.play("drop");
          }
          if (b.t > 4.5) bossSet("descend");
          break;
        }
        case "descend": b.y += (220 + b.t * 600) * dt; if (b.y >= groundTop) { b.y = groundTop; bossSet("sleep"); bossLand(b); } break;
        case "sleep":
          if (Math.random() < dt * 1.5) particles.push({ x: b.x + b.w * 0.7, y: b.y + 10, vx: 30, vy: -40, life: 1.5, max: 1.5, c: "#ffffff", s: 9, g: -10, zz: true });
          if (b.t > 2.8 - anger * 0.3) bossSet("rise");
          break;
        case "rise": b.y -= 280 * dt; if (b.y <= floatY) { b.y = floatY; bossSet("float"); } break;
      }
    } else if (b.kind === "walk") {
      switch (b.state) {
        case "move":
          b.x += b.dir * (c.speed + anger * 25) * dt;
          if (b.x < minX) { b.x = minX; b.dir = 1; } if (b.x > maxX) { b.x = maxX; b.dir = -1; }
          if (b.t > 2.6 - anger * 0.3) { b.dir = P.x + 15 < b.x + b.w / 2 ? -1 : 1; bossSet("prep"); }
          break;
        case "prep": if (b.t > 0.9) { bossSet("charge"); A.play("dash"); } break;
        case "charge":
          b.x += b.dir * (c.charge + anger * 40) * dt;
          if (Math.random() < dt * 30) burst(b.x + (b.dir > 0 ? 0 : b.w), GROUND_Y - 4, 1, ["#d0d0d8"], { up: 80, max: 60 });
          if (b.x < minX || b.x > maxX) {
            b.x = clamp(b.x, minX, maxX); b.squash = 0.8; bossLand(b); shake = 0.5;
            if (b.type === "golem") for (let i = 0; i < 3 + anger; i++) drops.push({ x: rand(minX + 30, maxX + b.w - 30), y: -30 - i * 70, vy: 0, crystal: true });
            bossSet("vuln");
          }
          break;
        case "vuln": if (b.t > 3 - anger * 0.3) { b.dir = -b.dir; bossSet("move"); } break;
      }
    } else {   // hop
      switch (b.state) {
        case "idle":
          if (b.t > 0.9 - anger * 0.15) {
            const sp = c.speed + anger * 40;
            b.vx = clamp(((P.x + 15) - (b.x + b.w / 2)) * 1.1, -sp, sp); b.vy = -950; b.squash = 0.7;
            bossSet("jump"); A.play("spring");
          }
          break;
        case "jump":
          b.vy += 1800 * dt; b.x = clamp(b.x + b.vx * dt, minX, maxX); b.y += b.vy * dt;
          if (b.y >= groundTop && b.vy > 0) {
            b.y = groundTop; b.vy = 0; b.squash = 1.35; bossLand(b);
            if (++b.hops >= 3) { b.hops = 0; bossSet("vuln"); } else bossSet("idle");
          }
          break;
        case "vuln": if (b.t > 3 - anger * 0.3) bossSet("idle"); break;
      }
    }
    // Gouttes de pluie / cristaux qui tombent
    for (const d of drops) {
      d.vy = Math.min(d.crystal ? 330 : 380, d.vy + 600 * dt); d.y += d.vy * dt;
      if (d.y > GROUND_Y - 8) { d.dead = true; burst(d.x, GROUND_Y - 4, 5, [d.crystal ? "#c9b8ff" : "#b8c4d6"], { up: 150, g: 700, max: 100, smax: 4 }); }
      else if (mode === "play" && Math.abs(d.x - (P.x + 15)) < 22 && d.y > P.y && d.y < P.y + P.h + 6) { d.dead = true; hurt(d.x); }
    }
    drops = drops.filter(d => !d.dead);

    // Contact avec Pouki
    if (mode !== "play" || b.state === "intro" || b.state === "hurt" || b.state === "pop") return;
    const bb = { x: b.x + 15, y: b.y + 14, w: b.w - 30, h: b.h - 14 };
    const hb = { x: P.x + 2, y: P.y, w: P.w - 4, h: P.h };
    if (!overlap(hb, bb)) return;
    const fromTop = P.vy > 0 && P.y + P.h - P.vy * STEP * 3 <= bb.y + 22;
    const away = P.x + 15 < b.x + b.w / 2 ? -1 : 1;
    if (bossVuln(b) && (fromTop || P.dashT > 0)) {
      b.hp--; bossSet("hurt");
      P.vy = -880; P.noCut = true; P.airJumps = 1; P.canDash = true; P.dashT = 0; P.vx = away * 360; P.knockT = 0.5;
      A.play("bossHit"); shake = 0.4;
      burst(b.x + b.w / 2, b.y + 20, 40, RAINBOW, { star: true, up: 100 });
      splats.push(makeSplat(b.x + b.w / 2, b.y + b.h / 2, 260));
    } else if (fromTop) {                         // pas encore le moment : simple rebond
      P.vy = -700; P.noCut = true; P.airJumps = 1; P.canDash = true; A.play("stomp");
      P.vx = away * 360; P.knockT = 0.45;
    } else if (b.state === "descend" || b.state === "charge" || (b.state === "jump" && b.vy > 0)) {
      hurt(b.x + b.w / 2);
    } else {
      P.vx = away * 320;
      if (P.y + P.h > bb.y + 10) P.x += away * 3;
    }
  }

  /* ---------- Fin de niveau, fin de monde, feux d'artifice ---------- */
  function levelClear() {
    if (mode !== "play") return;
    mode = "clear"; modeT = 0;
    A.play("checkpoint"); A.play("heart");
    burst(P.x + 15, P.y, 50, RAINBOW, { star: true, up: 200 });
    splats.push(makeSplat(P.x, P.y, 500));
    save.niveau = levelIdx + 1; save.cp = -1; writeSave();
  }
  function worldWin() {
    if (mode === "win") return;
    mode = "win"; modeT = 0;
    A.play("win");
    for (const e of L.enemies) if (e.alive) freeEnemy(e);
    const last = WORLDS.length - 1;
    save.finis[worldIdx] = true;
    save.debloque = Math.max(save.debloque, Math.min(last, worldIdx + 1));
    save.monde = Math.min(last, worldIdx + 1); save.niveau = 0; save.cp = -1;
    writeSave();
    post({ type: "pouki:monde-termine", monde: worldIdx + 1, nom: WORLDS[worldIdx].nom, gemmes: collected });
    if (save.finis.every(Boolean)) post({ type: "pouki:jeu-termine" });
  }
  function updateWin(dt) {
    modeT += dt;
    finalColor = Math.min(1, finalColor + dt * 0.6);
    if (P.onGround && modeT > 0.5) { P.vy = -560; P.sy = 1.2; P.sx = 0.85; }
    if (Math.random() < dt * 3.2) {
      rockets.push({ x: camX + rand(120, W - 120), y: H + 10, vy: rand(-640, -520), c: RAINBOW[(Math.random() * 6) | 0], fuse: rand(0.7, 1.1) });
      A.play("whistle");
    }
    for (const r of rockets) {
      r.vy += 300 * dt; r.y += r.vy * dt; r.fuse -= dt;
      particles.push({ x: r.x, y: r.y, vx: rand(-20, 20), vy: 30, life: 0.3, max: 0.3, c: "#fff3b0", s: 3, g: 0 });
      if (r.fuse <= 0) {
        r.dead = true; A.play("pop");
        const cs = [r.c, RAINBOW[(Math.random() * 6) | 0], "#ffffff"];
        for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, s = rand(150, 280); particles.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.9, 1.4), max: 1.4, c: cs[i % 3], s: rand(3, 6), g: 160, star: i % 4 === 0 }); }
      }
    }
    rockets = rockets.filter(r => !r.dead);
    if (modeT > 3 && (I.pressed.jump || I.pressed.dash || I.pressed.any)) leaveWin();
  }
  function leaveWin() {
    const next = Math.min(WORLDS.length - 1, worldIdx + 1);
    goMap(next, next !== worldIdx);
  }

  /* ---------- Boucle de mise à jour ---------- */
  function update(dt) {
    if (TM.isOpen()) return;                    // pause pendant l'espace parent
    time += dt;
    if (mode === "title" || mode === "bye") { modeT += dt; return; }
    if (mode === "dodo") {                      // temps écoulé : Pouki dort
      modeT += dt;
      if (Math.random() < dt * 0.8) particles.push({ x: camX + W / 2 + 70, y: 300, vx: 25, vy: -35, life: 2.5, max: 2.5, c: "#ffffff", s: 9, g: -5, zz: true });
      for (const p of particles) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
      particles = particles.filter(p => p.life > 0);
      if (!TM.expired()) { mode = prevMode; A.startMusic(); warned = false; }
      return;
    }
    if (TM.tick(dt) && TM.limited()) { goToSleep(); return; }
    if (TM.limited() && TM.remaining() < 60 && !warned) { warned = true; A.play("checkpoint"); }
    if (mode === "map") {
      modeT += dt;
      for (const p of particles) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
      particles = particles.filter(p => p.life > 0);
      return;
    }
    updatePlayer(dt);
    updateWorld(dt);
    if (mode === "win") updateWin(dt);
    if (mode === "clear") {
      modeT += dt;
      if (P.onGround && modeT > 0.3) { P.vy = -520; P.sy = 1.2; P.sx = 0.85; }
      if (modeT > 2.4) { startLevel(worldIdx, levelIdx + 1, -1); mode = "play"; }
    }
    for (const p of particles) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    particles = particles.filter(p => p.life > 0);
    shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt);

    // Caméra
    let target = bossFight ? L.w - W : P.x + P.w / 2 - W / 2 + P.face * 70;
    target = clamp(target, 0, L.w - W);
    camX += (target - camX) * Math.min(1, dt * (bossFight ? 3 : 6));
  }

  /* ---------- Dessin ---------- */
  const hillY = wx => 380 - Math.sin(wx * 0.006) * 40 - Math.sin(wx * 0.017) * 15;
  function drawTree(type, x, y, seed) {
    const k = hash(seed + 5);
    if (type === "palmier") {
      ctx.strokeStyle = C("#a8743f"); ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 14, y - 40, x + 6, y - 78); ctx.stroke();
      for (let i = 0; i < 5; i++) ellipse(x + 6 + Math.cos(i * 1.25 - 0.3) * 22, y - 80 + Math.sin(i * 1.25 - 0.3) * 8, 26, 8, C(i % 2 ? "#3fbf6a" : "#2fa85a"), i * 1.25 - 0.3);
      circle(x + 3, y - 72, 5, C("#8b5a2b")); circle(x + 11, y - 72, 5, C("#8b5a2b"));
    } else if (type === "sucette") {
      rrect(x - 3, y - 70, 6, 72, 3, C("#ffffff"));
      const c1 = RAINBOW[(k * 6) | 0], c2 = RAINBOW[(((k * 6) | 0) + 2) % 6];
      circle(x, y - 84, 28, C(c1)); circle(x, y - 84, 19, C("#ffffff")); circle(x, y - 84, 11, C(c2)); circle(x - 9, y - 93, 5, "rgba(255,255,255,0.6)");
    } else if (type === "cristal") {
      const cs = ["#7fe0ff", "#c58bff", "#ff9ad5"], c = cs[(k * 3) | 0];
      for (let i = -1; i <= 1; i++) {
        const h = 50 + (i === 0 ? 30 : 0) + k * 20, bx = x + i * 16;
        ctx.fillStyle = C(c); ctx.beginPath(); ctx.moveTo(bx - 9, y); ctx.lineTo(bx - 7, y - h + 12); ctx.lineTo(bx, y - h); ctx.lineTo(bx + 7, y - h + 12); ctx.lineTo(bx + 9, y); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.beginPath(); ctx.moveTo(bx - 2, y); ctx.lineTo(bx, y - h + 4); ctx.lineTo(bx + 3, y); ctx.fill();
      }
    } else if (type === "nuage") {
      circle(x - 18, y - 16, 16, C("#ffffff")); circle(x + 2, y - 26, 20, C("#ffffff")); circle(x + 22, y - 16, 15, C("#ffffff"));
      star(x + 2, y - 52, 8, C("#ffd60a"));
    } else {
      rrect(x - 5, y - 40, 10, 44, 3, C("#9a6b4a"));
      const g = k < 0.5;
      circle(x, y - 52, 24, C(g ? "#3fbf6a" : "#ff9ecb")); circle(x - 14, y - 40, 16, C(g ? "#36ad5d" : "#ff86bd")); circle(x + 14, y - 42, 16, C(g ? "#4ccf77" : "#ffb3d6"));
    }
  }

  function drawBackground() {
    const th = TH, lt = th.loin.type;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, C(th.ciel[0])); g.addColorStop(0.7, C(th.ciel[1])); g.addColorStop(1, C(th.ciel[2]));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (th.astre === "soleil") { circle(820, 90, 48, C("#fff176")); circle(820, 90, 38, C("#ffd60a")); }
    if (lt !== "stalactites") for (let i = 0; i < 6; i++) {          // nuages qui passent
      const x = ((i * 260 - camX * 0.15 + time * 12) % (W + 300) + W + 300) % (W + 300) - 150, y = 60 + (i % 3) * 45;
      ctx.globalAlpha = 0.9; circle(x, y, 26, C("#ffffff")); circle(x + 28, y - 10, 30, C("#ffffff")); circle(x + 58, y, 24, C("#ffffff")); ctx.globalAlpha = 1;
    }
    const lc = C(th.loin.c);
    if (lt === "montagnes" || lt === "collines") {
      ctx.fillStyle = lc; ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 20) {
        const wx = x + camX * 0.2;
        ctx.lineTo(x, lt === "montagnes" ? 300 - Math.abs(Math.sin(wx * 0.004)) * 120 - Math.sin(wx * 0.011) * 25 : 300 - (Math.sin(wx * 0.006) * 0.5 + 0.5) * 100);
      }
      ctx.lineTo(W, H); ctx.fill();
    } else if (lt === "mer") {
      ctx.fillStyle = lc; ctx.fillRect(0, 280, W, H - 280);
      ctx.strokeStyle = C("#bfe9ff"); ctx.lineWidth = 3;
      for (let r = 0; r < 4; r++) { ctx.beginPath(); for (let x = 0; x <= W; x += 16) { const wx = x + camX * 0.2 + r * 40; ctx.lineTo(x, 300 + r * 22 + Math.sin(wx * 0.05 + time * 2) * 3); } ctx.stroke(); }
    } else if (lt === "stalactites") {
      ctx.fillStyle = lc;
      const off = camX * 0.2;
      for (let i = Math.floor(off / 90) - 1; i < Math.floor(off / 90) + 13; i++) {
        const x = i * 90 - off, h = 60 + hash(i) * 130, w = 50 + hash(i + 3) * 50;
        ctx.beginPath(); ctx.moveTo(x - w / 2, 0); ctx.lineTo(x, h); ctx.lineTo(x + w / 2, 0); ctx.fill();
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 2 + i); circle(x + 10, h * 0.4 + 30, 3, C("#7fe0ff")); ctx.globalAlpha = 1;
      }
    } else if (lt === "grosnuages") {
      for (let r = 0; r < 2; r++) {
        const off = camX * (0.15 + r * 0.1);
        for (let i = Math.floor(off / 120) - 1; i < Math.floor(off / 120) + 10; i++) {
          const x = i * 120 - off, y = 330 + r * 50 + hash(i + r * 9) * 20;
          circle(x, y, 60 + hash(i) * 30, C(r ? "#ffffff" : "#ffe6f5"));
        }
      }
    }
    // collines
    ctx.fillStyle = C(th.milieu); ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, hillY(x + camX * 0.45));
    ctx.lineTo(W, H); ctx.fill();
    // arbres (ou palmiers, sucettes, cristaux, petits nuages)
    for (let i = Math.floor(camX * 0.45 / 180) - 1; i < Math.floor(camX * 0.45 / 180) + 8; i++) {
      if (hash(i + 77) < 0.45) continue;
      const wx = i * 180 + hash(i) * 90;
      drawTree(th.arbre, wx - camX * 0.45, hillY(wx), i);
    }
  }

  function drawDeco(type, x, y, h1) {
    const fc = RAINBOW[(h1 * 100 | 0) % 6];
    if (type === "fleur") {
      ctx.fillStyle = C("#3fb84a"); ctx.fillRect(x + 21, y - 12, 3, 12);
      for (let k = 0; k < 5; k++) { const a = k * 1.256 + time; circle(x + 22.5 + Math.cos(a) * 5, y - 14 + Math.sin(a) * 5, 4, C(fc)); }
      circle(x + 22.5, y - 14, 3, C("#fff176"));
    } else if (type === "coquillage") {
      ctx.fillStyle = C("#ff9ecb"); ctx.beginPath(); ctx.arc(x + 22, y, 9, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = C("#ffffff"); ctx.lineWidth = 1.5;
      for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(x + 22, y); ctx.lineTo(x + 22 + k * 6, y - 8); ctx.stroke(); }
    } else if (type === "bonbon") {
      ctx.fillStyle = C(fc);
      ctx.beginPath(); ctx.moveTo(x + 10, y - 13); ctx.lineTo(x + 16, y - 8); ctx.lineTo(x + 10, y - 3); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 34, y - 13); ctx.lineTo(x + 28, y - 8); ctx.lineTo(x + 34, y - 3); ctx.fill();
      circle(x + 22, y - 8, 7, C(fc)); circle(x + 20, y - 10, 2, "rgba(255,255,255,0.7)");
    } else if (type === "cristal") {
      ctx.fillStyle = C(["#7fe0ff", "#c58bff", "#ff9ad5"][(h1 * 30 | 0) % 3]);
      ctx.beginPath(); ctx.moveTo(x + 16, y); ctx.lineTo(x + 20, y - 18); ctx.lineTo(x + 25, y); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 24, y); ctx.lineTo(x + 30, y - 11); ctx.lineTo(x + 33, y); ctx.fill();
    } else if (type === "etoile") {
      star(x + 22, y - 12 + Math.sin(time * 3 + x) * 3, 7, C("#ffd60a"));
    }
  }

  function drawTiles() {
    const x0 = Math.max(0, Math.floor(camX / T) - 1), x1 = Math.min(L.cols - 1, Math.floor((camX + W) / T) + 1);
    const th = TH, dirt = C(th.terre), dirtD = C(th.terreD), grass = C(th.dessus), grassD = C(th.dessusD);
    for (let ty = 0; ty < L.rows; ty++) for (let tx = x0; tx <= x1; tx++) {
      const t = L.tiles[ty * L.cols + tx], x = tx * T, y = ty * T;
      if (t === 1) {
        ctx.fillStyle = dirt; ctx.fillRect(x, y, T + 0.5, T + 0.5);
        const h1 = hash(tx * 31 + ty * 7);
        circle(x + 10 + h1 * 20, y + 14 + h1 * 10, 4, dirtD); circle(x + 30 - h1 * 10, y + 32, 3, dirtD);
        if (tileAt(tx, ty - 1) !== 1) {
          ctx.fillStyle = grassD; ctx.fillRect(x, y, T + 0.5, 15);
          ctx.fillStyle = grass; ctx.fillRect(x, y, T + 0.5, 11);
          for (let k = 0; k < 3; k++) circle(x + 8 + k * 15, y + 11, 7, grass);
          if (th.deco === "bonbon" && h1 > 0.4) circle(x + 10 + h1 * 25, y + 19, 4, grass);       // glaçage qui coule
          if (ty > 0 && tileAt(tx, ty - 1) === 0) {
            if (h1 < 0.3) drawDeco(th.deco, x, y, h1);
            else if (h1 > 0.85 && (th.deco === "fleur" || th.deco === "bonbon")) {
              const b1 = th.deco === "fleur" ? "#45c35a" : "#ff9ad5", b2 = th.deco === "fleur" ? "#4fd164" : "#ffb3d6";
              circle(x + 14, y - 4, 12, C(b1)); circle(x + 30, y - 6, 14, C(b2));
            }
          }
        }
      } else if (t === 2) {
        const c1 = C(th.nuage[0]), c2 = C(th.nuage[1]);
        ellipse(x + T / 2, y + 14, T / 2 + 4, 10, c2);
        circle(x + 10, y + 8, 11, c1); circle(x + 24, y + 4, 13, c1); circle(x + 38, y + 8, 11, c1);
        ctx.fillStyle = c1; ctx.fillRect(x, y + 6, T, 8);
      } else if (ty === L.rows - 1 && th.eau) {            // eau au fond des trous (plage)
        ctx.fillStyle = C(th.eau); ctx.fillRect(x, H - 34, T + 0.5, 34);
        ctx.fillStyle = C("#bfe9ff"); for (let k = 0; k < 2; k++) circle(x + 11 + k * 22, H - 34 + Math.sin(time * 3 + tx + k) * 2, 6, C("#bfe9ff"));
      }
    }
  }

  function drawPlat(p) {
    rrect(p.x, p.y + 6, p.w, p.h - 4, 9, C(TH.plateforme[0]));
    rrect(p.x, p.y, p.w, p.h - 6, 9, C(TH.plateforme[1]));
    for (let i = 0; i < 4; i++) circle(p.x + 18 + i * (p.w - 36) / 3, p.y + 3, 9, C("#ffffff"));
  }

  function drawSpring(s) {
    const c = s.anim > 0 ? Math.sin(s.anim * Math.PI) : 0;
    const topY = s.y + 6 + c * -10;
    rrect(s.x, s.y + s.h - 7, s.w, 7, 3, C("#6a4fb3"));
    ctx.strokeStyle = C("#c0c4d0"); ctx.lineWidth = 4; ctx.beginPath();
    const n = 4, y0 = s.y + s.h - 7, h = y0 - (topY + 6);
    ctx.moveTo(s.x + s.w / 2, y0);
    for (let i = 1; i <= n; i++) ctx.lineTo(s.x + s.w / 2 + (i % 2 ? 12 : -12), y0 - h * i / n);
    ctx.stroke();
    rrect(s.x - 2, topY, s.w + 4, 9, 4, C("#ff4d6d"));
    circle(s.x + 8, topY + 3, 2, C("#ffffff"));
  }

  function drawCheckpoint(c) {
    const x = c.x + 16, y = c.y, sway = Math.sin(time * 2 + c.x) * 3;
    ctx.strokeStyle = C("#3fb84a"); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 6, y - 35, x + sway, y - 62); ctx.stroke();
    ellipse(x - 10, y - 25, 10, 5, C("#4fd164"), -0.5); ellipse(x + 9, y - 36, 10, 5, C("#4fd164"), 0.5);
    const hx = x + sway, hy = y - 66;
    if (c.on) {
      const b = c.bloom, r = 8 + b * 12;
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + time * 0.8; circle(hx + Math.cos(a) * r, hy + Math.sin(a) * r, 6 + b * 6, C(RAINBOW[i])); }
      circle(hx, hy, 9, C("#fff176"));
      circle(hx - 3, hy - 2, 1.8, "#333"); circle(hx + 3, hy - 2, 1.8, "#333");
      ctx.strokeStyle = "#333"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(hx, hy + 1, 3, 0.2, Math.PI - 0.2); ctx.stroke();
    } else {
      ellipse(hx, hy, 9, 13, C("#9aa0aa")); ellipse(hx, hy - 4, 6, 8, C("#b8bcc6"));
    }
  }

  function drawGrisou(e) {
    const cx = e.x + e.w / 2;
    if (e.type === "walk") {
      const by = e.y + e.h, bob = Math.abs(Math.sin(time * 8 + e.ph)) * 3, dir = e.vx > 0 ? 1 : -1;
      ellipse(cx - 9, by - 3, 7, 4, "#5d6169"); ellipse(cx + 9, by - 3, 7, 4, "#5d6169");
      ctx.fillStyle = "#8a8f99"; ctx.beginPath(); ctx.moveTo(e.x, by - 5); ctx.quadraticCurveTo(e.x, e.y - bob, cx, e.y - bob); ctx.quadraticCurveTo(e.x + e.w, e.y - bob, e.x + e.w, by - 5); ctx.closePath(); ctx.fill();
      ellipse(cx, by - 12, 12, 7, "#a3a8b1");
      eyes(cx + dir * 4, e.y + 14 - bob, dir);
    } else {
      const cy = e.y + e.h / 2, fl = Math.sin(time * 20) * 0.6;
      ellipse(cx - 18, cy - 4, 10, 6, "#c8ccd4", -0.6 + fl); ellipse(cx + 18, cy - 4, 10, 6, "#c8ccd4", 0.6 - fl);
      circle(cx - 12, cy + 2, 12, "#8a8f99"); circle(cx + 12, cy + 2, 12, "#8a8f99"); circle(cx, cy - 4, 15, "#959aa4");
      eyes(cx, cy - 4, P.x > cx ? 1 : -1);
    }
  }
  function eyes(x, y, dir) {
    circle(x - 6, y, 5, "#fff"); circle(x + 6, y, 5, "#fff");
    circle(x - 6 + dir * 2, y + 1, 2.5, "#222"); circle(x + 6 + dir * 2, y + 1, 2.5, "#222");
    ctx.strokeStyle = "#444"; ctx.lineWidth = 2.5; ctx.beginPath();
    ctx.moveTo(x - 11, y - 8); ctx.lineTo(x - 2, y - 5); ctx.moveTo(x + 11, y - 8); ctx.lineTo(x + 2, y - 5); ctx.stroke();
  }

  function bossEyes(x1, x2, y, r, b) {
    if (b.state === "sleep") {
      ctx.strokeStyle = "#2b2d33"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x1, y, r * 0.8, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x2, y, r * 0.8, 0.2, Math.PI - 0.2); ctx.stroke();
    } else if (b.state === "vuln") {        // le tournis : yeux en spirale
      for (const x of [x1, x2]) {
        circle(x, y, r, "#fff"); ctx.strokeStyle = "#2b2d33"; ctx.lineWidth = 2.5; ctx.beginPath();
        for (let a = 0; a < 12; a += 0.3) ctx.lineTo(x + Math.cos(a + time * 8) * a * r / 13, y + Math.sin(a + time * 8) * a * r / 13);
        ctx.stroke();
      }
    } else {
      circle(x1, y, r, "#fff"); circle(x2, y, r, "#fff");
      const lx = clamp((P.x - (x1 + x2) / 2) * 0.02, -r * 0.4, r * 0.4);
      circle(x1 + lx, y + 2, r * 0.45, "#222"); circle(x2 + lx, y + 2, r * 0.45, "#222");
      ctx.strokeStyle = "#2b2d33"; ctx.lineWidth = Math.max(3, r * 0.4); ctx.beginPath();
      ctx.moveTo(x1 - r * 1.4, y - r * 1.6); ctx.lineTo(x1 + r * 0.6, y - r * 0.9); ctx.moveTo(x2 + r * 1.4, y - r * 1.6); ctx.lineTo(x2 - r * 0.6, y - r * 0.9); ctx.stroke();
    }
  }
  function drawBoss() {
    const b = boss; if (!b || b.state === "pop") return;
    const fw = b.state === "hurt" && Math.floor(b.t * 14) % 2 === 0;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, by = b.y + b.h;
    const shakeX = b.state === "prep" ? Math.sin(time * 60) * 3 : 0;
    ctx.save();
    ctx.translate(cx + shakeX, by); ctx.scale(1 / b.squash, b.squash); ctx.translate(-cx, -by);
    if (b.kind === "fly") {
      const dark = b.type === "orage";
      const c1 = fw ? "#fff" : dark ? "#555a66" : "#6f7480", c2 = fw ? "#fff" : dark ? "#666b78" : "#828794";
      const br = b.state === "sleep" ? Math.sin(b.t * 3) * 3 : 0;
      circle(cx - 60, cy + 12, 38 + br, c1); circle(cx + 60, cy + 12, 38 + br, c1);
      circle(cx - 25, cy - 15, 48 + br, c2); circle(cx + 30, cy - 10, 44 + br, c2);
      ellipse(cx, cy + 25, 90, 30, c1);
      if (dark && b.state !== "sleep") {     // petit éclair
        ctx.fillStyle = "#ffe066"; ctx.beginPath(); ctx.moveTo(cx + 70, cy + 30); ctx.lineTo(cx + 58, cy + 62); ctx.lineTo(cx + 70, cy + 60); ctx.lineTo(cx + 62, cy + 88); ctx.lineTo(cx + 84, cy + 52); ctx.lineTo(cx + 72, cy + 54); ctx.closePath(); ctx.fill();
      }
      bossEyes(cx - 25, cx + 25, cy - 8, 13, b);
      if (b.state === "sleep") ellipse(cx, cy + 22, 8, 6 + br, "#2b2d33");
      else { ctx.strokeStyle = "#2b2d33"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy + 32, 16, Math.PI + 0.4, -0.4); ctx.stroke(); }
    } else if (b.type === "crabe") {
      const c1 = fw ? "#fff" : "#7d828d", c2 = fw ? "#fff" : "#969ba6";
      ctx.strokeStyle = c1; ctx.lineWidth = 7; ctx.lineCap = "round";
      for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) {
        const k = Math.sin(time * 14 + i) * (b.state === "move" || b.state === "charge" ? 6 : 0);
        ctx.beginPath(); ctx.moveTo(cx + sd * (30 + i * 14), by - 30); ctx.lineTo(cx + sd * (52 + i * 14), by - 18 + k); ctx.lineTo(cx + sd * (58 + i * 14), by); ctx.stroke();
      }
      const lift = b.state === "prep" ? -20 : 0;
      for (const sd of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(cx + sd * 50, by - 45); ctx.lineTo(cx + sd * 74, by - 70 + lift); ctx.stroke();
        circle(cx + sd * 78, by - 78 + lift, 20, c2);
        ctx.fillStyle = fw ? "#fff" : "#5c6069"; ctx.beginPath(); ctx.moveTo(cx + sd * 78, by - 78 + lift); ctx.lineTo(cx + sd * 100, by - 92 + lift); ctx.lineTo(cx + sd * 98, by - 70 + lift); ctx.fill();
      }
      ctx.lineCap = "butt";
      ellipse(cx, by - 38, 62, 34, c1); ellipse(cx, by - 46, 50, 20, c2);
      ctx.strokeStyle = c1; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx - 18, by - 62); ctx.lineTo(cx - 20, by - 88); ctx.moveTo(cx + 18, by - 62); ctx.lineTo(cx + 20, by - 88); ctx.stroke();
      bossEyes(cx - 20, cx + 20, by - 92, 11, b);
      ctx.strokeStyle = "#2b2d33"; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(cx, by - 26, 12, Math.PI + 0.5, -0.5); ctx.stroke();
    } else if (b.type === "golem") {
      const c1 = fw ? "#fff" : "#6c707b", c2 = fw ? "#fff" : "#8a8e99";
      rrect(cx - 50, by - 30, 34, 30, 8, c1); rrect(cx + 16, by - 30, 34, 30, 8, c1);
      rrect(cx - 72, by - 96, 144, 72, 18, c2);
      rrect(cx - 92, by - 92, 28, 54, 12, c1); rrect(cx + 64, by - 92, 28, 54, 12, c1);
      rrect(cx - 38, by - 124, 76, 40, 14, c1);
      for (const [dx, dy, h] of [[-58, -96, 26], [-44, -98, 18], [52, -96, 24]]) {
        ctx.fillStyle = fw ? "#fff" : "#a9b4d6"; ctx.beginPath(); ctx.moveTo(cx + dx - 7, by + dy); ctx.lineTo(cx + dx, by + dy - h); ctx.lineTo(cx + dx + 7, by + dy); ctx.fill();
      }
      bossEyes(cx - 16, cx + 16, by - 104, 9, b);
      ctx.strokeStyle = "#2b2d33"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - 26, by - 58); ctx.lineTo(cx + 26, by - 58); ctx.stroke();
    } else {   // guimauve
      const c1 = fw ? "#fff" : "#b9bcc6", c2 = fw ? "#fff" : "#d3d5dd";
      rrect(b.x, b.y + 10, b.w, b.h - 10, 34, c1);
      ellipse(cx, b.y + 18, b.w / 2 - 4, 16, c2);
      circle(cx - 40, by - 30, 6, "rgba(120,120,130,0.35)"); circle(cx + 36, by - 22, 5, "rgba(120,120,130,0.35)");
      bossEyes(cx - 24, cx + 24, b.y + 50, 12, b);
      ctx.strokeStyle = "#2b2d33"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, b.y + 88, 12, Math.PI + 0.4, -0.4); ctx.stroke();
    }
    ctx.restore();
    if (b.state === "vuln") for (let i = 0; i < 3; i++) {      // étoiles du tournis
      const a = time * 4 + i * 2.09;
      star(cx + Math.cos(a) * 46, b.y - 14 + Math.sin(a) * 10, 9, "#ffd60a");
    }
  }

  function drawDrop(d) {
    if (d.crystal) {
      ctx.fillStyle = "#b8a8e8"; ctx.beginPath(); ctx.moveTo(d.x, d.y + 10); ctx.lineTo(d.x - 9, d.y - 6); ctx.lineTo(d.x, d.y - 18); ctx.lineTo(d.x + 9, d.y - 6); ctx.fill();
      ctx.globalAlpha = 0.25 + clamp(d.y / GROUND_Y, 0, 1) * 0.35; ellipse(d.x, GROUND_Y - 2, 12, 4, "#4a4f5a"); ctx.globalAlpha = 1;
      return;
    }
    ctx.fillStyle = "#9fb3cc"; ctx.beginPath(); ctx.moveTo(d.x, d.y - 14); ctx.quadraticCurveTo(d.x + 9, d.y, d.x, d.y + 6); ctx.quadraticCurveTo(d.x - 9, d.y, d.x, d.y - 14); ctx.fill();
    ctx.globalAlpha = 0.25 + clamp(d.y / GROUND_Y, 0, 1) * 0.35; ellipse(d.x, GROUND_Y - 2, 12, 4, "#4a4f5a"); ctx.globalAlpha = 1;
  }

  function drawWorld() {
    drawBackground();
    ctx.save();
    ctx.translate(-Math.round(camX), 0);
    drawTiles();
    for (const p of L.plats) drawPlat(p);
    for (const s of L.springs) drawSpring(s);
    for (const c of L.checkpoints) drawCheckpoint(c);
    if (L.goal) drawGoal();
    for (const e of L.enemies) if (e.alive && e.x > camX - 100 && e.x < camX + W + 100) drawGrisou(e);
    if (boss) drawBoss();
    for (const d of drops) drawDrop(d);
    if (bossFight && mode === "play") {   // barrière arc-en-ciel de l'arène
      ctx.globalAlpha = 0.35 + Math.sin(time * 4) * 0.1;
      for (let i = 0; i < 6; i++) { ctx.fillStyle = RAINBOW[i]; ctx.fillRect(barrierX - 14 + i * 2, 0, 2, GROUND_Y); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawGoal() {
    const g = L.goal, cx = g.x + g.w / 2;
    ctx.lineWidth = 9;
    for (let i = 0; i < 6; i++) { ctx.strokeStyle = C(RAINBOW[i]); ctx.beginPath(); ctx.arc(cx, g.y, 120 - i * 9, Math.PI, 0); ctx.stroke(); }
  }

  function drawPouki(px, py, face, sx, sy, alpha) {
    const t = time;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(px, py);
    ctx.scale(face * sx, sy);
    const body = "#b07cff", bodyD = "#8d5bff", air = !P || !P.onGround;
    const runA = P && P.onGround && Math.abs(P.vx) > 20 ? Math.sin(P.run * 1.2) * 5 : 0;
    // queue
    ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(-10, -18); ctx.quadraticCurveTo(-26, -14, -30, -28 + Math.sin(t * 6) * 2); ctx.quadraticCurveTo(-22, -10, -6, -8); ctx.fill();
    star(-30, -29 + Math.sin(t * 6) * 2, 6, "#ff7eb6");
    // pics arc-en-ciel sur le dos
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.72 + i * 0.1), bx = Math.cos(a) * 15, by = -16 - Math.sin(a) * 15;
      ctx.fillStyle = RAINBOW[i]; ctx.beginPath(); ctx.moveTo(bx - 4, by + 1); ctx.lineTo(bx + Math.cos(a) * 7, by - Math.sin(a) * 7); ctx.lineTo(bx + 4, by + 1); ctx.fill();
    }
    // aile
    const flap = air ? Math.sin(t * 22) * 0.6 : Math.sin(t * 3) * 0.15;
    ctx.save(); ctx.translate(-6, -26); ctx.rotate(-0.6 + flap);
    ellipse(-8, -4, 12, 7, "#7ee8fa"); ellipse(-6, -3, 7, 4, "#c9f7ff"); ctx.restore();
    // pattes
    ellipse(-6 + runA, -3, 6.5, 4.5, bodyD); ellipse(7 - runA, -3, 6.5, 4.5, bodyD);
    // corps et ventre
    ellipse(0, -16, 15, 14.5, body);
    ellipse(4, -13, 9, 10, "#ffe58a");
    ctx.strokeStyle = "#f5c94a"; ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-1, -19 + i * 5); ctx.lineTo(9, -19 + i * 5); ctx.stroke(); }
    // tête
    circle(8, -32, 13, body);
    ellipse(18, -28.5, 9, 7, "#c79bff");
    circle(23, -30, 1.4, "#5a3a99");
    // cornes
    ctx.fillStyle = "#ffd60a";
    ctx.beginPath(); ctx.moveTo(1, -40); ctx.lineTo(-1, -50); ctx.lineTo(6, -43); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, -44); ctx.lineTo(10, -54); ctx.lineTo(14, -44); ctx.fill();
    // œil (avec clignement)
    const blink = eyesClosed || (t % 3.2) < 0.12;
    if (blink) { ctx.strokeStyle = "#2a1a40"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, -35); ctx.lineTo(16, -35); ctx.stroke(); }
    else { ellipse(12, -35, 5, 6, "#ffffff"); circle(13.5, -34.5, 3, "#2a1a40"); circle(14.5, -36, 1.2, "#ffffff"); }
    // joue et sourire
    ctx.globalAlpha = alpha * 0.6; circle(9, -26, 3.2, "#ff8fab"); ctx.globalAlpha = alpha;
    ctx.strokeStyle = "#5a3a99"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(17, -26, 4, 0.3, Math.PI - 0.6); ctx.stroke();
    ctx.restore();
  }

  function drawColorSplatsClip() {
    ctx.save();
    ctx.translate(-Math.round(camX), 0);
    ctx.beginPath();
    for (const s of splats) {
      if (s.x + s.R < camX || s.x - s.R > camX + W || s.r < 2) continue;
      const n = s.pts.length;
      for (let i = 0; i <= n; i++) {
        const a = i / n * Math.PI * 2, rr = s.r * s.pts[i % n];
        const x = s.x + Math.cos(a) * rr, y = s.y + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }
    ctx.restore();
    ctx.clip();
  }

  function drawHUD() {
    for (let i = 0; i < MAX_HEARTS; i++) {
      const x = 34 + i * 44, y = 18;
      heartPath(x, y, 34);
      ctx.fillStyle = i < P.hearts ? "#ff4d6d" : "rgba(0,0,0,0.25)"; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff"; ctx.stroke();
      if (i < P.hearts) circle(x - 7, y + 10, 3.5, "rgba(255,255,255,0.7)");
    }
    // gemmes : icône + nombre
    const gx = 34, gy = 82;
    gemShape(gx, gy, 16, RAINBOW[Math.floor(time * 2) % 6]);
    ctx.font = "bold 30px system-ui, sans-serif"; ctx.textBaseline = "middle"; ctx.lineWidth = 6; ctx.strokeStyle = "#ffffff"; ctx.fillStyle = "#6a3fd6";
    ctx.strokeText(String(collected), gx + 24, gy + 2); ctx.fillText(String(collected), gx + 24, gy + 2);
    // progression dans le monde : un point par niveau
    const nl = boss ? 0 : WORLDS[worldIdx].niveaux.length;
    for (let i = 0; i < nl; i++) {
      const x = 400 + i * 26, y = 38, cur = i === levelIdx;
      circle(x, y, cur ? 10 + Math.sin(time * 5) * 1.5 : 8, "#ffffff");
      circle(x, y, cur ? 7 : 5.5, i < levelIdx ? "#ffd60a" : cur ? "#a66bff" : "#d8d2ea");
      if (i === nl - 1 && i !== levelIdx) star(x, y, 5, "#ffffff");
    }
    // jauge de temps (soleil qui se vide), seulement si le parent a fixé une durée
    if (TM.limited()) {
      const f = clamp(TM.fraction(), 0, 1), x = 290, y = 38, low = TM.remaining() < 60;
      const r = low ? 20 + Math.abs(Math.sin(time * 5)) * 4 : 20;
      circle(x, y, r + 4, "#ffffff");
      circle(x, y, r, "#c9cbe0");
      if (f > 0) { ctx.fillStyle = low ? "#ff9f1c" : "#ffd60a"; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.closePath(); ctx.fill(); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + time * 0.3; circle(x + Math.cos(a) * (r + 9), y + Math.sin(a) * (r + 9), 2.5, f > i / 8 ? "#ffd60a" : "#ffffff"); }
    }
    // vies du boss
    if (boss && boss.state !== "pop") {
      for (let i = 0; i < 3; i++) {
        const x = W / 2 - 50 + i * 50, y = 34, on = i < boss.hp;
        ctx.globalAlpha = on ? 1 : 0.3;
        circle(x - 10, y + 3, 11, "#6f7480"); circle(x + 10, y + 3, 11, "#6f7480"); circle(x, y - 4, 14, "#828794");
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      if (p.zz) { ctx.font = "bold 22px system-ui, sans-serif"; ctx.fillStyle = "#ffffff"; ctx.fillText("z", p.x, p.y); }
      else if (p.star) star(p.x, p.y, p.s * 1.4, p.c);
      else circle(p.x, p.y, p.s, p.c);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayButton(x, y, r, replay) {
    const pulse = 1 + Math.sin(time * 4) * 0.06;
    ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse);
    circle(0, 6, r, "rgba(0,0,0,0.2)");
    circle(0, 0, r, "#4cd964"); circle(0, 0, r - 7, "#5ee87a");
    ctx.lineWidth = 6; ctx.strokeStyle = "#ffffff"; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffffff";
    if (replay) {
      ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(0, 0, r * 0.45, -0.3, Math.PI * 1.45); ctx.stroke(); ctx.lineCap = "butt";
      ctx.beginPath(); ctx.moveTo(r * 0.45 + 14, -r * 0.1); ctx.lineTo(r * 0.45 - 14, -r * 0.1); ctx.lineTo(r * 0.45, -r * 0.1 - 18); ctx.fill();
      ctx.beginPath(); const ax = r * 0.43, ay = -r * 0.13; ctx.moveTo(ax - 13, ay - 2); ctx.lineTo(ax + 13, ay - 2); ctx.lineTo(ax, ay + 16); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.42); ctx.lineTo(r * 0.48, 0); ctx.lineTo(-r * 0.3, r * 0.42); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function render() {
    ctx.setTransform(baseTransform[0], 0, 0, baseTransform[3], 0, 0);
    if (mode === "map") { drawMap(); return; }
    if (mode === "bye") { drawMap(); drawSleep(); if (modeT > 1) drawPlayButton(W / 2, 470, 42, false); return; }
    if (mode === "dodo" && prevMode === "map") { drawMap(); drawSleep(); return; }
    ctx.save();
    if (shake > 0) ctx.translate(rand(-1, 1) * shake * 14, rand(-1, 1) * shake * 14);

    // 1) monde en gris (qui se colore un peu avec les gemmes)
    const progress = L.totalGems ? collected / L.totalGems : 0;
    const base = 0.1 + progress * 0.35;
    const greyT = base + (1 - base) * finalColor;
    if (greyT < 0.995) {
      PASS_T = greyT; drawWorld();
      // 2) les éclaboussures de couleur révèlent le monde en couleurs
      ctx.save(); drawColorSplatsClip(); PASS_T = 1; drawWorld(); ctx.restore();
    } else { PASS_T = 1; drawWorld(); }
    PASS_T = 1;

    // 3) éléments toujours en couleur
    ctx.save(); ctx.translate(-Math.round(camX), 0);
    for (const g of L.gems) {
      if (g.got || g.x < camX - 40 || g.x > camX + W + 40) continue;
      const y = g.y + Math.sin(time * 3 + g.ph) * 4;
      ctx.globalAlpha = 0.3; circle(g.x, y, 16, g.c); ctx.globalAlpha = 1;
      gemShape(g.x, y, 13, g.c);
      if ((time * 2 + g.ph) % 3 < 0.25) star(g.x + 8, y - 10, 5, "#ffffff");
    }
    for (const h of L.hearts) {
      if (h.got) continue;
      const y = h.y - 14 + Math.sin(time * 3) * 4;
      heartPath(h.x, y, 30 + Math.sin(time * 6) * 2); ctx.fillStyle = "#ff4d6d"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.stroke();
    }
    for (const b of butterflies) {
      const f = Math.abs(Math.sin(b.t * 16));
      ellipse(b.x - 7 * f, b.y, 8 * f + 1, 6, b.c); ellipse(b.x + 7 * f, b.y, 8 * f + 1, 6, b.c); ellipse(b.x, b.y, 2, 6, "#5a3a99");
    }
    if (mode !== "title") {
      const blinkHide = P.inv > 0 && Math.floor(P.inv * 12) % 2 === 0;
      drawPouki(P.x + P.w / 2, P.y + P.h, P.face, P.sx, P.sy, blinkHide ? 0.35 : 1);
    }
    drawParticles();
    ctx.restore();
    ctx.restore();

    if (flash > 0) { ctx.fillStyle = "rgba(255,255,255," + flash + ")"; ctx.fillRect(0, 0, W, H); }

    if (mode === "title") drawTitle();
    else if (mode === "dodo") drawSleep();
    else {
      drawHUD();
      if (mode === "win" && modeT > 3) drawPlayButton(W / 2, H / 2 - 20, 60, false);
    }
  }

  /* ---------- Carte des mondes ---------- */
  const ISLES = [{ x: 130, y: 330 }, { x: 310, y: 230 }, { x: 490, y: 330 }, { x: 670, y: 230 }, { x: 850, y: 330 }];
  function drawMap() {
    PASS_T = 1;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#7fd3ff"); g.addColorStop(0.75, "#cdeeff"); g.addColorStop(1, "#ffe3f3");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) {
      const x = ((i * 230 + time * 15) % (W + 200)) - 100, y = 70 + (i % 3) * 50;
      ctx.globalAlpha = 0.85; circle(x, y, 22, "#fff"); circle(x + 24, y - 8, 26, "#fff"); circle(x + 50, y, 20, "#fff"); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = "#9fdcff"; ctx.fillRect(0, 430, W, H - 430);
    ctx.strokeStyle = "#d6f2ff"; ctx.lineWidth = 3;
    for (let r = 0; r < 3; r++) { ctx.beginPath(); for (let x = 0; x <= W; x += 16) ctx.lineTo(x, 450 + r * 28 + Math.sin(x * 0.04 + time * 2 + r) * 3); ctx.stroke(); }
    // chemin pointillé entre les îles
    for (let i = 0; i < ISLES.length - 1; i++) {
      const a = ISLES[i], b = ISLES[i + 1], open = i + 1 <= save.debloque;
      for (let k = 1; k < 9; k++) { const t = k / 9; circle(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * 30, 5, open ? "#ffffff" : "rgba(255,255,255,0.35)"); }
    }
    for (let i = 0; i < ISLES.length; i++) drawIsle(i);
    // Pouki sur l'île choisie
    const s = ISLES[mapSel], hop = Math.abs(Math.sin(time * 4)) * 14;
    ctx.globalAlpha = 0.2; ellipse(s.x + 22, s.y - 2, 22 - hop * 0.4, 5, "#000"); ctx.globalAlpha = 1;
    drawPouki(s.x + 22, s.y - 2 - hop, 1, 1.5, 1.5, 1);
    // niveaux du monde choisi
    const nl = WORLDS[mapSel].niveaux.length;
    for (let i = 0; i < nl; i++) {
      const done = save.finis[mapSel] || (save.monde === mapSel && i < save.niveau);
      const x = s.x - (nl - 1) * 13 + i * 26, y = s.y + 54;
      circle(x, y, 9, "#ffffff"); circle(x, y, 6.5, done ? "#ffd60a" : "#d8d2ea");
    }
    drawPlayButton(W / 2, 478, 42, false);
    ctx.save(); drawParticles(); ctx.restore();
  }
  function drawIsle(i) {
    const th = THEMES[WORLDS[i].theme], s = ISLES[i], locked = i > save.debloque;
    if (i === mapSel) { ctx.globalAlpha = 0.35 + Math.sin(time * 4) * 0.15; ellipse(s.x, s.y + 6, 92, 34, "#ffffff"); ctx.globalAlpha = 1; }
    PASS_T = locked ? 0.05 : 1;
    ctx.save(); ctx.translate(s.x, s.y + 18); ctx.scale(1, 0.55); circle(0, 0, 70, C(th.terreD)); ctx.restore();
    ellipse(s.x, s.y + 8, 74, 24, C(th.terre));
    ellipse(s.x, s.y, 72, 20, C(th.dessus));
    drawTree(th.arbre, s.x - 28, s.y + 4, i * 3 + 1);
    PASS_T = 1;
    if (locked) {
      rrect(s.x - 14, s.y - 46, 28, 24, 6, "#8a8f99");
      ctx.strokeStyle = "#8a8f99"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(s.x, s.y - 46, 9, Math.PI, 0); ctx.stroke();
      circle(s.x, s.y - 35, 4, "#5d6169");
    }
    if (save.finis[i]) { ctx.save(); ctx.translate(s.x + 52, s.y - 46); ctx.rotate(Math.sin(time * 2) * 0.2); star(0, 0, 16, "#ffd60a"); ctx.restore(); }
  }
  function mapPick(i) {
    if (i < 0 || i >= ISLES.length) return;
    if (i > save.debloque) { A.play("drop"); return; }
    if (i === mapSel) enterWorld(i); else { mapSel = i; A.play("jump"); }
  }

  function drawSleep() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "rgba(20,16,60,0.94)"); g.addColorStop(1, "rgba(60,40,110,0.94)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.5 + i));
      star(hash(i) * W, hash(i + 99) * H * 0.6, 2 + hash(i + 7) * 3, "#fff7c2");
    }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(785, 100, 55, 0, Math.PI * 2); ctx.clip("evenodd"); circle(760, 120, 60, "#fff3b0"); ctx.restore();
    // petit nuage-lit
    circle(W / 2 - 70, 380, 40, "#ffffff"); circle(W / 2, 360, 55, "#ffffff"); circle(W / 2 + 70, 380, 40, "#ffffff");
    ellipse(W / 2, 395, 120, 28, "#ffd1ec");
    eyesClosed = true;
    const breath = 1 + Math.sin(time * 1.8) * 0.03;
    drawPouki(W / 2, 352, 1, 2.2 * breath, 2.2 / breath, 1);
    eyesClosed = false;
    ctx.save(); ctx.translate(-camX, 0); drawParticles(); ctx.restore();
  }

  function drawTitle() {
    ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.fillRect(0, 0, W, H);
    // arc-en-ciel
    ctx.lineWidth = 16;
    for (let i = 0; i < 6; i++) { ctx.strokeStyle = RAINBOW[i]; ctx.beginPath(); ctx.arc(W / 2, 330, 250 - i * 16, Math.PI, 0); ctx.stroke(); }
    // gemmes qui tournent
    for (let i = 0; i < 6; i++) { const a = time * 1.2 + i / 6 * Math.PI * 2; gemShape(W / 2 + Math.cos(a) * 150, 250 + Math.sin(a) * 50, 14, RAINBOW[i]); }
    // Pouki en grand
    const hop = Math.abs(Math.sin(time * 3)) * 25;
    ctx.globalAlpha = 0.2; ellipse(W / 2, 312, 50 - hop * 0.5, 9, "#000"); ctx.globalAlpha = 1;
    drawPouki(W / 2, 310 - hop, 1, 2.6, 2.6, 1);
    drawPlayButton(W / 2, 430, 55, false);
  }

  /* ---------- Démarrage ---------- */
  function begin() {
    A.init(); A.startMusic(); A.play("start");
    goMap(save.monde);
  }
  function goMap(sel, unlocked) {
    mode = "map"; modeT = 0; particles = [];
    mapSel = clamp(sel == null ? save.monde : sel, 0, save.debloque);
    A.setPitch(1);
    if (unlocked) { const s = ISLES[mapSel]; burst(s.x, s.y - 20, 60, RAINBOW, { star: true, up: 150, g: 200 }); A.play("checkpoint"); }
    if (TM.expired()) goToSleep();
  }
  function enterWorld(w) {
    A.play("start");
    if (save.monde === w && save.niveau < WORLDS[w].niveaux.length) startLevel(w, save.niveau, save.cp);
    else startLevel(w, 0, -1);
    mode = "play";
    if (TM.expired()) goToSleep();
  }

  function goToSleep() {
    prevMode = mode === "dodo" ? prevMode : mode;
    mode = "dodo"; modeT = 0; particles = []; drops = [];
    A.stopMusic(); A.play("dodo");
  }

  let last = performance.now(), acc = 0;
  function handleInput() {
    if (mode === "title") { if (I.pressed.any) begin(); }
    else if (mode === "bye") { if (modeT > 1 && I.pressed.any) begin(); }
    else if (mode === "map" && !TM.isOpen()) {
      if (I.pressed.left && mapSel > 0) { mapSel--; A.play("jump"); }
      if (I.pressed.right && mapSel < save.debloque) { mapSel++; A.play("jump"); }
      if (I.pressed.jump || I.pressed.dash || I.pressed.any && !I.state.left && !I.state.right) enterWorld(mapSel);
    }
    else if (P) { if (I.pressed.jump) P.jumpBuf = 0.13; if (I.pressed.dash) P.dashBuf = 0.12; }
  }
  function frame(now) {
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.1) dt = 0.1;
    acc += dt * (window.POUKI_SPEED || 1);      // POUKI_SPEED : accélération pour les tests automatiques
    let polled = false;
    while (acc >= STEP) {
      if (!polled || window.PoukiBot) { I.poll(); handleInput(); polled = true; }
      update(STEP); acc -= STEP;
    }
    if (!polled) { I.poll(); handleInput(); }
    A.tick();
    if (document.body.dataset.mode !== mode) document.body.dataset.mode = mode;   // le CSS cache les boutons tactiles hors du jeu
    if (homeBtn) { const show = mode !== "title" && mode !== "map" && !(mode === "dodo" && prevMode === "map"); if (show !== homeShown) { homeShown = show; homeBtn.style.display = show ? "" : "none"; } }
    render();
    requestAnimationFrame(frame);
  }

  // Interface : son, plein écran, tap pour commencer
  canvas.addEventListener("pointerdown", e => {
    A.init();
    if (TM.isOpen()) return;
    const r = canvas.getBoundingClientRect(), lx = (e.clientX - r.left) / r.width * W, ly = (e.clientY - r.top) / r.height * H;
    if (mode === "title") begin();
    else if (mode === "bye") { if (modeT > 1) begin(); }
    else if (mode === "map") {
      if (Math.hypot(lx - W / 2, ly - 478) < 48) { enterWorld(mapSel); return; }
      for (let i = 0; i < ISLES.length; i++) if (Math.hypot(lx - ISLES[i].x, (ly - ISLES[i].y) * 1.3) < 85) { mapPick(i); return; }
    }
    else if (mode === "win" && modeT > 3) leaveWin();
  });
  // Quitter (écran titre et carte) : deux appuis, pour éviter les sorties par erreur
  const quitBtn = document.getElementById("quit");
  let quitTimer = 0;
  if (quitBtn) quitBtn.addEventListener("click", e => {
    e.stopPropagation();
    if (!quitBtn.classList.contains("armed")) {
      quitBtn.classList.add("armed"); A.init(); A.play("drop");
      clearTimeout(quitTimer); quitTimer = setTimeout(() => quitBtn.classList.remove("armed"), 3000);
      return;
    }
    quitBtn.classList.remove("armed");
    post({ type: "pouki:quitter" });            // Super CP peut fermer le jeu ou revenir à son menu
    A.stopMusic(); A.play("dodo");
    mode = "bye"; modeT = 0; particles = [];
    const appWindow = window.opener || (window.matchMedia && window.matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches);
    if (window.parent === window && appWindow) { try { window.close(); } catch (_) {} }   // appli installée ou fenêtre ouverte par script
  });
  const homeBtn = document.getElementById("home");
  let homeShown = true;
  if (homeBtn) homeBtn.addEventListener("click", e => { e.stopPropagation(); A.init(); goMap(worldIdx); });
  const muteBtn = document.getElementById("mute");
  if (muteBtn) muteBtn.addEventListener("click", e => { e.stopPropagation(); A.init(); muteBtn.classList.toggle("off", A.toggleMute()); });
  const fsBtn = document.getElementById("fullscreen");
  if (fsBtn) {
    const el = document.documentElement;
    if (!el.requestFullscreen && !el.webkitRequestFullscreen) fsBtn.style.display = "none";
    fsBtn.addEventListener("click", e => {
      e.stopPropagation();
      try {
        if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        else { const p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if (p && p.catch) p.catch(() => {}); }
      } catch (_) {}
    });
  }
  // L'audio ne peut démarrer qu'après un geste de l'utilisateur
  ["keydown", "pointerdown", "touchend"].forEach(ev => window.addEventListener(ev, () => A.init(), { passive: true }));
  document.addEventListener("visibilitychange", () => { last = performance.now(); });

  I.setupTouch(document);
  startLevel(save.monde, 0, -1, true);   // décor du titre
  requestAnimationFrame(frame);

  // Accès pour les tests et l'intégration
  window.Pouki = { get mode() { return mode; }, get player() { return P; }, get level() { return L; }, get boss() { return boss; }, get collected() { return collected; },
    get world() { return worldIdx; }, get levelIndex() { return levelIdx; }, get save() { return save; }, begin, enterWorld, goMap,
    jouer(w, l, cp) { startLevel(w, l, cp == null ? -1 : cp); mode = "play"; } };

  // Commandes pour l'espace parent (js/temps.js)
  window.PoukiGame = {
    mondes: () => WORLDS.map(w => w.nom),
    etat: () => JSON.parse(JSON.stringify(save)),
    toutDebloquer() { save.debloque = WORLDS.length - 1; writeSave(); if (mode === "map") goMap(mapSel); },
    allerAuMonde(w) {
      save.debloque = Math.max(save.debloque, w); save.monde = w; save.niveau = 0; save.cp = -1; writeSave();
      A.init(); A.startMusic(); mapSel = w; enterWorld(w);
    },
    effacer() { Object.assign(save, NEW_SAVE()); writeSave(); if (mode !== "title") goMap(0); }
  };
})();

/* Temps de jeu contrôlé par le parent.
   - Réglage local : espace parent (bouton cadenas, protégé par un calcul), enregistré dans le navigateur.
   - Réglage par un logiciel hôte (ex. Super CP), prioritaire sur le réglage local :
       * paramètre d'URL : index.html?temps=20   (minutes par jour, 0 = illimité)
                           &parent=0             (cache le bouton cadenas)
       * message : iframe.contentWindow.postMessage({ type: "pouki:config", temps: 20, parent: false, remiseAZero: true }, "*")
   - Messages envoyés à l'hôte : "pouki:pret", "pouki:temps-ecoule" (et, depuis game.js, "pouki:monde-termine", "pouki:jeu-termine"). */
(function () {
  "use strict";
  const KEY = "pouki.temps.v1";
  const CHOIX = [0, 10, 15, 20, 30, 45, 60];

  function today() { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (_) {} }

  const data = Object.assign({ limite: 0, jour: today(), utilise: 0 }, load());
  let hostLimit = null, showParent = true, expiredSent = false, open = false, saveT = 0;

  // Configuration par l'URL
  try {
    const q = new URLSearchParams(location.search);
    if (q.has("temps")) { const v = parseFloat(q.get("temps")); if (v >= 0) hostLimit = v; }
    if (q.get("parent") === "0") showParent = false;
  } catch (_) {}

  function rollDay() { if (data.jour !== today()) { data.jour = today(); data.utilise = 0; expiredSent = false; save(); } }
  function limitMin() { return hostLimit != null ? hostLimit : data.limite; }
  function remaining() { rollDay(); const l = limitMin(); return l > 0 ? Math.max(0, l * 60 - data.utilise) : Infinity; }
  function post(msg) { try { if (window.parent && window.parent !== window) window.parent.postMessage(msg, "*"); } catch (_) {} }

  /* ---------- Installation (bouton réservé à l'espace parent) ---------- */
  let installEvt = null;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; showInstall(); });
  window.addEventListener("appinstalled", () => { installEvt = null; showInstall(); });
  function showInstall() {
    const box = document.getElementById("installBox");
    if (!box) return;
    const standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches) || navigator.standalone;
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const share = '<svg viewBox="0 0 24 24" fill="none" stroke="#2f7cf6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11v9h12v-9"/></svg>';
    box.innerHTML = "";
    if (standalone) { box.textContent = "Le jeu est installé sur cet appareil : il fonctionne sans internet."; return; }
    if (window.parent !== window) { box.textContent = "Le jeu est intégré dans un autre logiciel : il s'installe avec lui."; return; }
    if (installEvt) {
      const b = document.createElement("button"); b.type = "button"; b.textContent = "Installer Pouki sur cet appareil";
      b.addEventListener("click", async () => { const ev = installEvt; installEvt = null; ev.prompt(); try { await ev.userChoice; } catch (_) {} showInstall(); });
      box.appendChild(b);
      box.appendChild(document.createTextNode(" Une fois installé, le jeu s'ouvre comme une application et fonctionne sans internet."));
    } else if (ios) {
      box.innerHTML = "Sur iPhone ou iPad, dans Safari : touchez " + share + " <b>Partager</b>, puis <b>Sur l'écran d'accueil</b>. Le jeu fonctionnera ensuite sans internet.";
    } else {
      box.innerHTML = "Ouvrez le menu du navigateur (<b>⋮</b>) puis <b>Installer l'application</b> ou <b>Ajouter à l'écran d'accueil</b>. Sur ordinateur, une icône d'installation apparaît aussi dans la barre d'adresse.";
    }
  }

  /* ---------- Interface parent ---------- */
  const $ = id => document.getElementById(id);
  let answer = 0, typed = "";

  function newQuestion() {
    const a = 3 + (Math.random() * 7 | 0), b = 3 + (Math.random() * 7 | 0);
    answer = a * b; typed = "";
    $("pq").textContent = a + " × " + b + " = ?";
    $("pa").textContent = " "; $("pa").classList.remove("bad");
  }
  function showGate() { open = true; $("parent").hidden = false; $("gate").hidden = false; $("settings").hidden = true; newQuestion(); }
  function close() { open = false; $("parent").hidden = true; save(); }
  function digit(d) {
    if (typed.length >= 3) return;
    typed += d; $("pa").textContent = typed;
    if (parseInt(typed, 10) === answer) { showSettings(); }
    else if (typed.length >= String(answer).length) {
      $("pa").classList.add("bad");
      setTimeout(newQuestion, 600);
    }
  }
  function fmt(sec) { const m = Math.floor(sec / 60); return m + " min"; }
  function showSettings() {
    $("gate").hidden = true; $("settings").hidden = false;
    const box = $("choix"); box.innerHTML = "";
    const locked = hostLimit != null;
    CHOIX.forEach(m => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = m === 0 ? "Illimité" : m + " min";
      if (limitMin() === m) b.classList.add("sel");
      b.disabled = locked;
      b.addEventListener("click", () => { data.limite = m; save(); expiredSent = false; showSettings(); });
      box.appendChild(b);
    });
    $("hostnote").hidden = !locked;
    if (locked) $("hostnote").textContent = "Durée fixée par le logiciel qui contient le jeu : " + (hostLimit > 0 ? hostLimit + " min par jour" : "illimitée") + ".";
    showWorlds();
    showInstall();
    rollDay();
    const r = remaining();
    $("used").textContent = "Aujourd'hui : " + fmt(data.utilise) + " joué" + (r === Infinity ? "." : ", reste " + fmt(r + 59) + ".");
  }

  function showWorlds() {
    const G = window.PoukiGame, box = $("mondes");
    if (!G || !box) return;
    const st = G.etat(); box.innerHTML = "";
    G.mondes().forEach((nom, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = (i + 1) + ". " + nom;
      if (st.finis[i]) b.classList.add("done");
      if (i > st.debloque) b.classList.add("locked");
      b.addEventListener("click", () => { close(); G.allerAuMonde(i); });
      box.appendChild(b);
    });
  }
  let wipeArmed = false;

  function setupUI() {
    const btn = $("parentBtn");
    if (!btn) return;
    if (!showParent) btn.style.display = "none";
    btn.addEventListener("click", e => { e.stopPropagation(); showGate(); });
    $("parent").addEventListener("pointerdown", e => e.stopPropagation());
    $("pad").querySelectorAll("button").forEach(b => b.addEventListener("click", () => digit(b.textContent)));
    $("pclose").addEventListener("click", close);
    $("pclose2").addEventListener("click", close);
    $("unlockAll").addEventListener("click", () => { if (window.PoukiGame) window.PoukiGame.toutDebloquer(); showWorlds(); });
    $("wipe").addEventListener("click", () => {
      if (!wipeArmed) { wipeArmed = true; $("wipe").textContent = "Sûr ? Cliquer encore pour effacer"; setTimeout(() => { wipeArmed = false; $("wipe").textContent = "Effacer la progression"; }, 4000); return; }
      wipeArmed = false; $("wipe").textContent = "Effacer la progression";
      if (window.PoukiGame) window.PoukiGame.effacer(); showWorlds();
    });
    $("reset").addEventListener("click", () => { data.utilise = 0; expiredSent = false; save(); showSettings(); });
    window.addEventListener("keydown", e => {
      if (!open) return;
      if (/^\d$/.test(e.key) && !$("gate").hidden) digit(e.key);
      if (e.key === "Escape") close();
      e.stopPropagation();
    }, true);
  }

  // Configuration par message de l'hôte
  window.addEventListener("message", e => {
    const m = e.data;
    if (!m || m.type !== "pouki:config") return;
    if (typeof m.temps === "number" && m.temps >= 0) hostLimit = m.temps;
    if (m.temps === null) hostLimit = null;
    if (typeof m.parent === "boolean") { showParent = m.parent; const b = $("parentBtn"); if (b) b.style.display = showParent ? "" : "none"; }
    if (m.remiseAZero) { data.utilise = 0; save(); }
    expiredSent = false;
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setupUI); else setupUI();
  post({ type: "pouki:pret" });

  window.PoukiTime = {
    /* appelé par le jeu pendant qu'on joue ; renvoie true si le temps est écoulé */
    tick(dt) {
      rollDay();
      data.utilise += dt;
      saveT += dt; if (saveT > 5) { saveT = 0; save(); }
      const r = remaining();
      if (r <= 0 && !expiredSent) { expiredSent = true; save(); post({ type: "pouki:temps-ecoule", minutes: limitMin() }); }
      return r <= 0;
    },
    expired() { return remaining() <= 0; },
    remaining,
    fraction() { const l = limitMin(); return l > 0 ? remaining() / (l * 60) : 1; },
    limited() { return limitMin() > 0; },
    isOpen() { return open; }
  };
})();

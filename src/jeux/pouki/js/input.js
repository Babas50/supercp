/* Contrôles : clavier, manette (API Gamepad) et boutons tactiles. */
(function () {
  "use strict";
  const keys = new Set();
  const touch = { left: false, right: false, jump: false, dash: false };
  const state = { left: false, right: false, jump: false, dash: false, any: false };
  const prev = { jump: false, dash: false, any: false, left: false, right: false };
  const pressed = { jump: false, dash: false, any: false, left: false, right: false };
  let usingTouch = false;

  const K_LEFT = ["ArrowLeft", "KeyA", "KeyQ"];
  const K_RIGHT = ["ArrowRight", "KeyD"];
  const K_JUMP = ["Space", "ArrowUp", "KeyW", "KeyZ", "KeyJ"];
  const K_DASH = ["ShiftLeft", "ShiftRight", "KeyX", "KeyK"];
  const GAME_KEYS = new Set([...K_LEFT, ...K_RIGHT, ...K_JUMP, ...K_DASH, "ArrowDown", "Enter"]);

  window.addEventListener("keydown", e => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener("keyup", e => keys.delete(e.code));
  window.addEventListener("blur", () => { keys.clear(); for (const k in touch) touch[k] = false; });

  function setupTouch(root) {
    const pad = root.querySelector("#touch");
    if (!pad) return;
    const show = () => { if (!usingTouch) { usingTouch = true; pad.classList.add("on"); document.body.classList.add("touch"); } };
    window.addEventListener("touchstart", show, { passive: true });
    window.addEventListener("pointerdown", e => { if (e.pointerType === "touch") show(); });
    pad.querySelectorAll("[data-btn]").forEach(b => {
      const name = b.dataset.btn;
      const down = e => { e.preventDefault(); touch[name] = true; b.classList.add("down"); try { b.setPointerCapture(e.pointerId); } catch (_) {} };
      const up = e => { e.preventDefault(); touch[name] = false; b.classList.remove("down"); };
      b.addEventListener("pointerdown", down);
      b.addEventListener("pointerup", up);
      b.addEventListener("pointercancel", up);
      b.addEventListener("lostpointercapture", up);
      b.addEventListener("contextmenu", e => e.preventDefault());
    });
  }

  function anyKey(list) { for (const k of list) if (keys.has(k)) return true; return false; }

  function poll() {
    let gl = false, gr = false, gj = false, gd = false, ga = false;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || !p.connected) continue;
      const ax = p.axes[0] || 0;
      const b = i => !!(p.buttons[i] && p.buttons[i].pressed);
      if (ax < -0.35 || b(14)) gl = true;
      if (ax > 0.35 || b(15)) gr = true;
      if (b(0) || b(3) || b(12)) gj = true;          // A (ou Y, ou croix haut)
      if (b(2) || b(1) || b(4) || b(5) || b(6) || b(7)) gd = true; // X (ou B, gâchettes)
      for (let i = 0; i < p.buttons.length; i++) if (b(i)) ga = true;
    }
    state.left = anyKey(K_LEFT) || gl || touch.left;
    state.right = anyKey(K_RIGHT) || gr || touch.right;
    state.jump = anyKey(K_JUMP) || gj || touch.jump;
    state.dash = anyKey(K_DASH) || gd || touch.dash;
    state.any = state.jump || state.dash || keys.has("Enter") || ga;
    if (window.PoukiBot) window.PoukiBot(state);   // pilote automatique (tests uniquement)
    for (const k of ["jump", "dash", "any", "left", "right"]) { pressed[k] = state[k] && !prev[k]; prev[k] = state[k]; }
  }

  window.PoukiInput = { state, pressed, poll, setupTouch, isTouch: () => usingTouch };
})();

/* Sons de Pouki : tout est synthétisé en WebAudio, aucun fichier externe. */
(function () {
  "use strict";
  let ctx = null, master = null, sfxBus = null, musicBus = null, noiseBuf = null;
  let muted = false, pitch = 1;
  let musicOn = false, nextNoteTime = 0, step = 0;

  function init() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.16; musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function tone(type, f0, f1, dur, vol, delay, bus) {
    if (!ctx) return;
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || sfxBus);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noise(dur, vol, f0, f1, delay) {
    if (!ctx) return;
    const t = ctx.currentTime + (delay || 0);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const flt = ctx.createBiquadFilter(); flt.type = "bandpass"; flt.Q.value = 1.2;
    flt.frequency.setValueAtTime(f0, t);
    flt.frequency.exponentialRampToValueAtTime(f1 || f0, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(flt); flt.connect(g); g.connect(sfxBus);
    s.start(t); s.stop(t + dur + 0.05);
  }

  const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1568, 1760];

  const sfx = {
    jump()   { tone("square", 330, 660, 0.14, 0.12); },
    jump2()  { tone("square", 500, 1000, 0.14, 0.11); tone("sine", 1000, 1500, 0.1, 0.08, 0.04); },
    gem(n)   { const f = PENTA[Math.min(n, PENTA.length - 1)]; tone("sine", f, f, 0.18, 0.22); tone("triangle", f * 2, f * 2, 0.12, 0.08, 0.05); },
    stomp()  { tone("square", 220, 110, 0.12, 0.15); tone("sine", 600, 1200, 0.12, 0.12, 0.05); },
    dash()   { noise(0.25, 0.35, 600, 4000); tone("sawtooth", 200, 800, 0.2, 0.05); },
    spring() { tone("sine", 200, 900, 0.35, 0.22); tone("triangle", 150, 600, 0.3, 0.1); },
    hurt()   { tone("triangle", 500, 180, 0.35, 0.2); },
    fall()   { tone("sine", 800, 150, 0.6, 0.18); },
    heart()  { [660, 880, 1320].forEach((f, i) => tone("sine", f, f, 0.15, 0.18, i * 0.08)); },
    checkpoint() { [523, 659, 784, 1046].forEach((f, i) => tone("triangle", f, f, 0.22, 0.18, i * 0.09)); },
    land()   { noise(0.06, 0.12, 300, 200); },
    bossRoar() { tone("sawtooth", 140, 70, 0.9, 0.18); noise(0.8, 0.2, 400, 150); },
    bossHit()  { tone("square", 300, 120, 0.3, 0.2); tone("sine", 900, 1800, 0.25, 0.15, 0.1); },
    drop()   { tone("sine", 1200, 500, 0.15, 0.06); },
    pop()    { noise(0.35, 0.4, 2500, 300); tone("sine", 300 + Math.random() * 500, 80, 0.3, 0.1); },
    whistle(){ tone("sine", 400, 1400 + Math.random() * 400, 0.5, 0.05); },
    win() {
      const m = [523, 659, 784, 1046, 784, 1046, 1318, 1568];
      m.forEach((f, i) => { tone("square", f, f, 0.2, 0.09, i * 0.13); tone("sine", f / 2, f / 2, 0.22, 0.12, i * 0.13); });
    },
    dodo()   { [784, 659, 523, 392, 330].forEach((f, i) => tone("sine", f, f, 0.5, 0.15, i * 0.35)); },
    start()  { [392, 523, 659, 784].forEach((f, i) => tone("triangle", f, f, 0.15, 0.18, i * 0.07)); }
  };

  /* Petite musique en boucle (gamme pentatonique joyeuse) */
  const MEL = [0, 2, 4, 2, 5, 4, 2, -1, 0, 2, 4, 7, 5, 4, 2, -1,
               4, 5, 7, 5, 4, 2, 0, -1, 2, 4, 2, 0, 1, 0, -1, -1];
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
  const BASS = [130.81, 130.81, 174.61, 196, 130.81, 110, 174.61, 196];
  const BEAT = 60 / 120 / 2; // croches à 120 bpm

  function musicTick() {
    if (!ctx || !musicOn) return;
    while (nextNoteTime < ctx.currentTime + 0.2) {
      const d = nextNoteTime - ctx.currentTime;
      const n = MEL[step % MEL.length];
      if (n >= 0) tone("triangle", SCALE[n] * pitch, SCALE[n] * pitch, BEAT * 0.9, 0.5, Math.max(0, d), musicBus);
      if (step % 4 === 0) { const b = BASS[(step / 4) % BASS.length] * pitch; tone("sine", b, b, BEAT * 3.5, 0.7, Math.max(0, d), musicBus); }
      nextNoteTime += BEAT; step++;
    }
  }

  window.PoukiAudio = {
    init,
    play(name, arg) { if (ctx && !muted && sfx[name]) sfx[name](arg); },
    startMusic() { if (!ctx) return; if (!musicOn) { musicOn = true; nextNoteTime = ctx.currentTime + 0.1; step = 0; } },
    stopMusic() { musicOn = false; },
    setPitch(p) { pitch = p || 1; },
    tick: musicTick,
    toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.8; return muted; },
    isMuted() { return muted; }
  };
})();

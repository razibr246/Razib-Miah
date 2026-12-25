/* The sound of a place, made on the spot with Web Audio: no recordings are downloaded. Wind follows the same gusts that
   bend the grass, water laps where there is water, birds call by day, and crickets take over after dark.
   Silent until the visitor asks for it. */
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function makeSound(U) {
  let ac = null, out, air, on = false, timer = 0, layers = {}, wet = 0, here = false;

  function noise(seconds = 5) {                // soft, deep noise that loops without a click
    const n = ac.sampleRate * seconds, b = ac.createBuffer(2, n, ac.sampleRate), fade = ac.sampleRate * 0.5;
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c), x = new Float32Array(n + fade); let v = 0;
      for (let i = 0; i < x.length; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.12; x[i] = v; }
      for (let i = 0; i < n; i++) { const k = Math.min(1, i / fade); d[i] = x[i] * Math.sqrt(k) + (i < fade ? x[n + i] * Math.sqrt(1 - k) : 0); }
    }
    return b;
  }
  function loop(buffer, rate, filters) {
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buffer; s.loop = true; s.playbackRate.value = rate; g.gain.value = 0;
    let last = s; const f = filters.map(([type, hz, q = 0.7]) => { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = hz; x.Q.value = q; last.connect(x); last = x; return x; });
    last.connect(g).connect(out); s.start(0, Math.random() * 4); return { gain: g.gain, f };
  }
  function build() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; lim.connect(ac.destination);
    out = ac.createGain(); out.gain.value = 0; out.connect(lim);
    // open air: a short, dull echo so calls seem to come from across the field
    const n = ac.sampleRate * 1.4, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let v = 0; for (let i = 0; i < n; i++) { v = v * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = v * Math.exp(-i / n * 6); } }
    air = ac.createConvolver(); air.buffer = ir; const g = ac.createGain(); g.gain.value = 0.5; air.connect(g).connect(out);
    const b = noise();
    layers = { wind: loop(b, 1, [['highpass', 90], ['lowpass', 420]]), leaves: loop(b, 1.7, [['highpass', 1500], ['lowpass', 5200]]), water: loop(b, 0.8, [['bandpass', 520, 0.9]]) };
  }
  /* One whistled note: from f0 to f1 over d seconds, with an optional trill. */
  function note(t, f0, f1, d, vol, pan, { trill = 0, rate = 28, type = 'sine', bend = 0.5 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(); o.type = type; p.pan.value = pan;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(60, f0 + (f1 - f0) * bend), t + d * 0.5); o.frequency.exponentialRampToValueAtTime(f1, t + d);
    if (trill) { const m = ac.createOscillator(), mg = ac.createGain(); m.frequency.value = rate; mg.gain.value = trill; m.connect(mg).connect(o.frequency); m.start(t); m.stop(t + d + 0.05); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, d * 0.25)); g.gain.setValueAtTime(vol, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(p); p.connect(out); p.connect(air); o.start(t); o.stop(t + d + 0.05);
  }
  const calls = {
    robin(t, v, p) { let x = t; const base = 2300 + Math.random() * 500; for (let i = 0, n = 4 + Math.floor(Math.random() * 5); i < n; i++) { const d = 0.09 + Math.random() * 0.14, f = base * pick([1, 1.12, 1.26, 1.5, 0.89]); note(x, f, f * pick([0.86, 1.14, 1.3]), d, v, p, { trill: Math.random() < 0.3 ? 160 : 0 }); x += d + 0.03 + Math.random() * 0.07; } },
    koel(t, v, p) { for (let i = 0, n = 3 + Math.floor(Math.random() * 3); i < n; i++) { const f = 820 + i * 55; note(t + i * 0.95, f, f * 1.06, 0.16, v * 0.8, p); note(t + i * 0.95 + 0.2, f * 1.1, f * 1.62, 0.42, v * 1.15, p, { bend: 0.75 }); } },   // ku-hu, each a little higher
    dove(t, v, p) { [0, 0.42, 0.68, 1.15].forEach((q, i) => note(t + q, i % 2 ? 470 : 430, 415, i === 1 ? 0.2 : 0.34, v * 0.9, p, { trill: 14, rate: 21 })); },
    crow(t, v, p) { for (let i = 0, n = 2 + Math.floor(Math.random() * 2); i < n; i++) note(t + i * 0.5, 760, 610, 0.27, v * 0.16, p, { type: 'sawtooth', trill: 95, rate: 72 }); },
    kite(t, v, p) { note(t, 2900, 2300, 0.95, v * 0.55, p, { trill: 170, rate: 11 }); },
    cricket(t, v, p) { const f = 4100 + Math.random() * 500; for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) note(t + i * 0.21 + k * 0.042, f, f * 0.985, 0.032, v * 0.22, p); },
    frog(t, v, p) { for (let i = 0; i < 3; i++) note(t + i * 0.34, 260, 205, 0.19, v * 0.45, p, { type: 'triangle', trill: 60, rate: 46 }); }
  };
  let next = 0;
  function tick() {
    if (!on) return;
    const t = ac.currentTime, x = U.uTime.value, night = U.uNight.value;
    const w = 0.5 + 0.5 * Math.sin(-x * 1.05 + 1.6 * Math.sin(x * 0.13)), gust = 0.25 + 0.75 * w * w;     // the wind the grass feels, at the middle of the scene
    const set = (l, v) => l.gain.setTargetAtTime(here ? v : 0, t, 0.5);
    set(layers.wind, 0.20 * gust + 0.05); set(layers.leaves, 0.30 * gust * gust); set(layers.water, wet * (0.24 + 0.08 * Math.sin(x * 1.3) + 0.05 * Math.sin(x * 2.9)));
    layers.wind.f[1].frequency.setTargetAtTime(280 + 420 * gust, t, 0.4); layers.water.f[0].frequency.setTargetAtTime(480 + 160 * Math.sin(x * 0.9), t, 0.3);
    if (here && x > next) {
      const dark = night > 0.8, dusk = night > 0.5, who = dark ? pick(wet ? ['cricket', 'cricket', 'frog'] : ['cricket', 'cricket', 'cricket']) : dusk ? pick(['cricket', 'dove', 'robin', 'koel']) : pick(['robin', 'robin', 'koel', 'dove', 'crow', 'kite']);
      calls[who](t + 0.05, 0.035 + Math.random() * 0.055, Math.random() * 1.6 - 0.8); next = x + (dark ? 0.9 + Math.random() * 1.6 : 1.6 + Math.random() * 4);
    }
  }
  return {
    get on() { return on; },
    /* place: is a landmark on stage; water: 0 none, 1 pond, 1.6 river */
    scene(place, water) { here = place; wet = clamp(water, 0, 1.6); },
    set(v) {
      if (v && !ac) build();
      if (!ac || v === on) return;
      on = v; clearInterval(timer);
      if (v) { ac.resume(); next = U.uTime.value + 0.6; timer = setInterval(tick, 200); tick(); }
      out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(v ? 0.9 : 0, ac.currentTime, 0.35);
      if (!v) setTimeout(() => { if (!on) ac.suspend(); }, 1500);
    },
    hush(v) { if (ac && on) (v ? ac.suspend() : ac.resume()); }      // the tab is hidden or the scene is off screen
  };
}

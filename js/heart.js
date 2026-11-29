/* "Heartbeat": a 3D heart sculpted from thousands of particles of light, floating above a soft platform.
   Plain Canvas 2D with hand-written 3D projection, surface-normal lighting, orbiting light filaments,
   and a ~1/3-resolution bloom buffer. Zero dependencies; runs only while visible on screen and tab active.
   Used by creations/heartbeat.html. */
(() => {
  'use strict';
  const stage = document.getElementById('heartStage');
  if (!stage) return;
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const glowCv = document.createElement('canvas');           // low-resolution bloom buffer
  const gctx = glowCv.getContext('2d');
  const ecgCv = document.getElementById('heartEcg');         // live P-QRS-T waveform strip
  const ectx = ecgCv ? ecgCv.getContext('2d') : null;
  const playBtn = document.getElementById('heartPlay');
  const burstBtn = document.getElementById('heartBurst');
  const moodBtn = document.getElementById('heartMood');
  const tempoBtn = document.getElementById('heartTempo');
  const bpmLabel = document.getElementById('heartBpm');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)').matches;
  const TAU = Math.PI * 2;
  const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- curated palettes: editorial, warm and luminous, never harsh neon ---------- */
  const PALETTES = [
    {
      id: 'dusk', name: 'Solar & Dusk', bg: '#0a0705',
      haloL: [130, 145, 255], haloR: [218, 162, 98], core: [246, 168, 162], ecg: '#F4C98B',
      colors: [
        [255, 244, 232], // 0 cream
        [244, 201, 139], // 1 caramel gold
        [218, 162, 98],  // 2 deep amber
        [255, 178, 152], // 3 warm peach
        [246, 158, 172], // 4 rose-gold
        [146, 160, 255], // 5 periwinkle
        [198, 170, 255]  // 6 soft lavender
      ]
    },
    {
      id: 'ember', name: 'Ember & Rose', bg: '#0b0605',
      haloL: [232, 118, 108], haloR: [236, 176, 104], core: [255, 148, 128], ecg: '#FFB096',
      colors: [
        [255, 245, 236], // 0 champagne
        [248, 198, 128], // 1 sunlit gold
        [224, 142, 84],  // 2 warm copper
        [255, 162, 132], // 3 coral peach
        [242, 124, 134], // 4 rose
        [214, 104, 126], // 5 crimson dusk
        [246, 166, 178]  // 6 blush
      ]
    },
    {
      id: 'celestial', name: 'Celestial', bg: '#06070d',
      haloL: [116, 156, 255], haloR: [188, 152, 255], core: [174, 198, 255], ecg: '#A8BCFF',
      colors: [
        [242, 246, 255], // 0 starlight
        [182, 214, 255], // 1 ice blue
        [124, 164, 255], // 2 sapphire
        [218, 204, 255], // 3 moonstone
        [196, 156, 255], // 4 amethyst
        [136, 148, 255], // 5 periwinkle
        [244, 210, 166]  // 6 pale star gold
      ]
    }
  ];

  const mix = (c, t) => c.map(v => Math.round(v + (255 - v) * t));
  function buildSprites(colors) {
    const glowSprites = colors.map(c => {
      const s = document.createElement('canvas'); s.width = s.height = 36;
      const x = s.getContext('2d'), g = x.createRadialGradient(18, 18, 0, 18, 18, 18);
      g.addColorStop(0, `rgba(${c},.76)`);
      g.addColorStop(0.32, `rgba(${c},.26)`);
      g.addColorStop(0.68, `rgba(${c},.05)`);
      g.addColorStop(1, `rgba(${c},0)`);
      x.fillStyle = g; x.fillRect(0, 0, 36, 36);
      return s;
    });
    const sparkSprites = colors.map(c => {
      const s = document.createElement('canvas'); s.width = s.height = 14;
      const x = s.getContext('2d'), g = x.createRadialGradient(7, 7, 0, 7, 7, 7), w = mix(c, 0.45);
      g.addColorStop(0, `rgba(${w},1)`);
      g.addColorStop(0.28, `rgba(${c},.82)`);
      g.addColorStop(0.65, `rgba(${c},.18)`);
      g.addColorStop(1, `rgba(${c},0)`);
      x.fillStyle = g; x.fillRect(0, 0, 14, 14);
      return s;
    });
    const flareSprites = colors.map(c => {
      const s = document.createElement('canvas'); s.width = s.height = 32;
      const x = s.getContext('2d'), w = mix(c, 0.65);
      const drawRay = (rx, ry) => {
        x.save(); x.translate(16, 16); x.scale(rx, ry);
        const g = x.createRadialGradient(0, 0, 0, 0, 0, 14);
        g.addColorStop(0, `rgba(${w},.95)`);
        g.addColorStop(0.3, `rgba(${c},.42)`);
        g.addColorStop(1, `rgba(${c},0)`);
        x.fillStyle = g; x.beginPath(); x.arc(0, 0, 14, 0, TAU); x.fill();
        x.restore();
      };
      drawRay(1, 0.13);
      drawRay(0.13, 1);
      return s;
    });
    return { glowSprites, sparkSprites, flareSprites };
  }

  let palIdx = 0;
  let pal = PALETTES[0];
  const spriteCache = PALETTES.map(p => buildSprites(p.colors));
  let sprites = spriteCache[0];

  /* ---------- particle budget: phones get fewer; shrinks further if frames run slow ---------- */
  const cores = navigator.hardwareConcurrency || 4;
  const MAX = coarse ? 3000 : cores >= 8 ? 7200 : 5000;
  let active = MAX;
  const hx = new Float32Array(MAX), hy = new Float32Array(MAX), hz = new Float32Array(MAX); // home on 3D heart
  const nx = new Float32Array(MAX), ny = new Float32Array(MAX), nz = new Float32Array(MAX); // 3D surface normal for lighting
  const px = new Float32Array(MAX), py = new Float32Array(MAX), pz = new Float32Array(MAX); // current position
  const vx = new Float32Array(MAX), vy = new Float32Array(MAX), vz = new Float32Array(MAX);
  const size = new Float32Array(MAX), phase = new Float32Array(MAX), glow = new Float32Array(MAX);
  const tint = new Uint8Array(MAX), role = new Uint8Array(MAX); // 0 rim, 1 shell, 2 core, 3 flowing stream
  const streamT = new Float32Array(MAX), streamSide = new Float32Array(MAX), streamSpeed = new Float32Array(MAX);

  /* ---------- the shape: classic heart curve, sampled evenly by arc length ---------- */
  const heartX = t => 16 * Math.pow(Math.sin(t), 3) / 17;
  const heartY = t => (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17 + 0.12;
  const SEG = 2048, cum = new Float32Array(SEG + 1);
  for (let k = 1; k <= SEG; k++) {
    const a = (k - 1) / SEG * TAU, b = k / SEG * TAU;
    cum[k] = cum[k - 1] + Math.hypot(heartX(b) - heartX(a), heartY(b) - heartY(a));
  }
  const evenT = () => {
    const target = Math.random() * cum[SEG];
    let lo = 0, hi = SEG;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < target) lo = m + 1; else hi = m; }
    return lo / SEG * TAU;
  };
  const skinDepth = s => 0.4 * Math.pow(Math.max(0, 1 - s * s), 0.62) + 0.02;

  for (let i = 0; i < MAX; i++) {
    const t = evenT(), kind = Math.random();
    let s, z, rKind;
    if (kind < 0.17) {            // crisp silhouette rim (tuned alpha so edges stay jewel-toned)
      rKind = 0;
      s = rnd(0.955, 1.012);
      z = rnd(-0.055, 0.055);
    } else if (kind < 0.72) {     // sculpted 3D pillowed shell
      rKind = 1;
      s = Math.pow(Math.random(), 0.48) * 0.965;
      z = (Math.random() < 0.5 ? -1 : 1) * skinDepth(s) * rnd(0.86, 1.02);
    } else if (kind < 0.88) {     // warm luminous inner core
      rKind = 2;
      s = Math.pow(Math.random(), 0.72) * 0.72;
      z = rnd(-1, 1) * skinDepth(s) * 0.72;
    } else {                      // flowing meridian streams gliding across the surface
      rKind = 3;
      const lane = Math.floor(rnd(10)) / 10;
      streamT[i] = lane * TAU + rnd(-0.08, 0.08);
      streamSide[i] = Math.random() < 0.5 ? -1 : 1;
      streamSpeed[i] = rnd(0.16, 0.34);
      s = rnd(0.22, 0.94);
      z = streamSide[i] * skinDepth(s) * 0.98;
    }

    role[i] = rKind;
    const x0 = heartX(rKind === 3 ? streamT[i] : t) * s + rnd(-0.008, 0.008);
    const y0 = heartY(rKind === 3 ? streamT[i] : t) * s + rnd(-0.008, 0.008);
    hx[i] = x0; hy[i] = y0; hz[i] = z;

    // approximate outward 3D unit normal for key-light & Fresnel rim shading
    const nLen = Math.hypot(x0, y0, z * 2.4) || 1;
    nx[i] = x0 / nLen; ny[i] = y0 / nLen; nz[i] = (z * 2.4) / nLen;

    const isStar = Math.random() < 0.045;
    size[i] = isStar ? rnd(1.55, 2.35) : rKind === 0 ? rnd(0.65, 1.05) : rnd(0.58, 1.18);
    phase[i] = rnd(TAU);

    const u = (x0 + 1) / 2 + rnd(-0.16, 0.16);
    if (rKind === 2) {
      tint[i] = u < 0.44 ? (Math.random() < 0.55 ? 6 : 4) : (Math.random() < 0.5 ? 1 : Math.random() < 0.6 ? 3 : 4);
    } else if (rKind === 0) {
      tint[i] = Math.random() < 0.12 ? 0 : u < 0.44 ? 5 : u > 0.58 ? 1 : 4;
    } else if (u < 0.38) {
      tint[i] = Math.random() < 0.62 ? 5 : 6;
    } else if (u > 0.62) {
      tint[i] = Math.random() < 0.48 ? 1 : Math.random() < 0.55 ? 2 : 3;
    } else {
      tint[i] = Math.random() < 0.42 ? 4 : Math.random() < 0.55 ? 3 : Math.random() < 0.5 ? 6 : 0;
    }

    glow[i] = rKind === 0 ? rnd(0.36, 0.62) : rKind === 2 ? rnd(0.28, 0.58) : rKind === 3 ? rnd(0.46, 0.78) : rnd(0.26, 0.66);
  }

  /* ---------- atmosphere: deep starfield, foreground optical bokeh & rising plinth sparks ---------- */
  const DUST = coarse ? 70 : 160;
  const dx = new Float32Array(DUST), dy = new Float32Array(DUST), dz = new Float32Array(DUST), dp = new Float32Array(DUST), dt0 = new Uint8Array(DUST);
  for (let j = 0; j < DUST; j++) {
    dx[j] = rnd(-2.9, 2.9); dy[j] = rnd(-1.7, 1.5); dz[j] = rnd(-2.2, 1.4);
    dp[j] = rnd(TAU); dt0[j] = Math.random() < 0.45 ? 1 : Math.random() < 0.6 ? 5 : 4;
  }

  // soft out-of-focus foreground bokeh orbs for cinematic depth-of-field
  const BOKEH = coarse ? 6 : 12;
  const bx = new Float32Array(BOKEH), by = new Float32Array(BOKEH), bz = new Float32Array(BOKEH);
  const br = new Float32Array(BOKEH), bp = new Float32Array(BOKEH), bt = new Uint8Array(BOKEH);
  for (let j = 0; j < BOKEH; j++) {
    const side = j % 2 === 0 ? -1 : 1;
    bx[j] = side * rnd(0.95, 2.4);
    by[j] = rnd(-1.1, 1.15);
    bz[j] = rnd(0.65, 1.6);
    br[j] = rnd(14, 34);
    bp[j] = rnd(TAU);
    bt[j] = side < 0 ? (Math.random() < 0.65 ? 5 : 6) : (Math.random() < 0.65 ? 1 : 4);
  }

  const RISE = coarse ? 55 : 115;
  const rx = new Float32Array(RISE), ry = new Float32Array(RISE), rz = new Float32Array(RISE);
  const rl = new Float32Array(RISE), rs = new Float32Array(RISE), ra = new Float32Array(RISE);
  const spawnRise = j => {
    const a = rnd(TAU), rad = Math.sqrt(Math.random()) * 0.48;
    ra[j] = a; rx[j] = Math.cos(a) * rad; rz[j] = Math.sin(a) * rad * 0.52;
    ry[j] = -1.2; rl[j] = rnd(0.55, 1); rs[j] = rnd(0.28, 0.65);
  };
  for (let j = 0; j < RISE; j++) { spawnRise(j); ry[j] = rnd(-1.2, -0.35); }

  // two gossamer 3D orbital light ribbons circling the heart
  const RIBBONS = [
    { rad: 1.24, tiltX: 0.48, tiltZ: -0.32, speed: 0.00058, tintIdx: 1, phase: 0 },
    { rad: 1.32, tiltX: -0.42, tiltZ: 0.36, speed: -0.00046, tintIdx: 5, phase: 2.3 }
  ];

  let arcs = [];
  let rings = [];

  /* ---------- sizing ---------- */
  const GS = coarse ? 0.3 : 0.34;
  let W = 0, H = 0, dpr = 1, R = 1, cx = 0, cy = 0;
  function resize() {
    const r = stage.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2);
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    glowCv.width = Math.max(1, Math.round(W * GS)); glowCv.height = Math.max(1, Math.round(H * GS));
    gctx.setTransform(GS, 0, 0, GS, 0, 0);
    if (ecgCv && ectx) {
      const ew = 92, eh = 24;
      ecgCv.width = Math.round(ew * dpr); ecgCv.height = Math.round(eh * dpr);
      ectx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    R = Math.min(W * 0.34, H * 0.31);
    cx = W / 2;
    cy = H > W * 1.05 ? H * 0.54 : H * 0.46;
    ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, W, H);
    if (!running) drawFrame(performance.now(), 0);
  }

  /* ---------- heartbeat clock (64 bpm calm / 88 bpm alive) ---------- */
  let bpm = 64;
  let beatMs = 60000 / bpm;
  let beatPhase = 0;

  // physiological two-thump pulse ("lub-dub")
  const beatAt = p => Math.exp(-((p - 0.06) ** 2) / 0.0014) + 0.58 * Math.exp(-((p - 0.23) ** 2) / 0.0022);
  // P-QRS-T ECG curve for the live waveform strip
  const ecgAt = p => {
    const P = 0.16 * Math.exp(-((p - 0.04) ** 2) / 0.0005);
    const Q = -0.18 * Math.exp(-((p - 0.105) ** 2) / 0.00006);
    const Rpk = 1.0 * Math.exp(-((p - 0.125) ** 2) / 0.00007);
    const S = -0.28 * Math.exp(-((p - 0.145) ** 2) / 0.00008);
    const T = 0.26 * Math.exp(-((p - 0.28) ** 2) / 0.0014);
    return P + Q + Rpk + S + T;
  };

  /* ---------- life cycle: gather → beat → charge / vortex burst → swirl home ---------- */
  let cohesion = 0, burstAt = 0, nextAuto = 0, kick = 0, charge = 0;
  function scatter() {
    for (let i = 0; i < MAX; i++) {
      const a = rnd(TAU), b = Math.acos(rnd(-1, 1)), r = rnd(1.15, 2.0);
      px[i] = Math.sin(b) * Math.cos(a) * r;
      py[i] = Math.cos(b) * r * 0.82;
      pz[i] = Math.sin(b) * Math.sin(a) * r;
      vx[i] = vy[i] = vz[i] = 0;
    }
  }
  function burst(power = 1) {
    const now = performance.now();
    if (now - burstAt < 750) return;
    burstAt = now; cohesion = 0; kick = Math.min(1.8, power);
    for (let i = 0; i < active; i++) {
      const x = px[i], y = py[i], z = pz[i];
      const len = Math.hypot(x, y, z) || 1;
      const sp = rnd(0.0055, 0.0185) * power;
      const swirl = rnd(0.0065, 0.0155) * power;
      vx[i] += (x / len) * sp - (z / len) * swirl + rnd(-0.0025, 0.0025);
      vy[i] += (y / len) * sp + rnd(0.002, 0.012) * power;
      vz[i] += (z / len) * sp + (x / len) * swirl + rnd(-0.0025, 0.0025);
    }
    rings.push({ t: now, strong: true, delay: 0 });
    rings.push({ t: now, strong: true, delay: 130 });
    if (power > 1.35) rings.push({ t: now, strong: true, delay: 260 });
    for (let k = 0; k < 7; k++) arcs.push({ a: rnd(TAU), span: rnd(0.45, 1.08), ring: k % 4, life: 1 });
    nextAuto = now + rnd(14000, 19000);
  }

  /* ---------- pointer: drag to orbit 360°, hold to charge supernova, move to swirl, tap to burst ---------- */
  let mx = -9999, my = -9999, mvx = 0, mvy = 0, pointerOn = false;
  let userYaw = 0, userPitch = 0, velYaw = 0, velPitch = 0;
  let drag = null;

  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    const r = stage.getBoundingClientRect();
    mx = e.clientX - r.left; my = e.clientY - r.top;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0, downAt: performance.now() };
    try { stage.setPointerCapture(e.pointerId); } catch {}
    stage.classList.add('is-dragging');
  });

  stage.addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect();
    const nx = e.clientX - r.left, ny = e.clientY - r.top;
    if (pointerOn) {
      mvx = clamp((nx - mx) * 0.48, -26, 26);
      mvy = clamp((ny - my) * 0.48, -26, 26);
    }
    mx = nx; my = ny; pointerOn = true;

    if (drag && drag.id === e.pointerId) {
      const ddx = e.clientX - drag.lx, ddy = e.clientY - drag.ly;
      drag.lx = e.clientX; drag.ly = e.clientY;
      drag.moved += Math.hypot(ddx, ddy);
      if (drag.moved > 6) {
        userYaw += ddx * 0.0085;
        userPitch = clamp(userPitch + ddy * 0.006, -0.78, 0.78);
        velYaw = ddx * 0.0022;
        velPitch = ddy * 0.0015;
      }
    }
  }, { passive: true });

  const endDrag = e => {
    if (!drag || (e.pointerId !== undefined && drag.id !== e.pointerId)) return;
    const wasTapOrHold = drag.moved < 8;
    const heldMs = performance.now() - drag.downAt;
    drag = null;
    stage.classList.remove('is-dragging');
    if (wasTapOrHold && !reduce.matches) {
      const power = heldMs > 260 ? clamp(1.25 + (heldMs - 260) / 850, 1.25, 2.05) : 1.25;
      charge = 0;
      burst(power);
      if (!running && !userPaused) start();
    } else {
      charge = 0;
    }
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('pointerleave', () => { pointerOn = false; mx = my = -9999; mvx = mvy = 0; });
  stage.addEventListener('dblclick', e => {
    if (e.target.closest('button')) return;
    velYaw = -userYaw * 0.08;
    velPitch = -userPitch * 0.08;
  });

  /* ---------- render ---------- */
  let rot = 0, slowFrames = 0, frameCount = 0;
  function drawFrame(now, dt) {
    const animate = dt > 0;
    const step = Math.min(dt, 40) / 16.67;

    // advance heartbeat phase smoothly even when BPM switches
    const prevPhase = beatPhase;
    if (animate && !reduce.matches) beatPhase = (beatPhase + dt / beatMs) % 1;
    const p = reduce.matches ? 0.06 : beatPhase;
    const b = reduce.matches ? 0.35 : beatAt(p);

    if (animate) {
      const hold = burstAt && now - burstAt < 920;
      cohesion += ((hold ? 0 : 1) - cohesion) * (hold ? 0.22 : 0.022) * step;
      kick *= Math.pow(0.93, step);
      mvx *= Math.pow(0.84, step);
      mvy *= Math.pow(0.84, step);

      // press-and-hold builds inward magnetic tension before supernova release
      const isCharging = drag && drag.moved < 8 && (now - drag.downAt) > 180;
      charge += ((isCharging ? 1 : 0) - charge) * (isCharging ? 0.045 : 0.18) * step;

      if (!drag) {
        userYaw += velYaw * step;
        userPitch = clamp(userPitch + velPitch * step, -0.78, 0.78);
        velYaw *= Math.pow(0.94, step);
        velPitch *= Math.pow(0.92, step);
        userPitch *= Math.pow(0.985, step);
      }
      if (p < prevPhase && cohesion > 0.78 && charge < 0.2) rings.push({ t: now, strong: false, delay: 0 });
      if (!reduce.matches && nextAuto && now > nextAuto && !pointerOn && !drag) burst(1);
    } else cohesion = 1;

    if (animate) rot += 0.0042 * step;
    const ptrTiltY = pointerOn && !drag ? ((mx - cx) / Math.max(1, W)) * 0.26 : 0;
    const ptrTiltX = pointerOn && !drag ? ((my - cy) / Math.max(1, H)) * 0.16 : 0;
    const ay = Math.sin(rot) * 0.46 + Math.sin(rot * 0.37) * 0.12 + userYaw + ptrTiltY;
    const ax = -0.09 + Math.sin(rot * 0.6) * 0.045 + userPitch + ptrTiltX;
    const cay = Math.cos(ay), say = Math.sin(ay), cax = Math.cos(ax), sax = Math.sin(ax);
    const camY = cy + Math.sin(now * 0.00055) * 3.5;
    const D = 3.45;

    // persistence trails: silky streaks after burst, crisp jewel clarity at rest
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = animate ? (now - burstAt < 2300 ? 0.22 : 0.46) : 1;
    ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter';

    // atmospheric dual-tone backlight with subtle optical parallax opposite camera turn
    const shiftX = -say * R * 0.28;
    const haloW = ctx.createRadialGradient(cx + R * 0.48 + shiftX, camY - R * 0.05, R * 0.08, cx + R * 0.48 + shiftX, camY, R * 1.65);
    haloW.addColorStop(0, `rgba(${pal.haloR},${0.095 + 0.065 * b + 0.05 * charge})`);
    haloW.addColorStop(0.55, `rgba(${pal.haloR},${0.025 + 0.018 * b})`);
    haloW.addColorStop(1, `rgba(${pal.haloR},0)`);
    ctx.fillStyle = haloW; ctx.fillRect(0, 0, W, H);

    const haloC = ctx.createRadialGradient(cx - R * 0.52 + shiftX, camY - R * 0.05, R * 0.08, cx - R * 0.52 + shiftX, camY, R * 1.6);
    haloC.addColorStop(0, `rgba(${pal.haloL},${0.085 + 0.055 * b + 0.04 * charge})`);
    haloC.addColorStop(0.55, `rgba(${pal.haloL},${0.022 + 0.015 * b})`);
    haloC.addColorStop(1, `rgba(${pal.haloL},0)`);
    ctx.fillStyle = haloC; ctx.fillRect(0, 0, W, H);

    drawDust(now, cay, say, camY, D);
    drawPlatform(now, b, camY, cay, say);

    // bloom buffer cleared every frame
    gctx.globalCompositeOperation = 'source-over';
    gctx.clearRect(0, 0, W, H);
    gctx.globalCompositeOperation = 'lighter';
    drawBeam(b, camY);
    drawRings(now, camY);
    drawRibbons(now, cay, say, cax, sax, camY, D, -1);       // back half of orbiting light ribbons

    // internal heart core glow (brightens on beat and while charging)
    const coreScale = (0.68 + 0.1 * b) * (1 - 0.22 * charge);
    const coreG = gctx.createRadialGradient(cx, camY - R * 0.04, 0, cx, camY - R * 0.04, R * coreScale);
    coreG.addColorStop(0, `rgba(${pal.core},${(0.11 + 0.09 * b + 0.22 * charge) * cohesion})`);
    coreG.addColorStop(0.45, `rgba(${pal.haloR},${(0.055 + 0.04 * b + 0.08 * charge) * cohesion})`);
    coreG.addColorStop(1, `rgba(${pal.haloL},0)`);
    gctx.fillStyle = coreG;
    gctx.fillRect(cx - R, camY - R, R * 2, R * 2);

    // contracting gravity charge ring while holding
    if (charge > 0.05) {
      const cr = R * (1.25 - charge * 0.58);
      gctx.lineWidth = 2.5 + charge * 4;
      gctx.strokeStyle = `rgba(${pal.core},${charge * 0.45})`;
      gctx.beginPath(); gctx.ellipse(cx, camY - R * 0.04, cr, cr * 0.92, 0, 0, TAU); gctx.stroke();
    }

    // ethereal cursor halo inside stage
    if (pointerOn && !drag && animate) {
      const pg = gctx.createRadialGradient(mx, my, 0, mx, my, R * 0.34);
      pg.addColorStop(0, `rgba(${pal.colors[0]},.16)`);
      pg.addColorStop(0.5, `rgba(${pal.haloL},.07)`);
      pg.addColorStop(1, `rgba(${pal.haloL},0)`);
      gctx.fillStyle = pg;
      gctx.fillRect(mx - R * 0.35, my - R * 0.35, R * 0.7, R * 0.7);
    }

    const k = 0.014 * cohesion * (1 + charge * 1.4);
    const damp = cohesion > 0.58 ? 0.85 : 0.945;
    const dampS = Math.pow(damp, step);
    const pr = R * 0.36, pr2 = pr * pr;
    const waveT = now * 0.0023, scaleR = R / 140;
    const basePulse = (1 + 0.038 * b + 0.075 * kick) * (1 - 0.16 * charge);
    const { glowSprites, sparkSprites, flareSprites } = sprites;

    for (let i = 0; i < active; i++) {
      let targetX = hx[i], targetY = hy[i], targetZ = hz[i];

      if (role[i] === 3 && animate) {
        streamT[i] = (streamT[i] + 0.0046 * streamSpeed[i] * step) % TAU;
        const s = 0.32 + 0.62 * (0.5 + 0.5 * Math.sin(streamT[i] * 2 + phase[i]));
        targetX = heartX(streamT[i]) * s;
        targetY = heartY(streamT[i]) * s;
        targetZ = streamSide[i] * skinDepth(s) * 0.98;
      }

      const hNorm = clamp((targetY + 0.9) / 1.8, 0, 1);
      const localWave = Math.pow(Math.max(0, Math.sin(hNorm * 4.8 - waveT * 3.1)), 6);
      const beatWave = b * Math.exp(-((hNorm - p * 1.6) ** 2) / 0.14);
      const pulse = basePulse + 0.044 * beatWave + 0.014 * localWave;

      // subtle high-frequency tremor when charged near supernova
      const jitter = charge > 0.2 ? charge * 0.014 * Math.sin(now * 0.03 + phase[i] * 7) : 0;
      const tx = targetX * pulse + 0.011 * Math.sin(now * 0.0012 + phase[i]) + jitter;
      const ty = targetY * pulse + 0.009 * Math.cos(now * 0.001 + phase[i]) + jitter;
      const tz = targetZ * pulse;

      if (animate) {
        const swirlPull = cohesion < 0.85 ? (1 - cohesion) * 0.0024 * step : charge * 0.0018 * step;
        vx[i] = (vx[i] + (tx - px[i]) * k * step - (pz[i] * swirlPull)) * dampS;
        vy[i] = (vy[i] + (ty - py[i]) * k * step) * dampS;
        vz[i] = (vz[i] + (tz - pz[i]) * k * step + (px[i] * swirlPull)) * dampS;
        px[i] += vx[i] * step; py[i] += vy[i] * step; pz[i] += vz[i] * step;
      } else {
        px[i] = tx; py[i] = ty; pz[i] = tz;
      }

      // 3D rotation & perspective projection
      const x1 = px[i] * cay + pz[i] * say, z1 = -px[i] * say + pz[i] * cay;
      const y2 = py[i] * cax - z1 * sax, z2 = py[i] * sax + z1 * cax;
      const persp = D / (D - z2);
      const sx = cx + x1 * R * persp, sy = camY - y2 * R * persp;

      // rotated normal for realistic 3D key-light + Fresnel rim luminance
      const nx1 = nx[i] * cay + nz[i] * say, nz1 = -nx[i] * say + nz[i] * cay;
      const ny2 = ny[i] * cax - nz1 * sax, nz2 = ny[i] * sax + nz1 * cax;
      const keyLight = clamp(0.55 + 0.35 * (nx1 * 0.45 + ny2 * 0.55 + nz2 * 0.7), 0.35, 1.15);
      const fresnel = Math.pow(1 - Math.abs(nz2), 2.2) * 0.36;

      // fluid pointer stir: radial parting + velocity wake
      if (pointerOn && !drag && animate) {
        const ddx = sx - mx, ddy = sy - my, d2 = ddx * ddx + ddy * ddy;
        if (d2 < pr2) {
          const fall = 1 - d2 / pr2;
          const f = fall * 0.022 * step;
          vx[i] += (ddx / R) * f + (mvx / R) * fall * 0.044 * step;
          vy[i] -= (ddy / R) * f + (mvy / R) * fall * 0.044 * step;
        }
      }

      const tw = 0.72 + 0.28 * Math.sin(now * 0.0042 + phase[i] * 3);
      const depth = clamp(0.24 + 0.76 * (persp - 0.78) / 0.56, 0.14, 1.15);
      const shade = keyLight + fresnel;
      const a = glow[i] * tw * depth * shade * (0.64 + 0.42 * localWave + 0.28 * beatWave + 0.16 * b + 0.25 * charge) * (0.38 + 0.62 * Math.min(1, cohesion + 0.25));
      if (a <= 0.028) continue;

      const tc = localWave > 0.68 && role[i] !== 0 ? 0 : tint[i];

      if ((i & 1) === 0 || size[i] > 1.45 || role[i] === 3) {
        const gz = size[i] * persp * scaleR * (role[i] === 2 ? 9.5 : 7.0);
        gctx.globalAlpha = Math.min(0.72, a * ((i & 1) === 0 ? 0.68 : 0.42));
        gctx.drawImage(glowSprites[tc], sx - gz / 2, sy - gz / 2, gz, gz);
      }

      const cz = Math.max(1.05, size[i] * persp * scaleR * 2.02 * (1 + 0.28 * localWave));
      ctx.globalAlpha = Math.min(0.94, a);
      ctx.drawImage(sparkSprites[tc], sx - cz / 2, sy - cz / 2, cz, cz);

      if (size[i] > 1.55 && depth > 0.7 && (tw > 0.8 || localWave > 0.38 || charge > 0.35)) {
        const fz = size[i] * persp * scaleR * (5.4 + 3.2 * localWave + 1.8 * b + 2.2 * charge);
        ctx.globalAlpha = Math.min(0.86, a * 0.66);
        ctx.drawImage(flareSprites[tc], sx - fz / 2, sy - fz / 2, fz, fz);
      }
    }

    drawRibbons(now, cay, say, cax, sax, camY, D, 1);        // front half of orbiting light ribbons
    drawBokeh(now, cay, say, camY, D);                       // foreground out-of-focus bokeh orbs into bloom

    // composite bloom softly over the sparks
    ctx.globalAlpha = 0.86;
    ctx.drawImage(glowCv, 0, 0, glowCv.width, glowCv.height, 0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    drawEcg(p);

    if (animate) {
      frameCount++;
      if (dt > 26) slowFrames++;
      if (frameCount % 90 === 0) {
        if (slowFrames > 30 && active > 1600) active = Math.round(active * 0.84);
        slowFrames = 0;
      }
    }
  }

  // gossamer 3D orbital ribbons with glowing comet heads (split by z2 < 0 back vs z2 >= 0 front)
  function drawRibbons(now, cay, say, cax, sax, camY, D, side) {
    const { glowSprites, sparkSprites } = sprites;
    for (const rb of RIBBONS) {
      const headA = now * rb.speed + rb.phase;
      const cX = Math.cos(rb.tiltX), sX = Math.sin(rb.tiltX);
      const cZ = Math.cos(rb.tiltZ), sZ = Math.sin(rb.tiltZ);
      const col = pal.colors[rb.tintIdx];
      const steps = 28;
      for (let k = 0; k < steps; k++) {
        const u = k / (steps - 1);                           // 0 = tail, 1 = bright comet head
        const ang = headA - (1 - u) * 1.45 * (rb.speed > 0 ? 1 : -1);
        let x = Math.cos(ang) * rb.rad, y = 0, z = Math.sin(ang) * rb.rad;
        // tilt around X then Z
        const yt = y * cX - z * sX, zt = y * sX + z * cX;
        const xt = x * cZ - yt * sZ, yt2 = x * sZ + yt * cZ;
        // camera rotation
        const x1 = xt * cay + zt * say, z1 = -xt * say + zt * cay;
        const y2 = yt2 * cax - z1 * sax, z2 = yt2 * sax + z1 * cax;
        if ((side < 0 && z2 >= 0) || (side > 0 && z2 < 0)) continue;
        const persp = D / (D - z2);
        const sx = cx + x1 * R * persp, sy = camY - y2 * R * persp;
        const depth = clamp(0.35 + 0.65 * (persp - 0.78) / 0.56, 0.2, 1.1);
        const sz = (1.6 + u * 4.5) * persp * (R / 150);
        gctx.globalAlpha = u * u * 0.42 * depth * cohesion;
        gctx.drawImage(glowSprites[rb.tintIdx], sx - sz * 2.4, sy - sz * 2.4, sz * 4.8, sz * 4.8);
        if (k === steps - 1) {
          ctx.globalAlpha = 0.88 * depth * cohesion;
          ctx.drawImage(sparkSprites[0], sx - sz, sy - sz, sz * 2, sz * 2);
        } else if (k % 2 === 0) {
          ctx.globalAlpha = u * 0.45 * depth * cohesion;
          ctx.fillStyle = `rgb(${col})`;
          ctx.fillRect(sx - 0.9, sy - 0.9, 1.8, 1.8);
        }
      }
    }
    ctx.globalAlpha = 1;
    gctx.globalAlpha = 1;
  }

  function drawBokeh(now, cay, say, camY, D) {
    const { glowSprites } = sprites;
    for (let j = 0; j < BOKEH; j++) {
      const x = bx[j] + Math.sin(now * 0.00022 + bp[j]) * 0.14;
      const y = by[j] + Math.cos(now * 0.00018 + bp[j]) * 0.1;
      const x1 = x * cay * 0.35 + bz[j] * say * 0.35 + x * 0.65;
      const persp = D / (D - bz[j] * 0.7);
      const sx = cx + x1 * R * persp, sy = camY - y * R * persp;
      const rad = br[j] * persp * (R / 180);
      gctx.globalAlpha = (0.06 + 0.04 * Math.sin(now * 0.0011 + bp[j]));
      gctx.drawImage(glowSprites[bt[j]], sx - rad, sy - rad, rad * 2, rad * 2);
    }
    gctx.globalAlpha = 1;
  }

  function drawDust(now, cay, say, camY, D) {
    const { sparkSprites } = sprites;
    for (let j = 0; j < DUST; j++) {
      const x = dx[j] + Math.sin(now * 0.00014 + dp[j]) * 0.09;
      const y = dy[j] + Math.cos(now * 0.00011 + dp[j]) * 0.07;
      const x1 = x * cay * 0.55 + dz[j] * say * 0.55 + x * 0.45;
      const persp = D / (D - dz[j] * 0.55);
      const sx = cx + x1 * R * persp, sy = camY - y * R * persp;
      if (sx < -12 || sx > W + 12 || sy < -12 || sy > H + 12) continue;
      ctx.globalAlpha = (0.07 + 0.13 * Math.max(0, persp - 0.7)) * (0.55 + 0.45 * Math.sin(now * 0.0017 + dp[j]));
      const z = 2.3 * persp;
      ctx.drawImage(sparkSprites[dt0[j]], sx - z / 2, sy - z / 2, z, z);
    }
    ctx.globalAlpha = 1;
  }

  function drawRings(now, camY) {
    rings = rings.filter(r => {
      const elapsed = now - r.t - (r.delay || 0);
      if (elapsed < 0) return true;
      const age = elapsed / (r.strong ? 1450 : 1150);
      if (age >= 1) return false;
      const e = 1 - Math.pow(1 - age, 3);
      const rad = R * (0.7 + (r.strong ? 0.88 : 0.48) * e);
      gctx.lineWidth = r.strong ? 8 : 5;
      gctx.strokeStyle = r.delay
        ? `rgba(${pal.haloL},${(1 - age) * 0.4})`
        : `rgba(${pal.colors[1]},${(1 - age) * (r.strong ? 0.5 : 0.24)})`;
      gctx.beginPath();
      gctx.ellipse(cx, camY - R * 0.04, rad, rad * 0.9, 0, 0, TAU);
      gctx.stroke();
      return true;
    });
  }

  function drawBeam(b, camY) {
    const py0 = camY + R * 1.15, top = py0 - R * 0.92;
    const g1 = gctx.createLinearGradient(0, py0, 0, top);
    g1.addColorStop(0, `rgba(${pal.haloR},${0.26 + 0.12 * b})`);
    g1.addColorStop(0.45, `rgba(${pal.haloL},${0.09 + 0.04 * b})`);
    g1.addColorStop(1, `rgba(${pal.haloL},0)`);
    gctx.fillStyle = g1;
    gctx.beginPath();
    gctx.moveTo(cx - R * 0.28, py0);
    gctx.lineTo(cx - R * 0.08, top);
    gctx.lineTo(cx + R * 0.08, top);
    gctx.lineTo(cx + R * 0.28, py0);
    gctx.closePath();
    gctx.fill();

    const g2 = gctx.createLinearGradient(0, py0, 0, py0 - R * 0.65);
    g2.addColorStop(0, `rgba(${pal.colors[0]},${0.32 + 0.14 * b})`);
    g2.addColorStop(1, `rgba(${pal.colors[0]},0)`);
    gctx.fillStyle = g2;
    gctx.beginPath();
    gctx.moveTo(cx - R * 0.11, py0);
    gctx.lineTo(cx - R * 0.025, py0 - R * 0.65);
    gctx.lineTo(cx + R * 0.025, py0 - R * 0.65);
    gctx.lineTo(cx + R * 0.11, py0);
    gctx.closePath();
    gctx.fill();
  }

  function drawPlatform(now, b, camY, cay, say) {
    const py0 = camY + R * 1.15, rw = R * 0.82, rh = R * 0.145;
    const { sparkSprites } = sprites;

    // dual-tone floor reflection
    ctx.save(); ctx.translate(cx - R * 0.24, py0); ctx.scale(1, rh / rw);
    const refL = ctx.createRadialGradient(0, 0, 0, 0, 0, rw * 0.85);
    refL.addColorStop(0, `rgba(${pal.haloL},${0.18 + 0.08 * b})`);
    refL.addColorStop(1, `rgba(${pal.haloL},0)`);
    ctx.fillStyle = refL; ctx.beginPath(); ctx.arc(0, 0, rw * 0.85, 0, TAU); ctx.fill();
    ctx.restore();

    ctx.save(); ctx.translate(cx + R * 0.22, py0); ctx.scale(1, rh / rw);
    const refR = ctx.createRadialGradient(0, 0, 0, 0, 0, rw * 0.85);
    refR.addColorStop(0, `rgba(${pal.haloR},${0.2 + 0.08 * b})`);
    refR.addColorStop(1, `rgba(${pal.haloR},0)`);
    ctx.fillStyle = refR; ctx.beginPath(); ctx.arc(0, 0, rw * 0.85, 0, TAU); ctx.fill();
    ctx.restore();

    // bright central pool directly under the heart's tip
    ctx.save(); ctx.translate(cx, py0); ctx.scale(1, rh / rw);
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, rw * 0.68);
    core.addColorStop(0, `rgba(${pal.colors[0]},${0.56 + 0.18 * b})`);
    core.addColorStop(0.24, `rgba(${pal.colors[1]},${0.32 + 0.1 * b})`);
    core.addColorStop(0.62, `rgba(${pal.haloL},.08)`);
    core.addColorStop(1, `rgba(${pal.haloL},0)`);
    ctx.fillStyle = core; ctx.beginPath(); ctx.arc(0, 0, rw * 0.68, 0, TAU); ctx.fill();
    ctx.restore();

    // four precision orbital rings with counter-rotating light arcs
    for (let r = 0; r < 4; r++) {
      const f = 0.36 + r * 0.21, w = rw * f, h = rh * f;
      ctx.lineWidth = r === 3 ? 0.75 : 0.9;
      ctx.strokeStyle = `rgba(${pal.colors[0]},${0.16 - r * 0.03})`;
      ctx.beginPath(); ctx.ellipse(cx, py0, w, h, 0, 0, TAU); ctx.stroke();

      const a0 = now * (0.00055 + r * 0.00024) * (r % 2 ? -1 : 1);
      ctx.lineWidth = 1.65 - r * 0.28;
      ctx.strokeStyle = r % 2
        ? `rgba(${pal.haloL},${0.54 - r * 0.08})`
        : `rgba(${pal.colors[1]},${0.58 - r * 0.08})`;
      ctx.beginPath(); ctx.ellipse(cx, py0, w, h, 0, a0, a0 + 0.78); ctx.stroke();
    }

    // subtle energy filaments crackling along the plinth rings
    if (Math.random() < 0.015) arcs.push({ a: rnd(TAU), span: rnd(0.28, 0.65), ring: Math.floor(rnd(4)), life: 1 });
    ctx.lineWidth = 0.9;
    arcs = arcs.filter(arc => {
      const f = 0.36 + arc.ring * 0.21, w = rw * f, h = rh * f;
      ctx.strokeStyle = `rgba(${pal.colors[0]},${arc.life * 0.68})`;
      ctx.beginPath();
      for (let s = 0; s <= 8; s++) {
        const ang = arc.a + arc.span * s / 8, j = s % 8 ? rnd(-3, 3) : 0;
        const x = cx + Math.cos(ang) * w + j, y = py0 + Math.sin(ang) * h + j * 0.35;
        s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
      arc.life -= 0.085;
      return arc.life > 0;
    });

    // spiraling sparks rising from the plinth into the heart's tip
    for (let j = 0; j < RISE; j++) {
      ry[j] += 0.0048 * rs[j];
      ra[j] += 0.018 * rs[j];
      rl[j] -= 0.0034;
      if (rl[j] <= 0 || ry[j] > -0.25) spawnRise(j);
      const taper = clamp((ry[j] + 1.2) / 0.95, 0, 1);
      const rad = 0.42 * (1 - taper * 0.72);
      const lx = Math.cos(ra[j]) * rad, lz = Math.sin(ra[j]) * rad * 0.5;
      const sx = cx + (lx * cay + lz * say) * R, sy = camY - ry[j] * R * 0.94;
      const sz = Math.max(1.3, 3.1 * rs[j] * (R / 160));
      ctx.globalAlpha = Math.max(0, Math.min(1, rl[j])) * 0.78;
      ctx.drawImage(sparkSprites[j % 3 === 0 ? 4 : j % 2 ? 1 : 5], sx - sz / 2, sy - sz / 2, sz, sz);
    }
    ctx.globalAlpha = 1;
  }

  function drawEcg(p) {
    if (!ectx) return;
    const ew = 92, eh = 24, mid = eh * 0.62, amp = eh * 0.46;
    ectx.clearRect(0, 0, ew, eh);
    const grad = ectx.createLinearGradient(0, 0, ew, 0);
    grad.addColorStop(0, 'rgba(255,241,226,0)');
    grad.addColorStop(0.35, pal.ecg);
    grad.addColorStop(1, '#FFF4E8');
    ectx.strokeStyle = grad;
    ectx.lineWidth = 1.5;
    ectx.lineCap = 'round';
    ectx.lineJoin = 'round';
    ectx.beginPath();
    const samples = 64;
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const ph = ((p - (1 - u) * 1.15) % 1 + 1) % 1;
      const x = u * (ew - 6) + 2;
      const y = mid - ecgAt(ph) * amp;
      i ? ectx.lineTo(x, y) : ectx.moveTo(x, y);
    }
    ectx.stroke();
    // glowing leading dot at current phase
    const ly = mid - ecgAt(p) * amp;
    ectx.fillStyle = '#FFF4E8';
    ectx.beginPath(); ectx.arc(ew - 4, ly, 2.2, 0, TAU); ectx.fill();
  }

  /* ---------- run only when visible on screen and tab is active ---------- */
  let running = false, raf = 0, last = 0, visible = false, userPaused = false, started = false;
  function loop(now) {
    const dt = last ? now - last : 16.67;
    last = now;
    drawFrame(now, dt);
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (running || reduce.matches) return;
    if (!started) { started = true; scatter(); cohesion = 0; nextAuto = performance.now() + 12000; }
    running = true; last = 0; raf = requestAnimationFrame(loop);
    stage.classList.add('is-live');
  }
  function stop() { running = false; cancelAnimationFrame(raf); stage.classList.remove('is-live'); }
  const sync = () => (visible && !userPaused && !document.hidden && !reduce.matches ? start() : stop());

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      userPaused = !userPaused;
      playBtn.setAttribute('aria-pressed', String(userPaused));
      playBtn.setAttribute('aria-label', userPaused ? 'Play the heart animation' : 'Pause the heart animation');
      stage.classList.toggle('is-paused', userPaused);
      sync();
    });
    if (reduce.matches) playBtn.hidden = true;
  }
  if (burstBtn) {
    burstBtn.addEventListener('click', () => {
      if (reduce.matches) return;
      burst(1.35);
      if (userPaused) {
        userPaused = false;
        if (playBtn) { playBtn.setAttribute('aria-pressed', 'false'); playBtn.setAttribute('aria-label', 'Pause the heart animation'); }
        stage.classList.remove('is-paused');
      }
      sync();
    });
    if (reduce.matches) burstBtn.hidden = true;
  }
  if (moodBtn) {
    moodBtn.addEventListener('click', () => {
      palIdx = (palIdx + 1) % PALETTES.length;
      pal = PALETTES[palIdx];
      sprites = spriteCache[palIdx];
      stage.dataset.mood = pal.id;
      moodBtn.setAttribute('aria-label', `Switch colour palette (current: ${pal.name})`);
      moodBtn.title = `Palette: ${pal.name}`;
      if (!running) drawFrame(performance.now(), 0);
    });
  }
  if (tempoBtn) {
    tempoBtn.addEventListener('click', () => {
      bpm = bpm === 64 ? 88 : 64;
      beatMs = 60000 / bpm;
      const fast = bpm === 88;
      tempoBtn.setAttribute('aria-pressed', String(fast));
      tempoBtn.textContent = bpm + ' bpm';
      stage.style.setProperty('--beat-dur', (beatMs / 1000).toFixed(3) + 's');
      if (bpmLabel) bpmLabel.textContent = `Live · ${bpm} bpm`;
    });
    if (reduce.matches) tempoBtn.hidden = true;
  }

  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; sync(); }, { rootMargin: '120px 0px' }).observe(stage);
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener('change', () => {
    if (playBtn) playBtn.hidden = reduce.matches;
    if (burstBtn) burstBtn.hidden = reduce.matches;
    if (tempoBtn) tempoBtn.hidden = reduce.matches;
    sync();
    if (reduce.matches) drawFrame(performance.now(), 0);
  });
  resize();
})();

/* ============================================================================
   THE INFINITE SCIENCE UNIVERSE — High-Precision 2D & 3D Simulation Engine
   Powers of Ten (10^-15 m to 10^21 m) + 11 interactive worlds grounded in
   exact equations, physical constants, and 60fps optical bloom rendering.
   ============================================================================ */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = Math.PI * 2;
  const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* Curated cosmic-editorial palette matching site CSS tokens */
  const GOLD = '#F4C98B';
  const CREAM = '#FFF3DF';
  const PERI = '#92A0FF';
  const LAV = '#C4A6FF';
  const PEACH = '#FFB096';
  const AMBER = '#F4B45C';
  const MINT = '#7FD3A8';
  const SKY = '#9AE6FF';
  const ROSE = '#FF7E8A';
  const CORAL = '#FF6E6E';

  /* Registry for observers/listeners cleaned up on pagehide */
  const cleanups = [];
  const on = (target, ev, fn, opts) => {
    target.addEventListener(ev, fn, opts);
    cleanups.push(() => target.removeEventListener(ev, fn, opts));
  };

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const n = parseInt(clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbaStr(color, alpha = 1) {
    if (color.startsWith('#')) {
      const [r, g, b] = hexToRgb(color);
      return `rgba(${r},${g},${b},${alpha})`;
    }
    return color;
  }

  /* Visible wavelength (380..750 nm) to physical sRGB hex */
  function nmToRgb(nm) {
    let r = 0, g = 0, b = 0;
    if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; }
    else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
    else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
    else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
    else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
    else if (nm <= 750) { r = 1; }
    let f = 1;
    if (nm >= 380 && nm < 420) f = 0.35 + 0.65 * (nm - 380) / 40;
    else if (nm > 700) f = 0.35 + 0.65 * (750 - nm) / 50;
    const gamma = c => Math.round(255 * Math.pow(Math.max(0, c * f), 0.8));
    return [gamma(r), gamma(g), gamma(b)];
  }

  /* ---------- Cached HDR Glow Sprite Atlas (zero per-frame gradient alloc) ---------- */
  const spriteCache = new Map();
  function getSprite(color, kind = 'glow') {
    const key = color + '|' + kind;
    let cv = spriteCache.get(key);
    if (cv) return cv;
    const size = kind === 'flare' ? 96 : kind === 'core' ? 48 : 80;
    cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const g = cv.getContext('2d');
    const c = size * 0.5;
    const [r, gr, b] = hexToRgb(color);

    if (kind === 'core') {
      const grad = g.createRadialGradient(c, c, 0, c, c, c);
      grad.addColorStop(0, `rgba(255,252,244,1)`);
      grad.addColorStop(0.24, `rgba(${r},${gr},${b},0.92)`);
      grad.addColorStop(0.55, `rgba(${r},${gr},${b},0.28)`);
      grad.addColorStop(1, `rgba(${r},${gr},${b},0)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
    } else if (kind === 'flare') {
      const grad = g.createRadialGradient(c, c, 0, c, c, c);
      grad.addColorStop(0, 'rgba(255,254,248,1)');
      grad.addColorStop(0.18, `rgba(${r},${gr},${b},0.78)`);
      grad.addColorStop(0.52, `rgba(${r},${gr},${b},0.16)`);
      grad.addColorStop(1, `rgba(${r},${gr},${b},0)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      /* Anamorphic + axial diffraction spikes for cinematic starlight */
      g.save();
      g.globalCompositeOperation = 'lighter';
      const horiz = g.createLinearGradient(0, c, size, c);
      horiz.addColorStop(0, `rgba(${r},${gr},${b},0)`);
      horiz.addColorStop(0.5, 'rgba(255,250,240,0.85)');
      horiz.addColorStop(1, `rgba(${r},${gr},${b},0)`);
      g.fillStyle = horiz;
      g.fillRect(2, c - 1.1, size - 4, 2.2);
      const vert = g.createLinearGradient(c, 0, c, size);
      vert.addColorStop(0, `rgba(${r},${gr},${b},0)`);
      vert.addColorStop(0.5, 'rgba(255,250,240,0.72)');
      vert.addColorStop(1, `rgba(${r},${gr},${b},0)`);
      g.fillStyle = vert;
      g.fillRect(c - 0.9, 6, 1.8, size - 12);
      g.restore();
    } else {
      const grad = g.createRadialGradient(c, c, 0, c, c, c);
      grad.addColorStop(0, `rgba(${r},${gr},${b},0.92)`);
      grad.addColorStop(0.32, `rgba(${r},${gr},${b},0.42)`);
      grad.addColorStop(0.68, `rgba(${r},${gr},${b},0.09)`);
      grad.addColorStop(1, `rgba(${r},${gr},${b},0)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
    }
    spriteCache.set(key, cv);
    return cv;
  }

  function glowDot(ctx, x, y, r, color, alpha = 1, core = true, fx) {
    if (r <= 0.1 || alpha <= 0.005) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(alpha, 0, 1);
    const sp = getSprite(color, core ? 'core' : 'glow');
    ctx.drawImage(sp, x - r, y - r, r * 2, r * 2);
    ctx.restore();
    if (fx && fx.bloom && r >= 2.2 && alpha >= 0.08) {
      const s = fx.scale;
      fx.bloom.save();
      fx.bloom.globalCompositeOperation = 'lighter';
      fx.bloom.globalAlpha = clamp(alpha * 0.65, 0, 1);
      const bg = getSprite(color, 'glow');
      const br = r * 1.45 * s;
      fx.bloom.drawImage(bg, x * s - br, y * s - br, br * 2, br * 2);
      fx.bloom.restore();
    }
  }

  function flareStar(ctx, x, y, r, color, alpha = 1, fx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.drawImage(getSprite(color, 'flare'), x - r, y - r, r * 2, r * 2);
    ctx.restore();
    if (fx && fx.bloom) {
      const s = fx.scale;
      fx.bloom.save();
      fx.bloom.globalCompositeOperation = 'lighter';
      fx.bloom.globalAlpha = clamp(alpha * 0.7, 0, 1);
      const br = r * 1.35 * s;
      fx.bloom.drawImage(getSprite(color, 'glow'), x * s - br, y * s - br, br * 2, br * 2);
      fx.bloom.restore();
    }
  }

  /* Atmospheric space backdrop with calibrated radial depth */
  function paintBackdrop(ctx, W, H, tintHex = PERI, cyFrac = 0.5) {
    ctx.fillStyle = '#06060D';
    ctx.fillRect(0, 0, W, H);
    const [r, g, b] = hexToRgb(tintHex);
    const cx = W * 0.5, cy = H * cyFrac;
    const rad = Math.max(W, H) * 0.72;
    const grad = ctx.createRadialGradient(cx, cy, rad * 0.05, cx, cy, rad);
    grad.addColorStop(0, `rgba(${r},${g},${b},0.095)`);
    grad.addColorStop(0.55, `rgba(${r},${g},${b},0.03)`);
    grad.addColorStop(1, 'rgba(6,6,13,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  /* Crisp vector arrow with tapered tail and triangular head */
  function drawArrow(ctx, x1, y1, x2, y2, color, lw = 2, head = 7.5, alpha = 1) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 3) return;
    const ux = dx / len, uy = dy / len;
    const h = Math.min(head, len * 0.45);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * h * 0.72, y2 - uy * h * 0.72);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * h - uy * h * 0.44, y2 - uy * h + ux * h * 0.44);
    ctx.lineTo(x2 - ux * h + uy * h * 0.44, y2 - uy * h - ux * h * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* Optical microscope / astronomical scale ruler bar */
  function drawScaleBar(ctx, x, y, pxLen, label, color = CREAM) {
    ctx.save();
    ctx.strokeStyle = rgbaStr(color, 0.78);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y - 4); ctx.lineTo(x, y);
    ctx.lineTo(x + pxLen, y);
    ctx.lineTo(x + pxLen, y - 4);
    ctx.stroke();
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = rgbaStr(color, 0.84);
    ctx.textAlign = 'center';
    const labelW = ctx.measureText(label).width;
    const tx = Math.max(labelW * 0.5 + 12, x + pxLen * 0.5);
    ctx.fillText(label, tx, y - 7);
    ctx.restore();
  }

  /* Frosted compact HUD pill inside canvas corners */
  function drawBadge(ctx, x, y, text, color = GOLD, align = 'left') {
    ctx.save();
    ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    const w = ctx.measureText(text).width + 16;
    const h = 21;
    const bx = align === 'right' ? x - w : align === 'center' ? x - w * 0.5 : x;
    ctx.fillStyle = 'rgba(7, 7, 14, 0.76)';
    ctx.strokeStyle = rgbaStr(color, 0.42);
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, y, w, h, 999);
    else ctx.rect(bx, y, w, h);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = rgbaStr(color, 0.96);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + 8, y + h * 0.5 + 0.5);
    ctx.restore();
  }

  /* Deterministic multi-depth backdrop starfield */
  function makeStars(count, seed = 42) {
    let s = seed;
    const prng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const tones = [CREAM, GOLD, SKY, LAV, PEACH];
    return Array.from({ length: count }, () => ({
      x: prng(),
      y: prng(),
      r: 0.45 + Math.pow(prng(), 2.2) * 1.45,
      a: 0.14 + prng() * 0.56,
      tw: prng() * TAU,
      sp: 0.5 + prng() * 1.8,
      c: tones[Math.floor(prng() * tones.length)],
    }));
  }

  function paintStars(ctx, stars, W, H, t, alphaMul = 1, dx = 0, dy = 0) {
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const sx = ((s.x * W + dx * (0.3 + s.r * 0.4)) % W + W) % W;
      const sy = ((s.y * H + dy * (0.3 + s.r * 0.4)) % H + H) % H;
      const tw = 0.65 + 0.35 * Math.sin(t * s.sp + s.tw);
      ctx.fillStyle = rgbaStr(s.c, s.a * tw * alphaMul);
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, TAU);
      ctx.fill();
    }
  }

  /* ---------- Canvas Mount Runner: HiDPI, Bloom Buffer, Visibility & Reduced-Motion ---------- */
  const worldBooters = new Map();

  function mount(root, world) {
    const canvas = root.querySelector('canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const bloomCv = document.createElement('canvas');
    const bCtx = bloomCv.getContext('2d');

    const st = { W: 1, H: 1, dpr: 1, running: false, raf: 0, last: 0, visible: false, paused: false, drawn: false };
    const bloomScale = 0.28;

    const fx = {
      bloom: bCtx,
      scale: bloomScale,
      bw: 1,
      bh: 1,
      clearBloom() {
        bCtx.setTransform(1, 0, 0, 1, 0, 0);
        bCtx.clearRect(0, 0, bloomCv.width, bloomCv.height);
      },
      compositeBloom(alpha = 0.72) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(bloomCv, 0, 0, st.W, st.H);
        ctx.restore();
      },
      redraw() {
        if (!st.running) {
          fx.clearBloom();
          world.frame(ctx, st.W, st.H, performance.now(), 0.016, fx);
        }
      },
    };

    const draw = (now, dt) => {
      st.drawn = true;
      fx.clearBloom();
      world.frame(ctx, st.W, st.H, now, dt, fx);
    };

    const fit = () => {
      const r = canvas.getBoundingClientRect();
      st.W = Math.max(1, r.width);
      st.H = Math.max(1, r.height);
      st.dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(st.W * st.dpr);
      canvas.height = Math.round(st.H * st.dpr);
      ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);

      fx.bw = Math.max(2, Math.round(st.W * bloomScale));
      fx.bh = Math.max(2, Math.round(st.H * bloomScale));
      bloomCv.width = fx.bw;
      bloomCv.height = fx.bh;

      if (world.resize) world.resize(st.W, st.H, st.dpr);
      draw(performance.now(), 0.016);
    };

    let inited = false;
    let ro = null;
    let bootIo = null;

    const tick = now => {
      if (!st.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - st.last) / 1000));
      st.last = now;
      draw(now, dt);
      st.raf = requestAnimationFrame(tick);
    };

    const sync = () => {
      if (!inited) return;
      const should = st.visible && !st.paused && !document.hidden && !reduce.matches;
      if (should && !st.running) {
        st.running = true;
        st.last = performance.now();
        st.raf = requestAnimationFrame(tick);
      } else if (!should && st.running) {
        st.running = false;
        cancelAnimationFrame(st.raf);
      }
      if (!should && (!st.drawn || st.paused)) draw(performance.now(), 0.016);
    };

    const boot = () => {
      if (inited) return;
      inited = true;
      if (bootIo) { bootIo.disconnect(); bootIo = null; }
      world.init(root, canvas, { drawNow: () => draw(performance.now(), 0.016), st, fx });
      fit();
      ro = new ResizeObserver(fit);
      ro.observe(canvas);
      sync();
    };

    if (root.id) worldBooters.set(root.id, boot);

    const io = new IntersectionObserver(es => {
      st.visible = es[0].isIntersecting;
      if (st.visible && !inited) boot();
      sync();
    }, { threshold: 0.04 });
    io.observe(root);

    const isInitialTarget = root.dataset.world === 'intro' || (location.hash && location.hash.slice(1) === root.id);
    if (isInitialTarget || !('IntersectionObserver' in window)) {
      boot();
    } else {
      bootIo = new IntersectionObserver(es => {
        if (es.some(e => e.isIntersecting)) boot();
      }, { rootMargin: '900px 0px' });
      bootIo.observe(root);
    }

    cleanups.push(() => {
      st.running = false;
      cancelAnimationFrame(st.raf);
      if (ro) ro.disconnect();
      if (bootIo) bootIo.disconnect();
      io.disconnect();
    });

    on(document, 'visibilitychange', sync);
    on(reduce, 'change', sync);
    on(window, 'pageshow', sync);
    on(window, 'rm:universe3d-ready', () => {
      if (inited && (st.visible || !st.drawn)) draw(performance.now(), 0.016);
    });

    const pBtn = $('[data-pause]', root);
    if (pBtn) {
      pBtn.addEventListener('click', () => {
        st.paused = !st.paused;
        pBtn.setAttribute('aria-pressed', String(st.paused));
        pBtn.textContent = st.paused ? 'Play' : 'Pause';
        sync();
      });
    }
    sync();
  }

  /* Damped inertial 3D camera controller (click-drag + smooth momentum release) */
  function dragRotate(el, cam, onChange, sense = 0.009) {
    let down = false, lx = 0, ly = 0;
    cam.vx = cam.vx || 0;
    cam.vy = cam.vy || 0;
    cam.dragging = false;

    el.addEventListener('pointerdown', e => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      down = true;
      cam.dragging = true;
      lx = e.clientX;
      ly = e.clientY;
      cam.vx = 0;
      cam.vy = 0;
      el.setPointerCapture?.(e.pointerId);
    });
    el.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      cam.ay += dx * sense;
      cam.ax = clamp(cam.ax + dy * sense, -1.42, 1.42);
      cam.vx = dx * sense * 48;
      cam.vy = dy * sense * 48;
      if (onChange) onChange();
    });
    const end = () => { down = false; cam.dragging = false; };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  function stepCam(cam, dt, autoSpin = 0.18) {
    if (!cam.dragging) {
      cam.ay += (cam.vx || 0) * dt + autoSpin * dt;
      cam.ax = clamp(cam.ax + (cam.vy || 0) * dt, -1.42, 1.42);
      const damp = Math.exp(-5.5 * dt);
      cam.vx = (cam.vx || 0) * damp;
      cam.vy = (cam.vy || 0) * damp;
    }
  }

  function choice(root, attr, initial, onPick) {
    const btns = $$(`[${attr}]`, root);
    const set = val => btns.forEach(b => b.setAttribute('aria-pressed', String(b.getAttribute(attr) === val)));
    set(initial);
    btns.forEach(b => b.addEventListener('click', () => {
      const v = b.getAttribute(attr);
      set(v);
      onPick(v);
    }));
    return set;
  }

  /* ---------- Live Open-Science API Cache (NOAA GML Mauna Loa + RCSB PDB 1BNA) ---------- */
  const hasVercelApi = () =>
    !/^file:/.test(location.protocol) &&
    (location.port === '3000' || !['127.0.0.1', 'localhost'].includes(location.hostname));

  let liveSciencePromise = null;
  function getLiveScience() {
    if (!hasVercelApi()) return Promise.resolve({ ok: false, reason: 'static-preview' });
    if (!liveSciencePromise) {
      liveSciencePromise = fetch('/api/science-live', { headers: { Accept: 'application/json' } })
        .then(async res => {
          const ct = res.headers.get('content-type') || '';
          if (!res.ok || !ct.includes('application/json')) return { ok: false, reason: 'offline' };
          return { ok: true, data: await res.json() };
        })
        .catch(() => ({ ok: false, reason: 'offline' }));
    }
    return liveSciencePromise;
  }

  /* ---------- Shared High-Detail Living Eukaryotic Cell Renderer (Intro & #biology) ---------- */
  const CELL_ORGANELLES = [
    { id: 'nucleus',  name: 'Nucleus & Chromatin',     ox: -0.14, oy: -0.02, rad: 0.30, col: LAV,   fact: 'Double lipid envelope with nuclear pores housing ~2 m of packed DNA coiled into chromatin fibers around a ribosomal RNA nucleolus.' },
    { id: 'mito',     name: 'Mitochondria (ATP)',      ox:  0.46, oy:  0.22, rad: 0.19, col: PEACH, fact: 'Endosymbiotic powerhouse: folded cristae pump protons to synthesize ~30–32 ATP molecules per glucose.' },
    { id: 'er',       name: 'Rough ER & Ribosomes',    ox: -0.34, oy:  0.26, rad: 0.22, col: SKY,   fact: 'Concentric perinuclear membrane folds studded with ribosomes translating mRNA codons into nascent polypeptide chains.' },
    { id: 'golgi',    name: 'Golgi Apparatus',         ox:  0.34, oy: -0.28, rad: 0.20, col: GOLD,  fact: 'Polarized flattened cisternae stack sorting, glycosylating, and budding cargo vesicles toward cellular targets.' },
    { id: 'membrane', name: 'Fluid Mosaic Membrane',   ox:  0.72, oy: -0.04, rad: 0.22, col: MINT,  fact: '~7.5 nm selective phospholipid bilayer embedded with ion-channel proteins maintaining cellular homeostasis.' },
  ];

  function renderEukaryoticCell(ctx, cx, cy, R, a, time, fx, interactive = null) {
    ctx.save();
    ctx.globalAlpha = a;

    const hiId = interactive && (interactive.selectedId || interactive.hoverId);

    /* Outer extracellular luminescence + Fluid Mosaic Phospholipid Bilayer */
    const outerMem = ctx.createRadialGradient(cx, cy, R * 0.22, cx, cy, R * 1.06);
    outerMem.addColorStop(0, 'rgba(127, 211, 168, 0.05)');
    outerMem.addColorStop(0.68, 'rgba(127, 211, 168, 0.14)');
    outerMem.addColorStop(0.95, 'rgba(127, 211, 168, 0.44)');
    outerMem.addColorStop(1, 'rgba(127, 211, 168, 0)');
    ctx.fillStyle = outerMem;

    const traceMembrane = scaleR => {
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const ang = (i / 72) * TAU;
        const wobble = 1 + 0.042 * Math.sin(ang * 3 + time * 1.15) + 0.022 * Math.cos(ang * 5 - time * 1.6);
        const x = cx + Math.cos(ang) * R * scaleR * wobble;
        const y = cy + Math.sin(ang) * R * 0.78 * scaleR * wobble;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    };

    traceMembrane(1.0);
    ctx.fill();
    ctx.strokeStyle = rgbaStr(MINT, hiId === 'membrane' ? 1.0 : 0.82);
    ctx.lineWidth = hiId === 'membrane' ? 3.2 : 2.2;
    ctx.stroke();

    traceMembrane(0.955);
    ctx.strokeStyle = rgbaStr(MINT, 0.36);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    /* Transmembrane ion channel protein dimers embedded around perimeter */
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * TAU + time * 0.04;
      const wobble = 1 + 0.042 * Math.sin(ang * 3 + time * 1.15) + 0.022 * Math.cos(ang * 5 - time * 1.6);
      const px = cx + Math.cos(ang) * R * 0.978 * wobble;
      const py = cy + Math.sin(ang) * R * 0.78 * 0.978 * wobble;
      glowDot(ctx, px, py, R * 0.045, SKY, a * 0.75, true, fx);
    }

    /* Centrosome (MTOC) & radiating cytoskeleton microtubule transport tracks */
    const mtX = cx + R * 0.16, mtY = cy - R * 0.08;
    ctx.save();
    ctx.strokeStyle = rgbaStr(GOLD, 0.17);
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 11; i++) {
      const ang = (i / 11) * TAU + 0.28;
      const endR = R * (0.72 + (i % 3) * 0.08);
      const ex = mtX + Math.cos(ang) * endR * 0.85;
      const ey = mtY + Math.sin(ang) * endR * 0.65;
      ctx.beginPath();
      ctx.moveTo(mtX, mtY);
      ctx.quadraticCurveTo(lerp(mtX, ex, 0.5) + Math.sin(ang) * 14, lerp(mtY, ey, 0.5) - Math.cos(ang) * 10, ex, ey);
      ctx.stroke();
      /* Active kinesin transport cargo vesicles sliding along tracks */
      const frac = ((time * 0.24 + i * 0.19) % 1);
      const vx = lerp(mtX, ex, frac), vy = lerp(mtY, ey, frac);
      if (i % 2 === 0) glowDot(ctx, vx, vy, 3.2, SKY, a * 0.75, true, fx);
    }
    glowDot(ctx, mtX, mtY, R * 0.06, GOLD, a * 0.85, true, fx);
    ctx.restore();

    /* Rough Endoplasmic Reticulum (perinuclear folded cisternae + ribosomes) */
    ctx.save();
    const erGlow = hiId === 'er' ? 0.95 : 0.62;
    ctx.strokeStyle = rgbaStr(SKY, erGlow);
    ctx.lineWidth = hiId === 'er' ? 2.6 : 1.7;
    const nx = cx - R * 0.14, ny = cy - R * 0.02;
    for (let layer = 0; layer < 4; layer++) {
      const rx = R * (0.34 + layer * 0.065);
      const ry = R * (0.28 + layer * 0.055);
      ctx.beginPath();
      ctx.arc(nx, ny, (rx + ry) * 0.5, 1.05, 3.65);
      ctx.stroke();
      for (let d = 0; d < 5; d++) {
        const aR = 1.2 + d * 0.52;
        const rbX = nx + Math.cos(aR) * (rx + ry) * 0.5;
        const rbY = ny + Math.sin(aR) * (rx + ry) * 0.5;
        glowDot(ctx, rbX, rbY, 2.2, GOLD, a * 0.85, true, fx);
      }
    }
    ctx.restore();

    /* Golgi Apparatus stacked golden cisternae + budding secretory vesicles */
    ctx.save();
    const gx = cx + R * 0.34, gy = cy - R * 0.28;
    ctx.translate(gx, gy);
    ctx.rotate(-0.48);
    ctx.strokeStyle = rgbaStr(GOLD, hiId === 'golgi' ? 0.98 : 0.76);
    ctx.lineWidth = hiId === 'golgi' ? 2.6 : 1.9;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(-R * 0.13, k * R * 0.036);
      ctx.quadraticCurveTo(0, k * R * 0.036 - R * 0.045, R * 0.13, k * R * 0.036);
      ctx.stroke();
    }
    glowDot(ctx, R * 0.17, -R * 0.04, 3.5, GOLD, a * 0.85, true, fx);
    glowDot(ctx, -R * 0.16, R * 0.05, 3.0, PEACH, a * 0.75, true, fx);
    ctx.restore();

    /* Mitochondria with folded cristae + ATP pulse */
    [[0.46, 0.22, 0.42], [-0.52, -0.30, -0.52], [0.22, 0.42, -0.25], [-0.56, 0.26, 0.85]].forEach(([ox, oy, rot], mIdx) => {
      ctx.save();
      ctx.translate(cx + ox * R, cy + oy * R);
      ctx.rotate(rot + Math.sin(time * 0.9 + ox * 4) * 0.06);
      const isHiM = hiId === 'mito' && mIdx === 0;
      ctx.fillStyle = `rgba(255, 176, 150, ${isHiM ? 0.36 : 0.22})`;
      ctx.strokeStyle = rgbaStr(PEACH, isHiM ? 1.0 : 0.85);
      ctx.lineWidth = isHiM ? 2.4 : 1.4;
      ctx.beginPath(); ctx.ellipse(0, 0, Math.max(0.5, R * 0.145), Math.max(0.5, R * 0.068), 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      for (let k = -4; k <= 4; k++) {
        const xk = k * R * 0.025;
        ctx.moveTo(xk, k % 2 === 0 ? -R * 0.045 : -R * 0.02);
        ctx.lineTo(xk, k % 2 === 0 ? R * 0.02 : R * 0.045);
      }
      ctx.strokeStyle = rgbaStr(GOLD, 0.75);
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
      const pulse = 0.45 + 0.4 * Math.sin(time * 2.4 + mIdx);
      glowDot(ctx, cx + ox * R, cy + oy * R, R * 0.055, AMBER, a * pulse * 0.55, true, fx);
    });

    /* Porous Double-Membrane Nucleus + Chromatin Threads + Dense Nucleolus */
    glowDot(ctx, nx, ny, R * 0.44, LAV, a * (hiId === 'nucleus' ? 0.52 : 0.32), false, fx);
    ctx.fillStyle = 'rgba(146, 160, 255, 0.22)';
    ctx.strokeStyle = rgbaStr(LAV, hiId === 'nucleus' ? 1.0 : 0.86);
    ctx.lineWidth = hiId === 'nucleus' ? 2.8 : 1.8;
    ctx.beginPath(); ctx.ellipse(nx, ny, Math.max(0.5, R * 0.28), Math.max(0.5, R * 0.24), 0.18, 0, TAU); ctx.fill(); ctx.stroke();

    /* Nuclear Pores dotted around envelope */
    for (let p = 0; p < 10; p++) {
      const pa = (p / 10) * TAU + 0.2;
      const px = nx + Math.cos(pa) * R * 0.275;
      const py = ny + Math.sin(pa) * R * 0.235;
      glowDot(ctx, px, py, 2.2, CREAM, a * 0.8, true, fx);
    }

    /* Fine spiraling Chromatin / Condensed DNA strands inside the nucleus */
    ctx.save();
    ctx.strokeStyle = rgbaStr(GOLD, 0.55);
    ctx.lineWidth = 1.25;
    for (let c = 0; c < 3; c++) {
      ctx.beginPath();
      for (let s = 0; s <= 18; s++) {
        const ang = (s / 18) * Math.PI * 1.4 + c * 2.1 + time * 0.25;
        const rr = R * (0.07 + 0.13 * Math.sin(s * 0.5 + c));
        const px = nx + Math.cos(ang) * rr;
        const py = ny + Math.sin(ang) * rr * 0.82;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
    glowDot(ctx, nx + R * 0.04, ny - R * 0.03, R * 0.10, GOLD, a * 0.92, true, fx);

    /* Optional clickable organelle focus ring when exploring in #biology */
    if (interactive && hiId) {
      const target = CELL_ORGANELLES.find(o => o.id === hiId);
      if (target) {
        const tx = cx + target.ox * R, ty = cy + target.oy * R;
        ctx.save();
        ctx.strokeStyle = CREAM;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(tx, ty, R * target.rad * 0.72, 0, TAU); ctx.stroke();
        ctx.restore();
        drawBadge(ctx, tx, ty - R * target.rad * 0.76 - 14, target.name, target.col, 'center');
      }
    }

    ctx.restore();
  }

  /* ============================================================================
     00 · POWERS OF TEN: From Quantum Sub-Femtometre to 100,000 Light-Years
     ============================================================================ */
  const intro = (() => {
    const SCALES = [
      { exp: -15, pow: '−15', name: 'A proton', tag: 'r ≈ 0.84 fm · uud quarks' },
      { exp: -10, pow: '−10', name: 'Carbon-12 atom', tag: '1 Å = 100 pm · 2s/2p shells' },
      { exp: -8,  pow: '−8',  name: 'DNA double helix', tag: '2.0 nm wide · 3.4 nm/turn · Genetic code' },
      { exp: -5,  pow: '−5',  name: 'A living cell', tag: '~20 µm · Biosphere meets DNA inside nucleus' },
      { exp: 7,   pow: '7',   name: 'Planet Earth', tag: '12,742 km · Living ocean biosphere' },
      { exp: 13,  pow: '13',  name: 'Solar System', tag: '30 AU to Neptune · Kepler III' },
      { exp: 21,  pow: '21',  name: 'Milky Way', tag: '100,000 ly ≈ 10²¹ m · SBbc spiral' },
    ];

    const ARM_STARS = makeStars(520, 77);
    const BG_STARS = makeStars(150, 19);
    const PLANETS = [
      { r: 0.14, rad: 2.3, c: '#CFC2B4', name: 'Mercury' },
      { r: 0.21, rad: 3.3, c: '#F1CFA0', name: 'Venus' },
      { r: 0.29, rad: 3.7, c: '#7AB8FF', name: 'Earth' },
      { r: 0.37, rad: 2.9, c: '#F09172', name: 'Mars' },
      { r: 0.54, rad: 7.4, c: '#EBBF8D', name: 'Jupiter' },
      { r: 0.70, rad: 6.2, c: '#F5DFAD', name: 'Saturn', ring: true },
      { r: 0.84, rad: 4.3, c: '#9EE4EB', name: 'Uranus' },
      { r: 0.96, rad: 4.2, c: '#789BFF', name: 'Neptune' },
    ];
    const GAL_ARMS = [];
    for (let i = 0; i < 650; i++) {
      const arm = i % 4;
      const frac = Math.pow(Math.random(), 0.78);
      const r = 0.06 + frac * 0.92;
      const theta = arm * (TAU / 4) + r * 3.15 + (Math.random() - 0.5) * (0.46 - r * 0.14);
      const c = r < 0.22 ? GOLD : i % 13 === 0 ? ROSE : i % 5 === 0 ? SKY : CREAM;
      GAL_ARMS.push({ r, theta, sz: 0.65 + Math.random() * 1.65, a: (1 - r * 0.55) * (0.28 + Math.random() * 0.6), c });
    }

    let sceneEl, scaleEl, playBtn, storyBtn, pills;
    let u = 1.0;        // Continuous stage position [0 .. 6.999]
    let targetU = null; // Manual jump target
    let playing = true;
    let lifeStory = false; // Unified Earth (4) -> Cell (3) -> DNA (2) story arc
    let time = 0;
    let lastStop = -1;
    let fxApi = null;
    let glBufCv = null;
    let glBufCtx = null;

    const getRelay = (bw, bh) => {
      if (!glBufCv) {
        glBufCv = document.createElement('canvas');
        glBufCtx = glBufCv.getContext('2d');
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.max(4, Math.round(bw * dpr));
      const ph = Math.max(4, Math.round(bh * dpr));
      if (glBufCv.width !== pw || glBufCv.height !== ph) {
        glBufCv.width = pw;
        glBufCv.height = ph;
      }
      return glBufCtx;
    };

    const showLabel = idx => {
      const s = SCALES[idx];
      if (!s) return;
      if (sceneEl) sceneEl.textContent = s.name;
      if (scaleEl) scaleEl.innerHTML = `10<sup>${s.pow}</sup> m`;
      pills.forEach(p => p.setAttribute('aria-pressed', String(+p.dataset.scaleIdx === idx)));
    };

    const drawProton = (ctx, cx, cy, R, a, fx) => {
      const k = 1 - Math.abs(Math.sin(time * 1.4)) * 0.04;
      glowDot(ctx, cx, cy, R * 1.75, CORAL, 0.22 * a, false, fx);
      glowDot(ctx, cx, cy, R * 1.08, GOLD, 0.18 * a, false, fx);
      /* Bag radius confinement sphere */
      ctx.save();
      ctx.globalAlpha = a * 0.55;
      ctx.strokeStyle = rgbaStr(PEACH, 0.5);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 5]);
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.88 * k, 0, TAU); ctx.stroke();
      ctx.restore();

      const qPos = [0, 1, 2].map(i => {
        const ang = time * 1.9 + i * (TAU / 3);
        const rad = R * (0.36 + 0.08 * Math.sin(time * 3.1 + i * 2.1));
        return { x: cx + Math.cos(ang) * rad, y: cy + Math.sin(ang) * rad * 0.84, c: i === 2 ? SKY : GOLD, label: i === 2 ? 'd' : 'u' };
      });
      /* SU(3) color-confinement gluon flux tubes + oscillating sea pairs */
      for (let i = 0; i < 3; i++) {
        const p1 = qPos[i], p2 = qPos[(i + 1) % 3];
        ctx.save();
        ctx.globalAlpha = a * 0.72;
        ctx.strokeStyle = i === 0 ? GOLD : i === 1 ? MINT : PERI;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        for (let t = 0; t <= 24; t++) {
          const s = t / 24;
          const nx = -(p2.y - p1.y), ny = p2.x - p1.x;
          const nl = Math.hypot(nx, ny) || 1;
          const wave = Math.sin(s * Math.PI * 5 - time * 8 + i) * 5.5 * Math.sin(s * Math.PI);
          const x = lerp(p1.x, p2.x, s) + (nx / nl) * wave;
          const y = lerp(p1.y, p2.y, s) + (ny / nl) * wave;
          if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }
      qPos.forEach(q => {
        glowDot(ctx, q.x, q.y, R * 0.25, q.c, a, true, fx);
        ctx.save();
        ctx.globalAlpha = a * 0.92;
        ctx.font = '700 10.5px ui-monospace, monospace';
        ctx.fillStyle = '#090910';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(q.label, q.x, q.y + 0.5);
        ctx.restore();
      });
      if (a > 0.45) drawScaleBar(ctx, cx - R * 0.72, cy + R * 1.15, R * 0.76, '1 fm (10⁻¹⁵ m)', PEACH);
    };

    const drawAtom = (ctx, cx, cy, R, a, fx) => {
      /* Real quantum electron cloud (Carbon 1s² 2s² 2p² probability halo + nodal lobe) */
      glowDot(ctx, cx, cy, R * 1.25, PERI, 0.22 * a, false, fx);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * TAU + time * 0.45;
        const lobeX = cx + Math.cos(ang) * R * 0.42;
        const lobeY = cy + Math.sin(ang) * R * 0.28;
        glowDot(ctx, lobeX, lobeY, R * 0.42, i % 2 === 0 ? PERI : GOLD, 0.16 * a, false, fx);
      }
      /* Diffuse probability cloud particles (Monte-Carlo sampled s/p density) */
      for (let i = 0; i < 72; i++) {
        const ang = i * 2.39996 + time * (i % 2 ? 0.35 : -0.24);
        const shell = (i % 3 === 0 ? 0.24 : 0.62) + 0.18 * Math.sin(i * 1.7 + time);
        const rx = cx + Math.cos(ang) * R * shell;
        const ry = cy + Math.sin(ang) * R * shell * (0.72 + 0.16 * Math.cos(ang * 2));
        glowDot(ctx, rx, ry, i % 5 === 0 ? 4.4 : 2.5, i % 2 ? SKY : GOLD, 0.48 * a, i % 6 === 0, fx);
      }
      /* Central femtometer nucleus (callout marker, drawn magnified for clarity) */
      flareStar(ctx, cx, cy, R * 0.16, CREAM, a * 0.95, fx);
      glowDot(ctx, cx, cy, R * 0.085, PEACH, a, true, fx);
      if (a > 0.45) {
        drawBadge(ctx, cx + 14, cy - 10, 'Nucleus (~2.7 fm, magnified)', PEACH);
        drawScaleBar(ctx, cx - R * 0.65, cy + R * 1.1, R * 0.85, '1 Å = 100 pm', SKY);
      }
    };

    const drawDna = (ctx, cx, cy, R, a, fx) => {
      const u3 = window.RMUniverse3D;
      if (u3 && u3.ready) {
        const bw = R * 3.1, bh = R * 2.1;
        const rc = getRelay(bw, bh);
        const drawn = u3.renderDnaTo(rc, bw, bh, {
          seq: 'CGCGAATTCGCGCGCGAATTCGCG',
          phase: time * 1.15,
          tiltX: 0.16,
          yawY: Math.sin(time * 0.4) * 0.22,
          camDist: 8.6,
          transparent: true
        });
        if (drawn) {
          ctx.save();
          ctx.globalAlpha = a;
          ctx.drawImage(glBufCv, cx - bw * 0.5, cy - bh * 0.5, bw, bh);
          ctx.restore();
          if (a > 0.45) drawScaleBar(ctx, cx - R * 0.55, cy + R * 1.12, R * 0.72, '2.0 nm B-DNA (1BNA motif)', GOLD);
          return;
        }
      }
      const len = R * 1.95;
      const amp = R * 0.36;
      const bp = 18;
      const phase = time * 1.35;
      for (let i = 0; i < bp; i++) {
        const f = i / (bp - 1);
        const y = cy + (f - 0.5) * len;
        const th = f * TAU * 1.85 + phase;
        const th2 = th + 2.38;
        const x1 = cx + Math.sin(th) * amp, z1 = Math.cos(th);
        const x2 = cx + Math.sin(th2) * amp, z2 = Math.cos(th2);
        const mx = lerp(x1, x2, i % 2 === 0 ? 0.6 : 0.4);
        ctx.save();
        ctx.globalAlpha = a * 0.62;
        ctx.strokeStyle = i % 2 === 0 ? GOLD : MINT;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(mx - 2, y); ctx.stroke();
        ctx.strokeStyle = i % 2 === 0 ? PERI : PEACH;
        ctx.beginPath(); ctx.moveTo(mx + 2, y); ctx.lineTo(x2, y); ctx.stroke();
        ctx.restore();
        glowDot(ctx, x1, y, 4.4 + z1 * 1.6, GOLD, a * (0.5 + 0.5 * (z1 * 0.5 + 0.5)), true, fx);
        glowDot(ctx, x2, y, 4.4 + z2 * 1.6, PERI, a * (0.5 + 0.5 * (z2 * 0.5 + 0.5)), true, fx);
      }
      if (a > 0.45) drawScaleBar(ctx, cx - R * 0.55, cy + R * 1.12, R * 0.72, '2.0 nm diameter', GOLD);
    };

    const drawCell = (ctx, cx, cy, R, a, fx) => {
      renderEukaryoticCell(ctx, cx, cy, R, a, time, fx, null);
      if (a > 0.45) drawScaleBar(ctx, cx - R * 0.65, cy + R * 1.06, R * 0.56, '10 µm (10⁻⁵ m)', MINT);
    };

    const drawEarth = (ctx, cx, cy, R, a, fx) => {
      const u3 = window.RMUniverse3D;
      if (u3 && u3.ready) {
        const bw = R * 2.75, bh = R * 2.75;
        const rc = getRelay(bw, bh);
        const drawn = u3.renderEarthTo(rc, bw, bh, {
          rotY: time * 0.24 - 1.1,
          rotX: 0.14,
          camDist: 3.15,
          time,
          iceLat: 0.81,
          warmth: 0.08,
          atmoHex: '#5BB6FF',
          transparent: true
        });
        if (drawn) {
          ctx.save();
          ctx.globalAlpha = a;
          ctx.drawImage(glBufCv, cx - bw * 0.5, cy - bh * 0.5, bw, bh);
          ctx.restore();
          if (a > 0.45) drawScaleBar(ctx, cx - R * 0.62, cy + R * 1.18, R * 0.78, '5,000 km · Living Biosphere', SKY);
          return;
        }
      }
      glowDot(ctx, cx, cy, R * 1.48, SKY, 0.28 * a, false, fx);
      ctx.save();
      ctx.globalAlpha = a;
      const sunGrad = ctx.createRadialGradient(cx - R * 0.36, cy - R * 0.34, R * 0.08, cx, cy, R);
      sunGrad.addColorStop(0, '#4FA3FF');
      sunGrad.addColorStop(0.55, '#1B4B8C');
      sunGrad.addColorStop(0.88, '#091A3A');
      sunGrad.addColorStop(1, '#040917');
      ctx.fillStyle = sunGrad;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
      ctx.restore();
      if (a > 0.45) drawScaleBar(ctx, cx - R * 0.62, cy + R * 1.18, R * 0.78, '5,000 km', SKY);
    };

    const drawSolar = (ctx, cx, cy, R, a, fx) => {
      glowDot(ctx, cx, cy, R * 0.25, GOLD, a * 0.9, true, fx);
      flareStar(ctx, cx, cy, R * 0.34, GOLD, a * 0.95, fx);
      /* Faint Kuiper dust disk */
      ctx.save();
      ctx.globalAlpha = a;
      PLANETS.forEach((p, i) => {
        const orbitR = p.r * R;
        ctx.strokeStyle = 'rgba(255,243,223,0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(cx, cy, orbitR, orbitR * 0.58, -0.14, 0, TAU); ctx.stroke();
        /* Kepler's Third Law: omega proportional to r^(-1.5) */
        const ang = time * 0.32 * Math.pow(p.r, -1.3) + i * 1.15;
        const ox = Math.cos(ang) * orbitR;
        const oy = Math.sin(ang) * orbitR * 0.58;
        const rot = -0.14;
        const px = cx + ox * Math.cos(rot) - oy * Math.sin(rot);
        const py = cy + ox * Math.sin(rot) + oy * Math.cos(rot);
        if (p.ring) {
          ctx.strokeStyle = 'rgba(245,223,173,0.72)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(px, py, p.rad * 2.15, p.rad * 0.72, -0.35, 0, TAU); ctx.stroke();
        }
        glowDot(ctx, px, py, p.rad * 1.55, p.c, a * 0.75, false, fx);
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(px, py, p.rad, 0, TAU); ctx.fill();
      });
      ctx.restore();
      if (a > 0.45) drawScaleBar(ctx, cx - R * 0.7, cy + R * 0.76, R * 0.5, '15 AU (2.2×10¹² m)', GOLD);
    };

    const drawGalaxy = (ctx, cx, cy, R, a, fx) => {
      glowDot(ctx, cx, cy, R * 0.56, GOLD, a * 0.46, false, fx);
      flareStar(ctx, cx, cy, R * 0.24, CREAM, a * 0.9, fx);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.24);
      ctx.scale(1, 0.52);
      const rot = time * 0.09;
      for (let i = 0; i < GAL_ARMS.length; i++) {
        const g = GAL_ARMS[i];
        const th = g.theta + rot;
        const x = Math.cos(th) * g.r * R;
        const y = Math.sin(th) * g.r * R;
        ctx.fillStyle = rgbaStr(g.c, g.a * a);
        ctx.beginPath(); ctx.arc(x, y, g.sz, 0, TAU); ctx.fill();
        if (i % 19 === 0 && fx && fx.bloom) {
          const sx = cx + (x * Math.cos(-0.24) - y * 0.52 * Math.sin(-0.24));
          const sy = cy + (x * Math.sin(-0.24) + y * 0.52 * Math.cos(-0.24));
          const bs = fx.scale;
          fx.bloom.fillStyle = rgbaStr(g.c, g.a * a * 0.45);
          fx.bloom.beginPath(); fx.bloom.arc(sx * bs, sy * bs, 3.5, 0, TAU); fx.bloom.fill();
        }
      }
      /* Barred galactic bulge + Sun's position ~26,000 ly from Sag A* */
      const sunTh = 1.9 + rot;
      const sx = Math.cos(sunTh) * 0.52 * R;
      const sy = Math.sin(sunTh) * 0.52 * R;
      ctx.strokeStyle = rgbaStr(SKY, a * 0.85);
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(sx, sy, 8, 0, TAU); ctx.stroke();
      ctx.restore();
      if (a > 0.45) {
        drawBadge(ctx, cx + R * 0.34, cy - R * 0.42, 'Sun (~26,000 ly from core)', SKY);
        drawScaleBar(ctx, cx - R * 0.65, cy + R * 0.72, R * 0.55, '25,000 ly (~2.4×10²⁰ m)', GOLD);
      }
    };

    const PAINTERS = [drawProton, drawAtom, drawDna, drawCell, drawEarth, drawSolar, drawGalaxy];

    return {
      init(root, canvas, api) {
        fxApi = api;
        sceneEl = $('[data-scene]', root);
        scaleEl = $('[data-scale]', root);
        playBtn = $('[data-intro-play]', root);
        storyBtn = $('[data-story-life]', root);
        pills = $$('[data-scale-idx]', root);

        const syncPlayBtn = () => {
          if (!playBtn) return;
          playBtn.setAttribute('aria-pressed', String(!playing));
          playBtn.textContent = playing ? 'Pause' : 'Play';
        };

        pills.forEach(p => {
          p.addEventListener('click', () => {
            targetU = +p.dataset.scaleIdx;
            playing = false;
            lifeStory = false;
            storyBtn?.setAttribute('aria-pressed', 'false');
            syncPlayBtn();
            if (reduce.matches) {
              u = targetU;
              targetU = null;
            }
            lastStop = targetU !== null ? targetU : Math.round(u) % SCALES.length;
            showLabel(lastStop);
            api.drawNow();
          });
        });

        storyBtn?.addEventListener('click', () => {
          lifeStory = !lifeStory;
          storyBtn.setAttribute('aria-pressed', String(lifeStory));
          if (lifeStory) {
            u = 4.0;
            targetU = null;
            playing = true;
            syncPlayBtn();
            lastStop = 4;
            showLabel(4);
          }
          api.drawNow();
        });

        if (playBtn) {
          playBtn.addEventListener('click', () => {
            playing = !playing;
            if (!playing) lifeStory = false;
            storyBtn?.setAttribute('aria-pressed', String(lifeStory));
            syncPlayBtn();
          });
        }

        showLabel(1);
      },

      frame(ctx, W, H, now, dt, fx) {
        time += dt;
        paintBackdrop(ctx, W, H, lifeStory ? MINT : PERI, 0.5);
        paintStars(ctx, BG_STARS, W, H, time, 0.85, time * 4, 0);

        if (targetU !== null) {
          const diff = targetU - u;
          u += diff * Math.min(1, dt * 13.0);
          if (Math.abs(diff) < 0.008) {
            u = targetU;
            showLabel(targetU);
            targetU = null;
          }
        } else if (lifeStory && playing && !reduce.matches) {
          /* Seamless unified biological descent: Planet Earth (4) -> Living Cell (3) -> DNA Helix (2) */
          u -= dt * 0.22;
          if (u < 1.92) u = 4.08;
        } else if (playing && !reduce.matches) {
          u = (u + dt * 0.21) % SCALES.length;
        }

        const safeU = ((u % SCALES.length) + SCALES.length) % SCALES.length;
        const baseIdx = Math.floor(safeU) % SCALES.length;
        const nextIdx = (baseIdx + 1) % SCALES.length;
        const f = safeU - Math.floor(safeU);
        const e = ease(f);

        if (targetU === null && playing && baseIdx !== lastStop && (f < 0.35 || lifeStory)) {
          const roundIdx = clamp(Math.round(safeU), 0, SCALES.length - 1);
          lastStop = baseIdx;
          showLabel(roundIdx);
        }

        const cx = W * 0.5, cy = H * 0.48;
        const baseR = Math.min(W, H) * 0.34;

        /* Outgoing scale expands smoothly out of view while next rises cleanly from the core */
        const outScale = 1 + e * 3.2;
        const outAlpha = Math.max(0, 1 - e * 1.45);
        const inScale = 0.2 + e * 0.8;
        const inAlpha = clamp((e - 0.18) / 0.82, 0, 1);

        if (inAlpha > 0.01) PAINTERS[nextIdx](ctx, cx, cy, baseR * inScale, inAlpha, fx);
        if (outAlpha > 0.01) PAINTERS[baseIdx](ctx, cx, cy, baseR * outScale, outAlpha, fx);

        /* Subtle warp-speed micro streaks during transitions */
        if (e > 0.1 && e < 0.9 && !reduce.matches) {
          const streakAlpha = Math.sin(e * Math.PI) * 0.25;
          ctx.save();
          ctx.strokeStyle = rgbaStr(CREAM, streakAlpha);
          ctx.lineWidth = 1;
          for (let i = 0; i < 18; i++) {
            const ang = (i / 18) * TAU + time * 0.3;
            const r1 = baseR * (0.55 + ((time * 1.4 + i * 0.19) % 1) * 0.9);
            const r2 = r1 + 16;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
            ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
            ctx.stroke();
          }
          ctx.restore();
        }

        /* Floating context badge */
        const active = SCALES[clamp(Math.round(safeU), 0, SCALES.length - 1)];
        const hudText = lifeStory ? `Planet → Cell → DNA · ${active.name}` : active.tag;
        drawBadge(ctx, 16, 16, hudText, lifeStory ? MINT : GOLD);
        fx.compositeBloom(0.58);
      },
    };
  })();

  /* ============================================================================
     01 · PHYSICS: Symplectic Velocity-Verlet Gravity, Funnel & Kepler Equal Areas
     Canonical AU units (r₀ = 1.00 AU, M₀ = 1.00 M☉ -> v_circ = 29.78 km/s)
     ============================================================================ */
  const physics = (() => {
    const V_EARTH = 29.7847; // km/s at 1 AU around 1 M☉
    const STARS = makeStars(130, 11);
    let mu = 1.0;        // GM in AU³/(yr/2π)² units -> circular v at r=1 is 1.0
    let speedFrac = 0.85;
    let showVec = true;
    let state, trail, wedges, wedgeTimer, lastWedgePt, tElapsed;
    let rootEl, speedIn, massIn, vecBtn, outEl, fxApi;

    function resetOrbit() {
      const r0 = 1.0;
      const vx = 0;
      const vy = -speedFrac; // CCW in screen space (y down -> vy < 0 launches up)
      state = { x: r0, y: 0, vx, vy };
      trail = [{ x: state.x, y: state.y }];
      wedges = [];
      wedgeTimer = 0;
      lastWedgePt = { x: state.x, y: state.y };
      tElapsed = 0;
      updateReadout();
    }

    function orbitalElements() {
      const { x, y, vx, vy } = state;
      const r = Math.hypot(x, y);
      const v2 = vx * vx + vy * vy;
      const eps = 0.5 * v2 - mu / r;          // Specific energy (circular at r=1, mu=1 -> -0.5)
      const h = x * vy - y * vx;              // Specific angular momentum
      const disc = Math.max(0, 1 + (2 * eps * h * h) / (mu * mu));
      const ecc = Math.sqrt(disc);
      const a = eps < -1e-4 ? -mu / (2 * eps) : Infinity;
      const rp = (h * h) / (mu * (1 + ecc));
      const ra = eps < -1e-4 ? a * (1 + ecc) : Infinity;
      const T = eps < -1e-4 ? Math.pow(a, 1.5) / Math.sqrt(mu) : Infinity;
      const vKmS = Math.sqrt(v2) * V_EARTH;
      const kind = eps >= -1e-4 ? 'Hyperbolic escape' : ecc < 0.03 ? 'Circular' : ecc > 0.55 ? 'Cometary ellipse' : 'Elliptical';
      return { r, eps, ecc, a, rp, ra, T, vKmS, K: 0.5 * v2, U: -mu / r, kind };
    }

    function updateReadout() {
      if (!outEl) return;
      const el = orbitalElements();
      const rpStr = el.rp.toFixed(2);
      const raStr = Number.isFinite(el.ra) ? `${el.ra.toFixed(2)} AU` : '∞ (unbound)';
      const tStr = Number.isFinite(el.T) ? `${el.T.toFixed(2)} yr` : 'Escape';
      outEl.textContent = `${el.kind} · e = ${el.ecc.toFixed(3)} · v = ${el.vKmS.toFixed(1)} km/s · rₚ = ${rpStr} AU · rₐ = ${raStr} · T = ${tStr}`;
    }

    function stepVerlet(dtPhys) {
      const sub = 14;
      const h = dtPhys / sub;
      for (let i = 0; i < sub; i++) {
        const r1 = Math.max(0.08, Math.hypot(state.x, state.y));
        const f1 = -mu / (r1 * r1 * r1);
        const ax1 = f1 * state.x, ay1 = f1 * state.y;
        const nx = state.x + state.vx * h + 0.5 * ax1 * h * h;
        const ny = state.y + state.vy * h + 0.5 * ay1 * h * h;
        const r2 = Math.max(0.08, Math.hypot(nx, ny));
        const f2 = -mu / (r2 * r2 * r2);
        state.vx += 0.5 * (ax1 + f2 * nx) * h;
        state.vy += 0.5 * (ay1 + f2 * ny) * h;
        state.x = nx;
        state.y = ny;
      }
      tElapsed += dtPhys;
      wedgeTimer += dtPhys;
      if (wedgeTimer >= 0.34) {
        wedgeTimer -= 0.34;
        wedges.push({ p1: lastWedgePt, p2: { x: state.x, y: state.y } });
        lastWedgePt = { x: state.x, y: state.y };
        if (wedges.length > 10) wedges.shift();
      }
      const last = trail[trail.length - 1];
      if (!last || Math.hypot(state.x - last.x, state.y - last.y) > 0.025) {
        trail.push({ x: state.x, y: state.y });
        if (trail.length > 420) trail.shift();
      }
      /* Auto-relaunch unbound escape probes once far off stage */
      if (Math.hypot(state.x, state.y) > 4.2 && orbitalElements().eps >= 0) resetOrbit();
    }

    return {
      init(root, canvas, api) {
        rootEl = root; fxApi = api;
        speedIn = $('[data-speed]', root);
        massIn = $('[data-mass]', root);
        vecBtn = $('[data-vectors]', root);
        outEl = $('[data-out]', root);

        const syncControls = () => {
          speedFrac = (+speedIn.value) / 100;
          mu = (+massIn.value) / 100;
        };

        speedIn?.addEventListener('input', () => { syncControls(); resetOrbit(); api.drawNow(); });
        massIn?.addEventListener('input', () => { syncControls(); resetOrbit(); api.drawNow(); });

        const applyPreset = p => {
          const map = { circle: [100, 100], ellipse: [85, 100], comet: [55, 100], escape: [146, 100] };
          const [sp, m] = map[p] || [85, 100];
          if (speedIn) speedIn.value = sp;
          if (massIn) massIn.value = m;
          syncControls();
          resetOrbit();
          api.drawNow();
        };
        const setOrbitBtn = choice(root, 'data-orbit', 'ellipse', applyPreset);

        vecBtn?.addEventListener('click', () => {
          showVec = !showVec;
          vecBtn.setAttribute('aria-pressed', String(showVec));
          vecBtn.textContent = showVec ? 'Vectors on' : 'Vectors off';
          api.drawNow();
        });

        $('[data-relaunch]', root)?.addEventListener('click', () => {
          resetOrbit();
          api.drawNow();
        });

        /* Interactive click/tap sling-relaunch anywhere on the orbital stage */
        canvas.addEventListener('pointerdown', e => {
          const rect = canvas.getBoundingClientRect();
          const cx = rect.width * 0.5, cy = rect.height * 0.52;
          const sc = Math.min(rect.width, rect.height) * 0.25;
          const px = (e.clientX - rect.left - cx) / sc;
          const py = (e.clientY - rect.top - cy) / sc;
          const r = Math.hypot(px, py);
          if (r > 0.35 && r < 2.1) {
            const vMag = speedFrac / Math.sqrt(r * 0.8 + 0.2);
            state = { x: px, y: py, vx: -py / r * vMag, vy: px / r * vMag };
            trail = [{ x: px, y: py }];
            wedges = []; wedgeTimer = 0; lastWedgePt = { x: px, y: py };
            setOrbitBtn('');
            updateReadout();
            api.drawNow();
          }
        });

        syncControls();
        resetOrbit();
      },

      frame(ctx, W, H, now, dt, fx) {
        if (!reduce.matches) stepVerlet(dt * 1.45);
        updateReadout();

        paintBackdrop(ctx, W, H, GOLD, 0.52);
        paintStars(ctx, STARS, W, H, now * 0.001, 0.72);

        const cx = W * 0.5, cy = H * 0.52;
        const sc = Math.min(W, H) * 0.25;
        const toScreen = (x, y) => [cx + x * sc, cy + y * sc];

        /* 3D Spacetime Potential Funnel Grid: z = -mu / sqrt(r^2 + 0.14) */
        ctx.save();
        ctx.strokeStyle = 'rgba(146,160,255,0.13)';
        ctx.lineWidth = 1;
        const maxR = Math.max(W, H) * 0.58 / sc;
        for (let ring = 0.35; ring <= 2.4; ring += 0.35) {
          const dip = Math.min(28, (mu * 8.5) / (ring + 0.28));
          ctx.beginPath();
          ctx.ellipse(cx, cy + dip * 0.45, ring * sc, ring * sc * 0.92, 0, 0, TAU);
          ctx.stroke();
        }
        for (let a = 0; a < 12; a++) {
          const ang = (a / 12) * TAU;
          ctx.beginPath();
          for (let s = 0; s <= 18; s++) {
            const r = 0.22 + (s / 18) * maxR;
            const dip = Math.min(34, (mu * 8.5) / (r + 0.26));
            const x = cx + Math.cos(ang) * r * sc;
            const y = cy + Math.sin(ang) * r * sc * 0.92 + dip * 0.45;
            if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();

        /* Kepler's 2nd Law equal-area swept sectors */
        wedges.forEach((w, idx) => {
          const [x1, y1] = toScreen(w.p1.x, w.p1.y);
          const [x2, y2] = toScreen(w.p2.x, w.p2.y);
          const a = ((idx + 1) / wedges.length) * 0.22;
          ctx.fillStyle = idx % 2 === 0 ? `rgba(244,201,139,${a})` : `rgba(146,160,255,${a})`;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.closePath();
          ctx.fill();
        });

        /* Luminous trajectory trail with age fade */
        if (trail.length > 1) {
          ctx.save();
          ctx.lineWidth = 2.0;
          for (let i = 1; i < trail.length; i++) {
            const frac = i / trail.length;
            const [ax, ay] = toScreen(trail[i - 1].x, trail[i - 1].y);
            const [bx, by] = toScreen(trail[i].x, trail[i].y);
            ctx.strokeStyle = `rgba(244,201,139,${frac * 0.72})`;
            ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
          }
          ctx.restore();
        }

        /* Central star scaled cleanly by mass^(1/3) */
        const starR = 13 * Math.cbrt(mu);
        glowDot(ctx, cx, cy, starR * 4.2, AMBER, 0.34, false, fx);
        flareStar(ctx, cx, cy, starR * 2.2, GOLD, 0.95, fx);
        ctx.fillStyle = CREAM;
        ctx.beginPath(); ctx.arc(cx, cy, starR * 0.62, 0, TAU); ctx.fill();

        /* Planet + anti-solar comet/ion tail + 3D solar shading */
        const [px, py] = toScreen(state.x, state.y);
        const dist = Math.hypot(state.x, state.y);
        const angFromSun = Math.atan2(state.y, state.x);
        const tailLen = clamp(28 / (dist * dist + 0.15), 10, 72);
        const tGrad = ctx.createLinearGradient(px, py, px + Math.cos(angFromSun) * tailLen, py + Math.sin(angFromSun) * tailLen);
        tGrad.addColorStop(0, 'rgba(154,230,255,0.45)');
        tGrad.addColorStop(1, 'rgba(154,230,255,0)');
        ctx.save();
        ctx.strokeStyle = tGrad;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(angFromSun) * tailLen, py + Math.sin(angFromSun) * tailLen);
        ctx.stroke();
        ctx.restore();

        glowDot(ctx, px, py, 16, SKY, 0.65, true, fx);
        ctx.save();
        const litX = px - Math.cos(angFromSun) * 3.2;
        const litY = py - Math.sin(angFromSun) * 3.2;
        const pGrad = ctx.createRadialGradient(litX, litY, 1.5, px, py, 7.5);
        pGrad.addColorStop(0, CREAM);
        pGrad.addColorStop(0.55, SKY);
        pGrad.addColorStop(1, '#1A2B55');
        ctx.fillStyle = pGrad;
        ctx.beginPath(); ctx.arc(px, py, 7.5, 0, TAU); ctx.fill();
        ctx.restore();

        /* Velocity (v) and Gravitational Acceleration (a) vectors */
        if (showVec) {
          const vScale = 44;
          drawArrow(ctx, px, py, px + state.vx * vScale, py + state.vy * vScale, MINT, 2.2, 8);
          const r3 = Math.pow(Math.max(0.22, dist), 3);
          const fxVec = (-mu * state.x) / r3;
          const fyVec = (-mu * state.y) / r3;
          const aLen = clamp(Math.hypot(fxVec, fyVec), 0.1, 2.6) * 36;
          const aAng = Math.atan2(fyVec, fxVec);
          drawArrow(ctx, px, py, px + Math.cos(aAng) * aLen, py + Math.sin(aAng) * aLen, PEACH, 2.2, 8);
          drawBadge(ctx, px + state.vx * vScale + 6, py + state.vy * vScale - 10, 'v', MINT);
        }

        /* Live Energy Conservation HUD (K kinetic, U potential, Total E) */
        const el = orbitalElements();
        drawBadge(ctx, 14, 14, `K ${el.K.toFixed(2)}  U ${el.U.toFixed(2)}  E ${el.eps.toFixed(2)}`, GOLD);
        drawScaleBar(ctx, 16, H - 14, sc, '1.00 AU (1.496×10¹¹ m)', CREAM);
        fx.compositeBloom(0.65);
      },
    };
  })();

  /* ============================================================================
     02 · CHEMISTRY: Exact Hydrogenic Wavefunctions psi_{nlm} = R_{nl}(r) Y_{lm}
     ============================================================================ */
  const chemistry = (() => {
    const ORBITALS = {
      '1s':     { n: 1, l: 0, m: 0, label: '1s',      rMax: 7.5,  rn: 0, an: 0, E: -13.61, desc: 'Spherical ground state · 0 nodes' },
      '2s':     { n: 2, l: 0, m: 0, label: '2s',      rMax: 14.0, rn: 1, an: 0, E: -3.40,  desc: '1 radial node at r = 2 a₀' },
      '2p':     { n: 2, l: 1, m: 0, label: '2p_z',    rMax: 14.0, rn: 0, an: 1, E: -3.40,  desc: '1 nodal plane (z = 0)' },
      '3s':     { n: 3, l: 0, m: 0, label: '3s',      rMax: 22.0, rn: 2, an: 0, E: -1.51,  desc: '2 nested radial nodes' },
      '3p':     { n: 3, l: 1, m: 0, label: '3p_z',    rMax: 22.0, rn: 1, an: 1, E: -1.51,  desc: '1 radial node (6 a₀) + 1 nodal plane' },
      '3dz2':   { n: 3, l: 2, m: 0, label: '3d_z²',   rMax: 23.0, rn: 0, an: 2, E: -1.51,  desc: 'Toroidal ring + 2 nodal cones (54.7°)' },
      '3dx2y2': { n: 3, l: 2, m: 2, label: '3d_x²−y²',rMax: 23.0, rn: 0, an: 2, E: -1.51,  desc: '4 cloverleaf lobes (|mₗ|=2) · xy nodal planes' },
      '4fz3':   { n: 4, l: 3, m: 0, label: '4f_z³',   rMax: 32.0, rn: 0, an: 3, E: -0.85,  desc: '2 outer rings + 2 caps · 3 nodal surfaces' },
    };

    /* Exact radial wavefunction R_{nl}(r) (unnormalized proportionality, atomic units a₀=1) */
    function Rnl(id, r) {
      if (id === '1s') return 2 * Math.exp(-r);
      if (id === '2s') return 0.7071 * (1 - 0.5 * r) * Math.exp(-r * 0.5);
      if (id === '2p') return 0.2041 * r * Math.exp(-r * 0.5);
      if (id === '3s') return 0.3849 * (1 - (2 / 3) * r + (2 / 27) * r * r) * Math.exp(-r / 3);
      if (id === '3p') return 0.1361 * (4 - (2 / 3) * r) * (r / 3) * Math.exp(-r / 3);
      if (id === '3dz2' || id === '3dx2y2') return 0.0442 * (r * r / 9) * Math.exp(-r / 3);
      if (id === '4fz3') return 0.008 * (r * r * r / 27) * Math.exp(-r * 0.25);
      return 0;
    }

    /* Real spherical harmonic Y_{lm}(theta, phi) */
    function Ylm(id, ct, st, phi) {
      if (id === '1s' || id === '2s' || id === '3s') return 0.28209;
      if (id === '2p' || id === '3p') return 0.48860 * ct;
      if (id === '3dz2') return 0.31539 * (3 * ct * ct - 1);
      if (id === '3dx2y2') return 0.54627 * st * st * Math.cos(2 * phi);
      if (id === '4fz3') return 0.37318 * (5 * ct * ct * ct - 3 * ct);
      return 0;
    }

    function evalPsi(id, x, y, z) {
      const r = Math.hypot(x, y, z);
      if (r < 1e-6) return id.endsWith('s') ? Rnl(id, 0) * Ylm(id, 1, 0, 0) : 0;
      const ct = z / r;
      const st = Math.sqrt(Math.max(0, 1 - ct * ct));
      const phi = Math.atan2(y, x);
      return Rnl(id, r) * Ylm(id, ct, st, phi);
    }

    const cam = { ax: 0.42, ay: 0.36, vx: 0, vy: 0, dragging: false };
    let current = '2p';
    let viewMode = 'cloud';
    let pts = [];
    let sliceCv = null;
    let radCurve = [];
    let outEl;

    function buildOrbital(id) {
      current = id;
      const meta = ORBITALS[id];
      const N_BINS = 512;
      const dr = meta.rMax / N_BINS;
      const cdf = new Float64Array(N_BINS);
      let sum = 0, pMax = 1e-9;
      radCurve = [];
      for (let i = 0; i < N_BINS; i++) {
        const r = (i + 0.5) * dr;
        const radVal = Rnl(id, r);
        const P = r * r * radVal * radVal;
        sum += P;
        cdf[i] = sum;
        if (P > pMax) pMax = P;
        if (i % 4 === 0) radCurve.push([r / meta.rMax, P]);
      }
      for (let i = 0; i < radCurve.length; i++) radCurve[i][1] /= pMax;
      for (let i = 0; i < N_BINS; i++) cdf[i] /= sum;

      /* Find max angular probability |Y_{lm}|^2 on grid for exact rejection */
      let yMax = 0;
      for (let i = 0; i <= 100; i++) {
        const ct = -1 + (2 * i) / 100;
        const st = Math.sqrt(Math.max(0, 1 - ct * ct));
        const yv = Ylm(id, ct, st, 0);
        if (yv * yv > yMax) yMax = yv * yv;
      }

      const COUNT = 2600;
      pts = [];
      for (let k = 0; k < COUNT; k++) {
        const u = Math.random();
        let lo = 0, hi = N_BINS - 1;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] < u) lo = mid + 1; else hi = mid; }
        const r = (lo + Math.random()) * dr;

        let ct = 0, st = 1, phi = 0, yVal = 0;
        for (let tries = 0; tries < 24; tries++) {
          ct = Math.random() * 2 - 1;
          st = Math.sqrt(Math.max(0, 1 - ct * ct));
          phi = Math.random() * TAU;
          yVal = Ylm(id, ct, st, phi);
          if (Math.random() * yMax <= yVal * yVal) break;
        }
        const psiSign = (Rnl(id, r) * yVal) >= 0 ? 1 : -1;
        pts.push({
          x: r * st * Math.cos(phi) / meta.rMax,
          y: r * ct / meta.rMax, // z-up quantum axis maps cleanly to screen vertical
          z: r * st * Math.sin(phi) / meta.rMax,
          sign: psiSign,
          hot: Math.abs(yVal * yVal / (yMax || 1)) > 0.62,
        });
      }

      /* Pre-bake crisp high-res 2D Nodal Tomography slice (xz plane, or xy for 3d_x^2-y^2) */
      const S = 220;
      if (!sliceCv) { sliceCv = document.createElement('canvas'); sliceCv.width = sliceCv.height = S; }
      const sctx = sliceCv.getContext('2d');
      const img = sctx.createImageData(S, S);
      const grid = new Float32Array(S * S);
      let gMax = 1e-9;
      for (let py = 0; py < S; py++) {
        for (let px = 0; px < S; px++) {
          const u = ((px / (S - 1)) * 2 - 1) * meta.rMax;
          const v = ((1 - py / (S - 1)) * 2 - 1) * meta.rMax;
          const val = id === '3dx2y2' ? evalPsi(id, u, v, 0) : evalPsi(id, u, 0, v);
          grid[py * S + px] = val;
          if (Math.abs(val) > gMax) gMax = Math.abs(val);
        }
      }
      for (let i = 0; i < S * S; i++) {
        const norm = grid[i] / gMax;
        const amp = Math.pow(Math.abs(norm), 0.62); // compressed HDR display curve
        const pos = grid[i] >= 0;
        img.data[i * 4 + 0] = pos ? Math.round(6 + 244 * amp) : Math.round(6 + 135 * amp);
        img.data[i * 4 + 1] = pos ? Math.round(6 + 195 * amp) : Math.round(6 + 158 * amp);
        img.data[i * 4 + 2] = pos ? Math.round(13 + 125 * amp) : Math.round(13 + 242 * amp);
        img.data[i * 4 + 3] = 255;
      }
      sctx.putImageData(img, 0, 0);

      if (outEl) {
        outEl.textContent = `${meta.label} · n=${meta.n}, l=${meta.l}, |mₗ|=${meta.m} · E = ${meta.E.toFixed(2)} eV · ${meta.rn} radial / ${meta.an} angular nodes · ${meta.desc}`;
      }
    }

    return {
      init(root, canvas, api) {
        outEl = $('[data-out]', root);
        choice(root, 'data-orbital', '2p', id => { buildOrbital(id); api.drawNow(); });
        choice(root, 'data-chemview', 'cloud', mode => { viewMode = mode; api.drawNow(); });
        dragRotate(canvas, cam, () => api.drawNow());
        buildOrbital('2p');
      },

      frame(ctx, W, H, now, dt, fx) {
        paintBackdrop(ctx, W, H, PERI, 0.5);
        const meta = ORBITALS[current];

        if (viewMode === 'slice') {
          const portrait = W < 500;
          const S = portrait ? Math.min(W * 0.78, H * 0.48) : Math.min(W * 0.72, H * 0.84);
          const sx = portrait ? (W - S) * 0.5 : W * 0.36 - S * 0.5;
          const sy = portrait ? 42 : H * 0.5 - S * 0.5;
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(sx, sy, S, S, 14);
          else ctx.rect(sx, sy, S, S);
          ctx.clip();
          ctx.drawImage(sliceCv, sx, sy, S, S);
          ctx.restore();
          ctx.strokeStyle = 'rgba(255,243,223,0.22)';
          ctx.lineWidth = 1;
          ctx.strokeRect(sx, sy, S, S);

          /* Subtle dashed nodal planes guide */
          ctx.save();
          ctx.strokeStyle = 'rgba(255,243,223,0.34)';
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          if (meta.an === 1) {
            ctx.moveTo(sx, sy + S * 0.5); ctx.lineTo(sx + S, sy + S * 0.5);
          } else if (current === '3dz2') {
            const k = Math.tan(Math.acos(Math.sqrt(1 / 3)));
            ctx.moveTo(sx, sy + S * 0.5 - (S * 0.5) / k); ctx.lineTo(sx + S, sy + S * 0.5 + (S * 0.5) / k);
            ctx.moveTo(sx, sy + S * 0.5 + (S * 0.5) / k); ctx.lineTo(sx + S, sy + S * 0.5 - (S * 0.5) / k);
          } else if (current === '3dx2y2') {
            ctx.moveTo(sx, sy); ctx.lineTo(sx + S, sy + S);
            ctx.moveTo(sx + S, sy); ctx.lineTo(sx, sy + S);
          }
          ctx.stroke();
          ctx.restore();
          drawBadge(ctx, sx + 10, sy + 10, current === '3dx2y2' ? 'x–y plane slice' : 'x–z plane slice', GOLD);

          /* Radial probability P(r) = 4*pi*r^2*|R_nl|^2 live graph */
          const gx = portrait ? 20 : Math.max(sx + S + 22, W * 0.64);
          const gw = portrait ? W - 40 : Math.max(120, W - gx - 20);
          const gh = portrait ? Math.max(92, H - (sy + S + 56)) : Math.min(180, H * 0.52);
          const gy = portrait ? sy + S + 16 : H * 0.5 - gh * 0.5;
          if (gw > 95 && gh > 64) {
            ctx.save();
            ctx.fillStyle = 'rgba(10,11,22,0.72)';
            ctx.strokeStyle = 'rgba(255,243,223,0.16)';
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(gx, gy, gw, gh, 12);
            else ctx.rect(gx, gy, gw, gh);
            ctx.fill(); ctx.stroke();

            ctx.font = '600 10.5px ui-monospace, monospace';
            ctx.fillStyle = rgbaStr(CREAM, 0.82);
            ctx.fillText('Radial density P(r) = r²|Rₙₗ|²', gx + 12, gy + 20);

            const px0 = gx + 14, pw = gw - 28, py0 = gy + gh - 22, ph = gh - 52;
            ctx.strokeStyle = 'rgba(255,243,223,0.22)';
            ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(px0 + pw, py0); ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(px0, py0);
            radCurve.forEach(([rf, pf]) => ctx.lineTo(px0 + rf * pw, py0 - pf * ph));
            ctx.lineTo(px0 + pw, py0);
            ctx.closePath();
            ctx.fillStyle = 'rgba(146,160,255,0.28)';
            ctx.fill();

            ctx.beginPath();
            radCurve.forEach(([rf, pf], idx) => {
              const x = px0 + rf * pw, y = py0 - pf * ph;
              if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            });
            ctx.strokeStyle = GOLD;
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = 'rgba(255,243,223,0.6)';
            ctx.fillText(`0 a₀`, px0, py0 + 14);
            ctx.textAlign = 'right';
            ctx.fillText(`${meta.rMax} a₀`, px0 + pw, py0 + 14);
            ctx.restore();
          }
          drawScaleBar(ctx, 18, H - 14, (5 / meta.rMax) * S * 0.5, '5 a₀ (265 pm)', CREAM);
          return;
        }

        /* 3D Volumetric Probability Cloud with depth-sorted glow */
        if (!reduce.matches) stepCam(cam, dt, 0.22);
        const cx = W * 0.5, cy = H * 0.5;
        const R = Math.min(W, H) * 0.42;
        const ca = Math.cos(cam.ay), sa = Math.sin(cam.ay);
        const cb = Math.cos(cam.ax), sb = Math.sin(cam.ax);

        /* Subtle triaxial reference axes */
        ctx.save();
        ctx.strokeStyle = 'rgba(255,243,223,0.14)';
        ctx.lineWidth = 1;
        [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(([ax, ay, az]) => {
          const rx = ax * ca - az * sa;
          const rz1 = ax * sa + az * ca;
          const ry = ay * cb - rz1 * sb;
          ctx.beginPath();
          ctx.moveTo(cx - rx * R * 0.85, cy - ry * R * 0.85);
          ctx.lineTo(cx + rx * R * 0.85, cy + ry * R * 0.85);
          ctx.stroke();
        });
        ctx.restore();

        const projected = new Array(pts.length);
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          const x1 = p.x * ca - p.z * sa;
          const z1 = p.x * sa + p.z * ca;
          const y2 = p.y * cb - z1 * sb;
          const z2 = p.y * sb + z1 * cb;
          const persp = 2.6 / (2.6 - z2);
          projected[i] = { x: cx + x1 * R * persp, y: cy - y2 * R * persp, z: z2, s: p.sign, hot: p.hot };
        }
        projected.sort((a, b) => a.z - b.z);

        for (let i = 0; i < projected.length; i++) {
          const p = projected[i];
          const depth = clamp((p.z + 1.1) / 2.2, 0.2, 1.0);
          const col = p.s > 0 ? GOLD : PERI;
          const sz = (p.hot ? 3.2 : 2.1) * (0.65 + depth * 0.55);
          ctx.fillStyle = rgbaStr(col, 0.16 + depth * 0.52);
          ctx.beginPath(); ctx.arc(p.x, p.y, sz, 0, TAU); ctx.fill();
          if (i % 14 === 0) glowDot(ctx, p.x, p.y, sz * 2.8, col, 0.36 * depth, true, fx);
        }

        flareStar(ctx, cx, cy, 13, CREAM, 0.92, fx);
        drawBadge(ctx, 14, 14, '+ψ Gold · −ψ Indigo', GOLD);
        drawScaleBar(ctx, 18, H - 14, (5 / meta.rMax) * R, '5 a₀ = 265 pm', CREAM);
        fx.compositeBloom(0.55);
      },
    };
  })();

  /* ============================================================================
     03 · MATHEMATICS: Smooth Escape-Time Mandelbrot & Julia Set + Complex Cobweb
     ============================================================================ */
  const maths = (() => {
    const PRESETS = {
      full:     { cx: -0.62, cy: 0.0, scale: 3.1, juliaC: [-0.745, 0.186] },
      seahorse: { cx: -0.7453, cy: 0.1127, scale: 0.016, juliaC: [-0.7453, 0.1127] },
      elephant: { cx: 0.2817, cy: 0.0095, scale: 0.018, juliaC: [0.285, 0.01] },
      mini:     { cx: -1.749759, cy: 0.0, scale: 0.012, juliaC: [-0.8, 0.156] },
    };

    let view = { ...PRESETS.full };
    let juliaMode = false;
    let savedMandel = { ...PRESETS.full };
    let imgCanvas = null;
    let dirty = true;
    let renderScale = 0.25; // Progressive multi-pass: 0.25 -> 0.5 -> 1.0
    let hover = null;       // Canvas-local cursor for live complex orbit z_{n+1} = z_n^2 + c
    let orbitPts = [];
    let outEl, juliaBtn, apiRef;

    function paletteRGB(mu) {
      /* Rich editorial celestial palette: midnight -> violet -> sapphire -> gold -> cream */
      const t = mu * 0.075;
      const r = Math.round(127.5 + 122 * Math.cos(TAU * (t + 0.08)));
      const g = Math.round(127.5 + 115 * Math.cos(TAU * (t + 0.19)));
      const b = Math.round(135.5 + 110 * Math.cos(TAU * (t + 0.38)));
      return [clamp(r, 10, 255), clamp(g, 8, 252), clamp(b, 18, 255)];
    }

    function renderFractal(W, H, quality) {
      const rw = Math.max(40, Math.round(W * quality));
      const rh = Math.max(30, Math.round(H * quality));
      if (!imgCanvas) imgCanvas = document.createElement('canvas');
      imgCanvas.width = rw; imgCanvas.height = rh;
      const rctx = imgCanvas.getContext('2d');
      const img = rctx.createImageData(rw, rh);
      const data = img.data;

      const aspect = W / H;
      const spanY = view.scale;
      const spanX = spanY * aspect;
      const minX = view.cx - spanX * 0.5;
      const zoomLevel = 3.1 / view.scale;
      const maxIter = clamp(Math.round(72 + Math.log2(Math.max(1, zoomLevel)) * 26), 72, 260);
      const jcr = view.juliaC[0], jci = view.juliaC[1];

      for (let py = 0; py < rh; py++) {
        const y0 = view.cy + (0.5 - py / (rh - 1)) * spanY;
        for (let px = 0; px < rw; px++) {
          const x0 = minX + (px / (rw - 1)) * spanX;
          let zr = juliaMode ? x0 : 0;
          let zi = juliaMode ? y0 : 0;
          const cr = juliaMode ? jcr : x0;
          const ci = juliaMode ? jci : y0;

          /* Quick cardioid / period-2 bulb check for Mandelbrot speed */
          if (!juliaMode) {
            const q = (cr - 0.25) * (cr - 0.25) + ci * ci;
            if (q * (q + (cr - 0.25)) <= 0.25 * ci * ci || (cr + 1) * (cr + 1) + ci * ci <= 0.0625) {
              const idx = (py * rw + px) * 4;
              data[idx] = 8; data[idx + 1] = 8; data[idx + 2] = 16; data[idx + 3] = 255;
              continue;
            }
          }

          let it = 0, zr2 = zr * zr, zi2 = zi * zi;
          while (zr2 + zi2 <= 16.0 && it < maxIter) {
            zi = 2 * zr * zi + ci;
            zr = zr2 - zi2 + cr;
            zr2 = zr * zr;
            zi2 = zi * zi;
            it++;
          }

          const idx = (py * rw + px) * 4;
          if (it === maxIter) {
            data[idx] = 8; data[idx + 1] = 8; data[idx + 2] = 16; data[idx + 3] = 255;
          } else {
            const mod = Math.sqrt(zr2 + zi2);
            const smooth = it + 1 - Math.log(Math.log(Math.max(1.0001, mod))) / Math.LN2;
            const [r, g, b] = paletteRGB(smooth);
            data[idx] = r; data[idx + 1] = g; data[idx + 2] = b; data[idx + 3] = 255;
          }
        }
      }
      rctx.putImageData(img, 0, 0);
    }

    function screenToComplex(sx, sy, W, H) {
      const spanY = view.scale;
      const spanX = spanY * (W / H);
      return [view.cx + (sx / W - 0.5) * spanX, view.cy - (sy / H - 0.5) * spanY];
    }

    function complexToScreen(re, im, W, H) {
      const spanY = view.scale;
      const spanX = spanY * (W / H);
      return [((re - view.cx) / spanX + 0.5) * W, (0.5 - (im - view.cy) / spanY) * H];
    }

    function computeCobweb(re, im) {
      let zr = juliaMode ? re : 0, zi = juliaMode ? im : 0;
      const cr = juliaMode ? view.juliaC[0] : re;
      const ci = juliaMode ? view.juliaC[1] : im;
      orbitPts = [[zr, zi]];
      for (let i = 0; i < 24; i++) {
        const nzr = zr * zr - zi * zi + cr;
        const nzi = 2 * zr * zi + ci;
        zr = nzr; zi = nzi;
        orbitPts.push([zr, zi]);
        if (zr * zr + zi * zi > 16) break;
      }
    }

    function syncReadout(W, H) {
      if (!outEl) return;
      const zMag = (3.1 / view.scale);
      const zTxt = zMag >= 1000 ? `${zMag.toExponential(1)}×` : `${zMag.toFixed(1)}×`;
      let base = juliaMode
        ? `Julia set (c = ${view.juliaC[0].toFixed(4)} ${view.juliaC[1] >= 0 ? '+' : '−'} ${Math.abs(view.juliaC[1]).toFixed(4)}i) · Zoom ${zTxt}`
        : `Mandelbrot c-plane · Center ${view.cx.toFixed(4)} ${view.cy >= 0 ? '+' : '−'} ${Math.abs(view.cy).toFixed(4)}i · Zoom ${zTxt}`;
      if (hover && W) {
        const [re, im] = screenToComplex(hover.x, hover.y, W, H);
        base += ` · Cursor ${re.toFixed(3)} ${im >= 0 ? '+' : '−'} ${Math.abs(im).toFixed(3)}i (${orbitPts.length - 1} steps)`;
      }
      outEl.textContent = base;
    }

    const triggerRender = () => {
      dirty = true;
      renderScale = 0.28;
      apiRef?.drawNow();
    };

    return {
      init(root, canvas, api) {
        apiRef = api;
        outEl = $('[data-out]', root);
        juliaBtn = $('[data-julia]', root);

        const setPreset = choice(root, 'data-frac', 'full', p => {
          const pr = PRESETS[p] || PRESETS.full;
          if (juliaMode) {
            view.juliaC = [...pr.juliaC];
            view.cx = 0; view.cy = 0; view.scale = 3.0;
          } else {
            view = { ...pr, juliaC: [...pr.juliaC] };
          }
          triggerRender();
        });

        juliaBtn?.addEventListener('click', () => {
          juliaMode = !juliaMode;
          juliaBtn.setAttribute('aria-pressed', String(juliaMode));
          if (juliaMode) {
            savedMandel = { ...view };
            if (hover) {
              const rect = canvas.getBoundingClientRect();
              view.juliaC = screenToComplex(hover.x, hover.y, rect.width, rect.height);
            } else {
              view.juliaC = [view.cx === -0.62 ? -0.745 : view.cx, view.cy === 0 ? 0.186 : view.cy];
            }
            view.cx = 0; view.cy = 0; view.scale = 2.9;
          } else {
            view = { ...savedMandel };
          }
          triggerRender();
        });

        $('[data-zoomout]', root)?.addEventListener('click', () => {
          view.scale = Math.min(5.0, view.scale * 2.2);
          triggerRender();
        });

        $('[data-reset]', root)?.addEventListener('click', () => {
          juliaMode = false;
          juliaBtn?.setAttribute('aria-pressed', 'false');
          view = { ...PRESETS.full, juliaC: [...PRESETS.full.juliaC] };
          setPreset('full');
          triggerRender();
        });

        let dragging = false, moved = 0, px = 0, py = 0;
        canvas.addEventListener('pointerdown', e => {
          dragging = true; moved = 0; px = e.clientX; py = e.clientY;
        });
        canvas.addEventListener('pointermove', e => {
          const rect = canvas.getBoundingClientRect();
          hover = { x: e.clientX - rect.left, y: e.clientY - rect.top };
          const [re, im] = screenToComplex(hover.x, hover.y, rect.width, rect.height);
          computeCobweb(re, im);
          if (dragging) {
            const dx = e.clientX - px, dy = e.clientY - py;
            moved += Math.hypot(dx, dy);
            px = e.clientX; py = e.clientY;
            const spanY = view.scale;
            const spanX = spanY * (rect.width / rect.height);
            view.cx -= (dx / rect.width) * spanX;
            view.cy += (dy / rect.height) * spanY;
            renderScale = 0.25;
            dirty = true;
          }
          api.drawNow();
        });
        canvas.addEventListener('pointerleave', () => { hover = null; orbitPts = []; api.drawNow(); });
        canvas.addEventListener('pointerup', e => {
          if (dragging && moved < 5) {
            const rect = canvas.getBoundingClientRect();
            const [re, im] = screenToComplex(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height);
            view.cx = re; view.cy = im; view.scale *= 0.25;
            setPreset('');
            triggerRender();
          }
          dragging = false;
        });
      },

      frame(ctx, W, H, now, dt, fx) {
        if (dirty || !imgCanvas) {
          renderFractal(W, H, reduce.matches ? 0.85 : renderScale);
          if (!reduce.matches && renderScale < 0.99) {
            renderScale = renderScale < 0.5 ? 0.55 : 1.0;
          } else {
            dirty = false;
          }
        }
        ctx.drawImage(imgCanvas, 0, 0, W, H);

        /* Subtle complex coordinate axis crosshairs */
        const [ox, oy] = complexToScreen(0, 0, W, H);
        ctx.save();
        ctx.strokeStyle = 'rgba(255,243,223,0.14)';
        ctx.lineWidth = 1;
        if (oy >= 0 && oy <= H) { ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(W, oy); ctx.stroke(); }
        if (ox >= 0 && ox <= W) { ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox, H); ctx.stroke(); }
        ctx.restore();

        /* Live Complex Iteration Orbit z₀ -> z₁ -> z₂ ... */
        if (orbitPts.length > 1) {
          ctx.save();
          ctx.strokeStyle = rgbaStr(GOLD, 0.85);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          orbitPts.forEach(([re, im], idx) => {
            const [sx, sy] = complexToScreen(re, im, W, H);
            if (idx === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          });
          ctx.stroke();
          orbitPts.forEach(([re, im], idx) => {
            const [sx, sy] = complexToScreen(re, im, W, H);
            if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) return;
            glowDot(ctx, sx, sy, idx === 0 ? 7 : 5, idx === 0 ? MINT : CREAM, 0.88, true, fx);
          });
          ctx.restore();
        }

        drawBadge(ctx, 14, 14, juliaMode ? 'Julia Slice · Hover to trace zₙ' : 'Mandelbrot c-Plane · Click to zoom', LAV);
        syncReadout(W, H);
        fx.compositeBloom(0.45);
      },
    };
  })();

  /* ============================================================================
     04 · GEOMETRY: Platonic Polyhedra + Full 24-Face 4D Tesseract {4,3,3} & Duals
     ============================================================================ */
  const geometry = (() => {
    const PHI = (1 + Math.sqrt(5)) / 2;
    const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

    function makePoly(vertsRaw, faceList, sym, dualKey) {
      const verts = vertsRaw.map(norm);
      const edgeSet = new Set(), edges = [];
      faceList.forEach(f => {
        for (let i = 0; i < f.length; i++) {
          const a = f[i], b = f[(i + 1) % f.length];
          const k = a < b ? `${a},${b}` : `${b},${a}`;
          if (!edgeSet.has(k)) { edgeSet.add(k); edges.push([a, b]); }
        }
      });
      return { verts, faces: faceList, edges, is4D: false, sym, dualKey };
    }

    /* 5 Platonic solids cleanly defined by exact vertex/face topology */
    const SOLIDS = {
      tetra: makePoly(
        [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]],
        [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]], '{3,3}', 'tetra'
      ),
      cube: makePoly(
        [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
        [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [0, 4, 7, 3], [1, 2, 6, 5]], '{4,3}', 'octa'
      ),
      octa: makePoly(
        [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
        [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]], '{3,4}', 'cube'
      ),
      dodeca: (() => {
        const ip = 1 / PHI;
        const v = [];
        for (let sx = -1; sx <= 1; sx += 2)
          for (let sy = -1; sy <= 1; sy += 2)
            for (let sz = -1; sz <= 1; sz += 2) v.push([sx, sy, sz]);
        for (let a = -1; a <= 1; a += 2) for (let b = -1; b <= 1; b += 2) {
          v.push([0, a * ip, b * PHI]);
          v.push([a * ip, b * PHI, 0]);
          v.push([b * PHI, 0, a * ip]);
        }
        const n = v.map(norm);
        /* Build pentagon faces via exact face-normal cyclic walk around the 12 regular directions */
        const icoCenters = [
          [1, 0, PHI], [-1, 0, PHI], [1, 0, -PHI], [-1, 0, -PHI],
          [0, PHI, 1], [0, -PHI, 1], [0, PHI, -1], [0, -PHI, -1],
          [PHI, 1, 0], [-PHI, 1, 0], [PHI, -1, 0], [-PHI, -1, 0],
        ].map(norm);
        const faces = icoCenters.map(c => {
          const pts = n.map((p, idx) => ({ idx, dot: p[0] * c[0] + p[1] * c[1] + p[2] * c[2] }))
            .sort((a, b) => b.dot - a.dot).slice(0, 5);
          const up = Math.abs(c[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
          const tx = norm([up[1] * c[2] - up[2] * c[1], up[2] * c[0] - up[0] * c[2], up[0] * c[1] - up[1] * c[0]]);
          const ty = [c[1] * tx[2] - c[2] * tx[1], c[2] * tx[0] - c[0] * tx[2], c[0] * tx[1] - c[1] * tx[0]];
          return pts.sort((a, b) => {
            const pa = n[a.idx], pb = n[b.idx];
            return Math.atan2(pa[0] * ty[0] + pa[1] * ty[1] + pa[2] * ty[2], pa[0] * tx[0] + pa[1] * tx[1] + pa[2] * tx[2])
                 - Math.atan2(pb[0] * ty[0] + pb[1] * ty[1] + pb[2] * ty[2], pb[0] * tx[0] + pb[1] * tx[1] + pb[2] * tx[2]);
          }).map(p => p.idx);
        });
        return makePoly(v, faces, '{5,3}', 'icosa');
      })(),
      icosa: (() => {
        const v = [
          [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
          [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
          [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
        ];
        const faces = [
          [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
          [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
          [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
          [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
        ];
        return makePoly(v, faces, '{3,5}', 'dodeca');
      })(),
      /* True 4D Tesseract {4,3,3}: 16 vertices, 32 edges, ALL 24 square faces, 8 cubic cells */
      tess: (() => {
        const verts = [];
        for (let i = 0; i < 16; i++) {
          verts.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
        }
        const edges = [];
        for (let a = 0; a < 16; a++) for (let bit = 0; bit < 4; bit++) {
          const b = a ^ (1 << bit);
          if (a < b) edges.push([a, b]);
        }
        const faces = [];
        for (let d1 = 0; d1 < 4; d1++) for (let d2 = d1 + 1; d2 < 4; d2++) {
          const rem = [0, 1, 2, 3].filter(d => d !== d1 && d !== d2);
          for (let s1 = 0; s1 < 2; s1++) for (let s2 = 0; s2 < 2; s2++) {
            const base = (s1 << rem[0]) | (s2 << rem[1]);
            faces.push([base, base | (1 << d1), base | (1 << d1) | (1 << d2), base | (1 << d2)]);
          }
        }
        return { verts, edges, faces, is4D: true, sym: '{4,3,3}', dualKey: 'hexadecachoron' };
      })(),
      /* 4D Dual 16-cell / Hexadecachoron {3,3,4}: 8 vertices, 24 edges, 32 triangular faces */
      hexadecachoron: (() => {
        const s = 1.65;
        const verts = [[s,0,0,0],[-s,0,0,0],[0,s,0,0],[0,-s,0,0],[0,0,s,0],[0,0,-s,0],[0,0,0,s],[0,0,0,-s]];
        const edges = [];
        for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) {
          if ((a >> 1) !== (b >> 1)) edges.push([a, b]);
        }
        const faces = [];
        for (let skip = 0; skip < 4; skip++) {
          const axes = [0, 1, 2, 3].filter(a => a !== skip);
          for (let mask = 0; mask < 8; mask++) {
            faces.push([
              axes[0] * 2 + (mask & 1),
              axes[1] * 2 + ((mask >> 1) & 1),
              axes[2] * 2 + ((mask >> 2) & 1),
            ]);
          }
        }
        return { verts, edges, faces, is4D: true, sym: '{3,3,4}' };
      })(),
    };

    const cam = { ax: 0.42, ay: 0.48, vx: 0, vy: 0, dragging: false };
    let current = 'dodeca';
    let showFaces = true;
    let showDual = false;
    let wPhase = 0;
    let outEl;

    function projectVertex(v, is4D, cx, cy, R, scale = 1) {
      let x = v[0], y = v[1], z = v[2], w = is4D ? v[3] : 0;
      if (is4D) {
        const cw = Math.cos(wPhase), sw = Math.sin(wPhase);
        const x1 = x * cw - w * sw, w1 = x * sw + w * cw;
        const y1 = y * Math.cos(wPhase * 0.65) - w1 * Math.sin(wPhase * 0.65);
        const w2 = y * Math.sin(wPhase * 0.65) + w1 * Math.cos(wPhase * 0.65);
        const s4 = 1.85 / (2.75 - w2);
        x = x1 * s4 * 0.85;
        y = y1 * s4 * 0.85;
        z = z * s4 * 0.85;
      }
      const ca = Math.cos(cam.ay), sa = Math.sin(cam.ay);
      const cb = Math.cos(cam.ax), sb = Math.sin(cam.ax);
      const rx = x * ca - z * sa;
      const rz1 = x * sa + z * ca;
      const ry = y * cb - rz1 * sb;
      const rz = y * sb + rz1 * cb;
      const persp = 3.2 / (3.2 - rz);
      return [cx + rx * R * scale * persp, cy - ry * R * scale * persp, rz, rx, ry];
    }

    function drawPoly(ctx, solid, cx, cy, R, scale, tint, drawF, fx) {
      const P = solid.verts.map(v => projectVertex(v, solid.is4D, cx, cy, R, scale));
      if (drawF && solid.faces.length) {
        const sorted = solid.faces.map(f => {
          const pts = f.map(i => P[i]);
          const depth = pts.reduce((a, b) => a + b[2], 0) / pts.length;
          /* 3D surface normal lighting */
          const p0 = pts[0], p1 = pts[1], p2 = pts[2];
          const ux = p1[3] - p0[3], uy = p1[4] - p0[4], uz = p1[2] - p0[2];
          const vx = p2[3] - p0[3], vy = p2[4] - p0[4], vz = p2[2] - p0[2];
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          const nl = Math.hypot(nx, ny, nz) || 1;
          nx /= nl; ny /= nl; nz /= nl;
          if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
          const light = clamp(Math.abs(-0.45 * nx + 0.55 * ny + 0.72 * nz), 0.15, 1);
          return { pts, depth, light };
        }).sort((a, b) => a.depth - b.depth);

        sorted.forEach(f => {
          ctx.beginPath();
          f.pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
          ctx.closePath();
          const a = solid.is4D ? (0.04 + f.light * 0.085) : (0.09 + f.light * 0.24);
          ctx.fillStyle = rgbaStr(tint, a);
          ctx.fill();
        });
      }

      /* Edge illumination by average depth */
      solid.edges.forEach(([a, b]) => {
        const pa = P[a], pb = P[b];
        const depth = clamp(((pa[2] + pb[2]) * 0.5 + 1.2) / 2.4, 0.22, 1);
        ctx.strokeStyle = rgbaStr(tint, 0.28 + depth * 0.62);
        ctx.lineWidth = solid.is4D ? 1.55 : 1.85;
        ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
      });
      P.forEach(p => {
        const d = clamp((p[2] + 1.2) / 2.4, 0.25, 1);
        glowDot(ctx, p[0], p[1], 3.2 + d * 2.5, CREAM, 0.72 * d, true, fx);
      });
    }

    function updateOut() {
      if (!outEl) return;
      const s = SOLIDS[current];
      if (s.is4D) {
        outEl.textContent = `Tesseract ${s.sym} · V=16, E=32, F=24, C=8 · Euler: 16 − 32 + 24 − 8 = 0${showDual ? ' · Dual: 16-cell {3,3,4}' : ''}`;
      } else {
        const V = s.verts.length, E = s.edges.length, F = s.faces.length;
        const dualMap = { tetra: 'Self-dual {3,3}', cube: 'Dual: Octahedron', octa: 'Dual: Cube', dodeca: 'Dual: Icosahedron', icosa: 'Dual: Dodecahedron' };
        outEl.textContent = `Schläfli ${s.sym} · V=${V}, E=${E}, F=${F} · Euler: ${V} − ${E} + ${F} = ${V - E + F}${showDual ? ' · ' + dualMap[current] : ''}`;
      }
    }

    return {
      init(root, canvas, api) {
        outEl = $('[data-out]', root);
        choice(root, 'data-solid', 'dodeca', s => { current = s; updateOut(); api.drawNow(); });
        const fBtn = $('[data-faces]', root);
        const dBtn = $('[data-dual]', root);
        fBtn?.addEventListener('click', () => {
          showFaces = !showFaces;
          fBtn.setAttribute('aria-pressed', String(showFaces));
          fBtn.textContent = showFaces ? 'Faces on' : 'Faces off';
          api.drawNow();
        });
        dBtn?.addEventListener('click', () => {
          showDual = !showDual;
          dBtn.setAttribute('aria-pressed', String(showDual));
          dBtn.textContent = showDual ? 'Dual on' : 'Dual off';
          updateOut();
          api.drawNow();
        });
        dragRotate(canvas, cam, () => api.drawNow());
        updateOut();
      },

      frame(ctx, W, H, now, dt, fx) {
        if (!reduce.matches) {
          stepCam(cam, dt, 0.24);
          wPhase += dt * 0.62;
        }
        paintBackdrop(ctx, W, H, AMBER, 0.5);
        const cx = W * 0.5, cy = H * 0.5;
        const R = Math.min(W, H) * 0.36;
        const solid = SOLIDS[current];

        drawPoly(ctx, solid, cx, cy, R, 1, GOLD, showFaces, fx);
        if (showDual) {
          const dual = SOLIDS[solid.dualKey];
          drawPoly(ctx, dual, cx, cy, R, solid.is4D ? 0.56 : 0.62, SKY, showFaces, fx);
        }
        drawBadge(ctx, 14, 14, solid.is4D ? '4D → 3D Stereographic Projection' : 'Blinn-Phong Solid + Drag 3D', GOLD);
        fx.compositeBloom(0.55);
      },
    };
  })();

  /* ============================================================================
     05 · BIOLOGY: 3D B-DNA Double Helix (PDB 1BNA) + Interactive Eukaryotic Cell
     ============================================================================ */
  const biology = (() => {
    const MOTIFS = {
      '1bna':   () => 'CGCGAATTCGCGCGCGAATTCGCG', // Drew & Dickerson 1981 crystal dodecamer (24 bp)
      random:   () => 'ATGCCGTAGCTTAACGTAGCATCGTA',
      tata:     () => 'GCGCGCTATAAAAGGCCTATAAAGCG',
      ecori:    () => 'ATCGGAATTCGCATGAATTCGGCTAC',
      telomere: () => 'TTAGGGTTAGGGTTAGGGTTAGGGTT',
    };
    const COMP = { A: 'T', T: 'A', G: 'C', C: 'G' };
    const PURINE = { A: true, G: true, T: false, C: false };
    const BASE_COL = { A: GOLD, T: MINT, G: SKY, C: PEACH };
    const BASE_INFO = {
      A: 'Adenine (Purine · C₅H₅N₅ · bicyclic)',
      T: 'Thymine (Pyrimidine · C₅H₆N₂O₂ · monocyclic)',
      G: 'Guanine (Purine · C₅H₅N₅O · bicyclic)',
      C: 'Cytosine (Pyrimidine · C₄H₅N₃O · monocyclic)',
    };

    const cam = { ax: 0.14, ay: 0.0, vx: 0, vy: 0, dragging: false };
    let camDist = 8.9;
    let bioView = 'dna';
    let motifKey = 'random';
    let seq = MOTIFS.random();
    let unzipTarget = 0, unzipAmt = 0;
    let synthTarget = 0, synthAmt = 0;
    let phase = 0;
    let selectedBp = -1;
    let cellState = { hoverId: null, selectedId: 'nucleus' };
    let outEl, srcEl, uBtn, sBtn, pdbMeta = null;

    function updateReadout() {
      if (!outEl) return;
      if (bioView === 'cell') {
        const org = CELL_ORGANELLES.find(o => o.id === (cellState.selectedId || cellState.hoverId || 'nucleus'));
        outEl.textContent = `${org.name} · ${org.fact}`;
        return;
      }
      if (selectedBp >= 0 && selectedBp < seq.length) {
        const b1 = seq[selectedBp], b2 = COMP[b1];
        const hb = (b1 === 'G' || b1 === 'C') ? 3 : 2;
        outEl.textContent = `Base Pair #${selectedBp + 1}: ${b1}${hb === 3 ? '≡' : '='}${b2} · ${BASE_INFO[b1]} ↔ ${BASE_INFO[b2]} · ${hb} H-bonds`;
        return;
      }
      const win = seq.slice(Math.max(0, Math.floor((seq.length - 14) * 0.5)), Math.max(0, Math.floor((seq.length - 14) * 0.5)) + 14);
      let gc = 0, hb = 0;
      for (const ch of win) {
        if (ch === 'G' || ch === 'C') { gc++; hb += 3; } else hb += 2;
      }
      const tm = 2 * (win.length - gc) + 4 * gc;
      const label = motifKey === '1bna' ? 'PDB 1BNA (Drew-Dickerson) · ' : '';
      outEl.textContent = `${label}5′-${win}-3′ · ${win.length}-bp GC = ${Math.round((gc / win.length) * 100)}% · Tₘ ≈ ${tm}°C · ${hb} H-bonds`;
    }

    function updateSourceLabel() {
      if (!srcEl) return;
      if (bioView === 'cell') {
        srcEl.textContent = 'Illustrative eukaryotic cell cross-section (~20 µm) — click plasma membrane, rough ER, Golgi, mitochondria, or porous nucleus to inspect.';
        return;
      }
      if (pdbMeta && pdbMeta.available) {
        const res = pdbMeta.resolutionA ? `${pdbMeta.resolutionA.toFixed(1)} Å` : '1.9 Å';
        const atoms = pdbMeta.nucleicAcidAtoms ? ` · ${pdbMeta.nucleicAcidAtoms} nucleic atoms` : '';
        srcEl.textContent = `Live Metadata: ${pdbMeta.source} · ${res} ${pdbMeta.method} (${pdbMeta.year})${atoms} · DOI ${pdbMeta.doi}`;
      } else {
        srcEl.textContent = '3D B-DNA helix (10.5 bp/turn, 3.4 nm pitch, 136° groove offset) · Click any base pair or select 1BNA Crystal to inspect Purine–Pyrimidine H-bonds.';
      }
    }

    return {
      init(root, canvas, api) {
        outEl = $('[data-out]', root);
        srcEl = $('[data-biosource]', root);
        uBtn = $('[data-unzip]', root);
        sBtn = $('[data-synth]', root);

        choice(root, 'data-bioview', 'dna', v => {
          bioView = v;
          updateReadout();
          updateSourceLabel();
          api.drawNow();
        });

        choice(root, 'data-seq', 'random', kind => {
          motifKey = kind;
          seq = (MOTIFS[kind] || MOTIFS.random)();
          selectedBp = -1;
          updateReadout();
          updateSourceLabel();
          api.drawNow();
        });

        uBtn?.addEventListener('click', () => {
          unzipTarget = unzipTarget ? 0 : 1;
          if (!unzipTarget) { synthTarget = 0; sBtn?.setAttribute('aria-pressed', 'false'); }
          uBtn.setAttribute('aria-pressed', String(Boolean(unzipTarget)));
          api.drawNow();
        });

        sBtn?.addEventListener('click', () => {
          synthTarget = synthTarget ? 0 : 1;
          if (synthTarget) { unzipTarget = 1; uBtn?.setAttribute('aria-pressed', 'true'); }
          sBtn.setAttribute('aria-pressed', String(Boolean(synthTarget)));
          api.drawNow();
        });

        dragRotate(canvas, cam, () => api.drawNow(), 0.008);

        /* Wheel zoom gently for closer molecular inspection without trapping normal page scroll unless inside zoom */
        let ptrDownPos = null;
        canvas.addEventListener('pointerdown', e => { ptrDownPos = [e.clientX, e.clientY]; });
        canvas.addEventListener('pointermove', e => {
          if (bioView !== 'cell' || cam.dragging) return;
          const r = canvas.getBoundingClientRect();
          const cx = r.width * 0.5, cy = r.height * 0.5, R = Math.min(r.width, r.height) * 0.39;
          const mx = e.clientX - r.left, my = e.clientY - r.top;
          let found = null;
          for (const org of CELL_ORGANELLES) {
            const ox = cx + org.ox * R, oy = cy + org.oy * R;
            if (Math.hypot(mx - ox, my - oy) <= R * org.rad * 0.85) { found = org.id; break; }
          }
          if (found !== cellState.hoverId) { cellState.hoverId = found; api.drawNow(); }
        });
        canvas.addEventListener('pointerup', e => {
          if (!ptrDownPos || Math.hypot(e.clientX - ptrDownPos[0], e.clientY - ptrDownPos[1]) > 6) {
            ptrDownPos = null;
            return;
          }
          ptrDownPos = null;
          const r = canvas.getBoundingClientRect();
          const mx = e.clientX - r.left, my = e.clientY - r.top;
          if (bioView === 'cell') {
            const cx = r.width * 0.5, cy = r.height * 0.5, R = Math.min(r.width, r.height) * 0.39;
            for (const org of CELL_ORGANELLES) {
              if (Math.hypot(mx - (cx + org.ox * R), my - (cy + org.oy * R)) <= R * org.rad * 0.85) {
                cellState.selectedId = org.id;
                updateReadout();
                api.drawNow();
                return;
              }
            }
          } else {
            const u3 = window.RMUniverse3D;
            if (u3 && u3.ready) {
              const nx = (mx / r.width) * 2 - 1;
              const ny = -((my / r.height) * 2 - 1);
              const hit = u3.pickDnaBase(nx, ny, r.width, r.height, { tiltX: cam.ax, yawY: cam.ay, camDist });
              selectedBp = hit >= 0 ? (hit === selectedBp ? -1 : hit) : -1;
              updateReadout();
              api.drawNow();
            }
          }
        });

        getLiveScience().then(res => {
          if (res.ok && res.data?.dna) {
            pdbMeta = res.data.dna;
            updateSourceLabel();
          }
        });

        updateReadout();
        updateSourceLabel();
      },

      frame(ctx, W, H, now, dt, fx) {
        if (!reduce.matches) {
          phase += dt * 1.05;
          stepCam(cam, dt, 0.08);
        }
        unzipAmt = reduce.matches ? unzipTarget : lerp(unzipAmt, unzipTarget, Math.min(1, dt * 3.8));
        synthAmt = reduce.matches ? synthTarget : lerp(synthAmt, synthTarget, Math.min(1, dt * 2.4));

        if (bioView === 'cell') {
          paintBackdrop(ctx, W, H, MINT, 0.5);
          const cx = W * 0.5, cy = H * 0.5, R = Math.min(W, H) * 0.39;
          renderEukaryoticCell(ctx, cx, cy, R, 1, phase * 0.72, fx, cellState);
          drawBadge(ctx, 14, 14, 'Eukaryotic Cell (~20 µm) · Click organelles', MINT);
          drawScaleBar(ctx, 18, H - 14, R * 0.56, '10 µm scale', CREAM);
          fx.compositeBloom(0.5);
          return;
        }

        const u3 = window.RMUniverse3D;
        if (u3 && u3.ready && u3.renderDnaTo(ctx, W, H, {
          seq,
          unzip: unzipAmt,
          synth: synthAmt,
          phase,
          tiltX: cam.ax,
          yawY: cam.ay * 0.45,
          camDist,
          selectedIdx: selectedBp
        })) {
          drawBadge(ctx, 14, 14, selectedBp >= 0 ? `Selected bp #${selectedBp + 1} · Click again to clear` : '2.2 nm Major · 1.2 nm Minor groove', GOLD);
          drawBadge(ctx, W - 14, 48, '5′→3′ Purine (2-ring) = Pyrimidine (1-ring)', MINT, 'right');
          drawScaleBar(ctx, 18, H - 14, (W * 0.65 / seq.length) * 10.5, '1 turn = 3.4 nm (10.5 bp)', CREAM);
          return;
        }

        /* Crisp Canvas 2D fallback if WebGL is unavailable */
        paintBackdrop(ctx, W, H, PEACH, 0.5);
        const BP = seq.length;
        const padX = Math.max(46, W * 0.1);
        const usableW = W - padX * 2;
        const cy = H * 0.5;
        const amp = Math.min(H * 0.26, 76);
        const forkIdx = Math.round(BP * (0.78 - unzipAmt * 0.44));

        const topPts = [], botPts = [];
        for (let i = 0; i < BP; i++) {
          const x = padX + (i / (BP - 1)) * usableW;
          const th = (i * TAU) / 10.5 - phase;
          const th2 = th + 2.38;
          const sep = i > forkIdx ? Math.min(1, (i - forkIdx) / 5) * unzipAmt * amp * 0.72 : 0;
          topPts.push({ x, y: cy + Math.sin(th) * amp - sep, z: Math.cos(th), b: seq[i] });
          botPts.push({ x, y: cy + Math.sin(th2) * amp + sep, z: Math.cos(th2), b: COMP[seq[i]] });
        }

        const drawBackbone = (pts, col, dirArrow) => {
          ctx.save();
          ctx.strokeStyle = rgbaStr(col, 0.85);
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
          ctx.stroke();
          ctx.restore();
          const last = pts[pts.length - 1], first = pts[0];
          if (dirArrow > 0) drawArrow(ctx, last.x - 16, last.y, last.x + 8, last.y, col, 2.2, 7);
          else drawArrow(ctx, first.x + 16, first.y, first.x - 8, first.y, col, 2.2, 7);
        };

        const rungs = [];
        for (let i = 0; i < BP; i++) rungs.push({ i, t: topPts[i], b: botPts[i], z: (topPts[i].z + botPts[i].z) * 0.5 });
        rungs.sort((a, b) => a.z - b.z);

        rungs.forEach(({ i, t, b, z }) => {
          const depth = clamp((z + 1) * 0.5, 0.25, 1);
          const broken = i > forkIdx && unzipAmt > 0.22;
          const isPurTop = PURINE[t.b];
          const midFrac = isPurTop ? 0.59 : 0.41;

          if (!broken) {
            const mx = lerp(t.x, b.x, midFrac), my = lerp(t.y, b.y, midFrac);
            const nH = (t.b === 'G' || t.b === 'C') ? 3 : 2;
            const gap = 8;
            ctx.save();
            ctx.globalAlpha = 0.45 + 0.5 * depth;
            ctx.strokeStyle = BASE_COL[t.b];
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(mx, my - (my > t.y ? gap * 0.5 : -gap * 0.5)); ctx.stroke();
            ctx.strokeStyle = BASE_COL[b.b];
            ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(mx, my + (my > t.y ? gap * 0.5 : -gap * 0.5)); ctx.stroke();
            ctx.strokeStyle = nH === 3 ? SKY : CREAM;
            ctx.lineWidth = 1.4;
            for (let k = 0; k < nH; k++) {
              const ox = (k - (nH - 1) * 0.5) * 3.8;
              ctx.beginPath(); ctx.moveTo(mx + ox, my - 3.5); ctx.lineTo(mx + ox, my + 3.5); ctx.stroke();
            }
            ctx.restore();
          } else {
            const dir = b.y > t.y ? 1 : -1;
            const dntpFrac = synthAmt > 0.05 ? clamp((synthAmt * (BP - forkIdx) - (i - forkIdx)) * 0.9, 0, 1) : 0;
            ctx.save();
            ctx.strokeStyle = rgbaStr(BASE_COL[t.b], 0.85); ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(t.x, t.y + dir * (isPurTop ? 18 : 12)); ctx.stroke();
            ctx.strokeStyle = rgbaStr(BASE_COL[b.b], 0.85);
            ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, b.y - dir * (isPurTop ? 12 : 18)); ctx.stroke();
            if (dntpFrac > 0.05) {
              glowDot(ctx, t.x, lerp(t.y + dir * 56, t.y + dir * 24, dntpFrac), 5.5, BASE_COL[b.b], dntpFrac * 0.9, true, fx);
              glowDot(ctx, b.x, lerp(b.y - dir * 56, b.y - dir * 24, dntpFrac), 5.5, BASE_COL[t.b], dntpFrac * 0.9, true, fx);
            }
            ctx.restore();
          }
          glowDot(ctx, t.x, t.y, 4.5 + t.z * 1.4, BASE_COL[t.b], 0.55 + depth * 0.45, true, fx);
          glowDot(ctx, b.x, b.y, 4.5 + b.z * 1.4, BASE_COL[b.b], 0.55 + depth * 0.45, true, fx);
        });

        drawBackbone(topPts, GOLD, 1);
        drawBackbone(botPts, PERI, -1);

        if (unzipAmt > 0.12 && forkIdx < BP - 1) {
          const hx = topPts[forkIdx].x;
          glowDot(ctx, hx, cy, 24 * unzipAmt, LAV, 0.48 * unzipAmt, false, fx);
          ctx.save();
          ctx.strokeStyle = rgbaStr(LAV, 0.88 * unzipAmt);
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.ellipse(hx, cy, 11 * unzipAmt, 20 * unzipAmt, 0, 0, TAU); ctx.stroke();
          ctx.restore();
          if (unzipAmt > 0.6) drawBadge(ctx, hx, cy - 36, 'Helicase fork', LAV, 'center');
        }

        drawBadge(ctx, padX - 8, cy - amp - 24, '5′ →', GOLD);
        drawBadge(ctx, padX - 8, cy + amp + 6, '← 3′', PERI);
        drawBadge(ctx, 14, 14, '2.2 nm Major · 1.2 nm Minor groove', GOLD);
        drawBadge(ctx, W - 14, 48, 'A=T (2H) · G≡C (3H)', MINT, 'right');
        drawScaleBar(ctx, 18, H - 14, (usableW / BP) * 10.5, '1 turn = 3.4 nm (10.5 bp)', CREAM);
        fx.compositeBloom(0.55);
      },
    };
  })();

  /* ============================================================================
     06 · QUANTUM: Double-Slit Interference, Single Quanta & Which-Way Decoherence
     Exact Fraunhofer formula I(y) = sinc²(β) cos²(φ) · Δy = λL / d (L = 1.00 m)
     ============================================================================ */
  const quantum = (() => {
    const SLIT_A_UM = 60; // Slit width a = 60 µm
    const SCREEN_HALF_MM = 14; // Half-screen height = 14 mm at L = 1.00 m
    let lambdaNm = 550;
    let sepUm = 250; // 25 * 10 µm
    let detectorOn = false;
    let bins = new Float32Array(120);
    let hits = [];
    let packets = [];
    let lamIn, sepIn, whichBtn, outEl;

    function sinc(x) { return Math.abs(x) < 1e-4 ? 1 : Math.sin(x) / x; }

    /* Calibrated intensity PDF on [-1, 1] screen height corresponding to [-14mm, +14mm] */
    function intensityAt(ny) {
      const yUm = ny * SCREEN_HALF_MM * 1000;
      const lamUm = lambdaNm / 1000;
      const sinTheta = yUm / 1e6; // L = 1.00 m = 1e6 µm
      const beta = (Math.PI * SLIT_A_UM * sinTheta) / lamUm;
      const phi = (Math.PI * sepUm * sinTheta) / lamUm;
      const env = sinc(beta);
      const s2 = env * env;
      return detectorOn ? s2 : s2 * Math.cos(phi) * Math.cos(phi);
    }

    function sampleY() {
      for (let i = 0; i < 40; i++) {
        const ny = rnd(-1, 1);
        if (Math.random() <= intensityAt(ny)) return ny;
      }
      return rnd(-0.25, 0.25);
    }

    function resetScreen(preseed = 90) {
      bins.fill(0);
      hits = [];
      packets = [];
      for (let i = 0; i < preseed; i++) {
        const ny = sampleY();
        const bin = clamp(Math.floor(((ny + 1) * 0.5) * bins.length), 0, bins.length - 1);
        bins[bin] += 1;
        hits.push({ ny, slit: Math.random() < 0.5 ? -1 : 1, xOff: rnd(0, 14), a: 0.55 + Math.random() * 0.45 });
      }
      updateReadout();
    }

    function updateReadout() {
      if (!outEl) return;
      const fringeMm = ((lambdaNm * 1e-9 * 1.0) / (sepUm * 1e-6)) * 1000;
      outEl.textContent = detectorOn
        ? `Path measured (collapsed) · I = 2 sinc²(β) · No interference · λ = ${lambdaNm} nm`
        : `Coherent superposition · Δy = λL/d = ${fringeMm.toFixed(2)} mm · d = ${sepUm} µm · λ = ${lambdaNm} nm`;
    }

    return {
      init(root, canvas, api) {
        lamIn = $('[data-lambda]', root);
        sepIn = $('[data-sep]', root);
        whichBtn = $('[data-which]', root);
        outEl = $('[data-out]', root);

        lamIn?.addEventListener('input', () => { lambdaNm = +lamIn.value; resetScreen(75); api.drawNow(); });
        sepIn?.addEventListener('input', () => { sepUm = (+sepIn.value) * 10; resetScreen(75); api.drawNow(); });
        whichBtn?.addEventListener('click', () => {
          detectorOn = !detectorOn;
          whichBtn.setAttribute('aria-pressed', String(detectorOn));
          whichBtn.textContent = detectorOn ? 'Detector on' : 'Detector off';
          resetScreen(75);
          api.drawNow();
        });
        $('[data-clearq]', root)?.addEventListener('click', () => { resetScreen(8); api.drawNow(); });
        resetScreen(90);
      },

      frame(ctx, W, H, now, dt, fx) {
        const t = now * 0.001;
        const [r, g, b] = nmToRgb(lambdaNm);
        const colHex = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
        paintBackdrop(ctx, W, H, colHex, 0.5);

        const wallX = W * 0.34;
        const scrX = W * 0.78;
        const cy = H * 0.5;
        const scrH = H * 0.82;
        const gapPx = clamp((sepUm - 100) / 400, 0, 1) * 46 + 18;
        const s1y = cy - gapPx, s2y = cy + gapPx;

        /* Spawn traveling photon wavepackets & record screen hits */
        if (!reduce.matches) {
          if (Math.random() < 0.42 && packets.length < 22) {
            const targetNy = sampleY();
            packets.push({ p: 0, targetNy, slit: Math.random() < 0.5 ? -1 : 1 });
          }
          for (let i = packets.length - 1; i >= 0; i--) {
            packets[i].p += dt * 0.95;
            if (packets[i].p >= 1) {
              const ny = packets[i].targetNy;
              const bin = clamp(Math.floor(((ny + 1) * 0.5) * bins.length), 0, bins.length - 1);
              bins[bin] += 1;
              hits.push({ ny, slit: packets[i].slit, xOff: rnd(0, 14), a: 0.95 });
              if (hits.length > 380) hits.shift();
              packets.splice(i, 1);
            }
          }
        }

        /* Wave propagation: coherent Huygens arcs OR decohered tagged wave pulses */
        const waveLambdaPx = lerp(16, 30, (lambdaNm - 400) / 300);
        const phase = (t * 48) % waveLambdaPx;

        ctx.save();
        ctx.beginPath(); ctx.rect(14, 14, wallX - 16, H - 28); ctx.clip();
        for (let x = phase; x < wallX; x += waveLambdaPx) {
          ctx.strokeStyle = rgbaStr(colHex, 0.24);
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, H - 18); ctx.stroke();
        }
        ctx.restore();

        ctx.save();
        ctx.beginPath(); ctx.rect(wallX, 14, scrX - wallX, H - 28); ctx.clip();
        for (let rad = phase; rad < scrX - wallX + 60; rad += waveLambdaPx) {
          const fade = clamp(1 - rad / (scrX - wallX + 40), 0.04, 0.42);
          ctx.strokeStyle = detectorOn ? rgbaStr(PEACH, fade * 0.55) : rgbaStr(colHex, fade);
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(wallX, s1y, rad, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
          ctx.strokeStyle = detectorOn ? rgbaStr(SKY, fade * 0.55) : rgbaStr(colHex, fade);
          ctx.beginPath(); ctx.arc(wallX, s2y, rad, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
        }
        ctx.restore();

        /* Flying single quanta wavepackets */
        packets.forEach(pk => {
          const ty = cy + pk.targetNy * (scrH * 0.5);
          const startY = detectorOn ? (pk.slit < 0 ? s1y : s2y) : cy;
          let x, y;
          if (pk.p < 0.35) {
            const u = pk.p / 0.35;
            x = lerp(24, wallX, u);
            y = lerp(cy, pk.slit < 0 ? s1y : s2y, u);
          } else {
            const u = (pk.p - 0.35) / 0.65;
            x = lerp(wallX, scrX, u);
            y = lerp(pk.slit < 0 ? s1y : s2y, ty, u);
          }
          const c = detectorOn ? (pk.slit < 0 ? PEACH : SKY) : colHex;
          glowDot(ctx, x, y, 5.8, c, 0.85, true, fx);
        });

        /* Double-slit barrier */
        ctx.save();
        ctx.strokeStyle = 'rgba(255,243,223,0.48)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(wallX, 16); ctx.lineTo(wallX, s1y - 8);
        ctx.moveTo(wallX, s1y + 8); ctx.lineTo(wallX, s2y - 8);
        ctx.moveTo(wallX, s2y + 8); ctx.lineTo(wallX, H - 16);
        ctx.stroke();
        if (detectorOn) {
          glowDot(ctx, wallX + 4, s1y, 12, PEACH, 0.85, true, fx);
          glowDot(ctx, wallX + 4, s2y, 12, SKY, 0.85, true, fx);
          drawBadge(ctx, wallX + 14, s1y - 24, 'Which-path sensor', PEACH);
        }
        ctx.restore();

        /* Phosphor detector screen & theoretical Fraunhofer I(y) curve */
        ctx.strokeStyle = 'rgba(255,243,223,0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(scrX, cy - scrH * 0.5); ctx.lineTo(scrX, cy + scrH * 0.5); ctx.stroke();

        hits.forEach(h => {
          const hy = cy + h.ny * (scrH * 0.5);
          const col = detectorOn ? (h.slit < 0 ? PEACH : SKY) : colHex;
          glowDot(ctx, scrX + 4 + h.xOff, hy, 3.2, col, h.a * 0.8, true, fx);
        });

        let maxBin = 1;
        for (let i = 0; i < bins.length; i++) if (bins[i] > maxBin) maxBin = bins[i];
        const curveW = Math.min(82, W - scrX - 24);
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= 140; i++) {
          const ny = -1 + (2 * i) / 140;
          const intensity = intensityAt(ny);
          const px = scrX + 20 + intensity * curveW;
          const py = cy + ny * (scrH * 0.5);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = CREAM;
        ctx.lineWidth = 2;
        ctx.stroke();

        for (let i = 0; i < bins.length; i++) {
          const bw = (bins[i] / maxBin) * curveW * 0.92;
          const by = cy - scrH * 0.5 + (i / bins.length) * scrH;
          ctx.fillStyle = rgbaStr(colHex, 0.44);
          ctx.fillRect(scrX + 20, by, bw, scrH / bins.length - 0.5);
        }
        ctx.restore();

        drawBadge(ctx, 14, 14, `λ = ${lambdaNm} nm · L = 1.00 m`, colHex);
        fx.compositeBloom(0.6);
      },
    };
  })();

  /* ============================================================================
     07 · ASTRONOMY: CIE Planckian Star, Eddington Limb Darkening, Fraunhofer & H–R
     ============================================================================ */
  const astronomy = (() => {
    const WIEN_B = 2897771.955; // nm * K
    const SIGMA = 5.670374419e-8;
    const T_SUN = 5772;
    const STARS = makeStars(150, 91);

    /* Main Sequence approximate curve points [logT, logL] + named reference stars */
    const CATALOG = {
      3042:  { name: 'Proxima Centauri', cls: 'M5.5V', L: 0.0017, tag: 'Red dwarf' },
      3600:  { name: 'Betelgeuse',       cls: 'M1-2Ia', L: 126000, tag: 'Red supergiant' },
      5772:  { name: 'The Sun',          cls: 'G2V',   L: 1.0,    tag: 'Yellow dwarf' },
      9940:  { name: 'Sirius A',         cls: 'A1V',   L: 25.4,   tag: 'Blue-white main' },
      12100: { name: 'Rigel',            cls: 'B8Ia',  L: 120000, tag: 'Blue supergiant' },
      30000: { name: 'Mintaka',          cls: 'O9.5II',L: 190000, tag: 'O-type giant' },
    };

    let tempK = 5772;
    let activePreset = 5772;
    let tSlide, outEl;

    /* Empirical CIE Planckian locus to sRGB (2600 K .. 35000 K) */
    function tempToRgb(K) {
      const t = clamp(K, 1800, 40000) / 100;
      let r, g, b;
      if (t <= 66) {
        r = 255;
        g = clamp(99.4708025861 * Math.log(t) - 161.1195681661, 0, 255);
        b = t <= 19 ? 0 : clamp(138.5177312231 * Math.log(t - 10) - 305.0447927307, 0, 255);
      } else {
        r = clamp(329.698727446 * Math.pow(t - 60, -0.1332047592), 0, 255);
        g = clamp(288.1221695283 * Math.pow(t - 60, -0.0755148492), 0, 255);
        b = 255;
      }
      return [Math.round(r), Math.round(g), Math.round(b)];
    }

    function spectralClass(K) {
      if (K >= 30000) return 'O';
      if (K >= 10000) return 'B';
      if (K >= 7500)  return 'A';
      if (K >= 6000)  return 'F';
      if (K >= 5200)  return 'G';
      if (K >= 3700)  return 'K';
      return 'M';
    }

    function planckRel(nm, T) {
      /* Normalized Planck B_lambda(T) divided by peak at Wien wavelength */
      const l = nm * 1e-9;
      const lPeak = (WIEN_B / T) * 1e-9;
      const c2 = 0.01438776877; // h c / k_B in m*K
      const val = Math.pow(lPeak / l, 5) * Math.expm1(c2 / (lPeak * T)) / Math.expm1(c2 / (l * T));
      return clamp(val, 0, 1);
    }

    /* Fraunhofer spectral absorption multiplier dependent on photosphere temperature */
    function absorptionAt(nm, T) {
      let dip = 1;
      const gauss = (center, w, depth) => depth * Math.exp(-Math.pow((nm - center) / w, 2));
      if (T < 4400) {
        const s = clamp((4400 - T) / 1400, 0, 1);
        dip -= gauss(620, 22, 0.34 * s) + gauss(705, 25, 0.38 * s); // Cool star TiO bands
      } else if (T < 7600) {
        dip -= gauss(395, 11, 0.34) + gauss(517, 10, 0.18) + gauss(589, 10, 0.25); // Ca II H/K, Mg b, Na I D
      }
      if (T >= 6000) {
        const s = clamp(1 - Math.abs(T - 10000) / 16000, 0.25, 1);
        dip -= gauss(656, 9, 0.35 * s) + gauss(486, 9, 0.32 * s) + gauss(434, 9, 0.26 * s); // Balmer H alpha/beta/gamma
      }
      return clamp(dip, 0.18, 1);
    }

    const sliderToK = v => Math.round(2600 * Math.pow(35000 / 2600, clamp(v, 0, 1000) / 1000));
    const kToSlider = K => Math.round(1000 * Math.log(clamp(K, 2600, 35000) / 2600) / Math.log(35000 / 2600));

    function updateReadout() {
      if (!outEl) return;
      const peakNm = WIEN_B / tempK;
      const fluxSun = Math.pow(tempK / T_SUN, 4);
      const cls = spectralClass(tempK);
      const cat = activePreset && CATALOG[activePreset];
      const lumStr = cat ? `L = ${cat.L >= 100 ? cat.L.toLocaleString() : cat.L} L☉` : `F/F☉ = ${fluxSun >= 10 ? fluxSun.toFixed(0) : fluxSun.toFixed(2)}×`;
      const namePart = cat ? `${cat.name} (${cat.cls}) · ` : `Class ${cls} · `;
      outEl.textContent = `${namePart}T = ${tempK.toLocaleString()} K · λₘₐₓ = ${Math.round(peakNm)} nm · ${lumStr}`;
    }

    return {
      init(root, canvas, api) {
        tSlide = $('[data-temp]', root);
        outEl = $('[data-out]', root);

        tSlide?.addEventListener('input', () => {
          tempK = sliderToK(+tSlide.value);
          activePreset = null;
          $$('[data-star]', root).forEach(b => b.setAttribute('aria-pressed', 'false'));
          updateReadout();
          api.drawNow();
        });

        choice(root, 'data-star', '5772', val => {
          tempK = +val;
          activePreset = tempK;
          if (tSlide) tSlide.value = kToSlider(tempK);
          updateReadout();
          api.drawNow();
        });

        if (tSlide) tSlide.value = kToSlider(5772);
        updateReadout();
      },

      frame(ctx, W, H, now, dt, fx) {
        const t = now * 0.001;
        const [r, g, b] = tempToRgb(tempK);
        const colHex = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
        paintBackdrop(ctx, W, H, colHex, 0.42);
        paintStars(ctx, STARS, W, H, t, 0.72);

        const portrait = W < 500;
        const starX = portrait ? W * 0.5 : W * 0.28;
        const starY = portrait ? H * 0.29 : H * 0.44;
        const starR = portrait ? Math.min(W * 0.17, H * 0.15, 62) : Math.min(W * 0.16, H * 0.28, 86);

        /* Soft coronal glow + magnetic prominence plasma arcs */
        glowDot(ctx, starX, starY, starR * 2.5, colHex, 0.36, false, fx);
        glowDot(ctx, starX, starY, starR * 1.65, CREAM, 0.18, false, fx);
        ctx.save();
        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * TAU + t * 0.12 + 0.4;
          const ax = starX + Math.cos(ang) * starR * 0.94;
          const ay = starY + Math.sin(ang) * starR * 0.94;
          const arcH = starR * (0.28 + 0.08 * Math.sin(t * 2 + i));
          ctx.strokeStyle = rgbaStr(colHex, 0.42);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(ax, ay, arcH * 0.55, ang - 1.1, ang + 1.1);
          ctx.stroke();
        }
        ctx.restore();

        /* Eddington limb-darkened 3D photosphere: I(mu) = I_0 (0.4 + 0.6 cos theta) */
        const sphereGrad = ctx.createRadialGradient(starX - starR * 0.18, starY - starR * 0.18, starR * 0.06, starX, starY, starR);
        sphereGrad.addColorStop(0, `rgb(${Math.min(255, r + 40)},${Math.min(255, g + 36)},${Math.min(255, b + 32)})`);
        sphereGrad.addColorStop(0.58, colHex);
        sphereGrad.addColorStop(0.88, `rgb(${Math.round(r * 0.58)},${Math.round(g * 0.46)},${Math.round(b * 0.42)})`);
        sphereGrad.addColorStop(1, `rgb(${Math.round(r * 0.32)},${Math.round(g * 0.22)},${Math.round(b * 0.20)})`);
        ctx.fillStyle = sphereGrad;
        ctx.beginPath(); ctx.arc(starX, starY, starR, 0, TAU); ctx.fill();

        /* Convective granulation shimmer on photosphere */
        ctx.save();
        ctx.beginPath(); ctx.arc(starX, starY, starR * 0.98, 0, TAU); ctx.clip();
        for (let i = 0; i < 16; i++) {
          const gx = starX + Math.cos(i * 2.1 + t * 0.2) * starR * 0.58;
          const gy = starY + Math.sin(i * 3.4 - t * 0.15) * starR * 0.55;
          ctx.fillStyle = rgbaStr(CREAM, 0.055 + 0.03 * Math.sin(t * 1.4 + i));
          ctx.beginPath(); ctx.arc(gx, gy, starR * (0.09 + (i % 3) * 0.04), 0, TAU); ctx.fill();
        }
        ctx.restore();

        /* Planck Blackbody + Fraunhofer Absorption Plot (80 .. 1600 nm) */
        const gx = portrait ? 20 : Math.max(starX + starR + 30, W * 0.48);
        const gw = portrait ? W - 40 : W - gx - 24;
        const gh = portrait ? Math.min(H * 0.28, 128) : Math.min(H * 0.44, 150);
        const gy = portrait ? H - 30 : H * 0.64;

        if (gw > 120) {
          /* Visible spectrum rainbow curtain behind plot (380 .. 750 nm out of 80 .. 1600 nm) */
          const mapX = nm => gx + ((nm - 80) / 1520) * gw;
          const visX1 = mapX(380), visX2 = mapX(750);
          const visGrad = ctx.createLinearGradient(visX1, 0, visX2, 0);
          visGrad.addColorStop(0.0, 'rgba(130,60,255,0.22)');
          visGrad.addColorStop(0.25, 'rgba(60,160,255,0.22)');
          visGrad.addColorStop(0.5, 'rgba(90,235,140,0.22)');
          visGrad.addColorStop(0.75, 'rgba(255,210,80,0.22)');
          visGrad.addColorStop(1.0, 'rgba(255,75,70,0.22)');
          ctx.fillStyle = visGrad;
          ctx.fillRect(visX1, gy - gh, visX2 - visX1, gh);

          /* Axes */
          ctx.strokeStyle = 'rgba(255,243,223,0.25)';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + gw, gy); ctx.stroke();

          /* Planck curve + Fraunhofer dips */
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          for (let i = 0; i <= 150; i++) {
            const nm = 80 + (i / 150) * 1520;
            const yVal = planckRel(nm, tempK) * absorptionAt(nm, tempK);
            ctx.lineTo(mapX(nm), gy - yVal * gh * 0.92);
          }
          ctx.lineTo(gx + gw, gy);
          ctx.closePath();
          ctx.fillStyle = rgbaStr(colHex, 0.22);
          ctx.fill();

          ctx.beginPath();
          for (let i = 0; i <= 150; i++) {
            const nm = 80 + (i / 150) * 1520;
            const yVal = planckRel(nm, tempK) * absorptionAt(nm, tempK);
            const px = mapX(nm), py = gy - yVal * gh * 0.92;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = colHex;
          ctx.lineWidth = 2.2;
          ctx.stroke();

          /* Wien peak marker */
          const pkNm = clamp(WIEN_B / tempK, 80, 1580);
          const pkX = mapX(pkNm);
          ctx.strokeStyle = rgbaStr(GOLD, 0.65);
          ctx.setLineDash([3, 4]);
          ctx.beginPath(); ctx.moveTo(pkX, gy - gh); ctx.lineTo(pkX, gy); ctx.stroke();
          ctx.restore();

          drawBadge(ctx, gx, gy - gh - 28, `Planck + Fraunhofer · Peak ${Math.round(WIEN_B / tempK)} nm`, colHex);

          ctx.fillStyle = 'rgba(255,243,223,0.58)';
          ctx.font = '600 9.5px ui-monospace, monospace';
          ctx.fillText('EUV 80nm', gx, gy + 14);
          ctx.textAlign = 'center';
          ctx.fillText('Visible 380–750', (visX1 + visX2) * 0.5, gy + 14);
          ctx.textAlign = 'right';
          ctx.fillText('IR 1600nm', gx + gw, gy + 14);
          ctx.textAlign = 'left';
        }

        /* Compact H-R Diagram locator inset positioned cleanly below .sci-hint */
        if (W > 460) {
          const hx = W - 134, hy = 50, hw = 118, hh = 74;
          ctx.save();
          ctx.fillStyle = 'rgba(8,8,16,0.74)';
          ctx.strokeStyle = 'rgba(255,243,223,0.16)';
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(hx, hy, hw, hh, 10);
          else ctx.rect(hx, hy, hw, hh);
          ctx.fill(); ctx.stroke();
          /* Main sequence band (O top-left -> M bottom-right) */
          ctx.strokeStyle = 'rgba(255,243,223,0.22)';
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(hx + 16, hy + 16);
          ctx.bezierCurveTo(hx + 45, hy + 34, hx + 72, hy + 46, hx + hw - 14, hy + hh - 14);
          ctx.stroke();

          /* Plot active star on inverted T axis + empirical Main-Sequence log luminosity */
          const txNorm = 1 - Math.log(clamp(tempK, 2600, 35000) / 2600) / Math.log(35000 / 2600);
          const cat = activePreset && CATALOG[activePreset];
          const logL = cat ? Math.log10(cat.L) : 6.0 * Math.log10(tempK / T_SUN);
          const lyNorm = clamp((logL + 3.2) / 9.2, 0.08, 0.94);
          const sx = hx + 12 + txNorm * (hw - 24);
          const sy = hy + hh - 10 - lyNorm * (hh - 24);
          glowDot(ctx, sx, sy, 8, colHex, 0.95, true, fx);
          ctx.fillStyle = 'rgba(255,243,223,0.65)';
          ctx.font = '600 9px ui-monospace, monospace';
          ctx.fillText('H–R Diagram', hx + 8, hy + 12);
          ctx.restore();
        }

        drawBadge(ctx, 14, 14, `λₘₐₓ = ${Math.round(WIEN_B / tempK)} nm`, colHex);
        fx.compositeBloom(0.68);
      },
    };
  })();

  /* ============================================================================
     08 · COMPUTER SCIENCE: Equal-Rate Coroutine Sorting Telemetry (O(n²) vs O(n log n))
     ============================================================================ */
  const cs = (() => {
    const N = 42;
    const META = {
      bubble:    { name: 'Bubble Sort',    avg: 'O(n²)',       space: 'O(1)' },
      insertion: { name: 'Insertion Sort', avg: 'O(n²)',       space: 'O(1)' },
      merge:     { name: 'Merge Sort',     avg: 'O(n log n)',  space: 'O(n)' },
      quick:     { name: 'Quicksort',      avg: 'O(n log n)',  space: 'O(log n)' },
      heap:      { name: 'Heapsort',       avg: 'O(n log n)',  space: 'O(1)' },
    };

    let arr = [];
    let algo = 'quick';
    let dist = 'random';
    let gen = null;
    let hl = { a: -1, b: -1, pivotIdx: -1, bracket: null, heapEnd: N, arc: null };
    let cmpCount = 0, writeCount = 0, done = false;
    let sortedSet = new Set();
    let outEl;

    function buildArray() {
      arr = Array.from({ length: N }, (_, i) => (i + 1) / N);
      if (dist === 'random') {
        for (let i = N - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
      } else if (dist === 'nearly') {
        for (let k = 0; k < 6; k++) {
          const i = Math.floor(Math.random() * (N - 3));
          [arr[i], arr[i + 2]] = [arr[i + 2], arr[i]];
        }
      } else if (dist === 'reversed') {
        arr.reverse();
      }
      cmpCount = 0; writeCount = 0; done = false;
      sortedSet.clear();
      hl = { a: -1, b: -1, pivotIdx: -1, bracket: null, heapEnd: N, arc: null };
      gen = makeGen(algo)();
      updateReadout();
    }

    function swap(i, j) {
      [arr[i], arr[j]] = [arr[j], arr[i]];
      writeCount += 2;
      hl.arc = [i, j, 1];
    }

    function makeGen(name) {
      if (name === 'bubble') return function* () {
        for (let i = 0; i < N - 1; i++) {
          let swapped = false;
          hl.bracket = [0, N - 1 - i];
          for (let j = 0; j < N - 1 - i; j++) {
            cmpCount++; hl.a = j; hl.b = j + 1; yield;
            if (arr[j] > arr[j + 1]) { swap(j, j + 1); swapped = true; yield; }
          }
          sortedSet.add(N - 1 - i);
          if (!swapped) { for (let k = 0; k < N; k++) sortedSet.add(k); break; }
        }
        sortedSet.add(0);
      };

      if (name === 'insertion') return function* () {
        sortedSet.add(0);
        for (let i = 1; i < N; i++) {
          hl.bracket = [0, i];
          let j = i;
          while (j > 0) {
            cmpCount++; hl.a = j - 1; hl.b = j; yield;
            if (arr[j - 1] > arr[j]) { swap(j - 1, j); j--; yield; }
            else break;
          }
          sortedSet.add(i);
        }
      };

      if (name === 'merge') return function* () {
        function* sortRange(l, r) {
          if (l >= r) return;
          const m = (l + r) >> 1;
          yield* sortRange(l, m);
          yield* sortRange(m + 1, r);
          hl.bracket = [l, r];
          const tmp = arr.slice(l, r + 1);
          let i = 0, j = m - l + 1, k = l;
          while (i <= m - l && j <= r - l) {
            cmpCount++; hl.a = l + i; hl.b = l + j; yield;
            if (tmp[i] <= tmp[j]) { arr[k++] = tmp[i++]; } else { arr[k++] = tmp[j++]; }
            writeCount++;
            hl.a = k - 1; yield;
          }
          while (i <= m - l) { arr[k++] = tmp[i++]; writeCount++; hl.a = k - 1; yield; }
          while (j <= r - l) { arr[k++] = tmp[j++]; writeCount++; hl.a = k - 1; yield; }
        }
        yield* sortRange(0, N - 1);
        for (let i = 0; i < N; i++) sortedSet.add(i);
      };

      if (name === 'quick') return function* () {
        function* qsort(l, r) {
          if (l > r) return;
          if (l === r) { sortedSet.add(l); return; }
          hl.bracket = [l, r];
          /* Median-of-three pivot choice prevents worst-case on sorted/reversed */
          const mid = (l + r) >> 1;
          if (arr[mid] < arr[l]) swap(mid, l);
          if (arr[r] < arr[l]) swap(r, l);
          if (arr[mid] < arr[r]) swap(mid, r);
          const pivotVal = arr[r];
          hl.pivotIdx = r;
          let store = l;
          for (let j = l; j < r; j++) {
            cmpCount++; hl.a = j; hl.b = r; yield;
            if (arr[j] <= pivotVal) { if (store !== j) { swap(store, j); yield; } store++; }
          }
          swap(store, r);
          hl.pivotIdx = store;
          sortedSet.add(store);
          yield;
          yield* qsort(l, store - 1);
          yield* qsort(store + 1, r);
        }
        yield* qsort(0, N - 1);
      };

      /* Heapsort */
      return function* () {
        function* sift(start, end) {
          let root = start;
          while (root * 2 + 1 <= end) {
            let child = root * 2 + 1, big = root;
            cmpCount++; hl.a = big; hl.b = child; yield;
            if (arr[big] < arr[child]) big = child;
            if (child + 1 <= end) {
              cmpCount++; hl.a = big; hl.b = child + 1; yield;
              if (arr[big] < arr[child + 1]) big = child + 1;
            }
            if (big === root) return;
            swap(root, big);
            root = big;
            yield;
          }
        }
        for (let start = (N >> 1) - 1; start >= 0; start--) yield* sift(start, N - 1);
        for (let end = N - 1; end > 0; end--) {
          hl.heapEnd = end;
          swap(0, end);
          sortedSet.add(end);
          yield;
          yield* sift(0, end - 1);
        }
        sortedSet.add(0);
      };
    }

    function updateReadout() {
      if (!outEl) return;
      const m = META[algo];
      const status = done ? 'Sorted' : 'Running (equal op step)';
      outEl.textContent = `${m.name} · ${status} · Time ${m.avg} · Space ${m.space} · ${cmpCount} compares · ${writeCount} writes`;
    }

    return {
      init(root, canvas, api) {
        outEl = $('[data-out]', root);
        choice(root, 'data-algo', 'quick', a => { algo = a; buildArray(); api.drawNow(); });
        choice(root, 'data-dist', 'random', d => { dist = d; buildArray(); api.drawNow(); });
        $('[data-shuffle]', root)?.addEventListener('click', () => { buildArray(); api.drawNow(); });
        buildArray();
      },

      frame(ctx, W, H, now, dt, fx) {
        /* Fair uniform step budget across ALL algorithms (3 atomic operations/frame) */
        if (!reduce.matches && !done && gen) {
          for (let s = 0; s < 3; s++) {
            const step = gen.next();
            if (step.done) { done = true; hl.a = -1; hl.b = -1; hl.pivotIdx = -1; hl.bracket = null; break; }
          }
          updateReadout();
        }
        if (hl.arc) {
          hl.arc[2] -= dt * 3.8;
          if (hl.arc[2] <= 0) hl.arc = null;
        }

        paintBackdrop(ctx, W, H, SKY, 0.65);

        const padX = Math.max(24, W * 0.06);
        const padB = 34;
        const baseY = H - padB;
        const maxBarH = H - 72;
        const stepW = (W - padX * 2) / N;
        const barW = Math.max(3, stepW * 0.72);

        /* Active recursion / partition bracket */
        if (hl.bracket && !done) {
          const [l, r] = hl.bracket;
          const x1 = padX + l * stepW, x2 = padX + r * stepW + barW;
          ctx.save();
          ctx.strokeStyle = rgbaStr(SKY, 0.62);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x1, baseY + 6); ctx.lineTo(x1, baseY + 12);
          ctx.lineTo(x2, baseY + 12); ctx.lineTo(x2, baseY + 6);
          ctx.stroke();
          ctx.restore();
        }

        /* Quicksort pivot horizontal dashed reference line */
        if (algo === 'quick' && hl.pivotIdx >= 0 && !done) {
          const py = baseY - arr[hl.pivotIdx] * maxBarH;
          ctx.save();
          ctx.strokeStyle = rgbaStr(GOLD, 0.55);
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(padX, py); ctx.lineTo(W - padX, py); ctx.stroke();
          ctx.restore();
        }

        /* Heapsort boundary line */
        if (algo === 'heap' && !done && hl.heapEnd < N) {
          const hx = padX + hl.heapEnd * stepW - stepW * 0.14;
          ctx.save();
          ctx.strokeStyle = rgbaStr(MINT, 0.5);
          ctx.setLineDash([3, 4]);
          ctx.beginPath(); ctx.moveTo(hx, 30); ctx.lineTo(hx, baseY); ctx.stroke();
          ctx.restore();
        }

        for (let i = 0; i < N; i++) {
          const h = arr[i] * maxBarH;
          const x = padX + i * stepW;
          const y = baseY - h;
          const isFocus = i === hl.a || i === hl.b;
          const isPivot = i === hl.pivotIdx;
          const isDone = sortedSet.has(i) || done;

          let col = `hsl(${Math.round(lerp(205, 36, arr[i]))}, 82%, 68%)`;
          if (isPivot) col = GOLD;
          else if (isFocus) col = PEACH;
          else if (isDone) col = MINT;

          ctx.fillStyle = col;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(x, y, barW, h, [3, 3, 0, 0]);
          else ctx.rect(x, y, barW, h);
          ctx.fill();

          if (isFocus || isPivot) glowDot(ctx, x + barW * 0.5, y + 2, 10, isPivot ? GOLD : PEACH, 0.65, true, fx);
        }

        /* Smooth Bezier swap arc */
        if (hl.arc) {
          const [i, j, a] = hl.arc;
          const x1 = padX + i * stepW + barW * 0.5, y1 = baseY - arr[i] * maxBarH;
          const x2 = padX + j * stepW + barW * 0.5, y2 = baseY - arr[j] * maxBarH;
          ctx.save();
          ctx.strokeStyle = rgbaStr(CREAM, a * 0.72);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.quadraticCurveTo((x1 + x2) * 0.5, Math.min(y1, y2) - 24, x2, y2);
          ctx.stroke();
          ctx.restore();
        }

        drawBadge(ctx, 14, 14, `${META[algo].name} · Equal Op Clock`, SKY);
        fx.compositeBloom(0.45);
      },
    };
  })();

  /* ============================================================================
     09 · EARTH: 3D Planetary Radiative Balance, Geographic Beacons & Live NOAA CO2
     ============================================================================ */
  const earth = (() => {
    const S0 = 1361;           // Solar irradiance W/m^2
    const SIGMA = 5.670374419e-8;
    const STARS = makeStars(100, 61);
    const CONTINENTS = [
      [0.25, 0.28, 0.34, 0.24], [0.55, 0.16, 0.22, 0.16], [1.45, 0.12, 0.38, 0.32],
      [-1.35, 0.32, 0.30, 0.26], [-0.95, -0.25, 0.22, 0.32], [-0.45, 0.42, 0.26, 0.14],
      [2.45, -0.35, 0.26, 0.19], [2.15, 0.28, 0.30, 0.24],
    ];

    const cam = { ax: 0.14, ay: -0.95, vx: 0, vy: 0, dragging: false };
    let targetRot = null;
    let camDist = 3.45;
    let closeZoom = false;
    let activeLoc = 'global';
    let noaaActive = false;
    let noaaMeta = null;

    let albedoPct = 30;
    let greenVal = 39; // Emissivity eps = clamp(1 - greenVal * 0.00995, 0.44, 1.0) -> -18.6 bare, +14.7 modern
    let feedback = false;
    let smoothT_C = 14.7;
    let alIn, grIn, fbBtn, zoomBtn, noaaBtn, outEl, srcEl;

    function calcEqTempK(aFrac, ghVal) {
      const eps = clamp(1 - ghVal * 0.00995, 0.44, 1.0);
      const absorbed = (S0 * 0.25) * (1 - aFrac);
      return Math.pow(absorbed / (eps * SIGMA), 0.25);
    }

    function updateReadout() {
      if (!outEl) return;
      const aFrac = albedoPct / 100;
      const eps = clamp(1 - greenVal * 0.00995, 0.44, 1.0);
      const T_K = calcEqTempK(aFrac, greenVal);
      const T_C = T_K - 273.15;
      const F_in = (S0 * 0.25) * (1 - aFrac);
      const u3 = window.RMUniverse3D;
      const locInfo = u3?.EARTH_LOCATIONS?.[activeLoc];
      const locStr = activeLoc !== 'global' && locInfo ? ` · ${locInfo.label}` : '';
      outEl.textContent = `T = ${T_C >= 0 ? '+' : ''}${T_C.toFixed(1)} °C (${T_K.toFixed(0)} K) · α = ${aFrac.toFixed(2)} · ε = ${eps.toFixed(2)} · Net in = ${F_in.toFixed(0)} W/m²${locStr}`;
    }

    function updateSourceLabel(statusNote = '') {
      if (!srcEl) return;
      const u3 = window.RMUniverse3D;
      const locInfo = u3?.EARTH_LOCATIONS?.[activeLoc];
      if (noaaActive && noaaMeta && noaaMeta.available) {
        const yr = `${noaaMeta.year}-${String(noaaMeta.month).padStart(2, '0')}`;
        srcEl.textContent = `Live Observation: ${noaaMeta.source} (${yr}) = ${noaaMeta.co2Ppm} ppm CO₂ · +${noaaMeta.deltaForcingWm2} W/m² forcing vs 280 ppm.`;
      } else if (statusNote) {
        srcEl.textContent = statusNote;
      } else if (activeLoc !== 'global' && locInfo) {
        srcEl.textContent = `Geographic Pin: ${locInfo.fact} (Illustrative 3D planetary globe + Stefan–Boltzmann model).`;
      } else {
        srcEl.textContent = 'Model baseline: Stefan–Boltzmann radiative equilibrium (S = 1361 W/m²) · 3D GLSL Rayleigh atmosphere, city lights & dynamic ice caps.';
      }
    }

    return {
      init(root, canvas, api) {
        alIn = $('[data-albedo]', root);
        grIn = $('[data-green]', root);
        fbBtn = $('[data-feedback]', root);
        zoomBtn = $('[data-earthzoom]', root);
        noaaBtn = $('[data-noaa]', root);
        outEl = $('[data-out]', root);
        srcEl = $('[data-earthsource]', root);

        const sync = () => {
          albedoPct = +alIn.value;
          greenVal = +grIn.value;
          updateReadout();
          api.drawNow();
        };
        alIn?.addEventListener('input', sync);
        grIn?.addEventListener('input', sync);

        fbBtn?.addEventListener('click', () => {
          feedback = !feedback;
          fbBtn.setAttribute('aria-pressed', String(feedback));
          fbBtn.textContent = feedback ? 'Ice feedback on' : 'Ice feedback off';
          api.drawNow();
        });

        zoomBtn?.addEventListener('click', () => {
          closeZoom = !closeZoom;
          zoomBtn.setAttribute('aria-pressed', String(closeZoom));
          zoomBtn.textContent = closeZoom ? 'Orbital view' : 'Closer view';
          api.drawNow();
        });

        noaaBtn?.addEventListener('click', async () => {
          noaaActive = !noaaActive;
          noaaBtn.setAttribute('aria-pressed', String(noaaActive));
          if (!noaaActive) {
            updateSourceLabel();
            api.drawNow();
            return;
          }
          noaaBtn.textContent = 'Loading NOAA…';
          const res = await getLiveScience();
          noaaBtn.textContent = 'Live NOAA CO₂';
          if (res.ok && res.data?.earth?.available) {
            noaaMeta = res.data.earth;
            albedoPct = 30;
            /* Calibrate greenhouse scale around 37 preindustrial + live CO2 forcing fraction */
            greenVal = clamp(Math.round(37 + noaaMeta.deltaForcingWm2 * 1.15), 37, 48);
            if (alIn) alIn.value = albedoPct;
            if (grIn) grIn.value = greenVal;
            updateReadout();
            updateSourceLabel();
          } else {
            noaaActive = false;
            noaaBtn.setAttribute('aria-pressed', 'false');
            updateSourceLabel('Live NOAA CO₂ requires Vercel /api/science-live server (offline preview running calibrated benchmark).');
          }
          api.drawNow();
        });

        choice(root, 'data-clim', 'modern', preset => {
          const map = { modern: [30, 39], pre: [30, 37], hot: [27, 46], snowball: [60, 20], bare: [30, 0] };
          const [a, g] = map[preset] || [30, 39];
          albedoPct = a; greenVal = g;
          noaaActive = false;
          noaaBtn?.setAttribute('aria-pressed', 'false');
          if (alIn) alIn.value = a;
          if (grIn) grIn.value = g;
          updateReadout();
          updateSourceLabel();
          api.drawNow();
        });

        choice(root, 'data-loc', 'global', loc => {
          activeLoc = loc;
          const u3 = window.RMUniverse3D;
          const coords = u3?.EARTH_LOCATIONS?.[loc];
          if (u3 && coords && loc !== 'global') {
            targetRot = u3.targetRotForLonLat(coords.lon, coords.lat);
          } else {
            targetRot = null;
          }
          updateReadout();
          updateSourceLabel();
          api.drawNow();
        });

        /* Inertial 3D globe drag; clear pinned auto-slew if user manually grabs planet */
        dragRotate(canvas, cam, () => { targetRot = null; api.drawNow(); }, 0.0075);

        updateReadout();
        updateSourceLabel();
      },

      frame(ctx, W, H, now, dt, fx) {
        const t = now * 0.001;
        if (feedback && !reduce.matches) {
          const eqC = calcEqTempK(albedoPct / 100, greenVal) - 273.15;
          smoothT_C = lerp(smoothT_C, eqC, dt * 1.4);
          const iceExtent = clamp((24 - smoothT_C) / 56, 0.06, 1);
          const targetA = lerp(22, 62, iceExtent);
          albedoPct = clamp(lerp(albedoPct, targetA, dt * 0.8), 10, 65);
          if (alIn) alIn.value = Math.round(albedoPct);
          updateReadout();
        }

        const wantDist = closeZoom ? 2.42 : 3.42;
        camDist = reduce.matches ? wantDist : lerp(camDist, wantDist, Math.min(1, dt * 5.0));

        if (!reduce.matches) {
          if (targetRot && !cam.dragging) {
            const dy = Math.atan2(Math.sin(targetRot.rotY - cam.ay), Math.cos(targetRot.rotY - cam.ay));
            cam.ay += dy * Math.min(1, dt * 4.5);
            cam.ax += (targetRot.rotX - cam.ax) * Math.min(1, dt * 4.5);
          } else {
            stepCam(cam, dt, 0.14);
          }
        }

        const aFrac = albedoPct / 100;
        const eqC = calcEqTempK(aFrac, greenVal) - 273.15;
        const iceFrac = clamp((28 - eqC) / 58, 0.08, 1);
        const Fin = (S0 * 0.25) * (1 - aFrac);

        const u3 = window.RMUniverse3D;
        const loc = u3?.EARTH_LOCATIONS?.[activeLoc];
        const glOpts = {
          rotY: cam.ay,
          rotX: cam.ax,
          camDist,
          time: t,
          iceLat: lerp(0.86, 0.04, iceFrac),
          warmth: clamp((eqC - 16) / 14, 0, 1),
          showClouds: greenVal < 3 ? 0.0 : 1.0,
          atmoHex: greenVal < 3 ? '#2c3d59' : eqC > 20 ? '#F4A068' : '#63B2FF',
          beaconLon: loc?.lon,
          beaconLat: loc?.lat,
          showBeacon: activeLoc !== 'global'
        };

        if (u3 && u3.ready && u3.renderEarthTo(ctx, W, H, glOpts)) {
          /* Overlay subtle directional Solar / Reflected Albedo / IR energy arrows + Pin HUD */
          const gxLeft = Math.max(20, W * 0.12);
          for (let i = 0; i < 3; i++) {
            const sy = H * (0.36 + i * 0.14);
            const p = ((t * 0.55 + i * 0.31) % 1);
            drawArrow(ctx, gxLeft, sy, gxLeft + 46, sy, GOLD, 1.4, 5, 0.42);
            glowDot(ctx, gxLeft + p * 54, sy, 4.2, GOLD, 0.8, true, fx);
          }
          if (activeLoc !== 'global' && loc) {
            const pin = u3.projectEarthPin(loc.lon, loc.lat, W, H, glOpts);
            if (pin) {
              glowDot(ctx, pin.x, pin.y, 9, GOLD, 0.9, true, fx);
              const align = pin.x > W * 0.52 ? 'right' : 'left';
              const bx = align === 'right' ? pin.x - 14 : pin.x + 14;
              drawBadge(ctx, bx, pin.y - 10, loc.label, GOLD, align);
            }
          }
          drawBadge(ctx, 14, 14, `Solar S/4 = 340 W/m² · Absorbed = ${Fin.toFixed(0)} W/m²`, GOLD);
          drawBadge(ctx, 14, H - 35, `Tₑq = ${eqC >= 0 ? '+' : ''}${eqC.toFixed(1)} °C`, eqC > 18 ? CORAL : eqC < 0 ? SKY : MINT);
          return;
        }

        /* Crisp Canvas 2D fallback if WebGL unavailable */
        paintBackdrop(ctx, W, H, MINT, 0.5);
        paintStars(ctx, STARS, W, H, t, 0.65);
        const cx = W * 0.52, cy = H * 0.5, R = Math.min(W, H) * 0.29;
        if (greenVal > 1) glowDot(ctx, cx, cy, R * 1.56, PEACH, (greenVal / 50) * 0.22, false, fx);
        glowDot(ctx, cx, cy, R * 1.42, SKY, 0.25, false, fx);
        ctx.save();
        const ocean = ctx.createRadialGradient(cx - R * 0.36, cy - R * 0.34, R * 0.08, cx, cy, R);
        ocean.addColorStop(0, eqC > 22 ? '#2B778F' : '#4EA5FF');
        ocean.addColorStop(0.6, '#17427E');
        ocean.addColorStop(1, '#07152E');
        ctx.fillStyle = ocean;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
        const spin = cam.ay + t * 0.22;
        CONTINENTS.forEach(([lon, lat, rw, rh]) => {
          const dLon = ((lon + spin + Math.PI) % TAU) - Math.PI;
          if (Math.abs(dLon) >= 1.52) return;
          const sx = cx + Math.sin(dLon) * Math.cos(lat) * R, sy = cy - Math.sin(lat) * R;
          const f = Math.max(0.05, Math.cos(dLon));
          ctx.fillStyle = eqC < -10 ? `rgba(180,205,220,${0.6 * f})` : eqC > 20 ? `rgba(176,144,98,${0.8 * f})` : `rgba(94,175,124,${0.82 * f})`;
          ctx.beginPath(); ctx.ellipse(sx, sy, Math.max(0.5, R * rw * f), Math.max(0.5, R * rh), dLon * 0.25, 0, TAU); ctx.fill();
        });
        ctx.restore();
        drawBadge(ctx, 14, 14, `Solar S/4 = 340 W/m² · Absorbed = ${Fin.toFixed(0)} W/m²`, GOLD);
        drawBadge(ctx, 14, H - 35, `Tₑq = ${eqC >= 0 ? '+' : ''}${eqC.toFixed(1)} °C`, eqC > 18 ? CORAL : eqC < 0 ? SKY : MINT);
        fx.compositeBloom(0.55);
      },
    };
  })();

  /* ============================================================================
     10 · ENGINEERING: RK4 Quarter-Car Suspension & Analytical e^(-zeta w0 t) Envelope
     Equation: m x'' + c x' + k x = 0 · zeta = c / 2*sqrt(k*m)
     ============================================================================ */
  const engineering = (() => {
    const M = 1.0;
    let k = 20, cRaw = 30;
    let x = 0, v = 0, roadPulse = 0, tAnim = 0;
    let hist = [];
    let amp0 = 0, tSinceBump = 99;
    let kIn, cIn, outEl;

    const cPhys = () => cRaw * 0.1;
    const w0 = () => Math.sqrt(k / M);
    const zeta = () => cPhys() / (2 * Math.sqrt(k * M));

    function hitBump() {
      roadPulse = 1.0;
      x = 1.15;   // Positive upward road impulse (+x = UP cleanly!)
      v = 1.85;
      amp0 = Math.abs(x) + Math.abs(v) / (w0() || 1);
      tSinceBump = 0;
    }

    function stepRK4(dt) {
      const sub = 10, h = dt / sub, c = cPhys();
      const accel = (xx, vv) => (-k * xx - c * vv) / M;
      for (let i = 0; i < sub; i++) {
        const k1x = v, k1v = accel(x, v);
        const k2x = v + 0.5 * h * k1v, k2v = accel(x + 0.5 * h * k1x, v + 0.5 * h * k1v);
        const k3x = v + 0.5 * h * k2v, k3v = accel(x + 0.5 * h * k2x, v + 0.5 * h * k2v);
        const k4x = v + h * k3v,       k4v = accel(x + h * k3x, v + h * k3v);
        x += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
        v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
      }
      tSinceBump += dt;
      tAnim += dt;
      hist.push({ x, t: tSinceBump });
      if (hist.length > 180) hist.shift();
      roadPulse = Math.max(0, roadPulse - dt * 2.8);
    }

    function regimeLabel(z) {
      if (z < 0.96) return 'Underdamped (oscillates)';
      if (z <= 1.04) return 'Critically damped (fastest settle)';
      return 'Overdamped (sluggish return)';
    }

    function updateReadout() {
      if (!outEl) return;
      const z = zeta(), fHz = w0() / TAU;
      outEl.textContent = `ζ = ${z.toFixed(2)} · ${regimeLabel(z)} · ω₀ = ${w0().toFixed(2)} rad/s (${fHz.toFixed(2)} Hz)`;
    }

    return {
      init(root, canvas, api) {
        kIn = $('[data-stiff]', root);
        cIn = $('[data-damp]', root);
        outEl = $('[data-out]', root);

        const sync = () => { k = +kIn.value; cRaw = +cIn.value; updateReadout(); api.drawNow(); };
        kIn?.addEventListener('input', sync);
        cIn?.addEventListener('input', sync);

        choice(root, 'data-susp', 'balanced', p => {
          const map = { luxury: [14, 26], balanced: [25, 62], critical: [20, 89], track: [50, 120], worn: [20, 6] };
          const [kv, cv] = map[p] || [25, 62];
          k = kv; cRaw = cv;
          if (kIn) kIn.value = kv;
          if (cIn) cIn.value = cv;
          hitBump();
          updateReadout();
          api.drawNow();
        });

        $('[data-bump]', root)?.addEventListener('click', () => { hitBump(); api.drawNow(); });

        k = 25; cRaw = 62;
        if (kIn) kIn.value = 25;
        if (cIn) cIn.value = 62;
        hitBump();
        for (let i = 0; i < 45; i++) stepRK4(0.016);
        updateReadout();
      },

      frame(ctx, W, H, now, dt, fx) {
        if (!reduce.matches) stepRK4(dt * 1.45);
        paintBackdrop(ctx, W, H, PEACH, 0.5);

        const portrait = W < 500;
        const rigX = portrait ? W * 0.5 : W * 0.27;
        const groundY = portrait ? H * 0.54 : H * 0.78;
        const wheelR = portrait ? 21 : 26;
        const bumpLift = Math.sin(roadPulse * Math.PI) * 18;
        const wheelY = groundY - wheelR - bumpLift;
        const pxDisp = x * (portrait ? 18 : 24); // +x = UPWARD on screen
        const restChassisY = groundY - (portrait ? 96 : 122);
        const chassisY = restChassisY - pxDisp;

        /* Rolling road surface + moving dashed lane marks + road bump mound */
        const roadStart = 14;
        const roadEnd = portrait ? W - 14 : Math.min(W - 14, rigX + 115);
        const roadH = portrait ? 26 : H - groundY - 14;
        ctx.save();
        ctx.fillStyle = 'rgba(255,243,223,0.06)';
        ctx.fillRect(roadStart, groundY, roadEnd - roadStart, roadH);
        ctx.strokeStyle = rgbaStr(CREAM, 0.45);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(roadStart, groundY);
        ctx.lineTo(rigX - 38, groundY);
        ctx.quadraticCurveTo(rigX, groundY - bumpLift * 1.35, rigX + 38, groundY);
        ctx.lineTo(roadEnd, groundY);
        ctx.stroke();

        const dashShift = (tAnim * 95) % 28;
        ctx.strokeStyle = 'rgba(255,243,223,0.2)';
        ctx.setLineDash([12, 16]);
        ctx.lineDashOffset = dashShift;
        ctx.beginPath(); ctx.moveTo(roadStart + 4, groundY + 12); ctx.lineTo(roadEnd - 6, groundY + 12); ctx.stroke();
        ctx.restore();

        /* Spinning alloy tire + spokes */
        ctx.save();
        ctx.fillStyle = '#141521';
        ctx.strokeStyle = CREAM;
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(rigX, wheelY, wheelR, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = rgbaStr(GOLD, 0.75);
        ctx.lineWidth = 1.6;
        const spokeAng = tAnim * 4.5;
        for (let i = 0; i < 5; i++) {
          const a = spokeAng + (i / 5) * TAU;
          ctx.beginPath();
          ctx.moveTo(rigX, wheelY);
          ctx.lineTo(rigX + Math.cos(a) * (wheelR - 5), wheelY + Math.sin(a) * (wheelR - 5));
          ctx.stroke();
        }
        glowDot(ctx, rigX, wheelY, 6, GOLD, 0.85, true, fx);
        ctx.restore();

        /* Spring Coil (left offset) + Translucent Hydraulic Oil Damper (right offset) */
        const sprX = rigX - 18, dmpX = rigX + 18;
        const topMountY = chassisY + 18, botMountY = wheelY - wheelR * 0.4;
        ctx.save();
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 2.4;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        const coils = 8;
        for (let i = 0; i <= coils; i++) {
          const yy = lerp(topMountY, botMountY, i / coils);
          const xx = sprX + (i === 0 || i === coils ? 0 : (i % 2 ? 9 : -9));
          if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
        }
        ctx.stroke();

        /* Hydraulic damper tube & moving piston rod */
        const midY = (topMountY + botMountY) * 0.5;
        ctx.fillStyle = `rgba(255, 179, 122, ${clamp(0.18 + Math.abs(v) * 0.18, 0.18, 0.65)})`;
        ctx.strokeStyle = PEACH;
        ctx.lineWidth = 1.6;
        ctx.fillRect(dmpX - 6, midY - 12, 12, botMountY - (midY - 12));
        ctx.strokeRect(dmpX - 6, midY - 12, 12, botMountY - (midY - 12));
        ctx.beginPath(); ctx.moveTo(dmpX, topMountY); ctx.lineTo(dmpX, midY + 4); ctx.stroke();
        ctx.restore();

        /* Chamfered GT Fender / Quarter-Car Sprung Mass Silhouette */
        ctx.save();
        ctx.fillStyle = 'rgba(255,179,122,0.16)';
        ctx.strokeStyle = PEACH;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(rigX - 58, chassisY - 18, 116, 36, 12);
        else ctx.rect(rigX - 58, chassisY - 18, 116, 36);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = CREAM;
        ctx.font = '600 10.5px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`m = 1.0 · k = ${k}`, rigX, chassisY + 4);
        ctx.restore();

        /* RK4 Live Oscilloscope (+x upward!) + Analytical e^(-zeta*w0*t) Envelope */
        const gx = portrait ? 20 : Math.max(rigX + 124, W * 0.46);
        const gw = portrait ? W - 40 : W - gx - 24;
        const gh = portrait ? Math.min(H * 0.34, 130) : Math.min(H * 0.64, 180);
        const gMidY = portrait ? H * 0.79 : H * 0.5;
        if (gw > 110) {
          ctx.save();
          ctx.fillStyle = 'rgba(8,8,16,0.72)';
          ctx.strokeStyle = 'rgba(255,243,223,0.14)';
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(gx, gMidY - gh * 0.5, gw, gh, 12);
          else ctx.rect(gx, gMidY - gh * 0.5, gw, gh);
          ctx.fill(); ctx.stroke();

          ctx.strokeStyle = 'rgba(255,243,223,0.22)';
          ctx.beginPath(); ctx.moveTo(gx + 10, gMidY); ctx.lineTo(gx + gw - 10, gMidY); ctx.stroke();

          /* Trace exact analytical decay envelope if underdamped */
          const z = zeta(), w = w0();
          if (hist.length > 4 && z < 1 && amp0 > 0.05) {
            ctx.strokeStyle = rgbaStr(SKY, 0.36);
            ctx.setLineDash([4, 4]);
            for (const sign of [-1, 1]) {
              ctx.beginPath();
              hist.forEach((pt, i) => {
                const hx = gx + 12 + (i / 179) * (gw - 24);
                const env = amp0 * Math.exp(-z * w * pt.t);
                const hy = clamp(gMidY - sign * env * 24, gMidY - gh * 0.45, gMidY + gh * 0.45);
                if (i === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
              });
              ctx.stroke();
            }
            ctx.setLineDash([]);
          }

          /* RK4 trajectory waveform (+x plotted upward!) */
          if (hist.length > 1) {
            ctx.beginPath();
            hist.forEach((pt, i) => {
              const hx = gx + 12 + (i / 179) * (gw - 24);
              const hy = clamp(gMidY - pt.x * 24, gMidY - gh * 0.46, gMidY + gh * 0.46);
              if (i === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
            });
            ctx.strokeStyle = PEACH;
            ctx.lineWidth = 2.2;
            ctx.stroke();
            const last = hist[hist.length - 1];
            const lx = gx + 12 + ((hist.length - 1) / 179) * (gw - 24);
            const ly = clamp(gMidY - last.x * 24, gMidY - gh * 0.46, gMidY + gh * 0.46);
            glowDot(ctx, lx, ly, 7, GOLD, 0.9, true, fx);
          }
          drawBadge(ctx, gx + 10, gMidY - gh * 0.5 + 10, 'RK4 Trace + e^(−ζω₀t) Envelope', PEACH);
          ctx.restore();
        }

        drawBadge(ctx, 14, 14, `ζ = ${zeta().toFixed(2)}`, zeta() <= 1.04 && zeta() >= 0.96 ? MINT : GOLD);
        fx.compositeBloom(0.5);
      },
    };
  })();

  /* ============================================================================
     11 · ROBOTICS: 3-DOF DLS Jacobian IK + Null-Space Obstacle Avoidance + Yoshikawa Ellipsoid
     ============================================================================ */
  const robotics = (() => {
    const L_FRAC = [0.40, 0.34, 0.22]; // Sum = 0.96 * reachScale (matches 0.40, 0.34, 0.22 m)
    let th = [-0.75, 0.95, 0.45];
    let elbowSign = 1;
    let mode = 'track';
    let obsOn = true;
    let ellipOn = true;
    let gripClosed = false;
    let speedMul = 0.85;
    let cursorTarget = null;
    let userHover = false;
    let pickPhase = 0; // 0..4 pick & place state machine
    let obsPos = { x: 0.42, y: 0.16, r: 0.11 }; // Normalized to unit reach = 1
    let blockHolding = false;
    let blockSlot = 0; // 0 = left dock, 1 = right dock
    let lastWIdx = 0, lastClearance = 0;
    let obsBtn, vecBtn, gripBtn, spIn, outEl;

    function fk(q, L1, L2, L3) {
      const a1 = q[0], a2 = q[0] + q[1], a3 = a2 + q[2];
      const p1x = L1 * Math.cos(a1), p1y = L1 * Math.sin(a1);
      const p2x = p1x + L2 * Math.cos(a2), p2y = p1y + L2 * Math.sin(a2);
      const p3x = p2x + L3 * Math.cos(a3), p3y = p2y + L3 * Math.sin(a3);
      return { p1: [p1x, p1y], p2: [p2x, p2y], p3: [p3x, p3y], a: [a1, a2, a3] };
    }

    function jacobian(q, L1, L2, L3) {
      const a1 = q[0], a2 = q[0] + q[1], a3 = a2 + q[2];
      const s1 = Math.sin(a1), c1 = Math.cos(a1);
      const s2 = Math.sin(a2), c2 = Math.cos(a2);
      const s3 = Math.sin(a3), c3 = Math.cos(a3);
      return [
        [-L1 * s1 - L2 * s2 - L3 * s3, -L2 * s2 - L3 * s3, -L3 * s3],
        [ L1 * c1 + L2 * c2 + L3 * c3,  L2 * c2 + L3 * c3,  L3 * c3],
      ];
    }

    function stepIK(tx, ty, dt) {
      const [L1, L2, L3] = L_FRAC;
      const lambda = 0.08; // Levenberg-Marquardt damping keeps singularities smooth
      const { p1, p2, p3 } = fk(th, L1, L2, L3);
      const ex = tx - p3[0], ey = ty - p3[1];
      const J = jacobian(th, L1, L2, L3);

      /* M = J * J^T (2x2 symmetric SPD matrix) + lambda^2 I */
      const m11 = J[0][0] * J[0][0] + J[0][1] * J[0][1] + J[0][2] * J[0][2];
      const m12 = J[0][0] * J[1][0] + J[0][1] * J[1][1] + J[0][2] * J[1][2];
      const m22 = J[1][0] * J[1][0] + J[1][1] * J[1][1] + J[1][2] * J[1][2];

      /* Exact Yoshikawa manipulability index sqrt(det(J J^T)) */
      const detClean = Math.max(0, m11 * m22 - m12 * m12);
      lastWIdx = Math.sqrt(detClean);

      const d11 = m11 + lambda * lambda, d22 = m22 + lambda * lambda;
      const detD = d11 * d22 - m12 * m12;
      const inv11 = d22 / detD, inv12 = -m12 / detD, inv22 = d11 / detD;

      /* Damped pseudoinverse weights y = (JJ^T + lambda^2 I)^-1 e */
      const y0 = inv11 * ex + inv12 * ey;
      const y1 = inv12 * ex + inv22 * ey;
      const dThTask = [
        J[0][0] * y0 + J[1][0] * y1,
        J[0][1] * y0 + J[1][1] * y1,
        J[0][2] * y0 + J[1][2] * y1,
      ];

      /* Secondary null-space gradient H: elbow pose preference + smooth obstacle repulsion */
      const desiredTh1 = elbowSign * 1.15;
      const gradH = [0, (desiredTh1 - th[1]) * 0.55, -th[2] * 0.35];

      /* Obstacle clearance measured cleanly at elbow p1 & wrist p2 */
      const d1 = Math.hypot(p1[0] - obsPos.x, p1[1] - obsPos.y) - obsPos.r;
      const d2 = Math.hypot(p2[0] - obsPos.x, p2[1] - obsPos.y) - obsPos.r;
      lastClearance = Math.min(d1, d2);
      if (obsOn && lastClearance < 0.22) {
        const push = (0.22 - lastClearance) * 3.8;
        const j0 = Math.sign((p1[0] - obsPos.x) * (-p1[1]) + (p1[1] - obsPos.y) * p1[0]) || elbowSign;
        gradH[0] += j0 * push * 0.85;
        gradH[1] -= j0 * push * 0.55;
      }

      /* Compute null-space projection (I - J^dagger J) gradH */
      const jg0 = J[0][0] * gradH[0] + J[0][1] * gradH[1] + J[0][2] * gradH[2];
      const jg1 = J[1][0] * gradH[0] + J[1][1] * gradH[1] + J[1][2] * gradH[2];
      const py0 = inv11 * jg0 + inv12 * jg1;
      const py1 = inv12 * jg0 + inv22 * jg1;
      const dNull = [0, 1, 2].map(i => gradH[i] - (J[0][i] * py0 + J[1][i] * py1));

      const maxJointStep = (4.8 * speedMul) * dt;
      for (let i = 0; i < 3; i++) {
        const raw = (dThTask[i] * 8.5 + dNull[i] * 1.6) * dt * (1.2 + speedMul);
        th[i] += clamp(raw, -maxJointStep, maxJointStep);
      }
      th[1] = clamp(th[1], -2.55, 2.55);
      th[2] = clamp(th[2], -2.4, 2.4);
      return { m11, m12, m22, err: Math.hypot(ex, ey) };
    }

    /* Closed-form 2x2 symmetric eigensystem for Yoshikawa Velocity Ellipsoid */
    function ellipsoidAxes(m11, m12, m22) {
      const tr = m11 + m22;
      const disc = Math.sqrt(Math.max(0, (m11 - m22) * (m11 - m22) + 4 * m12 * m12));
      const l1 = Math.max(0.001, (tr + disc) * 0.5);
      const l2 = Math.max(0.001, (tr - disc) * 0.5);
      const ang = 0.5 * Math.atan2(2 * m12, m11 - m22);
      return { r1: Math.sqrt(l1), r2: Math.sqrt(l2), ang };
    }

    function updateReadout(mInfo) {
      if (!outEl) return;
      const deg = a => `${Math.round((a * 180) / Math.PI)}°`;
      const clrStr = obsOn ? ` · Clear ${(lastClearance * 100).toFixed(0)} cm` : '';
      outEl.textContent = `θ = (${deg(th[0])}, ${deg(th[1])}, ${deg(th[2])}) · Yoshikawa w = ${lastWIdx.toFixed(2)}${clrStr} · ||e|| = ${(mInfo.err * 100).toFixed(1)} cm`;
    }

    return {
      init(root, canvas, api) {
        obsBtn = $('[data-obstacle]', root);
        vecBtn = $('[data-robovec]', root);
        gripBtn = $('[data-grip]', root);
        spIn = $('[data-robospeed]', root);
        outEl = $('[data-out]', root);

        choice(root, 'data-robomode', 'track', m => {
          mode = m;
          pickPhase = 0;
          userHover = false;
          api.drawNow();
        });

        obsBtn?.addEventListener('click', () => {
          obsOn = !obsOn;
          obsBtn.setAttribute('aria-pressed', String(obsOn));
          obsBtn.textContent = obsOn ? 'Obstacle on' : 'Obstacle off';
          api.drawNow();
        });

        vecBtn?.addEventListener('click', () => {
          ellipOn = !ellipOn;
          vecBtn.setAttribute('aria-pressed', String(ellipOn));
          vecBtn.textContent = ellipOn ? 'Ellipsoid on' : 'Ellipsoid off';
          api.drawNow();
        });

        $('[data-elbow]', root)?.addEventListener('click', () => {
          elbowSign = -elbowSign;
          th[1] = -th[1];
          api.drawNow();
        });

        gripBtn?.addEventListener('click', () => {
          gripClosed = !gripClosed;
          gripBtn.setAttribute('aria-pressed', String(gripClosed));
          gripBtn.textContent = gripClosed ? 'Open gripper' : 'Close gripper';
          api.drawNow();
        });

        spIn?.addEventListener('input', () => { speedMul = +spIn.value / 100; });

        let dragObs = false;
        const normPointer = e => {
          const rect = canvas.getBoundingClientRect();
          const reachPx = Math.min(rect.width * 0.44, rect.height * 0.72);
          const bx = rect.width * 0.34, by = rect.height * 0.82;
          return [(e.clientX - rect.left - bx) / reachPx, (by - (e.clientY - rect.top)) / reachPx];
        };
        canvas.addEventListener('pointerdown', e => {
          const [nx, ny] = normPointer(e);
          if (obsOn && Math.hypot(nx - obsPos.x, ny - obsPos.y) <= obsPos.r * 1.45) {
            dragObs = true;
            canvas.setPointerCapture?.(e.pointerId);
            return;
          }
          if (mode === 'track') {
            cursorTarget = [nx, ny];
            userHover = true;
            api.drawNow();
          }
        });
        canvas.addEventListener('pointermove', e => {
          const [nx, ny] = normPointer(e);
          if (dragObs) {
            obsPos.x = clamp(nx, -0.75, 0.92);
            obsPos.y = clamp(ny, 0.04, 0.92);
            api.drawNow();
            return;
          }
          if (mode === 'track') {
            cursorTarget = [nx, ny];
            userHover = true;
            api.drawNow();
          }
        });
        const stopDrag = () => { dragObs = false; };
        canvas.addEventListener('pointerup', stopDrag);
        canvas.addEventListener('pointercancel', stopDrag);
        canvas.addEventListener('pointerleave', () => { if (!dragObs) userHover = false; });

        for (let i = 0; i < 30; i++) stepIK(0.56, 0.42, 0.016);
        updateReadout({ err: 0.01 });
      },

      frame(ctx, W, H, now, dt, fx) {
        const t = now * 0.001;
        paintBackdrop(ctx, W, H, MINT, 0.6);

        const reachPx = Math.min(W * 0.44, H * 0.72);
        const bx = W * 0.34, by = H * 0.82;
        const toScreen = (ux, uy) => [bx + ux * reachPx, by - uy * reachPx];

        /* Determine target in y-up normalized coordinates */
        let tx = 0.56, ty = 0.44;
        if (mode === 'track') {
          if (userHover && cursorTarget) {
            [tx, ty] = cursorTarget;
          } else {
            tx = 0.46 + 0.24 * Math.cos(t * 0.95 * speedMul);
            ty = 0.42 + 0.22 * Math.sin(t * 1.45 * speedMul);
          }
        } else {
          /* Pick & Place automated cycle between left & right pedestals */
          const dockA = [-0.26, 0.22], dockB = [0.68, 0.22];
          const from = blockSlot === 0 ? dockA : dockB;
          const to = blockSlot === 0 ? dockB : dockA;
          if (!reduce.matches) pickPhase += dt * 0.85 * speedMul;
          if (pickPhase >= 4) { pickPhase -= 4; blockSlot = 1 - blockSlot; blockHolding = false; }
          if (pickPhase < 1) { tx = from[0]; ty = from[1] + 0.16 * (1 - pickPhase); blockHolding = false; gripClosed = false; }
          else if (pickPhase < 2) { const u = pickPhase - 1; tx = lerp(from[0], to[0], ease(u)); ty = lerp(from[1], to[1], u) + Math.sin(u * Math.PI) * 0.36; blockHolding = true; gripClosed = true; }
          else if (pickPhase < 3) { tx = to[0]; ty = to[1]; blockHolding = true; gripClosed = pickPhase < 2.65; }
          else { tx = to[0]; ty = to[1] + (pickPhase - 3) * 0.22; blockHolding = false; gripClosed = false; }
        }

        const mInfo = reduce.matches ? stepIK(tx, ty, 0.001) : stepIK(tx, ty, dt);
        updateReadout(mInfo);

        /* Concentric workspace boundary & table deck */
        ctx.save();
        ctx.strokeStyle = 'rgba(136,230,209,0.12)';
        ctx.setLineDash([4, 6]);
        ctx.beginPath(); ctx.arc(bx, by, reachPx * 0.98, Math.PI, TAU); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,243,223,0.06)';
        ctx.fillRect(18, by + 6, W - 36, H - by - 22);
        ctx.strokeStyle = 'rgba(255,243,223,0.22)';
        ctx.beginPath(); ctx.moveTo(18, by + 6); ctx.lineTo(W - 18, by + 6); ctx.stroke();
        ctx.restore();

        /* Obstacle halo & live nearest-link clearance vector */
        const [L1, L2, L3] = L_FRAC;
        const { p1, p2, p3, a } = fk(th, L1, L2, L3);
        const [sx1, sy1] = toScreen(p1[0], p1[1]);
        const [sx2, sy2] = toScreen(p2[0], p2[1]);
        const [sx3, sy3] = toScreen(p3[0], p3[1]);
        const [ox, oy] = toScreen(obsPos.x, obsPos.y);
        const obsR = obsPos.r * reachPx;

        if (obsOn) {
          glowDot(ctx, ox, oy, obsR * 1.65, CORAL, 0.26, false, fx);
          ctx.save();
          ctx.fillStyle = 'rgba(255,110,110,0.22)';
          ctx.strokeStyle = CORAL;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(ox, oy, obsR, 0, TAU); ctx.fill(); ctx.stroke();

          /* Highlight closest joint clearance */
          const d1 = Math.hypot(p1[0] - obsPos.x, p1[1] - obsPos.y);
          const d2 = Math.hypot(p2[0] - obsPos.x, p2[1] - obsPos.y);
          const near = d1 < d2 ? [sx1, sy1] : [sx2, sy2];
          ctx.strokeStyle = lastClearance < 0.08 ? CORAL : lastClearance < 0.16 ? AMBER : MINT;
          ctx.setLineDash([3, 3]);
          ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(near[0], near[1]); ctx.stroke();
          ctx.restore();
        }

        /* Pick & Place cube + dock */
        if (mode === 'pick') {
          const blockP = blockHolding ? p3 : (blockSlot === 0 ? [-0.26, 0.22] : [0.68, 0.22]);
          const [blx, bly] = toScreen(blockP[0], blockP[1]);
          ctx.save();
          ctx.fillStyle = rgbaStr(GOLD, 0.85);
          ctx.fillRect(blx - 10, bly - 10, 20, 20);
          ctx.strokeStyle = CREAM; ctx.lineWidth = 1.5; ctx.strokeRect(blx - 10, bly - 10, 20, 20);
          ctx.restore();
        }

        /* Target reticle */
        const [stx, sty] = toScreen(tx, ty);
        glowDot(ctx, stx, sty, 14, GOLD, 0.62, false, fx);
        ctx.save();
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(stx, sty, 7.5, 0, TAU); ctx.stroke();
        ctx.restore();

        /* Industrial Chamfered Brushed Titanium Links */
        const drawLink = (x1, y1, x2, y2, w, accent) => {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(20, 24, 38, 0.92)';
          ctx.lineWidth = w + 4;
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
          ctx.strokeStyle = accent;
          ctx.lineWidth = w;
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
          ctx.restore();
        };

        drawLink(bx, by, sx1, sy1, 13, '#7FA2C8');
        drawLink(sx1, sy1, sx2, sy2, 10.5, '#89C8C4');
        drawLink(sx2, sy2, sx3, sy3, 8, MINT);

        /* Servo Joint Hubs & Encoder Arcs */
        [[bx, by, 12, GOLD], [sx1, sy1, 9.5, CREAM], [sx2, sy2, 7.5, CREAM]].forEach(([jx, jy, jr, jc]) => {
          glowDot(ctx, jx, jy, jr * 1.4, jc, 0.55, true, fx);
          ctx.fillStyle = '#0D101B';
          ctx.strokeStyle = jc;
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(jx, jy, jr, 0, TAU); ctx.fill(); ctx.stroke();
        });

        /* Articulated Parallel Gripper Jaws at TCP */
        const gap = gripClosed ? 4 : 11;
        const gxDir = Math.cos(a[2]), gyDir = -Math.sin(a[2]);
        const nxDir = -gyDir, nyDir = gxDir;
        ctx.save();
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (const s of [-1, 1]) {
          const jx = sx3 + nxDir * gap * s, jy = sy3 + nyDir * gap * s;
          ctx.beginPath();
          ctx.moveTo(sx3, sy3);
          ctx.lineTo(jx + gxDir * 6, jy + gyDir * 6);
          ctx.lineTo(jx + gxDir * 17, jy + gyDir * 17);
          ctx.stroke();
        }
        ctx.restore();

        /* Live Yoshikawa Velocity Manipulability Ellipsoid at End-Effector */
        if (ellipOn) {
          const { r1, r2, ang } = ellipsoidAxes(mInfo.m11, mInfo.m12, mInfo.m22);
          const sc = reachPx * 0.24;
          ctx.save();
          ctx.translate(sx3, sy3);
          ctx.rotate(-ang); // Invert screen Y angle
          ctx.fillStyle = 'rgba(136,230,209,0.14)';
          ctx.strokeStyle = rgbaStr(MINT, 0.72);
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.ellipse(0, 0, r1 * sc, r2 * sc, 0, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = rgbaStr(GOLD, 0.55);
          ctx.beginPath();
          ctx.moveTo(-r1 * sc, 0); ctx.lineTo(r1 * sc, 0);
          ctx.moveTo(0, -r2 * sc); ctx.lineTo(0, r2 * sc);
          ctx.stroke();
          ctx.restore();
        }

        drawBadge(ctx, 14, 14, mode === 'track' ? 'Move cursor inside reach · DLS Null-Space IK' : 'Automated Pick & Place', MINT);
        fx.compositeBloom(0.52);
      },
    };
  })();

  /* ============================================================================
     PRESENTATION: Kinetic Words, Scroll Reveals, Nav Scrollspy & Mount Wiring
     ============================================================================ */
  const titleEl = $('.sci .dp-head h1');
  if (titleEl && !reduce.matches && !titleEl.querySelector('.sci-word')) {
    let idx = 0;
    const nodes = Array.from(titleEl.childNodes);
    const frag = document.createDocumentFragment();
    nodes.forEach(node => {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach(part => {
          if (part.trim()) {
            const s = document.createElement('span');
            s.className = 'sci-word';
            s.style.setProperty('--wi', idx++);
            s.textContent = part;
            frag.appendChild(s);
          } else {
            frag.appendChild(document.createTextNode(part));
          }
        });
      } else {
        if (node.nodeType === 1) {
          node.classList.add('sci-word');
          node.style.setProperty('--wi', idx++);
        }
        frag.appendChild(node);
      }
    });
    titleEl.textContent = '';
    titleEl.appendChild(frag);
    requestAnimationFrame(() => titleEl.classList.add('sci-title-in'));
  }

  if (!reduce.matches) {
    $$('.sci-world').forEach(worldEl => {
      ['.sci-head', '.sci-stage', '.sci-controls', '.sci-out', '.sci-explain'].forEach((sel, idx) => {
        const node = $(sel, worldEl);
        if (node) {
          node.classList.add('sci-rv');
          node.style.setProperty('--d', `${idx * 45}ms`);
        }
      });
    });

    const rvEls = $$('.sci-rv');
    if (rvEls.length) {
      const revealNode = node => {
        node.classList.add('in');
        if (rvIo) rvIo.unobserve(node);
      };
      const rvIo = new IntersectionObserver(es => {
        es.forEach(e => { if (e.isIntersecting) revealNode(e.target); });
      }, { rootMargin: '160px 0px 220px 0px', threshold: 0.01 });
      rvEls.forEach(el => rvIo.observe(el));

      // Failsafe: if the user jumps straight down (anchor/scrollbar drag), never leave visible or passed sections hidden
      const sweepVisibleRv = () => {
        const h = innerHeight || 800;
        const atBottom = scrollY + h >= document.documentElement.scrollHeight - 40;
        rvEls.forEach(el => {
          if (el.classList.contains('in')) return;
          const top = el.getBoundingClientRect().top;
          if (atBottom || top < h + 180) revealNode(el);
        });
      };
      let rvScrollRaf = 0;
      const onRvScroll = () => {
        if (rvScrollRaf) return;
        rvScrollRaf = requestAnimationFrame(() => { rvScrollRaf = 0; sweepVisibleRv(); });
      };
      on(window, 'scroll', onRvScroll, { passive: true });
      requestAnimationFrame(sweepVisibleRv);
      cleanups.push(() => rvIo.disconnect());
    }
  }

  const sciNavDock = $('#sciNavDock');
  const sciNav = $('.sci-nav');
  const navLinks = $$('.sci-nav a');
  if (navLinks.length && sciNav) {
    const prevBtn = $('.sci-nav-prev', sciNavDock);
    const nextBtn = $('.sci-nav-next', sciNavDock);
    const updateDockArrows = () => {
      if (!sciNavDock) return;
      const maxScroll = sciNav.scrollWidth - sciNav.clientWidth;
      const canL = sciNav.scrollLeft > 6;
      const canR = maxScroll > 6 && sciNav.scrollLeft < maxScroll - 6;
      sciNavDock.classList.toggle('can-left', canL);
      sciNavDock.classList.toggle('can-right', canR);
      if (prevBtn) {
        prevBtn.setAttribute('aria-hidden', String(!canL));
        prevBtn.tabIndex = canL ? 0 : -1;
      }
      if (nextBtn) {
        nextBtn.setAttribute('aria-hidden', String(!canR));
        nextBtn.tabIndex = canR ? 0 : -1;
      }
    };
    const centerNavPill = link => {
      if (!link) return;
      const maxScroll = sciNav.scrollWidth - sciNav.clientWidth;
      if (maxScroll <= 6) return;
      const raw = link.offsetLeft - (sciNav.clientWidth - link.offsetWidth) / 2;
      const clamped = raw <= 36 ? 0 : raw >= maxScroll - 36 ? maxScroll : Math.round(raw);
      if (Math.abs(sciNav.scrollLeft - clamped) > 4) {
        sciNav.scrollTo({ left: clamped, behavior: reduce.matches ? 'auto' : 'smooth' });
      }
    };
    const setActiveNav = (id, syncScroll = true) => {
      const activeLink = linkById.get(id);
      if (!activeLink) return;
      navLinks.forEach(a => {
        const match = a === activeLink;
        a.classList.toggle('on', match);
        a.setAttribute('aria-current', match ? 'true' : 'false');
      });
      if (syncScroll) centerNavPill(activeLink);
    };

    const linkById = new Map(navLinks.map(a => [a.getAttribute('href').slice(1), a]));
    const worldEls = $$('.sci-world');
    const spyIo = new IntersectionObserver(es => {
      es.forEach(e => {
        if (e.isIntersecting) setActiveNav(e.target.id, true);
      });
    }, { rootMargin: '-28% 0px -54% 0px' });
    worldEls.forEach(w => spyIo.observe(w));

    // When scrolled right down to the bottom, ensure the final world (Robotics) marks active and slides into view
    let bottomSpyRaf = 0;
    on(window, 'scroll', () => {
      if (bottomSpyRaf) return;
      bottomSpyRaf = requestAnimationFrame(() => {
        bottomSpyRaf = 0;
        const maxY = document.documentElement.scrollHeight - innerHeight;
        if (maxY > 0 && scrollY >= maxY - 48 && worldEls.length) {
          setActiveNav(worldEls[worldEls.length - 1].id, true);
        }
      });
    }, { passive: true });

    navLinks.forEach(a => on(a, 'click', () => {
      const targetId = a.getAttribute('href').slice(1);
      worldBooters.get(targetId)?.();
      setActiveNav(targetId, true);
    }));
    on(window, 'hashchange', () => {
      const targetId = decodeURIComponent(location.hash.slice(1));
      if (targetId) worldBooters.get(targetId)?.();
    });
    if (prevBtn) on(prevBtn, 'click', () => {
      const target = sciNav.scrollLeft - Math.round(sciNav.clientWidth * 0.65);
      sciNav.scrollTo({ left: target <= 40 ? 0 : target, behavior: reduce.matches ? 'auto' : 'smooth' });
    });
    if (nextBtn) on(nextBtn, 'click', () => {
      const maxScroll = sciNav.scrollWidth - sciNav.clientWidth;
      const target = sciNav.scrollLeft + Math.round(sciNav.clientWidth * 0.65);
      sciNav.scrollTo({ left: target >= maxScroll - 40 ? maxScroll : target, behavior: reduce.matches ? 'auto' : 'smooth' });
    });
    on(sciNav, 'scroll', updateDockArrows, { passive: true });
    on(sciNav, 'wheel', e => {
      if (sciNav.scrollWidth <= sciNav.clientWidth + 4) return;
      const absX = Math.abs(e.deltaX), absY = Math.abs(e.deltaY);
      if (absY > absX && absY > 0) {
        // Only take the wheel while the dock can still move that way; at either end, hand it back to the
        // page, or a pointer resting on the dock would freeze the page's scrolling
        const maxLeft = sciNav.scrollWidth - sciNav.clientWidth;
        const canMove = e.deltaY > 0 ? sciNav.scrollLeft < maxLeft - 1 : sciNav.scrollLeft > 1;
        if (!canMove) return;
        e.preventDefault();
        sciNav.scrollLeft += e.deltaY;
      }
    }, { passive: false });
    on(window, 'resize', updateDockArrows, { passive: true });
    requestAnimationFrame(updateDockArrows);
    cleanups.push(() => spyIo.disconnect());
  }

  /* Mount all 12 simulations cleanly */
  const worlds = { intro, physics, chemistry, maths, geometry, biology, quantum, astronomy, cs, earth, engineering, robotics };
  $$('[data-world]').forEach(root => {
    const w = worlds[root.dataset.world];
    if (w) mount(root, w);
  });

  on(window, 'pagehide', () => {
    while (cleanups.length) {
      try { cleanups.pop()(); } catch (_) {}
    }
  });
})();

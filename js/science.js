/* "The Infinite Science Universe" (creations/science.html): a powers-of-ten opening and eleven interactive worlds,
   each a real simulation drawn on Canvas 2D (no libraries, like the rest of the site).
   Every world runs only while it is on screen (unless paused by the visitor); under reduced motion each draws
   a still frame and redraws only when a control changes. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)').matches;
  const TAU = Math.PI * 2;
  const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* ---------- a tiny runner: size the canvas, run only while visible & unpaused ---------- */
  function mount(root, world) {
    const canvas = root.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const st = { W: 1, H: 1, dpr: 1, running: false, raf: 0, last: 0, visible: false, paused: false };
    const draw = (now, dt) => world.frame(ctx, st.W, st.H, now, dt);
    world.redraw = () => { if (!st.running) draw(performance.now(), 0); };
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      st.dpr = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2);
      st.W = Math.max(1, Math.round(r.width)); st.H = Math.max(1, Math.round(r.height));
      canvas.width = Math.round(st.W * st.dpr); canvas.height = Math.round(st.H * st.dpr);
      ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
      if (world.resize) world.resize(st.W, st.H, st.dpr);
      world.redraw();
    };
    const loop = now => { const dt = st.last ? Math.min(now - st.last, 50) : 16.7; st.last = now; draw(now, dt); st.raf = requestAnimationFrame(loop); };
    const sync = () => {
      const go = st.visible && !document.hidden && !reduce.matches && !st.paused;
      if (go && !st.running) { st.running = true; st.last = 0; st.raf = requestAnimationFrame(loop); }
      else if (!go && st.running) { st.running = false; cancelAnimationFrame(st.raf); }
    };
    world.setPaused = flag => {
      st.paused = Boolean(flag);
      sync();
      if (st.paused) world.redraw();
    };
    world.isPaused = () => st.paused;
    const pauseBtn = $('[data-pause]', root);
    if (pauseBtn) {
      pauseBtn.addEventListener('click', () => {
        const next = !st.paused;
        pauseBtn.setAttribute('aria-pressed', String(next));
        pauseBtn.textContent = next ? 'Resume' : 'Pause';
        world.setPaused(next);
      });
    }
    if (world.init) world.init(root, canvas);
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([e]) => { st.visible = e.isIntersecting; sync(); }, { rootMargin: '80px 0px' }).observe(canvas);
    document.addEventListener('visibilitychange', sync);
    reduce.addEventListener('change', () => { sync(); world.redraw(); });
  }

  // drag to rotate (pointer), shared by the 3D worlds
  function dragRotate(canvas, state) {
    let down = null;
    canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, ry: state.ry, rx: state.rx }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (!down) return;
      state.ry = down.ry + (e.clientX - down.x) * 0.01;
      state.rx = clamp(down.rx + (e.clientY - down.y) * 0.01, -1.4, 1.4);
      state.dragged = performance.now();
      if (state.redraw) state.redraw();
    });
    const up = () => { down = null; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }

  // segmented buttons: one pressed at a time
  function choice(root, name, onPick) {
    const btns = $$(`[data-${name}]`, root);
    btns.forEach(b => b.addEventListener('click', () => {
      btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      onPick(b.dataset[name]);
    }));
  }

  const glowDot = (ctx, x, y, r, color, a = 1) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(0.35, `rgba(${color},${a * 0.45})`); g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  };
  const GOLD = '244,201,139', CREAM = '255,241,226', PERI = '146,160,255', LAV = '196,166,255', PEACH = '255,176,150', AMBER = '224,174,110', MINT = '136,230,209';

  /* ============ OPENING: powers of ten, from a proton to a galaxy ============ */
  const intro = {
    scenes: [
      { z: -15, name: 'A proton', draw: 'proton' },
      { z: -10, name: 'An atom', draw: 'atom' },
      { z: -8, name: 'A strand of DNA', draw: 'dna' },
      { z: -5, name: 'A living cell', draw: 'cell' },
      { z: 7, name: 'Earth', draw: 'earth' },
      { z: 12.7, name: 'Our solar system', draw: 'solar' },
      { z: 21, name: 'A galaxy', draw: 'galaxy' }
    ],
    init(root) {
      this.label = $('[data-scale]', root); this.scene = $('[data-scene]', root);
      this.pills = $$('[data-scale-idx]', root);
      this.playBtn = $('[data-intro-play]', root);
      this.offset = 5200; // start on "An atom" (matches initial caption)
      this.clock = 5200;
      this.lastMarked = -1;
      this.stars = Array.from({ length: coarse ? 700 : 1400 }, () => { const arm = Math.floor(rnd(2)), r = Math.pow(Math.random(), 0.7); return { arm, r, a: arm * Math.PI + r * 5.2 + rnd(-0.35, 0.35) * (1.2 - r), s: rnd(0.4, 1.4), c: Math.random() < 0.3 ? GOLD : Math.random() < 0.5 ? PERI : CREAM }; });
      this.organelles = Array.from({ length: 14 }, () => ({ a: rnd(TAU), r: rnd(0.45, 0.85), w: rnd(0.06, 0.12), rot: rnd(TAU) }));
      const per = 5200;
      if (this.playBtn) {
        this.playBtn.addEventListener('click', () => {
          const next = !this.isPaused();
          this.playBtn.setAttribute('aria-pressed', String(next));
          this.playBtn.textContent = next ? 'Play' : 'Pause';
          if (!next) this.offset = this.clock - performance.now();
          this.setPaused(next);
        });
      }
      this.pills.forEach(b => b.addEventListener('click', () => {
        const idx = +b.dataset.scaleIdx;
        this.offset = idx * per - performance.now();
        this.clock = idx * per;
        this.redraw();
      }));
    },
    markScale(idx) {
      if (this.lastMarked === idx) return;
      this.lastMarked = idx;
      this.pills.forEach(p => p.setAttribute('aria-pressed', String(+p.dataset.scaleIdx === idx)));
    },
    frame(ctx, W, H, now) {
      ctx.fillStyle = '#07070f'; ctx.fillRect(0, 0, W, H);
      const HOLD = 2800, MOVE = 2400, per = HOLD + MOVE, sc = this.scenes, n = sc.length;
      if (!this.isPaused()) this.clock = now + this.offset;
      let i, u, drift;
      if (reduce.matches) { i = Math.floor(((this.clock % (n * per)) + n * per) % (n * per) / per); u = 0; drift = 0; }
      else {
        const raw = ((this.clock % (n * per)) + n * per) % (n * per);
        i = Math.floor(raw / per);
        const k = raw - i * per;
        u = this.isPaused() ? 0 : k < HOLD ? 0 : ease((k - HOLD) / MOVE);
        drift = Math.min(1, k / HOLD);
      }
      const j = (i + 1) % n, from = sc[i].z, to = j ? sc[j].z : sc[0].z;
      const cx = W / 2, cy = H * 0.5, S = Math.min(W, H) * 0.34;
      ctx.globalCompositeOperation = 'lighter';
      this[sc[i].draw](ctx, cx, cy, S * (1 - 0.08 * drift) * Math.pow(10, -u * 1.3), 1 - u, now);
      if (u > 0) this[sc[j].draw](ctx, cx, cy, S * Math.pow(10, (1 - u) * 1.3), u, now);
      ctx.globalCompositeOperation = 'source-over';
      const z = j ? from + (to - from) * u : from;
      const activeIdx = u < 0.5 ? i : j;
      const name = sc[activeIdx].name;
      const exp = Math.round(j ? z : (u < 0.5 ? from : to));
      if (this.label) this.label.innerHTML = `10<sup>${exp < 0 ? '−' + Math.abs(exp) : exp}</sup> m`;
      if (this.scene && this.scene.textContent !== name) this.scene.textContent = name;
      this.markScale(activeIdx);
    },
    proton(ctx, cx, cy, s, a, now) {
      glowDot(ctx, cx, cy, s * 0.92, PERI, 0.18 * a);
      const quarks = [];
      for (let k = 0; k < 3; k++) {
        const ang = k * TAU / 3 + now * 0.0012;
        const r = s * (0.34 + 0.06 * Math.sin(now * 0.003 + k));
        quarks.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, k === 0 ? GOLD : k === 1 ? PEACH : PERI]);
      }
      ctx.strokeStyle = `rgba(${CREAM},${0.32 * a})`; ctx.lineWidth = Math.max(1, s * 0.025);
      for (let k = 0; k < 3; k++) {
        const [x0, y0] = quarks[k], [x1, y1] = quarks[(k + 1) % 3];
        ctx.beginPath(); ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(cx + Math.sin(now * 0.004 + k) * s * 0.14, cy + Math.cos(now * 0.004 + k) * s * 0.14, x1, y1);
        ctx.stroke();
      }
      quarks.forEach(([x, y, c]) => { glowDot(ctx, x, y, s * 0.28, c, 0.95 * a); glowDot(ctx, x, y, s * 0.08, CREAM, a); });
    },
    atom(ctx, cx, cy, s, a, now) {
      const nuc = [[0, 0, GOLD], [0.07, 0.04, PERI], [-0.06, 0.05, GOLD], [0.02, -0.07, PERI], [-0.04, -0.04, GOLD], [0.06, -0.03, PERI]];
      nuc.forEach(([x, y, c]) => glowDot(ctx, cx + x * s, cy + y * s, s * 0.11, c, a * 0.9));
      for (let k = 0; k < 3; k++) {
        const rot = k * Math.PI / 3 + now * 0.00008;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
        ctx.strokeStyle = `rgba(${PERI},${0.35 * a})`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.34, 0, 0, TAU); ctx.stroke();
        const e = now * 0.0016 * (k + 1) * 0.6 + k * 2;
        glowDot(ctx, Math.cos(e) * s, Math.sin(e) * s * 0.34, s * 0.07, CREAM, a);
        ctx.restore();
      }
    },
    dna(ctx, cx, cy, s, a, now) {
      const span = s * 1.45, R = s * 0.28, spin = now * 0.0014;
      for (let k = -10; k <= 10; k++) {
        const x = cx + (k / 10) * span, th = k * 0.52 + spin;
        const y1 = cy + Math.sin(th) * R, y2 = cy + Math.sin(th + 2.6) * R;
        ctx.strokeStyle = `rgba(${CREAM},${0.35 * a})`; ctx.lineWidth = Math.max(1, s * 0.02);
        ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2); ctx.stroke();
        glowDot(ctx, x, y1, s * 0.07, GOLD, a * 0.95);
        glowDot(ctx, x, y2, s * 0.07, PERI, a * 0.95);
      }
    },
    cell(ctx, cx, cy, s, a, now) {
      const wob = t => 1 + 0.03 * Math.sin(t * 5 + now * 0.0012);
      ctx.strokeStyle = `rgba(${PEACH},${0.7 * a})`; ctx.lineWidth = Math.max(1, s * 0.025);
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) { const t = i / 80 * TAU, r = s * wob(t); i ? ctx.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r * 0.86) : ctx.moveTo(cx + r, cy); }
      ctx.stroke();
      ctx.fillStyle = `rgba(${PEACH},${0.07 * a})`; ctx.fill();
      glowDot(ctx, cx - s * 0.12, cy - s * 0.05, s * 0.36, LAV, 0.55 * a);
      this.organelles.forEach(o => {
        const x = cx + Math.cos(o.a + now * 0.00005) * o.r * s * 0.8, y = cy + Math.sin(o.a + now * 0.00005) * o.r * s * 0.68;
        ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot); ctx.strokeStyle = `rgba(${GOLD},${0.6 * a})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(0, 0, o.w * s, o.w * s * 0.45, 0, 0, TAU); ctx.stroke(); ctx.restore();
      });
    },
    earth(ctx, cx, cy, s, a) {
      const g = ctx.createRadialGradient(cx - s * 0.35, cy - s * 0.35, s * 0.1, cx, cy, s);
      g.addColorStop(0, `rgba(170,200,255,${a})`); g.addColorStop(0.55, `rgba(70,110,210,${a})`); g.addColorStop(1, `rgba(20,30,80,${a})`);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, s, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(${CREAM},${0.35 * a})`; ctx.lineWidth = Math.max(1, s * 0.04);
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(cx, cy, s * (0.5 + k * 0.15), -2.4 + k, -1.4 + k * 0.8); ctx.stroke(); }
      glowDot(ctx, cx, cy, s * 1.25, PERI, 0.25 * a);
    },
    solar(ctx, cx, cy, s, a, now) {
      glowDot(ctx, cx, cy, s * 0.22, GOLD, a);
      [0.32, 0.5, 0.7, 0.95].forEach((r, k) => {
        ctx.strokeStyle = `rgba(${CREAM},${0.16 * a})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(cx, cy, r * s, r * s * 0.42, 0, 0, TAU); ctx.stroke();
        const p = now * 0.0009 / Math.pow(r, 1.5) + k;
        glowDot(ctx, cx + Math.cos(p) * r * s, cy + Math.sin(p) * r * s * 0.42, s * 0.05, k % 2 ? PERI : PEACH, a);
      });
    },
    galaxy(ctx, cx, cy, s, a, now) {
      const rot = now * 0.00004;
      glowDot(ctx, cx, cy, s * 0.3, GOLD, 0.6 * a);
      for (const st of this.stars) {
        const ang = st.a + rot, r = st.r * s;
        const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r * 0.55;
        ctx.fillStyle = `rgba(${st.c},${0.75 * a})`;
        ctx.fillRect(x, y, st.s, st.s);
      }
    }
  };

  /* ============ 01 PHYSICS: gravity, orbits and Kepler's laws ============ */
  const physics = {
    init(root, canvas) {
      this.root = root; this.speed = 0.85; this.mass = 1; this.showVec = true;
      this.out = $('[data-out]', root);
      const speedInput = $('[data-speed]', root), massInput = $('[data-mass]', root);
      speedInput.addEventListener('input', e => { this.speed = e.target.value / 100; this.launch(); });
      massInput.addEventListener('input', e => { this.mass = e.target.value / 100; this.launch(); });
      const vecBtn = $('[data-vectors]', root);
      vecBtn.addEventListener('click', () => {
        this.showVec = !this.showVec;
        vecBtn.setAttribute('aria-pressed', String(this.showVec));
        vecBtn.textContent = this.showVec ? 'Vectors on' : 'Vectors off';
        this.redraw();
      });
      $$('[data-orbit]', root).forEach(b => b.addEventListener('click', () => {
        const map = { circle: 1.0, ellipse: 0.78, comet: 1.26, escape: 1.44 };
        this.speed = map[b.dataset.orbit] || 0.85;
        speedInput.value = String(Math.round(this.speed * 100));
        this.launch();
      }));
      $('[data-relaunch]', root).addEventListener('click', () => this.launch());
      // drag to sling from any point, or tap to relaunch
      this.dragAim = null;
      canvas.addEventListener('pointerdown', e => {
        const r = canvas.getBoundingClientRect(), W = r.width, H = r.height, sc = Math.min(W, H) * 0.3;
        const x = (e.clientX - r.left - W / 2) / sc, y = -(e.clientY - r.top - H / 2) / sc;
        this.dragAim = { start: [x, y], cur: [x, y], px: e.clientX, py: e.clientY };
        canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener('pointermove', e => {
        if (!this.dragAim) return;
        const r = canvas.getBoundingClientRect(), W = r.width, H = r.height, sc = Math.min(W, H) * 0.3;
        this.dragAim.cur = [(e.clientX - r.left - W / 2) / sc, -(e.clientY - r.top - H / 2) / sc];
        this.redraw();
      });
      const finishAim = e => {
        if (!this.dragAim) return;
        const dist = Math.hypot(e.clientX - this.dragAim.px, e.clientY - this.dragAim.py);
        if (dist > 14) {
          const p0 = this.dragAim.start, cur = this.dragAim.cur;
          const rMag = Math.max(0.25, Math.hypot(...p0));
          const p = [p0[0] * (rMag / Math.max(0.01, Math.hypot(...p0))), p0[1] * (rMag / Math.max(0.01, Math.hypot(...p0)))];
          const v = [(cur[0] - p0[0]) * 1.4, (cur[1] - p0[1]) * 1.4];
          this.launch(p, v);
        } else {
          this.launch();
        }
        this.dragAim = null;
      };
      canvas.addEventListener('pointerup', finishAim);
      canvas.addEventListener('pointercancel', () => { this.dragAim = null; });
      this.launch();
    },
    launch(customP, customV) {
      if (customP && customV) {
        this.p = customP; this.v = customV;
      } else {
        const r0 = 1, vc = Math.sqrt(this.mass / r0);
        this.p = [r0, 0]; this.v = [0, this.speed * vc];
      }
      this.trail = []; this.gone = 0;
      this.report(); if (this.redraw) this.redraw();
    },
    acc(p) { const r2 = p[0] * p[0] + p[1] * p[1], r = Math.sqrt(r2), k = -this.mass / (r2 * r); return [p[0] * k, p[1] * k]; },
    report() {
      const [x, y] = this.p, [u, w] = this.v, r = Math.hypot(x, y), v2 = u * u + w * w, GM = this.mass;
      const E = v2 / 2 - GM / r;
      const rv = x * u + y * w, ex = ((v2 - GM / r) * x - rv * u) / GM, ey = ((v2 - GM / r) * y - rv * w) / GM;
      const e = Math.hypot(ex, ey);
      const vEsc = Math.sqrt(2 * GM / r), ratio = Math.sqrt(v2) / vEsc;
      let text;
      if (E < -1e-6) {
        const aAx = -GM / (2 * E), T = TAU * Math.sqrt(aAx ** 3 / GM);
        text = `${e < 0.03 ? 'Circle' : 'Ellipse'} · e = ${e.toFixed(2)} · period ${T.toFixed(2)} (T² ∝ a³) · v/v_esc = ${ratio.toFixed(2)}`;
      } else text = `${Math.abs(E) < 1e-3 ? 'Parabola' : 'Hyperbola'} · e = ${e.toFixed(2)} · E ≥ 0 (escapes star)`;
      if (this.out) this.out.textContent = text;
    },
    frame(ctx, W, H, now, dt) {
      const sc = Math.min(W, H) * 0.3, cx = W / 2, cy = H / 2;
      ctx.fillStyle = '#0a0812'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(146,160,255,.12)'; ctx.lineWidth = 1;
      const dip = (x, y) => { const d = Math.hypot(x - cx, y - cy) / sc; return 22 * this.mass / (d + 0.35); };
      for (let gx = -6; gx <= 6; gx++) { ctx.beginPath(); for (let k = 0; k <= 40; k++) { const x = cx + gx * sc * 0.35, y = cy + (k / 40 - 0.5) * H * 1.2; ctx.lineTo(x, y + dip(x, y) * 0.35); } ctx.stroke(); }
      for (let gy = -4; gy <= 4; gy++) { ctx.beginPath(); for (let k = 0; k <= 40; k++) { const x = cx + (k / 40 - 0.5) * W * 1.2, y = cy + gy * sc * 0.35; ctx.lineTo(x, y + dip(x, y) * 0.35); } ctx.stroke(); }
      if (dt > 0 && !this.dragAim) {
        const n = 10, h = 0.0022 * (dt / 16.7);
        for (let s = 0; s < n; s++) {
          const a0 = this.acc(this.p);
          this.p = [this.p[0] + this.v[0] * h + 0.5 * a0[0] * h * h, this.p[1] + this.v[1] * h + 0.5 * a0[1] * h * h];
          const a1 = this.acc(this.p);
          this.v = [this.v[0] + 0.5 * (a0[0] + a1[0]) * h, this.v[1] + 0.5 * (a0[1] + a1[1]) * h];
        }
        this.trail.push([...this.p]); if (this.trail.length > 700) this.trail.shift();
        const r = Math.hypot(...this.p);
        if (r > 7 || r < 0.06) { this.gone += dt; if (this.gone > 900) this.launch(); }
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 1; k < this.trail.length; k++) {
        const [x0, y0] = this.trail[k - 1], [x1, y1] = this.trail[k];
        ctx.strokeStyle = `rgba(${PERI},${(k / this.trail.length) * 0.8})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx + x0 * sc, cy - y0 * sc); ctx.lineTo(cx + x1 * sc, cy - y1 * sc); ctx.stroke();
      }
      const pulse = 1 + 0.04 * Math.sin(now * 0.004);
      glowDot(ctx, cx, cy, sc * 0.28 * Math.sqrt(this.mass) * pulse, GOLD, 0.95);
      glowDot(ctx, cx, cy, sc * 0.08 * Math.sqrt(this.mass), CREAM, 1);
      const px = cx + this.p[0] * sc, py = cy - this.p[1] * sc;
      glowDot(ctx, px, py, 14, PERI, 1); glowDot(ctx, px, py, 4, CREAM, 1);
      if (this.showVec) {
        // velocity vector (cream) and gravity pull (gold)
        const vx = this.v[0] * sc * 0.35, vy = -this.v[1] * sc * 0.35;
        ctx.strokeStyle = `rgba(${CREAM},.75)`; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + vx, py + vy); ctx.stroke();
        const [ax, ay] = this.acc(this.p), al = Math.min(sc * 0.45, Math.hypot(ax, ay) * sc * 0.14), ang = Math.atan2(-ay, ax);
        ctx.strokeStyle = `rgba(${GOLD},.75)`;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(ang) * al, py + Math.sin(ang) * al); ctx.stroke();
      }
      if (this.dragAim) {
        const sx = cx + this.dragAim.start[0] * sc, sy = cy - this.dragAim.start[1] * sc;
        const tx = cx + this.dragAim.cur[0] * sc, ty = cy - this.dragAim.cur[1] * sc;
        ctx.strokeStyle = `rgba(${GOLD},.85)`; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]);
        glowDot(ctx, sx, sy, 9, CREAM, 0.9);
      }
      ctx.globalCompositeOperation = 'source-over';
      if (dt > 0 && Math.floor(now / 250) !== this.tick) { this.tick = Math.floor(now / 250); this.report(); }
    }
  };

  /* ============ 02 CHEMISTRY: exact hydrogenic wavefunctions ψ_{nlm} ============ */
  const chemistry = {
    psi: {
      '1s': (x, y, z, r) => Math.exp(-r),
      '2s': (x, y, z, r) => (2 - r) * Math.exp(-r / 2),
      '2p': (x, y, z, r) => z * Math.exp(-r / 2),
      '3s': (x, y, z, r) => (27 - 18 * r + 2 * r * r) * Math.exp(-r / 3),
      '3p': (x, y, z, r) => (6 - r) * z * Math.exp(-r / 3),
      '3dz2': (x, y, z, r) => (3 * z * z - r * r) * Math.exp(-r / 3),
      '3dx2y2': (x, y, z, r) => (x * x - y * y) * Math.exp(-r / 3),
      '4fz3': (x, y, z, r) => z * (5 * z * z - 3 * r * r) * Math.exp(-r / 4)
    },
    meta: {
      '1s': { n: 1, l: 0, m: 0, box: 4.5, label: '1s · (n,l,m) = (1,0,0) · E₁ = −13.61 eV · 0 nodes (spherical)' },
      '2s': { n: 2, l: 0, m: 0, box: 13, label: '2s · (n,l,m) = (2,0,0) · E₂ = −3.40 eV · 1 radial node at r = 2a₀' },
      '2p': { n: 2, l: 1, m: 0, box: 11, label: '2p_z · (n,l,m) = (2,1,0) · E₂ = −3.40 eV · 1 angular nodal plane (z = 0)' },
      '3s': { n: 3, l: 0, m: 0, box: 22, label: '3s · (n,l,m) = (3,0,0) · E₃ = −1.51 eV · 2 radial spherical nodes' },
      '3p': { n: 3, l: 1, m: 0, box: 21, label: '3p_z · (n,l,m) = (3,1,0) · E₃ = −1.51 eV · 1 radial shell + 1 angular plane' },
      '3dz2': { n: 3, l: 2, m: 0, box: 20, label: '3d_z² · (n,l,m) = (3,2,0) · E₃ = −1.51 eV · 2 angular cones at θ ≈ 54.7°' },
      '3dx2y2': { n: 3, l: 2, m: 2, box: 20, label: '3d_x²−y² · (n,l,m) = (3,2,±2) · E₃ = −1.51 eV · 2 vertical nodal planes (x = ±y)' },
      '4fz3': { n: 4, l: 3, m: 0, box: 32, label: '4f_z³ · (n,l,m) = (4,3,0) · E₄ = −0.85 eV · 3 angular nodes (z=0 & cones)' }
    },
    init(root, canvas) {
      this.out = $('[data-out]', root); this.rot = { rx: -0.35, ry: 0.4, redraw: () => this.redraw && this.redraw() };
      this.view = 'cloud';
      dragRotate(canvas, this.rot);
      choice(root, 'orbital', k => this.build(k));
      choice(root, 'chemview', v => { this.view = v; this.renderSlice(); this.redraw(); });
      this.build('2p');
    },
    build(k) {
      const info = this.meta[k], L = info.box, f = this.psi[k];
      const N = coarse ? 2800 : 5600;
      let max = 0;
      for (let i = 0; i < 24000; i++) {
        const x = rnd(-L, L), y = rnd(-L, L), z = rnd(-L, L), v = f(x, y, z, Math.hypot(x, y, z));
        max = Math.max(max, v * v);
      }
      const pts = [];
      let tries = 0;
      while (pts.length < N * 4 && tries < N * 120) {
        tries++;
        const x = rnd(-L, L), y = rnd(-L, L), z = rnd(-L, L), v = f(x, y, z, Math.hypot(x, y, z));
        if (Math.random() * max * 1.05 < v * v) pts.push(x / L, y / L, z / L, v >= 0 ? 1 : -1);
      }
      this.pts = pts; this.kind = k; this.maxPsi = Math.sqrt(max) || 1;
      if (this.out) this.out.textContent = info.label;
      this.renderSlice();
      if (this.redraw) this.redraw();
    },
    renderSlice() {
      if (this.view !== 'slice' || !this.kind) return;
      const S = 260, info = this.meta[this.kind], L = info.box, f = this.psi[this.kind];
      if (!this.sliceCanvas) { this.sliceCanvas = document.createElement('canvas'); this.sliceCanvas.width = S; this.sliceCanvas.height = S; }
      const sctx = this.sliceCanvas.getContext('2d'), img = sctx.createImageData(S, S), d = img.data;
      const xyPlane = this.kind === '3dx2y2';
      let peak = 0;
      const vals = new Float32Array(S * S);
      for (let py = 0; py < S; py++) {
        const vCoord = (0.5 - py / S) * 2 * L;
        for (let px = 0; px < S; px++) {
          const uCoord = (px / S - 0.5) * 2 * L;
          const val = xyPlane ? f(uCoord, vCoord, 0, Math.hypot(uCoord, vCoord)) : f(uCoord, 0, vCoord, Math.hypot(uCoord, vCoord));
          vals[py * S + px] = val;
          peak = Math.max(peak, Math.abs(val));
        }
      }
      const inv = 1 / (peak || 1);
      for (let i = 0; i < vals.length; i++) {
        const norm = vals[i] * inv, amp = Math.pow(Math.abs(norm), 0.55), j = i * 4;
        if (Math.abs(norm) < 0.018) { d[j] = 8; d[j + 1] = 10; d[j + 2] = 20; d[j + 3] = 255; continue; }
        if (norm >= 0) { d[j] = Math.round(8 + 236 * amp); d[j + 1] = Math.round(10 + 191 * amp); d[j + 2] = Math.round(20 + 119 * amp); }
        else { d[j] = Math.round(8 + 138 * amp); d[j + 1] = Math.round(10 + 150 * amp); d[j + 2] = Math.round(20 + 235 * amp); }
        d[j + 3] = 255;
      }
      sctx.putImageData(img, 0, 0);
    },
    frame(ctx, W, H, now, dt) {
      ctx.fillStyle = '#080a14'; ctx.fillRect(0, 0, W, H);
      if (this.view === 'slice' && this.sliceCanvas) {
        const size = Math.min(W, H) * 0.88, x0 = (W - size) / 2, y0 = (H - size) / 2;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(this.sliceCanvas, x0, y0, size, size);
        ctx.strokeStyle = 'rgba(255,241,226,.16)'; ctx.lineWidth = 1;
        ctx.strokeRect(x0, y0, size, size);
        ctx.beginPath(); ctx.moveTo(W / 2, y0); ctx.lineTo(W / 2, y0 + size); ctx.moveTo(x0, H / 2); ctx.lineTo(x0 + size, H / 2); ctx.stroke();
        glowDot(ctx, W / 2, H / 2, 7, CREAM, 0.9);
        ctx.fillStyle = 'rgba(255,241,226,.7)'; ctx.font = '11px ui-monospace, monospace';
        ctx.fillText(this.kind === '3dx2y2' ? 'z = 0 plane' : 'y = 0 plane', x0 + 10, y0 + 20);
        return;
      }
      if (dt > 0 && (!this.rot.dragged || now - this.rot.dragged > 1500)) this.rot.ry += 0.0035 * (dt / 16.7);
      const { rx, ry } = this.rot, cyr = Math.cos(ry), syr = Math.sin(ry), cxr = Math.cos(rx), sxr = Math.sin(rx);
      const S = Math.min(W, H) * 0.45, cx = W / 2, cy = H / 2, D = 3;
      glowDot(ctx, cx, cy, 6, CREAM, 0.9);
      ctx.globalCompositeOperation = 'lighter';
      const p = this.pts;
      for (let i = 0; i < p.length; i += 4) {
        const x = p[i], y = p[i + 1], z = p[i + 2];
        const x1 = x * cyr + y * syr, y1 = -x * syr + y * cyr;
        const yv = z * cxr - y1 * sxr, zd = z * sxr + y1 * cxr;
        const per = D / (D - zd);
        const sx = cx + x1 * S * per, sy = cy - yv * S * per;
        ctx.fillStyle = p[i + 3] > 0 ? `rgba(${GOLD},${0.52 * per})` : `rgba(${PERI},${0.58 * per})`;
        const s = 1.85 * per;
        ctx.fillRect(sx - s / 2, sy - s / 2, s, s);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  };

  /* ============ 03 MATHEMATICS: the Mandelbrot set, z → z² + c ============ */
  const maths = {
    landmarks: {
      full: { cx: -0.6, cy: 0, zoom: 1 },
      seahorse: { cx: -0.743643887, cy: 0.131825904, zoom: 256 },
      elephant: { cx: 0.281718, cy: 0.009184, zoom: 64 },
      mini: { cx: -1.749759, cy: 0.0, zoom: 64 }
    },
    init(root, canvas) {
      this.out = $('[data-out]', root); this.reset();
      canvas.addEventListener('click', e => {
        const r = canvas.getBoundingClientRect();
        const [re, im] = this.toC(e.clientX - r.left, e.clientY - r.top);
        this.cx = re; this.cy = im; this.zoom = Math.min(1e12, this.zoom * 4);
        this.mark(root, null); this.start();
      });
      choice(root, 'frac', k => {
        const p = this.landmarks[k] || this.landmarks.full;
        this.cx = p.cx; this.cy = p.cy; this.zoom = p.zoom;
        this.start();
      });
      $('[data-zoomout]', root).addEventListener('click', () => { this.zoom = Math.max(1, this.zoom / 4); this.mark(root, null); this.start(); });
      $('[data-reset]', root).addEventListener('click', () => { this.reset(); this.mark(root, 'full'); this.start(); });
      const stops = [[8, 8, 20], [16, 18, 46], [52, 60, 150], [146, 160, 255], [196, 166, 255], [244, 201, 139], [255, 241, 226], [224, 174, 110], [70, 44, 30], [8, 8, 20]];
      this.lut = new Uint8ClampedArray(1024 * 3);
      for (let i = 0; i < 1024; i++) {
        const t = i / 1024 * (stops.length - 1), k = Math.floor(t), f = t - k;
        for (let c = 0; c < 3; c++) this.lut[i * 3 + c] = stops[k][c] + (stops[k + 1][c] - stops[k][c]) * f;
      }
    },
    mark(root, k) { $$('[data-frac]', root).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.frac === k))); },
    reset() { this.cx = -0.6; this.cy = 0; this.zoom = 1; },
    resize(W, H, dpr) {
      const q = Math.min(dpr, 1.25);
      this.w = Math.round(W * q); this.h = Math.round(H * q);
      this.img = new ImageData(this.w, this.h); this.mu = new Float32Array(this.w * this.h);
      this.W = W; this.H = H; this.start();
    },
    toC(x, y) { const sc = 3.2 / (Math.min(this.W, this.H) * this.zoom); return [this.cx + (x - this.W / 2) * sc, this.cy - (y - this.H / 2) * sc]; },
    start() {
      this.row = 0; this.maxIt = Math.round(140 + 70 * Math.log2(this.zoom + 1));
      if (this.out) this.out.textContent = `Zoom ×${this.zoom.toLocaleString('en-GB')} · up to ${this.maxIt} iterations · c = ${this.cx.toFixed(6)} ${this.cy >= 0 ? '+' : '−'} ${Math.abs(this.cy).toFixed(6)}i`;
      if (this.redraw) this.redraw();
    },
    compute(budget) {
      const t0 = performance.now(), { w, h, mu, maxIt } = this, sc = 3.2 / (Math.min(w, h) * this.zoom);
      while (this.row < h && performance.now() - t0 < budget) {
        const y = this.row++, ci = this.cy - (y - h / 2) * sc;
        for (let x = 0; x < w; x++) {
          const cr = this.cx + (x - w / 2) * sc;
          let zr = 0, zi = 0, n = 0, zr2 = 0, zi2 = 0;
          while (n < maxIt && zr2 + zi2 < 256) { zi = 2 * zr * zi + ci; zr = zr2 - zi2 + cr; zr2 = zr * zr; zi2 = zi * zi; n++; }
          mu[y * w + x] = n >= maxIt ? -1 : n + 1 - Math.log(Math.log(Math.sqrt(zr2 + zi2))) / Math.LN2;
        }
      }
    },
    frame(ctx, W, H, now, dt) {
      if (!this.img) return;
      this.compute(dt > 0 ? 9 : 400);
      const { img, mu, lut, w } = this, d = img.data, shift = reduce.matches ? 0 : now * 0.02;
      for (let i = 0, n = mu.length; i < n; i++) {
        const m = mu[i], j = i * 4;
        if (m < 0 || (i / w | 0) >= this.row) { d[j] = 6; d[j + 1] = 6; d[j + 2] = 14; d[j + 3] = 255; continue; }
        const k = (((m * 9 + shift) % 1024) + 1024) % 1024 | 0;
        d[j] = lut[k * 3]; d[j + 1] = lut[k * 3 + 1]; d[j + 2] = lut[k * 3 + 2]; d[j + 3] = 255;
      }
      if (!this.buf) this.buf = document.createElement('canvas');
      if (this.buf.width !== this.w || this.buf.height !== this.h) { this.buf.width = this.w; this.buf.height = this.h; }
      this.buf.getContext('2d').putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true; ctx.drawImage(this.buf, 0, 0, W, H);
    }
  };

  /* ============ 04 GEOMETRY: the five Platonic solids, duals & a 4D tesseract ============ */
  const PHI = (1 + Math.sqrt(5)) / 2;
  const signs = arr => arr.reduce((acc, v) => acc.flatMap(p => (v === 0 ? [[...p, 0]] : [[...p, v], [...p, -v]])), [[]]);
  const perms3 = ([a, b, c]) => [[a, b, c], [b, c, a], [c, a, b]];
  const norm3 = p => { const m = Math.hypot(p[0], p[1], p[2]) || 1; return [p[0] / m, p[1] / m, p[2] / m]; };
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function buildFaces3D(v, F) {
    // find face planes using dual directions, then sort face vertices cyclically around the normal
    let dirs = [];
    if (F === 4) dirs = v.map(p => norm3([-p[0], -p[1], -p[2]]));
    else if (F === 6) dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    else if (F === 8) dirs = signs([1, 1, 1]).map(norm3);
    else if (F === 12) dirs = perms3([0, 1, PHI]).flatMap(signs).map(norm3);
    else if (F === 20) dirs = [...signs([1, 1, 1]), ...perms3([0, 1 / PHI, PHI]).flatMap(signs)].map(norm3);
    else return [];
    const kPerFace = F === 4 || F === 8 || F === 20 ? 3 : F === 6 ? 4 : 5;
    return dirs.map(u => {
      const idx = v.map((p, i) => ({ i, s: dot3(p, u) })).sort((a, b) => b.s - a.s).slice(0, kPerFace).map(o => o.i);
      const t1 = norm3(cross3(u, Math.abs(u[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0]));
      const t2 = cross3(u, t1);
      idx.sort((ia, ib) => Math.atan2(dot3(v[ia], t2), dot3(v[ia], t1)) - Math.atan2(dot3(v[ib], t2), dot3(v[ib], t1)));
      return idx;
    });
  }
  const geometry = {
    shapes: {
      tetra: { name: 'Tetrahedron', sch: '{3,3}', v: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], F: 4 },
      cube: { name: 'Cube', sch: '{4,3}', v: signs([1, 1, 1]), F: 6 },
      octa: { name: 'Octahedron', sch: '{3,4}', v: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], F: 8 },
      dodeca: { name: 'Dodecahedron', sch: '{5,3}', v: [...signs([1, 1, 1]), ...perms3([0, 1 / PHI, PHI]).flatMap(signs)], F: 12 },
      icosa: { name: 'Icosahedron', sch: '{3,5}', v: perms3([0, 1, PHI]).flatMap(signs), F: 20 },
      tess: { name: 'Tesseract (4D hypercube)', sch: '{4,3,3}', v: signs([1, 1, 1, 1]), F: 24, C: 8 }
    },
    init(root, canvas) {
      this.out = $('[data-out]', root); this.rot = { rx: -0.4, ry: 0.5, redraw: () => this.redraw && this.redraw() };
      this.showFaces = true; this.showDual = false;
      dragRotate(canvas, this.rot);
      choice(root, 'solid', k => this.pick(k));
      const fBtn = $('[data-faces]', root), dBtn = $('[data-dual]', root);
      fBtn.addEventListener('click', () => { this.showFaces = !this.showFaces; fBtn.setAttribute('aria-pressed', String(this.showFaces)); fBtn.textContent = this.showFaces ? 'Faces on' : 'Faces off'; this.redraw(); });
      dBtn.addEventListener('click', () => { this.showDual = !this.showDual; dBtn.setAttribute('aria-pressed', String(this.showDual)); dBtn.textContent = this.showDual ? 'Dual on' : 'Dual off'; this.redraw(); });
      this.pick('dodeca');
    },
    edgesOf(verts) {
      let min = Infinity; const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2], (a[3] || 0) - (b[3] || 0));
      for (let i = 0; i < verts.length; i++) for (let j = i + 1; j < verts.length; j++) min = Math.min(min, d(verts[i], verts[j]));
      const e = [];
      for (let i = 0; i < verts.length; i++) for (let j = i + 1; j < verts.length; j++) if (d(verts[i], verts[j]) < min * 1.001) e.push([i, j]);
      return e;
    },
    pick(k) {
      const sh = this.shapes[k], v = sh.v.map(p => (p.length === 3 ? [...p, 0] : p));
      const norm = Math.max(...v.map(p => Math.hypot(...p)));
      this.v = v.map(p => p.map(c => c / norm));
      this.e = this.edgesOf(this.v);
      this.faces = sh.C ? [] : buildFaces3D(this.v, sh.F);
      // dual vertices sit on face centroids scaled onto unit sphere
      this.dualV = this.faces.map(f => {
        const c = [0, 0, 0];
        f.forEach(idx => { c[0] += this.v[idx][0]; c[1] += this.v[idx][1]; c[2] += this.v[idx][2]; });
        const n = norm3(c);
        return [n[0] * 0.72, n[1] * 0.72, n[2] * 0.72, 0];
      });
      this.dualE = this.dualV.length ? this.edgesOf(this.dualV) : [];
      this.k = k; this.born = performance.now();
      const V = this.v.length, E = this.e.length, F = sh.F;
      if (this.out) this.out.textContent = sh.C
        ? `${sh.name} ${sh.sch} · ${V} vertices, ${E} edges, ${F} squares, ${sh.C} cubes · V − E + F − C = ${V - E + F - sh.C}`
        : `${sh.name} ${sh.sch} · ${V} vertices, ${E} edges, ${F} faces · Euler: V − E + F = ${V - E + F}`;
      if (this.redraw) this.redraw();
    },
    frame(ctx, W, H, now, dt) {
      ctx.fillStyle = '#0b0910'; ctx.fillRect(0, 0, W, H);
      if (dt > 0 && (!this.rot.dragged || now - this.rot.dragged > 1500)) { this.rot.ry += 0.004 * (dt / 16.7); }
      const w4 = reduce.matches ? 0.5 : now * 0.0005;
      const cw = Math.cos(w4), sw = Math.sin(w4);
      const { rx, ry } = this.rot, cyr = Math.cos(ry), syr = Math.sin(ry), cxr = Math.cos(rx), sxr = Math.sin(rx);
      const S = Math.min(W, H) * 0.34, cx = W / 2, cy = H / 2;
      const grow = reduce.matches ? 1 : ease(clamp((now - this.born) / 700, 0, 1));
      const project = list => list.map(([x, y, z, w]) => {
        if (this.k === 'tess') { const x2 = x * cw - w * sw, w2 = x * sw + w * cw; x = x2; w = w2; const pw = 2.2 / (2.2 - w); x *= pw; y *= pw; z *= pw; }
        const x1 = x * cyr + z * syr, z1 = -x * syr + z * cyr;
        const y2 = y * cxr - z1 * sxr, z2 = y * sxr + z1 * cxr;
        const per = 3.2 / (3.2 - z2);
        return [cx + x1 * S * per * grow, cy - y2 * S * per * grow, z2];
      });
      const P = project(this.v);
      if (this.showFaces && this.faces.length) {
        this.faces
          .map(f => ({ f, z: f.reduce((a, i) => a + P[i][2], 0) / f.length }))
          .sort((a, b) => a.z - b.z)
          .forEach(({ f, z }) => {
            const depth = clamp((z + 1) / 2, 0, 1);
            ctx.fillStyle = `rgba(${depth > 0.5 ? GOLD : PERI},${0.06 + 0.14 * depth})`;
            ctx.beginPath();
            f.forEach((idx, k) => (k ? ctx.lineTo(P[idx][0], P[idx][1]) : ctx.moveTo(P[idx][0], P[idx][1])));
            ctx.closePath(); ctx.fill();
          });
      }
      if (this.showDual && this.dualE.length) {
        const PD = project(this.dualV);
        ctx.lineWidth = 1.2;
        this.dualE.forEach(([i, j]) => {
          const depth = clamp(((PD[i][2] + PD[j][2]) / 2 + 1) / 2, 0, 1);
          ctx.strokeStyle = `rgba(${PEACH},${0.22 + 0.5 * depth})`;
          ctx.beginPath(); ctx.moveTo(PD[i][0], PD[i][1]); ctx.lineTo(PD[j][0], PD[j][1]); ctx.stroke();
        });
      }
      ctx.lineCap = 'round';
      this.e.slice().sort((a, b) => (P[a[0]][2] + P[a[1]][2]) - (P[b[0]][2] + P[b[1]][2])).forEach(([i, j]) => {
        const depth = clamp(((P[i][2] + P[j][2]) / 2 + 1.2) / 2.4, 0, 1);
        ctx.strokeStyle = `rgba(${depth > 0.5 ? GOLD : PERI},${0.25 + 0.7 * depth})`;
        ctx.lineWidth = 0.8 + 2.2 * depth;
        ctx.beginPath(); ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[j][0], P[j][1]); ctx.stroke();
      });
      ctx.globalCompositeOperation = 'lighter';
      P.forEach(([x, y, z]) => glowDot(ctx, x, y, 7 + 5 * clamp((z + 1) / 2, 0, 1), CREAM, 0.85));
      ctx.globalCompositeOperation = 'source-over';
    }
  };

  /* ============ 05 BIOLOGY: B-DNA, ~10.5 base pairs/turn & replication synthesis ============ */
  const biology = {
    pairs: { A: 'T', T: 'A', G: 'C', C: 'G' },
    colors: { A: PEACH, T: GOLD, G: PERI, C: LAV },
    motifs: {
      tata: 'TATAAAAGCCGGCTATAAAATGCG',
      ecori: 'CGAATTCGATAGAATTCGTAC',
      telomere: 'TTAGGGTTAGGGTTAGGGTTAGGG'
    },
    init(root, canvas) {
      this.out = $('[data-out]', root); this.unzip = 0; this.target = 0; this.synth = false; this.scroll = 0;
      this.rot = { rx: 0, ry: 0, redraw: () => this.redraw && this.redraw() };
      dragRotate(canvas, this.rot);
      this.setSequence('random');
      choice(root, 'seq', k => { this.setSequence(k); this.report(); this.redraw(); });
      const unzipBtn = $('[data-unzip]', root), synthBtn = $('[data-synth]', root);
      unzipBtn.addEventListener('click', () => {
        this.target = this.target ? 0 : 1;
        if (!this.target) { this.synth = false; synthBtn.setAttribute('aria-pressed', 'false'); }
        unzipBtn.textContent = this.target ? 'Zip fork' : 'Unzip fork';
        unzipBtn.setAttribute('aria-pressed', String(!!this.target));
        this.redraw();
      });
      synthBtn.addEventListener('click', () => {
        this.synth = !this.synth;
        if (this.synth && !this.target) {
          this.target = 1; unzipBtn.textContent = 'Zip fork'; unzipBtn.setAttribute('aria-pressed', 'true');
        }
        synthBtn.setAttribute('aria-pressed', String(this.synth));
        this.redraw();
      });
      this.report();
    },
    setSequence(kind) {
      this.motif = kind;
      if (kind === 'random') {
        this.seq = Array.from({ length: 240 }, () => 'ATGC'[Math.floor(rnd(4))]);
      } else {
        const pat = this.motifs[kind];
        this.seq = Array.from({ length: 240 }, (_, i) => pat[i % pat.length]);
      }
    },
    report() {
      const i0 = Math.floor(this.scroll) % 200, top = this.seq.slice(i0, i0 + 14).join('');
      const bot = top.split('').map(b => this.pairs[b]).join('');
      const gc = [...top].filter(b => b === 'G' || b === 'C').length;
      const at = 14 - gc;
      const tm = 2 * at + 4 * gc; // Wallace rule for short oligo
      const hbonds = 2 * at + 3 * gc;
      if (this.out) {
        this.out.innerHTML = `<span>5′-${top}-3′ &nbsp;·&nbsp; GC ${Math.round(gc / 14 * 100)}% &nbsp;·&nbsp; ${hbonds} H-bonds &nbsp;·&nbsp; Tₘ ≈ ${tm} °C</span><span>3′-${bot}-5′</span>`;
      }
    },
    frame(ctx, W, H, now, dt) {
      ctx.fillStyle = '#0c0a0b'; ctx.fillRect(0, 0, W, H);
      if (dt > 0) {
        this.scroll += 0.012 * (dt / 16.7);
        this.unzip += (this.target - this.unzip) * 0.03 * (dt / 16.7);
        if (Math.floor(this.scroll) !== this.lastRow) { this.lastRow = Math.floor(this.scroll); this.report(); }
      }
      const vertical = H > W;
      const L = vertical ? H : W, R = (vertical ? W : H) * 0.17;
      const rise = L / 24, turn = TAU / 10.5, groove = 150 * Math.PI / 180;
      const spin = (reduce.matches ? 0.6 : now * 0.0006) + this.rot.ry * 0.8, off = this.scroll % 1;
      const tilt = clamp(this.rot.rx * 0.25, -0.35, 0.35);
      const items = [];
      for (let k = -2; k < 28; k++) {
        const i = Math.floor(this.scroll) + k, s = (k - off) * rise - L * 0.05;
        const th = i * turn + spin;
        const fork = this.unzip * 32 - 4, open = clamp((fork - k) / 4, 0, 1) * 1.6;
        const a = [Math.cos(th) * R, Math.sin(th) * R], b = [Math.cos(th + groove) * R, Math.sin(th + groove) * R];
        a[0] -= open * R * 0.92; b[0] += open * R * 0.92;
        const base = this.seq[((i % 240) + 240) % 240];
        items.push({ s, a, b, base, open, k });
      }
      const pos = (s, p) => (vertical
        ? [W / 2 + p[0], s + p[1] * tilt, p[1]]
        : [s + p[1] * tilt, H / 2 + p[0], p[1]]);
      ctx.lineCap = 'round';
      ['a', 'b'].forEach(side => {
        const col = side === 'a' ? GOLD : PERI;
        for (let n = 1; n < items.length; n++) {
          const [x0, y0] = pos(items[n - 1].s, items[n - 1][side]), [x1, y1] = pos(items[n].s, items[n][side]);
          const depth = clamp((items[n][side][1] / R + 1) / 2, 0, 1);
          ctx.strokeStyle = `rgba(${col},${0.12 * (0.4 + depth)})`; ctx.lineWidth = 12 * (0.5 + depth);
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
          ctx.strokeStyle = `rgba(${col},${0.35 + 0.6 * depth})`; ctx.lineWidth = 2.5 + 2.5 * depth;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        }
      });
      ctx.font = '600 10px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      items.slice().sort((p, q) => (p.a[1] + p.b[1]) - (q.a[1] + q.b[1])).forEach(it => {
        const [ax, ay, az] = pos(it.s, it.a), [bx, by, bz] = pos(it.s, it.b);
        const depth = clamp(((az + bz) / 2 / R + 1) / 2, 0, 1), alpha = 0.35 + 0.62 * depth;
        const mx = (ax + bx) / 2, my = (ay + by) / 2, pair = this.pairs[it.base];
        const gap = it.open * 0.55;
        ctx.lineWidth = 3;
        ctx.strokeStyle = `rgba(${this.colors[it.base]},${alpha})`;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + (mx - ax) * (1 - gap), ay + (my - ay) * (1 - gap)); ctx.stroke();
        ctx.strokeStyle = `rgba(${this.colors[pair]},${alpha})`;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + (mx - bx) * (1 - gap), by + (my - by) * (1 - gap)); ctx.stroke();
        if (it.open < 0.2) {
          const nb = it.base === 'A' || it.base === 'T' ? 2 : 3;
          ctx.fillStyle = `rgba(${CREAM},${alpha * 0.92})`;
          for (let q = 0; q < nb; q++) { const t = 0.5 + (q - (nb - 1) / 2) * 0.06; ctx.fillRect(ax + (bx - ax) * t - 1.2, ay + (by - ay) * t - 1.2, 2.4, 2.4); }
        } else if (this.synth && it.open > 0.7) {
          // DNA polymerase fills in complementary bases along the separated template strands
          const dx = (mx - ax) * 0.28, dy = (my - ay) * 0.28;
          ctx.strokeStyle = `rgba(${this.colors[pair]},${alpha * 0.85})`;
          ctx.beginPath(); ctx.moveTo(ax + dx, ay + dy); ctx.lineTo(ax + dx * 2.2, ay + dy * 2.2); ctx.stroke();
          ctx.strokeStyle = `rgba(${this.colors[it.base]},${alpha * 0.85})`;
          ctx.beginPath(); ctx.moveTo(bx - dx, by - dy); ctx.lineTo(bx - dx * 2.2, by - dy * 2.2); ctx.stroke();
          glowDot(ctx, ax + dx * 2.2, ay + dy * 2.2, 4, MINT, alpha * 0.85);
          glowDot(ctx, bx - dx * 2.2, by - dy * 2.2, 4, MINT, alpha * 0.85);
        }
        glowDot(ctx, ax, ay, 5, GOLD, alpha); glowDot(ctx, bx, by, 5, PERI, alpha);
        if (depth > 0.48) {
          ctx.fillStyle = `rgba(${CREAM},${alpha * 0.85})`;
          const lx1 = ax + (mx - ax) * 0.16, ly1 = ay + (my - ay) * 0.16;
          const lx2 = bx + (mx - bx) * 0.16, ly2 = by + (my - by) * 0.16;
          ctx.fillText(it.base, lx1, ly1 - (vertical ? 0 : 9));
          ctx.fillText(pair, lx2, ly2 + (vertical ? 0 : 9));
        }
      });
    }
  };

  /* ============ 06 QUANTUM: the double-slit experiment, one particle at a time ============ */
  const quantum = {
    init(root) {
      this.out = $('[data-out]', root); this.lambda = 550; this.d = 0.25; this.which = false; this.count = 0;
      this.hits = document.createElement('canvas');
      this.bins = new Uint32Array(72);
      $('[data-lambda]', root).addEventListener('input', e => { this.lambda = +e.target.value; this.clear(); });
      $('[data-sep]', root).addEventListener('input', e => { this.d = e.target.value / 100; this.clear(); });
      const det = $('[data-which]', root);
      det.addEventListener('click', () => { this.which = !this.which; det.setAttribute('aria-pressed', String(this.which)); det.textContent = this.which ? 'Detector on: which slit?' : 'Detector off'; this.clear(); });
      $('[data-clearq]', root).addEventListener('click', () => this.clear());
      this.report();
    },
    I(ymm) {
      const L = 1, lam = this.lambda * 1e-9, y = ymm * 1e-3, d = this.d * 1e-3, a = 0.06e-3;
      const b = Math.PI * a * y / (lam * L), env = b === 0 ? 1 : (Math.sin(b) / b) ** 2;
      return this.which ? env : env * Math.cos(Math.PI * d * y / (lam * L)) ** 2;
    },
    rgb(nm) {
      let r = 0, g = 0, b = 0;
      if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
      else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
      else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
      return [r, g, b].map(v => Math.round(255 * Math.pow(v, 0.8))).join(',');
    },
    clear() { this.count = 0; this.bins.fill(0); this.cleared = true; this.report(); if (this.redraw) this.redraw(); },
    report() {
      const dy = this.lambda * 1e-9 * 1 / (this.d * 1e-3) * 1e3;
      if (this.out) this.out.textContent = `${this.count.toLocaleString('en-GB')} particles · λ = ${this.lambda} nm · fringe spacing Δy = λL/d = ${dy.toFixed(2)} mm` + (this.which ? ' · path known → fringes erased' : '');
    },
    resize(W, H, dpr) { this.hits.width = Math.round(W * dpr); this.hits.height = Math.round(H * dpr); this.hctx = this.hits.getContext('2d'); this.hctx.setTransform(dpr, 0, 0, dpr, 0, 0); this.cleared = true; },
    frame(ctx, W, H, now, dt) {
      const screenX = W * 0.8, slitX = W * 0.34, srcX = W * 0.07, cy = H / 2, span = H * 0.44, YMM = 10;
      const col = this.rgb(this.lambda);
      if (this.cleared) { this.hctx.clearRect(0, 0, W, H); this.cleared = false; }
      ctx.fillStyle = '#08070e'; ctx.fillRect(0, 0, W, H);
      const ph = reduce.matches ? 0 : now * 0.05, wl = 26 * this.lambda / 550, sep = span * this.d / 0.5 * 0.5;
      ctx.lineWidth = 1.4;
      for (let x = srcX + (ph % wl); x < slitX; x += wl) { ctx.strokeStyle = `rgba(${col},.22)`; ctx.beginPath(); ctx.moveTo(x, cy - span * 0.6); ctx.lineTo(x, cy + span * 0.6); ctx.stroke(); }
      const slits = [cy - sep / 2, cy + sep / 2];
      slits.forEach(sy => {
        for (let r = ph % wl; r < screenX - slitX; r += wl) {
          ctx.strokeStyle = `rgba(${col},${(this.which ? 0.1 : 0.19) * (1 - r / (screenX - slitX))})`;
          ctx.beginPath(); ctx.arc(slitX, sy, r, -1.2, 1.2); ctx.stroke();
        }
      });
      ctx.fillStyle = 'rgba(255,241,226,.75)';
      const slitH = 8;
      ctx.fillRect(slitX - 2, cy - span * 1.2, 4, span * 1.2 - sep / 2 - slitH / 2);
      ctx.fillRect(slitX - 2, cy - sep / 2 + slitH / 2, 4, sep - slitH);
      ctx.fillRect(slitX - 2, cy + sep / 2 + slitH / 2, 4, span * 1.2);
      if (this.which) slits.forEach(sy => glowDot(ctx, slitX + 10, sy, 10, GOLD, 0.95));
      glowDot(ctx, srcX, cy, 14, col, 0.9);
      if (dt > 0) {
        const n = 7;
        for (let k = 0; k < n; k++) {
          let y = 0, guard = 0;
          do { y = rnd(-YMM, YMM); guard++; } while (Math.random() > this.I(y) && guard < 64);
          const sy = cy + (y / YMM) * span;
          const bin = clamp(Math.floor(((y + YMM) / (2 * YMM)) * this.bins.length), 0, this.bins.length - 1);
          this.bins[bin]++;
          this.hctx.fillStyle = `rgba(${col},.72)`;
          this.hctx.fillRect(screenX + rnd(2, W * 0.06), sy, 1.6, 1.6);
          this.count++;
          if (k === n - 1) { this.flash = { y: sy, t: now }; }
        }
        if (Math.floor(now / 300) !== this.tick) { this.tick = Math.floor(now / 300); this.report(); }
      }
      ctx.drawImage(this.hits, 0, 0, W, H);
      // live binned histogram bars beside the screen
      let maxBin = 1;
      for (let i = 0; i < this.bins.length; i++) if (this.bins[i] > maxBin) maxBin = this.bins[i];
      const bh = (2 * span) / this.bins.length, histX = screenX + W * 0.075, histW = W * 0.1;
      for (let i = 0; i < this.bins.length; i++) {
        const w = (this.bins[i] / maxBin) * histW;
        if (w < 0.5) continue;
        ctx.fillStyle = `rgba(${col},.42)`;
        ctx.fillRect(histX, cy - span + i * bh, w, Math.max(1, bh - 0.8));
      }
      ctx.strokeStyle = 'rgba(255,241,226,.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(screenX, cy - span * 1.15); ctx.lineTo(screenX, cy + span * 1.15); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,241,226,.6)'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let k = 0; k <= 240; k++) { const y = -YMM + 2 * YMM * k / 240, sy = cy + (y / YMM) * span, x = screenX - this.I(y) * W * 0.085; k ? ctx.lineTo(x, sy) : ctx.moveTo(x, sy); }
      ctx.stroke();
      if (this.flash && now - this.flash.t < 200) { ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, screenX + 4, this.flash.y, 10, col, 1 - (now - this.flash.t) / 200); ctx.globalCompositeOperation = 'source-over'; }
    }
  };

  /* ============ 07 ASTRONOMY: starlight, Planck's law, Wien & Stefan-Boltzmann ============ */
  const astronomy = {
    init(root) {
      this.out = $('[data-out]', root); this.T = 5772;
      const slider = $('[data-temp]', root);
      const toT = v => Math.round(2400 * Math.pow(40000 / 2400, v / 1000));
      const toV = T => Math.round(1000 * Math.log(T / 2400) / Math.log(40000 / 2400));
      slider.value = toV(this.T);
      slider.addEventListener('input', e => { this.T = toT(+e.target.value); this.mark(root, null); this.report(); });
      $$('[data-star]', root).forEach(b => b.addEventListener('click', () => { this.T = +b.dataset.star; slider.value = toV(this.T); this.mark(root, b); this.report(); }));
      this.field = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(0.5, 1.4), p: rnd(TAU) }));
      this.report();
    },
    mark(root, btn) { $$('[data-star]', root).forEach(x => x.setAttribute('aria-pressed', String(x === btn))); },
    cls(T) { return T >= 30000 ? 'O' : T >= 10000 ? 'B' : T >= 7500 ? 'A' : T >= 6000 ? 'F' : T >= 5200 ? 'G' : T >= 3700 ? 'K' : 'M'; },
    rgb(T) {
      const t = T / 100;
      const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
      const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
      const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
      return [r, g, b].map(v => Math.round(clamp(v, 0, 255)));
    },
    planck(nm, T) { const l = nm * 1e-9, c2 = 1.4388e-2; return 1 / (Math.pow(l, 5) * (Math.exp(c2 / (l * T)) - 1)); },
    report() {
      const peak = 2.8978e6 / this.T, fluxRatio = Math.pow(this.T / 5772, 4);
      const band = peak < 380 ? 'UV' : peak <= 750 ? 'visible' : 'infrared';
      if (this.out) this.out.textContent = `T = ${this.T.toLocaleString('en-GB')} K · class ${this.cls(this.T)} · peak ${Math.round(peak).toLocaleString('en-GB')} nm (${band}) · flux ${fluxRatio >= 10 ? fluxRatio.toFixed(0) : fluxRatio.toFixed(2)}× Sun`;
      if (this.redraw) this.redraw();
    },
    frame(ctx, W, H, now) {
      ctx.fillStyle = '#05050b'; ctx.fillRect(0, 0, W, H);
      this.field.forEach(s => { ctx.fillStyle = `rgba(255,241,226,${0.25 + 0.25 * Math.sin(now * 0.002 + s.p)})`; ctx.fillRect(s.x * W, s.y * H, s.s, s.s); });
      const [r, g, b] = this.rgb(this.T), col = `${r},${g},${b}`;
      const wide = W > H, sx = wide ? W * 0.27 : W / 2, sy = wide ? H / 2 : H * 0.3, R = Math.min(W, H) * (wide ? 0.2 : 0.17);
      ctx.globalCompositeOperation = 'lighter';
      glowDot(ctx, sx, sy, R * 2.6, col, 0.35 + 0.05 * Math.sin(now * 0.0015));
      const body = ctx.createRadialGradient(sx - R * 0.2, sy - R * 0.2, R * 0.1, sx, sy, R);
      body.addColorStop(0, `rgba(${Math.min(255, r + 60)},${Math.min(255, g + 60)},${Math.min(255, b + 60)},1)`); body.addColorStop(0.85, `rgba(${col},1)`); body.addColorStop(1, `rgba(${col},.6)`);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = body; ctx.beginPath(); ctx.arc(sx, sy, R, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 26; k++) {
        const a = k * 2.4 + now * 0.0002 * (k % 3 + 1), rr = R * Math.sqrt((k * 0.618) % 1) * 0.85;
        glowDot(ctx, sx + Math.cos(a) * rr, sy + Math.sin(a) * rr, R * 0.18, '255,255,255', 0.06 + 0.04 * Math.sin(now * 0.003 + k));
      }
      ctx.globalCompositeOperation = 'source-over';
      const px = wide ? W * 0.5 : W * 0.08, pw = wide ? W * 0.44 : W * 0.84, py = wide ? H * 0.78 : H * 0.9, ph = wide ? H * 0.5 : H * 0.34;
      const L0 = 100, L1 = 3000, X = nm => px + (nm - L0) / (L1 - L0) * pw;
      // subtle visible band background
      ctx.fillStyle = 'rgba(255,241,226,.04)';
      ctx.fillRect(X(380), py - ph, X(750) - X(380), ph);
      let max = 0; for (let nm = L0; nm <= L1; nm += 10) max = Math.max(max, this.planck(nm, this.T));
      for (let nm = 380; nm < 750; nm += 4) { const c = quantum.rgb(nm); ctx.fillStyle = `rgba(${c},.85)`; ctx.fillRect(X(nm), py + 6, X(nm + 4) - X(nm) + 0.5, 8); }
      ctx.beginPath(); ctx.moveTo(X(L0), py);
      for (let nm = L0; nm <= L1; nm += 10) ctx.lineTo(X(nm), py - this.planck(nm, this.T) / max * ph);
      ctx.lineTo(X(L1), py); ctx.closePath();
      const fill = ctx.createLinearGradient(0, py - ph, 0, py); fill.addColorStop(0, `rgba(${col},.45)`); fill.addColorStop(1, `rgba(${col},.04)`);
      ctx.fillStyle = fill; ctx.fill();
      ctx.strokeStyle = `rgba(${col},.95)`; ctx.lineWidth = 2; ctx.stroke();
      const peak = 2.8978e6 / this.T;
      if (peak < L1) { ctx.strokeStyle = 'rgba(255,241,226,.65)'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(X(peak), py); ctx.lineTo(X(peak), py - ph); ctx.stroke(); ctx.setLineDash([]); }
      ctx.fillStyle = 'rgba(255,241,226,.7)'; ctx.font = '11px ui-monospace, monospace';
      ctx.fillText('UV', X(140), py - ph + 14); ctx.fillText('Visible', X(410), py + 30); ctx.fillText('Infrared', X(1750), py + 30);
    }
  };

  /* ============ 08 COMPUTER SCIENCE: five sorting algorithms & input shapes ============ */
  const cs = {
    algos: {
      bubble: { name: 'Bubble sort', big: 'O(n²)' },
      insertion: { name: 'Insertion sort', big: 'O(n²) worst · O(n) nearly sorted' },
      merge: { name: 'Merge sort', big: 'O(n log n)' },
      quick: { name: 'Quicksort', big: 'O(n log n) avg · O(n²) reversed' },
      heap: { name: 'Heapsort', big: 'O(n log n) in-place' }
    },
    init(root) {
      this.out = $('[data-out]', root); this.n = coarse ? 32 : 48;
      this.algo = 'quick'; this.dist = 'random';
      choice(root, 'algo', k => { this.algo = k; this.shuffle(); });
      choice(root, 'dist', d => { this.dist = d; this.shuffle(); });
      $('[data-shuffle]', root).addEventListener('click', () => this.shuffle());
      this.shuffle();
    },
    shuffle() {
      this.a = Array.from({ length: this.n }, (_, i) => (i + 1) / this.n);
      if (this.dist === 'reversed') {
        this.a.reverse();
      } else if (this.dist === 'nearly') {
        for (let k = 0; k < Math.max(3, Math.floor(this.n / 8)); k++) {
          const i = Math.floor(Math.random() * this.n), j = clamp(i + Math.floor(rnd(-3, 4)), 0, this.n - 1);
          [this.a[i], this.a[j]] = [this.a[j], this.a[i]];
        }
      } else {
        for (let i = this.a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.a[i], this.a[j]] = [this.a[j], this.a[i]]; }
      }
      this.cmp = 0; this.writes = 0; this.hi = []; this.done = false; this.wait = 0;
      this.gen = this[this.algo](this.a); this.report();
      if (this.redraw) this.redraw();
    },
    *bubble(a) { for (let n = a.length; n > 1; n--) for (let i = 1; i < n; i++) { yield this.c(i - 1, i); if (a[i - 1] > a[i]) yield this.sw(a, i - 1, i); } },
    *insertion(a) { for (let i = 1; i < a.length; i++) for (let j = i; j > 0; j--) { yield this.c(j - 1, j); if (a[j - 1] > a[j]) yield this.sw(a, j - 1, j); else break; } },
    *merge(a, lo = 0, hi = a.length) {
      if (hi - lo < 2) return;
      const mid = (lo + hi) >> 1;
      yield* this.merge(a, lo, mid); yield* this.merge(a, mid, hi);
      const left = a.slice(lo, mid), right = a.slice(mid, hi);
      let i = 0, j = 0, k = lo;
      while (i < left.length && j < right.length) { yield this.c(lo + i, mid + j); a[k] = left[i] <= right[j] ? left[i++] : right[j++]; this.writes++; yield { hi: [k++] }; }
      while (i < left.length) { a[k] = left[i++]; this.writes++; yield { hi: [k++] }; }
      while (j < right.length) { a[k] = right[j++]; this.writes++; yield { hi: [k++] }; }
    },
    *quick(a, lo = 0, hi = a.length - 1) {
      if (lo >= hi) return;
      const pivot = a[hi]; let i = lo;
      for (let j = lo; j < hi; j++) { yield this.c(j, hi); if (a[j] < pivot) { yield this.sw(a, i, j); i++; } }
      yield this.sw(a, i, hi);
      yield* this.quick(a, lo, i - 1); yield* this.quick(a, i + 1, hi);
    },
    *heap(a) {
      const n = a.length;
      const self = this;
      function* sift(len, root) {
        let i = root;
        while (true) {
          let largest = i, l = 2 * i + 1, r = 2 * i + 2;
          if (l < len) { yield self.c(l, largest); if (a[l] > a[largest]) largest = l; }
          if (r < len) { yield self.c(r, largest); if (a[r] > a[largest]) largest = r; }
          if (largest === i) break;
          yield self.sw(a, i, largest); i = largest;
        }
      }
      for (let i = (n >> 1) - 1; i >= 0; i--) yield* sift(n, i);
      for (let end = n - 1; end > 0; end--) { yield this.sw(a, 0, end); yield* sift(end, 0); }
    },
    c(i, j) { this.cmp++; return { hi: [i, j] }; },
    sw(a, i, j) { [a[i], a[j]] = [a[j], a[i]]; this.writes += 2; return { hi: [i, j], swap: true }; },
    report() { const al = this.algos[this.algo]; if (this.out) this.out.textContent = `${al.name} (${this.dist}) · ${this.cmp.toLocaleString('en-GB')} comparisons · ${this.writes.toLocaleString('en-GB')} writes · ${al.big}${this.done ? ' · sorted' : ''}`; },
    frame(ctx, W, H, now, dt) {
      if (dt > 0) {
        if (this.done) { this.wait += dt; if (this.wait > 2600) this.shuffle(); }
        else for (let s = 0; s < (this.algo === 'bubble' || this.algo === 'insertion' ? 9 : 3); s++) {
          const r = this.gen.next();
          if (r.done) { this.done = true; this.hi = []; this.report(); break; }
          this.hi = r.value.hi;
        }
        if (Math.floor(now / 120) !== this.tick) { this.tick = Math.floor(now / 120); this.report(); }
      }
      ctx.fillStyle = '#080812'; ctx.fillRect(0, 0, W, H);
      const n = this.a.length, gap = 3, bw = (W * 0.9 - gap * (n - 1)) / n, x0 = W * 0.05, base = H * 0.9;
      ctx.strokeStyle = 'rgba(146,160,255,.06)'; ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 24) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
      this.a.forEach((v, i) => {
        const h = v * H * 0.78, x = x0 + i * (bw + gap), active = this.hi.includes(i);
        const g = ctx.createLinearGradient(0, base - h, 0, base);
        if (this.done) { g.addColorStop(0, `rgba(${GOLD},.95)`); g.addColorStop(1, `rgba(${AMBER},.35)`); }
        else if (active) { g.addColorStop(0, `rgba(${CREAM},1)`); g.addColorStop(1, `rgba(${PEACH},.5)`); }
        else { g.addColorStop(0, `rgba(${PERI},${0.55 + 0.4 * v})`); g.addColorStop(1, `rgba(${LAV},.12)`); }
        ctx.fillStyle = g; ctx.fillRect(x, base - h, bw, h);
        if (active) { ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, x + bw / 2, base - h, bw * 1.6, CREAM, 0.7); ctx.globalCompositeOperation = 'source-over'; }
      });
    }
  };

  /* ============ 09 EARTH: the climate in one energy balance + ice-albedo feedback ============ */
  const earth = {
    scenarios: {
      modern: { a: 30, g: 39 },
      pre: { a: 30, g: 37 },
      hot: { a: 28, g: 45 },
      snowball: { a: 60, g: 30 },
      bare: { a: 30, g: 0 }
    },
    init(root) {
      this.out = $('[data-out]', root); this.albedo = 0.30; this.eps = 0.612; this.feedback = false;
      this.albedoSlider = $('[data-albedo]', root); this.greenSlider = $('[data-green]', root);
      this.albedoSlider.addEventListener('input', e => { this.albedo = e.target.value / 100; this.report(); });
      this.greenSlider.addEventListener('input', e => { this.eps = 1 - e.target.value / 100; this.report(); });
      const fbBtn = $('[data-feedback]', root);
      fbBtn.addEventListener('click', () => {
        this.feedback = !this.feedback;
        fbBtn.setAttribute('aria-pressed', String(this.feedback));
        fbBtn.textContent = this.feedback ? 'Ice feedback on' : 'Ice feedback off';
        this.redraw();
      });
      $$('[data-clim]', root).forEach(b => b.addEventListener('click', () => {
        const s = this.scenarios[b.dataset.clim];
        if (!s) return;
        this.albedo = s.a / 100; this.eps = 1 - s.g / 100;
        this.albedoSlider.value = String(s.a); this.greenSlider.value = String(s.g);
        this.report();
      }));
      this.report();
    },
    temp() { const S = 1361, sigma = 5.670e-8; return Math.pow(S * (1 - this.albedo) / (4 * this.eps * sigma), 0.25); },
    report() {
      const T = this.temp(), C = T - 273.15, absorbed = 1361 * (1 - this.albedo) / 4;
      const icePct = Math.round(clamp((10 - C) / 45, 0, 0.95) * 100);
      if (this.out) this.out.textContent = `T ≈ ${C.toFixed(1)} °C (${T.toFixed(0)} K) · absorbed ${absorbed.toFixed(0)} W/m² · α = ${this.albedo.toFixed(2)} · ice cover ${icePct}%`;
      if (this.redraw) this.redraw();
    },
    frame(ctx, W, H, now, dt) {
      if (dt > 0 && this.feedback) {
        const C = this.temp() - 273.15;
        const ice = clamp((10 - C) / 45, 0, 0.95);
        const targetAlbedo = clamp(0.22 + 0.42 * ice, 0.10, 0.65);
        this.albedo += (targetAlbedo - this.albedo) * 0.025 * (dt / 16.7);
        this.albedoSlider.value = String(Math.round(this.albedo * 100));
        if (Math.floor(now / 160) !== this.tick) { this.tick = Math.floor(now / 160); this.report(); }
      }
      ctx.fillStyle = '#05070d'; ctx.fillRect(0, 0, W, H);
      const T = this.temp(), C = T - 273.15, wide = W > H;
      const ex = wide ? W * 0.6 : W / 2, ey = wide ? H / 2 : H * 0.56, R = Math.min(W, H) * 0.3;
      const t = reduce.matches ? 0 : now * 0.0006;
      for (let k = 0; k < 7; k++) {
        const y = ey - R * 0.8 + k * R * 0.27, prog = (t + k * 0.13) % 1, x0 = 0, x1 = ex - Math.sqrt(Math.max(0, R * R - (y - ey) ** 2));
        const x = x0 + (x1 - x0) * prog;
        ctx.strokeStyle = `rgba(${GOLD},.55)`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(Math.max(x0, x - 40), y); ctx.lineTo(x, y); ctx.stroke();
        if (k % Math.max(1, Math.round(1 / Math.max(0.05, this.albedo) / 1.5)) === 0 && prog > 0.92) glowDot(ctx, x1, y, 10, CREAM, 0.6);
      }
      const ice = clamp((10 - C) / 45, 0, 0.95);
      const sea = ctx.createRadialGradient(ex - R * 0.35, ey - R * 0.35, R * 0.1, ex, ey, R);
      sea.addColorStop(0, '#5f86d8'); sea.addColorStop(0.7, '#25407e'); sea.addColorStop(1, '#122046');
      ctx.fillStyle = sea; ctx.beginPath(); ctx.arc(ex, ey, R, 0, TAU); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(ex, ey, R, 0, TAU); ctx.clip();
      const spin = t * 0.4;
      ctx.fillStyle = C > 30 ? '#a8865a' : '#6f8f5a';
      [[0.1, -0.2, 0.32, 0.2], [-0.35, 0.15, 0.26, 0.3], [0.45, 0.35, 0.22, 0.16]].forEach(([u, v, a, b]) => {
        const x = ex + ((u + spin) % 2 - 1 + 1) * R * 0.9 - R * 0.9; ctx.beginPath(); ctx.ellipse(x, ey + v * R, a * R, b * R, 0.4, 0, TAU); ctx.fill();
      });
      ctx.fillStyle = 'rgba(240,248,255,.92)';
      const cap = R * (0.16 + ice * 0.9);
      [ey - R, ey + R].forEach(py => { ctx.beginPath(); ctx.ellipse(ex, py, R * (0.55 + ice * 0.6), cap, 0, 0, TAU); ctx.fill(); });
      ctx.restore();
      const green = clamp((1 - this.eps) / 0.5, 0, 1);
      ctx.globalCompositeOperation = 'lighter';
      glowDot(ctx, ex, ey, R * (1.12 + 0.2 * green), C > 30 ? PEACH : PERI, 0.18 + 0.3 * green);
      for (let k = 0; k < 9; k++) {
        const a = -Math.PI / 2 + (k - 4) * 0.28, prog = (t * 0.8 + k * 0.11) % 1, r0 = R * 1.02, r1 = R * (1.15 + 0.9 * prog);
        const back = (k / 9) < green * 0.8 && prog > 0.5;
        ctx.strokeStyle = back ? `rgba(${PEACH},.6)` : 'rgba(255,120,90,.5)'; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let s = 0; s <= 14; s++) { const rr = r0 + (r1 - r0) * s / 14, w = Math.sin(s * 1.4 + now * 0.01) * 3; ctx.lineTo(ex + Math.cos(a) * rr + Math.cos(a + Math.PI / 2) * w, ey + Math.sin(a) * rr + Math.sin(a + Math.PI / 2) * w); }
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(255,241,226,.88)'; ctx.font = '600 22px ui-monospace, monospace';
      ctx.fillText(`${C.toFixed(1)} °C`, wide ? W * 0.06 : W * 0.08, wide ? H * 0.16 : H * 0.12);
    }
  };

  /* ============ 10 ENGINEERING: a car's suspension, a damped spring ============ */
  const engineering = {
    presets: {
      luxury: { k: 14, c: 34 },
      balanced: { k: 24, c: 68 },
      critical: { k: 25, c: 100 },
      track: { k: 50, c: 110 },
      worn: { k: 22, c: 7 }
    },
    init(root) {
      this.out = $('[data-out]', root); this.k = 20; this.c = 3; this.m = 1;
      this.x = 0.6; this.v = 0; this.hist = []; this.since = 0; this.bumpX = 1.2;
      const kSlider = $('[data-stiff]', root), cSlider = $('[data-damp]', root);
      kSlider.addEventListener('input', e => { this.k = +e.target.value; this.report(); });
      cSlider.addEventListener('input', e => { this.c = e.target.value / 10; this.report(); });
      $$('[data-susp]', root).forEach(b => b.addEventListener('click', () => {
        const p = this.presets[b.dataset.susp];
        if (!p) return;
        this.k = p.k; this.c = p.c / 10;
        kSlider.value = String(p.k); cSlider.value = String(p.c);
        this.bump(); this.report();
      }));
      $('[data-bump]', root).addEventListener('click', () => this.bump());
      this.report();
    },
    bump() { this.x = 0.6; this.v = 0; this.since = 0; this.bumpX = 0; if (this.redraw) this.redraw(); },
    report() {
      const z = this.c / (2 * Math.sqrt(this.k * this.m)), f = Math.sqrt(this.k / this.m) / TAU;
      const kind = z < 0.98 ? 'underdamped (bounces)' : z <= 1.02 ? 'critically damped (fastest settle)' : 'overdamped (stiff return)';
      if (this.out) this.out.textContent = `Damping ratio ζ = c / 2√(km) = ${z.toFixed(2)} · ${kind} · f₀ = ${f.toFixed(2)} Hz`;
      if (this.redraw) this.redraw();
    },
    frame(ctx, W, H, now, dt) {
      if (dt > 0) {
        const h = 0.002, steps = Math.round(dt / 1000 / h);
        for (let s = 0; s < steps; s++) { const a = (-this.k * this.x - this.c * this.v) / this.m; this.v += a * h; this.x += this.v * h; }
        this.hist.push(this.x); if (this.hist.length > 360) this.hist.shift();
        this.since += dt; this.bumpX += dt * 0.0012;
        if (this.since > 5200) this.bump();
      }
      ctx.fillStyle = '#0a0809'; ctx.fillRect(0, 0, W, H);
      const wide = W > H, sx = wide ? W * 0.24 : W / 2, top = H * 0.16, rest = H * 0.52, wheel = H * 0.84;
      const y = rest + this.x * H * 0.22;
      ctx.strokeStyle = 'rgba(255,241,226,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, wheel + 26); ctx.lineTo(W, wheel + 26); ctx.stroke();
      if (this.bumpX < 1.1) {
        const bx = sx + 90 - this.bumpX * 190;
        ctx.strokeStyle = `rgba(${GOLD},.6)`; ctx.beginPath();
        ctx.moveTo(bx - 24, wheel + 26); ctx.quadraticCurveTo(bx, wheel + 10, bx + 24, wheel + 26); ctx.stroke();
      }
      ctx.fillStyle = '#1c1820'; ctx.strokeStyle = `rgba(${AMBER},.8)`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx, wheel, 26, 0, TAU); ctx.fill(); ctx.stroke();
      const coils = 9, sw = 22, y0 = y + 28, y1 = wheel - 26;
      ctx.strokeStyle = `rgba(${GOLD},.95)`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(sx - 30, y0);
      for (let i = 1; i <= coils * 2; i++) ctx.lineTo(sx - 30 + (i % 2 ? sw : -sw) * 0.5, y0 + (y1 - y0) * i / (coils * 2));
      ctx.lineTo(sx - 30, y1); ctx.stroke();
      ctx.fillStyle = `rgba(${PERI},.35)`; ctx.strokeStyle = `rgba(${PERI},.9)`; ctx.lineWidth = 2;
      ctx.fillRect(sx + 20, (y0 + y1) / 2 - 4, 20, y1 - (y0 + y1) / 2 + 4); ctx.strokeRect(sx + 20, (y0 + y1) / 2 - 4, 20, y1 - (y0 + y1) / 2 + 4);
      ctx.beginPath(); ctx.moveTo(sx + 30, y0); ctx.lineTo(sx + 30, (y0 + y1) / 2 + 6); ctx.stroke();
      const body = ctx.createLinearGradient(0, y - 30, 0, y + 30); body.addColorStop(0, `rgba(${CREAM},.95)`); body.addColorStop(1, `rgba(${AMBER},.85)`);
      ctx.fillStyle = body; ctx.beginPath(); ctx.roundRect(sx - 70, y - 26, 140, 54, 10); ctx.fill();
      const gx = wide ? W * 0.46 : W * 0.06, gw = wide ? W * 0.5 : W * 0.88, gy = wide ? H * 0.5 : top + 20, gh = H * 0.32;
      ctx.strokeStyle = 'rgba(255,241,226,.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + gw, gy); ctx.stroke();
      ctx.strokeStyle = `rgba(${PEACH},.95)`; ctx.lineWidth = 2; ctx.beginPath();
      this.hist.forEach((v, i) => { const X = gx + gw * i / 360, Y = gy + v * gh / 0.6 * 0.5; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
      ctx.stroke();
      if (this.hist.length) { ctx.globalCompositeOperation = 'lighter'; glowDot(ctx, gx + gw * (this.hist.length - 1) / 360, gy + this.hist[this.hist.length - 1] * gh / 0.6 * 0.5, 10, PEACH, 0.9); ctx.globalCompositeOperation = 'source-over'; }
    }
  };

  /* ============ 11 ROBOTICS: 3-DOF manipulator, Damped Least Squares IK & null-space collision avoidance ============ */
  const robotics = {
    L: [0.40, 0.34, 0.22], // link lengths in meters
    init(root, canvas) {
      this.out = $('[data-out]', root);
      this.q = [1.15, -1.05, -0.45];
      this.target = [0.54, 0.24];
      this.obs = { x: 0.24, y: 0.14, r: 0.105, on: true };
      this.mode = 'track';
      this.elbowSign = 1;
      this.gripper = 0.04; // jaw opening in m
      this.speed = 0.85;
      this.trail = [];
      this.pickT = 0;
      this.holding = false;
      this.blockPos = [-0.46, 0];

      choice(root, 'robomode', m => {
        this.mode = m;
        this.pickT = m === 'pick' ? 0.80 : 0;
        this.holding = false;
        this.blockPos = [-0.46, 0];
        this.trail = [];
        this.redraw();
      });
      const obsBtn = $('[data-obstacle]', root);
      obsBtn.addEventListener('click', () => {
        this.obs.on = !this.obs.on;
        obsBtn.setAttribute('aria-pressed', String(this.obs.on));
        obsBtn.textContent = this.obs.on ? 'Obstacle on' : 'Obstacle off';
        this.redraw();
      });
      $('[data-elbow]', root).addEventListener('click', () => {
        this.elbowSign *= -1;
        this.q[1] = -this.q[1] || 0.7 * this.elbowSign;
        this.redraw();
      });
      const gripBtn = $('[data-grip]', root);
      gripBtn.addEventListener('click', () => {
        const close = this.gripper > 0.02;
        this.gripper = close ? 0.008 : 0.042;
        gripBtn.setAttribute('aria-pressed', String(close));
        gripBtn.textContent = close ? 'Open gripper' : 'Close gripper';
        this.redraw();
      });
      $('[data-robospeed]', root).addEventListener('input', e => { this.speed = +e.target.value / 100; });

      this.dragWhat = null;
      const toWorld = (clientX, clientY) => {
        const r = canvas.getBoundingClientRect(), W = r.width, H = r.height;
        const sc = Math.min(W, H) * 0.72, bx = W / 2, by = H * 0.78;
        return [(clientX - r.left - bx) / sc, -(clientY - r.top - by) / sc];
      };
      canvas.addEventListener('pointerdown', e => {
        const w = toWorld(e.clientX, e.clientY);
        const dObs = this.obs.on ? Math.hypot(w[0] - this.obs.x, w[1] - this.obs.y) : Infinity;
        this.dragWhat = dObs < this.obs.r + 0.06 ? 'obs' : 'target';
        if (this.dragWhat === 'target') {
          this.mode = 'track';
          $$('[data-robomode]', root).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.robomode === 'track')));
          this.target = [clamp(w[0], -0.92, 0.92), clamp(w[1], 0.04, 0.94)];
        } else {
          this.obs.x = clamp(w[0], -0.7, 0.7); this.obs.y = clamp(w[1], 0.09, 0.75);
        }
        if (this.isPaused() || reduce.matches) { for (let k = 0; k < 10; k++) this.stepIK(20); this.report(); }
        canvas.setPointerCapture(e.pointerId);
        this.redraw();
      });
      canvas.addEventListener('pointermove', e => {
        if (!this.dragWhat) return;
        const w = toWorld(e.clientX, e.clientY);
        if (this.dragWhat === 'obs') {
          this.obs.x = clamp(w[0], -0.7, 0.7); this.obs.y = clamp(w[1], 0.09, 0.75);
        } else {
          this.target = [clamp(w[0], -0.92, 0.92), clamp(w[1], 0.04, 0.94)];
        }
        if (this.isPaused() || reduce.matches) { for (let k = 0; k < 6; k++) this.stepIK(20); this.report(); }
        this.redraw();
      });
      const up = () => { this.dragWhat = null; };
      canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
      this.report();
    },
    fk(q) {
      const [L1, L2, L3] = this.L;
      const a1 = q[0], a2 = a1 + q[1], a3 = a2 + q[2];
      const p0 = [0, 0];
      const p1 = [L1 * Math.cos(a1), L1 * Math.sin(a1)];
      const p2 = [p1[0] + L2 * Math.cos(a2), p1[1] + L2 * Math.sin(a2)];
      const p3 = [p2[0] + L3 * Math.cos(a3), p2[1] + L3 * Math.sin(a3)];
      return { pts: [p0, p1, p2, p3], a: [a1, a2, a3] };
    },
    jacobian(q) {
      const [L1, L2, L3] = this.L;
      const a1 = q[0], a2 = a1 + q[1], a3 = a2 + q[2];
      const s1 = L1 * Math.sin(a1), s2 = L2 * Math.sin(a2), s3 = L3 * Math.sin(a3);
      const c1 = L1 * Math.cos(a1), c2 = L2 * Math.cos(a2), c3 = L3 * Math.cos(a3);
      return [
        [-(s1 + s2 + s3), -(s2 + s3), -s3],
        [c1 + c2 + c3, c2 + c3, c3]
      ];
    },
    minObstacleClearance(pts) {
      if (!this.obs.on) return Infinity;
      let minD = Infinity;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
        const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1e-9;
        const t = clamp(((this.obs.x - x0) * dx + (this.obs.y - y0) * dy) / len2, 0, 1);
        const d = Math.hypot(x0 + t * dx - this.obs.x, y0 + t * dy - this.obs.y) - this.obs.r;
        minD = Math.min(minD, d);
      }
      return minD;
    },
    stepIK(dt) {
      if (this.mode === 'pick') {
        this.pickT = (this.pickT + dt * 0.00024 * this.speed) % 1;
        const u = this.pickT;
        const ax = -0.46, bx = 0.46, yLow = 0.04, yHigh = Math.max(0.56, this.obs.on ? this.obs.y + this.obs.r + 0.22 : 0.56);
        if (u < 0.22) {
          const s = ease(u / 0.22);
          this.target = [ax, yHigh + (yLow - yHigh) * s];
          this.gripper = 0.04; this.holding = false; this.blockPos = [ax, 0];
        } else if (u < 0.30) {
          this.target = [ax, yLow];
          this.gripper = 0.012; this.holding = true;
        } else if (u < 0.68) {
          const s = ease((u - 0.30) / 0.38);
          this.target = [ax + (bx - ax) * s, yLow + Math.sin(s * Math.PI) * (yHigh - yLow)];
          this.gripper = 0.012; this.holding = true;
        } else if (u < 0.78) {
          this.target = [bx, yLow];
          this.gripper = 0.04; this.holding = false; this.blockPos = [bx, 0];
        } else {
          const s = ease((u - 0.78) / 0.22);
          this.target = [bx + (ax - bx) * s, yLow + Math.sin(s * Math.PI) * (yHigh - yLow)];
          this.gripper = 0.04; this.holding = false; this.blockPos = [bx, 0];
        }
      }
      const subSteps = 4;
      const maxRate = 2.6 * this.speed * (dt / 1000);
      for (let s = 0; s < subSteps; s++) {
        const { pts } = this.fk(this.q);
        const ee = pts[3];
        const ex = this.target[0] - ee[0], ey = this.target[1] - ee[1];
        const J = this.jacobian(this.q);
        // 2x2 matrix A = J J^T + lambda^2 I
        const lam = 0.075;
        const a00 = J[0][0] ** 2 + J[0][1] ** 2 + J[0][2] ** 2 + lam * lam;
        const a01 = J[0][0] * J[1][0] + J[0][1] * J[1][1] + J[0][2] * J[1][2];
        const a11 = J[1][0] ** 2 + J[1][1] ** 2 + J[1][2] ** 2 + lam * lam;
        const det = a00 * a11 - a01 * a01 || 1e-9;
        const inv0 = (a11 * ex - a01 * ey) / det;
        const inv1 = (-a01 * ex + a00 * ey) / det;
        const dqTask = [
          J[0][0] * inv0 + J[1][0] * inv1,
          J[0][1] * inv0 + J[1][1] * inv1,
          J[0][2] * inv0 + J[1][2] * inv1
        ];
        // null-space gradient: elbow posture preference + obstacle clearance gradient
        const qRest = [1.05, -1.15 * this.elbowSign, -0.45 * this.elbowSign];
        const grad = [0, 1, 2].map(i => 0.14 * (qRest[i] - this.q[i]));
        if (this.obs.on) {
          const baseClr = this.minObstacleClearance(pts);
          if (baseClr < 0.14) {
            const eps = 0.01;
            const gain = baseClr < 0.04 ? 3.2 : 1.4;
            for (let i = 0; i < 3; i++) {
              const qp = [...this.q]; qp[i] += eps;
              const clrP = this.minObstacleClearance(this.fk(qp).pts);
              grad[i] += ((clrP - baseClr) / eps) * gain;
            }
          }
        }
        // project grad into null-space: grad - J^T (J J^T + lam^2 I)^-1 (J grad)
        const jg0 = J[0][0] * grad[0] + J[0][1] * grad[1] + J[0][2] * grad[2];
        const jg1 = J[1][0] * grad[0] + J[1][1] * grad[1] + J[1][2] * grad[2];
        const nInv0 = (a11 * jg0 - a01 * jg1) / det;
        const nInv1 = (-a01 * jg0 + a00 * jg1) / det;
        const stepScale = 0.45 / subSteps;
        for (let i = 0; i < 3; i++) {
          const nullTerm = grad[i] - (J[0][i] * nInv0 + J[1][i] * nInv1);
          const dq = clamp(dqTask[i] + nullTerm * 0.35, -maxRate, maxRate);
          this.q[i] = clamp(this.q[i] + dq * stepScale * 8, i === 0 ? 0.08 : -2.65, i === 0 ? Math.PI - 0.08 : 2.65);
        }
      }
      const fk = this.fk(this.q);
      if (this.holding) this.blockPos = [fk.pts[3][0], Math.max(0, fk.pts[3][1])];
      this.trail.push([...fk.pts[3]]);
      if (this.trail.length > 90) this.trail.shift();
    },
    report() {
      const { pts } = this.fk(this.q);
      const ee = pts[3], errMm = Math.hypot(this.target[0] - ee[0], this.target[1] - ee[1]) * 1000;
      const J = this.jacobian(this.q);
      const a00 = J[0][0] ** 2 + J[0][1] ** 2 + J[0][2] ** 2;
      const a01 = J[0][0] * J[1][0] + J[0][1] * J[1][1] + J[0][2] * J[1][2];
      const a11 = J[1][0] ** 2 + J[1][1] ** 2 + J[1][2] ** 2;
      const manip = Math.sqrt(Math.max(0, a00 * a11 - a01 * a01));
      const clr = this.obs.on ? `${(this.minObstacleClearance(pts) * 1000).toFixed(0)} mm` : '—';
      const deg = r => `${Math.round(r * 180 / Math.PI)}°`;
      if (this.out) this.out.textContent = `θ = (${deg(this.q[0])}, ${deg(this.q[1])}, ${deg(this.q[2])}) · err ${errMm.toFixed(1)} mm · clearance ${clr} · manipulability w = ${manip.toFixed(2)}`;
    },
    frame(ctx, W, H, now, dt) {
      if (dt > 0) {
        this.stepIK(dt);
        if (Math.floor(now / 140) !== this.tick) { this.tick = Math.floor(now / 140); this.report(); }
      }
      ctx.fillStyle = '#070b0d'; ctx.fillRect(0, 0, W, H);
      const sc = Math.min(W, H) * 0.72, bx = W / 2, by = H * 0.78;
      const toPx = ([x, y]) => [bx + x * sc, by - y * sc];
      // reachability workspace ring & tabletop
      const maxReach = (this.L[0] + this.L[1] + this.L[2]) * sc;
      ctx.strokeStyle = 'rgba(136,230,209,.1)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(bx, by, maxReach, Math.PI, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,241,226,.22)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, by + 10); ctx.lineTo(W, by + 10); ctx.stroke();

      // obstacle
      if (this.obs.on) {
        const [ox, oy] = toPx([this.obs.x, this.obs.y]), or = this.obs.r * sc;
        ctx.fillStyle = 'rgba(255,176,150,.14)'; ctx.strokeStyle = `rgba(${PEACH},.8)`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(ox, oy, or, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,241,226,.7)'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText('obstacle', ox, oy + 3);
      }

      // carried / staged payload block in pick & place mode (sits flush on tabletop at y = 0)
      if (this.mode === 'pick') {
        const [px, py] = toPx(this.blockPos);
        ctx.fillStyle = `rgba(${GOLD},.9)`; ctx.fillRect(px - 10, py - 10, 20, 20);
      }

      // end-effector trail
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 1; k < this.trail.length; k++) {
        const p0 = toPx(this.trail[k - 1]), p1 = toPx(this.trail[k]);
        ctx.strokeStyle = `rgba(${MINT},${(k / this.trail.length) * 0.55})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
      }

      // target crosshair
      const [tx, ty] = toPx(this.target);
      glowDot(ctx, tx, ty, 15, GOLD, 0.55);
      ctx.strokeStyle = `rgba(${GOLD},.9)`; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(tx, ty, 9, 0, TAU); ctx.moveTo(tx - 14, ty); ctx.lineTo(tx + 14, ty); ctx.moveTo(tx, ty - 14); ctx.lineTo(tx, ty + 14); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';

      // robot base + links + joints + parallel-jaw gripper
      const { pts, a } = this.fk(this.q);
      const pxPts = pts.map(toPx);
      ctx.fillStyle = '#1b2226'; ctx.strokeStyle = `rgba(${CREAM},.5)`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(bx - 28, by - 6, 56, 16, 5); ctx.fill(); ctx.stroke();
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const [x0, y0] = pxPts[i], [x1, y1] = pxPts[i + 1];
        ctx.strokeStyle = i === 0 ? `rgba(${PERI},.9)` : i === 1 ? `rgba(${MINT},.92)` : `rgba(${GOLD},.95)`;
        ctx.lineWidth = 12 - i * 2.5;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.strokeStyle = 'rgba(12,16,20,.65)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
      // parallel jaw gripper oriented along a[2]
      const [ex, ey] = pxPts[3], theta = -a[2], jaw = clamp(this.gripper * sc, 5, 22);
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(theta);
      ctx.strokeStyle = `rgba(${CREAM},.92)`; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -jaw); ctx.lineTo(14, -jaw);
      ctx.moveTo(0, jaw); ctx.lineTo(14, jaw);
      ctx.moveTo(0, -jaw); ctx.lineTo(0, jaw);
      ctx.stroke(); ctx.restore();

      pxPts.slice(0, 3).forEach(([x, y]) => {
        ctx.fillStyle = '#0e1418'; ctx.strokeStyle = `rgba(${CREAM},.9)`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill(); ctx.stroke();
      });
    }
  };

  /* ---------- presentation: title, reveals, and a world menu that follows you ---------- */
  const h1 = $('.sci .dp-head h1');
  if (h1 && !reduce.matches) {
    let wi = 0;
    const wrap = node => {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(part); return; }
          const w = document.createElement('span'); w.className = 'sci-word'; w.style.setProperty('--wi', wi++); w.textContent = part; frag.append(w);
        });
        node.replaceWith(frag);
      } else if (node.nodeType === 1) { node.classList.add('sci-word'); node.style.setProperty('--wi', wi++); }
    };
    Array.from(h1.childNodes).forEach(wrap);
    h1.classList.add('sci-title-in');
  }
  if (!reduce.matches && 'IntersectionObserver' in window) {
    const rv = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      $$('.sci-rv', e.target).forEach(el => el.classList.add('in'));
      rv.unobserve(e.target);
    }), { rootMargin: '0px 0px -12% 0px' });
    $$('.sci-world').forEach(world => {
      ['.sci-head', '.sci-stage', '.sci-controls', '.sci-out', '.sci-explain'].forEach((sel, k) => {
        const el = $(sel, world); if (!el) return;
        el.style.setProperty('--d', (k === 1 ? 60 : k * 110) + 'ms');
        el.classList.add('sci-rv');
      });
      rv.observe(world);
    });
  }
  const navLinks = $$('.sci-nav a');
  if (navLinks.length && 'IntersectionObserver' in window) {
    const nav = $('.sci-nav');
    const spy = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      navLinks.forEach(a => {
        const on = a.getAttribute('href') === '#' + e.target.id;
        a.classList.toggle('on', on);
        if (on) { a.setAttribute('aria-current', 'true'); nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2, behavior: reduce.matches ? 'auto' : 'smooth' }); }
        else a.removeAttribute('aria-current');
      });
    }), { rootMargin: '-45% 0px -50% 0px' });
    $$('.sci-world').forEach(w => spy.observe(w));
  }

  /* ---------- wire everything up ---------- */
  const worlds = { intro, physics, chemistry, maths, geometry, biology, quantum, astronomy, cs, earth, engineering, robotics };
  $$('[data-world]').forEach(root => { const w = worlds[root.dataset.world]; if (w) mount(root, w); });
})();

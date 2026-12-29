/* The opening of the main page, about three seconds long.
   A point of light blooms into a real 3d z² electron cloud, collapses with a soft shockwave into the R mark,
   then the R mark arcs cleanly into the navbar emblem while "Razib" and "Miah" glide independently onto the
   hero headline above the portrait with a zero-blink cross-dissolve handoff.
   It draws everything from the clock, needs no library, and any click, key or scroll skips it.
   The <html> class "intro" is set in the page head only when it should play; without it this file does nothing. */
(() => {
  'use strict';
  const root = document.documentElement, box = document.getElementById('intro');
  if (!box) return;
  if (!root.classList.contains('intro')) { box.remove(); return; }
  const canvas = box.querySelector('canvas'), ctx = canvas.getContext('2d'), mark = box.querySelector('.in-mark'),
    name = box.querySelector('.in-name'), veil = box.querySelector('.in-veil'), role = box.querySelector('.in-role');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const out = v => 1 - (1 - v) ** 3;
  const outQuint = v => 1 - (1 - v) ** 5;
  const inOut = v => v < .5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2;
  const small = innerWidth < 600, size = small ? 140 : 182, side = Math.min(size * 4.6, Math.max(innerWidth, innerHeight));
  const dpr = Math.min(devicePixelRatio || 1, 2), COUNT = small ? 1300 : 2800;
  box.style.setProperty('--in-size', size + 'px');
  canvas.style.width = canvas.style.height = side + 'px';
  canvas.width = canvas.height = Math.round(side * dpr);

  // Subtle concentric focus halo + dual orbital instrument ring behind the R mark.
  const stage = box.querySelector('.in-stage');
  const halo = document.createElement('span');
  halo.className = 'in-halo';
  halo.setAttribute('aria-hidden', 'true');
  stage?.prepend(halo);
  const meter = document.createElement('span');
  meter.className = 'in-meter';
  meter.setAttribute('aria-hidden', 'true');
  box.append(meter);

  // Subtle metallic glint sweep overlay inside the R stage right after formation.
  const sheen = document.createElement('span');
  sheen.className = 'in-sheen';
  sheen.setAttribute('aria-hidden', 'true');
  stage?.append(sheen);

  // Where each particle ends: points picked inside the mark's own paths.
  function targets() {
    const px = 192, pad = document.createElement('canvas'), g = pad.getContext('2d', { willReadFrequently: true });
    pad.width = pad.height = px;
    g.scale(px / 64, px / 64);
    mark.querySelectorAll('.in-solid').forEach(p => g.fill(new Path2D(p.getAttribute('d'))));
    const data = g.getImageData(0, 0, px, px).data, inside = [];
    for (let i = 0; i < px * px; i += 1) if (data[i * 4 + 3] > 128) inside.push([(i % px) / px - .5, Math.floor(i / px) / px - .5]);
    return inside;
  }
  // One point of the 3d z² orbital cloud: distance from r⁶·e^(-r), angle from (3cos²θ - 1)².
  function cloudPoint() {
    let u, r = 0;
    do { u = Math.random() * 2 - 1; } while (Math.random() * 4 > (3 * u * u - 1) ** 2);
    for (let i = 0; i < 7; i += 1) r -= Math.log(1 - Math.random());
    const a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    r *= .135;
    return [r * s * Math.cos(a), r * u, r * s * Math.sin(a)];
  }
  const inside = targets();
  const TINTS = ['#FFE6C2', '#F4C98B', '#F4C98B', '#EE8A6C', '#F48FB1', '#A98BFF', '#5EEAD4'];
  const bits = Array.from({ length: COUNT }, (_, i) => {
    const [x, y, z] = cloudPoint(), [tx, ty] = inside[Math.floor(Math.random() * inside.length)] || [0, 0];
    return { x, y, z, tx, ty, wait: Math.random() * .26 + (ty + .5) * .15, turn: (Math.random() - .5) * 1.45, big: Math.random() < .13 ? 2.85 : 1.55, tint: i % TINTS.length };
  }).sort((a, b) => a.tint - b.tint);

  // Quiet background stardust motes giving the espresso void depth from frame 1.
  const DUST_COUNT = small ? 56 : 112;
  const dust = Array.from({ length: DUST_COUNT }, (_, i) => {
    const a = Math.random() * Math.PI * 2;
    const rad = (.36 + Math.random() * .96) * size;
    return { a, rad, spd: (.06 + Math.random() * .16) * (i % 2 ? 1 : -1), sz: .9 + Math.random() * 1.5, ph: Math.random() * Math.PI * 2, tint: i % TINTS.length };
  });

  // Sparks emitted during lift-off so the particle field dissolves organically into the flying mark & iris.
  const BURST_COUNT = small ? 64 : 130;
  const burst = Array.from({ length: BURST_COUNT }, (_, i) => {
    const a = Math.random() * Math.PI * 2;
    const spd = (.42 + Math.random() * 1.18) * size;
    return { a, spd, sz: 1.2 + Math.random() * 2.1, lift: (Math.random() - .62) * size * .52, tint: i % TINTS.length };
  });

  const T = { fall: .94, form: 1.62, name: 1.70, leave: 2.74, extra: 1.15 };
  let clock = 0, last = 0, formed = false, named = false, left = false;
  const photo = document.getElementsByClassName('portrait');

  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, side * dpr / 2, side * dpr / 2);
    ctx.clearRect(-side / 2, -side / 2, side, side);
    ctx.globalCompositeOperation = 'lighter';

    // Gentle orbital dust field visible from frame 1.
    const dustFade = clamp(t * 2.4) * (1 - clamp((t - (T.leave - .05)) / .55));
    if (dustFade > .01) {
      for (const m of dust) {
        const ang = m.a + t * m.spd;
        const dx = Math.cos(ang) * m.rad;
        const dy = Math.sin(ang) * m.rad * .68;
        ctx.fillStyle = TINTS[m.tint];
        ctx.globalAlpha = dustFade * (.14 + .18 * (0.5 + 0.5 * Math.sin(t * 2.6 + m.ph)));
        ctx.fillRect(dx - m.sz / 2, dy - m.sz / 2, m.sz, m.sz);
      }
    }

    // Precision faint equatorial ellipse tracking the spinning z² cloud.
    const orbitAlpha = clamp(t * 2.2) * (1 - clamp((t - T.form) / .38)) * .22;
    if (orbitAlpha > .005) {
      ctx.save();
      ctx.rotate(-.21 + Math.sin(t * .7) * .04);
      ctx.beginPath();
      ctx.ellipse(0, 0, size * .86, size * .26, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#F4C98B';
      ctx.lineWidth = .9;
      ctx.setLineDash([4, 9]);
      ctx.lineDashOffset = -t * 24;
      ctx.globalAlpha = orbitAlpha;
      ctx.stroke();
      ctx.restore();
    }

    const open = out(clamp(t / .90)), spin = t * 1.32 + .48, tilt = .5 + Math.sin(t * .92) * .15;
    const cs = Math.cos(spin), sn = Math.sin(spin), ct = Math.cos(tilt), st = Math.sin(tilt);
    const gone = clamp((t - T.form) / .44);
    let tint = -1;
    for (const b of bits) {
      const fall = inOut(clamp((t - T.fall - b.wait) / .48));
      const x1 = b.x * cs - b.z * sn, z1 = b.x * sn + b.z * cs, y1 = b.y * ct - z1 * st, z2 = b.y * st + z1 * ct;
      const near = 1 / (1 + z2 * .16), a = b.turn * Math.sin(fall * Math.PI);
      let x = x1 * near * open * size * .84, y = y1 * near * open * size * .84;
      x += (b.tx * size - x) * fall; y += (b.ty * size - y) * fall;
      const c = Math.cos(a), s = Math.sin(a), r = b.big * (1 - fall * .12);
      if (b.tint !== tint) { tint = b.tint; ctx.fillStyle = TINTS[tint]; }
      ctx.globalAlpha = clamp(t * 4) * (1 - gone) * (.5 + clamp(near - .72) * .95 + fall * .26);
      ctx.fillRect(x * c - y * s - r / 2, x * s + y * c - r / 2, r, r);
    }

    // Seed spark & warm collapse bloom.
    const seed = 1 - clamp((t - .1) / .78), flash = Math.sin(clamp((t - T.form + .2) / .74) * Math.PI);
    for (const [power, reach] of [[seed, size * .36], [flash * .62, size * 1.3]]) {
      if (power <= .01) continue;
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
      glow.addColorStop(0, 'rgba(255,244,224,.96)');
      glow.addColorStop(.24, 'rgba(244,190,124,.46)');
      glow.addColorStop(.58, 'rgba(169,139,255,.15)');
      glow.addColorStop(.82, 'rgba(94,234,212,.06)');
      glow.addColorStop(1, 'rgba(238,122,100,0)');
      ctx.globalAlpha = power;
      ctx.fillStyle = glow;
      ctx.fillRect(-reach, -reach, reach * 2, reach * 2);
    }

    // Double concentric measurement shockwaves (primary warm gold + harmonic teal/violet ring).
    const wave1 = clamp((t - (T.form - .14)) / .76);
    if (wave1 > 0 && wave1 < 1) {
      const r1 = size * (.26 + outQuint(wave1) * 1.32);
      ctx.beginPath();
      ctx.arc(0, 0, r1, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(244,201,139,1)';
      ctx.lineWidth = Math.max(.6, 2.4 * (1 - wave1));
      ctx.globalAlpha = (1 - wave1) * .62;
      ctx.stroke();
    }
    const wave2 = clamp((t - (T.form - .02)) / .92);
    if (wave2 > 0 && wave2 < 1) {
      const r2 = size * (.22 + outQuint(wave2) * 1.62);
      ctx.beginPath();
      ctx.arc(0, 0, r2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(94,234,212,1)';
      ctx.lineWidth = Math.max(.5, 1.5 * (1 - wave2));
      ctx.globalAlpha = (1 - wave2) * .38;
      ctx.stroke();
    }

    meter.style.setProperty('--in-p', clamp(t / T.leave).toFixed(4));
  }

  function drawLeaveBurst() {
    const start = performance.now(), dur = 640;
    (function tick(now) {
      if (!canvas.isConnected) return;
      const p = clamp((now - start) / dur);
      const e = outQuint(p);
      ctx.setTransform(dpr, 0, 0, dpr, side * dpr / 2, side * dpr / 2);
      ctx.clearRect(-side / 2, -side / 2, side, side);
      ctx.globalCompositeOperation = 'lighter';
      for (const sp of burst) {
        const x = Math.cos(sp.a) * sp.spd * e;
        const y = Math.sin(sp.a) * sp.spd * .82 * e + sp.lift * e;
        ctx.fillStyle = TINTS[sp.tint];
        ctx.globalAlpha = (1 - p) * .72;
        const r = sp.sz * (1 - p * .45);
        ctx.fillRect(x - r / 2, y - r / 2, r, r);
      }
      if (p < 1) requestAnimationFrame(tick);
      else canvas.remove();
    })(start);
  }

  // Exact glyph-bounds rect (zero line-box/padding offset) so flight aligns subpixel-tight.
  function textBox(el) {
    const r = document.createRange();
    r.selectNodeContents(el);
    return r.getBoundingClientRect();
  }

  function done() {
    clearTimeout(limit);
    root.classList.remove('intro', 'intro-open', 'intro-logo-in', 'intro-name-in');
    document.querySelectorAll('main .roles span.is-role-landed').forEach(el => el.classList.remove('is-role-landed'));
    box.remove();
    SKIP.forEach(type => removeEventListener(type, skip, true));
  }

  // Fly an element along a silky multi-point arc locked around its exact glyph center, using a smooth
  // S-curve deceleration (gentle launch, graceful float, soft magnetic settle — zero snap).
  function flyArc(el, fromRect, toRect, { duration, delay = 0, arcX = 0, arcY = 0, bank = 0, scaleBy = 'width', easing = 'cubic-bezier(.36,0,.12,1)', fadeStart = 0.80 } = {}) {
    const elRect = el.getBoundingClientRect();
    const ox = fromRect.left - elRect.left + fromRect.width / 2;
    const oy = fromRect.top - elRect.top + fromRect.height / 2;
    el.style.transformOrigin = `${ox.toFixed(2)}px ${oy.toFixed(2)}px`;
    const dx = (toRect.left + toRect.width / 2) - (fromRect.left + fromRect.width / 2);
    const dy = (toRect.top + toRect.height / 2) - (fromRect.top + fromRect.height / 2);
    const scW = fromRect.width > 0 ? toRect.width / fromRect.width : 1;
    const scH = fromRect.height > 0 ? toRect.height / fromRect.height : scW;
    const sc = scaleBy === 'height' ? scH : scW;
    const p1Sc = 1 + (sc - 1) * .20;
    const p2Sc = 1 + (sc - 1) * .56;
    const p3Sc = 1 + (sc - 1) * .88;
    const keyframes = [
      { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', opacity: 1, offset: 0 },
      { transform: `translate3d(${(dx * .18 + arcX * .55).toFixed(2)}px,${(dy * .18 + arcY * .55).toFixed(2)}px,0) scale(${p1Sc.toFixed(4)}) rotate(${(bank * .65).toFixed(2)}deg)`, opacity: 1, offset: .22 },
      { transform: `translate3d(${(dx * .50 + arcX).toFixed(2)}px,${(dy * .50 + arcY).toFixed(2)}px,0) scale(${p2Sc.toFixed(4)}) rotate(${bank.toFixed(2)}deg)`, opacity: 1, offset: .48 },
      { transform: `translate3d(${(dx * .84 + arcX * .28).toFixed(2)}px,${(dy * .84 + arcY * .28).toFixed(2)}px,0) scale(${p3Sc.toFixed(4)}) rotate(${(bank * .22).toFixed(2)}deg)`, opacity: 1, offset: fadeStart },
      { transform: `translate3d(${dx.toFixed(2)}px,${dy.toFixed(2)}px,0) scale(${sc.toFixed(4)}) rotate(0deg)`, opacity: 0, offset: 1 }
    ];
    return el.animate(keyframes, { duration, delay, easing, fill: 'forwards' });
  }

  function leave() {
    if (left) return;
    left = true;
    box.classList.add('is-formed', 'is-named');
    drawLeaveBurst();
    root.classList.add('intro-open');
    dispatchEvent(new Event('intro:open'));

    const logo = document.querySelector('.nav .brand-svg');
    const brandTile = document.querySelector('.nav .brand-mark');
    const title = document.querySelector('main .hero-name');
    const titleGrad = title?.querySelector('.grad');
    if (scrollY > 40 || !logo || !title || !box.animate) {
      box.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: 'forwards' });
      setTimeout(done, 400);
      return;
    }

    const markFrom = mark.getBoundingClientRect();
    const markTo = logo.getBoundingClientRect();
    const nameFrom = textBox(name);
    const nameTo = textBox(title);

    // Fly each role title + icon from .in-role one by one straight onto its matching hero pill.
    const roleSrcs = role ? Array.from(role.querySelectorAll('span')) : [];
    const roleDsts = Array.from(document.querySelectorAll('main .roles span'));
    if (role) {
      role.querySelectorAll('i').forEach((dot, idx) => {
        dot.animate(
          [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.2)' }],
          { duration: 240, delay: idx * 60, easing: 'ease-out', fill: 'forwards' }
        );
      });
    }
    let maxRoleEnd = 1380;
    if (roleSrcs.length && roleDsts.length) {
      roleSrcs.forEach((srcEl, i) => {
        const dstEl = roleDsts[i];
        if (!dstEl) return;
        const fromR = srcEl.getBoundingClientRect();
        const toR = dstEl.getBoundingClientRect();
        if (fromR.width < 4 || toR.width < 4) {
          setTimeout(() => dstEl.classList.add('is-role-landed'), 400 + i * 160);
          return;
        }
        const delay = 210 + i * 165;
        const duration = 900 + i * 48;
        const arcX = small ? (i - 1) * 14 : [-42, -8, 28][i] || 0;
        const arcY = small ? -18 - i * 8 : [-34, -46, -24][i] || -28;
        const bank = [-2.6, 1.8, -1.6][i] || 0;
        flyArc(srcEl, fromR, toR, {
          duration,
          delay,
          arcX,
          arcY,
          bank,
          scaleBy: 'height',
          easing: 'cubic-bezier(.34,0,.1,1)',
          fadeStart: .78
        });
        const landAt = delay + Math.round(duration * .74);
        maxRoleEnd = Math.max(maxRoleEnd, delay + duration + 160);
        setTimeout(() => dstEl.classList.add('is-role-landed'), landAt);
      });
    } else if (role) {
      role.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' });
    }

    // 1) R mark arcs smoothly into the navbar emblem and kisses it with a soft sheen pulse.
    flyArc(mark, markFrom, markTo, {
      duration: 1080,
      arcX: small ? -10 : -28,
      arcY: small ? -16 : -30,
      bank: -9,
      scaleBy: 'width',
      easing: 'cubic-bezier(.38,0,.12,1)',
      fadeStart: .78
    });
    setTimeout(() => {
      root.classList.add('intro-logo-in');
      if (brandTile) {
        brandTile.classList.remove('is-landed');
        void brandTile.offsetWidth;
        brandTile.classList.add('is-landed');
        setTimeout(() => brandTile.classList.remove('is-landed'), 920);
      }
    }, 840);

    // 2) "Razib" and "Miah" glide independently along a velvety S-curve onto main .hero-name.
    const findText = node => {
      if (!node) return null;
      if (node.nodeType === 3 && node.textContent.trim()) return node;
      for (const ch of node.childNodes) {
        const hit = findText(ch);
        if (hit) return hit;
      }
      return null;
    };
    const inWords = name.querySelectorAll('.in-word');
    const firstWordEl = inWords[0];
    const lastWordEl = inWords[1];
    let flewWords = false;
    try {
      const firstText = findText(title.firstChild === titleGrad ? null : title.firstChild);
      const gradText = findText(titleGrad);
      if (firstWordEl && lastWordEl && firstText && gradText) {
        const r1 = document.createRange();
        const r1Len = firstText.textContent.trimEnd().length;
        r1.setStart(firstText, 0);
        r1.setEnd(firstText, Math.max(0, r1Len));
        const r2 = document.createRange();
        const r2Len = gradText.textContent.trimEnd().length;
        r2.setStart(gradText, 0);
        r2.setEnd(gradText, Math.max(0, r2Len));
        const t1 = r1.getBoundingClientRect();
        const t2 = r2.getBoundingClientRect();
        const f1 = textBox(firstWordEl);
        const f2 = textBox(lastWordEl);
        if (t1.width > 10 && t2.width > 10 && f1.width > 5 && f2.width > 5) {
          flyArc(firstWordEl, f1, t1, {
            duration: 1120,
            delay: 40,
            arcX: -12,
            arcY: -22,
            bank: -1.4,
            scaleBy: 'width',
            easing: 'cubic-bezier(.36,0,.12,1)',
            fadeStart: .76
          });
          flyArc(lastWordEl, f2, t2, {
            duration: 1180,
            delay: 95,
            arcX: 14,
            arcY: -26,
            bank: 1.4,
            scaleBy: 'width',
            easing: 'cubic-bezier(.36,0,.12,1)',
            fadeStart: .76
          });
          flewWords = true;
        }
      }
    } catch {}
    if (!flewWords) {
      flyArc(name, nameFrom, nameTo, { duration: 1140, delay: 50, arcY: -24, scaleBy: 'width', fadeStart: .76 });
    }

    // Long, overlapping cross-dissolve so the real headline glides into view with zero snap or pop.
    setTimeout(() => {
      root.classList.add('intro-name-in');
      title.classList.add('is-landed');
      setTimeout(() => title.classList.remove('is-landed'), 900);
    }, 890);

    // 3) Iris veil opens gently outward from the portrait ring.
    const irisMs = 1140;
    const ring = document.querySelector('.portrait-ring')?.getBoundingClientRect();
    veil.style.setProperty('--in-x', (ring ? ring.left + ring.width / 2 : innerWidth / 2) + 'px');
    veil.style.setProperty('--in-y', (ring ? Math.min(innerHeight, ring.top + ring.height / 2) : innerHeight / 2) + 'px');
    veil.classList.add('is-iris');
    const far = Math.hypot(innerWidth, innerHeight), begun = performance.now();
    (function iris(now) {
      const p = clamp((now - begun) / irisMs);
      veil.style.setProperty('--in-r', (inOut(p) * far).toFixed(1) + 'px');
      if (p < 1 && box.isConnected) requestAnimationFrame(iris);
    })(begun);

    setTimeout(done, Math.max(1380, maxRoleEnd));
  }

  function skip() { leave(); }
  const SKIP = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
  SKIP.forEach(type => addEventListener(type, skip, { capture: true, passive: true }));
  const limit = setTimeout(done, 6500);   // whatever happens, the page is never left covered

  (function frame(now) {
    if (left || !box.isConnected) return;
    clock += Math.min(.045, last ? (now - last) / 1000 : 0);
    last = now;
    draw(clock);
    if (!formed && clock >= T.form) { formed = true; box.classList.add('is-formed'); }
    if (!named && clock >= T.name) { named = true; box.classList.add('is-named'); }
    const ready = document.readyState !== 'loading' && photo[0]?.complete !== false;
    if (clock >= T.leave && (ready || clock >= T.leave + T.extra)) leave();
    else requestAnimationFrame(frame);
  })(0);
})();

/* The opening of the main page, about three seconds long.
   A point of light opens into a real electron cloud (the 3d z² orbital, sampled from its probability), the cloud is
   "measured" and collapses into the R mark, then the mark flies to the menu and the name to its place in the hero.
   It draws everything from the clock, needs no library, and any click, key or scroll skips it.
   The <html> class "intro" is set in the page head only when it should play; without it this file does nothing. */
(() => {
  'use strict';
  const root = document.documentElement, box = document.getElementById('intro');
  if (!box) return;
  if (!root.classList.contains('intro')) { box.remove(); return; }
  const canvas = box.querySelector('canvas'), ctx = canvas.getContext('2d'), mark = box.querySelector('.in-mark'),
    name = box.querySelector('.in-name'), veil = box.querySelector('.in-veil');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const out = v => 1 - (1 - v) ** 3, inOut = v => v < .5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2;
  const small = innerWidth < 600, size = small ? 136 : 176, side = Math.min(size * 4.4, Math.max(innerWidth, innerHeight));
  const dpr = Math.min(devicePixelRatio || 1, 2), COUNT = small ? 1200 : 2600;
  box.style.setProperty('--in-size', size + 'px');
  canvas.style.width = canvas.style.height = side + 'px';
  canvas.width = canvas.height = Math.round(side * dpr);

  // Where each particle ends: points picked at random inside the mark's own shapes.
  function targets() {
    const px = 192, pad = document.createElement('canvas'), g = pad.getContext('2d', { willReadFrequently: true });
    pad.width = pad.height = px;
    g.scale(px / 64, px / 64);
    mark.querySelectorAll('.in-solid').forEach(p => g.fill(new Path2D(p.getAttribute('d'))));
    const data = g.getImageData(0, 0, px, px).data, inside = [];
    for (let i = 0; i < px * px; i += 1) if (data[i * 4 + 3] > 128) inside.push([(i % px) / px - .5, Math.floor(i / px) / px - .5]);
    return inside;
  }
  // One point of the 3d z² cloud: distance from r⁶·e^(-r), direction from (3cos²θ - 1)².
  function cloudPoint() {
    let u, r = 0;
    do { u = Math.random() * 2 - 1; } while (Math.random() * 4 > (3 * u * u - 1) ** 2);
    for (let i = 0; i < 7; i += 1) r -= Math.log(1 - Math.random());
    const a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    r *= .135;
    return [r * s * Math.cos(a), r * u, r * s * Math.sin(a)];
  }
  const inside = targets(), TINTS = ['#FFE6C2', '#F4C98B', '#F4C98B', '#EE8A6C', '#F48FB1', '#A98BFF'];
  const bits = Array.from({ length: COUNT }, (_, i) => {
    const [x, y, z] = cloudPoint(), [tx, ty] = inside[Math.floor(Math.random() * inside.length)] || [0, 0];
    return { x, y, z, tx, ty, wait: Math.random() * .26 + (ty + .5) * .16, turn: (Math.random() - .5) * 1.5, big: Math.random() < .12 ? 2.6 : 1.55, tint: i % TINTS.length };
  }).sort((a, b) => a.tint - b.tint);   // same colours together, so the brush colour changes only a few times

  const T = { fall: 1.0, form: 1.72, name: 1.78, leave: 2.85, extra: 1.2 };
  let clock = 0, last = 0, formed = false, named = false, left = false;
  const photo = document.getElementsByClassName('portrait');

  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, side * dpr / 2, side * dpr / 2);
    ctx.clearRect(-side / 2, -side / 2, side, side);
    ctx.globalCompositeOperation = 'lighter';
    const open = out(clamp(t / .95)), spin = t * 1.25 + .5, tilt = .5 + Math.sin(t * .9) * .16;
    const cs = Math.cos(spin), sn = Math.sin(spin), ct = Math.cos(tilt), st = Math.sin(tilt);
    const gone = clamp((t - T.form) / .45);
    let tint = -1;
    for (const b of bits) {
      const fall = inOut(clamp((t - T.fall - b.wait) / .5));
      const x1 = b.x * cs - b.z * sn, z1 = b.x * sn + b.z * cs, y1 = b.y * ct - z1 * st, z2 = b.y * st + z1 * ct;
      const near = 1 / (1 + z2 * .16), a = b.turn * Math.sin(fall * Math.PI);
      let x = x1 * near * open * size * .82, y = y1 * near * open * size * .82;
      x += (b.tx * size - x) * fall; y += (b.ty * size - y) * fall;
      const c = Math.cos(a), s = Math.sin(a), r = b.big * (1 - fall * .15);
      if (b.tint !== tint) { tint = b.tint; ctx.fillStyle = TINTS[tint]; }
      ctx.globalAlpha = clamp(t * 4) * (1 - gone) * (.5 + clamp(near - .72) * .9 + fall * .2);
      ctx.fillRect(x * c - y * s - r / 2, x * s + y * c - r / 2, r, r);
    }
    // the first point of light, and the soft flash when the cloud becomes the mark
    const seed = 1 - clamp((t - .1) / .8), flash = Math.sin(clamp((t - T.form + .2) / .75) * Math.PI);
    for (const [power, reach] of [[seed, size * .32], [flash * .5, size * 1.15]]) {
      if (power <= .01) continue;
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
      glow.addColorStop(0, 'rgba(255,236,206,.95)'); glow.addColorStop(.25, 'rgba(244,190,124,.4)'); glow.addColorStop(1, 'rgba(238,122,100,0)');
      ctx.globalAlpha = power; ctx.fillStyle = glow; ctx.fillRect(-reach, -reach, reach * 2, reach * 2);
    }
  }

  function textBox(el) { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); }
  function done() {
    clearTimeout(limit);
    root.classList.remove('intro', 'intro-open');
    box.remove();
    SKIP.forEach(type => removeEventListener(type, skip, true));
  }
  function leave() {
    if (left) return;
    left = true;
    box.classList.add('is-formed', 'is-named');
    ctx.clearRect(-side, -side, side * 2, side * 2);
    canvas.remove();
    root.classList.add('intro-open');
    dispatchEvent(new Event('intro:open'));   // the hero's own entrance waits for this (motion-system.js)
    const logo = document.querySelector('.nav .brand-svg'), title = document.querySelector('main .hero-name');
    const ease = 'cubic-bezier(.7,0,.16,1)', ms = 860;
    const fly = (el, from, to) => el.animate([{ transform: 'none' }, { transform: `translate(${to.left + to.width / 2 - from.left - from.width / 2}px,${to.top + to.height / 2 - from.top - from.height / 2}px) scale(${to.width / from.width})` }], { duration: ms, easing: ease, fill: 'forwards' });
    if (scrollY > 40 || !logo || !title || !box.animate) {
      box.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' });
      setTimeout(done, 360);
      return;
    }
    fly(mark, mark.getBoundingClientRect(), logo.getBoundingClientRect());
    fly(name, textBox(name), textBox(title));
    box.querySelector('.in-role').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    // the veil opens like an iris from the middle of the portrait
    const ring = document.querySelector('.portrait-ring')?.getBoundingClientRect();
    veil.style.setProperty('--in-x', (ring ? ring.left + ring.width / 2 : innerWidth / 2) + 'px');
    veil.style.setProperty('--in-y', (ring ? Math.min(innerHeight, ring.top + ring.height / 2) : innerHeight / 2) + 'px');
    veil.classList.add('is-iris');
    const far = Math.hypot(innerWidth, innerHeight), begun = performance.now();
    (function iris(now) {
      const p = clamp((now - begun) / ms);
      veil.style.setProperty('--in-r', (inOut(p) * far).toFixed(1) + 'px');
      if (p < 1 && box.isConnected) requestAnimationFrame(iris);
    })(begun);
    setTimeout(done, ms + 40);   // a timer, not the last frame: frames can stall while the page is still loading
  }
  function skip() { leave(); }
  const SKIP = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
  SKIP.forEach(type => addEventListener(type, skip, { capture: true, passive: true }));
  const limit = setTimeout(done, 6500);   // whatever happens, the page is never left covered

  (function frame(now) {
    if (left || !box.isConnected) return;
    // A busy moment while the page loads slows the picture down for an instant instead of making it jump.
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

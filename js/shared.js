/* Shared by every page: color theme, the "R" pointer and the photo gallery lightbox. */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const motion = () => matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- theme: dark by default (set in each page's <head>), the button switches and remembers ---------- */
  // Where supported, the new theme spreads out in a circle from the button.
  const themeButton = $('#themeBtn');
  const syncThemeButton = () => {
    const dark = root.getAttribute('data-theme') === 'dark';
    themeButton.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    themeButton.setAttribute('aria-pressed', String(dark));
  };
  syncThemeButton();
  themeButton.addEventListener('click', e => {
    const btn = e.currentTarget;
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    const apply = () => {
      root.setAttribute('data-theme', next);
      document.querySelectorAll('.hero-img[loading="lazy"]').forEach(img => { img.loading = 'eager'; });
      const meta = $('meta[name="theme-color"]');
      if (meta) meta.content = next === 'dark' ? '#140D09' : '#FFF1E2';
      const icon = $('link[rel="icon"]');
      if (icon) {
        const href = icon.getAttribute('href') || '';
        icon.setAttribute('href', href.replace(/favicon(?:-dark)?\.svg/, next === 'dark' ? 'favicon-dark.svg' : 'favicon.svg'));
      }
      try { localStorage.setItem('rm-theme', next); } catch (err) {}
      syncThemeButton();
    };
    if (motion()) {
      btn.classList.remove('theme-changing');
      void btn.offsetWidth;
      btn.classList.add('theme-changing');
      setTimeout(() => btn.classList.remove('theme-changing'), 480);
    }
    if (!document.startViewTransition || !motion()) { apply(); return; }
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('theme-vt');
    const vt = document.startViewTransition(apply);
    vt.ready.then(() => {
      root.animate(
        { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
    vt.finished.finally(() => root.classList.remove('theme-vt'));
  });

  /* ---------- liquid glass: a light that follows the pointer, and frosting over photos ---------- */
  const glass = $$('.nav-pill, .nav .sq-btn, .hire, .brand, .rail-btn, .badge, .roles span, .dp-back, .dp-bar .sq-btn, .dp-float');
  if (finePointer) glass.forEach(g => {
    g.addEventListener('pointermove', e => {
      const r = g.getBoundingClientRect();
      g.style.setProperty('--lx', (e.clientX - r.left) + 'px');
      g.style.setProperty('--ly', (e.clientY - r.top) + 'px');
      g.classList.add('lit');
    }, { passive: true });
    g.addEventListener('pointerleave', () => g.classList.remove('lit'));
  });
  // Capsules frost up over busy visuals using cached document-space bounds (zero DOM rect loop per scroll).
  const floating = glass.filter(g => g.closest('.nav, .dp-bar, .dp-float'));
  const BUSY = 'img, video, canvas, .ach-photo, .thumb, .dp-hero, .q-visual, .code';
  let busyBands = null;
  let lastDocH = 0;
  const measureBusyBands = () => {
    const sy = scrollY;
    lastDocH = document.documentElement.scrollHeight;
    busyBands = $$(BUSY)
      .filter(el => el.isConnected && !el.closest('.brand-mark'))
      .map(el => {
        const r = el.getBoundingClientRect();
        if (r.width <= 24 || r.height <= 24) return null;
        return { top: r.top + sy, bottom: r.bottom + sy, left: r.left, right: r.right };
      })
      .filter(Boolean);
  };
  const checkBusy = () => {
    if (!floating.length) return;
    const docH = document.documentElement.scrollHeight;
    if (!busyBands || Math.abs(docH - lastDocH) > 12) measureBusyBands();
    const sy = scrollY;
    const ih = innerHeight;
    const visibleBands = [];
    for (let i = 0; i < busyBands.length; i++) {
      const b = busyBands[i];
      if (b.bottom > sy && b.top < sy + ih) visibleBands.push(b);
    }
    floating.forEach(g => {
      const r = g.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      const yMid = sy + r.top + r.height * 0.5;
      const hit = visibleBands.some(br => br.top < yMid + 14 && br.bottom > yMid - 14 && br.left < r.right && br.right > r.left);
      g.classList.toggle('is-busy', hit);
    });
  };
  let busyTimer = 0, busyRaf = 0;
  const queueBusy = () => {
    clearTimeout(busyTimer);
    busyTimer = setTimeout(() => {
      if (!busyRaf) busyRaf = requestAnimationFrame(() => { busyRaf = 0; checkBusy(); });
    }, 140);
  };
  addEventListener('scroll', queueBusy, { passive: true });
  addEventListener('resize', () => { busyBands = null; queueBusy(); }, { passive: true });
  addEventListener('load', () => { busyBands = null; checkBusy(); }, { once: true });
  if ('requestIdleCallback' in window) requestIdleCallback(() => checkBusy(), { timeout: 600 });
  else setTimeout(checkBusy, 160);

  /* ---------- instant hover prefetch + detail-page smooth anchors ---------- */
  const prefetched = new Set();
  const warmUrl = url => {
    if (!url || url.protocol !== location.protocol || url.host !== location.host) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    const key = url.pathname + url.search;
    if (prefetched.has(key)) return;
    prefetched.add(key);
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.as = 'document';
    link.href = key;
    document.head.appendChild(link);
  };
  document.addEventListener('pointerover', e => {
    const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
    if (a && !a.target) try { warmUrl(new URL(a.href)); } catch {}
  }, { passive: true });
  document.addEventListener('touchstart', e => {
    const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
    if (a && !a.target) try { warmUrl(new URL(a.href)); } catch {}
  }, { passive: true });
  document.addEventListener('focusin', e => {
    const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
    if (a && !a.target) try { warmUrl(new URL(a.href)); } catch {}
  }, { passive: true });

  if (document.body.classList.contains('dp')) {
    const dpFloat = $('.dp-float');
    if (dpFloat) {
      let atEnd = false;
      const syncFloat = () => dpFloat.classList.toggle('is-hidden', scrollY < 140 || atEnd);
      const endTarget = $('.dp-end') || $('footer');
      if (endTarget && 'IntersectionObserver' in window) {
        new IntersectionObserver(entries => {
          atEnd = entries.some(e => e.isIntersecting);
          syncFloat();
        }, { threshold: 0.05 }).observe(endTarget);
      }
      addEventListener('scroll', syncFloat, { passive: true });
      syncFloat();
      // Fade the bar while the pointer is over (or pressing on) a creation's stage, so it never covers the
      // simulation. This used to be a body:has(...:hover) rule, which Chrome re-checks across the whole page
      // on every hover change; pointerover only fires when the element under the pointer changes.
      const STAGES = '.cr-stage, .sci-world, .sci-intro, .sci-stage';
      if ($(STAGES)) {
        let over = false, pressed = false;
        const syncShy = () => dpFloat.classList.toggle('is-shy', over || pressed);
        document.addEventListener('pointerover', e => {
          const now = e.target instanceof Element && Boolean(e.target.closest(STAGES));
          if (now !== over) { over = now; syncShy(); }
        }, { passive: true });
        document.addEventListener('pointerdown', e => {
          if (e.target instanceof Element && e.target.closest(STAGES)) { pressed = true; syncShy(); }
        }, { passive: true });
        const lift = () => { if (pressed) { pressed = false; syncShy(); } };
        document.addEventListener('pointerup', lift, { passive: true });
        document.addEventListener('pointercancel', lift, { passive: true });
        document.documentElement.addEventListener('pointerleave', () => { over = false; syncShy(); });
      }
    }
    let dpScrollRaf = 0;
    const stopDpScroll = () => { if (dpScrollRaf) { cancelAnimationFrame(dpScrollRaf); dpScrollRaf = 0; } };
    ['wheel', 'touchstart', 'mousedown'].forEach(ev => addEventListener(ev, stopDpScroll, { passive: true }));
    document.addEventListener('click', e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      const id = decodeURIComponent(a.hash.slice(1));
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
      const navH = ($('.dp-bar')?.offsetHeight || 64) + 12;
      const scrollMargin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      const dockH = ($('.sci-nav-dock')?.getBoundingClientRect().height || 0);
      const clearTop = Math.max(navH + (dockH ? dockH + 14 : 0), scrollMargin);
      const maxY = document.documentElement.scrollHeight - innerHeight;
      const toY = Math.max(0, Math.min(maxY, Math.round(target.getBoundingClientRect().top + scrollY - clearTop)));
      const fromY = scrollY;
      const dist = toY - fromY;
      if (!motion() || Math.abs(dist) < 2) { window.scrollTo({ top: toY, behavior: 'instant' }); rm?.revealTarget?.(target); return; }
      stopDpScroll();
      const dur = Math.min(290, Math.max(110, 95 + Math.abs(dist) * 0.085));
      const t0 = performance.now();
      const step = now => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 4);
        window.scrollTo({ top: fromY + dist * eased, behavior: 'instant' });
        if (p < 1) dpScrollRaf = requestAnimationFrame(step);
        else { dpScrollRaf = 0; rm?.revealTarget?.(target); }
      };
      dpScrollRaf = requestAnimationFrame(step);
    });
  }

  /* ---------- the main buttons lean toward the pointer ---------- */
  const rm = window.RMMotion;
  const initMagneticControls = () => {
    if (rm && rm.active && (rm.Motion || rm.gsap)) {
      rm.bindMagnetic('.btn-grad, .btn-ghost, .hire, .rail-btn, .bot-fab, .nav .sq-btn, .dp-back, .dp-bar .sq-btn', el => (el.classList.contains('btn-grad') ? 6.5 : 8));
      rm.bindSpringPress('.btn, .sq-btn, .hire, .rail-btn, .dp-back, .pc-view, .pc-ico, .ach-btn, .ach-links a, .mini-btn, .lb-btn, .sk-ruler button, .sk-tab, .bx-share, .bot-chips button, .bot-expand, .bot-pause, .bot-voice-toggle, .bot-mic, .bot-send, .sci-btn, .sci-nav a, .bx-play, .bx-tempo');
      return;
    }
    if (finePointer && motion()) $$('.btn-grad, .hire, .rail-btn, .bot-fab, .nav .sq-btn, .dp-back, .dp-bar .sq-btn').forEach(el => {
      const pull = el.classList.contains('btn-grad') ? 0.2 : 0.28;
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        el.style.translate = (dx * pull).toFixed(1) + 'px ' + (dy * pull).toFixed(1) + 'px';
      });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  };
  initMagneticControls();

  /* ---------- pause decorative CSS loops in sections that are off screen ---------- */
  // Floating logos, sheens and glows run forever; off screen they still cost style work on every frame.
  // Each section gets .is-idle while it is well out of view (CSS pauses its CSS animations). The 300px
  // margin wakes a section before it scrolls in, so nothing visibly starts late. GSAP, Motion and
  // element.animate() effects are not CSS animations, so they are unaffected.
  if ('IntersectionObserver' in window) {
    const idleIo = new IntersectionObserver(entries => {
      entries.forEach(en => en.target.classList.toggle('is-idle', !en.isIntersecting));
    }, { rootMargin: '300px 0px' });
    $$('main section, footer').forEach(sec => idleIo.observe(sec));
  }
  addEventListener('rm:motion-restore', initMagneticControls);

  /* ---------- "R" pointer: zero-layout GPU transform, pooled rings/trails, O(1) hover cache ---------- */
  if (finePointer && motion()) {
    root.classList.add('has-cursor');
    const curLayer = document.createElement('div');
    curLayer.className = 'cursor-layer';
    curLayer.setAttribute('aria-hidden', 'true');
    const cur = document.createElement('div');
    cur.className = 'cursor';
    cur.setAttribute('aria-hidden', 'true');
    cur.innerHTML = '<span class="cursor-tip"><span class="cursor-r">R</span></span>';
    document.body.append(curLayer, cur);
    const TEXT = 'p, h1, h2, h3, h4, li, dt, dd, figcaption, blockquote, pre, code, small, label, .ach-desc, .tl-org';
    const LINK = 'a, button, [role="tab"], summary, select';
    const FIELD = 'input, textarea, [contenteditable="true"], .lb';
    const tints = ['var(--trail-1)', 'var(--trail-2)', 'var(--trail-3)', 'var(--trail-4)'];
    const trailPool = Array.from({ length: 8 }, () => {
      const s = document.createElement('span');
      s.className = 'trail';
      curLayer.appendChild(s);
      return { el: s, anim: null };
    });
    const ringPool = Array.from({ length: 3 }, () => {
      const r = document.createElement('span');
      r.className = 'click-ring';
      curLayer.appendChild(r);
      return { el: r, anim: null };
    });
    const modeCache = new WeakMap();
    let trailIdx = 0, ringIdx = 0, lastTrail = 0, sparkTimer = 0, tiltResetTimer = 0, scrollSyncRaf = 0;
    let px = 0, py = 0, prevX = 0, prevY = 0, tilt = 0, mode = '', lastTarget = null, shown = false;

    const place = () => {
      cur.style.transform = `translate3d(${px}px,${py}px,0)`;
      cur.style.setProperty('--cursor-tilt', tilt + 'deg');
    };
    const syncHoverAt = target => {
      const t = target instanceof Element ? target : null;
      if (t !== lastTarget) {
        lastTarget = t;
        setMode(resolveMode(t));
      }
    };
    const setMode = m => {
      if (m === mode) return;
      if (mode) cur.classList.remove('is-' + mode);
      mode = m;
      if (m) cur.classList.add('is-' + m);
    };
    const resolveMode = t => {
      if (!t) return '';
      let cached = modeCache.get(t);
      if (cached !== undefined) return cached;
      const link = !t.closest(FIELD) ? t.closest(LINK) : null;
      cached = t.closest(FIELD) ? 'field'
        : link ? ((link.offsetHeight || 32) < 26 ? 'inline' : 'link')
        : t.closest(TEXT) ? 'text' : '';
      modeCache.set(t, cached);
      return cached;
    };
    const trail = (x, y) => {
      const slot = trailPool[trailIdx++ % trailPool.length];
      const sc = 0.5 + (trailIdx % 4) * 0.14;
      const tx = `translate3d(${x}px,${y}px,0)`;
      slot.el.style.background = tints[trailIdx % tints.length];
      slot.anim?.cancel();
      slot.anim = slot.el.animate(
        [{ opacity: 0.5, transform: `${tx} scale(${sc})` }, { opacity: 0, transform: `${tx} scale(0.14)` }],
        { duration: 280, easing: 'ease-out', fill: 'forwards' }
      );
    };
    const spawnRing = (x, y) => {
      const slot = ringPool[ringIdx++ % ringPool.length];
      const tx = `translate3d(${x}px,${y}px,0)`;
      slot.anim?.cancel();
      slot.anim = slot.el.animate(
        [{ opacity: 0.72, transform: `${tx} scale(.22)` }, { opacity: 0, transform: `${tx} scale(1.38)` }],
        { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }
      );
    };
    const onPointerTrack = e => {
      if ((e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') || innerWidth <= 768) {
        if (shown) { shown = false; cur.classList.remove('on', 'down'); }
        root.classList.remove('has-cursor');
        return;
      }
      if (!root.classList.contains('has-cursor')) root.classList.add('has-cursor');
      const src = e.getCoalescedEvents ? (e.getCoalescedEvents().at(-1) || e) : e;
      px = src.clientX;
      py = src.clientY;
      // Avoid a wild first-frame jump when the pointer first enters from (0, 0).
      if (!shown) {
        prevX = px;
        prevY = py;
        tilt = 0;
        shown = true;
        cur.classList.add('on');
      }
      const dx = px - prevX;
      const dy = py - prevY;
      prevX = px;
      prevY = py;
      // Tight velocity tilt clamped to +-7 deg so the tip never swings off the click point.
      tilt = Math.round(Math.max(-7, Math.min(7, dx * 0.16 + dy * 0.05)) * 10) / 10;
      place();
      clearTimeout(tiltResetTimer);
      tiltResetTimer = setTimeout(() => {
        if (tilt !== 0) { tilt = 0; cur.style.setProperty('--cursor-tilt', '0deg'); }
      }, 70);
      syncHoverAt(e.target);
      const now = performance.now();
      if (!mode && now - lastTrail > 65 && Math.hypot(dx, dy) > 4) {
        lastTrail = now;
        trail(px, py);
      }
    };
    // Keep cursor shape synced cleanly while scrolling under a still mouse.
    addEventListener('scroll', () => {
      if (!shown || scrollSyncRaf) return;
      scrollSyncRaf = requestAnimationFrame(() => {
        scrollSyncRaf = 0;
        if (!shown) return;
        syncHoverAt(document.elementFromPoint(px, py));
      });
    }, { passive: true });
    document.addEventListener('onpointerrawupdate' in document ? 'pointerrawupdate' : 'pointermove', onPointerTrack, { passive: true });
    if ('onpointerrawupdate' in document) {
      document.addEventListener('pointermove', e => {
        if ((e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') || innerWidth <= 768) return;
        const t = e.target instanceof Element ? e.target : null;
        if (t !== lastTarget) { lastTarget = t; setMode(resolveMode(t)); }
      }, { passive: true });
    }
    document.addEventListener('pointerdown', e => {
      if ((e.pointerType !== 'mouse' && e.pointerType !== 'pen') || innerWidth <= 768) {
        shown = false; cur.classList.remove('on', 'down'); root.classList.remove('has-cursor'); return;
      }
      if (!root.classList.contains('has-cursor')) root.classList.add('has-cursor');
      px = e.clientX;
      py = e.clientY;
      place();
      if (!shown) { shown = true; cur.classList.add('on'); }
      const t = e.target instanceof Element ? e.target : null;
      if (t !== lastTarget) { lastTarget = t; setMode(resolveMode(t)); }
      cur.classList.add('down', 'spark');
      clearTimeout(sparkTimer);
      sparkTimer = setTimeout(() => cur.classList.remove('spark'), 260);
      if (mode !== 'field') spawnRing(px, py);
    }, { passive: true });
    const release = () => cur.classList.remove('down');
    const hideCursor = () => { shown = false; cur.classList.remove('on', 'down'); };
    document.addEventListener('pointerup', release, { passive: true });
    document.addEventListener('pointercancel', release, { passive: true });
    document.addEventListener('touchstart', () => { hideCursor(); root.classList.remove('has-cursor'); }, { passive: true });
    addEventListener('resize', () => {
      if (innerWidth <= 768 || !matchMedia('(hover: hover) and (pointer: fine)').matches) { hideCursor(); root.classList.remove('has-cursor'); }
    }, { passive: true });
    document.addEventListener('mouseout', e => { if (!e.relatedTarget) hideCursor(); });
    addEventListener('blur', hideCursor);
    addEventListener('pageshow', () => { cur.classList.remove('down', 'spark'); });
  }

  /* ---------- page-to-page transitions (styles in style.css, "page-to-page") ---------- */
  // Just before the browser leaves for an achievement page, give the clicked card's photo the same
  // view-transition name as that page's hero, so the photo flies into place instead of the page cutting.
  addEventListener('pageswap', e => {
    if (!e.viewTransition) return;
    const to = e.activation && e.activation.entry && e.activation.entry.url;
    if (!to) return;
    const btn = $$('.ach-btn[href]').find(a => a.href === to);
    const work = $$('a.bx-work[href]').find(a => a.href === to);   // a Creative lab card
    const img = btn ? $('.ach-photo img', btn.closest('.ach')) : work ? $('.bx-work-vid.on', work) || $('.bx-work-shot img', work) : null;   // the clip, if that is what's showing
    if (img) img.style.viewTransitionName = 'ach-hero';
  });
  // Coming back (including from the back/forward cache) the name must be gone again, or the next
  // transition would find two elements with it.
  addEventListener('pagereveal', () => { $$('.ach-photo img, .bx-work-shot img, .bx-work-vid').forEach(img => { img.style.viewTransitionName = ''; }); });

  /* ---------- detail pages: parts rise in, in reading order, as they come into view ---------- */
  // The hero photo is left out: it is the element a page transition flies into, so it must be visible at once.
  const detailGsapActive = rm && rm.initDetailMotion();
  if (!detailGsapActive && document.body.classList.contains('dp') && motion() && 'IntersectionObserver' in window) {
    const groups = [
      ['.dp-crumbs, .dp-head > *', 70],
      ['.dp-text > *', 55],
      ['.dp-facts', 0],
      ['.dp-gal > h2', 0],
      ['.dp-gallery li', 0],
      ['.cr-h2, .bx-how > *', 90],
      ['.dp-end', 0]
    ];
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    groups.forEach(([sel, step]) => $$(sel).forEach((el, i) => {
      // a cascade inside the first screen, but never a long wait for things further down
      // gallery: the first photo spans the row, then they come in pairs; the right-hand one follows its partner
      const d = sel === '.dp-gallery li' ? (i && i % 2 === 0 ? 110 : 0) : Math.min(i, 6) * step;
      el.style.setProperty('--d', d + 'ms');
      el.classList.add('dp-rv');
      io.observe(el);
    }));
    $$('.dp-facts dl > div').forEach((el, i) => el.style.setProperty('--fi', i));
  }

  /* ---------- photo gallery lightbox ---------- */
  // Each [data-set] block is its own gallery; [data-full] items inside it are the photos, in order.
  const lb = $('#lightbox');
  if (lb && $('[data-full]')) {
    const lbImg = $('#lbImg');
    const lbCap = $('#lbCap');
    let shots = [];
    let at = 0;
    const caption = s => {
      const text = s.dataset.cap || '';
      const linkText = s.dataset.capLinkText;
      const i = linkText ? text.indexOf(linkText) : -1;
      if (i < 0) { lbCap.textContent = text; return; }
      const a = document.createElement('a');
      a.href = s.dataset.capLink;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = linkText;
      lbCap.replaceChildren(text.slice(0, i), a, text.slice(i + linkText.length));
    };
    const EASE = 'cubic-bezier(.16,1,.3,1)';
    const preloadedShots = new Set();
    const preloadShot = src => {
      if (!src || preloadedShots.has(src)) return;
      preloadedShots.add(src);
      new Image().src = src;
    };
    // dir: -1 / 1 slides the new photo in immediately without waiting on remote decode before responding.
    const show = (i, dir = 0) => {
      at = (i + shots.length) % shots.length;
      const s = shots[at];
      lbImg.src = s.dataset.full;
      lbImg.alt = s.dataset.alt || s.querySelector('img').alt;
      caption(s);
      $('#lbCount').textContent = (at + 1) + ' / ' + shots.length;
      preloadShot(shots[(at + 1) % shots.length].dataset.full);
      preloadShot(shots[(at - 1 + shots.length) % shots.length].dataset.full);
      if (dir && motion()) {
        if (rm && rm.active && rm.Motion) {
          rm.Motion.animate(lbImg, { opacity: [0.25, 1], x: [dir * 34, 0], scale: [0.98, 1] }, rm.SPRINGS.snappy);
          rm.Motion.animate(lbCap, { opacity: [0.2, 1], y: [5, 0] }, { duration: 0.2, ease: [0.22, 1, 0.36, 1] });
          return;
        }
        lbImg.animate([{ opacity: 0.25, transform: 'translateX(' + dir * 34 + 'px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 210, easing: EASE });
        lbCap.animate([{ opacity: 0.2, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 190, easing: 'ease-out' });
      }
    };
    const growFrom = thumb => {
      const r0 = (thumb.querySelector('img') || thumb).getBoundingClientRect();
      const r1 = lbImg.getBoundingClientRect();
      if (!r0.width || !r1.width) return;
      const dx = (r0.left + r0.width / 2) - (r1.left + r1.width / 2);
      const dy = (r0.top + r0.height / 2) - (r1.top + r1.height / 2);
      const s0 = Math.max(r0.width / r1.width, r0.height / r1.height);
      if (rm && rm.active && rm.Motion) {
        rm.Motion.animate(lbImg, { x: [dx, 0], y: [dy, 0], scale: [s0, 1], opacity: [0.9, 1] }, rm.SPRINGS.modal);
        return;
      }
      lbImg.animate([
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s0 + ')', opacity: .9 },
        { transform: 'none', opacity: 1 }
      ], { duration: 220, easing: EASE });
    };
    // Closing settles quickly.
    let closing = false;
    const close = () => {
      if (!lb.open || closing) return;
      if (!motion()) { lb.close(); return; }
      closing = true;
      if (rm && rm.active && rm.Motion) {
        const a1 = rm.Motion.animate(lbImg, { scale: 0.95 }, { duration: 0.14, ease: 'easeIn' });
        const a2 = rm.Motion.animate(lb, { opacity: 0 }, { duration: 0.15, ease: 'easeIn' });
        Promise.allSettled([a1.finished, a2.finished]).then(() => {
          lb.style.opacity = '';
          lbImg.style.transform = '';
          closing = false;
          lb.close();
        });
        return;
      }
      lbImg.animate([{ transform: 'none' }, { transform: 'scale(.95)' }], { duration: 150, easing: 'ease-in' });
      lb.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-in' }).onfinish = () => { closing = false; lb.close(); };
    };
    $$('[data-gallery]').forEach(b => {
      b.addEventListener('pointerenter', () => {
        const set = $$('[data-full]', b.closest('[data-set]') || document);
        const item = set[+b.dataset.gallery];
        if (item) preloadShot(item.dataset.full);
      }, { passive: true });
      b.addEventListener('click', () => {
        shots = $$('[data-full]', b.closest('[data-set]') || document);
        show(+b.dataset.gallery);
        lb.showModal();
        root.classList.add('lb-open');
        if (motion()) growFrom(b);
      });
    });
    lb.addEventListener('close', () => root.classList.remove('lb-open'));
    $('#lbPrev').addEventListener('click', () => show(at - 1, -1));
    $('#lbNext').addEventListener('click', () => show(at + 1, 1));
    $('#lbClose').addEventListener('click', close);
    lb.addEventListener('cancel', e => { e.preventDefault(); close(); });   // Esc key
    lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-fig')) close(); });
    lb.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') show(at - 1, -1);
      else if (e.key === 'ArrowRight') show(at + 1, 1);
    });
    let startX = null;
    lbImg.addEventListener('pointerdown', e => { startX = e.clientX; });
    lbImg.addEventListener('pointerup', e => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 40) show(at + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
  }
})();

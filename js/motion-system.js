/* Motion & choreography layer: pairs Motion springs for UI/micro-interactions, GSAP + ScrollTrigger + Flip
   for scroll timelines and layout morphs, and Lottie SVG players for lightweight vector accents.
   Everything gates on prefers-reduced-motion and pointer capability, and tears down cleanly on pagehide. */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const fineMQ = matchMedia('(hover: hover) and (pointer: fine)');

  const gsap = window.gsap || null;
  const ScrollTrigger = window.ScrollTrigger || null;
  const Flip = window.Flip || null;
  const Motion = window.Motion || null;
  const lottie = window.lottie || null;

  if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  if (gsap && Flip) gsap.registerPlugin(Flip);

  const SPRINGS = {
    ui: { type: 'spring', stiffness: 460, damping: 32, mass: 0.85 },
    snappy: { type: 'spring', stiffness: 540, damping: 28, mass: 0.7 },
    gentle: { type: 'spring', stiffness: 320, damping: 28, mass: 1 },
    magnetic: { type: 'spring', stiffness: 350, damping: 22, mass: 0.68 },
    pill: { type: 'spring', stiffness: 410, damping: 30, mass: 0.82 },
    modal: { type: 'spring', stiffness: 360, damping: 29, mass: 0.9 }
  };

  let mm = null;
  let scrollOwnsChrome = false;
  const cleanups = new Set();
  const lottieEntries = new Map();
  let lottieVisObs = null;
  let modalGen = 0;

  const canAnimate = () => !reduceMQ.matches;
  const hasFinePointer = () => fineMQ.matches;

  function addCleanup(fn) {
    if (typeof fn === 'function') cleanups.add(fn);
    return fn;
  }

  function safeStop(ctrl) {
    try { if (ctrl && typeof ctrl.stop === 'function') ctrl.stop(); } catch {}
  }

  function syncFlags() {
    const allowed = canAnimate();
    root.classList.toggle('rm-motion', allowed && Boolean(Motion || gsap));
    root.classList.toggle('rm-gsap', allowed && Boolean(gsap && ScrollTrigger));
  }
  syncFlags();

  /* ---------- Lottie SVG lifecycle with off-screen pause + reduced-motion still frame ---------- */
  function ensureLottieObserver() {
    if (lottieVisObs || !('IntersectionObserver' in window)) return;
    lottieVisObs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const meta = lottieEntries.get(entry.target);
        if (!meta) return;
        meta.visible = entry.isIntersecting;
        syncLottieItem(meta);
      });
    }, { rootMargin: '80px 0px' });
  }

  function syncLottieItem(meta) {
    const { anim, visible, loop, stillFrame } = meta;
    if (!anim) return;
    if (!canAnimate()) {
      const targetFrame = stillFrame ?? (loop ? 0 : Math.max(0, (anim.totalFrames || 1) - 1));
      anim.goToAndStop(targetFrame, true);
      return;
    }
    if (!loop) return;
    if (visible && !document.hidden) anim.play();
    else anim.pause();
  }

  function mountLottie(container, path, opts = {}) {
    if (!container || !lottie) return null;
    if (lottieEntries.has(container)) return lottieEntries.get(container);
    const loop = opts.loop !== false;
    const autoplay = loop && opts.autoplay !== false && canAnimate();
    let anim;
    try {
      anim = lottie.loadAnimation({
        container,
        renderer: 'svg',
        loop,
        autoplay,
        path,
        rendererSettings: { progressiveLoad: true, hideOnTransparent: true }
      });
    } catch {
      return null;
    }
    const meta = {
      anim,
      container,
      loop,
      stillFrame: opts.stillFrame ?? null,
      visible: true,
      playOnce() {
        if (!canAnimate()) {
          const end = Math.max(0, (anim.totalFrames || 40) - 1);
          anim.goToAndStop(end, true);
          return;
        }
        anim.goToAndPlay(0, true);
      },
      destroy() {
        if (lottieVisObs) lottieVisObs.unobserve(container);
        try { anim.destroy(); } catch {}
        lottieEntries.delete(container);
      }
    };
    lottieEntries.set(container, meta);
    anim.addEventListener('DOMLoaded', () => syncLottieItem(meta));
    ensureLottieObserver();
    if (lottieVisObs) lottieVisObs.observe(container);
    return meta;
  }

  function destroyAll() {
    scrollOwnsChrome = false;
    if (mm) {
      try { mm.revert(); } catch {}
      mm = null;
    }
    if (ScrollTrigger) {
      ScrollTrigger.getAll().forEach(t => { try { t.kill(); } catch {} });
    }
    cleanups.forEach(fn => { try { fn(); } catch {} });
    cleanups.clear();
    lottieEntries.forEach(meta => { try { meta.anim.destroy(); } catch {} });
    lottieEntries.clear();
    if (lottieVisObs) {
      lottieVisObs.disconnect();
      lottieVisObs = null;
    }
    root.classList.remove('rm-motion', 'rm-gsap');
  }

  /* ---------- Motion spring primitives for interactive UI controls ---------- */
  function bindSpringPress(selector, scope = document) {
    if (!Motion || !canAnimate()) return () => {};
    const els = Array.from(scope.querySelectorAll(selector)).filter(el => !el.dataset.rmPress);
    if (!els.length) return () => {};
    const offs = [];
    els.forEach(el => {
      el.dataset.rmPress = '1';
      let current = null;
      const off = Motion.press(el, target => {
        if (!canAnimate()) return;
        safeStop(current);
        current = Motion.animate(target, { scale: 0.945 }, { duration: 0.12, ease: 'easeOut' });
        return () => {
          safeStop(current);
          current = Motion.animate(target, { scale: 1 }, SPRINGS.snappy);
        };
      });
      offs.push(() => {
        safeStop(current);
        off();
        delete el.dataset.rmPress;
      });
    });
    const stopAll = () => offs.forEach(fn => fn());
    addCleanup(stopAll);
    return stopAll;
  }

  function bindMagnetic(selector, getRange, scope = document) {
    if (!hasFinePointer() || !canAnimate()) return () => {};
    const els = Array.from(scope.querySelectorAll(selector)).filter(el => !el.dataset.rmMag);
    if (!els.length) return () => {};
    const offs = [];
    els.forEach(el => {
      el.dataset.rmMag = '1';
      el.setAttribute('data-mag', '1');
      let anim = null;
      const move = e => {
        if (!canAnimate() || el.matches(':disabled')) return;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const max = typeof getRange === 'function' ? getRange(el) : (el.classList.contains('bot-fab') ? 6 : 8);
        const dx = ((e.clientX - r.left) / r.width - 0.5) * 2 * max;
        const dy = ((e.clientY - r.top) / r.height - 0.5) * 2 * max;
        if (gsap) {
          gsap.to(el, { x: dx, y: dy, duration: 0.24, ease: 'power2.out', overwrite: 'auto' });
        } else {
          el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        }
      };
      const leave = () => {
        if (Motion && canAnimate()) {
          if (gsap) gsap.killTweensOf(el, 'x,y');
          safeStop(anim);
          anim = Motion.animate(el, { x: 0, y: 0 }, SPRINGS.magnetic);
        } else if (gsap) {
          gsap.to(el, { x: 0, y: 0, duration: 0.45, ease: 'elastic.out(1, 0.5)', clearProps: 'transform' });
        } else {
          el.style.transform = '';
        }
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      offs.push(() => {
        safeStop(anim);
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
        delete el.dataset.rmMag;
        el.removeAttribute('data-mag');
        el.style.transform = '';
      });
    });
    const cleanup = () => offs.forEach(fn => fn());
    addCleanup(cleanup);
    return cleanup;
  }

  let navIndAnim = null;
  function animateNavIndicator(ind, x, w, visible, animateSlide) {
    if (!ind) return false;
    if (!canAnimate()) return false;
    const safeX = Math.max(4, x || 0);
    if (gsap) {
      if (!visible) {
        gsap.to(ind, { opacity: 0, duration: 0.18, ease: 'power2.out', overwrite: 'auto' });
        return true;
      }
      if (!animateSlide) {
        gsap.killTweensOf(ind);
        gsap.set(ind, { x: safeX, width: w, opacity: 1 });
        return true;
      }
      gsap.to(ind, { x: safeX, width: w, opacity: 1, duration: 0.42, ease: 'power3.out', overwrite: 'auto' });
      return true;
    }
    if (!Motion) return false;
    safeStop(navIndAnim);
    if (!visible) {
      navIndAnim = Motion.animate(ind, { opacity: 0 }, { duration: 0.18, ease: 'easeOut' });
      return true;
    }
    if (!animateSlide) {
      ind.style.width = w + 'px';
      ind.style.transform = `translateX(${safeX}px)`;
      ind.style.opacity = '1';
      return true;
    }
    navIndAnim = Motion.animate(
      ind,
      { x: safeX, width: w, opacity: 1 },
      { duration: 0.36, ease: [0.22, 1, 0.36, 1] }
    );
    return true;
  }

  let menuAnim = null;
  function animateMobileMenu(pill, open, linksSelector = 'a') {
    if (!pill || !Motion || !canAnimate()) return false;
    safeStop(menuAnim);
    const links = Array.from(pill.querySelectorAll(linksSelector));
    if (open) {
      pill.style.opacity = '0';
      pill.style.transform = 'translateY(-10px) scale(0.97)';
      menuAnim = Motion.animate(pill, { opacity: 1, y: 0, scale: 1 }, SPRINGS.modal);
      if (links.length) {
        Motion.animate(
          links,
          { opacity: [0, 1], x: [-10, 0] },
          { duration: 0.28, delay: Motion.stagger(0.032), ease: [0.22, 1, 0.36, 1] }
        );
      }
    }
    return true;
  }

  function animateToast(toastEl, show) {
    if (!toastEl || !Motion || !canAnimate()) return false;
    if (show) {
      Motion.animate(
        toastEl,
        { opacity: [0, 1], y: [18, 0], scale: [0.94, 1] },
        SPRINGS.snappy
      );
    } else {
      Motion.animate(
        toastEl,
        { opacity: 0, y: 12, scale: 0.96 },
        { duration: 0.22, ease: 'easeIn' }
      );
    }
    return true;
  }

  function openBotModal(panel, shell) {
    if (!panel || !shell) return false;
    panel.hidden = false;
    if (!Motion || !canAnimate()) return false;
    const gen = ++modalGen;
    const items = shell.querySelectorAll('.bot-head, .bot-presence, .bot-chips button');
    Motion.animate(panel, { opacity: [0, 1] }, { duration: 0.22, ease: 'easeOut' });
    Motion.animate(
      shell,
      { opacity: [0, 1], y: [22, 0], scale: [0.95, 1] },
      SPRINGS.modal
    );
    if (items.length) {
      Motion.animate(
        items,
        { opacity: [0, 1], y: [10, 0] },
        {
          duration: 0.34,
          delay: Motion.stagger(0.03, { startDelay: 0.04 }),
          ease: [0.22, 1, 0.36, 1]
        }
      ).finished?.then(() => {
        if (gen !== modalGen) return;
      });
    }
    return true;
  }

  function closeBotModal(panel, shell, finalizeFn) {
    if (!panel || panel.hidden) return false;
    if (!Motion || !canAnimate()) {
      finalizeFn();
      return false;
    }
    const gen = ++modalGen;
    const p1 = Motion.animate(panel, { opacity: 0 }, { duration: 0.2, ease: 'easeIn' });
    const p2 = Motion.animate(shell, { opacity: 0, y: 14, scale: 0.965 }, { duration: 0.19, ease: 'easeIn' });
    Promise.allSettled([p1.finished, p2.finished]).then(() => {
      if (gen !== modalGen) return;
      panel.style.opacity = '';
      shell.style.opacity = '';
      shell.style.transform = '';
      finalizeFn();
    });
    return true;
  }

  function flipBotExpand(shell, toggleFn) {
    if (!shell || !gsap || !Flip || !canAnimate() || innerWidth <= 760) {
      return toggleFn();
    }
    const targets = shell.querySelectorAll('.bot-stage, .bot-presence, .bot-conversation');
    const state = Flip.getState([shell, ...targets]);
    const result = toggleFn();
    Flip.from(state, {
      duration: 0.48,
      ease: 'power3.inOut',
      nested: true,
      absolute: false,
      onComplete: () => gsap.set([shell, ...targets], { clearProps: 'transform,width,height' })
    });
    return result;
  }

  function animateMessage(msgEl, who) {
    if (!msgEl || !Motion || !canAnimate()) return;
    Motion.animate(
      msgEl,
      { opacity: [0, 1], y: [12, 0], scale: [who === 'me' ? 0.97 : 0.985, 1] },
      SPRINGS.ui
    );
    const chips = msgEl.querySelectorAll('.msg-actions button, .msg-followups button');
    if (chips.length) {
      Motion.animate(
        chips,
        { opacity: [0, 1], y: [6, 0] },
        { duration: 0.26, delay: Motion.stagger(0.035, { startDelay: 0.08 }), ease: [0.22, 1, 0.36, 1] }
      );
    }
  }

  function animateStatCounters(container) {
    if (!container || !gsap || !canAnimate()) return;
    const nums = container.querySelectorAll('.stats dd');
    nums.forEach(dd => {
      if (dd.dataset.rmCounted) return;
      const raw = dd.textContent.trim();
      const match = raw.match(/^(.*?)(\d+)(.*)$/);
      if (!match) return;
      dd.dataset.rmCounted = '1';
      const [, prefix, digits, suffix] = match;
      const target = Number(digits);
      const state = { val: 0 };
      gsap.to(state, {
        val: target,
        duration: 0.95,
        ease: 'power2.out',
        onUpdate: () => { dd.textContent = `${prefix}${Math.round(state.val)}${suffix}`; },
        onComplete: () => { dd.textContent = raw; }
      });
    });
  }

  function flipRevealPanel(el, show, onComplete) {
    if (!el) return;
    if (!gsap || !canAnimate()) {
      el.hidden = !show;
      if (onComplete) onComplete();
      return;
    }
    gsap.killTweensOf(el);
    if (show) {
      el.hidden = false;
      const fullH = el.scrollHeight;
      gsap.fromTo(
        el,
        { height: 0, opacity: 0, y: -6 },
        {
          height: fullH,
          opacity: 1,
          y: 0,
          duration: 0.48,
          ease: 'power3.out',
          overflow: 'clip',
          clearProps: 'height,overflow,transform,opacity',
          onComplete: () => {
            animateStatCounters(el);
            const children = el.querySelectorAll('.info > div, .stats > div, .proj-card');
            if (children.length && Motion) {
              Motion.animate(
                children,
                { opacity: [0, 1], y: [12, 0] },
                { duration: 0.34, delay: Motion.stagger(0.04), ease: [0.22, 1, 0.36, 1] }
              );
            }
            if (ScrollTrigger) ScrollTrigger.refresh();
            if (onComplete) onComplete();
          }
        }
      );
      return;
    }
    const startH = el.scrollHeight;
    gsap.fromTo(
      el,
      { height: startH, opacity: 1 },
      {
        height: 0,
        opacity: 0,
        duration: 0.32,
        ease: 'power2.inOut',
        overflow: 'clip',
        clearProps: 'height,overflow,opacity',
        onComplete: () => {
          el.hidden = true;
          if (ScrollTrigger) ScrollTrigger.refresh();
          if (onComplete) onComplete();
        }
      }
    );
  }

  /* ---------- 60fps card pointer spotlight + optional 3D tilt (delegated for looped tracks) ---------- */
  function bindCardTilt(containerOrSelector, cardSelector, opts = {}) {
    if (!hasFinePointer() || !canAnimate()) return () => {};
    const rootEl = typeof containerOrSelector === 'string'
      ? document.querySelector(containerOrSelector)
      : containerOrSelector;
    if (!rootEl) return () => {};
    const key = `rmTilt_${cardSelector}`;
    if (rootEl[key]) return () => {};
    rootEl[key] = true;
    const maxDeg = opts.maxDeg ?? 4.5;
    let activeCard = null;
    let qRx = null;
    let qRy = null;

    const resetCard = card => {
      if (!card) return;
      card.classList.remove('is-tilting');
      if (gsap) {
        gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.5, ease: 'power3.out', clearProps: 'transform' });
      } else {
        card.style.transform = '';
      }
    };

    const onMove = e => {
      if (!canAnimate() || (opts.guard && !opts.guard(e))) return;
      const card = e.target.closest(cardSelector);
      if (!card || !rootEl.contains(card)) {
        if (activeCard) { resetCard(activeCard); activeCard = null; }
        return;
      }
      if (activeCard !== card) {
        if (activeCard) resetCard(activeCard);
        activeCard = card;
        card.classList.add('is-tilting');
        if (gsap) {
          gsap.set(card, { transformPerspective: opts.perspective ?? 1100 });
          qRx = gsap.quickTo(card, 'rotationX', { duration: 0.25, ease: 'power2.out' });
          qRy = gsap.quickTo(card, 'rotationY', { duration: 0.25, ease: 'power2.out' });
        }
      }
      const r = card.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      if (qRx && qRy && !opts.spotlightOnly) {
        qRx((0.5 - y) * maxDeg);
        qRy((x - 0.5) * maxDeg);
      }
    };

    const onLeave = () => {
      if (activeCard) { resetCard(activeCard); activeCard = null; }
    };

    rootEl.addEventListener('pointermove', onMove);
    rootEl.addEventListener('pointerleave', onLeave);
    const cleanup = () => {
      rootEl.removeEventListener('pointermove', onMove);
      rootEl.removeEventListener('pointerleave', onLeave);
      delete rootEl[key];
      if (activeCard) resetCard(activeCard);
    };
    addCleanup(cleanup);
    return cleanup;
  }

  /* ---------- Kinetic word splitter without hurting accessibility or inline highlight spans ---------- */
  function splitWords(el) {
    if (!el || el.dataset.rmWords) return [];
    el.dataset.rmWords = '1';
    el.classList.add('words');
    const words = [];
    let index = 0;
    const walk = node => {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(part); return; }
          const mask = document.createElement('span');
          mask.className = 'wm';
          const word = document.createElement('span');
          word.className = 'w';
          word.style.setProperty('--wi', index++);
          word.textContent = part;
          mask.append(word);
          frag.append(mask);
          words.push(word);
        });
        node.replaceWith(frag);
      } else if (node.nodeType === 1) {
        if (node.tagName === 'EM' || node.classList.contains('grad')) {
          const text = node.textContent;
          const wrap = document.createElement('span');
          wrap.className = 'wm';
          const inner = document.createElement(node.tagName.toLowerCase());
          inner.className = `${node.className} w`.trim();
          inner.style.setProperty('--wi', index++);
          inner.textContent = text;
          wrap.append(inner);
          node.replaceWith(wrap);
          words.push(inner);
          return;
        }
        Array.from(node.childNodes).forEach(walk);
      }
    };
    Array.from(el.childNodes).forEach(walk);
    return words;
  }

  /* ---------- Main page ScrollTrigger & Hero choreography ---------- */
  function initMainMotion(hooks = {}) {
    if (!gsap || !ScrollTrigger || !canAnimate()) return false;
    syncFlags();
    if (mm) mm.revert();
    mm = gsap.matchMedia();
    scrollOwnsChrome = true;

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // 1. Hero opening timeline — keeps portrait opaque so LCP is never delayed
      const hero = document.getElementById('hero');
      if (hero) {
        const h1 = hero.querySelector('.hero-name');
        const h1Words = h1 ? splitWords(h1) : [];
        const badge = hero.querySelector('.badge');
        const roles = hero.querySelectorAll('.roles span');
        const typedLine = hero.querySelector('.typed-line');
        const copy = hero.querySelector('.hero-copy');
        const cta = hero.querySelector('.hero-left .btn-grad');
        const rails = hero.querySelectorAll('.follow-rail > *');
        const ring = hero.querySelector('.portrait-ring');
        const sunRing = hero.querySelector('.sun-ring');

        const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        if (badge) heroTl.from(badge, { y: -10, opacity: 0, duration: 0.45, clearProps: 'transform,opacity' }, 0);
        if (h1Words.length) {
          heroTl.from(h1Words, {
            yPercent: 96,
            rotateZ: 2.2,
            filter: 'blur(9px)',
            opacity: 0,
            duration: 0.72,
            stagger: 0.08,
            clearProps: 'transform,opacity,filter'
          }, 0.04);
        }
        if (ring) heroTl.from(ring, { scale: 0.94, duration: 0.78, clearProps: 'transform' }, 0.03);
        if (sunRing) heroTl.from(sunRing, { scale: 0.88, opacity: 0, duration: 0.9, clearProps: 'transform,opacity' }, 0.06);
        if (roles.length) {
          heroTl.from(roles, {
            y: 14,
            scale: 0.96,
            opacity: 0,
            duration: 0.46,
            stagger: 0.045,
            clearProps: 'transform,opacity'
          }, 0.14);
        }
        if (typedLine) heroTl.from(typedLine, { y: 12, opacity: 0, duration: 0.48, clearProps: 'transform,opacity' }, 0.22);
        if (copy) heroTl.from(copy, { y: 12, opacity: 0, duration: 0.48, clearProps: 'transform,opacity' }, 0.28);
        if (cta) heroTl.from(cta, { y: 12, scale: 0.96, opacity: 0, duration: 0.5, clearProps: 'transform,opacity' }, 0.34);
        if (rails.length) {
          const isMobileHero = innerWidth <= 900;
          heroTl.from(rails, {
            x: isMobileHero ? 0 : 18,
            y: isMobileHero ? 12 : 0,
            opacity: 0,
            duration: 0.48,
            stagger: 0.045,
            clearProps: 'transform,opacity'
          }, 0.26);
        }
      }

      // 2. Top reading progress + circular back-to-top ring + desktop hero depth parallax
      const progress = document.querySelector('.progress');
      const toTop = document.getElementById('toTop');
      const toTopPct = toTop ? toTop.querySelector('.to-top-pct') : null;
      let lastPct = -1;
      const syncScrollProgress = p => {
        if (toTop) toTop.style.setProperty('--scroll-p', p.toFixed(4));
        if (toTopPct) {
          const pct = Math.round(p * 100);
          if (pct !== lastPct) {
            lastPct = pct;
            toTopPct.textContent = pct + '%';
          }
        }
      };
      if (progress || toTop) {
        gsap.fromTo(progress || {}, { scaleX: 0 }, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: document.body,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
            onUpdate: self => syncScrollProgress(self.progress)
          }
        });
      }

      if (hasFinePointer() && innerWidth > 900) {
        const orbs = document.querySelectorAll('.sky .orb');
        const orbPaths = [
          { yPercent: -10, xPercent: 5, rotation: 8 },
          { yPercent: -15, xPercent: -6, rotation: -10 },
          { yPercent: -19, xPercent: 7, rotation: 6 }
        ];
        orbs.forEach((orb, idx) => {
          const motionCfg = orbPaths[idx % orbPaths.length];
          gsap.to(orb, {
            ...motionCfg,
            ease: 'none',
            scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.75 }
          });
        });
        const heroEl = document.getElementById('hero');
        if (heroEl) {
          const heroTlScroll = gsap.timeline({
            scrollTrigger: { trigger: heroEl, start: 'top top', end: 'bottom top', scrub: 0.55 }
          });
          const head = heroEl.querySelector('.hero-head');
          const left = heroEl.querySelector('.hero-left');
          const fig = heroEl.querySelector('.hero-figure');
          const sun = heroEl.querySelector('.sun-wrap');
          const rail = heroEl.querySelector('.follow-rail');
          if (head) heroTlScroll.to(head, { y: -32, opacity: 0.78, ease: 'none' }, 0);
          if (left) heroTlScroll.to(left, { y: -24, ease: 'none' }, 0);
          if (fig) heroTlScroll.to(fig, { y: -40, scale: 0.96, ease: 'none' }, 0);
          if (sun) heroTlScroll.to(sun, { y: 18, scale: 1.05, ease: 'none' }, 0);
          if (rail) heroTlScroll.to(rail, { y: -18, ease: 'none' }, 0);

          // Interactive pointer depth inside the hero stage without fighting ScrollTrigger or CSS drift
          const sunGlow = heroEl.querySelector('.sun-glow');
          const ring = heroEl.querySelector('.portrait-ring');
          if (sunGlow || ring) {
            const qGlowX = sunGlow ? gsap.quickTo(sunGlow, 'x', { duration: 0.7, ease: 'power3.out' }) : null;
            const qGlowY = sunGlow ? gsap.quickTo(sunGlow, 'y', { duration: 0.7, ease: 'power3.out' }) : null;
            const qRingRx = ring ? gsap.quickTo(ring, 'rotationX', { duration: 0.65, ease: 'power3.out' }) : null;
            const qRingRy = ring ? gsap.quickTo(ring, 'rotationY', { duration: 0.65, ease: 'power3.out' }) : null;
            if (ring) gsap.set(ring, { transformPerspective: 1200 });
            const onHeroMove = e => {
              if (!canAnimate()) return;
              const r = heroEl.getBoundingClientRect();
              if (!r.width || !r.height) return;
              const nx = (e.clientX - r.left) / r.width - 0.5;
              const ny = (e.clientY - r.top) / r.height - 0.5;
              if (qGlowX && qGlowY) { qGlowX(nx * 24); qGlowY(ny * 20); }
              if (qRingRx && qRingRy) { qRingRx(-ny * 4.5); qRingRy(nx * 5.2); }
            };
            const onHeroLeave = () => {
              if (qGlowX && qGlowY) { qGlowX(0); qGlowY(0); }
              if (qRingRx && qRingRy) { qRingRx(0); qRingRy(0); }
            };
            heroEl.addEventListener('pointermove', onHeroMove);
            heroEl.addEventListener('pointerleave', onHeroLeave);
            addCleanup(() => {
              heroEl.removeEventListener('pointermove', onHeroMove);
              heroEl.removeEventListener('pointerleave', onHeroLeave);
              if (sunGlow) gsap.set(sunGlow, { clearProps: 'transform' });
              if (ring) gsap.set(ring, { clearProps: 'transform' });
            });
          }
        }
      }

      // 3. Kinetic section headlines, eyebrows, dividers & ghost outline parallax
      document.querySelectorAll('.sec-head, .foot-cta').forEach(head => {
        const h2 = head.querySelector('h2');
        const words = h2 ? splitWords(h2) : [];
        const eyebrow = head.querySelector('.eyebrow');
        const leadP = head.matches('.foot-cta') ? head.querySelector('p') : null;
        const tl = gsap.timeline({
          scrollTrigger: { trigger: head, start: 'top 86%', once: true }
        });
        if (eyebrow) {
          tl.from(eyebrow, { y: 14, scale: 0.94, opacity: 0, duration: 0.45, ease: 'power3.out', clearProps: 'transform,opacity' }, 0);
        }
        if (words.length) {
          tl.from(words, {
            yPercent: 98,
            rotateZ: 2.6,
            filter: 'blur(6px)',
            opacity: 0,
            duration: 0.76,
            stagger: 0.06,
            ease: 'power3.out',
            clearProps: 'transform,opacity,filter'
          }, 0.06);
        }
        if (leadP) {
          tl.from(leadP, { y: 16, opacity: 0, duration: 0.55, ease: 'power3.out', clearProps: 'transform,opacity' }, 0.22);
        }
      });

      document.querySelectorAll('.ghost span').forEach(ghost => {
        gsap.fromTo(ghost, { xPercent: -9 }, {
          xPercent: 9,
          ease: 'none',
          scrollTrigger: { trigger: ghost.closest('.sec') || ghost, start: 'top bottom', end: 'bottom top', scrub: 0.8 }
        });
      });

      document.querySelectorAll('.glow-line').forEach(line => {
        gsap.from(line, {
          scaleX: 0.45,
          opacity: 0.35,
          duration: 0.75,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: line, start: 'top 92%', once: true }
        });
      });

      // 4. About section: lead copy, code block lines, Bell state bars + shot counters
      const about = document.getElementById('about');
      if (about) {
        const aboutText = about.querySelector('.about-text');
        const aboutCard = about.querySelector('.about-card');
        if (aboutText) {
          const focusChips = aboutText.querySelectorAll('.focus-chips li');
          const textTl = gsap.timeline({
            scrollTrigger: { trigger: aboutText, start: 'top 84%', once: true }
          });
          textTl.from(aboutText, {
            x: innerWidth >= 1100 ? -36 : 0,
            y: innerWidth >= 1100 ? 0 : 24,
            opacity: 0,
            duration: 0.72,
            ease: 'power3.out',
            clearProps: 'transform,opacity'
          }, 0);
          if (focusChips.length) {
            textTl.from(focusChips, {
              y: 12,
              scale: 0.94,
              opacity: 0,
              duration: 0.42,
              stagger: 0.06,
              ease: 'back.out(1.4)',
              clearProps: 'transform,opacity'
            }, 0.22);
          }
        }
        if (aboutCard) {
          const lines = aboutCard.querySelectorAll('.code .l');
          const cvBadge = aboutCard.querySelector('.cv-badge');
          const cardTl = gsap.timeline({
            scrollTrigger: { trigger: aboutCard, start: 'top 84%', once: true }
          });
          cardTl.from(aboutCard, {
            x: innerWidth >= 1100 ? 36 : 0,
            y: innerWidth >= 1100 ? 0 : 24,
            opacity: 0,
            duration: 0.72,
            ease: 'power3.out',
            clearProps: 'transform,opacity'
          }, 0);
          if (lines.length) {
            cardTl.from(lines, {
              x: -8,
              opacity: 0,
              duration: 0.34,
              stagger: 0.032,
              ease: 'power2.out',
              clearProps: 'transform,opacity'
            }, 0.18);
          }
          if (cvBadge) {
            cardTl.from(cvBadge, { scale: 0.86, y: 12, opacity: 0, duration: 0.55, ease: 'back.out(1.6)', clearProps: 'transform,opacity' }, 0.28);
          }
        }
        const qstrip = about.querySelector('.qstrip');
        if (qstrip) {
          const bars = qstrip.querySelectorAll('.qh:not(.zero) .bar i');
          const nums = qstrip.querySelectorAll('.qh:not(.zero) b');
          const qTl = gsap.timeline({
            scrollTrigger: { trigger: qstrip, start: 'top 84%', once: true }
          });
          qTl.from(qstrip, { y: 26, opacity: 0, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity' }, 0);
          if (bars.length) {
            gsap.set(bars, { transformOrigin: 'left center', scaleX: 0 });
            qTl.to(bars, { scaleX: 1, duration: 0.9, stagger: 0.14, ease: 'power3.out', clearProps: 'transform' }, 0.2);
          }
          nums.forEach(numEl => {
            const target = Number(numEl.textContent.trim());
            if (!target) return;
            const c = { v: 0 };
            qTl.to(c, {
              v: target,
              duration: 0.9,
              ease: 'power2.out',
              onUpdate: () => { numEl.textContent = String(Math.round(c.v)); },
              onComplete: () => { numEl.textContent = String(target); }
            }, 0.22);
          });
        }
      }

      // 5. Sticky Skills Card Stack + interactive ruler progress telemetry
      const skCards = Array.from(document.querySelectorAll('#skStack .sk-card'));
      if (skCards.length) {
        const arriveVals = skCards.map((_, i) => (i === 0 ? 1 : 0));
        const emitSkillState = () => {
          if (!hooks.onSkillStack) return;
          let active = 0;
          arriveVals.forEach((v, idx) => {
            if (v > 0.55) active = idx;
          });
          const progress = skCards.length > 1
            ? arriveVals.slice(1).reduce((sum, v) => sum + v, 0) / (skCards.length - 1)
            : 0;
          hooks.onSkillStack(active, progress);
        };
        emitSkillState();

        skCards.forEach((card, i) => {
          const next = skCards[i + 1];
          const panel = card.querySelector('.sk-panel');
          card.style.setProperty('--in', i === 0 ? '1' : '0');
          card.style.setProperty('--dim', '0');
          if (i > 0) {
            const arrive = { t: 0 };
            ScrollTrigger.create({
              trigger: card,
              start: 'top 92%',
              end: 'top 24%',
              scrub: 0.22,
              onUpdate: self => {
                arrive.t = 1 - Math.pow(1 - self.progress, 3);
                arriveVals[i] = arrive.t;
                card.style.setProperty('--in', arrive.t.toFixed(3));
                emitSkillState();
              }
            });
          }
          if (!next) return;
          const cover = { t: 0 };
          ScrollTrigger.create({
            trigger: next,
            start: 'top 80%',
            end: 'top 18%',
            scrub: 0.3,
            onUpdate: self => {
              cover.t = self.progress;
              card.style.setProperty('--dim', (cover.t * 0.44).toFixed(3));
              if (panel && innerWidth > 760) {
                panel.style.transform = `scale(${(1 - cover.t * 0.032).toFixed(4)})`;
              } else if (panel) {
                panel.style.transform = '';
              }
            },
            onLeaveBack: () => {
              card.style.setProperty('--dim', '0');
              if (panel) panel.style.transform = '';
            }
          });
        });
      }

      // 5b. Technical monospace cipher-decode micro-reveal (strictly restrained to tagged mono labels)
      const SCRAMBLE_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·/';
      document.querySelectorAll('[data-scramble]').forEach(el => {
        const src = el.dataset.rmSrc || el.textContent;
        el.dataset.rmSrc = src;
        if (!src || src.length < 3) return;
        const state = { p: 0 };
        ScrollTrigger.create({
          trigger: el,
          start: 'top 90%',
          once: true,
          onEnter: () => {
            gsap.to(state, {
              p: 1,
              duration: 0.44,
              ease: 'power2.out',
              onUpdate: () => {
                const locked = Math.floor(state.p * src.length);
                let out = '';
                for (let idx = 0; idx < src.length; idx++) {
                  const ch = src[idx];
                  if (ch === ' ' || idx < locked) out += ch;
                  else out += SCRAMBLE_GLYPHS[(idx * 7 + Math.floor(state.p * 29)) % SCRAMBLE_GLYPHS.length];
                }
                el.textContent = out;
              },
              onComplete: () => { el.textContent = src; }
            });
          }
        });
        addCleanup(() => { el.textContent = src; });
      });

      // 6. Batched card entrances across Projects row 1, Research, Achievements, Beyond the Code
      document.querySelectorAll('#projRow1, #projRow2, #research .rs-cta, #achievements .ach-cell, #education .edu, #contact .c-intro, #contact .form').forEach(el => {
        if (el.closest('#projRow2') && el.closest('#projRow2').hidden) return;
        const fromX = innerWidth >= 1100
          ? (el.classList.contains('from-left') ? -38 : el.classList.contains('from-right') ? 38 : 0)
          : 0;
        gsap.from(el, {
          x: fromX,
          y: fromX ? 0 : 28,
          opacity: 0,
          duration: 0.72,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: el, start: 'top 86%', once: true }
        });
      });

      const batchTargets = '.rs-card, .bx-card, .bx-work';
      const batchEls = Array.from(document.querySelectorAll(batchTargets));
      if (batchEls.length) {
        gsap.set(batchEls, { opacity: 0, y: 26, scale: 0.985 });
        ScrollTrigger.batch(batchEls, {
          start: 'top 87%',
          once: true,
          onEnter: items => {
            gsap.to(items, {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.7,
              stagger: 0.08,
              ease: 'power3.out',
              clearProps: 'transform,opacity'
            });
          }
        });
      }

      // 7. Experience Timeline: scrubbed progress beam + milestone node spring pop + alternating entries
      const tl = document.getElementById('tl');
      const tlFill = document.getElementById('tlFill');
      const tlItems = Array.from(document.querySelectorAll('#tl .tl-item'));
      if (tl && tlFill) {
        gsap.fromTo(tlFill, { scaleY: 0.015, transformOrigin: 'top center' }, {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: tl,
            start: 'top 62%',
            end: 'bottom 58%',
            scrub: 0.25,
            onUpdate: () => {
              const fillRect = tlFill.getBoundingClientRect();
              const reach = fillRect.top + fillRect.height;
              tlItems.forEach(item => {
                const node = item.querySelector('.tl-node');
                if (!node) return;
                const center = node.getBoundingClientRect().top + node.offsetHeight / 2;
                const hit = center <= reach + 2;
                const wasHit = node.classList.contains('is-past');
                if (hit !== wasHit) {
                  node.classList.toggle('is-past', hit);
                  if (hit && Motion) {
                    Motion.animate(node, { scale: [1, 1.18, 1] }, SPRINGS.snappy);
                  }
                  if (hooks.onTimelineNode) hooks.onTimelineNode(node, hit);
                }
              });
            }
          }
        });
      }

      tlItems.forEach((item, idx) => {
        const card = item.querySelector('.tl-card');
        const side = item.querySelector('.tl-side');
        const details = item.querySelectorAll('.tl-sub, .pts li');
        const isDesktop = innerWidth >= 960;
        const dir = idx % 2 === 0 ? -1 : 1;
        const itemTl = gsap.timeline({
          scrollTrigger: { trigger: item, start: 'top 85%', once: true }
        });
        if (card) {
          itemTl.from(card, {
            x: isDesktop ? dir * 34 : 0,
            y: isDesktop ? 0 : 24,
            opacity: 0,
            duration: 0.72,
            ease: 'power3.out',
            clearProps: 'transform,opacity'
          }, 0);
        }
        if (side && isDesktop) {
          itemTl.from(side, {
            x: -dir * 24,
            opacity: 0,
            duration: 0.68,
            ease: 'power3.out',
            clearProps: 'transform,opacity'
          }, 0.08);
        }
        if (details.length) {
          itemTl.from(details, {
            x: isDesktop ? dir * 12 : 0,
            y: isDesktop ? 0 : 10,
            opacity: 0,
            duration: 0.4,
            stagger: 0.045,
            ease: 'power2.out',
            clearProps: 'transform,opacity'
          }, 0.16);
        }
      });

      const rsCtaIcon = document.querySelector('#research .rs-cta-ic');
      if (rsCtaIcon) {
        gsap.from(rsCtaIcon, {
          scale: 0.78,
          rotate: -14,
          duration: 0.62,
          ease: 'back.out(1.6)',
          clearProps: 'transform',
          scrollTrigger: { trigger: '#research .rs-cta', start: 'top 86%', once: true }
        });
      }

      const bxFacts = document.querySelectorAll('#beyond .bx-facts li');
      if (bxFacts.length) {
        gsap.from(bxFacts, {
          x: 16,
          opacity: 0,
          duration: 0.5,
          stagger: 0.09,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: '#beyond .bx-facts', start: 'top 86%', once: true }
        });
      }

      bindCardTilt('#skills', '.sk-panel', { spotlightOnly: true });

      // 8. Degree progress bar + numeric tick-up
      const eduProg = document.getElementById('eduProg');
      const eduFill = document.getElementById('eduFill');
      const eduPct = document.getElementById('eduPct');
      if (eduProg && eduFill) {
        const targetPct = eduFill.style.getPropertyValue('--p') || '45%';
        const numTarget = parseInt(targetPct, 10) || 45;
        gsap.set(eduFill, { transformOrigin: 'left center', scaleX: 0 });
        ScrollTrigger.create({
          trigger: eduProg,
          start: 'top 86%',
          once: true,
          onEnter: () => {
            gsap.to(eduFill, { scaleX: 1, duration: 0.95, ease: 'power3.out', clearProps: 'transform' });
            if (eduPct) {
              const p = { v: 0 };
              gsap.to(p, {
                v: numTarget,
                duration: 0.95,
                ease: 'power2.out',
                onUpdate: () => { eduPct.textContent = Math.round(p.v) + '%'; },
                onComplete: () => { eduPct.textContent = targetPct; }
              });
            }
          }
        });
      }

      // 9. Mount orbital-spark Lottie medallions inside section dividers (paused offscreen via IntersectionObserver)
      if (lottie) {
        document.querySelectorAll('.glow-line').forEach(line => {
          let holder = line.querySelector('.glow-lottie');
          if (!holder) {
            holder = document.createElement('span');
            holder.className = 'glow-lottie';
            holder.setAttribute('aria-hidden', 'true');
            line.appendChild(holder);
          }
          mountLottie(holder, 'assets/lottie/orbital-spark.json', { loop: true, autoplay: true });
        });
      }
    });

    if (hooks.afterInit) hooks.afterInit();
    return true;
  }

  /* ---------- Detail pages (achievements/* & creations/*) choreography ---------- */
  function initDetailMotion() {
    if (!document.body.classList.contains('dp')) return false;
    syncFlags();
    if (!gsap || !ScrollTrigger || !canAnimate()) return false;
    if (mm) mm.revert();
    mm = gsap.matchMedia();

    const isScience = document.getElementById('main')?.classList.contains('sci');

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const crumbs = document.querySelector('.dp-crumbs');
      const eyebrow = document.querySelector('.dp-head .eyebrow');
      const h1 = isScience ? null : document.querySelector('.dp-head h1');
      const h1Words = h1 ? splitWords(h1) : [];
      const meta = document.querySelectorAll('.dp-meta > *');
      const lead = document.querySelector('.cr-lead');

      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      if (crumbs) tl.from(crumbs, { y: 10, opacity: 0, duration: 0.4, clearProps: 'transform,opacity' }, 0);
      if (eyebrow) tl.from(eyebrow, { y: 10, scale: 0.95, opacity: 0, duration: 0.42, clearProps: 'transform,opacity' }, 0.05);
      if (h1Words.length) {
        tl.from(h1Words, {
          yPercent: 98,
          filter: 'blur(7px)',
          opacity: 0,
          duration: 0.7,
          stagger: 0.055,
          clearProps: 'transform,opacity,filter'
        }, 0.08);
      }
      if (meta.length) tl.from(meta, { y: 12, opacity: 0, duration: 0.44, stagger: 0.05, clearProps: 'transform,opacity' }, 0.22);
      if (lead) tl.from(lead, { y: 14, opacity: 0, duration: 0.5, clearProps: 'transform,opacity' }, 0.28);

      // Detail-page reading telemetry bar + subtle parallax on hero imagery
      let dpProg = document.querySelector('.progress');
      if (!dpProg) {
        dpProg = document.createElement('div');
        dpProg.className = 'progress';
        dpProg.setAttribute('aria-hidden', 'true');
        document.body.appendChild(dpProg);
        addCleanup(() => dpProg.remove());
      }
      gsap.fromTo(dpProg, { scaleX: 0 }, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: true }
      });

      // Achievement & Heartbeat prose/facts/steps/gallery reveals (skip .sci-world so science.js owns its apertures)
      if (!isScience) {
        const dpHeroImg = document.querySelector('.dp-hero img');
        if (dpHeroImg && hasFinePointer() && innerWidth > 760) {
          gsap.fromTo(dpHeroImg, { scale: 1.08, yPercent: -3 }, {
            scale: 1.08,
            yPercent: 3,
            ease: 'none',
            scrollTrigger: { trigger: '.dp-hero', start: 'top bottom', end: 'bottom top', scrub: 0.6 }
          });
        }
        bindCardTilt(document, '.dp-facts', { maxDeg: 2.2 });
        bindCardTilt(document, '.dp-hero', { spotlightOnly: true });

        document.querySelectorAll('.dp-text, .cr-how').forEach(block => {
          gsap.from(block, {
            y: 24,
            opacity: 0,
            duration: 0.68,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: block, start: 'top 86%', once: true }
          });
        });
        const stepsWrap = document.querySelector('.dp-steps');
        const steps = document.querySelectorAll('.dp-steps li');
        if (stepsWrap && steps.length) {
          const stepState = { p: 0 };
          stepsWrap.style.setProperty('--step-p', '0');
          const sTl = gsap.timeline({
            scrollTrigger: { trigger: stepsWrap, start: 'top 86%', once: true }
          });
          sTl.to(stepState, {
            p: 1,
            duration: 0.8,
            ease: 'power3.out',
            onUpdate: () => stepsWrap.style.setProperty('--step-p', stepState.p.toFixed(3)),
            onComplete: () => stepsWrap.style.removeProperty('--step-p')
          }, 0);
          sTl.from(steps, {
            x: -14,
            opacity: 0,
            duration: 0.55,
            stagger: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,opacity'
          }, 0.05);
          addCleanup(() => stepsWrap.style.removeProperty('--step-p'));
        }
        const factsBox = document.querySelector('.dp-facts');
        const factRows = document.querySelectorAll('.dp-facts dl > div');
        if (factsBox && factRows.length) {
          const fTl = gsap.timeline({
            scrollTrigger: { trigger: factsBox, start: 'top 86%', once: true }
          });
          fTl.from(factsBox, { y: 18, opacity: 0, duration: 0.46, ease: 'power3.out', clearProps: 'transform,opacity' }, 0);
          fTl.from(factRows, { x: 10, opacity: 0, duration: 0.32, stagger: 0.04, ease: 'power2.out', clearProps: 'transform,opacity' }, 0.06);
        }
        const galItems = Array.from(document.querySelectorAll('.dp-gallery li'));
        if (galItems.length) {
          gsap.set(galItems, { opacity: 0, y: 26 });
          ScrollTrigger.batch(galItems, {
            start: 'top 88%',
            once: true,
            onEnter: items => {
              gsap.to(items, {
                opacity: 1,
                y: 0,
                duration: 0.72,
                stagger: 0.08,
                ease: 'power3.out',
                clearProps: 'transform,opacity'
              });
              items.forEach(li => {
                const img = li.querySelector('img');
                if (img) gsap.fromTo(img, { scale: 1.09 }, { scale: 1, duration: 1.05, ease: 'power3.out', clearProps: 'transform' });
              });
            }
          });
        }
      }

      const endEl = document.querySelector('.dp-end');
      if (endEl) {
        gsap.from(endEl, {
          y: 20,
          opacity: 0,
          duration: 0.58,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: endEl, start: 'top 90%', once: true }
        });
      }

      const floatPill = document.querySelector('.dp-float');
      if (floatPill && Motion) {
        Motion.animate(floatPill, { opacity: [0, 1], y: [18, 0] }, { ...SPRINGS.gentle, delay: 0.25 });
      }
    });

    return true;
  }

  /* ---------- Reactive reduced-motion + bfcache lifecycle ---------- */
  const onReduceChange = () => {
    syncFlags();
    if (!canAnimate()) {
      destroyAll();
    } else if (document.body.classList.contains('dp')) {
      initDetailMotion();
      window.dispatchEvent(new CustomEvent('rm:motion-restore'));
    } else {
      window.dispatchEvent(new CustomEvent('rm:motion-restore'));
    }
  };
  reduceMQ.addEventListener('change', onReduceChange);

  const onVisChange = () => {
    lottieEntries.forEach(syncLottieItem);
  };
  document.addEventListener('visibilitychange', onVisChange);

  window.addEventListener('pagehide', () => {
    destroyAll();
  });

  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    syncFlags();
    if (document.body.classList.contains('dp')) initDetailMotion();
    window.dispatchEvent(new CustomEvent('rm:motion-restore'));
  });

  window.RMMotion = Object.freeze({
    get active() { return canAnimate(); },
    get gsap() { return canAnimate() ? gsap : null; },
    get ScrollTrigger() { return canAnimate() ? ScrollTrigger : null; },
    get Flip() { return canAnimate() ? Flip : null; },
    get Motion() { return canAnimate() ? Motion : null; },
    get lottie() { return lottie; },
    get scrollOwnsChrome() { return scrollOwnsChrome && canAnimate(); },
    SPRINGS,
    hasFinePointer,
    canAnimate,
    addCleanup,
    bindSpringPress,
    bindMagnetic,
    bindCardTilt,
    animateNavIndicator,
    animateMobileMenu,
    animateToast,
    openBotModal,
    closeBotModal,
    flipBotExpand,
    animateMessage,
    animateStatCounters,
    flipRevealPanel,
    mountLottie,
    splitWords,
    initMainMotion,
    initDetailMotion,
    refreshScroll: () => { if (ScrollTrigger && canAnimate()) ScrollTrigger.refresh(); },
    destroyAll
  });
})();

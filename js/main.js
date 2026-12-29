(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const mqMotion = matchMedia('(prefers-reduced-motion: no-preference)');
  const motion = () => mqMotion.matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasIO = 'IntersectionObserver' in window;
  const rm = window.RMMotion;
  const EMAIL = 'razibmiah2003@gmail.com';
  const debounce = (fn, ms) => { let t; return () => { clearTimeout(t); t = setTimeout(fn, ms); }; };

  /* ---------- toast + copy ---------- */
  const toastEl = $('#toast');
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    if (rm) rm.animateToast(toastEl, true);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (rm) rm.animateToast(toastEl, false);
      toastEl.classList.remove('show');
    }, 2600);
  }
  function selectText(el) {
    if (!el) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }
  const copyState = new WeakMap();
  function flashCopied(btn) {
    if (!btn) return;
    let saved = copyState.get(btn);
    if (!saved) {
      saved = { html: btn.innerHTML, timer: 0 };
      copyState.set(btn, saved);
    }
    clearTimeout(saved.timer);
    const row = btn.closest('.c-row');
    btn.classList.add('is-copied');
    if (row) row.classList.add('is-copied');
    const hasIcon = Boolean(btn.querySelector('.ic'));
    btn.innerHTML = (hasIcon ? '<svg class="ic" aria-hidden="true"><use href="#i-check"/></svg>' : '') + '<span>Copied</span>';
    saved.timer = setTimeout(() => {
      btn.classList.remove('is-copied');
      if (row) row.classList.remove('is-copied');
      btn.innerHTML = saved.html;
    }, 1800);
  }
  function copyText(text, fallbackEl, triggerBtn) {
    let p;
    try { p = navigator.clipboard.writeText(text); } catch (e) { p = Promise.reject(e); }
    p.then(
      () => {
        flashCopied(triggerBtn);
        toast('Copied to clipboard');
      },
      () => {
        selectText(fallbackEl);
        toast(fallbackEl ? 'Selected. Copy it with your keyboard or menu.' : 'Email: ' + EMAIL);
      }
    );
  }
  $$('[data-copy="email"]').forEach(b => b.addEventListener('click', () => copyText(EMAIL, $('#emailText'), b)));

  /* ---------- nav: menu, scrollspy, sliding indicator ---------- */
  const nav = $('#nav');
  const menuBtn = $('#menuBtn');
  const pill = $('#navPill');
  const ind = $('#navInd');
  const links = $$('#navLinks a');
  const hireBtn = $('.nav .hire');
  if (hireBtn) {
    let hireTimer = 0;
    const setHireStage = s => { hireBtn.dataset.stage = s; };
    const startHire = () => {
      if (!motion() || hireBtn.classList.contains('is-current')) return;
      clearTimeout(hireTimer);
      setHireStage('paired');
      hireTimer = setTimeout(() => {
        if (hireBtn.dataset.stage === 'paired') setHireStage('engaged');
      }, 320);
    };
    const resetHire = () => {
      clearTimeout(hireTimer);
      setHireStage('idle');
    };
    hireBtn.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') startHire(); });
    hireBtn.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') resetHire(); });
    hireBtn.addEventListener('focus', startHire);
    hireBtn.addEventListener('blur', resetHire);
    hireBtn.addEventListener('click', resetHire);
  }
  const researchCta = $('#researchCta');
  if (researchCta) {
    let bookTimer = 0;
    const setBookStage = s => { researchCta.dataset.stage = s; };
    const startBook = () => {
      if (!motion()) return;
      clearTimeout(bookTimer);
      setBookStage('paired');
      bookTimer = setTimeout(() => {
        if (researchCta.dataset.stage === 'paired') setBookStage('engaged');
      }, 540);
    };
    const resetBook = () => {
      clearTimeout(bookTimer);
      setBookStage('idle');
    };
    researchCta.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') startBook(); });
    researchCta.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') resetBook(); });
    researchCta.addEventListener('focus', startBook);
    researchCta.addEventListener('blur', resetBook);
    researchCta.addEventListener('click', resetBook);
  }
  // Contact has no tab of its own: while it's on screen, the blue drop steps aside and Hire Me lights up instead
  const spySections = [...links.map(a => document.getElementById(a.hash.slice(1))), document.getElementById('contact')].filter(Boolean);
  let spyTops = [];
  let lastSpyDocH = 0;
  function measureSpy() {
    const sy = scrollY;
    lastSpyDocH = document.documentElement.scrollHeight;
    spyTops = spySections.map(s => s.getBoundingClientRect().top + sy);
  }
  let activeId = 'hero';
  function moveInd() {
    const a = links.find(l => l.classList.contains('active'));
    if (!a || getComputedStyle(ind).display === 'none') return;
    const pr = pill.getBoundingClientRect();
    const ar = a.getBoundingClientRect();
    const x = ar.left - pr.left - pill.clientLeft;
    const w = ar.width;
    const ready = pill.classList.contains('ind-on');
    if (rm && rm.active && (rm.gsap || rm.Motion)) {
      rm.animateNavIndicator(ind, x, w, !pill.classList.contains('ind-off'), ready);
      if (!ready) requestAnimationFrame(() => pill.classList.add('ind-on'));
      return;
    }
    pill.style.setProperty('--ind-x', x + 'px');
    pill.style.setProperty('--ind-w', w + 'px');
    if (!ready) requestAnimationFrame(() => pill.classList.add('ind-on'));
  }
  function setActive(id) {
    if (id === activeId) return;
    activeId = id;
    links.forEach(a => {
      const on = a.hash === '#' + id;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    const inPill = links.some(a => a.hash === '#' + id && a.offsetParent !== null);
    pill.classList.toggle('ind-off', !inPill);
    if (hireBtn) hireBtn.classList.toggle('is-current', id === 'contact');
    if (!inPill) {
      if (rm && rm.active && (rm.gsap || rm.Motion)) rm.animateNavIndicator(ind, 0, 0, false, false);
      return;
    }
    moveInd();
    if (!(rm && rm.active && rm.Motion) && motion() && pill.classList.contains('ind-on')) {
      ind.classList.remove('moving');
      void ind.offsetWidth;
      ind.classList.add('moving');
    }
  }
  function spyId() {
    const docH = document.documentElement.scrollHeight;
    if (!spyTops.length || Math.abs(docH - lastSpyDocH) > 12) measureSpy();
    const line = scrollY + innerHeight * 0.45;
    for (let i = spySections.length - 1; i >= 0; i--) {
      if (spyTops[i] <= line) return spySections[i].id;
    }
    return spySections[0].id;
  }
  function spy() { setActive(spyId()); }
  function setMenu(open) {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (rm && innerWidth <= 1024) rm.animateMobileMenu(pill, open, '#navLinks a');
  }
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  links.forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', e => {
    if (nav.classList.contains('open') && !nav.contains(e.target)) setMenu(false);
  });

  /* ---------- typing ---------- */
  function typeLoop(el, words, o) {
    if (!el || !words.length || !motion()) return;
    let w = 0;
    let txt = words[0];
    let deleting = true;
    const step = () => {
      if (!motion()) { el.textContent = words[0]; return; }
      if (deleting) {
        txt = txt.slice(0, -1);
        el.textContent = txt || '\u200B';
        if (!txt) { deleting = false; w = (w + 1) % words.length; setTimeout(step, 360); return; }
        setTimeout(step, o.erase);
        return;
      }
      txt = words[w].slice(0, txt.length + 1);
      el.textContent = txt;
      if (txt === words[w]) { deleting = true; setTimeout(step, o.pause); return; }
      setTimeout(step, o.type);
    };
    setTimeout(step, o.start + o.pause);
  }
  typeLoop($('#typed'), ['Turning Ideas into Fast Software', 'Building Smart AI Systems', 'Exploring Quantum Machine Learning', 'Where Code Meets Qubits', 'Welcome to My Portfolio'], { type: 95, erase: 55, pause: 1800, start: 700 });
  typeLoop($('#roleTyped'), ['Full-Stack Engineer', 'AI/ML Engineer', 'Problem Solver'], { type: 100, erase: 55, pause: 2600, start: 2600 });

  /* ---------- section titles rise word by word + scroll reveals ---------- */
  // Defer word-splitting and scroll reveals to RMMotion (GSAP + ScrollTrigger) when active;
  // fall back to CSS reveal classes + IntersectionObserver otherwise.
  if (!(rm && rm.active && rm.gsap) && motion() && hasIO) {
    const wrapWord = node => {
      const m = document.createElement('span');
      m.className = 'wm';
      const w = document.createElement('span');
      w.className = 'w';
      w.append(node);
      m.append(w);
      return m;
    };
    $$('.sec-head h2, .foot-cta h2').forEach(h => {
      const parts = [];
      Array.from(h.childNodes).forEach(n => {
        if (n.nodeType !== 3) { parts.push(wrapWord(n)); return; }
        n.textContent.split(/(\s+)/).forEach(t => {
          if (t) parts.push(/^\s+$/.test(t) ? document.createTextNode(t) : wrapWord(document.createTextNode(t)));
        });
      });
      h.replaceChildren(...parts);
      h.classList.add('words');
      h.querySelectorAll('.w').forEach((w, i) => w.style.setProperty('--wi', i));
    });
    root.classList.add('reveal-on');
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        const el = en.target;
        if (en.isIntersecting) {
          el.classList.remove('out-up');
          el.classList.add('in');
        } else {
          el.classList.remove('in');
          el.classList.toggle('out-up', en.boundingClientRect.top < 0);
        }
      });
    }, { threshold: 0.07, rootMargin: '0px 0px -36px 0px' });
    $$('.reveal').forEach(el => io.observe(el));
  }

  /* ---------- seamless skill ticker loops ---------- */
  const touchUI = matchMedia('(pointer: coarse), (max-width: 760px)');
  const loops = $$('.ticker').map(r => [r, 38]);
  function applyLoops() {
    loops.forEach(([row]) => {
      const track = row.querySelector('.track');
      $$(':scope > .clone', track).forEach(n => n.remove());
      row.classList.remove('looping');
    });
    if (!motion()) return;
    const measured = loops.map(([row, speed]) => {
      if (row.hidden) return null;
      const track = row.querySelector('.track');
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const setW = track.scrollWidth + gap;
      const rowW = row.clientWidth;
      return setW >= 60 ? { row, track, speed, setW, rowW } : null;
    });
    measured.forEach(m => {
      if (!m) return;
      const { row, track, speed, setW, rowW } = m;
      const originals = Array.from(track.children);
      const copies = Math.max(1, Math.ceil(rowW / setW));
      row.classList.add('looping');
      for (let k = 0; k < copies; k++) {
        originals.forEach(ch => {
          const c = ch.cloneNode(true);
          c.classList.add('clone');
          // Keep visual copies out of the tab order, but let their visible links still respond to clicks.
          c.setAttribute('aria-hidden', 'true');
          c.querySelectorAll('img[loading="lazy"]').forEach(img => { img.loading = 'eager'; });
          c.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
          c.querySelectorAll('a, button').forEach(n => n.setAttribute('tabindex', '-1'));
          track.appendChild(c);
        });
      }
      track.style.setProperty('--loop', setW + 'px');
      track.style.setProperty('--dur', (setW / speed).toFixed(1) + 's');
    });
  }
  if (mqMotion.addEventListener) mqMotion.addEventListener('change', applyLoops);

  /* ---------- mouse dragging with momentum glide for the project strips ---------- */
  $$('.proj-row').forEach(projectRow => {
    let drag = null, dragged = false, momRaf = 0;
    const stopMomentum = () => { if (momRaf) { cancelAnimationFrame(momRaf); momRaf = 0; } };
    projectRow.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      stopMomentum();
      const now = performance.now();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, lastT: now, vx: 0, scroll: projectRow.scrollLeft };
      dragged = false;
    });
    window.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 5 && Math.abs(dx) > Math.abs(e.clientY - drag.y)) {
        dragged = true;
        projectRow.classList.add('dragging');
      }
      if (dragged) {
        const now = performance.now();
        const dt = Math.max(8, now - drag.lastT);
        const instVx = (e.clientX - drag.lastX) / dt;
        drag.vx = drag.vx * 0.55 + instVx * 0.45;
        drag.lastX = e.clientX;
        drag.lastT = now;
        projectRow.scrollLeft = drag.scroll - dx;
        const maxSl = Math.max(0, projectRow.scrollWidth - projectRow.clientWidth);
        const tr = projectRow.querySelector('.track');
        if (motion() && ((drag.scroll - dx) < 0 || (drag.scroll - dx) > maxSl)) {
          const over = (drag.scroll - dx) < 0 ? -(drag.scroll - dx) : (maxSl - (drag.scroll - dx));
          const stretch = Math.max(-28, Math.min(28, over * 0.22));
          if (tr) tr.style.transform = `translate3d(${stretch.toFixed(1)}px,0,0)`;
        } else if (tr && tr.style.transform) {
          tr.style.transform = '';
        }
        e.preventDefault();
      }
    });
    window.addEventListener('pointerup', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const tr = projectRow.querySelector('.track');
      if (tr && tr.style.transform) {
        if (motion() && tr.animate) {
          const cur = tr.style.transform;
          tr.style.transform = '';
          tr.animate([{ transform: cur }, { transform: 'translate3d(0,0,0)' }], { duration: 240, easing: 'cubic-bezier(.22,1,.36,1)' });
        } else tr.style.transform = '';
      }
      const releaseVx = performance.now() - drag.lastT < 100 ? drag.vx : 0;
      const wasDragged = dragged;
      drag = null;
      if (wasDragged && motion() && Math.abs(releaseVx) > 0.14) {
        let vel = Math.max(-2.6, Math.min(2.6, releaseVx)) * 16;
        const glide = () => {
          const prev = projectRow.scrollLeft;
          projectRow.scrollLeft = prev - vel;
          vel *= 0.92;
          if (Math.abs(vel) > 0.35 && projectRow.scrollLeft !== prev) {
            momRaf = requestAnimationFrame(glide);
          } else {
            momRaf = 0;
            projectRow.classList.remove('dragging');
          }
        };
        momRaf = requestAnimationFrame(glide);
      } else {
        projectRow.classList.remove('dragging');
      }
      setTimeout(() => { dragged = false; }, 0);
    });
    window.addEventListener('pointercancel', () => {
      stopMomentum();
      const tr = projectRow.querySelector('.track');
      if (tr && tr.style.transform) tr.style.transform = '';
      drag = null;
      dragged = false;
      projectRow.classList.remove('dragging');
    });
    projectRow.addEventListener('wheel', stopMomentum, { passive: true });
    projectRow.addEventListener('touchstart', stopMomentum, { passive: true });
    projectRow.addEventListener('click', e => {
      if (!dragged) return;
      e.preventDefault();
      e.stopPropagation();
      dragged = false;
    }, true);
  });

  const projRow1 = $('#projRow1');
  const projPrev = $('#projPrev');
  const projNext = $('#projNext');
  const projIdx = $('#projIdx');
  const projRailFill = $('#projRailFill');
  const projDots = $('#projDots');
  const projDomains = $('#projDomains');
  let activeDomainFilter = 'all';
  let applyDomainFilterFn = null;
  if (projRow1 && projPrev && projNext && projIdx) {
    const cards = $$('.proj-card', projRow1);
    const visibleCards = () => cards.filter(c => !c.hidden);
    const pad2 = n => String(n).padStart(2, '0');
    let syncRaf = 0;
    let steppedIdx = 0;
    let programmaticUntil = 0;
    let dotBtns = [];
    const buildDots = () => {
      if (!projDots) return;
      const list = visibleCards();
      projDots.textContent = '';
      dotBtns = [];
      list.forEach((card, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'proj-dot' + (i === 0 ? ' is-active' : '');
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', String(i === 0));
        const name = card.querySelector('h3')?.textContent.trim() || `Project ${i + 1}`;
        b.setAttribute('aria-label', `Show project ${pad2(i + 1)}: ${name}`);
        b.title = `${pad2(i + 1)} · ${name}`;
        b.addEventListener('click', () => {
          steppedIdx = i;
          programmaticUntil = performance.now() + 900;
          renderProjNav(i);
          projRow1.scrollTo({ left: scrollTargetForCard(i), behavior: motion() ? 'smooth' : 'auto' });
        });
        projDots.appendChild(b);
        dotBtns.push(b);
      });
    };
    buildDots();
    const nearestCardIdx = () => {
      const list = visibleCards();
      if (!list.length) return 0;
      const cw = projRow1.clientWidth;
      const maxScroll = Math.max(0, projRow1.scrollWidth - cw);
      const sl = projRow1.scrollLeft;
      if (sl <= 6) return 0;
      if (maxScroll > 10 && sl >= maxScroll - 8) return list.length - 1;
      const anchor = sl + cw * 0.5;
      let activeIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < list.length; i++) {
        const mid = list[i].offsetLeft + list[i].offsetWidth * 0.5;
        const dist = Math.abs(mid - anchor);
        if (dist < bestDist) { bestDist = dist; activeIdx = i; }
      }
      return activeIdx;
    };
    const scrollTargetForCard = idx => {
      const list = visibleCards();
      const cw = projRow1.clientWidth;
      const maxScroll = Math.max(0, Math.round(projRow1.scrollWidth - cw));
      if (!list.length || maxScroll <= 8 || idx <= 0) return 0;
      if (idx >= list.length - 1) return maxScroll;
      const centerPos = Math.round(list[idx].offsetLeft + list[idx].offsetWidth * 0.5 - cw * 0.5);
      const clamped = Math.max(0, Math.min(maxScroll, centerPos));
      if (clamped <= 4) return Math.round((maxScroll * idx) / Math.max(1, list.length - 1));
      return clamped;
    };
    const renderProjNav = activeIdx => {
      const list = visibleCards();
      const total = list.length;
      const safeIdx = Math.max(0, Math.min(Math.max(0, total - 1), activeIdx));
      const maxScroll = Math.max(0, projRow1.scrollWidth - projRow1.clientWidth);
      projIdx.textContent = pad2(safeIdx + 1) + ' / ' + pad2(total);
      projPrev.disabled = safeIdx <= 0;
      projNext.disabled = maxScroll <= 8 || safeIdx >= total - 1;
      if (projRailFill) {
        const frac = maxScroll > 8 ? Math.max(1 / Math.max(1, total), Math.min(1, projRow1.scrollLeft / maxScroll)) : 1;
        projRailFill.style.transform = `scaleX(${Math.max(0.08, frac).toFixed(4)})`;
      }
      dotBtns.forEach((b, i) => {
        const on = i === safeIdx;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
    };
    const syncProjNav = () => {
      syncRaf = 0;
      if (!visibleCards().length) return;
      const activeIdx = performance.now() < programmaticUntil ? steppedIdx : nearestCardIdx();
      renderProjNav(activeIdx);
    };
    const stepProj = dir => {
      const list = visibleCards();
      if (!list.length) return;
      const baseIdx = performance.now() < programmaticUntil ? steppedIdx : nearestCardIdx();
      const nextIdx = Math.max(0, Math.min(list.length - 1, baseIdx + dir));
      steppedIdx = nextIdx;
      programmaticUntil = performance.now() + 900;
      renderProjNav(nextIdx);
      const target = scrollTargetForCard(nextIdx);
      projRow1.scrollTo({ left: target, behavior: motion() ? 'smooth' : 'auto' });
    };
    const applyDomainFilter = domainKey => {
      activeDomainFilter = domainKey || 'all';
      cards.forEach(c => {
        const match = activeDomainFilter === 'all' || c.dataset.domain === activeDomainFilter;
        c.hidden = !match;
      });
      if (projDomains) {
        $$('.proj-dom-btn', projDomains).forEach(btn => {
          const on = btn.dataset.domainFilter === activeDomainFilter;
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-pressed', String(on));
        });
      }
      steppedIdx = 0;
      programmaticUntil = 0;
      projRow1.scrollTo({ left: 0, behavior: 'auto' });
      buildDots();
      renderProjNav(0);
    };
    applyDomainFilterFn = applyDomainFilter;
    if (projDomains) {
      projDomains.addEventListener('click', e => {
        const btn = e.target.closest('.proj-dom-btn');
        if (!btn) return;
        applyDomainFilter(btn.dataset.domainFilter);
      });
    }
    const clearStepLock = () => { programmaticUntil = 0; };
    projRow1.addEventListener('pointerdown', clearStepLock, { passive: true });
    projRow1.addEventListener('wheel', clearStepLock, { passive: true });
    projRow1.addEventListener('touchstart', clearStepLock, { passive: true });
    projPrev.addEventListener('click', () => stepProj(-1));
    projNext.addEventListener('click', () => stepProj(1));
    projRow1.addEventListener('scroll', () => { if (!syncRaf) syncRaf = requestAnimationFrame(syncProjNav); }, { passive: true });
    projRow1.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); stepProj(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepProj(-1); }
    });
    window.addEventListener('resize', () => { programmaticUntil = 0; if (!syncRaf) syncRaf = requestAnimationFrame(syncProjNav); }, { passive: true });
    syncProjNav();
  }

  const moreProjects = $('#moreProj');
  const conceptRow = $('#projRow2');
  if (moreProjects && conceptRow) {
    moreProjects.addEventListener('click', () => {
      const opening = conceptRow.hidden;
      moreProjects.setAttribute('aria-expanded', String(opening));
      $('.lbl', moreProjects).textContent = opening ? 'Show Fewer Projects' : 'Show More Projects';
      if (opening) conceptRow.classList.add('in');
      if (rm && rm.active && rm.gsap) rm.flipRevealPanel(conceptRow, opening);
      else conceptRow.hidden = !opening;
    });
  }

  /* ---------- skills timeline: stacked cards ---------- */
  // Each card sticks under the nav and the next one slides over it. Every card gets the height of the tallest,
  // so the stack leaves the screen together; a card taller than the screen sticks lower, with its bottom in view.
  const skStack = $('#skStack');
  const skCards = $$('.sk-card', skStack);
  const skRuler = $('#skRuler');
  const skRulerBtns = skRuler ? $$('[data-sk-idx]', skRuler) : [];
  const skTabs = $$('.sk-tab[data-sk-idx]', skStack);
  let skOn = false, skTop = 0, skH = 1, skY0 = 0, skStep = 1, lastSkActive = -1, lastSkProg = '';
  const skLast = skCards.map(() => ({ inn: '', dim: '' }));
  function syncSkillUi(activeIdx, progress) {
    if (skRuler) {
      const pStr = Math.max(0, Math.min(1, progress)).toFixed(3);
      if (pStr !== lastSkProg) {
        lastSkProg = pStr;
        skRuler.style.setProperty('--sk-p', pStr);
      }
    }
    if (activeIdx === lastSkActive) return;
    lastSkActive = activeIdx;
    skRulerBtns.forEach(btn => {
      const on = Number(btn.dataset.skIdx) === activeIdx;
      btn.classList.toggle('is-active', on);
      if (on) btn.setAttribute('aria-current', 'step'); else btn.removeAttribute('aria-current');
    });
    skTabs.forEach(tab => tab.classList.toggle('is-active', Number(tab.dataset.skIdx) === activeIdx));
  }
  function sizeStack() {
    skOn = motion() && skCards.length > 1;
    if (!skOn) {
      root.classList.toggle('sk-anim', false);
      skStack.style.removeProperty('--sk-h');
      skStack.style.removeProperty('--sk-top');
      skCards.forEach((c, i) => { c.style.removeProperty('--cover'); c.style.removeProperty('--in'); skLast[i].inn = skLast[i].dim = ''; });
      syncSkillUi(0, 0);
      return;
    }
    // Batch all DOM measurements before mutating styles to avoid synchronous layout thrashing.
    skStack.style.removeProperty('--sk-h');
    skStack.style.removeProperty('--sk-top');
    const panelHeights = skCards.map(c => c.querySelector('.sk-panel').offsetHeight);
    const tabH = skCards[0].querySelector('.sk-tab').offsetHeight;
    const navH = $('.nav').offsetHeight;
    const stackTop = skStack.getBoundingClientRect().top + scrollY;
    const rowGap = parseFloat(getComputedStyle(skStack).rowGap) || 0;
    skH = Math.max(...panelHeights);
    skTop = Math.min(navH + 14, innerHeight - skH - tabH - 14);
    skY0 = stackTop;
    skStep = skH + tabH + rowGap;

    root.classList.toggle('sk-anim', true);
    skStack.style.setProperty('--sk-h', skH + 'px');
    skStack.style.setProperty('--sk-top', skTop + 'px');
    if (!rm || !rm.scrollOwnsChrome) {
      skCards.forEach((c, i) => { c.style.removeProperty('--cover'); c.style.removeProperty('--in'); skLast[i].inn = skLast[i].dim = ''; });
      updStack();
    }
  }
  function updStack(y = scrollY) {
    if (!skOn) return;
    // how far each card has slid over the one before it, 0 to 1 (eased, so it lands softly)
    const arrive = skCards.map((c, i) => {
      if (i === 0) return 1;
      const t = Math.min(1, Math.max(0, 1 - (skY0 + i * skStep - y - skTop) / skH));
      return 1 - Math.pow(1 - t, 3);
    });
    let covered = 0, activeIdx = 0;
    for (let i = skCards.length - 1; i >= 0; i--) {
      const inn = arrive[i].toFixed(3), dim = Math.min(0.55, covered * 0.45).toFixed(3);
      // only touch styles that changed, so frames away from the section cost nothing
      if (skLast[i].inn !== inn) { skCards[i].style.setProperty('--in', inn); skLast[i].inn = inn; }
      if (skLast[i].dim !== dim) { skCards[i].style.setProperty('--cover', dim); skLast[i].dim = dim; }
      if (i > 0) covered += arrive[i];
    }
    arrive.forEach((v, i) => { if (v > 0.55) activeIdx = i; });
    const progress = skCards.length > 1 ? arrive.slice(1).reduce((s, v) => s + v, 0) / (skCards.length - 1) : 0;
    syncSkillUi(activeIdx, progress);
  }
  if (mqMotion.addEventListener) mqMotion.addEventListener('change', sizeStack);
  const jumpToSkillStage = idx => {
    const card = skCards[idx];
    if (!card) return;
    if (skH <= 1) sizeStack();
    else if (skOn) skY0 = skStack.getBoundingClientRect().top + scrollY;
    const navH = ($('.nav') && $('.nav').offsetHeight) || 68;
    const targetY = skOn
      ? (idx === 0 ? skY0 - Math.max(skTop, navH + 16) : skY0 + idx * skStep - skTop)
      : card.getBoundingClientRect().top + scrollY - navH - 16;
    syncSkillUi(idx, skCards.length > 1 ? idx / (skCards.length - 1) : 0);
    if (typeof scrollSmoothTo === 'function') {
      scrollSmoothTo(targetY, () => {
        frame();
        syncSkillUi(idx, skCards.length > 1 ? idx / (skCards.length - 1) : 0);
      }, { min: 180, max: 360, base: 160, rate: 0.14 });
    }
  };
  $$('[data-sk-idx]').forEach(btn => btn.addEventListener('click', () => jumpToSkillStage(Number(btn.dataset.skIdx))));

  // Behind each drawing, a faint tile of that card's own logos. The logos are folded into one small SVG image.
  const logoText = {};
  const readLogo = src => logoText[src] || (logoText[src] = fetch(src).then(r => (r.ok ? r.text() : '')).catch(() => ''));
  const SLOTS = [[8, 8], [54, 22], [20, 54], [66, 68]];
  let patFrame = 0, patPointer = null;
  const movePattern = event => {
    if (!motion()) return;
    patPointer = { art: event.currentTarget, x: event.clientX, y: event.clientY };
    if (patFrame) return;
    patFrame = requestAnimationFrame(() => {
      patFrame = 0;
      const point = patPointer;
      patPointer = null;
      if (!point || !point.art.isConnected) return;
      const rect = point.art.getBoundingClientRect();
      const px = (point.x - rect.left) / rect.width - .5;
      const py = (point.y - rect.top) / rect.height - .5;
      point.art.style.setProperty('--pat-x', (-px * 16).toFixed(1) + 'px');
      point.art.style.setProperty('--pat-y', (-py * 16).toFixed(1) + 'px');
      const network = point.art.querySelector('.sk-network');
      if (network) {
        network.style.setProperty('--ml-x', (-px * 7).toFixed(1) + 'px');
        network.style.setProperty('--ml-y', (-py * 6).toFixed(1) + 'px');
        network.style.setProperty('--ml-rx', (py * 7).toFixed(1) + 'deg');
        network.style.setProperty('--ml-ry', (px * 9).toFixed(1) + 'deg');
      }
      const sphere = point.art.querySelector('.sk-bloch');
      if (sphere) {
        sphere.style.setProperty('--bloch-rx', (py * 8).toFixed(1) + 'deg');
        sphere.style.setProperty('--bloch-ry', (px * 10).toFixed(1) + 'deg');
      }
    });
  };
  skCards.forEach(async card => {
    const art = card.querySelector('.sk-art');
    if (finePointer && motion()) {
      art.addEventListener('pointermove', movePattern, { passive: true });
      art.addEventListener('pointerleave', () => {
        if (patPointer?.art === art) patPointer = null;
        art.style.setProperty('--pat-x', '0px');
        art.style.setProperty('--pat-y', '0px');
        const network = art.querySelector('.sk-network');
        if (network) {
          network.style.removeProperty('--ml-x');
          network.style.removeProperty('--ml-y');
          network.style.removeProperty('--ml-rx');
          network.style.removeProperty('--ml-ry');
        }
        art.querySelector('.sk-bloch')?.style.removeProperty('--bloch-rx');
        art.querySelector('.sk-bloch')?.style.removeProperty('--bloch-ry');
      });
    }
  });
  let skillsWarmed = false;
  function warmSkillsSection() {
    if (skillsWarmed) return;
    skillsWarmed = true;
    const skillsSec = document.getElementById('skills');
    if (skillsSec) {
      // Chromium defers offscreen loading="lazy" images inside horizontal marquee/overflow containers until eager.
      skillsSec.querySelectorAll('img[loading="lazy"]').forEach(img => { img.loading = 'eager'; });
    }
    skCards.forEach(async (card, idx) => {
      const art = card.querySelector('.sk-art');
      if (!art) return;
      const srcs = $$('.sk-logos img', art).map(i => i.getAttribute('src'));
      if (!srcs.length) return;
      const texts = await Promise.all(srcs.map(readLogo));
      const applyPat = () => {
        const parser = new DOMParser(), xml = new XMLSerializer();
        const marks = SLOTS.map(([x, y], k) => {
          const doc = parser.parseFromString(texts[k % texts.length], 'image/svg+xml');
          const svg = doc.documentElement;
          if (svg.nodeName !== 'svg') return '';
          svg.querySelectorAll('script, foreignObject').forEach(n => n.remove());
          svg.setAttribute('x', x); svg.setAttribute('y', y);
          svg.setAttribute('width', 20); svg.setAttribute('height', 20);
          return xml.serializeToString(svg);
        }).join('');
        if (!marks) return;
        const tile = '<svg xmlns="http://www.w3.org/2000/svg" width="92" height="92" viewBox="0 0 92 92">' + marks + '</svg>';
        art.style.setProperty('--pat', 'url("data:image/svg+xml,' + encodeURIComponent(tile) + '")');
        art.classList.add('has-pat');
      };
      if ('requestIdleCallback' in window) requestIdleCallback(applyPat, { timeout: 300 + idx * 80 });
      else setTimeout(applyPat, idx * 45);
    });
  }
  const skillsRoot = document.getElementById('skills');
  if (skillsRoot && 'IntersectionObserver' in window) {
    const skWarmIo = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      skWarmIo.disconnect();
      warmSkillsSection();
    }, { rootMargin: '500px 0px' });
    skWarmIo.observe(skillsRoot);
  } else {
    warmSkillsSection();
  }

  /* ---------- quantum card: the Bloch sphere turns and a qubit rides its orbit ---------- */
  // Geodesic sphere: an icosahedron with each face split into n×n triangles, pushed out to the unit sphere.
  function blochMesh(n) {
    const t = (1 + Math.sqrt(5)) / 2;
    const V = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]];
    const F = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
    const pts = [], index = new Map(), edges = new Map();
    const vid = p => {
      const l = Math.hypot(...p), q = p.map(c => c / l), k = q.map(c => c.toFixed(4)).join();
      if (!index.has(k)) { index.set(k, pts.length); pts.push(q); }
      return index.get(k);
    };
    const edge = (a, b) => { const k = a < b ? a + '-' + b : b + '-' + a; if (a !== b) edges.set(k, [a, b]); };
    F.forEach(([a, b, c]) => {
      const A = V[a], B = V[b], C = V[c], at = (i, j) => vid(A.map((v, d) => v + (B[d] - v) * i / n + (C[d] - v) * j / n));
      for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
        if (i + j < n) { edge(at(i, j), at(i + 1, j)); edge(at(i, j), at(i, j + 1)); edge(at(i + 1, j), at(i, j + 1)); }
      }
    });
    return { pts, edges: [...edges.values()] };
  }
  // Turn by `a` around the vertical axis, then tip toward the viewer; returns front and back edge paths.
  function blochPaths(mesh, a, cx, cy, r) {
    const ca = Math.cos(a), sa = Math.sin(a), tx = 0.42, ct = Math.cos(tx), st = Math.sin(tx);
    const P = mesh.pts.map(([x, y, z]) => {
      const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
      return [cx + r * x1, cy - r * (y * ct - z1 * st), y * st + z1 * ct];
    });
    let front = '', back = '';
    mesh.edges.forEach(([i, j]) => {
      const p = P[i], q = P[j], seg = 'M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + 'L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1);
      if (p[2] + q[2] >= 0) front += seg; else back += seg;
    });
    return { front, back };
  }
  const bloch = $('.sk-bloch');
  if (bloch) {
    const front = $('.bl-front', bloch), back = $('.bl-back', bloch), qubit = $('.bl-qubit', bloch), halo = $('.bl-halo', bloch);
    const vec = $('.bl-vec', bloch), trail = $('.bl-trail', bloch), flash = $('.bl-flash', bloch), gate = $('.bl-gate', bloch), prob = $('.bl-prob', bloch);
    const axes = { x: $('.bl-x', bloch), y: $('.bl-y', bloch), z: $('.bl-z', bloch) };
    const mesh = blochMesh(3);
    // The qubit's story is real physics, not decoration: |0⟩ → H gate → phase (precession about z) → measurement,
    // which collapses it to |0⟩ or |1⟩ with probability P(0) = (1 + z) / 2 → an X gate resets it. Bloch vector (x, y, z):
    // z points to |0⟩. Every point is projected with the wireframe's own camera, so the vector turns with the sphere.
    const R2 = Math.SQRT1_2;
    const rotate = (v, k, a) => {                       // Rodrigues: rotate v about the unit axis k by angle a
      const c = Math.cos(a), s = Math.sin(a), d = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - c);
      return [v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d, v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d, v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d];
    };
    const smooth = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
    const STEPS = [['ready', 900], ['H', 1400], ['phase', 2600], ['measure', 650], ['result', 1000], ['reset', 1200]];
    let step = 0, stepAt = performance.now(), v = [0, 0, 1], outcome = 0, from = [0, 0, 1];
    const hist = [];
    const stateAt = now => {
      let k = (now - stepAt) / STEPS[step][1];
      while (k >= 1) {                                    // finish this step, start the next
        if (STEPS[step][0] === 'H') v = [1, 0, 0];
        if (STEPS[step][0] === 'phase') v = rotate([1, 0, 0], [0, 0, 1], Math.PI * 2.5);
        stepAt += STEPS[step][1]; step = (step + 1) % STEPS.length; from = v.slice();
        if (STEPS[step][0] === 'measure') outcome = Math.random() < (1 + v[2]) / 2 ? 0 : 1;   // Born rule
        if (STEPS[step][0] === 'ready') { hist.length = 0; v = [0, 0, 1]; }
        k = (now - stepAt) / STEPS[step][1];
      }
      const name = STEPS[step][0];
      if (name === 'ready') v = [0, 0, 1];
      else if (name === 'H') v = rotate([0, 0, 1], [R2, 0, R2], Math.PI * smooth(k));     // Hadamard: π about (x+z)/√2
      else if (name === 'phase') v = rotate([1, 0, 0], [0, 0, 1], Math.PI * 2.5 * k);    // steady precession about z
      else if (name === 'measure') {                       // collapse: a quick, decisive snap to a pole
        const to = outcome ? [0, 0, -1] : [0, 0, 1], e = 1 - Math.pow(1 - Math.min(1, k * 1.6), 3);
        const m = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e, from[2] + (to[2] - from[2]) * e], l = Math.hypot(...m) || 1;
        v = m.map(c => c / l);
      } else if (name === 'result') v = outcome ? [0, 0, -1] : [0, 0, 1];
      else if (name === 'reset') v = outcome ? rotate([0, 0, -1], [1, 0, 0], Math.PI * smooth(k)) : [0, 0, 1];   // X gate
      const labels = { ready: '|ψ⟩ = |0⟩', H: 'H gate → |+⟩', phase: `Phase · φ = ${Math.round(((Math.atan2(v[1], v[0]) * 180 / Math.PI) + 360) % 360)}°`, measure: 'Measure', result: `Measured |${outcome}⟩`, reset: outcome ? 'X gate → |0⟩' : 'Ready' };
      return { name, k, label: labels[name] };
    };
    let spinning = false, raf = 0, t0 = performance.now();
    // The geometry comes from a small Rust module compiled to WebAssembly (rust/bloch), fetched the first time
    // the card comes near. Until it arrives, or if it can't (an older browser, or the page opened from disk),
    // the same math runs in JavaScript above.
    let rust = null, rustAsked = false;
    const loadRust = async () => {
      rustAsked = true;
      const url = 'assets/wasm/bloch.wasm';
      try {
        let inst;
        try { inst = (await WebAssembly.instantiateStreaming(fetch(url))).instance; }
        catch (e) { inst = (await WebAssembly.instantiate(await (await fetch(url)).arrayBuffer())).instance; }
        const ex = inst.exports, count = ex.build(3);
        // five numbers per edge, read straight from the module's memory: start x, y, end x, y, and depth
        rust = a => {
          const f = new Float32Array(ex.memory.buffer, ex.project(a, 100, 80, 50), count * 5);
          let front = '', back = '';
          for (let k = 0; k < f.length; k += 5) {
            const seg = 'M' + f[k].toFixed(1) + ' ' + f[k + 1].toFixed(1) + 'L' + f[k + 2].toFixed(1) + ' ' + f[k + 3].toFixed(1);
            if (f[k + 4] >= 0) front += seg; else back += seg;
          }
          return { front, back };
        };
        if (!spinning) drawBloch(performance.now());
      } catch (e) { /* keep drawing with JavaScript */ }
    };
    const drawBloch = now => {
      const t = (now - t0) / 1000;
      const turn = 0.5 + t * Math.PI / 20; // one turn every 40s
      const p = rust ? rust(turn) : blochPaths(mesh, turn, 100, 80, 50);
      front.setAttribute('d', p.front);
      back.setAttribute('d', p.back);
      // the wireframe's camera, applied to Bloch coordinates (Bloch z is the sphere's vertical)
      const ca = Math.cos(turn), sa = Math.sin(turn), ct = Math.cos(0.42), st = Math.sin(0.42);
      const proj = (bx, by, bz, len = 1) => {
        const x = bx * len, y = bz * len, z = by * len, x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
        return [100 + 50 * x1, 80 - 50 * (y * ct - z1 * st), y * st + z1 * ct];
      };
      // axes turn with the sphere: a line to the surface and an arrowhead just beyond it
      const arrow = (g, dir) => {
        const [x1, y1] = proj(...dir, 1), [x2, y2] = proj(...dir, 1.16), dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, nx = -dy / l * 4.4, ny = dx / l * 4.4;
        const [line, head] = g.children;
        line.setAttribute('d', `M100 80L${x1.toFixed(1)} ${y1.toFixed(1)}`);
        head.setAttribute('d', `M${x2.toFixed(1)} ${y2.toFixed(1)}L${(x1 + nx).toFixed(1)} ${(y1 + ny).toFixed(1)}L${(x1 - nx).toFixed(1)} ${(y1 - ny).toFixed(1)}z`);
      };
      arrow(axes.x, [1, 0, 0]); arrow(axes.y, [0, 1, 0]); arrow(axes.z, [0, 0, 1]);
      // the state
      const story = spinning ? stateAt(now) : (v = rotate([1, 0, 0], [0, 0, 1], 0.9), { name: 'phase', k: 0, label: '|+⟩ = H|0⟩, then a phase' });
      const [qx, qy, qd] = proj(...v);
      vec.setAttribute('x2', qx.toFixed(1)); vec.setAttribute('y2', qy.toFixed(1));
      [qubit, halo].forEach(c => { c.setAttribute('cx', qx.toFixed(1)); c.setAttribute('cy', qy.toFixed(1)); });
      const behind = qd < 0;                                  // dim it while it passes behind the sphere
      qubit.style.opacity = behind ? 0.45 : 1; vec.style.opacity = behind ? 0.45 : 1;
      // a glowing trail of where the state has been (re-projected, so it turns with the sphere)
      if (story.name === 'H' || story.name === 'phase' || story.name === 'reset') { hist.push(v.slice()); if (hist.length > 150) hist.shift(); }
      trail.setAttribute('d', hist.map((p, i) => { const [x, y] = proj(...p); return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }).join(''));
      // collapse: the pole it lands on flashes
      if (story.name === 'measure' || story.name === 'result') {
        const [fx, fy] = proj(0, 0, outcome ? -1 : 1), f = story.name === 'measure' ? story.k : 1 + story.k;
        flash.setAttribute('cx', fx.toFixed(1)); flash.setAttribute('cy', fy.toFixed(1));
        flash.setAttribute('r', (5 + 16 * Math.min(1, f / 1.4)).toFixed(1)); flash.style.opacity = Math.max(0, 1 - f / 1.4).toFixed(2);
      } else flash.style.opacity = 0;
      if (gate.textContent !== story.label) gate.textContent = story.label;
      const p0 = Math.round((1 + v[2]) / 2 * 100), pt = `P(|0⟩) ${p0}%`;
      if (prob.textContent !== pt) prob.textContent = pt;
      if (spinning) raf = requestAnimationFrame(drawBloch);
    };
    drawBloch(t0);
    if (!hasIO) loadRust();
    if (hasIO) new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !rustAsked) loadRust();
      const go = en.isIntersecting && motion();
      if (go === spinning) return;
      spinning = go;
      if (go) raf = requestAnimationFrame(drawBloch); else cancelAnimationFrame(raf);
    }, { rootMargin: '400px 0px' }).observe(bloch);
  }

  /* ---------- 3D tilt + spotlight ---------- */
  function tilt(el, max, scale) {
    el.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = 'perspective(1000px) rotateX(' + (-py * max * 2).toFixed(2) + 'deg) rotateY(' + (px * max * 2).toFixed(2) + 'deg) scale(' + scale + ')';
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  }
  const initTiltAndGlow = () => {
    if (rm && rm.active && rm.gsap && finePointer) {
      rm.bindCardTilt('#projects', '.proj-card', {
        maxDeg: 3.2,
        guard: () => !$('#projRow1')?.classList.contains('dragging') && !$('#projRow2')?.classList.contains('dragging')
      });
      rm.bindCardTilt('#about', '.q-visual', { maxDeg: 3.6 });
      rm.bindCardTilt('#about', '.code', { spotlightOnly: true });
      rm.bindCardTilt('#research', '.rs-card', { maxDeg: 4 });
      rm.bindCardTilt('#achievements', '.ach', { maxDeg: 1.8 });
      rm.bindCardTilt('#experience', '.tl-block', { maxDeg: 3.8 });
      rm.bindCardTilt('#education', '.edu', { maxDeg: 2.5 });
      rm.bindCardTilt('#beyond', '.bx-card, a.bx-work', { maxDeg: 2.8 });
      rm.bindCardTilt('#contact', '.c-row, .form', { spotlightOnly: true });
      return;
    }
    if (finePointer && motion()) {
      $$('.tl-block').forEach(b => tilt(b, 5, 1.02));
      $$('.q-visual').forEach(b => tilt(b, 2, 1.008));
    }
    if (finePointer) $$('.proj-card, .rs-card, .tl-item, .edu, .c-row, .form').forEach(card => card.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const host = card.classList.contains('tl-item') ? card.querySelector('.tl-block') : card;
      if (!host) return;
      const r = host.getBoundingClientRect();
      host.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      host.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true }));
    $$('.ach').forEach(card => card.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true }));
  };
  initTiltAndGlow();

  /* ---------- show / hide details ---------- */
  $$('[data-toggle]').forEach(btn => btn.addEventListener('click', () => {
    const el = document.getElementById(btn.dataset.toggle);
    const open = el.hidden;
    btn.setAttribute('aria-expanded', String(open));
    const lbl = btn.querySelector('.lbl');
    if (lbl) lbl.textContent = open ? btn.dataset.less : btn.dataset.more;
    if (rm && rm.active && rm.gsap) rm.flipRevealPanel(el, open);
    else el.hidden = !open;
  }));

  /* ---------- education: degree progress from the study dates ---------- */
  const eduProg = $('#eduProg');
  if (eduProg) {
    const start = new Date(eduProg.dataset.start), end = new Date(eduProg.dataset.end), now = new Date();
    const pct = Math.round(Math.max(0, Math.min(1, (now - start) / (end - start))) * 100);
    const year = Math.min(4, Math.floor((now - start) / 31557600000) + 1);
    $('#eduFill').style.setProperty('--p', pct + '%');
    $('#eduPct').textContent = pct + '%';
    $('#eduYear').textContent = pct >= 100 ? 'Graduated' : now < start ? 'Starting soon' : 'Year ' + year + ' of 4 · in progress';
    eduProg.querySelector('[role="progressbar"]').setAttribute('aria-valuenow', String(pct));
  }

  /* ---------- experience timeline progress ---------- */
  const tl = $('#tl');
  const tlFill = $('#tlFill');
  const tlNodes = $$('.tl-node');
  function updTimeline() {
    if (!motion()) {
      tlFill.style.transform = 'scaleY(1)';
      tlNodes.forEach(n => n.classList.add('is-past'));
      return;
    }
    drawTimeline(readTimeline());
  }
  function readTimeline() {
    if (!motion()) return null;
    const r = tl.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * 0.62 - r.top) / r.height));
    const edge = r.top + p * r.height;
    return { p, past: tlNodes.map(n => { const nr = n.getBoundingClientRect(); return nr.top + nr.height / 2 <= edge + 1; }) };
  }
  function drawTimeline(st) {
    if (!st) return;
    tlFill.style.transform = 'scaleY(' + st.p.toFixed(4) + ')';
    tlNodes.forEach((n, i) => n.classList.toggle('is-past', st.past[i]));
  }

  /* ---------- Beyond the Code: stories, poems, books, photos and blog posts ---------- */
  // Everything here comes from data/life.json: add an entry there and it appears on the page. Blog posts
  // also arrive on their own from the blog's RSS feed through /api/blog, once BLOG_FEED_URL is set on Vercel.
  const bxGrid = $('#bxGrid');
  if (bxGrid) {
    const MAX_ITEMS = { stories: 3, poems: 3, books: 4, photos: 6, blog: 3 };
    const EMPTY = { stories: 'First stories coming soon.', poems: 'First poems coming soon.', books: 'Reading list coming soon.', photos: 'First photographs coming soon.', blog: 'First posts coming soon.' };
    const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
    const when = d => { const t = new Date(d); return d && !isNaN(t) ? t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
    const safeUrl = u => { try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } };
    const newest = list => list.slice().sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
    // Share with the phone's own share sheet when there is one; otherwise copy the link.
    const share = (title, url) => {
      const link = safeUrl(url) || location.href.split('#')[0] + '#beyond';
      if (navigator.share) navigator.share({ title, url: link }).catch(() => {});
      else copyText(link);
    };
    const shareBtn = (title, url) => {
      const b = el('button', 'bx-share');
      b.type = 'button';
      b.setAttribute('aria-label', 'Share “' + title + '”');
      b.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
      b.addEventListener('click', () => share(title, url));
      return b;
    };
    const writing = item => {                       // a story, poem or blog post
      const li = el('li', 'bx-item');
      const head = el('div', 'bx-item-head');
      const url = safeUrl(item.url);
      const title = url ? el('a', 'bx-title', item.title) : el('span', 'bx-title', item.title);
      if (url) { title.href = url; title.target = '_blank'; title.rel = 'noopener'; }
      head.append(title, shareBtn(item.title, item.url));
      li.append(head);
      const meta = [when(item.date), item.lang].filter(Boolean).join(' · ');
      if (meta) li.append(el('span', 'bx-meta', meta));
      const text = item.excerpt || (Array.isArray(item.lines) ? item.lines.slice(0, 2).join(' / ') : '');
      if (text) li.append(el('p', 'bx-excerpt', text));
      return li;
    };
    const book = item => {
      const li = el('li', 'bx-item bx-book');
      const head = el('div', 'bx-item-head');
      head.append(el('span', 'bx-title', item.title));
      if (item.status) head.append(el('span', 'bx-status' + (/read$/i.test(item.status) && !/reading/i.test(item.status) ? ' done' : ''), item.status));
      li.append(head);
      if (item.author) li.append(el('span', 'bx-meta', item.author));
      if (item.note) li.append(el('p', 'bx-excerpt', item.note));
      return li;
    };
    const photo = item => {
      const src = safeUrl(item.src);
      if (!src) return null;
      const a = el('a', 'bx-photo');
      a.href = src; a.target = '_blank'; a.rel = 'noopener';
      const img = el('img');
      img.src = safeUrl(item.thumb) || src; img.alt = item.alt || item.caption || ''; img.loading = 'lazy'; img.decoding = 'async';
      a.append(img);
      if (item.caption) a.title = item.caption;
      return a;
    };
    const fill = (kind, items) => {
      const card = $(`.bx-card[data-kind="${kind}"]`, bxGrid);
      if (!card) return;
      const list = $('[data-list]', card), count = $('[data-count]', card);
      const shown = newest(items.filter(x => x && (x.title || x.src))).slice(0, MAX_ITEMS[kind]);
      card.classList.toggle('is-empty', !shown.length);
      if (count) count.textContent = items.length ? String(items.length) : 'Soon';
      list.replaceChildren();
      if (!shown.length) { list.append(el(kind === 'photos' ? 'p' : 'li', 'bx-empty', EMPTY[kind])); return; }
      shown.forEach(item => { const n = kind === 'books' ? book(item) : kind === 'photos' ? photo(item) : writing(item); if (n) list.append(n); });
    };
    const load = () => Promise.all([
      fetch('data/life.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : {})).catch(() => ({})),
      fetch('/api/blog', { headers: { Accept: 'application/json' } }).then(r => (r.ok ? r.json() : null)).catch(() => null)
    ]).then(([life, feed]) => {
      ['stories', 'poems', 'books', 'photos'].forEach(k => fill(k, Array.isArray(life[k]) ? life[k] : []));
      // blog: feed posts first, then any added by hand; the same link is never listed twice
      const seen = new Set();
      const posts = [...((feed && feed.posts) || []), ...(Array.isArray(life.blog) ? life.blog : [])].filter(p => { const k = p.url || p.title; if (seen.has(k)) return false; seen.add(k); return true; });
      fill('blog', posts);
      const anyFilled = Boolean(bxGrid.querySelector('.bx-card:not(.is-empty)'));
      bxGrid.classList.toggle('all-empty', !anyFilled);
      const live = $('[data-live]', bxGrid);
      const blogCount = $('.bx-card[data-kind="blog"] [data-count]', bxGrid);
      const hasLive = Boolean(feed && feed.configured && feed.posts && feed.posts.length);
      if (live) live.hidden = !hasLive;
      if (blogCount) blogCount.hidden = hasLive;
      if (rm && rm.active && rm.Motion) {
        const added = $$('.bx-item, .bx-photo', bxGrid);
        if (added.length) rm.Motion.animate(added, { opacity: [0, 1], y: [8, 0] }, { duration: 0.34, delay: rm.Motion.stagger(0.03), ease: [0.22, 1, 0.36, 1] });
      }
      if (rm) rm.refreshScroll();
    });
    // load once the section is near, not with the first paint
    if (hasIO) {
      const bxIo = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { bxIo.disconnect(); load(); } }, { rootMargin: '700px 0px' });
      bxIo.observe(bxGrid);
    } else load();
  }

  /* ---------- Creative lab: covers that move ---------- */
  // The clip is fetched only when its card is on screen, and stops when it leaves. With reduced motion or
  // data saver on it is never fetched: the picture underneath is the clip's first frame, so nothing is missing.
  $$('.bx-work-vid').forEach(v => {
    if (!hasIO) return;
    let seen = false;
    const sync = () => {
      const go = seen && motion() && !(navigator.connection && navigator.connection.saveData);
      if (go) v.play().catch(() => {});               // a refused autoplay just leaves the picture
      else v.pause();
      if (!motion()) v.classList.remove('on');
    };
    v.addEventListener('playing', () => { if (motion()) v.classList.add('on'); });
    new IntersectionObserver(([en]) => { seen = en.isIntersecting; sync(); }, { threshold: 0.3 }).observe(v);
    mqMotion.addEventListener('change', sync);
    addEventListener('pageshow', e => { if (e.persisted) sync(); });
  });

  /* ---------- contact form ---------- */
  const form = $('#contactForm');
  const fields = { name: $('#cf-name'), email: $('#cf-email'), message: $('#cf-msg') };
  const cfCount = $('#cfCount');
  function updateMsgCount() {
    if (!cfCount || !fields.message) return;
    const len = fields.message.value.trim().length;
    const max = parseInt(fields.message.getAttribute('maxlength') || '2000', 10);
    cfCount.classList.toggle('is-ok', len >= 10 && len < max - 150);
    cfCount.classList.toggle('is-warn', len >= max - 150);
    cfCount.textContent = len >= 10 ? (len >= max - 150 ? len + ' / ' + max + ' chars' : len + ' chars · Ready') : len + ' / 10+ chars';
  }
  const rules = {
    name: v => v.length >= 2 || 'Add your name so I know who is writing.',
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || 'Enter an email address like name@company.com.',
    message: v => v.length >= 10 || 'Add a sentence or two about what you need.'
  };
  function check(key) {
    const result = rules[key](fields[key].value.trim());
    const ok = result === true;
    const err = $('#err-' + key);
    err.textContent = ok ? '' : result;
    err.hidden = ok;
    fields[key].setAttribute('aria-invalid', String(!ok));
    return ok;
  }
  const cfBtn = $('#cfSend');
  const cfLabel = cfBtn ? cfBtn.querySelector('.lbl') : null;
  const cfDoneLabel = cfBtn ? cfBtn.querySelector('.cf-done-lbl') : null;
  let cfBusy = false;
  let cfResetTimer = 0;

  /* ---------- WebGL liquid-glass droplet overlay for the contact form (Tidepool physics) ---------- */
  function createContactLiquid() {
    const cv = $('#cfWater');
    const noop = { flow() {}, ripple() {}, shake() {}, setFocus() {}, setPhase() {}, setProgress() {}, setOk() {}, setFill() {}, setErr() {}, pointer() {}, loop() {} };
    if (!cv || !form) return noop;
    let real = null, booting = false, warmIo = null;
    const queued = { focusKey: null, phase: null, prog: null, fill: null, ok: null, err: null };
    const initReal = () => {
      if (booting) return real;
      booting = true;
      if (warmIo) { warmIo.disconnect(); warmIo = null; }
      let gl = null;
      try { gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false }); } catch {}
      if (!gl) { form.dataset.gl = 'off'; return null; }

    const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
    const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;uniform float uDpr;uniform float uTime;uniform vec4 uCard;uniform float uCardR;
uniform vec4 uBox[2];uniform float uBoxR[2];uniform vec4 uSat[4];uniform vec4 uRip[6];uniform vec3 uMouse;uniform vec3 uFront;
uniform float uDark;uniform float uAmb;uniform float uFill;uniform float uOk;uniform float uErr;
float sdRB(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float dropD(vec2 p){float d=1e4;
 for(int i=0;i<2;i++){vec4 B=uBox[i];if(B.z>.5){vec2 q=p;
  if(i==0){float f=exp(-pow(q.x-uFront.x,2.)/220.);q.x+=f*uFront.y*(sin(q.y*.19+uTime*7.)+.5*sin(q.y*.36-uTime*5.));}
  d=smin(d,sdRB(q-B.xy,B.zw,uBoxR[i]),12.);}}
 for(int i=0;i<4;i++){vec4 S=uSat[i];if(S.z>.5){d=smin(d,length(p-S.xy)-S.z,12.);}}
 return d;}
float cardD(vec2 p){vec2 h=uCard.zw*.5;return sdRB(p-uCard.xy-h,h,uCardR);}
float lens(float d,float w){float t=clamp(-d/w,0.,1.);return (sqrt(.04+.96*(1.-(1.-t)*(1.-t)))-.2)/.8;}
float waves(vec2 p){float w=0.;
 for(int i=0;i<6;i++){vec4 R=uRip[i];if(R.w>0.){float x=length(p-R.xy)-R.z*240.;w+=R.w*exp(-R.z*1.7)*sin(x*.3)*exp(-x*x/700.);}}
 vec2 m=p-uMouse.xy;w+=uMouse.z*3.6*exp(-dot(m,m)/1500.);
 w+=uAmb*(sin(p.x*.04+p.y*.02+uTime*1.1)*.45+sin(p.x*.11-uTime*.8+p.y*.13)*.25);return w;}
float H(vec2 p){float dc=cardD(p);return lens(dc,18.)*2.3+lens(dropD(p),11.)*7.5+waves(p)*smoothstep(0.,9.,-dc);}
float caus(vec2 p,float t){vec2 q=p;float c=0.;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.1+t),cos(q.x*1.3-t*.7))*.6;c+=1./(1.+16.*abs(sin(q.x)*sin(q.y)));}return c/3.;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr;
 float dp=cardD(p);if(dp>1.5){gl_FragColor=vec4(0.);return;}
 float dd=dropD(p);
 float h0=H(p);vec3 n=normalize(vec3(h0-H(p+vec2(1.,0.)),h0-H(p+vec2(0.,1.)),1.));
 vec3 V=vec3(0.,0.,1.);
 float spec=pow(max(dot(reflect(-normalize(vec3(-.45,-.8,.85)),n),V),0.),66.);
 float spec2=pow(max(dot(reflect(-normalize(vec3(.6,.75,.7)),n),V),0.),22.)*.3;
 float fres=clamp((1.-n.z)*4.,0.,1.);
 vec3 irid=.5+.5*cos(6.2831*(vec3(.05,.36,.68)+fres*.85+p.x*.0028+p.y*.0015+uTime*.04));
 float pm=smoothstep(.6,-1.,dp);float dm=smoothstep(1.,-1.,dd)*pm;
 float sh=smoothstep(9.,-9.,dropD(p-vec2(0.,4.5)))*(1.-dm)*pm*(.09+.06*uDark+.07*uFill);
 vec3 shc=mix(vec3(.22,.12,.06),vec3(.04,.06,.16),.45);
 vec3 c=shc*sh;float a=sh;
 float pa=clamp(pm*(fres*.42+spec*.78+spec2),0.,1.);
 c=mix(vec3(1.,.97,.94),irid,.52*fres)*pa+c*(1.-pa);a=pa+a*(1.-pa);
 float th=lens(dd,11.);
 float cs=caus((p+n.xy*th*18.)*.082,uTime*.9);
 vec3 glassL=mix(vec3(.96,.91,.86),vec3(.76,.88,1.),.42);
 vec3 glassD=mix(vec3(.32,.23,.18),vec3(.34,.46,.78),.52);
 vec3 tint=mix(glassL,glassD,uDark);
 float rim=dm*(1.-smoothstep(0.,8.,-dd));
 float cres=dm*smoothstep(.12,.55,dot(n.xy,normalize(vec2(.55,.85))))*smoothstep(0.,3.,-dd);
 float body=.5+.5*clamp(-n.y*3.,-1.,1.);
 float da=dm*(.22+.12*body)*(1.-.28*uDark);vec3 dc=mix(tint,vec3(1.,.98,.95),body*.55);
 vec3 payWarm=mix(vec3(.94,.64,.24),vec3(.34,.54,.98),clamp(.48-n.y*1.8+th*.28,0.,1.));
 vec3 payOk=mix(vec3(.16,.78,.48),vec3(.06,.54,.36),clamp(.5-n.y*1.8+th*.25,0.,1.));
 vec3 bw=mix(payWarm,payOk,uOk);
 dc=mix(dc,bw,uFill);da=mix(da,dm*.92,uFill);
 dc=mix(dc,vec3(.90,.28,.26),uErr*.55);
 float la=rim*.26;
 vec3 lcL=mix(vec3(.78,.46,.14),vec3(.28,.44,.90),.45);
 vec3 lcD=mix(vec3(1.,.74,.38),vec3(.56,.68,1.),.42);
 vec3 lc=mix(mix(lcL,lcD,uDark),vec3(.92,.28,.28),uErr*.75);
 dc=lc*la+dc*da*(1.-la);da=la+da*(1.-la);
 la=clamp(cres*.72+smoothstep(.58,1.,cs)*(.26+.24*uFill)*th*dm,0.,1.);dc=vec3(1.,.98,.96)*la+dc*(1.-la);da=la+da*(1.-la);
 la=clamp(dm*(spec*1.15+spec2*.5),0.,1.);dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
 la=dm*smoothstep(-2.,0.,dd)*.46;dc=mix(vec3(1.,.97,.93),irid,.55)*la+dc*(1.-la);da=la+da*(1.-la);
 c=dc+c*(1.-da);a=da+a*(1.-da);
 gl_FragColor=vec4(c,a);
}`;

    const mkSh = (t, src) => {
      const sh = gl.createShader(t);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };
    const vs = mkSh(gl.VERTEX_SHADER, VERT);
    const fs = mkSh(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) { form.dataset.gl = 'off'; return null; }
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { form.dataset.gl = 'off'; return null; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aLoc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(aLoc);
    gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
    const u = {};
    ['uRes', 'uDpr', 'uTime', 'uCard', 'uCardR', 'uBox', 'uBoxR', 'uSat', 'uRip', 'uMouse', 'uFront', 'uDark', 'uAmb', 'uFill', 'uOk', 'uErr'].forEach(n => {
      u[n] = gl.getUniformLocation(prog, n);
    });

    form.dataset.gl = 'on';
    const mkBox = () => ({ x: 0, y: 0, w: 0, h: 0, vx: 0, vy: 0, vw: 0, vh: 0 });
    const st = {
      a: mkBox(), b: mkBox(), lead: 0, lagUntil: 0, sats: [], rips: [],
      mouse: { x: 0, y: 0, s: 0, on: false },
      focusKey: 'name', phase: 'edit', prog: 0,
      fill: 0, fillT: 0, ok: 0, okT: 0, err: 0, errT: 0,
      dark: document.documentElement.getAttribute('data-theme') === 'dark' ? 1 : 0,
      darkT: document.documentElement.getAttribute('data-theme') === 'dark' ? 1 : 0,
      moving: false, split: false, ready: false,
      w: 0, h: 0, cardR: 22, visible: false, reduce: !motion(), raf: 0, last: 0, time: 0
    };

    const getTarget = () => {
      const pr = form.getBoundingClientRect();
      if (!pr.width || !pr.height) return null;
      if (st.phase === 'processing' || st.phase === 'success') {
        if (!cfBtn) return null;
        const b = cfBtn.getBoundingClientRect();
        const hh = b.height / 2 + 1;
        if (st.phase === 'success') {
          const rr = hh * 0.92;
          return { x: b.left - pr.left + b.width / 2, y: b.top - pr.top + b.height / 2, w: rr, h: rr, r: rr };
        }
        const halfW = Math.max(hh, (b.width / 2 + 1) * st.prog);
        return { x: b.left - pr.left + halfW, y: b.top - pr.top + b.height / 2, w: halfW, h: hh, r: hh };
      }
      const el = fields[st.focusKey] || fields.name;
      if (!el) return null;
      const b = el.getBoundingClientRect();
      const grow = 3;
      const h = b.height / 2 + grow;
      return { x: b.left - pr.left + b.width / 2, y: b.top - pr.top + b.height / 2, w: b.width / 2 + grow, h, r: Math.min(h, 13 + grow) };
    };

    const draw = () => {
      if (!st.w || !st.h) return;
      const head = st.lead === 0 ? st.a : st.b;
      const tail = st.lead === 0 ? st.b : st.a;
      const gap = Math.hypot(head.x - tail.x, head.y - tail.y) - (Math.min(head.w, head.h) + Math.min(tail.w, tail.h));
      const thin = Math.max(0, Math.min(1, (gap + 40) / 60));
      const T = getTarget();
      const R0 = T ? T.r : 16;
      const shape = (B, k) => {
        const w = B.w * (1 - k * thin);
        const h = B.h * (1 - k * 0.4 * thin);
        return { w, h, r: Math.max(0, Math.min(R0 + (Math.min(w, h) - R0) * thin, w, h)) };
      };
      const hs = shape(head, 0.25);
      const ts = shape(tail, 0.55);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform2f(u.uRes, st.w, st.h);
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform1f(u.uTime, st.time);
      gl.uniform4f(u.uCard, 0, 0, st.w, st.h);
      gl.uniform1f(u.uCardR, st.cardR);
      const on = B => B.w > 1 && B.h > 1;
      gl.uniform4fv(u.uBox, new Float32Array([head.x, head.y, on(hs) ? hs.w : 0, hs.h, tail.x, tail.y, on(ts) ? ts.w : 0, ts.h]));
      gl.uniform1fv(u.uBoxR, new Float32Array([hs.r, ts.r]));
      const sats = new Float32Array(16);
      st.sats.slice(0, 4).forEach((d, i) => sats.set([d.x, d.y, d.r, 0], i * 4));
      gl.uniform4fv(u.uSat, sats);
      const rips = new Float32Array(24);
      st.rips.slice(-6).forEach((p, i) => rips.set([p.x, p.y, p.age, p.amp], i * 4));
      gl.uniform4fv(u.uRip, rips);
      gl.uniform3f(u.uMouse, st.mouse.x, st.mouse.y, st.mouse.s);
      gl.uniform3f(u.uFront, head.x + head.w, st.reduce ? 0 : Math.min(Math.abs(head.vw) * 0.01, 3.5), 0);
      gl.uniform1f(u.uDark, st.dark);
      gl.uniform1f(u.uAmb, st.reduce ? 0 : 0.72);
      gl.uniform1f(u.uFill, st.fill);
      gl.uniform1f(u.uOk, st.ok);
      gl.uniform1f(u.uErr, st.err);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const step = (dt, now) => {
      st.time += dt;
      const T = getTarget();
      let still = true;
      st.fill += (st.fillT - st.fill) * Math.min(1, dt * 6);
      st.ok += (st.okT - st.ok) * Math.min(1, dt * 6);
      st.err += (st.errT - st.err) * Math.min(1, dt * 5);
      st.dark += (st.darkT - st.dark) * Math.min(1, dt * 7);
      if (Math.abs(st.fillT - st.fill) > 0.01 || Math.abs(st.okT - st.ok) > 0.01 || Math.abs(st.errT - st.err) > 0.01 || Math.abs(st.darkT - st.dark) > 0.01) still = false;
      if (T) {
        if (!st.ready) { Object.assign(st.a, T); Object.assign(st.b, T); st.ready = true; }
        const bodies = [st.a, st.b];
        if (st.reduce) {
          bodies.forEach(B => Object.assign(B, { x: T.x, y: T.y, w: T.w, h: T.h, vx: 0, vy: 0, vw: 0, vh: 0 }));
          st.sats = [];
        } else {
          bodies.forEach((B, i) => {
            const lead = i === st.lead;
            const k = lead ? 210 : 60, c = lead ? 25 : 13;
            const f = !lead && now < st.lagUntil ? 0.04 : 1;
            B.vx += (k * (T.x - B.x) - c * B.vx) * dt * f;
            B.vy += (k * (T.y - B.y) - c * B.vy) * dt * f;
            B.vw += (k * (T.w - B.w) - c * B.vw) * dt * f;
            B.vh += (k * (T.h - B.h) - c * B.vh) * dt * f;
            B.x += B.vx * dt; B.y += B.vy * dt;
            B.w = Math.max(0, B.w + B.vw * dt);
            B.h = Math.max(0, B.h + B.vh * dt);
            if (Math.abs(T.x - B.x) + Math.abs(T.y - B.y) + Math.abs(T.w - B.w) + Math.abs(T.h - B.h) > 0.6 || Math.abs(B.vx) + Math.abs(B.vy) + Math.abs(B.vw) > 4) still = false;
          });
          const head = bodies[st.lead], tail = bodies[1 - st.lead];
          const dist = Math.hypot(head.x - tail.x, head.y - tail.y);
          if (!st.split && st.moving && dist > Math.min(head.w, head.h) + Math.min(tail.w, tail.h) + 6) {
            st.split = true;
            [0.3, 0.55, 0.8].forEach((t, j) => st.sats.push({
              x: tail.x + (head.x - tail.x) * t + (Math.random() - 0.5) * 20,
              y: tail.y + (head.y - tail.y) * t + (Math.random() - 0.5) * 10,
              vx: (head.vx + tail.vx) * 0.3, vy: (head.vy + tail.vy) * 0.3,
              r: 7.5 - j * 1.2 + Math.random() * 1.5, k: 60 + Math.random() * 70
            }));
          }
          st.sats = st.sats.filter(d => {
            d.vx += (d.k * (head.x - d.x) - 9 * d.vx) * dt;
            d.vy += (d.k * (head.y - d.y) - 9 * d.vy) * dt;
            d.x += d.vx * dt; d.y += d.vy * dt;
            if (Math.abs(head.x - d.x) < head.w * 0.8 && Math.abs(head.y - d.y) < head.h * 0.9) d.r -= dt * 30;
            return d.r > 0.6;
          });
          if (st.sats.length) still = false;
        }
        if (st.moving && still) {
          st.moving = false;
          if (!st.reduce) st.rips.push({ x: T.x, y: T.y, age: 0, amp: st.split ? 1 : 0.5 });
        }
      }
      st.rips.forEach(p => { p.age += dt; });
      st.rips = st.rips.filter(p => p.age < 2.4);
      st.mouse.s += ((st.mouse.on ? 1 : 0) - st.mouse.s) * Math.min(1, dt * 7);
    };

    const loop = () => {
      if (st.raf || document.visibilityState === 'hidden') return;
      st.last = performance.now();
      const tick = now => {
        if (!st.visible || document.visibilityState === 'hidden') { st.raf = 0; return; }
        const dt = Math.min((now - st.last) / 1000, 1 / 30);
        st.last = now;
        step(dt, now);
        draw();
        const busy = st.moving || st.rips.length || st.sats.length || st.mouse.s > 0.01 || Math.abs(st.fillT - st.fill) > 0.01 || Math.abs(st.okT - st.ok) > 0.01 || Math.abs(st.errT - st.err) > 0.01 || Math.abs(st.darkT - st.dark) > 0.01;
        if (!st.reduce || busy) st.raf = requestAnimationFrame(tick);
        else st.raf = 0;
      };
      st.raf = requestAnimationFrame(tick);
    };

    const resize = () => {
      const r = form.getBoundingClientRect();
      const w = form.clientWidth;
      const h = form.clientHeight;
      if (!w || !h) return;
      if (r.bottom > -120 && r.top < innerHeight + 120) st.visible = true;
      st.w = w; st.h = h;
      st.cardR = parseFloat(getComputedStyle(form).borderRadius) || 22;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
      if (cv.width !== pw || cv.height !== ph) {
        cv.width = pw; cv.height = ph;
      }
      if (st.ready && st.reduce) {
        const T = getTarget();
        if (T) { Object.assign(st.a, T); Object.assign(st.b, T); }
      }
      draw();
      if (st.visible) loop();
    };

    const api = {
      flow(lag = 90) {
        if (!st.w || !st.h) resize();
        const T = getTarget();
        if (T) st.lead = Math.hypot(T.x - st.a.x, T.y - st.a.y) <= Math.hypot(T.x - st.b.x, T.y - st.b.y) ? 0 : 1;
        st.lagUntil = performance.now() + lag;
        st.moving = true;
        st.split = false;
        loop();
      },
      ripple(x, y, amp = 0.7) {
        if (st.reduce) return;
        st.rips.push({ x, y, age: 0, amp });
        loop();
      },
      shake() {
        if (st.reduce) return;
        const head = st.lead === 0 ? st.a : st.b;
        head.vx += 420;
        head.vw -= 160;
        st.moving = true;
        loop();
      },
      setFocus(k) {
        if (st.focusKey === k && st.phase === 'edit') return;
        st.focusKey = k;
        if (st.phase === 'edit') api.flow();
      },
      setPhase(p) {
        if (st.phase === p) return;
        st.phase = p;
        api.flow(p === 'processing' ? 140 : 90);
      },
      setProgress(v) { st.prog = Math.max(0, Math.min(1, v)); loop(); },
      setFill(v) { st.fillT = v; loop(); },
      setOk(v) { st.okT = v; loop(); },
      setErr(v) { st.errT = v; loop(); },
      pointer(x, y, on) { st.mouse.x = x; st.mouse.y = y; st.mouse.on = on; if (st.visible) loop(); },
      loop
    };

    const flowToTarget = () => api.flow();
    if (hasIO) {
      new IntersectionObserver(([e]) => {
        st.visible = Boolean(e && e.isIntersecting);
        if (st.visible) { resize(); loop(); }
      }, { rootMargin: '120px 0px' }).observe(form);
    } else {
      st.visible = true;
    }
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(form);
    const themeObs = new MutationObserver(() => {
      st.darkT = document.documentElement.getAttribute('data-theme') === 'dark' ? 1 : 0;
      if (st.visible) loop();
    });
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if (mqMotion.addEventListener) mqMotion.addEventListener('change', () => { st.reduce = !motion(); if (st.visible) { draw(); loop(); } });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && st.visible) loop(); });
    addEventListener('pagehide', () => { cancelAnimationFrame(st.raf); st.raf = 0; });
    cv.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      cancelAnimationFrame(st.raf);
      st.raf = 0;
      form.dataset.gl = 'off';
    });

    if (finePointer) {
      form.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse' || st.reduce) return;
        const r = form.getBoundingClientRect();
        api.pointer(e.clientX - r.left, e.clientY - r.top, true);
      }, { passive: true });
      form.addEventListener('pointerleave', () => api.pointer(0, 0, false));
    }
    form.addEventListener('pointerdown', e => {
      const r = form.getBoundingClientRect();
      api.ripple(e.clientX - r.left, e.clientY - r.top, 0.65);
    }, { passive: true });
    if (queued.focusKey !== null) st.focusKey = queued.focusKey;
    if (queued.phase !== null) st.phase = queued.phase;
    if (queued.prog !== null) st.prog = queued.prog;
    if (queued.fill !== null) st.fillT = st.fill = queued.fill;
    if (queued.ok !== null) st.okT = st.ok = queued.ok;
    if (queued.err !== null) st.errT = st.err = queued.err;
    flowToTarget();
    resize();
    real = api;
    return api;
    };

    // Wait for scroll idle before compiling the WebGL shader; pointer/focus still warms synchronously.
    if (hasIO) {
      warmIo = new IntersectionObserver(entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        if ('requestIdleCallback' in window) requestIdleCallback(() => initReal(), { timeout: 650 });
        else setTimeout(() => initReal(), 180);
      }, { rootMargin: '420px 0px' });
      warmIo.observe(form);
    } else {
      initReal();
    }
    form.addEventListener('focusin', () => initReal(), { once: true });
    form.addEventListener('pointerdown', () => initReal(), { once: true, passive: true });
    if (finePointer) form.addEventListener('pointerenter', () => initReal(), { once: true, passive: true });

    return {
      flow(lag) { (real || initReal())?.flow(lag); },
      ripple(x, y, amp) { (real || initReal())?.ripple(x, y, amp); },
      shake() { (real || initReal())?.shake(); },
      setFocus(k) { queued.focusKey = k; (real || initReal())?.setFocus(k); },
      setPhase(p) { queued.phase = p; (real || initReal())?.setPhase(p); },
      setProgress(v) { queued.prog = v; if (real) real.setProgress(v); },
      setFill(v) { queued.fill = v; if (real) real.setFill(v); },
      setOk(v) { queued.ok = v; if (real) real.setOk(v); },
      setErr(v) { queued.err = v; if (real) real.setErr(v); },
      pointer(x, y, on) { if (real) real.pointer(x, y, on); },
      loop() { if (real) real.loop(); }
    };
  }

  const cfLiquid = createContactLiquid();
  let cfProgRaf = 0;
  function runCfProgress(to, ms, onDone) {
    cancelAnimationFrame(cfProgRaf);
    const t0 = performance.now();
    const tick = now => {
      const t = Math.min(1, (now - t0) / ms);
      const easeOut = 1 - Math.pow(1 - t, 3);
      cfLiquid.setProgress(easeOut * to);
      if (t < 1) cfProgRaf = requestAnimationFrame(tick);
      else { cfProgRaf = 0; if (onDone) onDone(); }
    };
    cfProgRaf = requestAnimationFrame(tick);
  }

  function resetSendState() {
    clearTimeout(cfResetTimer);
    cancelAnimationFrame(cfProgRaf);
    if (form) form.classList.remove('is-complete');
    if (cfBtn) cfBtn.classList.remove('is-sending', 'is-complete');
    if (cfLabel) cfLabel.textContent = 'Send Message';
    cfLiquid.setPhase('edit');
    cfLiquid.setFill(0);
    cfLiquid.setOk(0);
    cfLiquid.setProgress(0);
  }
  function shakeField(el) {
    const field = el && el.closest('.field');
    if (!field || !motion()) return;
    field.classList.remove('is-shaking');
    void field.offsetWidth;
    field.classList.add('is-shaking');
  }
  Object.keys(fields).forEach(k => {
    const el = fields[k];
    if (!el) return;
    el.addEventListener('focus', () => {
      if (cfBtn && cfBtn.classList.contains('is-complete')) resetSendState();
      cfLiquid.setErr(0);
      cfLiquid.setFocus(k);
    });
    el.addEventListener('blur', () => {
      if (el.value.trim() || el.getAttribute('aria-invalid') === 'true') check(k);
    });
    el.addEventListener('input', () => {
      cfLiquid.setErr(0);
      if (cfBtn && cfBtn.classList.contains('is-complete')) resetSendState();
      if (k !== 'message' && el.getAttribute('aria-invalid') === 'true') check(k);
    });
  });
  if (fields.message) {
    fields.message.addEventListener('input', () => {
      updateMsgCount();
      if (fields.message.getAttribute('aria-invalid') === 'true') check('message');
    });
    updateMsgCount();
  }
  let composed = '';
  let readyLottie = null;
  function showReady(d) {
    composed = 'Hi Razib,\n\n' + d.message + '\n\n' + d.name + '\n' + d.email;
    $('#readyText').textContent = composed;
    $('#mailLink').href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Hello from ' + d.name) + '&body=' + encodeURIComponent(composed);
    const r = $('#ready');
    const playBadge = () => {
      const box = $('#readyLottie');
      if (!box || !rm || !rm.mountLottie) return;
      if (!readyLottie) readyLottie = rm.mountLottie(box, 'assets/lottie/check-burst.json', { loop: false, autoplay: false });
      if (readyLottie) readyLottie.playOnce();
    };
    if (rm && rm.active && rm.gsap && r.hidden) {
      rm.flipRevealPanel(r, true, playBadge);
    } else {
      r.hidden = false;
      playBadge();
    }
    r.scrollIntoView({ block: 'nearest', behavior: motion() ? 'smooth' : 'auto' });
  }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (cfBusy) return;
    const bad = Object.keys(fields).filter(k => !check(k));
    if (bad.length) {
      bad.forEach(k => shakeField(fields[k]));
      cfLiquid.setErr(1);
      cfLiquid.setFocus(bad[0]);
      fields[bad[0]].focus();
      setTimeout(() => cfLiquid.shake(), 50);
      return;
    }
    cfLiquid.setErr(0);
    const data = { name: fields.name.value.trim(), email: fields.email.value.trim(), message: fields.message.value.trim() };
    const endpoint = (form.dataset.endpoint || '').trim();
    clearTimeout(cfResetTimer);
    if (!endpoint) {
      if (!cfBtn) { showReady(data); return; }
      cfBusy = true;
      cfBtn.disabled = true;
      cfBtn.classList.remove('is-complete');
      form.classList.remove('is-complete');
      if (cfLabel) cfLabel.textContent = 'Preparing…';
      if (cfDoneLabel) cfDoneLabel.textContent = 'Message Ready';
      if (motion()) {
        cfBtn.classList.add('is-sending');
        cfLiquid.setFill(1);
        cfLiquid.setOk(0);
        cfLiquid.setProgress(0);
        cfLiquid.setPhase('processing');
        await new Promise(resolve => runCfProgress(1, 460, resolve));
      }
      cfBtn.classList.remove('is-sending');
      cfBtn.classList.add('is-complete');
      form.classList.add('is-complete');
      cfLiquid.setOk(1);
      cfLiquid.setPhase('success');
      if (cfBtn && form) {
        const b = cfBtn.getBoundingClientRect(), pr = form.getBoundingClientRect();
        cfLiquid.ripple(b.left - pr.left + b.width / 2, b.top - pr.top + b.height / 2, 1.5);
      }
      cfBtn.disabled = false;
      if (cfLabel) cfLabel.textContent = 'Send Message';
      cfBusy = false;
      showReady(data);
      return;
    }
    cfBusy = true;
    cfBtn.disabled = true;
    cfBtn.classList.remove('is-complete');
    form.classList.remove('is-complete');
    if (cfLabel) cfLabel.textContent = 'Sending…';
    if (motion()) {
      cfBtn.classList.add('is-sending');
      cfLiquid.setFill(1);
      cfLiquid.setOk(0);
      cfLiquid.setProgress(0);
      cfLiquid.setPhase('processing');
      runCfProgress(0.88, 1200);
    }
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      if (motion()) await new Promise(resolve => runCfProgress(1, 240, resolve));
      if (cfDoneLabel) cfDoneLabel.textContent = 'Sent';
      cfBtn.classList.remove('is-sending');
      cfBtn.classList.add('is-complete');
      form.classList.add('is-complete');
      cfLiquid.setOk(1);
      cfLiquid.setPhase('success');
      if (cfBtn && form) {
        const b = cfBtn.getBoundingClientRect(), pr = form.getBoundingClientRect();
        cfLiquid.ripple(b.left - pr.left + b.width / 2, b.top - pr.top + b.height / 2, 1.5);
      }
      form.reset();
      updateMsgCount();
      $('#ready').hidden = true;
      toast("Message sent. I'll reply within a day.");
      cfResetTimer = setTimeout(resetSendState, 2800);
    } catch (err) {
      cancelAnimationFrame(cfProgRaf);
      if (cfDoneLabel) cfDoneLabel.textContent = 'Message Ready';
      cfBtn.classList.remove('is-sending');
      cfBtn.classList.add('is-complete');
      form.classList.add('is-complete');
      cfLiquid.setOk(1);
      cfLiquid.setPhase('success');
      showReady(data);
      toast("Couldn't send just now. Copy the message instead.");
    } finally {
      cfBtn.disabled = false;
      if (cfLabel && !cfBtn.classList.contains('is-complete')) cfLabel.textContent = 'Send Message';
      cfBusy = false;
    }
  });
  $('#copyMsg').addEventListener('click', e => copyText(composed, $('#readyText'), e.currentTarget));
  $$('[data-cv]').forEach(b => b.addEventListener('click', () => {
    if (!fields.message.value.trim()) fields.message.value = 'Hi Razib, could you send me your latest CV? The role is: ';
    updateMsgCount();
    goTo('contact');
    setTimeout(() => fields.name.focus({ preventScroll: true }), motion() ? 800 : 0);
  }));

  /* ---------- Dhaka clock ---------- */
  const clockEl = $('#clock');
  const clockDate = $('#clockDate');
  const clockStatus = $('#clockStatus');
  let fTime, fDate, fHour;
  try {
    fTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    fDate = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    fHour = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: 'numeric', hourCycle: 'h23' });
  } catch (e) {}
  function tickClock() {
    if (!fTime) return;
    const d = new Date();
    clockEl.textContent = fTime.format(d);
    clockDate.textContent = fDate.format(d);
    const h = parseInt(fHour.format(d), 10);
    clockStatus.textContent = (h >= 9 && h < 21)
      ? 'Working hours in Dhaka. Expect a reply today.'
      : (h >= 21 ? 'Evening in Dhaka. Expect a reply tomorrow.' : 'Night in Dhaka. Expect a reply in the morning.');
  }
  tickClock();
  setInterval(tickClock, 1000);
  $('#year').textContent = String(new Date().getFullYear());

  /* ---------- quick-answer chat ---------- */
  const fab = $('#botFab');
  const panel = $('#botPanel');
  const log = $('#botLog');
  const bInput = $('#botInput');
  const A = {
    intro: {
      t: "Hi — I’m Qubiq, Razib’s portfolio guide.\n\nAsk me in English or বাংলা about his **9 featured projects**, **domains & subdomains**, **skills**, **Creative Lab**, **awards**, or **latest public updates** and **availability**.",
      a: [],
      f: []
    },
    who: {
      t: 'Razib Miah is a **full-stack engineer** based in Dhaka, Bangladesh, also working in **AI/ML** and **quantum machine learning (QML)**.\n- **What he builds**: fast web products end to end, ML models, and bilingual tools for Bangladesh.\n- **Education**: B.Sc. in Computer Science and Engineering at Daffodil International University (Jan 2025 – Dec 2028).\n- **Highlights**: 2 national prizes, Top 10 of 194 teams at Legal-Tech Hackathon 2026, Top 20 at YUNet AIgnite 2026, and 30th of 50,000+ in Agent X.',
      a: [['Read about him', 'about'], ['Browse projects', 'projects']],
      f: ['What are his featured projects?', 'Which hackathons has he won?', 'Is he available to hire?']
    },
    skills: {
      t: 'Razib works across full-stack engineering, AI/ML, creative 3D/web graphics, and quantum machine learning:\n- **Languages**: TypeScript, Python, Go, C#, and Rust (WebAssembly).\n- **Frontend & Creative**: React, Next.js, Tailwind CSS, Playwright, axe-core, Three.js, WebGL/GLSL, Canvas 2D, Web Audio, Leaflet, and Blender.\n- **Backend**: FastAPI, Django, Flask, Alembic, Node.js, Fastify, Cloudflare Workers, OR-Tools, and gRPC.\n- **Data & Infra**: PostgreSQL, PostGIS, Redis, Docker, Kubernetes, AWS, Vercel, Terraform, CI/CD, and web security/cryptography.\n- **AI/ML & Quantum**: PyTorch, TensorFlow, scikit-learn, Hugging Face, LangGraph, ONNX, pgvector, voice AI, Qiskit, PennyLane, and Cirq.',
      a: [['See all skills', 'skills']],
      f: ['Tell me about his quantum ML work', 'Which projects use AI or Python?']
    },
    quantum: {
      t: 'Razib is exploring **quantum machine learning (QML)** — variational quantum circuits, quantum kernels, and hybrid quantum-classical models with **Qiskit**, **PennyLane**, **Cirq**, and **PyTorch**.\nThe About section features a live **Bell-state circuit**, and the Quantum ML skills card runs a turning **Bloch sphere** compiled from Rust to WebAssembly.',
      a: [['See the Bell circuit', 'about'], ['Quantum skills', 'skills']],
      f: ['What are his research interests?', 'How was this portfolio built?']
    },
    projects: {
      t: 'Razib’s nine **featured projects** (all from 2026):\n- **DLAS**: Bangla voice-first legal aid platform (`Next.js`, `TypeScript`, `Cloudflare Workers`) — 2nd Runner-up at Legal-Tech Hackathon 2026.\n- **FieldShift 360**: crop-rotation decision tool using 25 seasons of NASA Earth observations (NASA Space Apps).\n- **KormoPath**: Bangla-first, local-first toolkit with 12 life-and-work tools — YUNet AIgnite Top 20 finalist.\n- **Kotha**: bilingual Bangla/English shop support agent with grounded citations (`Python`, `PostgreSQL`).\n- **ShasthoGrid**: offline-first clinical decision-support platform (`WHO AWaRe`, `NEWS2`, `OR-Tools CP-SAT`).\n- **ProofA11y**: browser-verified, zero-overlay web accessibility remediation (`Next.js`, `FastAPI`, `Playwright`, `OKLCH`).\n- **DIU Cyber-Guard**: confidential campus cyber-safety portal (`AES-256-GCM`, Bangla/Banglish Threat Shield, audit ledger).\n- **Agros**: Bangla-first farming platform connecting 8 panels with 25 seasons of NASA weather (`React`, `LangGraph`, offline PWA).\n- **ScopeLedger OS**: AI-native agency PSA and dual-rail escrow platform with SOW-RAG Scope Guard, deterministic policy gate, and Bangladesh Bank 50% ERQ proof packs (`Next.js`, `FastAPI`, `PostgreSQL`).',
      a: [['Browse projects', 'projects']],
      f: ['Tell me about ScopeLedger OS', 'Tell me about ProofA11y', 'How does Agros work?']
    },
    dlas: {
      t: '**DLAS (Digital Legal Aid System)** is a Bangla voice-first gov-tech platform from 2026.\n- **How it works**: citizens call a Bangla voice agent to report a legal problem and receive a case ID, then track progress online while legal aid officers, panel lawyers, and mediators handle it in dedicated portals.\n- **Stack & recognition**: built with `Next.js`, `TypeScript`, and `Cloudflare Workers`; won **2nd Runner-up** (Top 10 of 194 teams) at the Legal-Tech Hackathon 2026.',
      a: [['Browse projects', 'projects'], ['See hackathon details', 'achievements']],
      f: ['Who was Team Law Debuggers?', 'Tell me about ShasthoGrid']
    },
    fieldshift: {
      t: '**FieldShift 360** is a bilingual (Bangla + English) crop-rotation decision tool for Bangladesh, built for the **NASA Space Apps** challenge in 2026.\nIt combines **25 seasons of NASA Earth observations** to compare soil health, water use, income, and weather risk with dedicated farmer and officer views.',
      a: [['Browse projects', 'projects']],
      f: ['What other projects has he built?', 'What are his AI/ML skills?']
    },
    kormopath: {
      t: '**KormoPath** is a Bangla-first, local-first platform packing **12 everyday tools** covering study-to-work opportunities, contracts and payouts, household budgets, health, farming, and safety.\nIt requires no sign-up, keeps personal data on the device, and shows transparent calculation sources. Razib pitched it at the **YUNet AIgnite Buildathon 2026**, making the **Top 20** out of 425 participants.',
      a: [['Browse projects', 'projects'], ['See AIgnite details', 'achievements']],
      f: ['Tell me about the AIgnite Buildathon', 'What is Kotha?']
    },
    kotha: {
      t: '**Kotha** is a bilingual shop support agent from 2026 built with `Python` and `PostgreSQL`.\nIt answers customer order questions in **Bangla and English** using help documents and live order data, displaying the exact sources behind each reply.',
      a: [['Browse projects', 'projects']],
      f: ['Tell me about DLAS', 'What backend tools does he use?']
    },
    shasthogrid: {
      t: '**ShasthoGrid** is an offline-first clinical decision-support platform for Bangladesh (2026), available in Bangla and English.\n- **Clinical checks**: verifies antibiotics against **WHO AWaRe** guidance and scores patient risk with **NEWS2**.\n- **Resource matching**: pairs critical patients with staffed ICU beds and compatible blood using **Google OR-Tools CP-SAT**, using PostgreSQL row locks and idempotency keys so the last bed is never double-booked.',
      a: [['Browse projects', 'projects']],
      f: ['Tell me about his other projects', 'What are his backend skills?']
    },
    proofa11y: {
      t: '**ProofA11y** is a browser-verified, zero-overlay web accessibility remediation platform (2026).\n- **How it works**: audits live pages across four runtime layers with `Playwright` and `axe-core`, solves brand contrast in **OKLCH** space with minimal hue drift, and blocks regressions in a shadow browser before generating **SHA-256 PDF** and **EARL JSON-LD** proof bundles.\n- **Stack**: `Next.js`, `FastAPI`, `PostgreSQL`/`pgvector`, and `Playwright`.',
      a: [['Browse projects', 'projects']],
      f: ['What is DIU Cyber-Guard?', 'How does Agros work?']
    },
    cyberguard: {
      t: '**DIU Cyber-Guard** is a confidential student safety and cyber-governance portal pilot for Daffodil International University (2026).\n- **Features**: anonymous reporting with client-side **AES-256-GCM** encrypted evidence, a Bangla/Banglish **Threat Shield** for scam and phishing checks, multi-agent investigations with a cryptographic audit ledger, two-person response approvals, and outcome verification probes.',
      a: [['Browse projects', 'projects']],
      f: ['Tell me about ProofA11y', 'How does DLAS work?']
    },
    agros: {
      t: '**Agros** is a Bangla-first, offline-capable climate-smart farming platform for Bangladesh (2026, built for CloudCamp Congress).\n- **Eight connected panels**: farmer, buyer, seller, cold store, truck driver, bank, agriculture officer, and admin.\n- **Data & AI**: replays **25 seasons of NASA weather** to guide crop rotation and irrigation, verifies every AI answer against fixed formulas, and adds a crop doctor, market, storage, truck booking, and loan workflows.',
      a: [['Browse projects', 'projects']],
      f: ['Tell me about FieldShift 360', 'What are his featured projects?']
    },
    scopeledger: {
      t: '**ScopeLedger OS** is an AI-native agency operations (PSA) and dual-rail escrow platform (2026) with a live Command Center sandbox in English and Bangla.\n- **Scope & release controls**: SOW-RAG **Scope Guard** checks requests against signed clauses and drafts Change Orders; a deterministic **Release Policy Gate** (mirrored in TypeScript & Python, zero LLM calls) verifies deliverables before payout.\n- **Settlement & proofs**: non-custodial dual-rail escrow (`Stripe Connect` 0.5% capped at $150 & `BD_PSO_TCSA` $0 buyer fee), immutable `BIGINT` minor-unit estimates, and Bangladesh Bank **50% ERQ** SHA-256 proof packs.',
      a: [['Browse projects', 'projects']],
      f: ['Which domain is each project in?', 'What are his featured projects?']
    },
    domains: {
      t: 'Razib’s **9 featured projects** span **8 unique domains** (`Domain › Subdomain › Sub-subdomain · Category`):\n- **01 DLAS**: `GovTech` › `LegalTech` › Access to Justice (Voice AI) · *Civic Platform*\n- **02 FieldShift 360**: `AgriTech` › `Climate Tech` › Precision Agriculture · *Decision Support*\n- **03 KormoPath**: `Consumer Tech` › `Civic & FinTech` › Personal Productivity · *Local-First Super-App*\n- **04 Kotha**: `AI & NLP` › `Customer Support` › Grounded RAG Agents · *E-Commerce Tooling*\n- **05 ShasthoGrid**: `HealthTech` › `Clinical AI` › Triage & Resource Dispatch · *Offline-First PWA*\n- **06 ProofA11y**: `DevTools` › `Accessibility (A11y)` › Automated WCAG Remediation · *Browser QA & Compliance*\n- **07 DIU Cyber-Guard**: `Cybersecurity` › `Campus Safety` › E2EE Reporting & Threat Shield · *Governance Portal*\n- **08 Agros**: `AgriTech` › `Supply Chain` › Climate-Smart Marketplaces · *Multi-Role Ecosystem*\n- **09 ScopeLedger OS**: `FinTech` › `Agency PSA` › Non-Custodial Dual-Rail Escrow · *B2B SaaS / Compliance*',
      a: [['Filter by domain', 'projects']],
      f: ['Tell me about ScopeLedger OS', 'What is ShasthoGrid’s domain?', 'Compare his AgriTech projects']
    },
    pair_safety: {
      t: 'Two flagship 2026 engineering platforms built for trust and safety:\n- **ProofA11y**: browser-verified, zero-overlay web accessibility remediation (`Next.js`, `FastAPI`, `Playwright`, `OKLCH`, `SHA-256 PDF & EARL JSON-LD proof`). Live: proofa11y.vercel.app.\n- **DIU Cyber-Guard**: confidential student safety and cyber-governance portal pilot (`AES-256-GCM` client-side encryption, Bangla/Banglish Threat Shield, cryptographic audit ledger, two-person approvals). Live: diu-cyber-guard.vercel.app.',
      a: [['Browse projects', 'projects']],
      f: ['How does Agros work?', 'What is his tech stack?']
    },
    latest: {
      t: 'Live GitHub commits/repos, LinkedIn & Facebook public search need the `/api/assistant` backend (active on Vercel). In the meantime, browse Razib’s newest public code at **github.com/razibr246** or updates at **linkedin.com/in/razibr246** — his latest featured 2026 builds are **ScopeLedger OS**, **ProofA11y**, **DIU Cyber-Guard**, **Agros**, and **ShasthoGrid**.',
      a: [['Browse projects', 'projects'], ['Open contact form', 'contact']],
      f: ['Tell me about ScopeLedger OS', 'Tell me about ProofA11y', 'Available now?']
    },
    time: {
      t: () => {
        try {
          const d = new Date();
          const t = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
          const day = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', weekday: 'long', day: 'numeric', month: 'short' }).format(d);
          const h = parseInt(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: 'numeric', hourCycle: 'h23' }).format(d), 10);
          const avail = (h >= 9 && h < 21) ? 'He is within typical working hours (`09:00–21:00 UTC+6`) — expect a reply today.' : (h >= 21 ? 'It is evening in Dhaka — expect a reply tomorrow.' : 'It is night in Dhaka — expect a reply in the morning.');
          return `It is currently **${t}** (${day}) in **Dhaka, Bangladesh (UTC+6)**.\n${avail}`;
        } catch {
          return 'Razib is based in **Dhaka, Bangladesh (`UTC+6`)** and usually replies within a day.';
        }
      },
      a: [['Open contact form', 'contact'], ['Copy email', 'copy']],
      f: ['Is he open to freelance roles?', 'What are his featured projects?']
    },
    atomverse: {
      t: '**ATOMVERSE** (`creations/atomverse.html`) is a 118-element 3D atomic orbital visualizer and timeline video studio built with **Three.js** and custom thin-film Fresnel **GLSL** shaders.\n- Includes verified Pyykkö/Slater/Bondi/Clementi radii, all 20 Aufbau exceptions, real `s/p/d/f` orbitals, NIST visible emission spectra, Web Audio synth, and `MediaRecorder` export.',
      a: [['Explore Beyond the Code', 'beyond']],
      f: ['Tell me about PHENOMENA', 'What are his skills?']
    },
    phenomena: {
      t: '**PHENOMENA: The Living Atlas** (`creations/phenomena.html`) is a bilingual (`English` / `বাংলা`) 3D atlas featuring one landmark from each of Bangladesh’s **64 districts** across all **8 divisions** — modelled in **Blender** with Python scripts and rendered live in **Three.js** with day-to-night lighting and procedural Web Audio.',
      a: [['Explore Beyond the Code', 'beyond']],
      f: ['Tell me about ATOMVERSE', 'What are his featured projects?']
    },
    experience: {
      t: 'Razib’s timeline combines hands-on engineering with university leadership:\n- **Full-stack development** (2025 – Present): `React`, `Next.js`, `TypeScript`, `FastAPI`, `Node.js`, and `PostgreSQL`.\n- **AI/ML & Projects** (2026 – Present): ML/DL with Python and applied platforms like DLAS.\n- **Quantum Computing & QML** (2026 – Present): circuits, variational algorithms, `Qiskit`, and `PennyLane`.\n- **Clubs (DIU)**: Executive Member, Research Wing at the **AR/VR & Game Development Lab** (Jul 2026 – Present; member May 2025 – Jun 2026) and Executive Member at **Daffodil AI Club** (Jan – Oct 2026).\n- **Education**: B.Sc. in CSE at **Daffodil International University** (Jan 2025 – Dec 2028).',
      a: [['See the timeline', 'experience'], ['See education', 'education']],
      f: ['What are his research interests?', 'Which hackathons has he won?']
    },
    wins: {
      t: 'Razib’s national competition achievements:\n- **Top 20 Finalist — YUNet AIgnite Buildathon 2026** (Nov 2026): selected from 425 participants; pitched **KormoPath** at Presidency University, Dhaka (Certificate of Excellence).\n- **2nd Runner-up — Legal-Tech Hackathon 2026** (Sep 2026): Top 10 of 194 teams with **Team Law Debuggers** and **DLAS** (UNDP Bangladesh & EU; BDT 15,000 prize).\n- **30th Nationwide — Agent X** (Nov 2025): Top 50 prize winner out of 50,000+ participants from 47+ universities (NetCom Learning × Microsoft).',
      a: [['See achievements', 'achievements']],
      f: ['Tell me about DLAS', 'Tell me about KormoPath']
    },
    research: {
      t: 'Razib’s research spans three connected areas:\n- **Quantum Machine Learning**: variational quantum circuits, quantum kernels, and hybrid quantum-classical models.\n- **Applied AI for Bangladesh**: voice AI and grounded public-service tools like **DLAS**.\n- **AR/VR Research**: Executive Member of the Research Wing at DIU’s **AR/VR & Game Development Lab**.\nHe is open to research collaborations.',
      a: [['See his research', 'research'], ['Contact him', 'contact']],
      f: ['See the Bell-state circuit', 'How can I collaborate with him?']
    },
    hire: {
      t: 'Razib is open to **full-time roles**, **freelance projects**, and **research collaborations**.\n- **Location**: Dhaka, Bangladesh (`UTC+6`), working remotely across time zones.\n- **Direct email**: `' + EMAIL + '` — usually replies within a day.',
      a: [['Open contact form', 'contact'], ['Copy email', 'copy']],
      f: ['What is his tech stack?', 'Tell me about his featured projects']
    },
    beyond: {
      t: 'Outside code, Razib writes stories and poetry, reads, and takes photographs — collected in **Beyond the Code** alongside his auto-synced blog.\nIts **Creative lab** features interactive experiments:\n- **Heartbeat**: a 3D glowing particle heart that beats, reacts to touch, and bursts and rebuilds.\n- **The Infinite Science Universe**: eleven interactive simulations built on real formulas across physics, chemistry, maths, geometry, biology, quantum, astronomy, CS, Earth’s climate, engineering, and robotics.\n- **ATOMVERSE**: a Three.js & GLSL 3D atomic orbital visualizer covering all 118 elements, verified radii, real s/p/d/f orbitals, relativistic oganesson electron gas, Orbital Lab, and a timeline video generator.\n- **PHENOMENA: The Living Atlas**: one landmark from each of Bangladesh\'s 64 districts, modelled in Blender and rebuilt live in 3D, in English and `বাংলা`.',
      a: [['Explore Beyond the Code', 'beyond']],
      f: ['Tell me about his quantum work', 'What are his featured projects?']
    },
    where: {
      t: 'Razib is based in **Dhaka, Bangladesh (`UTC+6`)** and collaborates remotely with teams in other time zones.',
      a: [['Contact him', 'contact']],
      f: ['Is he open to freelance or full-time roles?']
    },
    qubiq: {
      t: 'This portfolio is a static HTML, CSS, and JavaScript site on Vercel, featuring a Rust → WebAssembly **Bloch sphere** on the Quantum ML card.\n**Qubiq** answers using grounded portfolio excerpts via Gemini 4 (with live English and Bangla voice input and speech when enabled) and falls back seamlessly to this built-in guide.',
      a: [['See Quantum ML card', 'skills']],
      f: ['What are his featured projects?', 'What are his skills?']
    },
    fallback: {
      t: 'I couldn’t find that specific detail in Razib’s portfolio. Try asking about his **featured projects**, **skills**, **research**, **awards**, or **contact details**, or send him a note directly.',
      a: [['Browse projects', 'projects'], ['Open contact form', 'contact'], ['Copy email', 'copy']],
      f: ['What are his featured projects?', 'What is his tech stack?', 'How can I contact him?']
    }
  };
  const ROUTES = [
    ['dlas', /\bdlas\b|digital legal aid|legal.?aid|law debuggers|voice.?agent|16699|আইন/],
    ['shasthogrid', /shastho|icu|antibiotic|aware|news2|or-tools|clinical|স্বাস্থ্য|হাসপাতাল/],
    ['pair_safety', /proofa11y.+cyber|cyber.+proofa11y/],
    ['proofa11y', /proofa11y|proof ?a11y|accessibility|wcag|oklch|earl|axe-core|apca|অ্যাক্সেসিবিলিটি/],
    ['cyberguard', /cyber.?guard|surakkhamesh|threat shield|campus safety|harassment|aes-256|সাইবার/],
    ['agros', /\bagros\b|cloudcamp|cold ?store|truck driver|chakra|৮ প্যানেল/],
    ['scopeledger', /scope ?ledger|kontrora|dual.?rail|escrow|\berq\b|scope ?guard|change order|এসক্রো/],
    ['domains', /\bdomain|\bsubdomain|fintech|agritech|agri.?tech|healthtech|govtech|devtools|ডোমেইন|সাবডোমেইন|ফিনটেক|এগ্রিটেক|হেলথটেক/],
    ['atomverse', /atomverse|118 element|periodic table|oganesson|orbital lab/],
    ['phenomena', /phenomena|living atlas|64.?district|sangsad|sixty dome|kantajew|tajhat/],
    ['time', /time in dhaka|what time|available now|awake|reply today|local time|কয়টা বাজে|কটা বাজে/],
    ['latest', /latest github|recent repo|recent commit|latest code|গিটহাবে নতুন/],
    ['kormopath', /kormopath|kormo ?path|12 tools|trust engine|কর্মপথ/],
    ['fieldshift', /fieldshift|field ?shift|crop|nasa|space apps|agriculture|কৃষি|ফসল/],
    ['kotha', /\bkotha\b|shop support|order #|কথা/],
    ['hire', /hire|hiring|contact|email|mail|reach|available|availab|freelance|job|rate|price|cost|\bcv\b|resume|résumé|যোগাযোগ|চাকরি|ইমেইল/],
    ['wins', /achiev|award|\bwin|\bwon|hackathon|buildathon|aignite|yunet|ostad|finalist|certif|icpc|prize|runner|undp|agent ?x|netcom|prompt|অর্জন|পুরস্কার|হ্যাকাথন/],
    ['beyond', /hobb|poem|poet|story|stories|book|reading|photo|blog|heart|beyond|free time|outside (of )?(work|code)|creative lab|science universe|simulation|mandelbrot|double.?slit|orbital|robotics|inverse kinematics|atomverse|phenomena|living atlas|bangladesh.*atlas|64.?district|sundarbans|শখ|গল্প|কবিতা/],
    ['research', /research|paper|publication|journal|thesis|collaborat|research wing|\blab\b|গবেষণা/],
    ['experience', /experience|career|learning|journey|timeline|company|history|worked|years|education|degree|university|diu|daffodil|study|studied|club|ar ?\/?vr|অভিজ্ঞতা|পড়াশোনা|বিশ্ববিদ্যালয়/],
    ['projects', /project|built|build|portfolio|\bapp|github|open.?source|featured|প্রজেক্ট/],
    ['quantum', /quantum|qml|qubit|qiskit|pennylane|cirq|circuit|entangle|superposition|bloch|কোয়ান্টাম/],
    ['skills', /skill|stack|tech|language|framework|tool|react|golang|\bgo\b|c#|c sharp|csharp|\.net|rust|typescript|python|fastapi|django|flask|backend|node|postgres|aws|docker|\bai\b|\bml\b|machine learning|pytorch|tensorflow|llm|দক্ষতা/],
    ['where', /where|location|based|time ?zone|dhaka|bangladesh|remote/],
    ['qubiq', /qubiq|website|site made|how.*built|wasm|webassembly/],
    ['who', /who|about|yourself|razib|intro|tell me|hello|\bhi\b|\bhey\b|রাজিব|পরিচয়/]
  ];
  const route = q => {
    const s = q.toLowerCase();
    for (const [k, re] of ROUTES) if (re.test(s)) return k;
    return 'fallback';
  };
  function act(target) {
    if (target === 'copy') { copyText(EMAIL, null); return; }
    const el = document.getElementById(target);
    if (!el) return;
    if (matchMedia('(max-width: 600px)').matches) closeBot(false);
    goTo(target);
  }
  function speechText(text) {
    return String(text || '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/^\s*[-•*]\s+/gm, '')
      .replace(/\s*\n+\s*/g, '. ')
      .replace(/\.\s*\./g, '.')
      .trim();
  }
  function appendInlineNodes(parent, line) {
    const tokenRe = /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s),]+|(?:github\.com|[\w.-]+\.(?:vercel\.app|workers\.dev))\/?[^\s),]*)/g;
    let last = 0;
    let match;
    while ((match = tokenRe.exec(line)) !== null) {
      if (match.index > last) parent.appendChild(document.createTextNode(line.slice(last, match.index)));
      const tok = match[0];
      if (tok.startsWith('[') && tok.includes('](') && tok.endsWith(')')) {
        const md = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(tok);
        if (md) {
          try {
            const parsed = new URL(md[2]);
            if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
              const link = document.createElement('a');
              link.href = parsed.href;
              link.target = '_blank';
              link.rel = 'noopener noreferrer';
              link.textContent = md[1];
              parent.appendChild(link);
            } else parent.appendChild(document.createTextNode(md[1]));
          } catch { parent.appendChild(document.createTextNode(md[1])); }
        } else parent.appendChild(document.createTextNode(tok));
      } else if (tok.startsWith('**') && tok.endsWith('**')) {
        const strong = document.createElement('strong');
        strong.textContent = tok.slice(2, -2);
        parent.appendChild(strong);
      } else if (tok.startsWith('`') && tok.endsWith('`')) {
        const code = document.createElement('code');
        code.textContent = tok.slice(1, -1);
        parent.appendChild(code);
      } else {
        const cleanUrl = tok.replace(/[.;:!?]+$/, '');
        const trailing = tok.slice(cleanUrl.length);
        const href = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`;
        try {
          const parsed = new URL(href);
          if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
            const link = document.createElement('a');
            link.href = parsed.href;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = cleanUrl;
            parent.appendChild(link);
          } else {
            parent.appendChild(document.createTextNode(cleanUrl));
          }
        } catch {
          parent.appendChild(document.createTextNode(cleanUrl));
        }
        if (trailing) parent.appendChild(document.createTextNode(trailing));
      }
      last = match.index + tok.length;
    }
    if (last < line.length) parent.appendChild(document.createTextNode(line.slice(last)));
  }
  function renderRichBody(container, text) {
    container.replaceChildren();
    const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
    let paraLines = [];
    let listItems = [];
    const flushPara = () => {
      if (!paraLines.length) return;
      const p = document.createElement('p');
      paraLines.forEach((line, idx) => {
        if (idx > 0) p.appendChild(document.createElement('br'));
        appendInlineNodes(p, line);
      });
      container.appendChild(p);
      paraLines = [];
    };
    const flushList = () => {
      if (!listItems.length) return;
      const ul = document.createElement('ul');
      ul.className = 'msg-list';
      listItems.forEach(item => {
        const li = document.createElement('li');
        appendInlineNodes(li, item);
        ul.appendChild(li);
      });
      container.appendChild(ul);
      listItems = [];
    };
    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      const bulletMatch = trimmed.match(/^[-•*]\s+(.+)$/);
      if (!trimmed) {
        flushPara();
        flushList();
      } else if (bulletMatch) {
        flushPara();
        listItems.push(bulletMatch[1]);
      } else {
        flushList();
        paraLines.push(trimmed);
      }
    }
    flushPara();
    flushList();
    if (!container.childElementCount) {
      const p = document.createElement('p');
      p.textContent = String(text || '');
      container.appendChild(p);
    }
  }
  function attachBotExtras(m, { answer, actions, sources, followUps, isIntro, ragMode, liveSources, model, cached, retryQuestion: optsRetry }) {
    if (Array.isArray(actions) && actions.length) {
      const row = document.createElement('div');
      row.className = 'msg-actions';
      actions.forEach(item => {
        const label = Array.isArray(item) ? item[0] : item?.label;
        const target = Array.isArray(item) ? item[1] : item?.target;
        if (typeof label !== 'string' || typeof target !== 'string' || !label) return;
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.addEventListener('click', () => act(target));
        row.appendChild(b);
      });
      if (row.childElementCount) m.appendChild(row);
    }
    if (Array.isArray(sources) && sources.length) {
      const cites = document.createElement('div');
      cites.className = 'msg-sources';
      const seenHref = new Set();
      sources.forEach(source => {
        if (!source || typeof source.label !== 'string' || typeof source.href !== 'string') return;
        if (seenHref.has(source.href)) return;
        let external = false;
        if (!source.href.startsWith('#')) {
          try { external = new URL(source.href).protocol === 'https:'; } catch { return; }
          if (!external) return;
        }
        seenHref.add(source.href);
        const link = document.createElement('a');
        link.href = source.href;
        link.textContent = source.label;
        if (source.kind === 'live') link.classList.add('is-live');
        else if (source.kind === 'web') link.classList.add('is-web');
        if (external) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
        cites.appendChild(link);
      });
      if (cites.childElementCount) m.appendChild(cites);
    }
    if (Array.isArray(followUps) && followUps.length) {
      const row = document.createElement('div');
      row.className = 'msg-followups';
      row.setAttribute('aria-label', 'Suggested follow-up questions');
      followUps.slice(0, 3).forEach(q => {
        if (typeof q !== 'string' || !q.trim()) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = q.trim();
        btn.addEventListener('click', () => ask(q.trim()));
        row.appendChild(btn);
      });
      if (row.childElementCount) m.appendChild(row);
    }
    if (!isIntro && answer) {
      const tools = document.createElement('div');
      tools.className = 'msg-tools';
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.textContent = 'Copy';
      copyBtn.setAttribute('aria-label', 'Copy reply');
      copyBtn.addEventListener('click', () => copyText(speechText(answer), copyBtn));
      const listenBtn = document.createElement('button');
      listenBtn.type = 'button';
      listenBtn.textContent = 'Listen';
      listenBtn.setAttribute('aria-label', 'Read reply aloud');
      listenBtn.addEventListener('click', () => {
        if (listenBtn.classList.contains('is-playing')) {
          stopVoiceOutput();
          listenBtn.classList.remove('is-playing');
          listenBtn.textContent = 'Listen';
          return;
        }
        $$('.msg-tools button.is-playing', log).forEach(b => { b.classList.remove('is-playing'); b.textContent = 'Listen'; });
        listenBtn.classList.add('is-playing');
        listenBtn.textContent = 'Stop';
        const resetBtn = () => { listenBtn.classList.remove('is-playing'); listenBtn.textContent = 'Listen'; };
        const spoken = speechText(answer);
        if (assistantConfigured) synthesize(spoken, 'speech', { oneShot: true, targetMsg: m, onDone: resetBtn });
        else speakBritish(spoken, { oneShot: true }).finally(resetBtn);
      });
      tools.append(copyBtn, listenBtn);
      if (optsRetry) {
        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'msg-retry';
        retryBtn.textContent = 'Retry';
        retryBtn.addEventListener('click', () => ask(optsRetry));
        tools.appendChild(retryBtn);
      }
      if (Array.isArray(liveSources) && liveSources.length) {
        const metaTag = document.createElement('span');
        metaTag.className = 'msg-meta-tag is-live';
        metaTag.textContent = 'Live';
        tools.appendChild(metaTag);
      }
      m.appendChild(tools);
    }
  }
  function scrollMsgIntoView(m) {
    if (m.offsetHeight > log.clientHeight * 0.78) {
      log.scrollTop = Math.max(0, m.offsetTop - log.offsetTop - 8);
    } else {
      log.scrollTop = log.scrollHeight;
    }
  }
  function addMsg(who, text, actions = [], sources = [], followUps = [], opts = {}) {
    const m = document.createElement('div');
    m.className = 'msg ' + who;
    const bodyEl = document.createElement('div');
    bodyEl.className = 'msg-body';
    if (who === 'bot') renderRichBody(bodyEl, text);
    else {
      const p = document.createElement('p');
      p.textContent = text;
      bodyEl.appendChild(p);
    }
    m.appendChild(bodyEl);
    if (who === 'bot') attachBotExtras(m, { answer: text, actions, sources, followUps, isIntro: opts.isIntro, ragMode: opts.ragMode, liveSources: opts.liveSources, model: opts.model, cached: opts.cached, retryQuestion: opts.retryQuestion });
    log.appendChild(m);
    if (rm) rm.animateMessage(m, who);
    if (who === 'bot') scrollMsgIntoView(m);
    else log.scrollTop = log.scrollHeight;
    return m;
  }
  function createBotStreamBubble() {
    const m = document.createElement('div');
    m.className = 'msg bot is-streaming';
    const bodyEl = document.createElement('div');
    bodyEl.className = 'msg-body';
    m.appendChild(bodyEl);
    log.appendChild(m);
    if (rm) rm.animateMessage(m, 'bot');
    log.scrollTop = log.scrollHeight;
    let current = '';
    return {
      update(text) {
        current = text;
        renderRichBody(bodyEl, current);
        if (m.offsetHeight <= log.clientHeight * 0.85) log.scrollTop = log.scrollHeight;
      },
      finalize(meta) {
        m.classList.remove('is-streaming');
        const finalAnswer = meta?.answer || current;
        renderRichBody(bodyEl, finalAnswer);
        attachBotExtras(m, { ...meta, answer: finalAnswer });
        scrollMsgIntoView(m);
      },
      remove() {
        m.remove();
      }
    };
  }
  function showTyping() {
    const t = document.createElement('div');
    t.className = 'msg bot typing';
    t.setAttribute('aria-hidden', 'true');
    t.innerHTML = '<span></span><span></span><span></span>';
    if (rm && rm.mountLottie && rm.canAnimate()) {
      const slot = document.createElement('span');
      slot.className = 'typing-lottie';
      t.classList.add('has-lottie');
      t.appendChild(slot);
      const lottieMeta = rm.mountLottie(slot, 'assets/lottie/loader-dots.json', { loop: true });
      const origRemove = t.remove.bind(t);
      t.remove = () => {
        if (lottieMeta) lottieMeta.destroy();
        origRemove();
      };
    }
    log.appendChild(t);
    if (rm) rm.animateMessage(t, 'bot');
    log.scrollTop = log.scrollHeight;
    return t;
  }
  let voiceReplies = false;
  let assistantAudio = null;
  let finishVoicePlayback = null;
  let voicePaused = false;
  const voiceToggle = $('#botVoiceToggle');
  const botPause = $('#botPause');
  const botMode = { value: 'chat' };
  const botProfile = { value: 'agent', options: [{ text: 'Conversational agent' }], selectedIndex: 0 };
  const botVoice = { value: '' };
  const botSpeed = { value: '1' };
  const conversationHistory = [];
  let assistantStatus = 'Checking assistant…';
  let assistantConfigured = false;
  let assistantStatusFetched = false;
  let assistantRequestFailure = '';
  const statusText = $('#botStatusText');
  const statusRow = statusText.parentElement;
  statusRow.hidden = true;
  const botPresence = $('#botPresence');
  const botStateTitle = $('#botStateTitle');
  const botStateCopy = $('#botStateCopy');
  const ASSISTANT_STATES = {
    idle: ['Ready when you are', 'Ask about Razib’s work, skills, achievements, or availability — in English or বাংলা.'],
    listening: ['I’m listening', 'Speak naturally. I’ll catch the details that matter.'],
    processing: ['Putting that together', 'Synthesising portfolio facts and any live context.'],
    searching: ['Looking that up', 'Checking portfolio details and recent public updates.'],
    speaking: ['Here’s your answer', 'You can interrupt whenever you like.'],
    switching: ['Switching to backup model', 'Your question and conversation context stay in place.'],
    error: ['Live answers are unavailable', 'A built-in portfolio guide is ready, or you can try again.']
  };
  function syncStatusRow(state) {
    if (state === 'listening') {
      statusRow.hidden = false;
      statusRow.classList.remove('is-unavailable', 'is-offline');
      return;
    }
    if (state === 'error' || assistantRequestFailure === 'connection failed') {
      statusRow.hidden = false;
      statusRow.classList.add('is-unavailable');
      statusRow.classList.remove('is-offline');
      return;
    }
    if (!assistantConfigured) {
      statusRow.hidden = false;
      statusRow.classList.remove('is-unavailable');
      statusRow.classList.add('is-offline');
      return;
    }
    statusRow.classList.remove('is-unavailable', 'is-offline');
    statusRow.hidden = state === 'idle' && !assistantStatus;
  }
  function setAssistantState(state, copy) {
    const content = ASSISTANT_STATES[state] || ASSISTANT_STATES.idle;
    botPresence.dataset.state = state;
    botStateTitle.textContent = content[0];
    botStateCopy.textContent = copy || content[1];
    syncStatusRow(state);
    botPause.hidden = state !== 'speaking';
    if (state !== 'speaking') {
      voicePaused = false;
      fab.dataset.paused = 'false';
    }
  }
  function syncPauseControl() {
    const label = voicePaused ? 'Resume voice playback' : 'Pause voice playback';
    botPause.setAttribute('aria-label', label);
    botPause.title = label;
    botPause.firstElementChild.textContent = voicePaused ? '▶' : 'Ⅱ';
    fab.dataset.paused = String(voicePaused);
    botPresence.dataset.paused = String(voicePaused);
  }
  function refreshAssistantStatus() {
    return fetch('/api/assistant', { headers: { Accept: 'application/json' } })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
      assistantStatusFetched = true;
      if (!data) {
        assistantConfigured = false;
        const botGrounded = $('#botGrounded');
        const botLocale = $('#botLocale');
        if (botGrounded) botGrounded.textContent = 'Portfolio guide';
        if (botLocale) botLocale.lastChild.textContent = ' English / বাংলা · local time';
        assistantStatus = 'Built-in guide · English (UK)';
        if (!fab.dataset.listening) statusText.textContent = assistantStatus;
        syncStatusRow(botPresence.dataset.state);
        return;
      }
      assistantConfigured = Boolean(data.configured);
      const botGrounded = $('#botGrounded');
      const botLocale = $('#botLocale');
      if (botGrounded) {
        botGrounded.textContent = assistantConfigured
          ? 'Portfolio & live updates'
          : 'Portfolio guide';
      }
      if (botLocale) {
        botLocale.lastChild.textContent = assistantConfigured
          ? ' English / বাংলা · voice & text'
          : ' English / বাংলা · local time';
      }
      assistantStatus = !assistantConfigured
        ? 'Built-in guide · English (UK)'
        : assistantRequestFailure || data.text?.lastError
          ? 'Live answers are resting — built-in guide ready'
          : '';
      if (!fab.dataset.listening) statusText.textContent = assistantStatus || 'English (UK)';
      syncStatusRow(botPresence.dataset.state);
      if (assistantConfigured && assistantStatus && botPresence.dataset.state === 'idle') {
        setAssistantState('error', 'The live service is unavailable. The built-in guide remains ready.');
      }
      return data;
    }).catch(() => {
      assistantStatusFetched = true;
      assistantConfigured = false;
      const botGrounded = $('#botGrounded');
      const botLocale = $('#botLocale');
      if (botGrounded) botGrounded.textContent = 'Built-in guide · Live clock';
      if (botLocale) botLocale.lastChild.textContent = ' Built-in guide · EN / বাংলা · live clock';
      assistantStatus = 'Built-in guide · English (UK)';
      statusText.textContent = assistantStatus;
      syncStatusRow(botPresence.dataset.state);
    });
  }
  if ('requestIdleCallback' in window) {
    requestIdleCallback(() => { if (!assistantStatusFetched) refreshAssistantStatus(); }, { timeout: 1400 });
  } else {
    setTimeout(() => { if (!assistantStatusFetched) refreshAssistantStatus(); }, 700);
  }
  const CHAT_STORE_KEY = 'rm-qubiq-chat-v1';
  let savedChatTurns = [];
  function saveChatSession() {
    try {
      sessionStorage.setItem(CHAT_STORE_KEY, JSON.stringify({
        history: conversationHistory.slice(-12),
        turns: savedChatTurns.slice(-16)
      }));
    } catch {}
  }
  function loadChatSession() {
    try {
      const parsed = JSON.parse(sessionStorage.getItem(CHAT_STORE_KEY) || 'null');
      if (!parsed || !Array.isArray(parsed.turns) || !parsed.turns.length) return false;
      conversationHistory.splice(0, conversationHistory.length, ...(Array.isArray(parsed.history) ? parsed.history.slice(-12) : []));
      savedChatTurns = parsed.turns.slice(-16);
      log.replaceChildren();
      addMsg('bot', A.intro.t, A.intro.a, [], A.intro.f, { isIntro: true });
      savedChatTurns.forEach(t => {
        if (t.who === 'me') addMsg('me', t.text);
        else if (t.who === 'bot') addMsg('bot', t.text, t.actions || [], t.sources || [], t.followUps || [], { liveSources: t.liveSources || [] });
      });
      return true;
    } catch { return false; }
  }
  function offerVoiceFeedback(provider, targetMsg = null) {
    const message = targetMsg || [...log.querySelectorAll('.msg.bot')].reverse().find(item => !item.classList.contains('typing'));
    if (!message || message.querySelector('.voice-feedback')) return;
    const row = document.createElement('div');
    row.className = 'voice-feedback';
    const prompt = document.createElement('span');
    prompt.textContent = `How did ${provider} sound?`;
    row.appendChild(prompt);
    [['good', 'Sounded right'], ['poor', 'Needs work']].forEach(([rating, label]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        let ratings = [];
        try { ratings = JSON.parse(localStorage.getItem('rm-voice-ratings') || '[]'); } catch {}
        ratings.push({ rating, provider, profile: botProfile.value, voice: botVoice.value || 'default', speed: Number(botSpeed.value), at: new Date().toISOString() });
        try { localStorage.setItem('rm-voice-ratings', JSON.stringify(ratings.slice(-50))); } catch {}
        row.replaceChildren(document.createTextNode('Thanks — saved on this device.'));
      });
      row.appendChild(button);
    });
    message.appendChild(row);
    log.scrollTop = log.scrollHeight;
  }
  let voiceRun = 0;   // goes up whenever speech is stopped or replaced, so older speech knows not to continue
  function stopVoiceOutput() {
    voiceRun += 1;
    const currentAudio = assistantAudio;
    if (finishVoicePlayback) { const finish = finishVoicePlayback; finishVoicePlayback = null; finish(); }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (currentAudio) { currentAudio.pause(); currentAudio.src = ''; }
    assistantAudio = null;
    fab.dataset.speaking = 'false';
    voicePaused = false;
    syncPauseControl();
    if (!panel.hidden) setAssistantState('idle');
  }
  function setVoiceReplies(enabled) {
    voiceReplies = enabled;
    voiceToggle.setAttribute('aria-pressed', String(enabled));
    voiceToggle.setAttribute('aria-label', enabled ? 'Turn off voice replies' : 'Turn on voice replies');
    if (!enabled) stopVoiceOutput();
  }
  function speakBritish(text, { oneShot = false } = {}) {
    if ((!voiceReplies && !oneShot) || !('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return Promise.resolve();
    stopVoiceOutput();
    const utterance = new SpeechSynthesisUtterance(speechText(text));
    const lang = /[\u0980-\u09ff]/.test(text) ? 'bn' : 'en-GB';   // an English voice cannot read Bangla
    utterance.lang = lang === 'bn' ? 'bn-BD' : lang;
    utterance.rate = Number(botSpeed.value) * .96;
    utterance.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    const match = voices.find(voice => voice.lang.toLowerCase().startsWith(lang.toLowerCase()));
    utterance.voice = match || null;
    statusText.textContent = match ? `Browser voice · ${match.name}` : `This device has no confirmed ${lang === 'bn' ? 'Bangla' : 'British'} voice`;
    fab.dataset.speaking = 'true';
    if (!panel.hidden) setAssistantState('speaking', 'Speaking with your device’s voice.');
    return new Promise(resolve => {
      const finish = () => { if (finishVoicePlayback === finish) finishVoicePlayback = null; fab.dataset.speaking = 'false'; if (!panel.hidden) setAssistantState('idle'); resolve(); };
      finishVoicePlayback = finish;
      utterance.onend = finish;
      utterance.onerror = finish;
      window.speechSynthesis.speak(utterance);
    });
  }
  function playBritishAudio(audio, fallbackText, { oneShot = false } = {}) {
    if (!voiceReplies && !oneShot) return Promise.resolve();
    if (!audio?.data) return speakBritish(fallbackText, { oneShot });
    stopVoiceOutput();
    const mimeType = typeof audio.mimeType === 'string' && audio.mimeType.startsWith('audio/') ? audio.mimeType : 'audio/wav';
    const player = new Audio(`data:${mimeType};base64,${audio.data}`);
    assistantAudio = player;
    fab.dataset.speaking = 'true';
    if (!panel.hidden) setAssistantState('speaking');
    return new Promise(resolve => {
      const finish = () => { if (finishVoicePlayback === finish) finishVoicePlayback = null; assistantAudio = null; fab.dataset.speaking = 'false'; if (!panel.hidden) setAssistantState('idle'); resolve(); };
      finishVoicePlayback = finish;
      player.onended = finish;
      player.onerror = () => { if (finishVoicePlayback === finish) finishVoicePlayback = null; assistantAudio = null; speakBritish(fallbackText, { oneShot }).then(resolve); };
      player.play().catch(() => { if (finishVoicePlayback === finish) finishVoicePlayback = null; assistantAudio = null; speakBritish(fallbackText, { oneShot }).then(resolve); });
    });
  }
  // A long answer takes many seconds to turn into speech, so its first sentence is made on its own and
  // starts playing while the rest is still being prepared.
  function splitOpening(spoken) {
    const opening = spoken.length > 240 && /^[\s\S]{40,220}?[.!?।:](?=\s)/.exec(spoken)?.[0];
    return opening ? [opening, spoken.slice(opening.length).trim()].filter(Boolean) : [spoken];
  }
  async function synthesize(text, mode, { oneShot = false, targetMsg = null, onDone = null } = {}) {
    if (!voiceReplies && !oneShot) { onDone?.(); return; }
    const spoken = speechText(text);
    if (!spoken) { onDone?.(); return; }
    statusText.textContent = 'Preparing speech';
    if (!panel.hidden) setAssistantState('processing', 'Preparing a spoken version of the answer.');
    const [opening, rest] = splitOpening(spoken);
    const prepare = part => fetch('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: part, mode, profile: botProfile.value, voice: botVoice.value, speed: Number(botSpeed.value) })
    }).then(response => {
      if (!response.ok) throw new Error(String(response.status));
      return response.json();
    });
    const asked = voiceRun;
    const first = prepare(opening);
    const second = rest ? prepare(rest) : null;
    second?.catch(() => {});   // looked at below, once the opening has been heard
    let playing = null;
    try {
      const data = await first;
      if ((!voiceReplies && !oneShot) || voiceRun !== asked) { onDone?.(); return; }
      statusText.textContent = data.latencyMs ? `Voice ready · ${data.latencyMs} ms` : 'Voice ready';
      offerVoiceFeedback('the voice', targetMsg);
      playing = playBritishAudio(data.audio, spoken, { oneShot });
    } catch {
      if ((!voiceReplies && !oneShot) || voiceRun !== asked) { onDone?.(); return; }
      statusText.textContent = 'Using your browser’s own voice';
      offerVoiceFeedback('browser voice', targetMsg);
      await speakBritish(spoken, { oneShot });
      onDone?.();
      refreshAssistantStatus();
      return;
    }
    refreshAssistantStatus();
    if (!playing) { onDone?.(); return; }
    const started = voiceRun;
    await playing;
    if (!second) { onDone?.(); return; }
    // Any newer question, pause-and-stop or switch to the browser voice has moved voiceRun on.
    if ((!voiceReplies && !oneShot) || voiceRun !== started) { onDone?.(); return; }
    try {
      const data = await second;
      if ((voiceReplies || oneShot) && voiceRun === started) await playBritishAudio(data.audio, rest, { oneShot });
    } catch {
      if ((voiceReplies || oneShot) && voiceRun === started) await speakBritish(rest, { oneShot });
    } finally {
      onDone?.();
    }
  }
  function splitNarration(script, limit = 1800) {
    const chunks = [];
    let start = 0;
    while (start < script.length) {
      let end = Math.min(start + limit, script.length);
      if (end < script.length) {
        const floor = start + Math.floor(limit * .55);
        const boundary = Math.max(
          script.lastIndexOf('\n', end),
          script.lastIndexOf('. ', end),
          script.lastIndexOf('! ', end),
          script.lastIndexOf('? ', end)
        );
        if (boundary >= floor) end = boundary + 1;
        else {
          const space = script.lastIndexOf(' ', end);
          if (space >= floor) end = space + 1;
        }
        if (end > 0 && end < script.length && /[\uDC00-\uDFFF]/.test(script[end])) end -= 1;
      }
      if (end <= start) end = Math.min(start + limit, script.length);
      chunks.push(script.slice(start, end));
      start = end;
    }
    return chunks;
  }
  async function narrateScript(script, typing) {
    const chunks = splitNarration(script);
    let fallback = false;
    let stopped = false;
    for (let index = 0; index < chunks.length; index += 1) {
      if (!voiceReplies) { stopped = true; break; }
      statusText.textContent = `Narrating section ${index + 1} of ${chunks.length}`;
      setAssistantState('processing', `Preparing narration section ${index + 1} of ${chunks.length}.`);
      try {
        const response = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: chunks[index], mode: 'narrate', profile: botProfile.value, voice: botVoice.value, speed: Number(botSpeed.value) })
        });
        if (!response.ok) throw new Error(String(response.status));
        const data = await response.json();
        if (index === chunks.length - 1) offerVoiceFeedback('the voice');
        await playBritishAudio(data.audio, chunks[index]);
      } catch {
        fallback = true;
        if (voiceReplies) await speakBritish(chunks.slice(index).join(''));
        break;
      }
    }
    typing.remove();
    if (stopped) addMsg('bot', 'Narration stopped.');
    else addMsg('bot', fallback ? 'Narration finished with the available browser voice.' : `Narration finished · ${chunks.length} sections · ${botProfile.options[botProfile.selectedIndex].text}.`);
    statusText.textContent = fallback ? 'Narration used your browser voice' : assistantStatus;
    setAssistantState('idle', fallback ? 'Narration is complete. The browser voice was used for the remaining sections.' : 'Your narration is ready.');
    refreshAssistantStatus();
  }
  async function readSseResponse(response, onDelta, onMeta) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalPayload = null;
    while (true) {
      let quiet;
      const { value, done } = await Promise.race([
        reader.read(),
        new Promise((_, reject) => { quiet = setTimeout(reject, 14000, new Error('stream_stalled')); })
      ]).finally(() => clearTimeout(quiet));
      if (done) break;
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
      let sep;
      while ((sep = buffer.indexOf('\n\n')) !== -1) {
        const block = buffer.slice(0, sep);
        buffer = buffer.slice(sep + 2);
        let eventName = 'message';
        const dataLines = [];
        for (const line of block.split('\n')) {
          if (line.startsWith('event:')) eventName = line.slice(6).trim();
          else if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart());
        }
        if (!dataLines.length) continue;
        let payload;
        try { payload = JSON.parse(dataLines.join('\n')); } catch { continue; }
        if (eventName === 'meta' && onMeta) onMeta(payload);
        else if (eventName === 'delta' && payload?.text) onDelta(payload.text);
        else if (eventName === 'done') finalPayload = payload;
        else if (eventName === 'error') throw new Error(payload?.error || 'stream_error');
      }
    }
    if (!finalPayload) throw new Error('incomplete_stream');
    return finalPayload;
  }
  async function ask(text, key, fromVoice = false) {
    addMsg('me', text);
    savedChatTurns.push({ who: 'me', text });
    saveChatSession();
    stopVoiceOutput();
    const typing = showTyping();
    if (fromVoice) setVoiceReplies(true);
    const mode = botMode.value;
    if (mode === 'narrate') {
      setVoiceReplies(true);
      await narrateScript(text, typing);
      return;
    }
    setAssistantState('searching');
    statusText.textContent = assistantConfigured ? 'Thinking…' : 'Checking Razib’s portfolio…';
    const fallbackKey = key || route(text);
    if (assistantStatusFetched && !assistantConfigured) {
      await new Promise(resolve => setTimeout(resolve, motion() ? 90 : 0));
      typing.remove();
      const fallback = A[fallbackKey] || A.fallback;
      const fallbackText = typeof fallback.t === 'function' ? fallback.t() : fallback.t;
      assistantStatus = 'Built-in guide · English (UK)';
      statusText.textContent = assistantStatus;
      addMsg('bot', fallbackText, fallback.a || [], fallback.s || [], fallback.f || [], { liveSources: fallbackKey === 'time' ? ['dhaka-time'] : [] });
      savedChatTurns.push({ who: 'bot', text: fallbackText, actions: fallback.a || [], sources: fallback.s || [], followUps: fallback.f || [], liveSources: fallbackKey === 'time' ? ['dhaka-time'] : [] });
      saveChatSession();
      setAssistantState('idle', 'Answered from the built-in portfolio guide.');
      if (voiceReplies) speakBritish(fallbackText);
      return;
    }
    const ac = new AbortController();
    const connectTimer = setTimeout(() => ac.abort(new Error('timeout')), 16000);   // long enough for the server to move on to a backup key or model
    let bubble = null;
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ac.signal,
        body: JSON.stringify({
          question: text,
          mode,
          stream: true,
          profile: botProfile.value,
          voice: botVoice.value,
          speed: Number(botSpeed.value),
          history: conversationHistory.slice(-6)
        })
      });
      clearTimeout(connectTimer);
      if (!response.ok) throw new Error(String(response.status));
      let data;
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/event-stream') && response.body) {
        let streamedText = '';
        data = await readSseResponse(
          response,
          delta => {
            if (!bubble) {
              typing.remove();
              bubble = createBotStreamBubble();
              setAssistantState('processing', 'Writing your answer…');
            }
            streamedText += delta;
            bubble.update(streamedText);
          },
          meta => {
            const hasLive = Array.isArray(meta?.liveSources) && meta.liveSources.length > 0;
            if (hasLive || meta?.webSearch) setAssistantState('searching', 'Checking live updates and portfolio details…');
            else if (meta?.hasPortfolioSources) setAssistantState('processing', 'Preparing a grounded answer…');
          }
        );
        if (!bubble) {
          typing.remove();
          bubble = createBotStreamBubble();
        }
        bubble.finalize(data);
      } else {
        data = await response.json();
        typing.remove();
        addMsg('bot', data.answer || A.fallback.t, data.actions || [], data.sources || [], data.followUps || [], {
          ragMode: data.ragMode,
          liveSources: data.liveSources,
          model: data.model,
          cached: data.cached
        });
      }
      assistantConfigured = true;
      assistantRequestFailure = '';
      assistantStatus = '';
      const finalText = data.answer || A.fallback.t;
      if (mode === 'chat') {
        conversationHistory.push({ role: 'user', text }, { role: 'assistant', text: finalText });
        if (conversationHistory.length > 12) conversationHistory.splice(0, conversationHistory.length - 12);
        savedChatTurns.push({ who: 'bot', text: finalText, actions: data.actions || [], sources: data.sources || [], followUps: data.followUps || [], liveSources: data.liveSources || [] });
        saveChatSession();
      }
      if (mode === 'chat' && data.latencyMs) {
        statusText.textContent = `${data.latencyMs} ms · English (UK)`;
      }
      setAssistantState('idle', data.sources?.length ? 'Answer grounded in the portfolio details shown here.' : 'Your answer is ready.');
      refreshAssistantStatus();
      if (voiceReplies && data.answer) synthesize(data.answer, 'speech');
    } catch (error) {
      clearTimeout(connectTimer);
      typing.remove();
      // Remove any truncated partial stream bubble so we never leave duplicate half-replies.
      if (bubble && bubble.remove) bubble.remove();
      const unconfigured = error.message === '503' || error.message === '404' || !assistantConfigured;
      assistantRequestFailure = unconfigured ? '' : 'connection failed';
      assistantStatus = unconfigured ? 'Built-in guide · English (UK)' : 'Live answers are resting — built-in guide ready';
      statusText.textContent = assistantStatus;
      const fallback = A[fallbackKey] || A.fallback;
      const fallbackText = typeof fallback.t === 'function' ? fallback.t() : fallback.t;
      addMsg('bot', fallbackText, fallback.a || [], fallback.s || [], fallback.f || [], {
        liveSources: fallbackKey === 'time' ? ['dhaka-time'] : [],
        retryQuestion: unconfigured ? '' : text
      });
      savedChatTurns.push({ who: 'bot', text: fallbackText, actions: fallback.a || [], sources: fallback.s || [], followUps: fallback.f || [], liveSources: fallbackKey === 'time' ? ['dhaka-time'] : [] });
      saveChatSession();
      if (unconfigured) {
        assistantConfigured = false;
        setAssistantState('idle', 'Answered from the built-in portfolio guide.');
      } else {
        setAssistantState('error', 'The built-in guide answered below. You can retry anytime.');
      }
      refreshAssistantStatus();
      if (voiceReplies) speakBritish(fallbackText);
    }
  }
  const speechAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  if (speechAPI) {
    recognition = new speechAPI();
    recognition.lang = 'en-GB';
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
  }
  const micButton = $('#botMic');
  function setListening(listening, message) {
    fab.dataset.listening = String(listening);
    micButton.setAttribute('aria-pressed', String(listening));
    micButton.setAttribute('aria-label', listening ? 'Stop listening' : 'Speak your question');
    micButton.title = listening ? 'Stop listening' : 'Speak your question';
    statusRow.classList.toggle('is-listening', listening);
    statusText.textContent = message || assistantStatus;
    if (listening) setAssistantState('listening');
    else if (botPresence.dataset.state === 'listening') setAssistantState('idle');
  }
  if (recognition) {
    recognition.onstart = () => setListening(true, 'Listening · browser speech');
    recognition.onresult = event => {
      let interim = '';
      let finalText = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result[0]?.transcript?.trim();
        if (result.isFinal) finalText += `${transcript} `;
        else interim += `${transcript} `;
      }
      if (interim.trim()) {
        bInput.value = `${finalText}${interim}`.trim();
        statusText.textContent = `Hearing: ${interim.trim().slice(0, 48)}${interim.trim().length > 48 ? '…' : ''}`;
      }
      if (finalText.trim()) {
        bInput.value = finalText.trim();
        ask(finalText.trim(), null, true);
      }
    };
    recognition.onerror = event => {
      const blocked = event.error === 'not-allowed';
      setListening(false, blocked ? 'Microphone access was blocked' : 'Voice input stopped');
      if (blocked) setAssistantState('error', 'Allow microphone access in your browser, then try again.');
    };
    recognition.onend = () => { if (botPresence.dataset.state === 'listening') setListening(false); };
  } else {
    micButton.title = 'Voice input is not supported in this browser';
  }

  let liveSocket = null;
  let liveStream = null;
  let liveContext = null;
  let liveSource = null;
  let liveProcessor = null;
  let liveSilence = null;
  let liveFinal = '';
  let liveInterim = '';
  let liveFinishing = false;
  let liveConnecting = false;
  let liveFinishTimer = 0;
  let liveSetupTimer = 0;
  function pcmChunk(floatSamples, sampleRate) {
    const ratio = sampleRate / 16000;
    const output = new Int16Array(Math.floor(floatSamples.length / ratio));
    for (let index = 0; index < output.length; index += 1) {
      const start = Math.floor(index * ratio);
      const end = Math.min(floatSamples.length, Math.floor((index + 1) * ratio));
      let sum = 0;
      for (let sample = start; sample < end; sample += 1) sum += floatSamples[sample];
      const value = Math.max(-1, Math.min(1, sum / Math.max(1, end - start)));
      output[index] = value < 0 ? value * 0x8000 : value * 0x7fff;
    }
    const bytes = new Uint8Array(output.buffer);
    let binary = '';
    for (let index = 0; index < bytes.length; index += 8192) {
      binary += String.fromCharCode(...bytes.subarray(index, index + 8192));
    }
    return btoa(binary);
  }
  function stopLiveCapture() {
    if (liveProcessor) { liveProcessor.onaudioprocess = null; liveProcessor.disconnect(); liveProcessor = null; }
    if (liveSource) { liveSource.disconnect(); liveSource = null; }
    if (liveSilence) { liveSilence.disconnect(); liveSilence = null; }
    if (liveStream) { liveStream.getTracks().forEach(track => track.stop()); liveStream = null; }
    if (liveContext) { liveContext.close().catch(() => {}); liveContext = null; }
    botPresence.style.setProperty('--voice-level', '0');
  }
  function finishLiveTurn() {
    if (liveFinishTimer) clearTimeout(liveFinishTimer);
    liveFinishTimer = 0;
    const transcript = `${liveFinal} ${liveInterim}`.trim();
    const socket = liveSocket;
    liveSocket = null;
    if (socket) {
      socket.onmessage = null;
      socket.onerror = null;
      socket.onclose = null;
      try { socket.close(); } catch {}
    }
    liveFinishing = false;
    stopLiveCapture();
    setListening(false, transcript ? 'Transcript ready' : assistantStatus);
    if (transcript) {
      bInput.value = '';
      ask(transcript, null, true);
    } else setAssistantState('idle', 'I didn’t catch that. Tap the microphone and try again.');
  }
  async function startGeminiLive() {
    if (!assistantConfigured || !navigator.mediaDevices?.getUserMedia || !window.WebSocket || !window.AudioContext) return false;
    liveFinal = '';
    liveInterim = '';
    liveFinishing = false;
    setAssistantState('processing', 'Opening a secure microphone connection.');
    statusText.textContent = 'Connecting your microphone…';
    try {
      liveStream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      const tokenResponse = await fetch('/api/live-token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!tokenResponse.ok) throw new Error('live_token_unavailable');
      const tokenData = await tokenResponse.json();
      liveSocket = new WebSocket(`wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(tokenData.token)}`);
      liveSocket.binaryType = 'arraybuffer';   // Google sends its messages as binary, not text
      await new Promise((resolve, reject) => {
        let settled = false;
        const settle = error => {
          if (settled) return;
          settled = true;
          clearTimeout(liveSetupTimer);
          liveSetupTimer = 0;
          error ? reject(error) : resolve();
        };
        liveSetupTimer = setTimeout(() => settle(new Error('live_setup_timeout')), 9000);
        liveSocket.onopen = () => liveSocket.send(JSON.stringify({ setup: {
          model: tokenData.model,
          generationConfig: { responseModalities: ['TEXT'] },
          inputAudioTranscription: { languageCodes: ['en-GB', 'bn-BD'] }
        }}));
        liveSocket.onerror = () => settle(new Error('live_socket_error'));
        liveSocket.onclose = () => {
          if (!liveFinishing) {
            if (!settled) settle(new Error('live_socket_closed'));
            else finishLiveTurn();
          }
        };
        liveSocket.onmessage = event => {
          let message;
          try { message = JSON.parse(typeof event.data === 'string' ? event.data : new TextDecoder().decode(event.data)); } catch { return; }
          if (message.setupComplete) {
            try {
              liveContext = new AudioContext();
              liveContext.resume().catch(() => {});
              liveSource = liveContext.createMediaStreamSource(liveStream);
              liveProcessor = liveContext.createScriptProcessor(4096, 1, 1);
              liveSilence = liveContext.createGain();
              liveSilence.gain.value = 0;
              liveProcessor.onaudioprocess = audioEvent => {
                if (liveSocket?.readyState !== WebSocket.OPEN || liveFinishing) return;
                const samples = audioEvent.inputBuffer.getChannelData(0);
                let energy = 0;
                for (let index = 0; index < samples.length; index += 8) energy += samples[index] * samples[index];
                const level = Math.min(1, Math.sqrt(energy / Math.max(1, Math.ceil(samples.length / 8))) * 3.2);
                botPresence.style.setProperty('--voice-level', level.toFixed(3));
                const data = pcmChunk(samples, liveContext.sampleRate);
                liveSocket.send(JSON.stringify({ realtimeInput: { audio: { data, mimeType: 'audio/pcm;rate=16000' } } }));
              };
              liveSource.connect(liveProcessor);
              liveProcessor.connect(liveSilence);
              liveSilence.connect(liveContext.destination);
              setListening(true, 'Listening · English or বাংলা');
              settle();
            } catch (error) { settle(error); }
            return;
          }
          const content = message.serverContent;
          if (!content) return;
          const interim = content.interimInputTranscription?.text;
          const finalText = content.inputTranscription?.text;
          if (typeof interim === 'string') {
            liveInterim = interim;
            bInput.value = `${liveFinal} ${liveInterim}`.trim();
            statusText.textContent = `Listening · ${bInput.value.slice(-56)}`;
          }
          if (typeof finalText === 'string' && finalText.trim()) {
            liveFinal = `${liveFinal} ${finalText}`.trim();
            liveInterim = '';
            bInput.value = liveFinal;
            statusText.textContent = 'Transcribing…';
          }
          if (content.turnComplete && liveFinishing) finishLiveTurn();
        };
      });
      return true;
    } catch (error) {
      if (liveSetupTimer) clearTimeout(liveSetupTimer);
      liveSetupTimer = 0;
      if (liveSocket) {
        liveSocket.onmessage = null;
        liveSocket.onerror = null;
        liveSocket.onclose = null;
        try { liveSocket.close(); } catch {}
        liveSocket = null;
      }
      stopLiveCapture();
      statusText.textContent = 'Trying browser speech';
      setAssistantState('error', 'Live listening is unavailable. Trying your browser’s speech recognition.');
      return false;
    }
  }
  function stopGeminiLive() {
    if (!liveSocket) return false;
    liveFinishing = true;
    setListening(false, 'Finishing transcript…');
    stopLiveCapture();
    if (liveSocket.readyState === WebSocket.OPEN) {
      try { liveSocket.send(JSON.stringify({ realtimeInput: { audioStreamEnd: true } })); } catch {}
    }
    liveFinishTimer = setTimeout(finishLiveTurn, 1400);
    return true;
  }

  let botPosition = null;
  const placeFab = (x, y, save = false) => {
    const pad = 10;
    const w = fab.offsetWidth || 72, h = fab.offsetHeight || 72;
    const left = Math.max(pad, Math.min(innerWidth - w - pad, x));
    const top = Math.max(pad, Math.min(innerHeight - h - pad, y));
    fab.style.left = left + 'px'; fab.style.top = top + 'px';
    fab.style.right = 'auto'; fab.style.bottom = 'auto';
    fab.classList.toggle('is-left', left + w / 2 < innerWidth / 2);
    botPosition = { x: left, y: top };
    if (save) {
      try { localStorage.setItem('rm-assistant-position', JSON.stringify(botPosition)); } catch {}
    }
  };
  const resetFabPosition = () => {
    fab.style.removeProperty('left'); fab.style.removeProperty('top');
    fab.style.removeProperty('right'); fab.style.removeProperty('bottom');
    fab.classList.remove('is-left');
    botPosition = null;
    try { localStorage.removeItem('rm-assistant-position'); } catch {}
    positionPanel();
    if (typeof toast === 'function') toast('Qubiq moved back to corner');
  };
  let peekTimer = null, peekObserver = null;
  const hideFabPeek = () => {
    clearTimeout(peekTimer); peekTimer = null;
    fab.classList.remove('show-peek');
  };
  const showFabPeekOnce = () => {
    let seen = false;
    try { seen = sessionStorage.getItem('rm-qubiq-peeked') === '1'; } catch {}
    if (seen || !panel.hidden || fab.classList.contains('is-away') || fab.classList.contains('is-tucked')) return false;
    try { sessionStorage.setItem('rm-qubiq-peeked', '1'); } catch {}
    fab.classList.add('show-peek');
    peekTimer = setTimeout(hideFabPeek, 5200);
    if (peekObserver) { peekObserver.disconnect(); peekObserver = null; }
    return true;
  };
  const scheduleFabPeek = () => {
    setTimeout(() => {
      if (showFabPeekOnce()) return;
      let seen = false;
      try { seen = sessionStorage.getItem('rm-qubiq-peeked') === '1'; } catch {}
      if (seen || !panel.hidden) return;
      peekObserver = new MutationObserver(() => { showFabPeekOnce(); });
      peekObserver.observe(fab, { attributes: true, attributeFilter: ['class'] });
    }, 1200);
  };
  if (document.documentElement.classList.contains('intro')) {
    window.addEventListener('intro:open', scheduleFabPeek, { once: true });
  } else {
    scheduleFabPeek();
  }
  try {
    const saved = JSON.parse(localStorage.getItem('rm-assistant-position') || 'null');
    if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y)) placeFab(saved.x, saved.y);
  } catch {}
  function positionPanel() {
    if (panel.hidden) return;
    panel.style.removeProperty('left');
    panel.style.removeProperty('top');
    panel.style.removeProperty('right');
    panel.style.removeProperty('bottom');
    panel.style.removeProperty('transform-origin');
  }
  let drag = null, didDrag = false, swallowClick = false;
  fab.addEventListener('pointerdown', event => {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const rect = fab.getBoundingClientRect();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
    didDrag = false;
    fab.setPointerCapture(event.pointerId);
  });
  fab.addEventListener('pointermove', event => {
    const rect = fab.getBoundingClientRect();
    const px = (event.clientX - rect.left - rect.width / 2) / (rect.width / 2);
    const py = (event.clientY - rect.top - rect.height / 2) / (rect.height / 2);
    fab.style.setProperty('--orb-x', (px * 4).toFixed(1) + 'px');
    fab.style.setProperty('--orb-y', (py * 4).toFixed(1) + 'px');
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!didDrag && Math.hypot(dx, dy) < 6) return;
    didDrag = true;
    hideFabPeek();
    fab.classList.add('is-dragging');
    placeFab(drag.left + dx, drag.top + dy);
    positionPanel();
  });
  fab.addEventListener('pointerup', event => {
    if (!drag || drag.id !== event.pointerId) return;
    fab.classList.remove('is-dragging');
    if (didDrag) {
      placeFab(botPosition.x, botPosition.y, true);
      swallowClick = true;
      setTimeout(() => { swallowClick = false; }, 0);
    }
    drag = null;
  });
  fab.addEventListener('pointercancel', () => { drag = null; fab.classList.remove('is-dragging'); });
  fab.addEventListener('pointerleave', () => { fab.style.setProperty('--orb-x', '0px'); fab.style.setProperty('--orb-y', '0px'); });
  fab.addEventListener('keydown', event => {
    if (!event.altKey || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const rect = fab.getBoundingClientRect(), step = event.shiftKey ? 48 : 20;
    const x = rect.left + (event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0);
    const y = rect.top + (event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0);
    placeFab(x, y, true);
    positionPanel();
  });
  window.addEventListener('resize', () => {
    if (botPosition) placeFab(botPosition.x, botPosition.y, true);
    positionPanel();
  });
  let greeted = false;
  let botClosing = false;
  function syncInputHeight() {
    bInput.style.height = 'auto';
    bInput.style.height = Math.min(bInput.scrollHeight, 140) + 'px';
    const formEl = $('#botForm');
    if (formEl) formEl.classList.toggle('has-text', bInput.value.trim().length > 0);
  }
  function openBot() {
    if (!assistantStatusFetched) refreshAssistantStatus();
    botClosing = false;
    const shell = $('.bot-shell', panel);
    if (rm) rm.openBotModal(panel, shell);
    else panel.hidden = false;
    panel.classList.remove('is-expanded');
    $('#botExpand').setAttribute('aria-pressed', 'false');
    $('#botExpand').setAttribute('aria-label', 'Expand assistant');
    $('#botExpand').title = 'Expand assistant';
    positionPanel();
    document.body.classList.add('assistant-open');
    setAssistantState('idle');
    syncInputHeight();
    fab.setAttribute('aria-expanded', 'true');
    fab.setAttribute('aria-label', 'Close Qubiq');
    if (!greeted) {
      greeted = true;
      if (!loadChatSession()) setTimeout(() => addMsg('bot', A.intro.t, A.intro.a, [], A.intro.f, { isIntro: true }), motion() ? 70 : 0);
    }
    requestAnimationFrame(() => {
      if (finePointer) bInput.focus({ preventScroll: true });
      else $('#botTitle').focus({ preventScroll: true });
    });
  }
  function closeBot(returnFocus = true) {
    if (panel.hidden || botClosing) return;
    botClosing = true;
    if (recognition && fab.dataset.listening === 'true') recognition.stop();
    stopVoiceOutput();
    const shell = $('.bot-shell', panel);
    const finalize = () => {
      botClosing = false;
      panel.hidden = true;
      panel.classList.remove('is-expanded');
      document.body.classList.remove('assistant-open');
      fab.setAttribute('aria-expanded', 'false');
      fab.setAttribute('aria-label', 'Open Qubiq');
      if (returnFocus) fab.focus();
    };
    if (rm) rm.closeBotModal(panel, shell, finalize);
    else finalize();
  }
  let clickOpenTimer = null;
  fab.addEventListener('click', event => {
    if (swallowClick) { event.preventDefault(); return; }
    hideFabPeek();
    if (!panel.hidden && !botClosing) { closeBot(); return; }
    if (!botPosition) { openBot(); return; }
    clearTimeout(clickOpenTimer);
    clickOpenTimer = setTimeout(() => { clickOpenTimer = null; openBot(); }, 210);
  });
  fab.addEventListener('dblclick', event => {
    if (!botPosition) return;
    event.preventDefault();
    clearTimeout(clickOpenTimer); clickOpenTimer = null;
    hideFabPeek();
    resetFabPosition();
  });
  panel.addEventListener('click', event => { if (event.target === panel) closeBot(); });
  voiceToggle.addEventListener('click', () => setVoiceReplies(!voiceReplies));
  $('#botExpand').addEventListener('click', event => {
    const btn = event.currentTarget;
    const shell = $('.bot-shell', panel);
    const applyExpand = () => {
      const expanded = panel.classList.toggle('is-expanded');
      btn.setAttribute('aria-pressed', String(expanded));
      btn.setAttribute('aria-label', expanded ? 'Restore assistant size' : 'Expand assistant');
      btn.title = expanded ? 'Restore assistant size' : 'Expand assistant';
    };
    if (rm) rm.flipBotExpand(shell, applyExpand);
    else applyExpand();
  });
  botPause.addEventListener('click', () => {
    voicePaused = !voicePaused;
    if (assistantAudio) {
      if (voicePaused) assistantAudio.pause();
      else assistantAudio.play().catch(() => {});
    } else if ('speechSynthesis' in window) {
      if (voicePaused) window.speechSynthesis.pause();
      else window.speechSynthesis.resume();
    }
    syncPauseControl();
    statusText.textContent = voicePaused ? 'Voice paused · press play to continue' : 'Voice resumed';
  });
  micButton.addEventListener('click', async () => {
    if (liveSocket) { stopGeminiLive(); return; }
    if (liveConnecting) return;
    if (fab.dataset.listening === 'true' && recognition) { recognition.stop(); return; }
    if (assistantConfigured && navigator.mediaDevices?.getUserMedia && window.WebSocket && window.AudioContext) {
      liveConnecting = true;
      micButton.disabled = true;
      const started = await startGeminiLive();
      liveConnecting = false;
      micButton.disabled = false;
      if (started) return;
    }
    if (!recognition) {
      statusText.textContent = 'Voice input is unavailable in this browser. Type your question instead.';
      setAssistantState('error', 'Your browser does not offer speech recognition here. You can still type.');
      return;
    }
    try { recognition.start(); }
    catch { setListening(false, 'Voice input is already active'); }
  });
  $('#botClose').addEventListener('click', () => closeBot());
  const botClear = $('#botClear');
  if (botClear) botClear.addEventListener('click', () => {
    stopVoiceOutput();
    conversationHistory.length = 0;
    savedChatTurns = [];
    try { sessionStorage.removeItem(CHAT_STORE_KEY); } catch {}
    log.replaceChildren();
    addMsg('bot', A.intro.t, A.intro.a, [], A.intro.f, { isIntro: true });
    setAssistantState('idle', 'Started a fresh conversation.');
    if (finePointer) bInput.focus({ preventScroll: true });
  });
  $$('[data-open-bot]').forEach(b => b.addEventListener('click', openBot));
  $$('#botChips button').forEach(b => b.addEventListener('click', () => ask(b.textContent.trim(), b.dataset.k)));
  $('#botForm').addEventListener('submit', e => {
    e.preventDefault();
    const q = bInput.value.trim();
    if (!q) return;
    bInput.value = '';
    syncInputHeight();
    ask(q);
  });
  bInput.addEventListener('input', syncInputHeight);
  bInput.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      $('#botForm').requestSubmit();
    }
  });
  document.addEventListener('keydown', e => {
    if (!panel.hidden && e.key === 'Escape') closeBot();
    if (!panel.hidden && e.key === 'Tab') {
      const focusable = [...panel.querySelectorAll('button:not([disabled]):not([hidden]),a[href],select:not([disabled]),textarea:not([disabled]),input:not([disabled]),summary')]
        .filter(el => el.getClientRects().length);
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    }
    if (e.key !== 'Escape') return;
    if (nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });

  /* ---------- chat button steps aside while it would cover the hero's follow links ---------- */
  const rail = $('.follow-rail');
  function fabClear() {
    const hit = fabHit();
    if (hit !== null) fab.classList.toggle('is-away', hit);
  }
  function fabHit() {
    if (botPosition) return false;
    if (!rail) return null;
    if (!panel.hidden) return false;
    // Measured from the button's center, which its hide animation (a scale) doesn't move.
    const f = fab.getBoundingClientRect();
    const cx = (f.left + f.right) / 2, cy = (f.top + f.bottom) / 2, half = f.width / 2 + 12;
    const r = rail.getBoundingClientRect();
    return r.right > cx - half && r.left < cx + half && r.bottom > cy - half && r.top < cy + half;
  }

  /* ---------- back to top + scroll-driven updates ---------- */
  const toTop = $('#toTop');
  toTop.addEventListener('click', () => goTo('hero', false));

  /* ---------- smooth travel between sections ---------- */
  // Wheel and trackpad stay 100% native on the browser compositor; clicks glide smoothly with creamy onset & cushion stop.
  const ease = t => {
    const c = Math.cos(t * Math.PI * 0.5);
    return 1 - Math.pow(Math.max(0, c), 3.2);
  };
  const jumpTo = y => scrollTo({ top: y, behavior: 'instant' });
  let travel = null;
  let pinY = null;
  function endTravel() {
    if (!travel) return;
    cancelAnimationFrame(travel.raf);
    cancelAnimationFrame(travel.raf2);
    clearTimeout(travel.timer);
    root.classList.remove('travel-out', 'travel-in-from', 'travel-in');
    travel = null;
  }
  ['wheel', 'touchstart', 'mousedown'].forEach(t => addEventListener(t, () => { if (travel) { endTravel(); frame(); } }, { passive: true }));
  addEventListener('keydown', e => {
    if (travel && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) { endTravel(); frame(); }
  });
  function targetY(el) {
    if (el.id === 'hero') return 0;
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    return Math.max(0, Math.min(max, Math.round(el.getBoundingClientRect().top + scrollY - margin)));
  }
  function arrive(el, focus) {
    pinY = scrollY;
    frame();
    if (rm && rm.revealTarget) rm.revealTarget(el);
    const head = el.querySelector('.sec-head');
    if (head && motion()) {
      head.classList.remove('arrive');
      requestAnimationFrame(() => head.classList.add('arrive'));
      const eye = head.querySelector('.eyebrow');
      if (eye && rm && rm.Motion) rm.Motion.animate(eye, { scale: [1, 1.07, 1] }, rm.SPRINGS.snappy);
    }
    if (focus) {
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
      el.focus({ preventScroll: true });
    }
  }
  function scrollSmoothTo(targetTop, onDone, opts = {}) {
    endTravel();
    const max = document.documentElement.scrollHeight - innerHeight;
    const y = Math.max(0, Math.min(max, Math.round(targetTop)));
    const from = scrollY;
    const dist = y - from;
    if (!motion() || Math.abs(dist) < 2) { jumpTo(y); if (onDone) onDone(); return; }
    const dur = Math.min(opts.max || 360, Math.max(opts.min || 180, (opts.base || 150) + Math.abs(dist) * (opts.rate || 0.11)));
    const t0 = performance.now();
    travel = { raf: 0, raf2: 0, timer: 0 };
    const step = now => {
      const p = Math.min(1, (now - t0) / dur);
      jumpTo(from + dist * ease(p));
      if (p < 1) { travel.raf = requestAnimationFrame(step); return; }
      travel = null;
      if (onDone) onDone();
    };
    travel.raf = requestAnimationFrame(step);
  }
  function goTo(id, push = true, focus = false) {
    const el = document.getElementById(id);
    if (!el) return;
    if (id === 'skills') warmSkillsSection();
    endTravel();
    if (push && location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    if (spySections.some(s => s.id === id)) setActive(id);
    const from = scrollY;
    const y = targetY(el);
    const dist = y - from;
    if (!motion() || Math.abs(dist) < 2) { jumpTo(y); arrive(el, focus); return; }
    if (Math.abs(dist) > innerHeight * 3.4) {
      const down = dist > 0;
      root.style.setProperty('--tv-out', down ? '-14px' : '14px');
      root.style.setProperty('--tv-in', down ? '22px' : '-22px');
      travel = { raf: 0, raf2: 0, timer: 0 };
      root.classList.add('travel-out');
      travel.timer = setTimeout(() => {
        jumpTo(targetY(el));
        if (rm && rm.revealTarget) rm.revealTarget(el);
        if (rm && rm.ScrollTrigger) rm.ScrollTrigger.update();
        root.classList.replace('travel-out', 'travel-in-from');
        travel.raf2 = requestAnimationFrame(() => {
          if (!travel) return;
          root.classList.replace('travel-in-from', 'travel-in');
          travel.timer = setTimeout(() => { endTravel(); arrive(el, focus); }, 200);
        });
      }, 75);
      return;
    }
    scrollSmoothTo(y, () => arrive(el, focus), { min: 180, max: 360, base: 150, rate: 0.11 });
  }
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = decodeURIComponent(a.hash.slice(1));
    if (!id || !document.getElementById(id)) return;
    e.preventDefault();
    // e.detail is 0 for keyboard activation: move focus with the reader, like a normal link jump
    goTo(id, true, e.detail === 0);
  });
  addEventListener('hashchange', () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id && document.getElementById(id)) goTo(id, false, false);
  });
  let ticking = false;
  const progress = document.createElement('div');
  progress.className = 'progress';
  progress.setAttribute('aria-hidden', 'true');
  progress.innerHTML = '<i></i><b></b>';   // the line and the drop of light at its tip
  document.body.appendChild(progress);
  const toTopPct = toTop ? toTop.querySelector('.to-top-pct') : null;
  let lastTopPct = -1;
  const orbs = $$('.orb');
  let lastY = scrollY, tuckTimer = 0;
  let wasScrolled = null, wasShownTop = null, wasFabAway = null;
  const tuck = on => [fab, toTop].forEach(b => b && b.classList.toggle('is-tucked', on));
  function frame() {
    ticking = false;
    // Read everything first, then write, so the browser lays the page out once per frame
    const y = scrollY;
    const gsapOwns = Boolean(rm && rm.scrollOwnsChrome);
    const maxY = gsapOwns ? 0 : (document.documentElement.scrollHeight - innerHeight);
    // While travelling, or resting where a link took us, keep the clicked section highlighted
    const follow = !travel && !(pinY !== null && Math.abs(y - pinY) < 3);
    const id = follow ? spyId() : null;
    const tlState = gsapOwns ? null : readTimeline();
    const hit = (rail && y < innerHeight * 1.4) ? fabHit() : (rail ? false : null);
    if (!gsapOwns) {
      const sp = maxY > 0 ? Math.min(1, y / maxY) : 0;
      progress.style.transform = 'translateX(' + ((sp - 1) * 100).toFixed(2) + '%)';
      if (toTop) toTop.style.setProperty('--scroll-p', sp.toFixed(4));
      if (toTopPct) {
        const pct = Math.round(sp * 100);
        if (pct !== lastTopPct) { lastTopPct = pct; toTopPct.textContent = pct + '%'; }
      }
      // background glows drift at different speeds for a little depth
      if (finePointer && motion()) orbs.forEach((o, i) => { o.style.transform = 'translate3d(0,' + (-y * (0.04 + i * 0.03)).toFixed(1) + 'px,0)'; });
      drawTimeline(tlState);
      updStack(y);
    }
    const isScrolled = y > 40;
    if (isScrolled !== wasScrolled) { wasScrolled = isScrolled; nav.classList.toggle('scrolled', isScrolled); }
    const showTop = y > 400;
    if (showTop !== wasShownTop) {
      wasShownTop = showTop;
      toTop.classList.toggle('show', showTop);
      document.body.classList.toggle('has-top', showTop);
    }
    if (hit !== null && hit !== wasFabAway) { wasFabAway = hit; fab.classList.toggle('is-away', hit); }
    if (follow) { pinY = null; setActive(id); }
    if (touchUI.matches && panel.hidden) {
      if (y > lastY + 6 && y > 320) tuck(true);
      else if (y < lastY - 6) tuck(false);
      clearTimeout(tuckTimer);
      tuckTimer = setTimeout(() => tuck(false), 900);
    }
    lastY = y;
  }
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }, { passive: true });
  const scheduleScrollRefresh = debounce(() => {
    measureSpy();
    if (rm) rm.refreshScroll();
  }, 90);
  let lastW = innerWidth;
  let lastH = innerHeight;
  addEventListener('resize', debounce(() => {
    moveInd();
    const wChanged = innerWidth !== lastW;
    if (wChanged) { lastW = innerWidth; applyLoops(); }
    if (!rm || !rm.scrollOwnsChrome) updTimeline();
    // On phones the address bar sliding in and out only changes the height; re-pinning the cards for that makes them jump
    if (wChanged || (finePointer && innerHeight !== lastH)) sizeStack();
    lastH = innerHeight;
    fabClear();
    measureSpy();
    if (rm) rm.refreshScroll();
  }, 180));
  const bootMainMotion = () => {
    if (!rm) return;
    rm.initMainMotion({
      onSkillStack: syncSkillUi,
      afterInit: () => {
        initTiltAndGlow();
      }
    });
  };
  /* ---------- arriving with a #section link (e.g. "Back to Achievements") ---------- */
  // Jump before ScrollTrigger boots so in-view cards settle immediately without a mid-load jump.
  const hashTarget = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (hashTarget) {
    if (hashTarget.id === 'skills') warmSkillsSection();
    let userMoved = false;
    const stop = () => { userMoved = true; };
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(t => addEventListener(t, stop, { once: true, passive: true }));
    const jump = () => {
      if (userMoved) return;
      hashTarget.scrollIntoView({ behavior: 'instant', block: 'start' });
      if (rm && rm.revealTarget) rm.revealTarget(hashTarget);
    };
    jump();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { jump(); scheduleScrollRefresh(); });
    if (document.readyState === 'complete') setTimeout(jump, 40);
    else addEventListener('load', () => setTimeout(() => { jump(); scheduleScrollRefresh(); }, 40), { once: true });
  }
  const bootLayout = () => {
    applyLoops();
    sizeStack();
    measureSpy();
  };
  frame();
  moveInd();
  bootMainMotion();
  if (hashTarget || scrollY > 40) bootLayout();
  else requestAnimationFrame(bootLayout);
  addEventListener('rm:motion-restore', bootMainMotion);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { moveInd(); applyLoops(); sizeStack(); fabClear(); scheduleScrollRefresh(); });
  addEventListener('load', () => { sizeStack(); scheduleScrollRefresh(); }, { once: true });

  /* ---------- 0toai-inspired showcase, card depth & stack flow (#2, #3, #5) ---------- */
  // #2 Project Showcase Modal + dynamic #projects ambient glow shift + #3 cursor sheen
  const HIGHLIGHTS = [
    ['Bangla voice agent (16699 flow) turns calls into tracked case IDs', 'Separate portals for officers, panel lawyers and mediators', '2nd Runner-up (Top 10 of 194 teams), Legal-Tech Hackathon 2026'],
    ['25 seasons of NASA Earth observations for crop-rotation plans', 'Compares soil health, water use, income and weather risk', 'Separate farmer and agriculture officer views in BN + EN'],
    ['12 everyday tools: study, work, budgets, health, farming & safety', 'No sign-up — personal data stays local on the device', 'Top 20 finalist of 400+ participants, YUNet AIgnite 2026'],
    ['Answers order questions in Bangla & English from live data', 'Shows the exact help-doc and database sources behind replies', 'Built cleanly with Python and PostgreSQL'],
    ['WHO AWaRe antibiotic checks and NEWS2 patient scoring', 'OR-Tools CP-SAT matches ICU beds & blood with race-proof locks', 'Offline-first bilingual clinical decision-support PWA'],
    ['4-layer runtime audits in Playwright & axe-core (zero overlays)', 'Solves brand contrast in OKLCH space with minimal hue drift', 'Shadow Chromium re-audit + SHA-256 PDF & EARL JSON-LD proof'],
    ['Optional-identity reporting with client-side AES-256-GCM encryption', 'Bangla & Banglish Threat Shield for SMS/phishing checks', 'Cryptographic audit ledger, two-person approval & Esc quick-exit'],
    ['8 connected panels: farmer, buyer, seller, storage, truck, bank, officer & admin', '25 seasons of NASA POWER weather + formula-verified AI explanations', 'Offline-capable PWA built for CloudCamp Congress 2026'],
    ['SOW-RAG Scope Guard cites verbatim clauses & drafts change orders', 'Deterministic policy gate + dual-rail escrow (Stripe & BD $0 buyer fee)', 'Minor-unit ledger estimates & Bangladesh Bank 50% ERQ SHA-256 proofs']
  ];
  const projSection = $('#projects');
  const featuredCards = $$('#projRow1 .proj-card');
  const pjModal = $('#pjModal');
  const pjShell = $('#pjShell');
  const pjMedia = $('#pjMedia');
  const pjChip = $('#pjChip');
  const pjNum = $('#pjNum');
  const pjMeta = $('#pjMeta');
  const pjDomain = $('#pjDomain');
  const pjSubdomain = $('#pjSubdomain');
  const pjFocus = $('#pjFocus');
  const pjCategory = $('#pjCategory');
  const pjTitle = $('#pjTitle');
  const pjDesc = $('#pjDesc');
  const pjHighlights = $('#pjHighlights');
  const pjTags = $('#pjTags');
  const pjLive = $('#pjLive');
  const pjLiveLbl = $('#pjLiveLbl');
  const pjRepo = $('#pjRepo');
  const pjClose = $('#pjClose');
  const pjEdgePrev = $('#pjEdgePrev');
  const pjEdgeNext = $('#pjEdgeNext');
  const pjDots = $('#pjDots');
  const pjProgressFill = $('#pjProgressFill');
  let activeProjIdx = 0;
  let lastProjTrigger = null;
  let pjCloseTimer = 0;
  let pjWheelLockUntil = 0;
  const pjDialogCard = pjModal ? pjModal.querySelector('.pj-modal') : null;
  const pjDotBtns = [];

  if (pjDots && featuredCards.length) {
    pjDots.textContent = '';
    featuredCards.forEach((card, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pj-dot';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', 'false');
      const title = card.querySelector('h3')?.textContent.trim() || `Project ${i + 1}`;
      b.setAttribute('aria-label', `Go to project ${String(i + 1).padStart(2, '0')}: ${title}`);
      b.title = `${String(i + 1).padStart(2, '0')} · ${title}`;
      b.addEventListener('click', () => {
        if (i === activeProjIdx) return;
        stepProjModal(i, i > activeProjIdx ? 1 : -1);
      });
      pjDots.appendChild(b);
      pjDotBtns.push(b);
    });
  }

  function preloadProjImage(idx) {
    const wrapped = (idx + featuredCards.length) % featuredCards.length;
    const imgEl = featuredCards[wrapped]?.querySelector('.th-shot img');
    const src = imgEl?.src || imgEl?.currentSrc;
    if (!src) return;
    const pre = new Image();
    pre.src = src;
  }

  function stepProjModal(targetIdx, dir = 0) {
    if (!pjShell || !featuredCards.length) return;
    const nextIdx = (targetIdx + featuredCards.length) % featuredCards.length;
    if (!dir || !motion() || !pjShell.animate) {
      renderProjModal(nextIdx);
      return;
    }
    pjShell.style.transform = '';
    pjShell.style.opacity = '';
    renderProjModal(nextIdx);
    if (pjDialogCard) pjDialogCard.scrollTop = 0;
    pjShell.animate(
      [
        { transform: `translate3d(${dir * 42}px,0,0) scale(.985)`, opacity: 0.35 },
        { transform: 'translate3d(0,0,0) scale(1)', opacity: 1 }
      ],
      { duration: 300, easing: 'cubic-bezier(.18,.84,.24,1)' }
    );
  }

  function applyProjGlow(idx) {
    const card = featuredCards[idx];
    if (!projSection || !card) return;
    const cs = getComputedStyle(card);
    const t1 = cs.getPropertyValue('--tint').trim() || 'var(--a2)';
    const t2 = cs.getPropertyValue('--tint2').trim() || 'var(--rose)';
    projSection.style.setProperty('--proj-accent', t1);
    projSection.style.setProperty('--proj-accent2', t2);
    featuredCards.forEach((c, i) => c.classList.toggle('is-selected', i === idx));
  }

  function renderProjModal(idx) {
    const card = featuredCards[idx];
    if (!card || !pjModal) return;
    activeProjIdx = (idx + featuredCards.length) % featuredCards.length;
    const active = featuredCards[activeProjIdx];
    const cs = getComputedStyle(active);
    const t1 = cs.getPropertyValue('--tint').trim() || 'var(--a2)';
    const t2 = cs.getPropertyValue('--tint2').trim() || 'var(--rose)';
    applyProjGlow(activeProjIdx);
    pjShell.style.setProperty('--pj-c', t1);
    pjShell.style.setProperty('--pj-c2', t2);

    const numTxt = active.querySelector('.pc-num')?.textContent.trim() || String(activeProjIdx + 1).padStart(2, '0');
    pjNum.textContent = `${numTxt} / ${String(featuredCards.length).padStart(2, '0')}`;
    pjMeta.textContent = active.querySelector('.pc-meta')?.textContent.trim() || '';
    if (pjDomain) {
      const domKey = active.dataset.domain || 'all';
      const domLbl = active.dataset.domainLabel || 'Featured';
      pjDomain.textContent = domLbl;
      pjDomain.dataset.domain = domKey;
      pjDomain.title = `Show ${domLbl} projects`;
      pjDomain.setAttribute('aria-label', `Filter projects by ${domLbl}`);
    }
    if (pjSubdomain) pjSubdomain.textContent = active.dataset.subdomain || '';
    if (pjFocus) pjFocus.textContent = active.dataset.focus || '';
    if (pjCategory) pjCategory.textContent = active.dataset.category || '';
    pjTitle.textContent = active.querySelector('h3')?.textContent.trim() || '';
    pjDesc.textContent = active.querySelector('.pc-desc')?.textContent.trim() || '';
    pjChip.textContent = active.querySelector('.map-chip, .th-label')?.textContent.trim() || 'Featured build';

    pjMedia.textContent = '';
    const img = active.querySelector('.th-shot img');
    const kotha = active.querySelector('.kotha-chat');
    if (img) {
      const pic = document.createElement('img');
      pic.src = img.src || img.currentSrc;
      pic.alt = img.alt || pjTitle.textContent;
      pic.decoding = 'async';
      pjMedia.appendChild(pic);
    } else if (kotha) {
      pjMedia.appendChild(kotha.cloneNode(true));
    }

    pjHighlights.textContent = '';
    (HIGHLIGHTS[activeProjIdx] || []).forEach(line => {
      const li = document.createElement('li');
      li.textContent = line;
      pjHighlights.appendChild(li);
    });

    pjTags.textContent = '';
    $$('.tags li', active).forEach(tag => {
      const li = document.createElement('li');
      li.textContent = tag.textContent.trim();
      pjTags.appendChild(li);
    });

    const liveLink = active.querySelector('.pc-view');
    const repoLink = active.querySelector('.pc-ico');
    if (liveLink) {
      pjLive.hidden = false;
      pjLive.href = liveLink.href;
      pjLiveLbl.textContent = liveLink.textContent.trim() || 'View Site';
    } else pjLive.hidden = true;
    if (repoLink) {
      pjRepo.hidden = false;
      pjRepo.href = repoLink.href;
    } else pjRepo.hidden = true;

    if (pjProgressFill) {
      pjProgressFill.style.transform = `scaleX(${((activeProjIdx + 1) / featuredCards.length).toFixed(4)})`;
    }
    const prevIdx = (activeProjIdx - 1 + featuredCards.length) % featuredCards.length;
    const nextIdx = (activeProjIdx + 1) % featuredCards.length;
    const prevName = featuredCards[prevIdx]?.querySelector('h3')?.textContent.trim().split('·')[0].trim() || 'Previous';
    const nextName = featuredCards[nextIdx]?.querySelector('h3')?.textContent.trim().split('·')[0].trim() || 'Next';
    if (pjEdgePrev) {
      pjEdgePrev.dataset.tip = prevName;
      pjEdgePrev.title = `Previous: ${prevName}`;
      pjEdgePrev.setAttribute('aria-label', `Previous project: ${prevName}`);
    }
    if (pjEdgeNext) {
      pjEdgeNext.dataset.tip = nextName;
      pjEdgeNext.title = `Next: ${nextName}`;
      pjEdgeNext.setAttribute('aria-label', `Next project: ${nextName}`);
    }
    pjDotBtns.forEach((b, i) => {
      const on = i === activeProjIdx;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    preloadProjImage(activeProjIdx + 1);
    preloadProjImage(activeProjIdx - 1);
  }

  function openProjModal(idx, triggerEl) {
    if (!pjModal || !featuredCards[idx]) return;
    clearTimeout(pjCloseTimer);
    lastProjTrigger = triggerEl || document.activeElement;
    renderProjModal(idx);
    pjModal.hidden = false;
    pjModal.scrollTop = 0;
    if (pjDialogCard) pjDialogCard.scrollTop = 0;
    void pjModal.offsetWidth;
    pjModal.classList.add('is-open');
    document.documentElement.classList.add('pj-open');
    if (pjClose) pjClose.focus({ preventScroll: true });
  }

  function closeProjModal() {
    if (!pjModal || pjModal.hidden) return;
    pjModal.classList.remove('is-open');
    document.documentElement.classList.remove('pj-open');
    clearTimeout(pjCloseTimer);
    pjCloseTimer = setTimeout(() => {
      pjModal.hidden = true;
      if (lastProjTrigger && lastProjTrigger.isConnected && typeof lastProjTrigger.focus === 'function') {
        lastProjTrigger.focus({ preventScroll: true });
      }
      lastProjTrigger = null;
    }, 240);
  }

  if (featuredCards.length) {
    applyProjGlow(0);
    featuredCards.forEach((card, idx) => {
      let downX = 0, downY = 0;
      card.addEventListener('pointerenter', () => applyProjGlow(idx), { passive: true });
      card.addEventListener('focusin', () => applyProjGlow(idx));
      if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
        card.addEventListener('pointermove', e => {
          if (!motion()) return;
          const r = card.getBoundingClientRect();
          card.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(1)}px`);
          card.style.setProperty('--my', `${(e.clientY - r.top).toFixed(1)}px`);
        }, { passive: true });
      }
      card.addEventListener('pointerdown', e => { downX = e.clientX; downY = e.clientY; }, { passive: true });
      card.addEventListener('click', e => {
        if (e.target.closest('a, button')) return;
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
        openProjModal(idx, card);
      });
    });
    if (pjClose) pjClose.addEventListener('click', closeProjModal);
    if (pjDomain) pjDomain.addEventListener('click', () => {
      const domKey = pjDomain.dataset.domain || 'all';
      closeProjModal();
      if (applyDomainFilterFn) applyDomainFilterFn(domKey);
      goTo('projects', false);
    });
    if (pjEdgePrev) pjEdgePrev.addEventListener('click', () => stepProjModal(activeProjIdx - 1, -1));
    if (pjEdgeNext) pjEdgeNext.addEventListener('click', () => stepProjModal(activeProjIdx + 1, 1));
    if (pjShell) {
      // Mouse drag & mobile finger swipe inside the modal (drag left -> next project, drag right -> previous project).
      let pd = null, didSwipe = false;
      pjShell.addEventListener('pointerdown', e => {
        if (e.target.closest('a, button, input, textarea')) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        pd = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), lock: false };
        didSwipe = false;
      }, { passive: true });
      window.addEventListener('pointermove', e => {
        if (!pd || e.pointerId !== pd.id || !pjModal || pjModal.hidden) return;
        const dx = e.clientX - pd.x;
        const dy = e.clientY - pd.y;
        if (!pd.lock) {
          if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.15) {
            pd.lock = true;
            didSwipe = true;
            pjShell.classList.add('is-dragging');
          } else if (Math.abs(dy) > 10) {
            pd = null;
            return;
          }
        }
        if (pd && pd.lock) {
          const offset = Math.max(-120, Math.min(120, dx * 0.48));
          const fade = Math.max(0.68, 1 - Math.abs(dx) / 520);
          pjShell.style.transform = `translate3d(${offset.toFixed(1)}px,0,0)`;
          pjShell.style.opacity = fade.toFixed(3);
        }
      }, { passive: true });
      const endPjDrag = e => {
        if (!pd || (e.pointerId !== undefined && e.pointerId !== pd.id)) return;
        const dx = e.clientX - pd.x;
        const dt = Math.max(16, performance.now() - pd.t);
        const vel = Math.abs(dx) / dt;
        const locked = pd.lock;
        pd = null;
        pjShell.classList.remove('is-dragging');
        if (locked && (Math.abs(dx) >= 48 || (Math.abs(dx) >= 24 && vel > 0.32))) {
          const dir = dx < 0 ? 1 : -1;
          try { if (e.pointerType === 'touch') navigator.vibrate?.(8); } catch {}
          stepProjModal(activeProjIdx + dir, dir);
        } else if (locked) {
          if (motion() && pjShell.animate) {
            const curX = pjShell.style.transform || 'translate3d(0,0,0)';
            pjShell.style.transform = '';
            pjShell.style.opacity = '';
            pjShell.animate(
              [{ transform: curX, opacity: 0.9 }, { transform: 'translate3d(0,0,0)', opacity: 1 }],
              { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' }
            );
          } else {
            pjShell.style.transform = '';
            pjShell.style.opacity = '';
          }
        }
        setTimeout(() => { didSwipe = false; }, 0);
      };
      window.addEventListener('pointerup', endPjDrag);
      window.addEventListener('pointercancel', endPjDrag);
      pjShell.addEventListener('click', e => {
        if (!didSwipe) return;
        e.preventDefault();
        e.stopPropagation();
        didSwipe = false;
      }, true);
    }
    if (pjModal) {
      pjModal.addEventListener('click', e => { if (e.target === pjModal) closeProjModal(); });
      pjModal.addEventListener('wheel', e => {
        if (pjModal.hidden || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 22) return;
        e.preventDefault();
        const now = performance.now();
        if (now < pjWheelLockUntil) return;
        pjWheelLockUntil = now + 460;
        stepProjModal(activeProjIdx + (e.deltaX > 0 ? 1 : -1), e.deltaX > 0 ? 1 : -1);
      }, { passive: false });
      document.addEventListener('keydown', e => {
        if (!pjModal || pjModal.hidden) return;
        if (e.key === 'Escape') { e.preventDefault(); closeProjModal(); }
        else if (e.key === 'ArrowLeft') stepProjModal(activeProjIdx - 1, -1);
        else if (e.key === 'ArrowRight') stepProjModal(activeProjIdx + 1, 1);
        else if (e.key === 'Home') { e.preventDefault(); stepProjModal(0, -1); }
        else if (e.key === 'End') { e.preventDefault(); stepProjModal(featuredCards.length - 1, 1); }
        else if (e.key === 'Tab') {
          const stops = $$('a[href]:not([hidden]), button:not([disabled]):not([hidden])', pjModal).filter(el => el.offsetParent !== null);
          if (!stops.length) return;
          const first = stops[0], last = stops[stops.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });
    }
    const row1Next = $('#projNext'), row1Prev = $('#projPrev');
    [row1Next, row1Prev].forEach(btn => btn && btn.addEventListener('click', () => {
      setTimeout(() => {
        const m = /^(\d+)/.exec($('#projIdx')?.textContent || '');
        if (m) applyProjGlow(Math.max(0, Math.min(featuredCards.length - 1, Number(m[1]) - 1)));
      }, 280);
    }));
  }

  // #5 Interactive System Stack Flow (#skills)
  (() => {
    const flow = $('#sysFlow');
    if (!flow) return;
    const LAYERS = {
      ui: {
        title: 'Interface & 3D',
        desc: 'Accessible, offline-first interfaces paired with WebGL/GLSL shaders, Canvas 2D physics, and Playwright-verified layouts.',
        items: [{ label: 'KormoPath', proj: 2 }, { label: 'ProofA11y', proj: 5 }, { label: 'Agros', proj: 7 }, { label: 'ATOMVERSE & PHENOMENA ↗', href: '#beyond' }]
      },
      api: {
        title: 'API & Edge',
        desc: 'Async FastAPI services, Cloudflare Workers voice endpoints, background queues, and Google OR-Tools CP-SAT optimization.',
        items: [{ label: 'DLAS', proj: 0 }, { label: 'ShasthoGrid', proj: 4 }, { label: 'ProofA11y', proj: 5 }, { label: 'ScopeLedger OS', proj: 8 }]
      },
      data: {
        title: 'Data & Security',
        desc: 'PostgreSQL/PostGIS with row-locked race-proof bookings, pgvector search, Redis caching, client-side AES-256-GCM encryption & audit ledgers.',
        items: [{ label: 'Kotha', proj: 3 }, { label: 'ShasthoGrid', proj: 4 }, { label: 'DIU Cyber-Guard', proj: 6 }, { label: 'ScopeLedger OS', proj: 8 }]
      },
      ai: {
        title: 'AI & Quantum',
        desc: 'Grounded Bangla/English voice & RAG agents, formula-verified LangGraph/ONNX pipelines, plus Qiskit & PennyLane quantum ML experiments.',
        items: [{ label: 'DLAS', proj: 0 }, { label: 'Kotha', proj: 3 }, { label: 'Agros', proj: 7 }, { label: 'Quantum ML ↗', href: '#research' }]
      }
    };
    const nodes = $$('.sys-node', flow);
    const titleEl = $('#sysDetailTitle'), descEl = $('#sysDetailDesc'), linksEl = $('#sysDetailLinks');
    function selectLayer(key) {
      const data = LAYERS[key];
      if (!data) return;
      flow.dataset.active = key;
      nodes.forEach(n => {
        const active = n.dataset.layer === key;
        n.classList.toggle('is-active', active);
        n.setAttribute('aria-selected', String(active));
      });
      titleEl.textContent = data.title;
      descEl.textContent = data.desc;
      linksEl.textContent = '';
      data.items.forEach(item => {
        if (item.href) {
          const a = document.createElement('a');
          a.className = 'sys-proj-chip is-alt';
          a.href = item.href;
          a.textContent = item.label;
          linksEl.appendChild(a);
        } else {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'sys-proj-chip';
          b.dataset.openProj = String(item.proj);
          b.textContent = item.label;
          linksEl.appendChild(b);
        }
      });
    }
    nodes.forEach(btn => btn.addEventListener('click', () => selectLayer(btn.dataset.layer)));
    linksEl.addEventListener('click', e => {
      const chip = e.target.closest('[data-open-proj]');
      if (!chip) return;
      openProjModal(Number(chip.dataset.openProj), chip);
    });
  })();
})();


/* ============================================================================
   ATOMVERSE UI & STUDIO CONTROLLER — Connects the 118-element dataset,
   Quantum Orbital Lab, Interactive Periodic Table, Video Timeline & Export
   Pipeline, and Grounded Science Assistant to AtomverseEngine.
   ============================================================================ */
import { AtomverseEngine, resolveRadius, wavelengthToHex } from './atomverse-engine.js?v=13';

const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];
const Orb = () => window.AtomverseOrbitals;

const STORAGE_PROJECTS = 'av-projects-v1';
const STORAGE_SAVED = 'av-saved-elements-v1';
const TRANSITIONS = ['morph', 'zoom', 'dissolve', 'pulse', 'sweep', 'orbital', 'fade'];

const state = {
  elements: [],
  byZ: new Map(),
  meta: null,
  currentZ: 4, // open on Beryllium (Be) or sweep from 1
  playing: true,
  tour: 'all118',
  tourIndex: 0,
  tourTimer: 0,
  aspect: '9:16',
  labActive: false,
  lab: { n: 3, l: 2, m: 0, threshold: 0.02 },
  filter: { q: '', cat: 'all', period: 'all', group: 'all', block: 'all', exc: false, saved: false },
  saved: new Set(),
  cmpA: 29,
  cmpB: 24,
  projects: [],
  activeProjId: null,
  previewingSeq: false,
  seqIdx: 0,
  seqTime: 0,
  exporting: false,
  cancelExport: false,
  exports: [],
  aiLevel: 'intermediate',
  audioUrl: null,
  audioEl: null,
  synthCtx: null,
  synthNode: null
};

let engine = null;
let stageCanvas = null;
let stageCtx = null;
let webglCanvas = null;
let rafId = 0;
let lastTs = 0;

/* Safe localStorage helpers */
function loadStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
function saveStorage(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

/* Format Celsius alongside Kelvin cleanly */
function fmtTemp(k) {
  if (typeof k !== 'number') return '— (unmeasured)';
  const c = k - 273.15;
  return `${k.toFixed(k < 100 ? 1 : 0)} K (${c >= 0 ? '' : '−'}${Math.abs(c).toFixed(0)} °C)`;
}

/* Build curated tour arrays */
function getTourList(tourKey) {
  const all = state.elements;
  if (tourKey === 'all118') return all.map(e => e.z);
  if (tourKey === 'ref19') return state.meta?.highlightSequence19 || [4, 10, 16, 23, 29, 36, 42, 48, 55, 61, 67, 74, 80, 87, 93, 99, 106, 112, 118];
  if (tourKey === 'exceptions') return all.filter(e => e.exceptional).map(e => e.z);
  if (tourKey === 'superheavy') return all.filter(e => e.z >= 104).map(e => e.z);
  if (tourKey === 'noble') return all.filter(e => e.category === 'noble gas').map(e => e.z);
  if (tourKey === 'alkali') return all.filter(e => e.category === 'alkali metal').map(e => e.z);
  return [state.currentZ];
}

function defaultProjects() {
  const ref19 = state.meta?.highlightSequence19 || [4, 10, 16, 23, 29, 36, 42, 48, 55, 61, 67, 74, 80, 87, 93, 99, 106, 112, 118];
  const makeScenes = (zs, dur, trans) => zs.map(z => {
    const el = state.byZ.get(z);
    return {
      id: `sc-${z}-${Math.random().toString(36).slice(2, 6)}`,
      z,
      duration: dur,
      transition: trans,
      caption: el ? `${el.name} — ${el.valence} (${el.orbitalLabel})` : ''
    };
  });
  return [
    {
      id: 'proj-ref19',
      name: '19 Reference Highlights (48s)',
      res: '720x1280',
      fps: 30,
      audio: 'synth',
      showSubs: true,
      brandText: '',
      scenes: makeScenes(ref19, 2.5, 'morph')
    },
    {
      id: 'proj-118',
      name: 'All 118 Elements · 60s Tour',
      res: '720x1280',
      fps: 30,
      audio: 'synth',
      showSubs: false,
      brandText: '',
      scenes: state.elements.map(e => ({
        id: `sc-all-${e.z}`,
        z: e.z,
        duration: e.z === 118 ? 4.5 : 0.47,
        transition: 'morph',
        caption: ''
      }))
    },
    {
      id: 'proj-exc20',
      name: '20 Aufbau Exceptions',
      res: '1080x1920',
      fps: 30,
      audio: 'synth',
      showSubs: true,
      brandText: '',
      scenes: makeScenes(state.elements.filter(e => e.exceptional).map(e => e.z), 2.2, 'orbital')
    }
  ];
}

/* ---- Dossier & Stage UI Updates ---- */
function updateDossier(el) {
  if (!el) return;
  $('#avDosZ').textContent = `Z = ${el.z}`;
  $('#avDosSym').textContent = el.symbol;
  $('#avDosName').textContent = el.name;
  const grpTxt = el.group ? `Group ${el.group}` : (el.z >= 57 && el.z <= 71 ? 'Lanthanide series' : 'Actinide series');
  $('#avDosCat').textContent = `${cap(el.category)} · ${el.block}-block · Period ${el.period}, ${grpTxt}`;

  const uncEl = $('#avDosUnc');
  uncEl.textContent = el.uncertainty === 'predicted' ? 'Predicted' : (el.uncertainty === 'limited' ? 'Limited data' : 'Experimental');
  uncEl.dataset.unc = el.uncertainty;

  const saveBtn = $('#avSaveEl');
  const isSaved = state.saved.has(el.z);
  saveBtn.setAttribute('aria-pressed', String(isSaved));
  saveBtn.textContent = isSaved ? '★ Saved' : '☆ Save';

  $('#avDosSummary').textContent = el.summary;

  const excBox = $('#avDosExc');
  if (el.exceptional && el.exceptionNote) {
    excBox.hidden = false;
    $('#avDosExcText').textContent = el.exceptionNote;
  } else {
    excBox.hidden = true;
  }

  $('#avDosCfg').textContent = el.config;
  $('#avDosCfgSem').textContent = el.configSem;

  // Shell chips K..Q
  const shellNames = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];
  const maxS = Math.max(...el.shells, 1);
  $('#avDosShells').innerHTML = el.shells.map((cnt, i) => `
    <div class="av-shell-bar" title="Shell ${i + 1} (${shellNames[i]}): ${cnt} electrons">
      <span class="av-sh-fill" style="height:${Math.max(14, (cnt / 32) * 100)}%;background:${el.color}"></span>
      <b>${cnt}</b><small>${shellNames[i]}</small>
    </div>
  `).join('');

  // All 4 radii conventions with transparent citations
  const radDefs = [
    ['covalent', 'Covalent', el.covalentSource || 'Pyykkö & Atsumi 2009'],
    ['empirical', 'Empirical', 'Slater 1964'],
    ['vdw', 'van der Waals', 'Bondi / Mantina'],
    ['calculated', 'Calculated', 'Clementi–Raimondi 1967']
  ];
  $('#avDosRadii').innerHTML = radDefs.map(([key, label, src]) => {
    const val = el.radii[key];
    const active = engine && engine.radiusConvention === key;
    const pct = typeof val === 'number' ? Math.min(100, (val / 360) * 100) : 0;
    return `
      <div class="av-rad-row${active ? ' is-active' : ''}">
        <span class="av-rad-lbl">${label}<small>${src}</small></span>
        <span class="av-rad-track"><i style="width:${pct}%;background:${el.color}"></i></span>
        <b class="av-rad-val">${typeof val === 'number' ? `${val} pm` : '—'}</b>
      </div>
    `;
  }).join('');

  const props = [
    ['Atomic mass', el.massLabel],
    ['Electronegativity', el.en !== null ? `${el.en} (Pauling)` : '—'],
    ['1st Ionization E.', el.ie1Ev !== null ? `${el.ie1Ev} eV` : '— (unmeasured)'],
    ['Phase (STP)', cap(el.phase)],
    ['Melting point', fmtTemp(el.mp)],
    ['Boiling point', fmtTemp(el.bp)],
    ['Oxidation states', el.ox.length ? el.ox.slice(0, 6).join(', ') : '—'],
    ['Discovered', el.discovered || '—']
  ];
  $('#avDosProps').innerHTML = props.map(([k, v]) => `<div><small>${k}</small><strong>${v}</strong></div>`).join('');

  $('#avDosNat').innerHTML = `<i class="av-nat-dot" style="background:${el.physicalColor || el.color};box-shadow:0 0 10px ${el.physicalColor || el.color}"></i><span><strong>In Nature:</strong> ${el.appearance || '—'}</span>`;
  $('#avDosNuc').innerHTML = `<strong>Nucleus (<sup>${el.isoA}</sup>${el.symbol}):</strong> ${el.z} protons · ${el.isoN} neutrons <span>(illustrative spherical packing, not a measured nuclear geometry)</span>`;

  // NIST Visible Emission Spectrum strip inside dossier
  const specBox = $('#avDosSpec');
  if (Array.isArray(el.emissionNm) && el.emissionNm.length) {
    specBox.hidden = false;
    $('#avDosSpecBar').innerHTML = el.emissionNm.map(nm => {
      const pct = Math.max(0, Math.min(100, ((nm - 380) / 360) * 100));
      const c = wavelengthToHex(nm);
      return `<i style="left:${pct.toFixed(2)}%;background:${c}" title="${nm} nm"></i>`;
    }).join('');
    $('#avDosSpecLines').textContent = el.emissionNm.map(nm => `${nm} nm`).join(' · ');
  } else {
    specBox.hidden = true;
  }

  // Highlight active tile in periodic table
  $$('.av-el-tile.is-selected').forEach(t => t.classList.remove('is-selected'));
  const tile = $(`.av-el-tile[data-z="${el.z}"]`);
  if (tile) tile.classList.add('is-selected');

  // Update scrubber & accent var + keep Periodic Table preview bar synced!
  $('#avScrub').value = String(el.z);
  $('#avScrubRead').textContent = `${el.z} / 118`;
  $('#avFrameWrap').style.setProperty('--av-accent', el.color);
  $('#avDossier').style.setProperty('--dos-c', el.color);
  updatePtPreview(el);
}

const BLOCK_COLORS = { s: '#FFB85C', p: '#FF6B9E', d: '#6E9AFF', f: '#34E8C6' };

function updatePtPreview(el) {
  const pv = $('#avPtPreview');
  if (!pv || !el) return;
  const mode = $('#avTableColorMode')?.value || 'element';
  const col = mode === 'physical'
    ? (el.physicalColor || el.color)
    : (mode === 'block' ? (BLOCK_COLORS[el.block] || el.color) : el.color);
  pv.style.setProperty('--pv-c', col);
  $('#avPtPrevSym').textContent = el.symbol;
  // Choose dark or white ink cleanly based on perceived swatch luminance
  const hex = col.replace('#', '');
  const r = parseInt(hex.slice(0, 2), 16) || 0;
  const g = parseInt(hex.slice(2, 4), 16) || 0;
  const b = parseInt(hex.slice(4, 6), 16) || 0;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  $('#avPtPrevSym').style.color = lum > 0.58 ? '#0C0A12' : '#FFFFFF';
  $('#avPtPrevName').textContent = `${el.z} · ${el.name} (${el.massLabel})`;
  $('#avPtPrevMeta').textContent = `${cap(el.category)} · ${el.block}-block · ${el.valence} · ${el.radii.covalent} pm · ${el.appearance || cap(el.phase)}`;
  const sb = $('#avPtPrevSpec');
  if (sb) {
    if (Array.isArray(el.emissionNm) && el.emissionNm.length) {
      sb.innerHTML = el.emissionNm.map(nm => {
        const pct = Math.max(0, Math.min(100, ((nm - 380) / 360) * 100));
        return `<i style="left:${pct.toFixed(1)}%;background:${wavelengthToHex(nm)}" title="${nm} nm"></i>`;
      }).join('');
      sb.hidden = false;
    } else {
      sb.innerHTML = '';
      sb.hidden = true;
    }
  }
}

function cap(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}

function selectElement(z, opts = {}) {
  const el = state.byZ.get(Number(z));
  if (!el) return;
  state.currentZ = el.z;
  state.labActive = false;
  if (opts.stopTour) {
    state.playing = false;
    state.previewingSeq = false;
    syncPlayBtn();
  }
  if (engine) {
    engine.setElement(el, opts.transition || 'morph', Boolean(opts.immediate));
  }
  updateDossier(el);
  $('#avModeTag').textContent = state.previewingSeq
    ? `Preview · Scene ${state.seqIdx + 1}`
    : (state.playing ? tourLabel(state.tour) : `Inspect · ${el.symbol}`);
  if (opts.scroll) {
    $('#avStageSec').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function tourLabel(k) {
  return {
    all118: 'All 118 Tour',
    ref19: '19 Reference Highlights',
    exceptions: '20 Aufbau Exceptions',
    superheavy: 'Superheavy Finale',
    noble: 'Noble Gases',
    alkali: 'Alkali Metals',
    single: 'Single Inspect'
  }[k] || 'Tour';
}

function syncPlayBtn() {
  const btn = $('#avPlayPause');
  const on = state.playing || state.previewingSeq;
  btn.setAttribute('aria-pressed', String(on));
  btn.setAttribute('aria-label', on ? 'Pause sequence' : 'Play sequence');
  $('#avPlayLbl').textContent = on ? 'Pause' : 'Play';
  if (on) btn.classList.add('is-playing'); else btn.classList.remove('is-playing');
}

/* ---- Canvas Sizing: exact 1:1 CSS box × DPR (prevents ANY stretch/pixelation in fullscreen!) ---- */
function syncStageResolution() {
  if (!stageCanvas) return;
  const wrap = $('#avFrameWrap');
  const isFs = document.fullscreenElement === wrap || document.webkitFullscreenElement === wrap;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let targetW, targetH;

  if (isFs) {
    const rect = wrap.getBoundingClientRect();
    const w = Math.max(320, rect.width || window.innerWidth);
    const h = Math.max(240, rect.height || window.innerHeight);
    targetW = Math.round(w * dpr);
    targetH = Math.round(h * dpr);
  } else {
    const rect = stageCanvas.getBoundingClientRect();
    if (rect.width > 40 && rect.height > 40) {
      // Match actual rendered aspect box at native Retina sharpness (never stretched!)
      const scale = Math.max(1.25, dpr);
      targetW = Math.round(rect.width * scale);
      targetH = Math.round(rect.height * scale);
    } else {
      let baseW = 720, baseH = 1280;
      if (state.aspect === '16:9') { baseW = 1280; baseH = 720; }
      else if (state.aspect === '1:1') { baseW = 900; baseH = 900; }
      targetW = Math.round(baseW * Math.max(1.25, Math.min(dpr, 1.5)));
      targetH = Math.round(baseH * Math.max(1.25, Math.min(dpr, 1.5)));
    }
  }

  // Clamp absolute max dimension cleanly for mobile GPU stability
  const maxDim = Math.max(targetW, targetH);
  if (maxDim > 2560) {
    const s = 2560 / maxDim;
    targetW = Math.round(targetW * s);
    targetH = Math.round(targetH * s);
  }

  if (stageCanvas.width !== targetW || stageCanvas.height !== targetH) {
    stageCanvas.width = targetW;
    stageCanvas.height = targetH;
  }

  const baseGl = (engine && engine.quality === 'lite') ? 680 : 1080;
  const glSize = isFs ? Math.min(1600, Math.max(baseGl, Math.round(Math.min(targetW, targetH) * 0.9))) : baseGl;
  if (engine) engine.resize(glSize, glSize, 1.0);
}

function applyAspect(aspect) {
  state.aspect = aspect;
  const wrap = $('#avFrameWrap');
  wrap.dataset.aspect = aspect;
  $('#avBtnAspect').textContent = aspect;
  // Wait one layout frame so getBoundingClientRect() reflects the new aspect box
  requestAnimationFrame(() => syncStageResolution());
  syncStageResolution();
}

/* ---- Complete 118-Element Periodic Table ---- */
function buildPeriodicTable() {
  const grid = $('#avPtable');
  const groupSel = $('#avFilterGroup');
  for (let g = 1; g <= 18; g++) {
    const o = document.createElement('option');
    o.value = String(g);
    o.textContent = `Group ${g}`;
    groupSel.appendChild(o);
  }

  // Insert subtle f-block marker labels inside rows 6 & 7 col 3
  const frag = document.createDocumentFragment();
  const addNote = (text, col, row, cls) => {
    const d = document.createElement('div');
    d.className = `av-pt-marker ${cls || ''}`;
    d.style.gridColumn = String(col);
    d.style.gridRow = String(row);
    d.textContent = text;
    frag.appendChild(d);
  };
  addNote('57–71', 3, 6);
  addNote('89–103', 3, 7);

  for (const el of state.elements) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `av-el-tile cat-${el.category.replace(/[^a-z]/g, '-')}`;
    btn.dataset.z = String(el.z);
    btn.dataset.block = el.block;
    btn.dataset.period = String(el.period);
    btn.dataset.group = el.group ? String(el.group) : 'f';
    btn.dataset.cat = el.category;
    btn.style.gridColumn = String(el.xpos);
    btn.style.gridRow = String(el.ypos);
    btn.style.setProperty('--el-c', el.color);
    btn.style.setProperty('--el-a', el.accent || el.color);
    btn.style.setProperty('--el-h', el.halo || el.color);
    btn.style.setProperty('--el-phys', el.physicalColor || el.color);
    btn.style.setProperty('--el-blk', BLOCK_COLORS[el.block] || el.color);
    btn.title = `${el.z} ${el.name} (${el.symbol}) — ${el.configSem}`;
    btn.setAttribute('aria-label', `${el.name}, atomic number ${el.z}, symbol ${el.symbol}`);
    btn.innerHTML = `
      <span class="av-t-bar" aria-hidden="true"></span>
      <span class="av-t-z">${el.z}</span>
      ${el.exceptional ? '<span class="av-t-flag" title="Aufbau exception">★</span>' : (el.uncertainty === 'predicted' ? '<span class="av-t-flag av-t-pred" title="Predicted">~</span>' : '')}
      <strong class="av-t-sym">${el.symbol}</strong>
      <span class="av-t-name">${el.name}</span>
      <span class="av-t-mass">${el.massLabel}</span>
    `;
    btn.addEventListener('pointerenter', () => updatePtPreview(el));
    btn.addEventListener('focus', () => updatePtPreview(el));
    btn.addEventListener('click', () => {
      updatePtPreview(el);
      state.tour = 'single';
      $('#avTourSelect').value = 'single';
      selectElement(el.z, { stopTour: true, transition: 'morph', scroll: true });
    });
    frag.appendChild(btn);
  }
  grid.appendChild(frag);

  // Fill Compare dropdowns + Video Studio element selector
  const optsHtml = state.elements.map(e => `<option value="${e.z}">${e.z} · ${e.symbol} — ${e.name}</option>`).join('');
  $('#avCmpA').innerHTML = optsHtml;
  $('#avCmpB').innerHTML = optsHtml;
  $('#avAddElSelect').innerHTML = optsHtml;
  $('#avCmpA').value = String(state.cmpA);
  $('#avCmpB').value = String(state.cmpB);
  $('#avAddElSelect').value = '29';
  renderComparison();
}

function applyTableFilters() {
  const { q, cat, period, group, block, exc, saved } = state.filter;
  const query = q.trim().toLowerCase();
  let visible = 0;

  $$('.av-el-tile').forEach(tile => {
    const z = Number(tile.dataset.z);
    const el = state.byZ.get(z);
    let ok = true;
    if (query) {
      ok = el.name.toLowerCase().includes(query)
        || el.symbol.toLowerCase().includes(query)
        || String(el.z) === query
        || String(el.z).startsWith(query);
    }
    if (ok && cat !== 'all') ok = el.category === cat;
    if (ok && period !== 'all') ok = String(el.period) === period;
    if (ok && group !== 'all') ok = String(el.group) === group;
    if (ok && block !== 'all') ok = el.block === block;
    if (ok && exc) ok = el.exceptional;
    if (ok && saved) ok = state.saved.has(el.z);

    tile.classList.toggle('is-dim', !ok);
    if (ok) visible++;
  });
  $('#avTableCount').textContent = `Showing ${visible} of 118`;
}

function renderComparison() {
  const a = state.byZ.get(Number(state.cmpA));
  const b = state.byZ.get(Number(state.cmpB));
  if (!a || !b) return;
  const delta = (x, y, unit = '') => (typeof x === 'number' && typeof y === 'number')
    ? `${y - x >= 0 ? '+' : '−'}${Math.abs(y - x).toFixed(Math.abs(y - x) < 10 ? 2 : 0)}${unit}`
    : '—';

  const rows = [
    ['Block & category', `${a.block} · ${cap(a.category)}`, `${b.block} · ${cap(b.category)}`, ''],
    ['Valence config', a.valence, b.valence, a.exceptional || b.exceptional ? 'Exception' : '—'],
    ['Shells', a.shells.join('·'), b.shells.join('·'), `${b.shells.length - a.shells.length >= 0 ? '+' : ''}${b.shells.length - a.shells.length} shells`],
    ['Covalent r (pm)', a.radii.covalent ?? '—', b.radii.covalent ?? '—', delta(a.radii.covalent, b.radii.covalent, ' pm')],
    ['vdW r (pm)', a.radii.vdw ?? '—', b.radii.vdw ?? '—', delta(a.radii.vdw, b.radii.vdw, ' pm')],
    ['Atomic mass', a.massLabel, b.massLabel, delta(a.mass, b.mass, ' u')],
    ['Electronegativity', a.en ?? '—', b.en ?? '—', delta(a.en, b.en)],
    ['1st Ionization E.', a.ie1Ev !== null ? `${a.ie1Ev} eV` : '—', b.ie1Ev !== null ? `${b.ie1Ev} eV` : '—', delta(a.ie1Ev, b.ie1Ev, ' eV')],
    ['Melting pt (K)', a.mp ?? '—', b.mp ?? '—', delta(a.mp, b.mp, ' K')],
    ['Boiling pt (K)', a.bp ?? '—', b.bp ?? '—', delta(a.bp, b.bp, ' K')]
  ];
  $('#avCmpGrid').innerHTML = `
    <div class="av-cmp-hdr"><span>Property</span><strong style="color:color-mix(in srgb,${a.color} var(--tint),var(--text))">${a.z} ${a.symbol} (${a.name})</strong><strong style="color:color-mix(in srgb,${b.color} var(--tint),var(--text))">${b.z} ${b.symbol} (${b.name})</strong><span>Δ (B − A)</span></div>
    ${rows.map(([k, va, vb, d]) => `<div class="av-cmp-row"><small>${k}</small><span>${va}</span><span>${vb}</span><code>${d}</code></div>`).join('')}
  `;
}

/* ---- Quantum Orbital Laboratory ---- */
function syncLabControls(loadToStage = false) {
  let { n, l, m, threshold } = state.lab;
  n = Math.max(1, Math.min(7, n));
  const maxL = Math.min(n - 1, 3); // s, p, d, f interactive
  l = Math.max(0, Math.min(maxL, l));
  m = Math.max(-l, Math.min(l, m));
  state.lab = { n, l, m, threshold };

  const lInput = $('#avLabL');
  const mInput = $('#avLabM');
  lInput.max = String(maxL);
  lInput.value = String(l);
  mInput.min = String(-l);
  mInput.max = String(l);
  mInput.value = String(m);

  const info = Orb().validateQuantumNumbers(n, l, m);
  $('#avLabNOut').textContent = String(n);
  $('#avLabLOut').textContent = `${l} (${info.subshell})`;
  $('#avLabMOut').textContent = m > 0 ? `+${m}` : String(m);
  $('#avLabThrOut').textContent = threshold.toFixed(2);

  const fmtOrbHtml = lbl => esc(lbl).replace(/_(.+)$/, '<sub>$1</sub>');
  const enEv = Orb().hydrogenEnergyEv(n).toFixed(2);
  $('#avLabMeta').innerHTML = `
    <div><small>Orbital</small><strong>${fmtOrbHtml(info.label)}</strong></div>
    <div><small>Angular Form</small><strong>${info.formula}</strong></div>
    <div><small>Radial Nodes</small><strong>${info.radialNodes} (n − l − 1)</strong></div>
    <div><small>Angular Nodes</small><strong>${info.angularNodes} (l)</strong></div>
    <div><small>Total Nodes</small><strong>${info.totalNodes} (n − 1)</strong></div>
    <div><small>Hydrogenic <em>E</em><sub>n</sub></small><strong>${enEv} eV</strong></div>
  `;

  drawRadialCurve(n, l);
  drawPhaseSlice(n, l, m);

  if (loadToStage && engine) {
    state.labActive = true;
    state.playing = false;
    state.previewingSeq = false;
    syncPlayBtn();
    engine.setLabOrbital(n, l, m, threshold);
    $('#avModeTag').innerHTML = `Orbital Lab · ${fmtOrbHtml(info.label)}`;
  }
}

function drawRadialCurve(n, l) {
  const c = $('#avRadialCanvas');
  const ctx = c.getContext('2d');
  const W = c.width, H = c.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#070811';
  ctx.fillRect(0, 0, W, H);

  const curve = Orb().computeRadialCurve(n, l, 240, 1);
  $('#avRadialInfo').textContent = curve.nodes.length
    ? `Nodes at r = ${curve.nodes.join(', ')} a₀`
    : 'No radial nodes';

  const pad = { l: 38, r: 18, t: 18, b: 30 };
  const pw = W - pad.l - pad.r;
  const ph = H - pad.t - pad.b;

  // Grid lines
  ctx.strokeStyle = 'rgba(200,210,255,0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.t + (i / 4) * ph;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
  }

  // Area fill + curve
  const grad = ctx.createLinearGradient(0, pad.t, 0, H - pad.b);
  grad.addColorStop(0, 'rgba(95,235,244,0.48)');
  grad.addColorStop(1, 'rgba(95,235,244,0.03)');
  ctx.beginPath();
  for (let i = 0; i < curve.r.length; i++) {
    const x = pad.l + (curve.r[i] / curve.rMax) * pw;
    const y = pad.t + ph - (curve.p[i] / curve.pMax) * ph;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = '#5FEBF4';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.lineTo(pad.l + pw, pad.t + ph);
  ctx.lineTo(pad.l, pad.t + ph);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Mark radial nodes
  for (const rNode of curve.nodes) {
    const nx = pad.l + (rNode / curve.rMax) * pw;
    ctx.fillStyle = '#F4C98B';
    ctx.beginPath();
    ctx.arc(nx, pad.t + ph, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(220,228,255,0.72)';
  ctx.font = '11px "JetBrains Mono", monospace';
  ctx.fillText('0', pad.l - 4, H - 10);
  ctx.fillText(`${curve.rMax.toFixed(1)} a₀`, W - pad.r - 48, H - 10);
  ctx.fillText('P(r)', 6, pad.t + 10);
}

function drawPhaseSlice(n, l, m) {
  const c = $('#avSliceCanvas');
  const ctx = c.getContext('2d');
  const W = c.width, H = c.height;
  const img = ctx.createImageData(W, H);
  const extent = (n * n * 2.1) + 3.0;
  const invSqrt2 = Math.SQRT1_2;

  // Prefer the standard xz plane; if it lies on a nodal surface (e.g. p_y, d_xy, 4f_xyz),
  // automatically pick the first non-nodal symmetry slice so the wavefunction stays visible.
  const planes = [
    { name: 'xz plane', h: 'x', v: 'z', map: (u, v) => [u, 0, v] },
    { name: 'xy plane', h: 'x', v: 'y', map: (u, v) => [u, v, 0] },
    { name: 'yz plane', h: 'y', v: 'z', map: (u, v) => [0, u, v] },
    { name: 'x = y (φ = 45°)', h: 'ρ', v: 'z', map: (u, v) => [u * invSqrt2, u * invSqrt2, v] },
    { name: 'tilted slice', h: 'u', v: 'v', map: (u, v) => [u * 0.85, u * 0.527 + v * 0.44, v * 0.898] }
  ];

  const vals = new Float32Array(W * H);
  let chosen = planes[0];
  let maxAbs = 0;

  for (const plane of planes) {
    let peak = 0;
    // Fast probe grid first before evaluating every pixel
    for (let j = 1; j < 12; j++) {
      const v = ((6 - j) / 6) * extent;
      for (let i = 1; i < 16; i++) {
        const u = ((i - 8) / 6) * extent;
        const [x, y, z] = plane.map(u, v);
        const val = Math.abs(Orb().psi(n, l, m, x, y, z, 1));
        if (val > peak) peak = val;
      }
    }
    if (peak > 1e-8) {
      chosen = plane;
      break;
    }
  }

  for (let py = 0; py < H; py++) {
    const vCoord = ((H * 0.5 - py) / (H * 0.5)) * extent;
    for (let px = 0; px < W; px++) {
      const uCoord = ((px - W * 0.5) / (H * 0.5)) * extent;
      const [x, y, z] = chosen.map(uCoord, vCoord);
      const val = Orb().psi(n, l, m, x, y, z, 1);
      vals[py * W + px] = val;
      const a = Math.abs(val);
      if (a > maxAbs) maxAbs = a;
    }
  }
  if (maxAbs < 1e-12) maxAbs = 1e-9;

  const titleEl = $('#avSliceTitle');
  if (titleEl) titleEl.textContent = `2D Phase Cross-Section Slice (${chosen.name})`;

  const d = img.data;
  for (let i = 0; i < vals.length; i++) {
    const norm = Math.pow(Math.min(1, Math.abs(vals[i]) / maxAbs), 0.52);
    const p = i * 4;
    if (vals[i] >= 0) {
      d[p] = Math.round(7 + norm * 244);
      d[p + 1] = Math.round(8 + norm * 198);
      d[p + 2] = Math.round(17 + norm * 102);
    } else {
      d[p] = Math.round(7 + norm * 78);
      d[p + 1] = Math.round(8 + norm * 188);
      d[p + 2] = Math.round(17 + norm * 238);
    }
    d[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  // Subtle coordinate axes + labels for immediate scientific orientation
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.5); ctx.lineTo(W, H * 0.5);
  ctx.moveTo(W * 0.5, 0); ctx.lineTo(W * 0.5, H);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(232,238,255,0.72)';
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.fillText(`+${chosen.v}`, W * 0.5 + 6, 13);
  ctx.fillText(`+${chosen.h}`, W - 20, H * 0.5 - 6);
  ctx.restore();
}

/* ---- Video Studio & Timeline Editor ---- */
function activeProject() {
  return state.projects.find(p => p.id === state.activeProjId) || state.projects[0];
}

function renderProjectsDropdown() {
  const sel = $('#avProjSelect');
  sel.innerHTML = state.projects.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
  sel.value = state.activeProjId || '';
  const p = activeProject();
  if (p) {
    $('#avProjName').value = p.name;
    $('#avExportRes').value = p.res || '720x1280';
    $('#avExportFps').value = String(p.fps || 30);
    $('#avAudioMode').value = p.audio || 'synth';
    $('#avShowSubs').checked = p.showSubs !== false;
    $('#avBrandText').value = p.brandText || '';
    renderTimeline();
  }
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function renderTimeline() {
  const p = activeProject();
  if (!p) return;
  const total = p.scenes.reduce((s, sc) => s + Number(sc.duration || 0), 0);
  $('#avTimelineSummary').textContent = `${p.scenes.length} scenes · ${total.toFixed(1)} s`;

  const ol = $('#avTimeline');
  // Cap DOM render for huge 118-scene timelines with clean performance
  const list = p.scenes.length > 48 ? p.scenes.slice(0, 48) : p.scenes;
  ol.innerHTML = list.map((sc, i) => {
    const el = state.byZ.get(sc.z);
    if (!el) return '';
    return `
      <li class="av-scene-item" draggable="true" data-idx="${i}" style="--sc-c:${el.color}">
        <span class="av-sc-handle" aria-hidden="true">⋮⋮</span>
        <button type="button" class="av-sc-el" data-jump="${el.z}" title="Jump stage to ${el.name}">
          <b>${el.z}</b><strong>${el.symbol}</strong><span>${el.name}</span>
        </button>
        <input type="number" class="av-sc-dur" min="0.3" max="15" step="0.1" value="${sc.duration}" aria-label="Scene ${i + 1} duration seconds">
        <select class="av-sc-trans" aria-label="Scene ${i + 1} transition">
          ${TRANSITIONS.map(t => `<option value="${t}"${sc.transition === t ? ' selected' : ''}>${cap(t)}</option>`).join('')}
        </select>
        <input type="text" class="av-sc-cap" value="${esc(sc.caption || '')}" placeholder="Caption / subtitle…" aria-label="Scene ${i + 1} caption">
        <div class="av-sc-acts">
          <button type="button" class="av-mini" data-act="up" title="Move earlier">↑</button>
          <button type="button" class="av-mini" data-act="dn" title="Move later">↓</button>
          <button type="button" class="av-mini" data-act="dup" title="Duplicate scene">⧉</button>
          <button type="button" class="av-mini" data-act="del" title="Delete scene">✕</button>
        </div>
      </li>
    `;
  }).join('') + (p.scenes.length > 48 ? `<li class="av-empty">Showing first 48 of ${p.scenes.length} scenes (all ${p.scenes.length} scenes will preview and export).</li>` : '');

  bindTimelineEvents(ol, p);
}

function bindTimelineEvents(ol, proj) {
  let dragIdx = -1;
  $$('.av-scene-item', ol).forEach(li => {
    const idx = Number(li.dataset.idx);
    li.addEventListener('dragstart', () => { dragIdx = idx; li.classList.add('is-dragging'); });
    li.addEventListener('dragend', () => li.classList.remove('is-dragging'));
    li.addEventListener('dragover', e => e.preventDefault());
    li.addEventListener('drop', e => {
      e.preventDefault();
      if (dragIdx < 0 || dragIdx === idx) return;
      const [moved] = proj.scenes.splice(dragIdx, 1);
      proj.scenes.splice(idx, 0, moved);
      persistProjects();
      renderTimeline();
    });

    $('[data-jump]', li).addEventListener('click', () => selectElement(proj.scenes[idx].z, { stopTour: true, transition: proj.scenes[idx].transition, scroll: true }));
    $('.av-sc-dur', li).addEventListener('change', e => {
      proj.scenes[idx].duration = Math.max(0.3, Math.min(15, Number(e.target.value) || 2));
      persistProjects();
      renderTimeline();
    });
    $('.av-sc-trans', li).addEventListener('change', e => {
      proj.scenes[idx].transition = e.target.value;
      persistProjects();
    });
    $('.av-sc-cap', li).addEventListener('input', e => {
      proj.scenes[idx].caption = e.target.value;
      persistProjects();
    });
    $$('[data-act]', li).forEach(b => b.addEventListener('click', () => {
      const act = b.dataset.act;
      if (act === 'up' && idx > 0) [proj.scenes[idx - 1], proj.scenes[idx]] = [proj.scenes[idx], proj.scenes[idx - 1]];
      else if (act === 'dn' && idx < proj.scenes.length - 1) [proj.scenes[idx + 1], proj.scenes[idx]] = [proj.scenes[idx], proj.scenes[idx + 1]];
      else if (act === 'dup') proj.scenes.splice(idx + 1, 0, { ...proj.scenes[idx], id: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` });
      else if (act === 'del' && proj.scenes.length > 1) proj.scenes.splice(idx, 1);
      persistProjects();
      renderTimeline();
    }));
  });
}

function persistProjects() {
  saveStorage(STORAGE_PROJECTS, state.projects);
}

/* ---- Royalty-Free Procedural Ambient Synth Score (Web Audio) ---- */
function startAmbientSynth(destNode) {
  stopAmbientSynth();
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 1.2);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine'; osc1.frequency.value = 110; // A2 warm drone
    osc2.type = 'triangle'; osc2.frequency.value = 164.81; // E3 fifth
    osc1.connect(filter); osc2.connect(filter);
    filter.connect(master);
    if (destNode) master.connect(destNode);
    master.connect(ctx.destination);
    osc1.start(); osc2.start();
    state.synthCtx = ctx;
    state.synthNode = { master, osc1, osc2, filter };
    return { ctx, master };
  } catch { return null; }
}

function updateSynthPitch(z) {
  if (!state.synthNode || !state.synthCtx) return;
  const f = 98 + (z / 118) * 140;
  try {
    state.synthNode.osc1.frequency.setTargetAtTime(f, state.synthCtx.currentTime, 0.25);
    state.synthNode.osc2.frequency.setTargetAtTime(f * 1.498, state.synthCtx.currentTime, 0.25);
    state.synthNode.filter.frequency.setTargetAtTime(360 + (z / 118) * 760, state.synthCtx.currentTime, 0.35);
  } catch {}
}

function stopAmbientSynth() {
  if (state.synthCtx) {
    try { state.synthCtx.close(); } catch {}
  }
  state.synthCtx = null;
  state.synthNode = null;
}

/* ---- Real Video Export Pipeline (Composite Canvas + MediaRecorder) ---- */
async function renderAndExportVideo() {
  if (state.exporting) return;
  const proj = activeProject();
  if (!proj || !proj.scenes.length) return;

  const [W, H] = ($('#avExportRes').value || '720x1280').split('x').map(Number);
  const fps = Number($('#avExportFps').value || 30);
  const audioMode = $('#avAudioMode').value;
  const showSubs = $('#avShowSubs').checked;
  const brandText = $('#avBrandText').value.trim();

  const offCanvas = document.createElement('canvas');
  offCanvas.width = W;
  offCanvas.height = H;
  const offCtx = offCanvas.getContext('2d');

  // Choose best supported codec (prefer MP4 H.264 when available, else WebM VP9/VP8)
  const mimeCandidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm'
  ];
  const mimeType = typeof MediaRecorder !== 'undefined'
    ? (mimeCandidates.find(m => MediaRecorder.isTypeSupported?.(m)) || '')
    : '';
  if (!mimeType || typeof offCanvas.captureStream !== 'function') {
    alert('Your browser does not support MediaRecorder video export. Download the FFmpeg recipe instead.');
    return;
  }

  state.exporting = true;
  state.cancelExport = false;
  state.playing = false;
  state.previewingSeq = false;
  syncPlayBtn();

  $('#avRenderStatus').hidden = false;
  $('#avCancelRender').hidden = false;
  $('#avRenderVideo').disabled = true;

  const stream = offCanvas.captureStream(fps);
  let audioStream = null;
  let exportAudioCtx = null;
  if (audioMode === 'synth') {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      exportAudioCtx = new AC();
      const dest = exportAudioCtx.createMediaStreamDestination();
      const osc1 = exportAudioCtx.createOscillator();
      const osc2 = exportAudioCtx.createOscillator();
      const filter = exportAudioCtx.createBiquadFilter();
      const gain = exportAudioCtx.createGain();
      osc1.type = 'sine'; osc1.frequency.value = 110;
      osc2.type = 'triangle'; osc2.frequency.value = 164.81;
      filter.type = 'lowpass'; filter.frequency.value = 520;
      gain.gain.value = 0.14;
      osc1.connect(filter); osc2.connect(filter); filter.connect(gain); gain.connect(dest);
      osc1.start(); osc2.start();
      state.synthCtx = exportAudioCtx;
      state.synthNode = { master: gain, osc1, osc2, filter };
      audioStream = dest.stream;
    } catch {}
  } else if (audioMode === 'upload' && state.audioUrl) {
    try {
      const a = new Audio(state.audioUrl);
      a.loop = true;
      await a.play();
      const cs = a.captureStream?.() || a.mozCaptureStream?.();
      if (cs) audioStream = cs;
      state.audioEl = a;
    } catch {}
  }
  if (audioStream) {
    audioStream.getAudioTracks().forEach(t => stream.addTrack(t));
  }

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: W >= 1080 ? 8_000_000 : 5_000_000
  });
  const chunks = [];
  recorder.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };

  const totalDur = proj.scenes.reduce((s, sc) => s + sc.duration, 0);
  const totalFrames = Math.max(1, Math.round(totalDur * fps));

  // Ensure WebGL renders crisp matching square frame for compositing
  const prevGlSize = webglCanvas.width;
  engine.resize(Math.min(Math.max(W, H) * 0.72, 1080), Math.min(Math.max(W, H) * 0.72, 1080), 1);

  recorder.start(250);
  let rendered = 0;

  for (let sIdx = 0; sIdx < proj.scenes.length; sIdx++) {
    if (state.cancelExport) break;
    const sc = proj.scenes[sIdx];
    const el = state.byZ.get(sc.z);
    if (!el) continue;
    engine.setElement(el, sc.transition || 'morph', sIdx === 0);
    updateSynthPitch(el.z);
    const scFrames = Math.max(1, Math.round(sc.duration * fps));
    for (let f = 0; f < scFrames; f++) {
      if (state.cancelExport) break;
      engine.step(1 / fps);
      engine.composePosterFrame(offCtx, W, H, {
        caption: showSubs ? sc.caption : '',
        brandText: brandText || undefined
      });
      rendered++;
      const pct = Math.min(100, Math.round((rendered / totalFrames) * 100));
      $('#avProgressFill').style.width = `${pct}%`;
      $('#avProgressTxt').textContent = `Rendering ${el.symbol} (scene ${sIdx + 1}/${proj.scenes.length}) · ${pct}%`;
      // Yield to real-time capture clock & UI thread
      await new Promise(r => setTimeout(r, Math.max(8, Math.round(1000 / fps) - 4)));
    }
  }

  const blobPromise = new Promise(resolve => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
  });
  recorder.stop();
  const blob = await blobPromise;
  stopAmbientSynth();
  exportAudioCtx = null;
  if (state.audioEl) { try { state.audioEl.pause(); } catch {} state.audioEl = null; }
  engine.resize(prevGlSize, prevGlSize, 1.5);

  state.exporting = false;
  $('#avCancelRender').hidden = true;
  $('#avRenderVideo').disabled = false;

  if (!state.cancelExport && blob.size > 0) {
    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
    const fname = `atomverse-${proj.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${W}x${H}.${ext}`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = fname; a.click();
    state.exports.unshift({ name: fname, sizeMb: (blob.size / (1024 * 1024)).toFixed(1), url, ts: new Date().toLocaleTimeString() });
    renderExportHistory();
    $('#avProgressFill').style.width = '100%';
    $('#avProgressTxt').textContent = `Export ready: ${fname} (${(blob.size / (1024 * 1024)).toFixed(1)} MB)`;
  } else {
    $('#avProgressTxt').textContent = 'Export cancelled.';
  }
}

function renderExportHistory() {
  const ul = $('#avExportHist');
  if (!state.exports.length) {
    ul.innerHTML = '<li class="av-empty">No exports yet in this session.</li>';
    return;
  }
  ul.innerHTML = state.exports.map(x => `
    <li><a href="${x.url}" download="${esc(x.name)}">${esc(x.name)}</a><span>${x.sizeMb} MB · ${x.ts}</span></li>
  `).join('');
}

/* ---- Grounded AI Science Assistant & Script Generator ---- */
function answerScienceQuery(rawQ) {
  const q = rawQ.trim();
  if (!q) return;
  const ql = q.toLowerCase();
  const level = state.aiLevel;

  // 1. Check natural-language sequence builder commands
  if (/create|make|build|generate/.test(ql) && /video|sequence|timeline/.test(ql)) {
    const minMatch = ql.match(/(\d+)[\s-]*(?:m|min|minute)/);
    const durMatch = ql.match(/(\d+)[\s-]*(?:s|sec|second)/);
    const cntMatch = ql.match(/(\d+)[\s-]*(?:element|atom)/);
    const targetDur = durMatch
      ? Math.max(8, Math.min(180, Number(durMatch[1])))
      : (minMatch ? Math.max(15, Math.min(180, Number(minMatch[1]) * 60)) : 45);
    let zs = [];
    let title = 'AI Generated Sequence';
    if (/noble/.test(ql)) { zs = state.elements.filter(e => e.category === 'noble gas').map(e => e.z); title = 'Noble Gases Journey'; }
    else if (/alkali/.test(ql)) { zs = state.elements.filter(e => e.category === 'alkali metal').map(e => e.z); title = 'Alkali Metals'; }
    else if (/exception|aufbau|copper|chromium/.test(ql)) { zs = state.elements.filter(e => e.exceptional).map(e => e.z); title = '20 Aufbau Exceptions'; }
    else if (/superheavy|relativistic|oganesson/.test(ql)) { zs = state.elements.filter(e => e.z >= 104).map(e => e.z); title = 'Relativistic Superheavies'; }
    else if (/lanthan|f-block|f block/.test(ql)) { zs = state.elements.filter(e => e.block === 'f').slice(0, cntMatch ? Number(cntMatch[1]) : 15).map(e => e.z); title = 'f-Block Orbitals'; }
    else {
      const k = cntMatch ? Math.max(3, Math.min(118, Number(cntMatch[1]))) : 20;
      const pool = state.meta.highlightSequence19.slice();
      if (k === 19) zs = pool;
      else if (k <= pool.length) zs = pool.slice(0, k);
      else {
        const step = 117 / (k - 1);
        zs = Array.from({ length: k }, (_, i) => Math.min(118, Math.max(1, Math.round(1 + i * step))));
      }
      title = `${zs.length} Interesting Elements (${targetDur}s)`;
    }
    const perDur = Number((targetDur / zs.length).toFixed(2));
    const proj = {
      id: `proj-ai-${Date.now()}`,
      name: title,
      res: '720x1280',
      fps: 30,
      audio: 'synth',
      showSubs: true,
      brandText: '',
      scenes: zs.map(z => {
        const el = state.byZ.get(z);
        return { id: `sc-${z}-${Math.random().toString(36).slice(2, 5)}`, z, duration: perDur, transition: 'morph', caption: `${el.name} — ${el.valence}` };
      })
    };
    state.projects.unshift(proj);
    state.activeProjId = proj.id;
    persistProjects();
    renderProjectsDropdown();
    $('#avAiOut').innerHTML = `<strong>Built timeline “${esc(title)}”</strong> with ${zs.length} verified elements (${perDur}s each = ${(zs.length * perDur).toFixed(1)}s total). Scroll up to Video Studio to preview or export!`;
    return;
  }

  // 2. Compare two elements mentioned in the query
  const mentioned = [];
  for (const el of state.elements) {
    const symRe = new RegExp(`\\b${el.symbol}\\b`, 'i');
    if (ql.includes(el.name.toLowerCase()) || (el.symbol.length >= 2 && symRe.test(q))) {
      mentioned.push(el);
    }
  }
  if (/compare|differ|vs\b/.test(ql) && mentioned.length >= 2) {
    const [a, b] = mentioned;
    state.cmpA = a.z; state.cmpB = b.z;
    $('#avCmpA').value = String(a.z); $('#avCmpB').value = String(b.z);
    renderComparison();
    $('#avAiOut').innerHTML = `<strong>${a.name} (${a.symbol}, Z=${a.z}) vs ${b.name} (${b.symbol}, Z=${b.z}):</strong><br>
      Configuration: <code>${a.configSem}</code> vs <code>${b.configSem}</code>. Covalent radius (Pyykkö 2009): <b>${a.radii.covalent} pm</b> vs <b>${b.radii.covalent} pm</b>.
      First ionization energy: <b>${a.ie1Ev ?? 'unmeasured'} eV</b> vs <b>${b.ie1Ev ?? 'unmeasured'} eV</b>. Updated the side-by-side comparison table above!`;
    return;
  }

  // 3. s, p, d, f orbitals explanation
  if (/orbital|subshell/.test(ql) && /(s.*p|d.*f|diff|what is)/.test(ql)) {
    const txt = {
      beginner: 'An orbital is a 3D cloud showing where an electron is most likely to be found — not a tiny planet orbiting on a track. <b>s</b> orbitals are round spheres, <b>p</b> orbitals are dumbbells, <b>d</b> orbitals form cloverleafs, and <b>f</b> orbitals have intricate multi-lobed shapes.',
      intermediate: 'Each orbital is described by quantum numbers (n, l, m). The angular momentum quantum number <b>l</b> sets the shape: l=0 (<b>s</b>, spherical, 1 orbital), l=1 (<b>p</b>, 3 dumbbells), l=2 (<b>d</b>, 5 cloverleaf/d_z² shapes), and l=3 (<b>f</b>, 7 multi-lobed cubic harmonics). Each orbital holds up to 2 electrons with opposite spin.',
      advanced: 'Real atomic orbitals are eigenstates of Ĥ, L², and L_z written ψₙₗₘ(r,θ,φ) = Rₙₗ(r)·Yₗₘ(θ,φ) using associated Laguerre and Legendre polynomials. They possess n−l−1 radial nodes and l angular nodes (n−1 total), with degeneracy 2l+1 per subshell. In heavy atoms (Z ≥ 70), Dirac spin-orbit coupling splits p into p₁/₂ (spherical) and p₃/₂ subshells.'
    }[level];
    $('#avAiOut').innerHTML = `<strong>s, p, d, and f orbitals (${level}):</strong> ${txt}`;
    return;
  }

  // 4. Single element explanation (or fallback to currently selected element)
  const target = mentioned[0] || state.byZ.get(state.currentZ);
  if (target) {
    const excPart = target.exceptional ? `<br><strong>Aufbau Exception:</strong> ${target.exceptionNote}` : '';
    const uncPart = target.uncertainty === 'predicted' ? ' <em>(Properties marked predicted are relativistic theoretical estimates.)</em>' : '';
    const body = level === 'beginner'
      ? `${target.name} has ${target.z} protons and ${target.z} electrons arranged in ${target.shells.length} shells (${target.shells.join(', ')}). Its outer valence signature is <code>${target.valence}</code> (${target.orbitalLabel}).`
      : level === 'advanced'
        ? `<sup>${target.isoA}</sup>${target.symbol}: <code>${target.config}</code> (shorthand <code>${target.configSem}</code>). Pyykkö single-bond covalent r = <b>${target.radii.covalent} pm</b> (${target.covalentSource}); IE₁ = <b>${target.ie1Ev !== null ? `${target.ie1Ev} eV` : 'unmeasured'}</b>; EN = <b>${target.en ?? '—'}</b>.`
        : `${target.summary}`;
    $('#avAiOut').innerHTML = `<strong>${target.z} ${target.symbol} — ${target.name} (${level}):</strong> ${body}${excPart}${uncPart}`;
  }
}

function buildNarrationScript() {
  const proj = activeProject();
  if (!proj) return { text: '', srt: '' };
  let t = 0;
  const lines = [];
  const srtBlocks = [];
  const fmtSrt = sec => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.round((sec - Math.floor(sec)) * 1000);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
  };
  proj.scenes.forEach((sc, i) => {
    const el = state.byZ.get(sc.z);
    if (!el) return;
    const t0 = t;
    t += Number(sc.duration || 2);
    const note = el.exceptional ? ` Notably, it breaks the simple Aufbau rule: ${el.exceptionNote}` : '';
    const line = state.aiLevel === 'beginner'
      ? `Element ${el.z}, ${el.name}. Outer electrons: ${el.valence}.`
      : `${el.name}, atomic number ${el.z}. Configuration ${el.valence} (${el.orbitalLabel}), covalent radius ${el.radii.covalent} picometers.${note}`;
    lines.push(`[${t0.toFixed(1)}s–${t.toFixed(1)}s] ${line}`);
    srtBlocks.push(`${i + 1}\n${fmtSrt(t0)} --> ${fmtSrt(t)}\n${line}\n`);
  });
  return { text: lines.join('\n'), srt: srtBlocks.join('\n') };
}

/* ---- Main Animation Loop ---- */
function frame(ts) {
  rafId = requestAnimationFrame(frame);
  if (!lastTs) lastTs = ts;
  const dt = Math.min((ts - lastTs) / 1000, 0.06);
  lastTs = ts;
  if (!engine || state.exporting) return;

  // Advance active tour / timeline preview automatically
  if (state.previewingSeq) {
    const proj = activeProject();
    if (proj && proj.scenes.length) {
      state.seqTime += dt;
      const sc = proj.scenes[state.seqIdx];
      if (state.seqTime >= (sc?.duration || 2)) {
        state.seqTime = 0;
        state.seqIdx = (state.seqIdx + 1) % proj.scenes.length;
        const nextSc = proj.scenes[state.seqIdx];
        const el = state.byZ.get(nextSc.z);
        if (el) {
          state.currentZ = el.z;
          engine.setElement(el, nextSc.transition || 'morph');
          updateDossier(el);
          updateSynthPitch(el.z);
          $('#avModeTag').textContent = `Preview · Scene ${state.seqIdx + 1}/${proj.scenes.length}`;
        }
      }
    }
  } else if (state.playing && !state.labActive && state.tour !== 'single') {
    const list = getTourList(state.tour);
    const curZ = list[state.tourIndex % list.length];
    const holdDur = state.tour === 'all118' ? (curZ === 118 ? 4.5 : 0.47) : 2.8;
    state.tourTimer += dt;
    if (state.tourTimer >= holdDur) {
      state.tourTimer = 0;
      state.tourIndex = (state.tourIndex + 1) % list.length;
      const nextZ = list[state.tourIndex];
      const el = state.byZ.get(nextZ);
      if (el) {
        state.currentZ = el.z;
        engine.setElement(el, state.tour === 'all118' ? 'morph' : 'pulse');
        updateDossier(el);
      }
    }
  }

  engine.step(dt);
  const proj = state.previewingSeq ? activeProject() : null;
  const activeCap = proj && $('#avShowSubs').checked ? proj.scenes[state.seqIdx]?.caption : '';
  if (state.labActive) {
    // Draw live lab orbital with crisp custom header + true radial extent in Bohr radii (a₀)
    const info = Orb().validateQuantumNumbers(state.lab.n, state.lab.l, state.lab.m);
    const curve = Orb().computeRadialCurve(state.lab.n, state.lab.l, 120, 1);
    let peakR = curve.rMax * 0.45, peakP = -1;
    for (let i = 0; i < curve.r.length; i++) {
      if (curve.p[i] > peakP) { peakP = curve.p[i]; peakR = curve.r[i]; }
    }
    const fakeEl = {
      z: state.lab.n,
      symbol: info.label.replace('_', ''),
      name: `QUANTUM ORBITAL · n=${state.lab.n} l=${state.lab.l} m=${state.lab.m}`,
      valence: info.formula,
      orbitalLabel: `${info.radialNodes} radial · ${info.angularNodes} angular nodes`,
      color: '#F6C97E',
      accent: '#FFE4AE',
      radii: { covalent: 100 },
      uncertainty: 'experimental',
      category: 'quantum state'
    };
    const prev = engine.activeElement;
    engine.activeElement = fakeEl;
    engine.composePosterFrame(stageCtx, stageCanvas.width, stageCanvas.height, {
      brandText: 'ATOMVERSE · QUANTUM WAVEFUNCTION |ψₙₗₘ|²',
      exactPm: true,
      isLab: true,
      labRMax: curve.rMax,
      labPeakR: peakR
    });
    engine.activeElement = prev;
  } else {
    engine.composePosterFrame(stageCtx, stageCanvas.width, stageCanvas.height, {
      caption: activeCap || '',
      exactPm: !state.playing && !state.previewingSeq,
      brandText: $('#avBrandText').value.trim() || undefined
    });
  }
}

/* ---- Interactive Orbit + Pinch/Zoom Controls ---- */
function bindStagePointer() {
  let active = false;
  let lastX = 0, lastY = 0;
  const ptrs = new Map();
  let lastPinch = 0;

  stageCanvas.addEventListener('pointerdown', e => {
    stageCanvas.setPointerCapture?.(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) {
      active = true;
      lastX = e.clientX; lastY = e.clientY;
      engine.dragging = true;
    }
  });
  stageCanvas.addEventListener('pointermove', e => {
    const r = stageCanvas.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && !active) {
      engine.hoverX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      engine.hoverY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) {
      const [p1, p2] = [...ptrs.values()];
      const d = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (lastPinch > 0) engine.targetZoom *= d / lastPinch;
      lastPinch = d;
    } else if (active) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      engine.targetYaw += dx * 0.008;
      engine.targetPitch += dy * 0.008;
    }
  });
  const end = e => {
    ptrs.delete(e.pointerId);
    lastPinch = 0;
    if (ptrs.size === 0) { active = false; engine.dragging = false; }
  };
  stageCanvas.addEventListener('pointerup', end);
  stageCanvas.addEventListener('pointercancel', end);
  stageCanvas.addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaY) > 0) {
      e.preventDefault();
      engine.targetZoom *= e.deltaY > 0 ? 0.92 : 1.08;
    }
  }, { passive: false });
  stageCanvas.addEventListener('pointerleave', () => {
    engine.hoverX = 0;
    engine.hoverY = 0;
  });
  stageCanvas.addEventListener('dblclick', () => engine.resetCamera());
}

/* ---- Boot ---- */
async function init() {
  stageCanvas = $('#avStageCanvas');
  stageCtx = stageCanvas.getContext('2d');
  webglCanvas = $('#avWebGL');

  const res = await fetch('../data/elements-118.json');
  const data = await res.json();
  state.elements = data.elements;
  state.meta = data.meta;
  state.elements.forEach(e => state.byZ.set(e.z, e));

  state.saved = new Set(loadStorage(STORAGE_SAVED, [4, 29, 42, 79, 118]));
  const storedProjs = loadStorage(STORAGE_PROJECTS, null);
  state.projects = Array.isArray(storedProjs) && storedProjs.length ? storedProjs : defaultProjects();
  state.activeProjId = state.projects[0].id;

  const isMobile = window.matchMedia('(max-width: 700px)').matches;
  engine = new AtomverseEngine(webglCanvas, {
    quality: isMobile ? 'balanced' : 'high',
    mode: 'hybrid',
    colorMode: 'spectrum',
    radiusConvention: 'covalent'
  });
  $('#avQuality').value = isMobile ? 'balanced' : 'high';
  applyAspect('9:16');

  buildPeriodicTable();
  renderProjectsDropdown();
  syncLabControls(false);

  // Start cleanly at 1 H playing the iconic 60-second 1 -> 118 tour!
  selectElement(1, { immediate: true });
  state.tour = 'all118';
  state.tourIndex = 0;
  state.playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  syncPlayBtn();

  bindStagePointer();
  bindControls();

  // Cleanup GPU cleanly on pagehide
  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(rafId);
    stopAmbientSynth();
    if (engine) engine.dispose();
  });

  rafId = requestAnimationFrame(frame);
}

function bindControls() {
  // Transport & tours
  $('#avPlayPause').addEventListener('click', () => {
    if (state.previewingSeq) {
      state.previewingSeq = false;
      stopAmbientSynth();
    } else {
      state.playing = !state.playing;
    }
    syncPlayBtn();
  });
  $('#avPrev').addEventListener('click', () => {
    const prev = state.currentZ > 1 ? state.currentZ - 1 : 118;
    selectElement(prev, { stopTour: true, transition: 'morph' });
  });
  $('#avNext').addEventListener('click', () => {
    const next = state.currentZ < 118 ? state.currentZ + 1 : 1;
    selectElement(next, { stopTour: true, transition: 'morph' });
  });
  $('#avScrub').addEventListener('input', e => {
    state.tour = 'single';
    $('#avTourSelect').value = 'single';
    selectElement(Number(e.target.value), { stopTour: true, transition: 'morph' });
  });
  $('#avTourSelect').addEventListener('change', e => {
    state.tour = e.target.value;
    state.tourIndex = 0;
    state.tourTimer = 0;
    state.previewingSeq = false;
    state.labActive = false;
    if (state.tour !== 'single') {
      state.playing = true;
      const list = getTourList(state.tour);
      selectElement(list[0], { transition: 'morph' });
    } else {
      state.playing = false;
    }
    syncPlayBtn();
  });

  // HUD buttons
  $('#avBtnAspect').addEventListener('click', () => {
    const order = ['9:16', '16:9', '1:1'];
    applyAspect(order[(order.indexOf(state.aspect) + 1) % order.length]);
  });
  $('#avBtnReset').addEventListener('click', () => engine.resetCamera());
  const setFsUi = isFs => {
    $('#avBtnFull').textContent = isFs ? 'Exit' : 'Full';
    $('#avBtnFull').title = isFs ? 'Exit fullscreen' : 'Toggle fullscreen';
    $('#avBtnAspect').hidden = isFs;
    syncStageResolution();
    setTimeout(syncStageResolution, 120);
  };
  const togglePseudoFs = on => {
    const wrap = $('#avFrameWrap');
    wrap.classList.toggle('is-pseudo-fs', on);
    document.body.style.overflow = on ? 'hidden' : '';
    setFsUi(on);
  };
  $('#avBtnFull').addEventListener('click', () => {
    const wrap = $('#avFrameWrap');
    const nativeFs = document.fullscreenElement === wrap || document.webkitFullscreenElement === wrap;
    const pseudoFs = wrap.classList.contains('is-pseudo-fs');
    if (nativeFs) {
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
    } else if (pseudoFs) {
      togglePseudoFs(false);
    } else {
      const req = wrap.requestFullscreen || wrap.webkitRequestFullscreen;
      if (req) {
        try {
          const ret = req.call(wrap);
          if (ret && typeof ret.catch === 'function') {
            ret.catch(() => togglePseudoFs(true));
          } else {
            // Embedded webviews can silently ignore non-promise requestFullscreen
            setTimeout(() => {
              if (!document.fullscreenElement && !document.webkitFullscreenElement && !wrap.classList.contains('is-pseudo-fs')) {
                togglePseudoFs(true);
              }
            }, 80);
          }
        } catch {
          togglePseudoFs(true);
        }
      } else {
        togglePseudoFs(true);
      }
    }
  });
  const onFsChange = () => {
    const wrap = $('#avFrameWrap');
    const isFs = document.fullscreenElement === wrap || document.webkitFullscreenElement === wrap;
    if (isFs) wrap.classList.remove('is-pseudo-fs');
    document.body.style.overflow = (isFs || wrap.classList.contains('is-pseudo-fs')) ? 'hidden' : '';
    setFsUi(isFs || wrap.classList.contains('is-pseudo-fs'));
  };
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);
  window.addEventListener('resize', () => syncStageResolution());
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => syncStageResolution());
    ro.observe($('#avFrameWrap'));
  }
  $('#avSnapPng').addEventListener('click', () => {
    const el = state.byZ.get(state.currentZ);
    const a = document.createElement('a');
    a.download = `atomverse-${el ? `${el.z}-${el.symbol}` : 'orbital'}.png`;
    a.href = stageCanvas.toDataURL('image/png');
    a.click();
  });

  // Dossier actions
  $('#avSaveEl').addEventListener('click', () => {
    if (state.saved.has(state.currentZ)) state.saved.delete(state.currentZ);
    else state.saved.add(state.currentZ);
    saveStorage(STORAGE_SAVED, [...state.saved]);
    updateDossier(state.byZ.get(state.currentZ));
    applyTableFilters();
  });
  $('#avBtnCompare').addEventListener('click', () => {
    state.cmpA = state.currentZ;
    $('#avCmpA').value = String(state.currentZ);
    renderComparison();
    $('#avCompareBox').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $('#avBtnToLab').addEventListener('click', () => {
    const el = state.byZ.get(state.currentZ);
    if (el) {
      state.lab.n = Math.min(7, el.valenceN || 1);
      state.lab.l = Math.min(3, el.valenceL || 0);
      state.lab.m = 0;
      syncLabControls(true);
    }
    $('#avLabSec').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('#avBtnAddScene').addEventListener('click', () => {
    const p = activeProject();
    const el = state.byZ.get(state.currentZ);
    if (!p || !el) return;
    p.scenes.push({ id: `sc-${Date.now()}`, z: el.z, duration: 2.2, transition: 'morph', caption: `${el.name} — ${el.valence}` });
    persistProjects();
    renderTimeline();
    $('#avStudioSec').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // 3D Rendering Controls
  $('#avRenderMode').addEventListener('change', e => engine.setOptions({ mode: e.target.value }));
  $('#avRadiusConv').addEventListener('change', e => {
    engine.setOptions({ radiusConvention: e.target.value });
    updateDossier(state.byZ.get(state.currentZ));
  });
  $('#avColorMode').addEventListener('change', e => engine.setOptions({ colorMode: e.target.value }));
  $('#avQuality').addEventListener('change', e => {
    engine.setOptions({ quality: e.target.value });
    applyAspect(state.aspect);
  });
  $('#avSpeed').addEventListener('input', e => {
    const v = Number(e.target.value);
    $('#avSpeedOut').textContent = `${v.toFixed(1)}×`;
    engine.setOptions({ speed: v });
  });
  $('#avShellOp').addEventListener('input', e => {
    const v = Number(e.target.value);
    $('#avOpOut').textContent = `${Math.round(v * 100)}%`;
    engine.setOptions({ shellOpacity: v });
  });
  $('#avDensity').addEventListener('input', e => {
    const v = Number(e.target.value);
    $('#avDensOut').textContent = `${v.toFixed(1)}×`;
    engine.setOptions({ particleDensity: v });
  });
  const bindToggle = (id, key) => {
    $(id).addEventListener('click', e => {
      const next = e.currentTarget.getAttribute('aria-pressed') !== 'true';
      e.currentTarget.setAttribute('aria-pressed', String(next));
      engine.setOptions({ [key]: next });
    });
  };
  bindToggle('#avTogShells', 'showShells');
  bindToggle('#avTogOrbitals', 'showOrbitals');
  bindToggle('#avTogNucleus', 'showNucleus');
  bindToggle('#avTogComets', 'showComets');

  // Table Filters
  $('#avSearch').addEventListener('input', e => { state.filter.q = e.target.value; applyTableFilters(); });
  $('#avFilterCat').addEventListener('change', e => { state.filter.cat = e.target.value; applyTableFilters(); });
  $('#avFilterPeriod').addEventListener('change', e => { state.filter.period = e.target.value; applyTableFilters(); });
  $('#avFilterGroup').addEventListener('change', e => { state.filter.group = e.target.value; applyTableFilters(); });
  $$('.av-blk-btn').forEach(b => b.addEventListener('click', () => {
    $$('.av-blk-btn').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    state.filter.block = b.dataset.block;
    applyTableFilters();
  }));
  $('#avFilterExc').addEventListener('click', e => {
    state.filter.exc = !state.filter.exc;
    e.currentTarget.setAttribute('aria-pressed', String(state.filter.exc));
    applyTableFilters();
  });
  $('#avFilterSaved').addEventListener('click', e => {
    state.filter.saved = !state.filter.saved;
    e.currentTarget.setAttribute('aria-pressed', String(state.filter.saved));
    applyTableFilters();
  });
  $('#avTableColorMode').addEventListener('change', e => {
    $('#avPtable').dataset.colorMode = e.target.value;
    updatePtPreview(state.byZ.get(state.currentZ));
  });
  $('#avFilterReset').addEventListener('click', () => {
    state.filter = { q: '', cat: 'all', period: 'all', group: 'all', block: 'all', exc: false, saved: false };
    $('#avSearch').value = '';
    $('#avFilterCat').value = 'all';
    $('#avFilterPeriod').value = 'all';
    $('#avFilterGroup').value = 'all';
    $$('.av-blk-btn').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.block === 'all')));
    $('#avFilterExc').setAttribute('aria-pressed', 'false');
    $('#avFilterSaved').setAttribute('aria-pressed', 'false');
    applyTableFilters();
  });
  // Keyboard navigation shortcuts (ignored while typing in form controls)
  document.addEventListener('keydown', e => {
    const tag = (e.target && e.target.tagName) || '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || e.target?.isContentEditable) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); $('#avNext').click(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); $('#avPrev').click(); }
    else if (e.key === ' ') { e.preventDefault(); $('#avPlayPause').click(); }
    else if (e.key === 'r' || e.key === 'R') { engine?.resetCamera(); }
    else if (e.key === 'f' || e.key === 'F') { $('#avBtnFull').click(); }
    else if (e.key === 'Escape' && $('#avFrameWrap').classList.contains('is-pseudo-fs')) { togglePseudoFs(false); }
  });
  $('#avCmpA').addEventListener('change', e => { state.cmpA = Number(e.target.value); renderComparison(); });
  $('#avCmpB').addEventListener('change', e => { state.cmpB = Number(e.target.value); renderComparison(); });

  // Orbital Lab
  $('#avLabN').addEventListener('input', e => { state.lab.n = Number(e.target.value); syncLabControls(state.labActive); });
  $('#avLabL').addEventListener('input', e => { state.lab.l = Number(e.target.value); syncLabControls(state.labActive); });
  $('#avLabM').addEventListener('input', e => { state.lab.m = Number(e.target.value); syncLabControls(state.labActive); });
  $('#avLabThr').addEventListener('input', e => { state.lab.threshold = Number(e.target.value); syncLabControls(state.labActive); });
  $('#avLabActivate').addEventListener('click', () => {
    syncLabControls(true);
    $('#avStageSec').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $$('[data-nlm]').forEach(b => b.addEventListener('click', () => {
    const [n, l, m] = b.dataset.nlm.split(',').map(Number);
    state.lab.n = n; state.lab.l = l; state.lab.m = m;
    $('#avLabN').value = String(n);
    syncLabControls(true);
  }));

  // Video Studio
  $('#avProjSelect').addEventListener('change', e => {
    state.activeProjId = e.target.value;
    renderProjectsDropdown();
  });
  $('#avProjName').addEventListener('input', e => {
    const p = activeProject();
    if (p) { p.name = e.target.value; persistProjects(); renderProjectsDropdown(); }
  });
  $('#avProjNew').addEventListener('click', () => {
    const p = {
      id: `proj-${Date.now()}`,
      name: `Custom Sequence ${state.projects.length + 1}`,
      res: '720x1280', fps: 30, audio: 'synth', showSubs: true, brandText: '',
      scenes: [{ id: `sc-${Date.now()}`, z: state.currentZ, duration: 2.5, transition: 'morph', caption: '' }]
    };
    state.projects.unshift(p);
    state.activeProjId = p.id;
    persistProjects();
    renderProjectsDropdown();
  });
  $('#avProjSave').addEventListener('click', () => {
    const p = activeProject();
    if (!p) return;
    p.res = $('#avExportRes').value;
    p.fps = Number($('#avExportFps').value);
    p.audio = $('#avAudioMode').value;
    p.showSubs = $('#avShowSubs').checked;
    p.brandText = $('#avBrandText').value.trim();
    persistProjects();
    $('#avProjSave').textContent = 'Saved ✓';
    setTimeout(() => { $('#avProjSave').textContent = 'Save'; }, 1200);
  });
  $('#avProjDup').addEventListener('click', () => {
    const p = activeProject();
    if (!p) return;
    const copy = JSON.parse(JSON.stringify(p));
    copy.id = `proj-${Date.now()}`;
    copy.name = `${p.name} (copy)`;
    state.projects.unshift(copy);
    state.activeProjId = copy.id;
    persistProjects();
    renderProjectsDropdown();
  });
  $('#avProjDel').addEventListener('click', () => {
    if (state.projects.length <= 1) return;
    state.projects = state.projects.filter(p => p.id !== state.activeProjId);
    state.activeProjId = state.projects[0].id;
    persistProjects();
    renderProjectsDropdown();
  });
  $('#avAudioFile').addEventListener('change', e => {
    const f = e.target.files?.[0];
    if (f) {
      if (state.audioUrl) URL.revokeObjectURL(state.audioUrl);
      state.audioUrl = URL.createObjectURL(f);
      $('#avAudioMode').value = 'upload';
    }
  });
  $('#avBtnPushScene').addEventListener('click', () => {
    const p = activeProject();
    const el = state.byZ.get(Number($('#avAddElSelect').value));
    if (!p || !el) return;
    p.scenes.push({ id: `sc-${Date.now()}`, z: el.z, duration: 2.2, transition: 'morph', caption: `${el.name} — ${el.valence}` });
    persistProjects(); renderTimeline();
  });
  const loadPack = (zs, dur, trans = 'morph') => {
    const p = activeProject();
    if (!p) return;
    p.scenes = zs.map(z => {
      const el = state.byZ.get(z);
      return { id: `sc-${z}-${Math.random().toString(36).slice(2, 5)}`, z, duration: z === 118 && zs.length > 50 ? 4.5 : dur, transition: trans, caption: zs.length > 50 ? '' : `${el.name} — ${el.valence}` };
    });
    persistProjects(); renderTimeline();
  };
  $('#avBtnPack19').addEventListener('click', () => loadPack(state.meta.highlightSequence19, 2.5, 'morph'));
  $('#avBtnPack118').addEventListener('click', () => loadPack(state.elements.map(e => e.z), 0.47, 'morph'));
  $('#avBtnPackExc').addEventListener('click', () => loadPack(state.elements.filter(e => e.exceptional).map(e => e.z), 2.2, 'orbital'));
  $('#avBtnPackRand').addEventListener('click', () => {
    const pool = [...Array(118).keys()].map(i => i + 1).sort(() => Math.random() - 0.5).slice(0, 12).sort((a, b) => a - b);
    loadPack(pool, 2.2, 'pulse');
  });

  $('#avPreviewSeq').addEventListener('click', () => {
    const p = activeProject();
    if (!p || !p.scenes.length) return;
    state.labActive = false;
    state.playing = false;
    state.previewingSeq = true;
    state.seqIdx = 0;
    state.seqTime = 0;
    selectElement(p.scenes[0].z, { transition: p.scenes[0].transition });
    if ($('#avAudioMode').value === 'synth') startAmbientSynth();
    syncPlayBtn();
    $('#avStageSec').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('#avRenderVideo').addEventListener('click', renderAndExportVideo);
  $('#avCancelRender').addEventListener('click', () => { state.cancelExport = true; });
  $('#avExportJson').addEventListener('click', () => {
    const p = activeProject();
    const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `atomverse-${p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
  });
  $('#avCopyFfmpeg').addEventListener('click', () => {
    const p = activeProject();
    const txt = [
      '# Transcode any exported ATOMVERSE WebM into crisp H.264 MP4 (faststart, BT.709):',
      `ffmpeg -i input.webm -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 192k "atomverse-${p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.mp4"`,
      '',
      `# Project: ${p.name} (${p.scenes.length} scenes, ${p.res}, ${p.fps} fps)`
    ].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
    a.download = 'atomverse-ffmpeg-recipe.sh';
    a.click();
  });

  // Grounded AI Science Assistant & Script Generator
  $$('.av-lvl-btn').forEach(b => b.addEventListener('click', () => {
    $$('.av-lvl-btn').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    state.aiLevel = b.dataset.level;
  }));
  $$('.av-q-chip').forEach(b => b.addEventListener('click', () => {
    $('#avAiInput').value = b.textContent;
    answerScienceQuery(b.textContent);
  }));
  $('#avAiSend').addEventListener('click', () => answerScienceQuery($('#avAiInput').value));
  $('#avAiInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') answerScienceQuery($('#avAiInput').value);
  });
  $('#avGenScript').addEventListener('click', () => {
    const out = buildNarrationScript();
    $('#avScriptBox').value = out.text;
  });
  $('#avCopyScript').addEventListener('click', () => {
    const txt = $('#avScriptBox').value || buildNarrationScript().text;
    $('#avScriptBox').value = txt;
    const say = (msg, ms) => {
      $('#avCopyScript').textContent = msg;
      setTimeout(() => { $('#avCopyScript').textContent = 'Copy Script'; }, ms);
    };
    // The browser may refuse the clipboard. Then select the text, so it can be copied by hand.
    const byHand = () => { $('#avScriptBox').select(); say('Selected: copy it now', 2600); };
    if (!navigator.clipboard) { byHand(); return; }
    navigator.clipboard.writeText(txt).then(() => say('Copied ✓', 1200), byHand);
  });
  $('#avDownSrt').addEventListener('click', () => {
    const srt = buildNarrationScript().srt;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([srt], { type: 'text/plain' }));
    a.download = 'atomverse-captions.srt';
    a.click();
  });

  // Workspace dock active highlight
  const links = $$('.av-dock a');
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        links.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === `#${en.target.id}`));
      }
    });
  }, { rootMargin: '-30% 0px -55% 0px' });
  $$('.av-section').forEach(s => io.observe(s));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

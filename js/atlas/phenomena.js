/* PHENOMENA: The Living Atlas.
   One canvas, two scenes. The map shows Bangladesh with a light for each of its 64 districts; picking one flies
   down to that district's landmark, a model built in Blender (tools/atlas), which then assembles itself brick by
   brick among trees, water and weather. Only the landmark being visited is downloaded. */
import * as THREE from '../../assets/vendor/three.module.js';
import { GLTFLoader } from '../../assets/vendor/three-addons/GLTFLoader.js';
import { DRACOLoader } from '../../assets/vendor/three-addons/DRACOLoader.js';
import { HDRLoader } from '../../assets/vendor/three-addons/HDRLoader.js';
import { Water } from '../../assets/vendor/three-addons/Water.js';
import { makeLife, coverMap, WIND, CLOUD, SOIL, GLOW } from './life.js?v=10';
import { makeSound } from './sound.js?v=10';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ASSET = '../assets/atlas/';
const V = 10;                                   // cache key for the atlas files; raise it when they are rebuilt
const url = (p) => `${ASSET}${p}?v=${V}`;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const bnNum = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);

const stage = $('#phStage');
const canvas = $('#phCanvas');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const small = matchMedia('(max-width: 760px)').matches || (navigator.maxTouchPoints > 1 && innerWidth < 1100);

const TEXT = {
  en: { all: 'All Bangladesh', eyebrow: 'The Living Atlas', title: 'Bangladesh', find: 'Find a district', none: 'No district by that name', sub: '64 districts, 64 landmarks. Choose a light on the map.', flat: '64 districts, 64 landmarks. Your browser cannot show the 3D scene, so choose a district to see its picture.', map: 'Map', tour: 'Tour', stop: 'Stop tour', prev: 'Previous', next: 'Next',
    rebuild: 'Build again', load: 'Bringing in', district: 'District', division: 'Division', loose: 'Drawn mainly from written descriptions, so the details are an interpretation.', near: 'A likeness modelled by hand from photographs, not a survey.', full: 'Full screen', sound: 'Nature sounds', day: 'Day', golden: 'Golden hour', dusk: 'Dusk', night: 'Night', districts: 'districts' },
  bn: { all: 'পুরো বাংলাদেশ', eyebrow: 'জীবন্ত মানচিত্র', title: 'বাংলাদেশ', find: 'জেলা খুঁজুন', none: 'এই নামে জেলা নেই', sub: '৬৪ জেলা, ৬৪ নিদর্শন। ম্যাপের যেকোনো আলো বেছে নিন।', flat: '৬৪ জেলা, ৬৪ নিদর্শন। এই ব্রাউজারে 3D দৃশ্য দেখানো যাচ্ছে না, তাই ছবি দেখতে একটি জেলা বেছে নিন।', map: 'ম্যাপ', tour: 'ভ্রমণ', stop: 'ভ্রমণ থামান', prev: 'আগেরটি', next: 'পরেরটি',
    rebuild: 'আবার গড়ুন', load: 'আসছে', district: 'জেলা', division: 'বিভাগ', loose: 'মূলত লিখিত বর্ণনা থেকে আঁকা, তাই খুঁটিনাটি কিছুটা কল্পিত।', near: 'ছবি দেখে হাতে গড়া প্রতিরূপ, মাপজোখ করা জরিপ নয়।', full: 'বড় পর্দা', sound: 'প্রকৃতির শব্দ', day: 'দিন', golden: 'সোনালি বিকেল', dusk: 'গোধূলি', night: 'রাত', districts: 'টি জেলা' }
};

let lang = 'en';
let atlas, mapData, mats, sites = [];
let current = null;                            // slug on stage, or null for the map
let touring = false, tourTimer = 0;

/* ------------------------------------------------------------------ words on the page */
const ui = {
  eyebrow: $('#phEyebrow'), title: $('#phTitle'), alt: $('#phTitleAlt'), era: $('#phEra'), note: $('#phNote'), fine: $('#phFine'),
  load: $('#phLoad'), loadText: $('#phLoadText'), bar: $('#phLoadBar'), veil: $('#phVeil'), tip: $('#phTip'), chips: $('#phChips'), grid: $('#phGrid'), live: $('#phLive')
};
const bySlug = (s) => sites.find((q) => q.slug === s);
const divOf = (s) => atlas.divs.find((d) => d.slug === s);

function say() {
  const t = TEXT[lang], o = lang === 'en' ? 'bn' : 'en', s = bySlug(current);
  stage.classList.toggle('is-site', !!s);
  stage.lang = lang;
  if (!s) {
    const d = view.div && divOf(view.div), list = d ? sites.filter((q) => q.div === d.slug) : [];
    ui.eyebrow.textContent = d ? (lang === 'bn' ? `${bnNum(list.length)}টি জেলা` : `${list.length} districts`) : t.eyebrow;
    ui.title.textContent = d ? d[lang] : t.title; ui.alt.textContent = d ? d[o] : TEXT[o].title;
    ui.era.textContent = ''; ui.note.textContent = d ? list.map((q) => q[lang]).join(', ') : stage.classList.contains('no-gl') ? t.flat : t.sub; ui.fine.textContent = '';
  } else {
    const bn = lang === 'bn', d = divOf(s.div), n = sites.indexOf(s) + 1;
    ui.eyebrow.textContent = bn ? `${bnNum(n)}/৬৪ · ${s.bn} জেলা · ${d.bn} বিভাগ` : `${n}/64 · ${s.en} District · ${d.en} Division`;
    ui.title.textContent = bn ? s.nameBn : s.name; ui.alt.textContent = bn ? s.name : s.nameBn;
    ui.era.textContent = bn ? s.eraBn : s.era; ui.note.textContent = bn ? s.noteBn : s.note;
    ui.fine.textContent = s.loose ? t.loose : t.near;
  }
  ui.alt.lang = o; ui.title.lang = lang;
  $$('[data-t]').forEach((e) => { const k = e.dataset.t === 'tour' && touring ? 'stop' : e.dataset.t; e.textContent = t[k]; });
  $$('[data-tl]').forEach((e) => { e.setAttribute('aria-label', t[e.dataset.tl]); e.title = t[e.dataset.tl]; });
  $$('.ph-chip', ui.chips).forEach((c) => {
    const d = c.dataset.div;
    c.lastChild.textContent = d ? divOf(d)[lang] : t.all;
    const on = d ? s?.div === d || (!s && view.div === d) : !s && !view.div;
    c.classList.toggle('is-active', on); c.setAttribute('aria-pressed', on);
  });
  $$('.ph-card').forEach((c) => c.classList.toggle('is-active', c.dataset.slug === current));
  $('#phLang').setAttribute('aria-pressed', lang === 'bn');
  $('#phFind').placeholder = t.find; $('#phFind').setAttribute('aria-label', t.find);
}
const view = { div: null };

function buildLists(show = go, pick = (d) => (d ? pickDivision(d) : go(null))) {
  const mk = (div, num, label) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ph-chip'; if (div) b.dataset.div = div;
    const i = document.createElement('span'); i.className = 'ph-chip-num'; i.textContent = num;
    b.append(i, document.createElement('span')); b.lastChild.textContent = label;
    b.addEventListener('click', () => { stopTour(); pick(div); });
    ui.chips.append(b);
  };
  mk(null, '64', 'All Bangladesh');
  for (const d of atlas.divs) mk(d.slug, sites.filter((s) => s.div === d.slug).length, d.en);
  // find a district by its English or Bangla name, or by its landmark
  const find = $('#phFind'), names = $('#phNames');
  for (const s of sites) for (const v of [s.en, s.bn]) { const o = document.createElement('option'); o.value = v; o.label = v === s.en ? s.name : s.nameBn; names.append(o); }
  const seek = (loose) => {
    const q = find.value.trim().toLowerCase(); if (!q) return;
    const has = (s, f) => [s.en, s.bn, s.name, s.nameBn].some((v) => f(v.toLowerCase()));
    const s = sites.find((x) => has(x, (v) => v === q)) || (loose && (sites.find((x) => has(x, (v) => v.startsWith(q))) || sites.find((x) => has(x, (v) => v.includes(q)))));
    find.setCustomValidity(s || !loose ? '' : TEXT[lang].none);
    if (s) { find.value = ''; find.blur(); stopTour(); show(s.slug); } else if (loose) find.reportValidity();
  };
  find.addEventListener('input', () => { find.setCustomValidity(''); });
  find.addEventListener('change', () => seek(false));
  $('#phSeek').addEventListener('submit', (e) => { e.preventDefault(); seek(true); });
  $$('.ph-card').forEach((c) => c.addEventListener('click', (e) => {
    e.preventDefault(); stopTour(); show(c.dataset.slug);
    stage.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'center' });
  }));
}

/* ------------------------------------------------------------------ renderer */
let renderer, camera, dpr, sharp;
let envs = {}, skies = {}, dome, sun, fill, lamps = [];
const mapScene = new THREE.Scene(), siteScene = new THREE.Scene();
const U = {                                    // values every landmark shader shares
  uTime: { value: 0 }, uReveal: { value: 1e4 }, uBand: { value: 2 }, uNight: { value: 0 }, uWind: { value: 1 }, uSee: { value: new THREE.Vector4() }
};
const gltf = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('../assets/vendor/three-addons/draco/'));
const pics = new THREE.LoadingManager(); let picsBusy = false, picsDone = []; pics.onStart = () => { picsBusy = true; }; pics.onLoad = () => { picsBusy = false; picsDone.splice(0).forEach((f) => f()); };
const picsReady = (ms) => (picsBusy ? Promise.race([new Promise((ok) => picsDone.push(ok)), wait(ms)]) : Promise.resolve());   // so the curtain does not lift on black walls or an empty sky
const texLoader = new THREE.TextureLoader(pics);
const texCache = {}, matCache = {};

function tex(name, kind) {
  const k = `${name}_${kind}`;
  if (!texCache[k]) {
    const t = texLoader.load(url(`tex/${k}.webp`), () => { dirty = 3; });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.flipY = false;
    t.anisotropy = small ? 2 : 8;
    if (kind === 'col') t.colorSpace = THREE.SRGBColorSpace;
    texCache[k] = t;
  }
  return texCache[k];
}

/* The build-up effect. Everything above a rising line is hidden; pieces just above it hang in the air and
   drop into place, and the line itself glows. Windows light up at night from the same patch. */
const RISE = [`#include <common>
      uniform float uReveal,uBand,uTime; varying vec3 vW;
      float hs(vec3 p){return fract(sin(dot(floor(p),vec3(12.9898,78.233,37.719)))*43758.5453);}`,
`#include <begin_vertex>
      vW=(modelMatrix*vec4(position,1.)).xyz;
      float up=smoothstep(uReveal-uBand*.35,uReveal+uBand,vW.y);
      float hh=hs(vW*.55);
      transformed+=vec3(sin(hh*40.)*.35,1.1+hh*1.6,cos(hh*31.)*.35)*up*up*uBand*.55;`,
`uniform float uReveal,uBand,uTime,uNight; varying vec3 vW;
      float hf(vec3 p){return fract(sin(dot(floor(p),vec3(12.9898,78.233,37.719)))*43758.5453);}`,
`float ed=vW.y-uReveal-uBand*(hf(vW*2.3)*.9-.2); if(ed>uBand*.45)discard;`];
let riseShade;                                 // the shadow grows with the walls; without this a finished shadow waits on empty ground
function riseShadow() {
  if (riseShade) return riseShade;
  riseShade = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  riseShade.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', RISE[0]).replace('#include <begin_vertex>', RISE[1]);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${RISE[2]}`).replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${RISE[3]}`);
  };
  riseShade.customProgramCacheKey = () => 'rise';
  return riseShade;
}
/* What sun and rain do to a wall: uneven colour, dark runs under ledges, damp rising from the ground, and moss on top. */
const AGE = { aged: 1, oldbrick: 0.9, brick: 0.75, stone: 0.75, tile: 0.8, redbrick: 0.5, terra: 0.5, paving: 0.6, plaster: 0.5, concrete: 0.5, tin: 0.45, wood: 0.4, paint: 0.2, marble: 0.14 };
const SOFT = new Set(['aged', 'plaster', 'concrete', 'marble']);   // textures without courses, so two sizes can be laid over each other to hide the repeat
const WEATHER = (k) => `#include <color_fragment>
      { vec3 a=abs(normalize(vN)); float side=smoothstep(.38,.62,a.x/(a.x+a.z+1e-4)), up=1.-smoothstep(.25,.7,a.y);
      float big=mix(vn(vW.xy*vec2(.23,.31)),vn(vW.zy*vec2(.23,.31)+4.),side)*.6+mix(vn(vW.xy*vec2(.9,1.1)),vn(vW.zy*vec2(.9,1.1)+9.),side)*.4;
      float run=mix(vn(vW.xy*vec2(2.7,.20))*vn(vW.xy*vec2(.8,.11)+3.),vn(vW.zy*vec2(2.7,.20)+6.)*vn(vW.zy*vec2(.8,.11)+8.),side);
      float drip=smoothstep(.26,.58,run)*up, damp=exp(-max(0.,vW.y)*.85)*up*(.45+.75*big), moss=smoothstep(.52,.78,big)*smoothstep(.45,.9,normalize(vN).y);
      vec3 c=diffuseColor.rgb*mix(1.,.80+.36*big,K); c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*vec3(1.16,.98,.80),.30*K*(.5+big));      // years of dust take the edge off fresh colour
     
      c=mix(c,c*vec3(.50,.47,.41),drip*K*.62); c=mix(c,c*vec3(.44,.46,.35),clamp(damp,0.,1.)*K*.72);
      diffuseColor.rgb=mix(c,vec3(.085,.105,.036)*(.6+big),moss*K*.42); }`.replaceAll('K', k.toFixed(2));
function buildable(m, d = {}, age = 0, soft = false) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', RISE[0])
      .replace('#include <begin_vertex>', `${RISE[1]}
      ${age ? 'vN=mat3(modelMatrix)*objectNormal;' : ''}
      ${d.flag ? 'float fw=uv.x; transformed.z+=sin(uTime*4.+uv.x*6.)*.28*fw; transformed.y+=sin(uTime*3.+uv.x*5.)*.06*fw;' : ''}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${RISE[2]}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${RISE[3]}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance+=vec3(1.,.55,.16)*2.4*exp(-abs(ed+uBand*.12)*5./uBand)*step(-1e3,ed)*step(uReveal,5e3);
      ${d.window ? 'float on=hf(vW*.33+7.); totalEmissiveRadiance+=vec3(1.,.56,.2)*smoothstep(.2,.95,uNight)*(.25+on*1.05);' : ''}
      ${d.flag ? 'vec2 q=(vMapUvF-vec2(.45,.5))*vec2(10.,6.); diffuseColor.rgb=mix(vec3(0.,.145,.077),vec3(.905,.023,.053),smoothstep(2.05,1.95,length(q)));' : ''}`);
    if (age) {
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vN; void main() {');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec3 vN;
      float vh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(vh(i),vh(i+vec2(1,0)),f.x),mix(vh(i+vec2(0,1)),vh(i+vec2(1,1)),f.x),f.y);}
      void main() {`).replace('#include <color_fragment>', WEATHER(age));
      if (soft) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'diffuseColor*=mix(texture2D(map,vMapUv),texture2D(map,mat2(.8,.6,-.6,.8)*vMapUv*.37+.31),.55);');
    }
    if (d.flag) {
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec2 vMapUvF; void main() { vMapUvF=uv;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec2 vMapUvF; void main() {');
    }
  };
  m.customProgramCacheKey = () => `b${d.window ? 1 : 0}${d.flag ? 1 : 0}${age}${soft}`;
  return m;
}

function landMat(name) {
  if (matCache[name]) return matCache[name];
  const d = mats[name] || {};
  const o = { vertexColors: true, roughness: d.rough ?? 0.8, metalness: d.metal ?? 0, side: THREE.DoubleSide, color: d.color || '#fff' };
  if (d.tex) {
    o.map = tex(d.tex, 'col'); o.normalMap = tex(d.tex, 'nor');
    o.normalScale = new THREE.Vector2(d.normal ?? 1, d.normal ?? 1);
  }
  if (d.flag) { o.defines = { USE_UV: '' }; }
  const m = buildable(new THREE.MeshStandardMaterial(o), d, AGE[name] || 0, SOFT.has(name));
  if (d.flag) m.defines = { ...m.defines, USE_UV: '' };
  return (matCache[name] = m);
}

/* ------------------------------------------------------------------ sky and light */
const MOODS = {
  day:    { sky: 'day',    exp: 0.92, env: 0.68, sun: '#fff0d6', si: 3.7, el: 42, fog: '#b9c8cf', tint: [1, 1, 1], stars: 0, night: 0, water: '#2e5648' },
  golden: { sky: 'golden', exp: 0.94, env: 0.62, sun: '#ffb670', si: 5.0, el: 21, fog: '#d8c3a6', tint: [1.10, 0.95, 0.80], stars: 0, night: 0.1, water: '#3b5644' },
  dusk:   { sky: 'dusk',   exp: 0.95, env: 0.38, sun: '#ff8f5c', si: 2.0, el: 10, fog: '#7f7690', tint: [0.80, 0.68, 0.80], stars: 0.25, night: 0.75, water: '#2a3a44' },
  night:  { sky: 'day',    exp: 1.05, env: 0.12, sun: '#a9c0ff', si: 1.0, el: 40, fog: '#101c31', tint: [0.07, 0.11, 0.21], stars: 1, night: 1, water: '#081522' }
};
let mood = 'day';
const now = { exp: 1, env: 0.7, si: 3, el: 46, stars: 0, night: 0, mix: 1, sun: new THREE.Color('#fff'), fog: new THREE.Color('#b9cbd8'), tint: new THREE.Vector3(1, 1, 1), water: new THREE.Color('#24505a') };
const SUN_AZ = -0.62;                          // sunlight comes over the left shoulder

function loadSky(name) {
  if (skies[name]) return skies[name];
  const t = texLoader.load(url(`hdri/${name}.webp`), () => { dirty = 3; });
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 1;
  t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;   // mipmaps would leave a thin seam where the picture wraps round
  new HDRLoader().load(url(`hdri/${name}.hdr`), (h) => {
    h.mapping = THREE.EquirectangularReflectionMapping;
    const p = new THREE.PMREMGenerator(renderer);
    envs[name] = p.fromEquirectangular(h).texture;
    h.dispose(); p.dispose(); applyEnv(); dirty = 3;
  });
  return (skies[name] = t);
}
function applyEnv() { const e = envs[MOODS[mood].sky] || envs.day; if (e) siteScene.environment = mapScene.environment = e; }

function makeSky() {
  dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { a: { value: loadSky('day') }, b: { value: loadSky('day') }, mixv: { value: 1 }, tint: { value: now.tint }, stars: U.uNight, sv: { value: 0 }, fogc: { value: now.fog }, uTime: U.uTime },
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform sampler2D a,b; uniform float mixv,sv,uTime; uniform vec3 tint,fogc;
      float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
      void main(){ vec3 n=normalize(d);   // turned so the low sun glows behind the building
        vec2 uv=vec2(atan(n.z,n.x)/6.2831853+.5+.40+uTime*.00035,asin(clamp(n.y,0.002,1.))/1.5707963);
        vec3 c=mix(texture2D(a,uv).rgb,texture2D(b,uv).rgb,mixv)*tint;
        c=mix(fogc,c,smoothstep(-.01,.06,n.y));
        vec3 q=floor(n*190.); float s=h(q); float tw=.6+.4*sin(uTime*2.+s*90.);
        c+=vec3(.95,.97,1.)*step(.9972,s)*sv*tw*smoothstep(.04,.3,n.y)*smoothstep(.75,.2,length(fract(n*190.)-.5));
        gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
      }`.replace('#include <colorspace_fragment>', '\n#include <colorspace_fragment>\n')
  }));
  dome.frustumCulled = false; dome.renderOrder = -10;
  siteScene.add(dome);
  siteScene.fog = new THREE.Fog('#b9cbd8', 100, 900);
  sun = new THREE.DirectionalLight('#fff', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
  fill = new THREE.HemisphereLight('#cfe0f0', '#6b6a45', 0.35);
  siteScene.add(sun, sun.target, fill);
  for (let i = 0; i < 2; i++) { const l = new THREE.SpotLight('#ffb060', 0, 0, 0.62, 0.9, 1); lamps.push(l); siteScene.add(l, l.target); }
}

function setMood(name, instant) {
  const from = dome.material.uniforms;
  if (MOODS[name].sky !== MOODS[mood].sky || instant) {
    from.a.value = loadSky(MOODS[mood].sky); from.b.value = loadSky(MOODS[name].sky); now.mix = instant ? 1 : 0;
  }
  mood = name; applyEnv();
  if (instant || reduce.matches) easeMood(1);
  shadowDirty = 40;
  $$('[data-mood]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mood === name));
  dirty = 5;
}
const _c = new THREE.Color();
function easeMood(k) {
  const m = MOODS[mood];
  for (const p of ['exp', 'env', 'si', 'el', 'stars', 'night']) now[p] = lerp(now[p], m[p], k);
  now.mix = lerp(now.mix, 1, k);
  now.sun.lerp(_c.set(m.sun), k); now.fog.lerp(_c.set(m.fog), k); now.water.lerp(_c.set(m.water), k);
  now.tint.lerp(new THREE.Vector3(...m.tint), k);
  const u = dome.material.uniforms;
  u.mixv.value = now.mix; u.sv.value = now.stars; U.uNight.value = now.night;
  siteScene.environmentIntensity = now.env; fill.intensity = 0.32 * now.env + 0.03;
  sun.color.copy(now.sun); sun.intensity = now.si; siteScene.fog.color.copy(now.fog);
  renderer.toneMappingExposure = now.exp;
  placeSun();
  if (site) {
    lamps.forEach((l) => { l.intensity = site.lit * now.night * now.night * site.R * 7; });
    if (site.water) { site.water.material.uniforms.waterColor.value.copy(now.water); site.water.material.uniforms.sunColor.value.copy(now.sun).multiplyScalar(0.35 * Math.min(1, now.si / 2)); }
  }
}
function placeSun() {
  const R = site ? site.R : 50, c = site ? site.focus : new THREE.Vector3();
  const e = THREE.MathUtils.degToRad(now.el), d = new THREE.Vector3(Math.sin(SUN_AZ) * Math.cos(e), Math.sin(e), Math.cos(SUN_AZ) * Math.cos(e));
  sun.position.copy(c).addScaledVector(d, R * 3.2); sun.target.position.copy(c); sun.target.updateMatrixWorld();
  if (site?.water) site.water.material.uniforms.sunDirection.value.copy(d).normalize();
}

/* ------------------------------------------------------------------ the land around a landmark.
   Model files are x right, y up, z towards the visitor. */
const fbm = (x, y) => Math.sin(x * 1.7 + y * 0.6) * 0.5 + Math.sin(x * 0.9 - y * 1.9 + 1.3) * 0.3 + Math.sin(x * 3.1 + y * 2.7 + 4) * 0.2;
function ground(s, x, z) {
  const e = s.env, r = Math.hypot(x - s.cx, z - s.cz), Rb = s.Rb;
  let h = 0;
  if (e.hill) h -= e.hill * smooth(Rb * 0.98, Rb * 2.7, r);
  if (e.hills) h += e.hills * smooth(Rb * 1.5 + 30, Rb * 3 + 170, r) * (0.62 + 0.5 * fbm(x / 110, z / 110)) * (e.water?.[0] === 'lake' ? smooth(e.water[1] + 4, e.water[1] + 190, Math.abs(x)) : 1);   // hills slope down to a lake instead of ending in a cliff
  h += fbm(x / 23, z / 23) * 0.35 * smooth(Rb * 1.1, Rb * 1.6, r);
  const w = e.water;
  if (w) {
    const dip = (d) => { h = Math.min(h, lerp(h, -4.2, d)); };
    if (w[0] === 'front') dip(smooth(0, 7, z + w[1]) * (1 - smooth(Rb * 1.4 + 40, Rb * 1.4 + 62, z + w[1])) * (1 - smooth(Rb * 1.7 + 10, Rb * 1.7 + 34, Math.abs(x))));
    if (w[0] === 'back') dip(smooth(0, 6, -z - w[1]) * (1 - smooth(48, 58, -z - w[1])));
    if (w[0] === 'moat') dip(smooth(w[1], w[1] + 7, r + fbm(x / 40, z / 40) * 5) * (1 - smooth(w[2] - 14, w[2], r)));
    if (w[0] === 'lake') dip(1 - smooth(w[1] - 6, w[1] + 9, Math.abs(x) + fbm(z / 30, 2) * 9 * smooth(8, 40, Math.abs(z))));
    if (w[0] === 'river') h = -9 + 12 * smooth(520, 700, Math.abs(z));
  }
  if (e.sunk && x > s.lo[0] - 0.2 && x < s.hi[0] + 0.2 && z < 20.3 && z > -20.3) h = -3.6;
  if (e.sunk && Math.abs(x + 8) < 3.1 && z > 20 && z < 26.4) h = -3.6;
  return h;
}

function makeGround(s) {
  const n = small ? 150 : 340, S = Math.max(700, s.R * 13), g = new THREE.PlaneGeometry(2, 2, n, n);
  const p = g.attributes.position;
  const w = (t) => S * (0.26 * t + 0.74 * t * t * t);      // finer near the building
  for (let i = 0; i < p.count; i++) {
    const x = w(p.getX(i)) + s.cx, z = -w(p.getY(i)) + s.cz;
    p.setXYZ(i, x, ground(s, x, z) - 0.02, z);
  }
  if (s.env.sunk) sinkEdges(g, s);
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: tex('grass', 'col'), roughness: 0.96, color: '#b7d69c' });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime; sh.uniforms.uNight = U.uNight; sh.uniforms.uH = { value: s.cover.tex }; sh.uniforms.uR = { value: s.cover.rect }; sh.uniforms.uFld = { value: s.fields }; sh.uniforms.uWet = { value: s.env.water || s.env.sunk ? 1 : 0 }; sh.uniforms.tB = { value: tex('grass2', 'col') }; sh.uniforms.tC = { value: tex('mud', 'col') };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG; uniform sampler2D tB,tC,uH; uniform vec3 uR; uniform float uTime;')
      .replace('#include <map_pars_fragment>', `#include <map_pars_fragment>\n#define tA map\n${SOIL((t, u) => `texture2D(${t},${u}).rgb`)}`)
      .replace('#include <map_fragment>', 'diffuseColor.rgb*=soil(vG.xz,vG.y,texture2D(uH,(vG.xz-uR.xy)*uR.z).ba);');
  };
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  return mesh;
}
/* The Friendship Centre sits below the fields, so the hole in the ground gets clean edges. */
function sinkEdges(g, s) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    if (Math.abs(x) < 34 && Math.abs(z) < 23) p.setY(i, -3.6);
  }
}

let waterNormals;
function ripples() {                           // tileable wave normals, drawn once
  if (waterNormals) return waterNormals;
  const n = 256, H = new Float32Array(n * n), T = Math.PI * 2, waves = [];
  for (let i = 0; i < 26; i++) { const a = Math.random() * T, f = 2 + Math.floor(Math.random() * 15); waves.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), Math.random() * T, 1 / (1 + f * 0.55)]); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let h = 0; for (const [a, b, p, k] of waves) h += k * Math.sin(T * (a * x + b * y) / n + p); H[y * n + x] = h; }
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, gx = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], gy = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x];
    const l = 1 / Math.hypot(gx * 2.4, gy * 2.4, 1);
    d.set([(-gx * 2.4 * l * 0.5 + 0.5) * 255, (-gy * 2.4 * l * 0.5 + 0.5) * 255, (l * 0.5 + 0.5) * 255, 255], i * 4);
  }
  waterNormals = new THREE.DataTexture(d, n, n);
  waterNormals.wrapS = waterNormals.wrapT = THREE.RepeatWrapping; waterNormals.generateMipmaps = true;
  waterNormals.magFilter = THREE.LinearFilter; waterNormals.minFilter = THREE.LinearMipmapLinearFilter; waterNormals.needsUpdate = true;
  return waterNormals;
}

let nature = null;
async function loadNature() {
  if (nature) return nature;
  const g = await gltf.loadAsync(url('models/nature.glb'));
  nature = {};
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    const [item, mat] = (o.name || o.parent.name).split('__');
    const gm = o.geometry; gm.applyMatrix4(o.matrixWorld);
    (nature[item] ||= []).push({ g: gm, mat });
  });
  return nature;
}
const plantMats = {};
function plantMat(mat, kind = 'tree') {        // leaves let light through and move with the wind
  const key = `${mat}|${kind}`; if (plantMats[key]) return plantMats[key];
  const card = mat === 'sprig', leaf = card || mat === 'leaf' || mat === 'petal';
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: mat === 'petal' ? 0.6 : 0.88, side: THREE.DoubleSide, envMapIntensity: card ? 0.95 : 0.9 });
  if (mat === 'bark' || mat === 'wood') { m.map = tex(mat, 'col'); }
  if (card) {                                  // see-through twigs, shaded as one round crown
    m.map = texLoader.load(url('tex/sprig.webp'), () => { dirty = 3; });
    m.map.colorSpace = THREE.SRGBColorSpace; m.map.flipY = false; m.map.anisotropy = 4;
    m.alphaTest = 0.4; m.alphaToCoverage = true;   // soft leaf edges instead of a crawling outline
  }
  const sway = {                               // wl is the wind in the plant's own frame, G how hard it blows here
    tree: `float up=max(0.,position.y-1.); transformed+=wl*up*up*.0021*G*(1.+.35*sin(uTime*1.55+ph));
      ${card ? `float tip=1.-uv.y; vec3 q=position*1.35+ph;              // twigs rock, and the leaves at their ends tremble faster
      transformed+=vec3(sin(uTime*1.7+q.y),.55*sin(uTime*1.35+q.x+q.z),cos(uTime*1.5+q.x))*.075*G;
      transformed+=vec3(sin(uTime*5.1+q.x*2.3+q.z),sin(uTime*6.3+q.z*2.1),cos(uTime*4.7+q.y*2.4))*.072*G*tip*tip;` : ''}
      ${mat === 'leaf' ? `float rr=dot(position.xz,position.xz), fan=atan(position.z,position.x);       // each palm frond lifts and falls by itself
      transformed.y+=sin(uTime*1.9+fan*3.+ph)*rr*.022*G; transformed+=wl*rr*.030*G; transformed.xz+=vec2(-position.z,position.x)*.05*G*sin(uTime*2.6+fan*5.+ph);
      transformed.y+=sin(uTime*7.+position.x*5.+position.z*4.)*.02*G;` : ''}`,
    reed: `float up=position.y; transformed+=wl*up*up*.105*G; transformed.y-=up*up*.035*G*G; transformed.xz+=vec2(sin(uTime*3.3+position.x*9.+ph),cos(uTime*2.9+position.z*9.))*.02*up*G;`,
    float: `transformed.y+=sin(uTime*1.1+position.x*2.1+ph)*.008; transformed.xz+=vec2(sin(uTime*.5+ph),cos(uTime*.43+ph))*.035;`
  }[kind === 'bush' ? 'tree' : kind];
  const aside = kind === 'tree';              // a tree standing between the viewer and the landmark draws down into the grass, so it can be seen from every side
  const move = (sh, shade) => {                // the same movement for the plant and for its shadow
    sh.uniforms.uTime = U.uTime; sh.uniforms.uWind = U.uWind; sh.uniforms.uNight = U.uNight; sh.uniforms.uSee = U.uSee;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${WIND}\n${CLOUD}\n${aside && shade ? 'uniform vec4 uSee;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec2 root=instanceMatrix[3].xz; float ph=root.x*.13+root.y*.17, G=gust(root);
      vec3 wl=normalize(transpose(mat3(instanceMatrix))*vec3(.8,0.,.6));
      ${sway}
      ${shade ? 'vColor.rgb*=cloud(root);' : ''}
      ${aside && shade ? `vec2 toF=uSee.xy-cameraPosition.xz; float along=dot(root-cameraPosition.xz,toF)/max(1.,dot(toF,toF)), off=length(root-cameraPosition.xz-toF*along);
      float room=uSee.z*clamp(along,0.,1.)+8.; transformed*=1.-max((1.-smoothstep(room,room+4.,off))*smoothstep(-.12,-.06,along)*(1.-smoothstep(.68,.8,along)),1.-smoothstep(10.,15.,length(root-cameraPosition.xz)));` : ''}
      #endif`);
  };
  m.onBeforeCompile = (sh) => {
    if (card) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
    if (card) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `diffuseColor*=texture2D(map,vMapUv,-.8);
      { vec2 q=vMapUv*vec2(1536.,768.); float lod=.5*log2(max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q)))); diffuseColor.a*=1.+max(0.,lod)*.20; }`);   // small pictures average leaves with gaps, which would thin distant crowns
    move(sh, true);
    if (leaf) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', GLOW(card ? '.20' : '.14'));
  };
  m.customProgramCacheKey = () => 'p' + key;
  if (leaf && (aside || kind === 'bush')) {               // so the dappled shade on the ground stirs as well
    const s = m.userData.shade = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); if (card) { s.map = m.map; s.alphaTest = 0.4; }
    s.onBeforeCompile = (sh) => move(sh, false); s.customProgramCacheKey = () => 's' + key;
  }
  return (plantMats[key] = m);
}

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const CROWN = { tree: 5.4, mango: 5.4, raintree: 8.8, krishna: 5.8, coco: 4.6, bamboo: 4.4, banana: 2.6 };   // how far the leaves reach from the trunk, in metres
function plant(s, group) {
  const R = rng([...s.slug].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)), spots = {}, dry = s.env.water ? -0.45 : -1e3, e = s.env, river = e.water?.[0] === 'river';
  const put = (k, x, z, sc, far, r = R() * 6.28) => (spots[far ? `${k}|${far === true ? 'far' : far}` : k] ||= []).push([x, z, sc, r]);
  const n = Math.round((e.trees ?? 80) * (small ? 0.9 : 1.9));
  const inside = (x, z, m) => x > s.lo[0] - m && x < s.hi[0] + m && -z > s.lo[1] - m && -z < s.hi[1] + m;
  const clear = (x, z, m) => !inside(x, z, m) && ground(s, x, z) > dry && s.cover.path(x, z) < 0.05;
  const lean = Math.tan(THREE.MathUtils.degToRad(e.az ?? 24)); let tries = 0;
  for (let i = 0; i < n && tries < n * 40; tries++) {
    const a = R() * 6.283, d = s.Rb * (0.75 + 2.7 * R() ** 1.4) + 6 * R(), x = s.cx + Math.cos(a) * d, z = s.cz + Math.sin(a) * d * 0.9;
    const front = z - s.cz > -s.Rb * 0.1;
    const aside = Math.abs(x - s.cx - (z - s.cz) * lean) > s.R * 1.4 + 6 && z - s.cz < s.R * 1.15;      // to the left and right they frame the view
    if ((front && !aside && d < s.R * 3.4 + 14) || !clear(x, z, 5.5)) continue;
    const q = fbm(x / 31 + 3, z / 31) + R() * 0.7, k = q > 0.78 ? 'coco' : q > 0.6 ? 'areca' : q > 0.48 && !e.town ? 'bamboo' : q > 0.24 ? 'mango' : q > -0.05 ? 'tree' : q > -0.38 ? 'raintree' : R() < 0.35 ? 'krishna' : 'mango';
    const sc = k === 'areca' || k === 'coco' ? 0.8 + R() * 0.45 : 0.62 + R() ** 1.5 * 0.85;       // many young trees, a few old giants
    // a wide crown must not grow over the roof, so a slim betel palm stands there instead
    const wide = inside(x, z, (CROWN[k] || 0) * sc + 1.5); put(wide ? 'areca' : k, x, z, sc, d > s.Rb * 1.25 + 9 && 'mid');      // only the nearest trees need every leaf
    if (!wide && k !== 'coco' && R() < 0.62) for (let j = 0; j < 2; j++) { const b = R() * 6.283, g = 1.4 + R() * 2.6, u = x + Math.cos(b) * g, v = z + Math.sin(b) * g; if (clear(u, v, 1.5)) put(!e.town && R() < 0.12 ? 'banana' : 'bush', u, v, 0.55 + R() * 0.8); }   // shrubs fill the shade below
    i++;
  }
  // a few bushes close to the walls and a distant tree line that closes the horizon
  if (!river) {
    for (let i = 0; i < (small ? 12 : 30); i++) {
      const sd = R() < 0.5 ? -1 : 1, x = s.cx + sd * lerp((s.hi[0] - s.lo[0]) / 2 + 1.5, s.Rb * 1.3, R()), z = s.cz + (R() - 0.35) * s.Rb * 1.4;
      if (clear(x, z, 1)) put('bush', x, z, 0.5 + R() * 0.8);
    }
    // village homesteads among their own bamboo, bananas and palms, where the fields begin
    const homes = e.town || e.hill || small ? 0 : e.hills > 20 ? 2 : 5;
    const yards = [];
    for (let i = 0, t = 0; i < homes && t < 90; t++) {
      const a = Math.PI * (1.08 + 0.84 * R()) + (R() < 0.22 ? Math.PI : 0), d = s.R * 3.3 + 34 + R() * (50 + s.R), x = s.cx + Math.cos(a) * d, z = s.cz + Math.sin(a) * d;
      if (ground(s, x, z) < Math.max(dry, -1) || yards.some(([u, v]) => Math.hypot(u - x, v - z) < 40) || Math.sin(a) > 0 && s.cover.path(x, z) > 0) continue;
      yards.push([x, z]); put('bari', x, z, 1, true, Math.atan2(s.cx - x, s.cz - z) + (R() - 0.5) * 0.7);
      for (let j = 0; j < 13; j++) { const b = R() * 6.283, g = 10.5 + R() * 7, k = ['bamboo', 'banana', 'coco', 'mango', 'banana', 'areca'][j % 6], u = x + Math.cos(b) * g, v = z + Math.sin(b) * g; if (ground(s, u, v) > dry && Math.cos(b - a) > -0.75) put(k, u, v, 0.8 + R() * 0.4, true); }
      i++;
    }
    const far = small ? 130 : e.hills > 12 ? Math.min(1700, 900 + e.hills * 20) : 620;
    for (let i = 0, t = 0; i < far && t < far * 6; t++) {
      const a = R() * 6.283, d = (e.hills > 12 ? s.R * (Math.sin(a) > 0.25 ? 3 : 1.9) + 20 : s.R * 3.6 + 45) + R() ** 0.8 * (210 + s.R * 2.4), x = s.cx + Math.cos(a) * d, z = s.cz + Math.sin(a) * d;
      if (ground(s, x, z) < dry || yards.some(([u, v]) => Math.hypot(u - x, v - z) < 14) || (!e.hills && fbm(x / 47 + 2, z / 47) + (d - s.R * 3.6 - 45) / 420 < 0.12 + R() * 0.2)) continue;      // groves, with open fields between them
      put(R() < 0.13 ? 'coco' : 'treef', x, z, (e.hills ? 0.6 : 0.75) + R() ** 1.4 * 0.85, true); i++;
    }
  }
  s.trees = Object.entries(spots).filter(([k]) => /^(tree|mango|raintree|krishna)(\|mid)?$/.test(k)).flatMap(([, l]) => l);   // falling leaves start here
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), Sv = new THREE.Vector3(), hue = new THREE.Color();
  for (const [key, list] of Object.entries(spots)) {
    const [k, far] = key.split('|'), parts = (!far && !small && nature[k + '2']) || nature[k];   // fuller crowns close by
    if (!parts) continue;
    for (const pt of parts) {
      const im = new THREE.InstancedMesh(pt.g, k === 'bari' ? homeMat(pt.mat) : plantMat(pt.mat, k === 'bush' || k === 'banana' ? 'bush' : 'tree'), list.length);
      list.forEach(([x, z, sc, r], i) => im.setMatrixAt(i, M.compose(P.set(x, ground(s, x, z) - 0.1, z), Q.setFromAxisAngle(Y, r), Sv.setScalar(sc))));
      if (pt.mat === 'sprig' || pt.mat === 'leaf') list.forEach(([x, z, , r], i) => im.setColorAt(i, hue.setRGB(0.82 + 0.42 * ((r * 7.3) % 1), 0.90 + 0.22 * ((r * 3.1) % 1), 0.72 + 0.40 * ((r * 5.7) % 1))));   // no two trees the same green
      im.castShadow = !small && far !== 'far'; if (far === 'far') (s.groves ||= []).push(im); if (im.castShadow && im.material.userData.shade) im.customDepthMaterial = im.material.userData.shade; im.receiveShadow = pt.mat !== 'sprig';
      im.frustumCulled = false;
      if (k === 'bush' || k === 'banana' || small) im.layers.set(1);       // left out of the water mirror to save work
      group.add(im);
    }
  }
}
/* ------------------------------------------------------------------ one landmark on stage */
let site = null, shadowDirty = 0, dirty = 3, ticket = 0, coming = null;       // coming: the place being fetched right now
const reveal = { t: 1, dur: 5.2, on: false };

async function makeSite(slug, onProgress, wanted = () => true) {
  const d = bySlug(slug);
  const s = { ...d, group: new THREE.Group(), movers: [] };
  const lo = d.lo, hi = d.hi, f = d.env.focus;
  s.cx = (lo[0] + hi[0]) / 2; s.cz = -(lo[1] + hi[1]) / 2;
  s.Rb = Math.max(12, Math.hypot(hi[0] - lo[0], hi[1] - lo[1]) / 2);
  const wide = hi[0] - lo[0], tall = hi[2] - Math.max(0, lo[2]);
  s.R = f ? f[3] : Math.max(9, wide * 0.56, tall * 0.95, (hi[1] - lo[1]) * 0.5);
  s.focus = f ? new THREE.Vector3(f[0], f[2], -f[1]) : new THREE.Vector3(s.cx, tall * 0.42, s.cz);
  if (d.env.water?.[0] === 'river') { s.Rb = 40; s.R = Math.max(46, tall * 1.75); }   // bridges are seen from close by
  const [model] = await Promise.all([
    gltf.loadAsync(url(`models/${slug}.glb`), (e) => onProgress(e.total ? e.loaded / e.total : 0.5)),
    loadNature()
  ]);
  if (!wanted()) return null;                  // the visitor has already moved on, so skip the heavy part
  model.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.material = landMat((o.material.name || 'x_plaster').replace(/^x_/, '').replace(/\.\d+$/, ''));
    o.castShadow = true; o.receiveShadow = true; o.customDepthMaterial = riseShadow();
  });
  s.model = model.scene; s.group.add(model.scene);
  s.level = d.env.water ? (d.env.water[0] === 'river' ? 0 : -0.75) : undefined;
  s.cover = coverMap(s, ground, small);
  s.fields = new THREE.Vector4(s.cx, s.cz, s.R * (d.env.hills > 12 ? 1.9 : 3.1) + (d.env.hills > 12 ? 16 : 34), d.env.hills > 12 ? -1 : d.env.town || d.env.hill || d.env.hills || d.env.water?.[0] === 'river' ? 0 : 1);
  s.group.add(makeGround(s));
  plant(s, s.group);
  if (d.env.water) {
    const river = d.env.water[0] === 'river', g = new THREE.PlaneGeometry(1, 1);
    const w = new Water(g, { textureWidth: small ? 256 : 640, textureHeight: small ? 256 : 640, waterNormals: ripples(), sunDirection: new THREE.Vector3(0, 1, 0), sunColor: 0xffffff, waterColor: 0x24505a, distortionScale: river ? 1.1 : 0.6, fog: true, alpha: 1 });
    w.material.uniforms.size.value = river ? 3.4 : 7.5;     // how fine the ripples are
    // Inland water is calm: gentler slopes than the open sea this shader was written for, and flatter still far away,
    // where strong ones turn into hard white stripes.
    w.material.fragmentShader = w.material.fragmentShader.replace(/vec3 surfaceNormal = [^;]+;/, `float calm=${river ? '.8' : d.env.water[0] === 'lake' ? '.34' : '.5'}/(1.+length(worldPosition.xyz-eye)*.0045); vec3 surfaceNormal=normalize(noise.xzy*vec3(calm,1.,calm));`);
    w.rotation.x = -Math.PI / 2; w.scale.setScalar(Math.max(1400, s.R * 26)); w.position.set(s.cx, river ? 0 : -0.75, s.cz);
    // The picture is drawn off-centre to leave room for the words. A mirror image is flipped left to right, so its camera
    // must lean the other way; otherwise the reflection runs out on one side and smears into dark streaks.
    const mirror = w.onBeforeRender;
    w.onBeforeRender = (r, sc, cam_) => { const e = cam_.projectionMatrix.elements; e[8] = -e[8]; mirror.call(w, r, sc, cam_); e[8] = -e[8]; };
    s.water = w; s.group.add(w);
    boats(s);
  }
  s.life = makeLife(s, { U, small, still: reduce.matches, tex, ground, nature, plantMat, still_: () => homeMat('paint') });
  motes(s);
  // two floodlights out in front, aimed at the walls (none on open water)
  s.lit = d.env.water?.[0] === 'river' ? 0 : 1;
  lamps.forEach((l, i) => {
    l.position.set(s.focus.x + (i ? 1 : -1) * s.R * 1.1, s.focus.y + s.R * 0.35, s.focus.z + s.R * 1.7);
    l.target.position.set(s.focus.x + (i ? -1 : 1) * s.R * 0.15, s.focus.y * 1.15, s.focus.z); l.target.updateMatrixWorld();
  });
  return s;
}

function boats(s) {
  const parts = nature.boat; if (!parts) return;
  const w = s.env.water, n = w[0] === 'river' ? 5 : w[0] === 'lake' ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const b = new THREE.Group(), oar = new THREE.Group();
    for (const p of parts) { const m = new THREE.Mesh(p.g, boatMat(p.mat)); m.castShadow = true; b.add(m); }
    for (const p of nature.oar || []) oar.add(new THREE.Mesh(p.g, boatMat(p.mat)));
    oar.position.set(3.92, 1.62, -0.52); const trail = new THREE.Mesh(wakeGeo, wakeMat()); trail.position.y = 0.03; trail.layers.set(1); b.add(oar, trail);
    const sp = (0.55 + i * 0.13) * (i % 2 ? -1 : 1), span = w[0] === 'river' ? 260 : w[0] === 'moat' ? 0 : s.Rb * 1.3;
    const off = w[0] === 'front' ? -w[1] + 12 + i * 9 : w[0] === 'back' ? -w[1] - 12 - i * 12 : w[0] === 'lake' ? 14 + i * 16 : 46 + i * 34;
    s.movers.push((t) => {
      if (w[0] === 'moat') {                    // round the parliament lake
        const a = 1.2 + i * 1.1 + t * 0.012 * (i ? -1 : 1), r = (w[1] + w[2]) / 2 - 2 + i * 9;
        b.position.set(s.cx + Math.cos(a) * r, s.level, s.cz + Math.sin(a) * r); b.rotation.y = -a + (i ? 1.57 : -1.57);
      } else {
        const lim = w[0] === 'lake' ? w[1] - 14 : span, x = ((t * sp + i * lim * 0.8) % (lim * 2) + lim * 2) % (lim * 2) - lim;
        b.position.set((w[0] === 'river' ? 0 : s.cx) + x, s.level, off); b.rotation.y = sp > 0 ? Math.PI : 0;
      }
      const k = t * 1.75 + i * 2;              // one long stroke: push, lift, swing back
      b.position.y += Math.sin(t * 1.3 + i) * 0.05; b.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.02; b.rotation.x = Math.sin(k + 0.6) * 0.022;
      oar.rotation.set(Math.cos(k) * 0.13, Math.sin(k) * 0.24, Math.sin(k) * 0.10); trail.position.y = 0.04 - (b.position.y - s.level);
    });
    s.group.add(b);
  }
}
const homeMats = {};                           // house walls, thatch and tin: they stand still, unlike the plants
function homeMat(k) { return (homeMats[k] ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: k === 'tin' ? 0.55 : 0.95, metalness: k === 'tin' ? 0.3 : 0, side: THREE.DoubleSide, map: ['tin', 'wood'].includes(k) ? tex(k, 'col') : null })); }
const boatMats = {};
function boatMat(k) { return (boatMats[k] ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, map: k === 'wood' ? tex('wood', 'col') : null })); }

/* The spreading V a boat leaves, with small ripples inside it. */
const wakeGeo = new THREE.PlaneGeometry(26, 13).rotateX(-Math.PI / 2).translate(13, 0, 0);
let wake_;
function wakeMat() {
  return (wake_ ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uNight: U.uNight },
    vertexShader: 'varying vec2 p; void main(){ p=vec2(position.x,position.z); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 p; uniform float uTime,uNight; void main(){ float x=p.x-3.5, w=.55+max(0.,x)*.235, y=abs(p.y);
      float arm=exp(-pow((y-w)/(.16+x*.022),2.)), in_=smoothstep(w,w*.3,y)*(.5+.5*sin(x*3.1-uTime*3.4+y*1.4));
      float a=(arm*(.55+.45*sin(x*4.5+y*3.-uTime*2.4))+in_*.30)*smoothstep(-.4,1.6,x)*exp(-max(0.,x)*.15);
      gl_FragColor=vec4(vec3(.86,.92,.92),a*.34*(1.-.75*uNight)); }` }));
}

/* Dust that catches the low sun by day; after dark the same specks become fireflies near the ground. */
function motes(s) {
  const n = small ? 60 : 150, R = s.R * 1.5, p = new Float32Array(n * 3), q = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, d = R * Math.sqrt(Math.random());
    p.set([s.focus.x + Math.cos(a) * d, Math.random(), s.focus.z + s.R * 0.5 + Math.sin(a) * d], i * 3); q.set([Math.random() * 40, 0.6 + Math.random()], i * 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 2));
  s.motes = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.uTime, uNight: U.uNight, uS: { value: s.R }, uBase: { value: s.level ?? 0 }, uPx: { value: stage.clientHeight * dpr } },
    vertexShader: `attribute vec2 q; uniform float uTime,uNight,uS,uPx,uBase; varying float a;
      void main(){ vec3 p=position; float t=uTime*.16*q.y+q.x;
        p.y=uBase+.5+position.y*uS*mix(1.1,.28,uNight); p.x+=sin(t*1.7+q.x)*uS*.07; p.z+=cos(t*1.3+q.x*2.)*uS*.07; p.y+=sin(t*2.3)*uS*.03;
        vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v;
        a=mix(.045,pow(.5+.5*sin(uTime*1.9*q.y+q.x*9.),5.),uNight); gl_PointSize=clamp(uS*mix(.012,.03,uNight)*uPx/-v.z,1.2,22.); }`,
    fragmentShader: `uniform float uNight; varying float a; void main(){ float d=length(gl_PointCoord-.5)*2.; float k=pow(max(0.,1.-d),2.2);
        gl_FragColor=vec4(mix(vec3(1.,.90,.70),vec3(.85,1.,.30),uNight)*k*a*1.4,1.); }`
  });
  const o = new THREE.Points(g, s.motes); o.frustumCulled = false; o.layers.set(1); s.group.add(o);
}

function dropSite() { if (site) { siteScene.remove(site.group); free(site); site = null; } }
function free(s) {
  const keep = new Set(Object.values(nature || {}).flat().map((p) => p.g));
  s.group.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry && !keep.has(o.geometry) && o.geometry !== wakeGeo) o.geometry.dispose();
  });
  if (s.water) { s.water.material.uniforms.mirrorSampler.value?.renderTarget?.dispose(); s.water.material.dispose(); }
  s.motes.dispose(); s.life.dispose();
}

/* ------------------------------------------------------------------ the map */
const LON0 = 90.35, LAT0 = 23.75, K = 3.2;
const world = (lon, lat) => [(lon - LON0) * K * Math.cos(LAT0 * Math.PI / 180), (lat - LAT0) * K];
let pins, pinGlow, beams, mapGroup, divMeshes = {}, hover = -1;

const hillAt = (lon, lat) => {                 // height of the ground on the map, from the same picture the land is bent by
  const [w, s, e, n] = mapData.box, { data, width, height } = relief, x = clamp(Math.round((lon - w) / (e - w) * width), 0, width - 1), y = clamp(Math.round((n - lat) / (n - s) * height), 0, height - 1);
  return tall(data[(y * width + x) * 4]);
};
const tall = (v) => 0.42 * (((v / 255) ** 2 * 1000) / 900) ** 0.64;      // hills are exaggerated so they can be seen
const TOP = 0.24;                              // how far the country stands out of the land around it
let relief, landU;

async function makeMap() {
  mapScene.background = new THREE.Color('#07100f');
  mapScene.fog = new THREE.Fog('#07100f', 16, 34);
  mapScene.environmentIntensity = 0.4;
  const key = new THREE.DirectionalLight('#ffd9a0', 3.6); key.position.set(-9, 5.5, -2);     // low evening sun from the west
  const rim = new THREE.DirectionalLight('#79a8d8', 0.9); rim.position.set(7, 6, 6);
  mapScene.add(key, rim);
  mapGroup = new THREE.Group(); mapScene.add(mapGroup);
  const pic = (f, colour) => new Promise((ok, no) => texLoader.load(url(`map/${f}`), (t) => { if (colour) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; } ok(t); }, undefined, no));
  const [land, shape, around, ids] = await Promise.all([pic('land.webp', true), pic('shape.webp'), pic('around.webp', true), pic('divisions.png')]);
  ids.magFilter = ids.minFilter = THREE.NearestFilter; ids.generateMipmaps = false;
  const cv0 = document.createElement('canvas'); cv0.width = shape.image.width; cv0.height = shape.image.height;
  const c0 = cv0.getContext('2d', { willReadFrequently: true }); c0.drawImage(shape.image, 0, 0); relief = c0.getImageData(0, 0, cv0.width, cv0.height);
  const [w, s, e, n] = mapData.box, [x0, y0] = world(w, s), [x1, y1] = world(e, n);

  // the neighbours and the bay, dim, so the country stands out
  const [ax, ay] = world(83, 16.8), [bx, by] = world(98, 30);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(bx - ax, by - ay), new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, map: { value: around } },
    vertexShader: 'varying vec2 u; varying vec2 p; void main(){ u=uv; p=(modelMatrix*vec4(position,1.)).xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; varying vec2 p; uniform float uTime; uniform sampler2D map;
      void main(){ vec3 c=texture2D(map,u).rgb; float bay=smoothstep(.0,.03,c.b-c.r*1.15);
      float w=sin(p.x*3.1+uTime*.6+sin(p.y*2.3+uTime*.4)*1.5)*sin(p.y*3.7-uTime*.5+sin(p.x*1.9)*1.3);
      c=mix(c*.50,c*1.15+vec3(.02,.07,.075)*pow(max(w,0.),3.)*.55,bay); c=mix(c,vec3(.0021,.0052,.0048),smoothstep(9.,24.,length(p)));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`
  }));
  far.rotation.x = -Math.PI / 2; far.position.set((ax + bx) / 2, -0.03, -(ay + by) / 2); mapGroup.add(far);

  // the country: a satellite picture bent over real heights, with rivers that catch the light
  const nx = small ? 204 : 408, ny = small ? 256 : 512, g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, nx, ny), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) P.setZ(i, hillAt(w + (i % (nx + 1)) / nx * (e - w), n - Math.floor(i / (nx + 1)) / ny * (n - s)));
  g.computeVertexNormals();
  landU = { uShape: { value: shape }, uIds: { value: ids }, uPick: { value: 0 }, uOn: { value: 0 }, uTime: U.uTime };
  const mat = new THREE.MeshStandardMaterial({ map: land, roughness: 0.9, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, landU);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uShape,uIds; uniform float uPick,uOn,uTime; float wet;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 sh_=texture2D(uShape,vMapUv).rgb; if(sh_.b<.5) discard; wet=smoothstep(.2,.65,sh_.g);
        float mine=1.-step(.5,abs(floor(texture2D(uIds,vMapUv).r*255./28.+.5)-uPick)); diffuseColor.rgb*=mix(1.,mix(.30,1.25,mine),uOn);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.55,wet);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float run=pow(.5+.5*sin(vMapUv.y*46.+uTime*1.5+sin(vMapUv.x*30.)*1.2),7.); totalEmissiveRadiance+=wet*(vec3(.008,.075,.09)+vec3(.10,.42,.44)*run*.5)*mix(1.,mix(.3,1.,mine),uOn);`);
  };
  const top = new THREE.Mesh(g, mat); top.rotation.x = -Math.PI / 2; top.position.set((x0 + x1) / 2, TOP, -(y0 + y1) / 2); mapGroup.add(top);

  // its cut edge, a gold rim, and the borders of the divisions
  const at = ([a, b], up) => { const [x, y] = world(a, b); return [x, TOP + hillAt(a, b) + up, -y]; };
  const earth = new THREE.MeshStandardMaterial({ color: '#6b4a2c', roughness: 0.95, side: THREE.DoubleSide, emissive: '#e08a30', emissiveIntensity: 0.05 });
  const gold = new THREE.LineBasicMaterial({ color: '#ffd184' }), thin = new THREE.LineBasicMaterial({ color: '#ffe0a6', transparent: true, opacity: 0.55 });
  const strokes = (pts, m) => mapGroup.add(new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((q) => at(q, 0.012)), 3)), m));
  for (const ring of mapData.edge) {
    const v = [], ix = []; ring.forEach((q, i) => { const [x, y, z] = at(q, 0); v.push(x, y, z, x, -0.03, z); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); });
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); wg.setIndex(ix); wg.computeVertexNormals(); mapGroup.add(new THREE.Mesh(wg, earth)); strokes(ring, gold);
  }
  for (const l of mapData.borders) strokes(l, thin);
  for (const [slug, poly] of Object.entries(mapData.divs)) {              // unseen shapes that catch clicks
    const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(poly.map(([a, b]) => new THREE.Vector2(...world(a, b))))), new THREE.MeshBasicMaterial());
    m.rotation.x = -Math.PI / 2; m.position.y = TOP + 0.04; m.visible = false; m.userData.div = slug; mapGroup.add(m); divMeshes[slug] = m;
  }
  sites.forEach((q) => { q.up = TOP + hillAt(q.lon, q.lat); });
  const count = sites.length;
  const pin = new THREE.ConeGeometry(0.066, 0.2, 4); pin.rotateX(Math.PI); pin.translate(0, 0.1, 0);
  pins = new THREE.InstancedMesh(pin, new THREE.MeshStandardMaterial({ color: '#ffd98c', metalness: 0.75, roughness: 0.25, emissive: '#ff9a2e', emissiveIntensity: 0.9 }), count);
  const bg = new THREE.CylinderGeometry(0.012, 0.024, 1, 6, 1, true); bg.translate(0, 0.5, 0);
  beams = new THREE.InstancedMesh(bg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime },
    vertexShader: 'varying float y; varying float s; uniform float uTime; void main(){ y=uv.y; s=.65+.35*sin(uTime*1.6+instanceMatrix[3].x*5.+instanceMatrix[3].z*3.); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float y; varying float s; void main(){ gl_FragColor=vec4(vec3(1.,.72,.32)*pow(1.-y,2.)*s*.85,1.); }'
  }), count);
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,214,140,1)'); gr.addColorStop(0.25, 'rgba(255,170,70,.55)'); gr.addColorStop(1, 'rgba(255,140,40,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute(sites.flatMap((s) => { const [a, b] = world(s.lon, s.lat); return [a, s.up + 0.17, -b]; }), 3));
  pinGlow = new THREE.Points(pg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), size: 0.78, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 1 }));
  mapGroup.add(pins, beams, pinGlow);
  layPins(0);
}
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
function layPins(t) {
  sites.forEach((s, i) => {
    const [x, y] = world(s.lon, s.lat), on = i === hover, dim = view.div && s.div !== view.div;
    const k = dim ? 0.45 : on ? 1.9 : 1;
    pins.setMatrixAt(i, _m.compose(_p.set(x, s.up + 0.04 + Math.sin(t * 1.4 + i) * 0.012 + (on ? 0.05 : 0), -y), _q.setFromEuler(_e.set(0, t * 0.7 + i, 0)), _s.setScalar(k)));
    beams.setMatrixAt(i, _m.compose(_p.set(x, s.up + 0.02, -y), _q.identity(), _s.set(k, dim ? 0.2 : on ? 1.5 : 0.62, k)));
  });
  pins.instanceMatrix.needsUpdate = beams.instanceMatrix.needsUpdate = true;
  if (view.div) landU.uPick.value = mapData.order.indexOf(view.div) + 1;
  landU.uOn.value = lerp(landU.uOn.value, view.div ? 1 : 0, 0.1);
}

/* ------------------------------------------------------------------ camera: a damped orbit with a short opening move */
const cam = { az: 0, el: 0.9, d: 12, x: 0, y: 0, z: 0, fov: 38 }, aim = { ...cam };
let shot = null, idle = 0, sway = 0, limits = [5, 20];
function camera_(k) {
  for (const p in cam) cam[p] = lerp(cam[p], aim[p], k);
  const c = Math.cos(cam.el);
  camera.position.set(cam.x + Math.sin(cam.az) * c * cam.d, cam.y + Math.sin(cam.el) * cam.d, cam.z + Math.cos(cam.az) * c * cam.d);
  if (site && current) { const g = Math.max(ground(site, camera.position.x, camera.position.z), site.level ?? -1e3) + 1.1; if (camera.position.y < g) camera.position.y = g; }
  camera.lookAt(cam.x, cam.y, cam.z);
  if (Math.abs(camera.fov - cam.fov) > 0.01) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
}
const fit = () => { const a = stage.clientWidth / stage.clientHeight; return a < 1 ? 1 / a ** 0.95 : a < 1.5 ? 1.12 : 1; };
function mapView(jump) {
  let x = 0, z = 0.9, d = 24;
  if (view.div) { const l = sites.filter((s) => s.div === view.div).map((s) => world(s.lon, s.lat)); x = l.reduce((a, p) => a + p[0], 0) / l.length; z = -l.reduce((a, p) => a + p[1], 0) / l.length; d = 3.6 + 1.05 * Math.max(...l.map((p) => Math.hypot(p[0] - x, p[1] + z))) * 1.9; }
  Object.assign(aim, { az: view.div ? 0.14 : -0.12, el: view.div ? 0.86 : 0.98, d: d * fit(), x, y: 0.1, z, fov: 38 });
  limits = [3.4, 26 * fit()]; shot = null;
  if (jump) Object.assign(cam, aim, { d: aim.d * 1.9, el: 1.35 });
}
function siteView(opening) {
  const R = site.R, e = site.env, az = THREE.MathUtils.degToRad(e.az ?? 24), el = THREE.MathUtils.degToRad(e.el ?? 7), d = R * 2.75 * fit();
  Object.assign(aim, { az, el, d, x: site.focus.x, y: site.focus.y, z: site.focus.z, fov: 38 });
  limits = [R * 1.15, R * 4.2 * fit()];
  camera.near = Math.max(0.2, R * 0.02); camera.far = Math.max(2600, R * 40); camera.updateProjectionMatrix();
  if (opening && !reduce.matches) {
    Object.assign(cam, { ...aim, az: az - 1.05, el: el + 0.34, d: d * 0.72, y: site.focus.y * 0.45, fov: 46 });
    shot = { t: 0, dur: reveal.dur + 1.2, from: { ...cam }, to: { ...aim } };
  } else { Object.assign(cam, aim); shot = null; }
}

/* ------------------------------------------------------------------ moving between places */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function go(slug, opts = {}) {
  if (slug && slug === coming) return;
  const my = ++ticket, quick = reduce.matches;
  coming = null; ui.veil.classList.remove('is-on');
  if (slug && slug === current && !opts.force) { hideLoad(); return; }     // came back before the other one arrived
  if (!slug) {
    if (!current) { view.div = null; mapView(); say(); return; }
    ui.veil.classList.add('is-on'); await wait(quick ? 0 : 420); if (my !== ticket) return;
    current = null; view.div = null; hideLoad(); dropSite(); sound.scene(false, 0); renderer.toneMappingExposure = 1;
    camera.near = 0.1; camera.far = 100; camera.updateProjectionMatrix(); mapView(true); if (quick) Object.assign(cam, aim);
    history.replaceState(null, '', location.pathname); say(); ui.veil.classList.remove('is-on'); dirty = 5; return;
  }
  const s = bySlug(slug); if (!s) return;
  if (!current && !quick) {                    // dive towards the district first
    const [x, y] = world(s.lon, s.lat); hover = sites.indexOf(s);
    Object.assign(aim, { x, y: 0.2, z: -y, d: 1.7, el: 0.62 });
  }
  showLoad(s); coming = slug;
  let next;
  try { [next] = await Promise.all([makeSite(slug, (p) => { if (my === ticket) ui.bar.style.transform = `scaleX(${0.08 + p * 0.92})`; }, () => my === ticket), wait(quick || current ? 0 : 900)]); }
  catch (err) { console.error('Atlas model failed to load', slug, err); if (my === ticket) { coming = null; ui.loadText.textContent = lang === 'bn' ? 'লোড হলো না। আবার চেষ্টা করুন।' : 'That one did not load. Please try again.'; hover = -1; if (!current) mapView(); } return; }
  if (my !== ticket) { if (next) free(next); return; }
  ui.veil.classList.add('is-on'); await wait(quick ? 0 : 420); if (my !== ticket) { free(next); return; }
  coming = null; dropSite(); site = next; sound.scene(true, !s.env.water ? 0 : s.env.water[0] === 'river' ? 1.6 : 1); siteScene.add(site.group); current = slug; hover = -1; view.div = null;
  const t = s.env.tod ?? 0.5;
  setMood(opts.mood || (t < 0.6 ? 'day' : t < 0.75 ? 'golden' : t < 0.85 ? 'dusk' : 'night'), true);
  const cs = sun.shadow.camera, r = site.R * 1.75; Object.assign(cs, { left: -r, right: r, top: r, bottom: -r, near: site.R * 0.5, far: site.R * 7 }); cs.updateProjectionMatrix();
  siteScene.fog.near = site.R * 2.4; siteScene.fog.far = site.R * 8 + 460;
  U.uSee.value.set(site.focus.x, site.focus.z, Math.max(site.hi[0] - site.lo[0], site.hi[1] - site.lo[1]) * 0.42, 0);
  try { renderer.compile(siteScene, camera); } catch (e) { /* compiled on first draw instead */ }
  await picsReady(4000); if (my !== ticket) return;
  siteView(true); startReveal(); hideLoad(); say(); easeMood(1);
  history.replaceState(null, '', `#${slug}`);
  ui.live.textContent = lang === 'bn' ? `${s.nameBn}, ${s.bn}` : `${s.name}, ${s.en}`;
  ui.veil.classList.remove('is-on'); dirty = 5;
}
function startReveal() {
  const lo = Math.min(site.lo[2], 0) - 1, hi = site.hi[2] + 1;
  U.uBand.value = Math.max(0.9, (hi - lo) * 0.13);
  if (reduce.matches) { U.uReveal.value = 1e4; reveal.on = false; shadowDirty = 2; return; }
  Object.assign(reveal, { t: 0, on: true, lo: lo - U.uBand.value, hi: hi + U.uBand.value, dur: clamp(3.6 + (hi - lo) / 22, 4, 6.5) });
  U.uReveal.value = reveal.lo;
}
function showLoad(s) { ui.loadText.textContent = `${TEXT[lang].load} ${lang === 'bn' ? s.nameBn : s.name}`; ui.bar.style.transform = 'scaleX(.05)'; ui.load.classList.add('is-on'); }
function hideLoad() { ui.load.classList.remove('is-on'); }
function pickDivision(div) { const f = () => { view.div = view.div === div ? null : div; mapView(); say(); dirty = 5; }; if (current) go(null).then(f); else f(); }
function step(n) { const at = coming || current, i = at ? sites.findIndex((s) => s.slug === at) : n > 0 ? -1 : 0; go(sites[(i + n + sites.length) % sites.length].slug); }
function startTour() { touring = true; tourTimer = 0; if (!current) step(1); say(); $('#phTour').setAttribute('aria-pressed', 'true'); }
function stopTour() { if (!touring) return; touring = false; say(); $('#phTour').setAttribute('aria-pressed', 'false'); }

/* ------------------------------------------------------------------ hands */
function controls() {
  const ptr = new Map(); let moved = 0, pinch = 0;
  const ray = new THREE.Raycaster(), v = new THREE.Vector2();
  const pickPin = (e) => {
    const r = canvas.getBoundingClientRect(); let best = -1, bd = e.pointerType === 'touch' ? 34 : 22;
    sites.forEach((s, i) => {
      const [x, y] = world(s.lon, s.lat); _p.set(x, s.up + 0.11, -y).project(camera);
      const d = Math.hypot((_p.x * 0.5 + 0.5) * r.width - (e.clientX - r.left), (-_p.y * 0.5 + 0.5) * r.height - (e.clientY - r.top));
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  };
  const tip = (e, i) => {
    if (i < 0) { ui.tip.classList.remove('is-on'); return; }
    const s = sites[i], r = stage.getBoundingClientRect(), bn = lang === 'bn';
    ui.tip.textContent = ''; const b = document.createElement('b'); b.textContent = bn ? s.bn : s.en; ui.tip.append(b, document.createTextNode(bn ? s.nameBn : s.name));
    ui.tip.style.transform = `translate(${clamp(e.clientX - r.left, 90, r.width - 90)}px,${e.clientY - r.top - 18}px) translate(-50%,-100%)`; ui.tip.classList.add('is-on');
  };
  canvas.addEventListener('pointerdown', (e) => { ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; canvas.setPointerCapture(e.pointerId); idle = 0; });
  canvas.addEventListener('pointermove', (e) => {
    const p = ptr.get(e.pointerId);
    if (!p) { if (!current) { const i = pickPin(e); if (i !== hover) dirty = 5; hover = i; canvas.style.cursor = i >= 0 ? 'pointer' : ''; tip(e, i); } return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 5) { shot = null; tourTimer = 0; }
    if (ptr.size === 2) {
      const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoom(pinch / d); pinch = d;
    } else if (moved > 5) {
      aim.az -= dx * 0.0052; aim.el = clamp(aim.el + dy * 0.004, current ? 0.02 : 0.3, current ? 1.25 : 1.5); idle = 0;
    }
    dirty = 5;
  });
  const up = (e) => {
    const had = ptr.delete(e.pointerId); pinch = 0;
    if (had && e.type === 'pointerup' && moved < 8 && !current) {
      const i = pickPin(e);
      if (i >= 0) { stopTour(); tip(e, -1); go(sites[i].slug); return; }
      const r = canvas.getBoundingClientRect(); v.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(v, camera);
      const h = ray.intersectObjects(Object.values(divMeshes), false).find((q) => q.object.userData.div);
      if (h) { stopTour(); pickDivision(h.object.userData.div); }
    }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { ui.tip.classList.remove('is-on'); if (!ptr.size && !current) hover = -1; });
  // The wheel keeps scrolling the page; it zooms only with Ctrl or Cmd, or in full screen.
  canvas.addEventListener('wheel', (e) => { if (!(e.ctrlKey || e.metaKey || document.fullscreenElement)) return; e.preventDefault(); shot = null; zoom(Math.exp(e.deltaY * 0.0016)); }, { passive: false });
  const zoom = (k) => { aim.d = clamp(aim.d * k, limits[0], limits[1]); idle = 0; dirty = 5; };
  $('#phIn').addEventListener('click', () => { shot = null; zoom(0.8); }); $('#phOut').addEventListener('click', () => { shot = null; zoom(1.25); });
  canvas.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: () => { aim.az -= 0.18; }, ArrowRight: () => { aim.az += 0.18; }, ArrowUp: () => { aim.el = Math.min(1.3, aim.el + 0.1); }, ArrowDown: () => { aim.el = Math.max(0.02, aim.el - 0.1); }, '+': () => zoom(0.85), '-': () => zoom(1.18), n: () => step(1), p: () => step(-1), Escape: () => { if (current && !document.fullscreenElement) go(null); } }[e.key];
    if (k) { e.preventDefault(); shot = null; idle = 0; dirty = 5; k(); }
  });
  $('#phPrev').addEventListener('click', () => { stopTour(); step(-1); }); $('#phNext').addEventListener('click', () => { stopTour(); step(1); });
  $('#phMap').addEventListener('click', () => { stopTour(); go(null); });
  $('#phTour').addEventListener('click', () => (touring ? stopTour() : startTour()));
  $('#phSound').addEventListener('click', (e) => { sound.set(!sound.on); e.currentTarget.setAttribute('aria-pressed', String(sound.on)); });
  $('#phRebuild').addEventListener('click', () => { if (site) { startReveal(); siteView(true); shadowDirty = 10; } });
  $('#phLang').addEventListener('click', () => { lang = lang === 'en' ? 'bn' : 'en'; say(); });
  $$('[data-mood]').forEach((b) => b.addEventListener('click', () => { if (current) setMood(b.dataset.mood); }));
  const fs = $('#phFull'), can = stage.requestFullscreen || stage.webkitRequestFullscreen;
  if (!can) fs.hidden = true;
  fs.addEventListener('click', () => {
    // Older Safari only has the webkit names, and any browser may say no; the page works the same without it.
    const on = document.fullscreenElement || document.webkitFullscreenElement;
    const done = on ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : can.call(stage);
    done?.catch?.(() => {});
  });
}

const sound = makeSound(U);
/* ------------------------------------------------------------------ the clock */
let visible = false, last = 0, time = 0, slow = 0, calm = 0, frames = 0, raf = 0;
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; w > 900 ? camera.setViewOffset(w, h, -w * 0.09, h * 0.075, w, h) : camera.setViewOffset(w, h, 0, h * 0.15, w, h); dirty = 5;
  if (!shot) current && site ? (aim.d = clamp(aim.d, limits[0], limits[1])) : mapView();
}
function frame(ts) {
  raf = 0; if (!visible || document.hidden) return;
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016), raw = ts - last; last = ts;
  const still = reduce.matches;
  if (still && dirty <= 0) return;             // nothing moves by itself, so draw only when something changed
  dirty--;
  if (!still) time += dt;
  U.uTime.value = time;
  if (current && site) {
    if (reveal.on) {
      reveal.t += dt / reveal.dur;
      const e = reveal.t < 1 ? 1 - (1 - reveal.t) ** 1.7 : 1;
      U.uReveal.value = lerp(reveal.lo, reveal.hi, e); shadowDirty = Math.max(shadowDirty, 2);
      if (reveal.t >= 1) { reveal.on = false; U.uReveal.value = 1e4; }
    }
    easeMood(still ? 1 : 1 - Math.exp(-dt * 1.7));
    for (const f of site.movers) f(time);
    site.life.update(time, still ? 0 : dt, camera);
    if (site.water) site.water.material.uniforms.time.value = time * 0.42;
    if (shot) {
      shot.t += dt / shot.dur; const k = clamp(shot.t), e = 1 - (1 - k) ** 3;
      for (const p in shot.to) cam[p] = aim[p] = lerp(shot.from[p], shot.to[p], e);
      camera_(1); if (k >= 1) { shot = null; idle = 9; }
    } else { idle += dt; if (idle < 2.5) sway = 0; else if (!still) { const go_ = dt * smooth(2.5, 6, idle); sway += go_ * 0.13; aim.az += go_ * 0.045 * Math.cos(sway); }   // a slow swing to and fro around the chosen view, never off into the trees
      camera_(still ? 1 : 1 - Math.exp(-dt * 5)); }
    // shadows only need redrawing while something that casts them is changing
    // and, on a machine with time to spare, often enough for the shade of the leaves to stir
    renderer.shadowMap.needsUpdate = (shadowDirty > 0 && frames % 2 === 0) || (!small && !still && slow < 18.5 && frames % 4 === 0); if (shadowDirty > 0) shadowDirty--;
    dome.scale.setScalar(camera.far * 0.9); dome.position.copy(camera.position);
    renderer.render(siteScene, camera);
    if (touring && !reveal.on) { tourTimer += dt; if (tourTimer > 11) { tourTimer = 0; step(1); } }
  } else {
    idle += dt; if (!still && !view.div) aim.az = -0.12 + Math.sin(time * 0.12) * 0.22;
    mapScene.fog.near = cam.d * 1.25; mapScene.fog.far = cam.d * 2.4;   // tall phone screens stand further back and must stay clear
    layPins(time); camera_(still ? 1 : 1 - Math.exp(-dt * 2.6)); renderer.toneMappingExposure = 1.05; renderer.render(mapScene, camera);
  }
  // If the machine cannot keep up, soften the picture before dropping frames.
  frames++;
  if (frames > 40 && raw < 400) { slow = lerp(slow, raw, 0.04); if (slow > 27 && !reveal.on && current && (site.life.thin() | lighten())) slow = 19; else if (slow > 27 && dpr > 0.8 && !reveal.on) { dpr = Math.max(0.8, dpr * 0.85); slow = 16; calm = 0; resize(); }
    else if (slow < 18 && dpr < sharp && ++calm > 900) { dpr = Math.min(sharp, dpr * 1.18); calm = 0; resize(); } }   // a passing hiccup should not blur the scene for good
}
function lighten() {                          // fewer trees on the horizon, when the machine asks for it
  let left = false; for (const im of site.groves || []) { im.userData.all ??= im.count; if (im.count > im.userData.all * 0.4) { im.count = Math.floor(im.count * 0.75); left = true; } } return left;
}
const wake = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };

function fallback() {                          // no WebGL: the pictures and words still work
  stage.classList.add('no-gl');
  const img = $('#phPoster');
  const show = (slug) => { const s = bySlug(slug); if (!s) return; current = slug; img.src = `../assets/images/creations/atlas/${slug}.webp?v=${V}`; img.alt = s.name; say(); };
  const cover = img.src, pick = (div) => { current = null; view.div = div; img.src = cover; img.alt = ''; say(); };
  $('.ph-hint').hidden = true;                 // there is nothing to drag or zoom
  buildLists(show, pick); say();
  $('#phMap').addEventListener('click', () => pick(null));
  const linked = () => show(location.hash.slice(1)); linked(); addEventListener('hashchange', linked);
  $('#phLang').addEventListener('click', () => { lang = lang === 'en' ? 'bn' : 'en'; say(); });
  $('#phNext').addEventListener('click', () => show(sites[(sites.findIndex((s) => s.slug === current) + 1) % 64].slug));
  $('#phPrev').addEventListener('click', () => show(sites[(Math.max(0, sites.findIndex((s) => s.slug === current)) + 63) % 64].slug));
}

async function start() {
  const get = (p) => fetch(p).then((r) => { if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.json(); });
  [atlas, mapData, mats] = await Promise.all([get(`../data/atlas.json?v=${V}`), get(url('map/lines.json')), get(url('materials.json'))]);
  sites = atlas.sites;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { fallback(); return; }
  dpr = sharp = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  camera = new THREE.PerspectiveCamera(38, 1.6, 0.1, 100); camera.layers.enable(1);
  makeSky(); await makeMap(); buildLists(); controls(); resize(); mapView(true); if (reduce.matches) Object.assign(cam, aim); say();
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; sound.hush(!visible || document.hidden); wake(); }, { rootMargin: '80px' }).observe(stage);
  // the page's floating links would sit on top of the controls, so they step aside while the scene fills the screen
  new IntersectionObserver((e) => $('.dp-float')?.classList.toggle('ph-away', e[0].intersectionRatio > 0.35), { threshold: [0, 0.35, 0.6] }).observe(stage);
  document.addEventListener('visibilitychange', () => { sound.hush(!visible || document.hidden); wake(); });
  reduce.addEventListener('change', () => { dirty = 5; });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); visible = false; });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  stage.classList.add('is-ready');
  const h = location.hash.slice(1); if (bySlug(h)) go(h);
  addEventListener('hashchange', () => { const s = location.hash.slice(1); if (bySlug(s)) go(s); });
}
start().catch((e) => { console.error('The atlas could not start', e); stage.classList.add('no-gl'); });

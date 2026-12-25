/* ============================================================================
   ATOMVERSE 3D ENGINE v2 — Ultra-Sharp Optical WebGL + Custom GLSL Engine
   - Tri-stop jewel color grading (rim, inner accent, chromatic dispersion halo)
   - Thin-film iridescent Fresnel glass shells (Zeiss/Leica-style sharp softbox)
   - Razor-sharp pinpoint |psi|^2 particles & relativistic Og electron gas
   - True isotropic spherical isotope-aware nucleus packing (protons + neutrons)
   - Real NIST visible atomic emission line spectrum bar (380-740 nm)
   - Zero muddy typography blur; full Retina/HiDPI 1080x1920 crisp compositing
   ============================================================================ */
import * as THREE from '../../assets/vendor/three.module.js';

const Orb = () => window.AtomverseOrbitals;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
/* Frame-rate-independent exponential smoothing: identical butter-smooth glide at 30/60/120 Hz! */
const damp = (cur, target, lambda, dt) => lerp(cur, target, 1 - Math.exp(-lambda * dt));
const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
/* Perceptually richer RGB->HSL->RGB blend so rainbow transitions never dip into muddy grey */
function dampColorVivid(cur, target, lambda, dt) {
  const k = 1 - Math.exp(-lambda * dt);
  const a = {}, b = {};
  cur.getHSL(a); target.getHSL(b);
  let dh = b.h - a.h;
  if (dh > 0.5) dh -= 1;
  if (dh < -0.5) dh += 1;
  const h = (a.h + dh * k + 1) % 1;
  const s = clamp(lerp(a.s, b.s, k) * 1.03, 0, 1);
  const l = lerp(a.l, b.l, k);
  cur.setHSL(h, s, l);
}

/* Color grading presets (including user's portfolio harmony & real physical color!) */
const COLOR_MODES = {
  spectrum: null, // tri-stop jewel spectrum per element (color, accent, halo)
  physical: 'physical', // realistic macroscopic element color + complementary rim
  portfolio: { color: '#F4C98B', accent: '#FFB096', halo: '#92A0FF', neg: '#7FD3A8' },
  phase: { color: '#FFD06A', accent: '#FFF0C2', halo: '#FF9854', neg: '#529BFF' },
  violet: { color: '#C05CFF', accent: '#FF70C2', halo: '#5C8AFF', neg: '#42EFFF' },
  cyan: { color: '#2EEBFF', accent: '#52FFC8', halo: '#6882FF', neg: '#D47AFF' }
};

/* Approximate visible wavelength (380-740 nm) -> crisp sRGB hex (Bruton / CIE) */
export function wavelengthToHex(nm) {
  let r = 0, g = 0, b = 0;
  if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; g = 0; b = 1; }
  else if (nm >= 440 && nm < 490) { r = 0; g = (nm - 440) / 50; b = 1; }
  else if (nm >= 490 && nm < 510) { r = 0; g = 1; b = -(nm - 510) / 20; }
  else if (nm >= 510 && nm < 580) { r = (nm - 510) / 70; g = 1; b = 0; }
  else if (nm >= 580 && nm < 645) { r = 1; g = -(nm - 645) / 65; b = 0; }
  else if (nm >= 645 && nm <= 750) { r = 1; g = 0; b = 0; }
  let factor = 1.0;
  if (nm >= 380 && nm < 420) factor = 0.45 + 0.55 * (nm - 380) / 40;
  else if (nm > 700 && nm <= 750) factor = 0.45 + 0.55 * (750 - nm) / 50;
  const gamma = 0.72;
  const toByte = c => Math.round(255 * Math.pow(clamp(c * factor, 0, 1), gamma));
  return `#${toByte(r).toString(16).padStart(2, '0')}${toByte(g).toString(16).padStart(2, '0')}${toByte(b).toString(16).padStart(2, '0')}`;
}

/* Custom GLSL: Ultra-sharp thin-film iridescent Fresnel glass shell */
const SHELL_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uDimple;
  uniform float uPulse;
  varying vec3 vNormalW;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vec3 p = position;
    vec3 n = normal;
    if (uDimple > 0.001) {
      // Spin-orbit 7p3/2 harmonic split surface modulation for Livermorium (116 Lv)
      float theta = acos(clamp(n.y, -1.0, 1.0));
      float phi = atan(n.z, n.x);
      float disp = sin(theta * 3.0 + uTime * 1.1) * cos(phi * 2.0 - uTime * 0.7) * 0.052;
      disp += sin(theta * 2.0 - uTime * 0.55) * 0.032;
      p *= 1.0 + disp * uDimple;
    }
    p *= (1.0 + uPulse * 0.03);
    vLocalPos = normalize(position);
    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalW = normalize(normalMatrix * n);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SHELL_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uAccent;
  uniform vec3 uHalo;
  uniform float uOpacity;
  uniform float uArcStrength;
  uniform float uSoftbox;
  uniform float uTime;
  uniform float uInner;
  uniform float uDissolve;

  varying vec3 vNormalW;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(vViewPos);
    float ndv = abs(dot(N, V));

    // Sharp optical Fresnel glass rim (no mushy fog!)
    float fres = pow(clamp(1.0 - ndv, 0.0, 1.0), uInner > 0.5 ? 2.8 : 3.2);
    float crispRim = pow(clamp(1.0 - ndv, 0.0, 1.0), uInner > 0.5 ? 6.5 : 8.5);

    // Thin-film chromatic prism dispersion blending rim -> accent -> halo with silky phase shimmer
    float dispT = clamp(0.5 + 0.5 * vLocalPos.y * 0.78 + 0.34 * vLocalPos.x, 0.0, 1.0);
    float prismWave = 0.5 + 0.5 * sin(dispT * 6.28318 + uTime * 0.85 + fres * 2.4);
    vec3 prism = mix(uColor, uHalo, smoothstep(0.10, 0.92, dispT) * 0.62);
    prism = mix(prism, uAccent, fres * (0.34 + 0.24 * prismWave));
    vec3 glassHue = mix(prism, vec3(1.0, 0.995, 1.0), crispRim * 0.58);

    // Subtle travelling energy caustic band sweeping gracefully across the shell
    float caustic = pow(0.5 + 0.5 * sin(vLocalPos.y * 4.5 - uTime * 1.15 + vLocalPos.z * 2.8), 4.0) * 0.16 * fres;

    // Razor-sharp curved studio softbox reflection (upper-left)
    vec3 R = reflect(-V, N);
    float sbx = smoothstep(-0.60, -0.55, R.x) * (1.0 - smoothstep(-0.24, -0.19, R.x));
    float sby = smoothstep(0.32, 0.37, R.y) * (1.0 - smoothstep(0.60, 0.65, R.y));
    float softbox = sbx * sby * step(0.0, R.z) * 0.58 * uSoftbox;

    // Secondary crisp crescent specular glint (upper-right)
    float glintDir = max(0.0, dot(N, normalize(vec3(0.66, 0.56, 0.49))));
    float glint = pow(glintDir, 56.0) * 0.48 * uSoftbox;

    // Razor-thin orthogonal meridian wire arcs (crisp anti-aliased lines)
    float arcW = 0.0066;
    float aXY = 1.0 - smoothstep(arcW * 0.35, arcW * 1.15, abs(vLocalPos.z));
    float aYZ = 1.0 - smoothstep(arcW * 0.35, arcW * 1.15, abs(vLocalPos.x));
    float aXZ = 1.0 - smoothstep(arcW * 0.35, arcW * 1.15, abs(vLocalPos.y));
    float arcs = max(max(aXY, aYZ), aXZ) * uArcStrength * (0.26 + 0.74 * fres);

    // Very clean glass interior (dark transparent center so orbitals/nucleus read razor-sharp!)
    float innerGlass = 0.022 + 0.028 * max(0.0, dot(N, normalize(vec3(-0.3, 0.8, 0.5))));
    vec3 col = glassHue * (1.04 + 0.76 * fres + 0.62 * crispRim + caustic * 1.4);
    col += mix(uAccent, vec3(1.0), 0.72) * (softbox + glint + arcs * 0.62);

    float alpha = (innerGlass + fres * 0.56 + crispRim * 0.76 + caustic + arcs * 0.64 + softbox * 0.52 + glint * 0.40) * uOpacity * (1.0 - uDissolve);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
  }
`;

/* Custom GLSL: Jewel-saturated non-clipping Fresnel orbital lobes (zero white washout!) */
const LOBE_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPhaseShift;
  attribute float aPhase;
  varying vec3 vNormalW;
  varying vec3 vViewPos;
  varying float vPhase;
  varying float vDist;

  void main() {
    vPhase = aPhase;
    vDist = length(position);
    float breathe = 1.0 + 0.018 * sin(uTime * 1.8 + uPhaseShift + aPhase * 1.2);
    vec4 mvPos = modelViewMatrix * vec4(position * breathe, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalW = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const LOBE_FRAG = /* glsl */ `
  uniform vec3 uPosColor;
  uniform vec3 uAccent;
  uniform vec3 uHalo;
  uniform vec3 uNegColor;
  uniform float uOpacity;
  uniform float uUsePhase;
  uniform float uHighlight;
  uniform float uTime;
  uniform float uPhaseShift;

  varying vec3 vNormalW;
  varying vec3 vViewPos;
  varying float vPhase;
  varying float vDist;

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(vViewPos);
    float ndv = abs(dot(N, V));

    // Tight saturated Fresnel bands so every d/f petal silhouette stays crystal-clear
    float body = pow(clamp(1.0 - ndv, 0.0, 1.0), 2.1);
    float edge = pow(clamp(1.0 - ndv, 0.0, 1.0), 6.2);

    // Jewel-vivid wave-shimmered Fresnel bands (no muddy white washout!)
    float wave = 0.5 + 0.5 * sin(vDist * 9.5 - uTime * 2.1 + uPhaseShift);
    vec3 posHue = mix(uPosColor, uHalo, smoothstep(0.08, 0.88, vDist) * 0.54);
    posHue = mix(posHue, uAccent, body * (0.48 + 0.22 * wave));
    vec3 negHue = mix(uNegColor, vec3(0.45, 0.88, 1.0), edge * 0.50);
    vec3 col = mix(posHue, mix(negHue, posHue, step(0.0, vPhase)), uUsePhase);

    // Richly saturated core + razor-fine luminous rim
    col = mix(col, mix(uAccent, vec3(1.0), 0.44), edge * 0.62 + uHighlight * 0.10);
    float mask = smoothstep(0.02, 0.14, vDist);
    float alpha = (0.045 + 0.26 * body + 0.62 * edge + 0.04 * wave * body) * mask * uOpacity;
    gl_FragColor = vec4(col * (0.82 + 0.68 * body), clamp(alpha, 0.0, 0.84));
  }
`;

/* Custom GLSL: Pinpoint laser-sharp glowing quantum particles (no muddy blurry blobs!) */
const PARTICLE_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aWeight;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSwirl;
  uniform float uScale;
  varying float vPhase;
  varying float vWeight;
  varying float vTwinkle;

  void main() {
    vec3 p = position * uScale;
    if (uSwirl > 0.001) {
      float ang = uTime * (0.38 + 0.28 * aWeight) * uSwirl + length(p) * 1.4;
      float c = cos(ang);
      float s = sin(ang);
      p.xz = mat2(c, -s, s, c) * p.xz;
      p.y += sin(uTime * 1.2 + aPhase * 6.0 + p.x * 2.8) * 0.018 * uSwirl;
    }
    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float distAtten = 220.0 / max(1.0, -mvPos.z);
    vTwinkle = 0.78 + 0.22 * sin(uTime * 2.6 + aWeight * 19.0 + aPhase * 4.5);
    gl_PointSize = clamp(aSize * distAtten * uPixelRatio * 0.026, 1.4, 14.0);
    vPhase = aPhase;
    vWeight = aWeight;
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  uniform vec3 uPosColor;
  uniform vec3 uAccent;
  uniform vec3 uNegColor;
  uniform float uOpacity;
  uniform float uUsePhase;
  varying float vPhase;
  varying float vWeight;
  varying float vTwinkle;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d2 = dot(c, c) * 4.0;
    if (d2 > 1.0) discard;
    // Ultra-crisp pinpoint diamond spark with tight subtle fringe
    float core = exp(-d2 * 9.5);
    float rim = exp(-d2 * 2.8) * 0.34;
    vec3 basePos = mix(uPosColor, uAccent, vWeight * 0.55);
    vec3 col = mix(basePos, mix(uNegColor, basePos, step(0.0, vPhase)), uUsePhase);
    col = mix(col, vec3(1.0), core * 0.58);
    float a = (core * 0.96 + rim) * uOpacity * vTwinkle * (0.48 + 0.52 * vWeight);
    gl_FragColor = vec4(col, clamp(a, 0.0, 0.95));
  }
`;

/* Crisp 4-point diffraction star sprite (no muddy oversize blob) */
function makeStarTexture(size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const mid = size / 2;
  const g = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid * 0.72);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.14, 'rgba(255,248,225,0.85)');
  g.addColorStop(0.38, 'rgba(255,224,180,0.16)');
  g.addColorStop(1, 'rgba(255,224,180,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(mid, mid);
  for (let i = 0; i < 2; i++) {
    ctx.rotate((i * Math.PI) / 2);
    const sg = ctx.createLinearGradient(-mid, 0, mid, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.38, 'rgba(255,255,255,0.22)');
    sg.addColorStop(0.5, 'rgba(255,255,255,1)');
    sg.addColorStop(0.62, 'rgba(255,255,255,0.22)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(-mid, -1.0, size, 2.0);
  }
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowTexture(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const mid = size / 2;
  const g = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  g.addColorStop(0, 'rgba(255,255,255,0.68)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.24)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.05)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function lobeSurfaceToGeometry(l, m, segT = 30, segP = 46) {
  const data = Orb().buildLobeSurface(l, m, segT, segP, 1.0);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(data.phases, 1));
  geo.setIndex(new THREE.BufferAttribute(data.indices, 1));
  geo.computeVertexNormals();
  return geo;
}

/* TRUE uniform isotropic spherical packing — eliminates the old twisted-ribbon bug! */
function packNucleons(z, n) {
  const total = Math.max(1, z + n);
  const cap = Math.min(total, 152);
  const pCount = Math.max(1, Math.round((z / total) * cap));
  const coords = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < cap; i++) {
    // True Fibonacci sphere shell-by-shell radii via deterministic jittered shells
    const y = 1 - ((i + 0.5) / cap) * 2;
    const radXZ = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i * 2.13; // decorrelate polar shells nicely
    // Distribute inside sphere using low-discrepancy cubic root radial layers
    const layer = ((i * 0.61803398875) % 1);
    const r = cap === 1 ? 0 : Math.cbrt(0.18 + layer * 0.82) * 0.92;
    const isProton = ((i * 53 + 11) % cap) < pCount;
    coords.push({
      x: radXZ * Math.cos(theta) * r,
      y: y * r,
      z: radXZ * Math.sin(theta) * r,
      isProton
    });
  }
  return coords;
}

export function resolveRadius(el, convention = 'covalent') {
  if (!el) return { pm: 100, convention: 'covalent', fallback: false, label: 'Covalent' };
  const r = el.radii || {};
  const map = {
    covalent: ['covalent', 'Covalent · Pyykkö 2009'],
    empirical: ['empirical', 'Empirical · Slater 1964'],
    vdw: ['vdw', 'van der Waals · Bondi/Mantina'],
    calculated: ['calculated', 'Calculated · Clementi–Raimondi']
  };
  const chosen = map[convention] || map.covalent;
  if (typeof r[chosen[0]] === 'number') {
    return { pm: r[chosen[0]], convention: chosen[0], fallback: false, label: chosen[1] };
  }
  for (const k of ['vdw', 'empirical', 'covalent', 'calculated', 'metallic']) {
    if (typeof r[k] === 'number') {
      const fbLabel = k === 'metallic' ? 'Metallic' : (map[k] ? map[k][1].split(' · ')[0] : k);
      return { pm: r[k], convention: k, fallback: true, label: `${fbLabel} (fallback)` };
    }
  }
  return { pm: 150, convention: 'none', fallback: true, label: 'Illustrative scale' };
}

export class AtomverseEngine {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.quality = options.quality || 'high';
    this.mode = options.mode || 'hybrid';
    this.colorMode = options.colorMode || 'spectrum';
    this.radiusConvention = options.radiusConvention || 'covalent';
    this.showShells = options.showShells !== false;
    this.showOrbitals = options.showOrbitals !== false;
    this.showNucleus = options.showNucleus !== false;
    this.showComets = options.showComets !== false;
    this.shellOpacity = typeof options.shellOpacity === 'number' ? options.shellOpacity : 0.94;
    this.particleDensity = typeof options.particleDensity === 'number' ? options.particleDensity : 1.0;
    this.speed = typeof options.speed === 'number' ? options.speed : 1.0;
    this.paused = false;
    this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.labOrbital = null;
    this.activeElement = null;
    this.webglOk = false;

    this.yaw = 0.42;
    this.pitch = 0.22;
    this.targetYaw = 0.42;
    this.targetPitch = 0.22;
    this.zoom = 1.0;
    this.targetZoom = 1.0;
    this.hoverX = 0;
    this.hoverY = 0;
    this.autoSpin = 0.36;
    this.dragging = false;
    this.time = 0;

    this.transProgress = 1;
    this.transType = 'morph';
    this.currentRadiusNorm = 0.72;
    this.targetRadiusNorm = 0.72;
    this.displayPm = 102;
    this.targetPm = 102;
    this.currentColor = new THREE.Color('#F8C86C');
    this.targetColor = new THREE.Color('#F8C86C');
    this.currentAccent = new THREE.Color('#FFA26E');
    this.targetAccent = new THREE.Color('#FFA26E');
    this.currentHalo = new THREE.Color('#DA6C48');
    this.targetHalo = new THREE.Color('#DA6C48');
    this.negColor = new THREE.Color('#529BFF');

    this.comets = [];
    this.cometCooldown = 1.2;
    this._initWebGL();
  }

  _initWebGL() {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: true,
        premultipliedAlpha: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance'
      });
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.18;
      this.webglOk = true;
    } catch {
      this.webglOk = false;
      return;
    }

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    this.camera.position.set(0, 0, 5.0);

    this.atomRoot = new THREE.Group();
    this.scene.add(this.atomRoot);

    this.shellGroup = new THREE.Group();
    this.lobeGroup = new THREE.Group();
    this.nucleusGroup = new THREE.Group();
    this.cloudGroup = new THREE.Group();
    this.ogGroup = new THREE.Group();
    this.ambientGroup = new THREE.Group();
    this.atomRoot.add(this.shellGroup, this.lobeGroup, this.nucleusGroup, this.cloudGroup, this.ogGroup);
    this.scene.add(this.ambientGroup);

    this.unitSphere = new THREE.SphereGeometry(1, 72, 54);
    this.innerSphere = new THREE.SphereGeometry(1, 40, 30);
    this.nucleonGeo = new THREE.SphereGeometry(1, 16, 12);
    this.starTex = makeStarTexture(128);
    this.glowTex = makeGlowTexture(256);

    // Subtle crisp aura behind atom (lower opacity so background stays velvety dark, never washed!)
    this.haloMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: this.currentHalo.clone(),
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.haloSprite = new THREE.Sprite(this.haloMat);
    this.haloSprite.scale.set(4.1, 4.1, 1);
    this.haloSprite.position.z = -1.25;
    this.ambientGroup.add(this.haloSprite);

    this.starMat = new THREE.SpriteMaterial({
      map: this.starTex,
      color: '#FFFBF0',
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.starSprite = new THREE.Sprite(this.starMat);
    this.starSprite.scale.set(0.36, 0.36, 1);
    this.nucleusGroup.add(this.starSprite);

    this._buildAmbientDust();
    this._buildOgCloud();

    this.lobeGeoCache = new Map();
    this.cloudGeoCache = new Map();
    this.shellMeshes = [];
    this.lobeMeshes = [];
    this.nucleusInstP = null;
    this.nucleusInstN = null;
    this.currentCloudPoints = null;

    const key = new THREE.DirectionalLight('#FFFFFF', 2.8);
    key.position.set(-3, 4, 5);
    const rim = new THREE.PointLight('#80D8FF', 3.4, 10);
    rim.position.set(2.5, -1.8, 2.2);
    const warm = new THREE.PointLight('#FFA866', 2.4, 8);
    warm.position.set(-2.0, 1.5, 2.2);
    const amb = new THREE.AmbientLight('#485270', 1.15);
    this.nucleusGroup.add(key, rim, warm, amb);

    this.canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      this.webglOk = false;
    });
  }

  _buildAmbientDust() {
    const count = this.quality === 'lite' ? 110 : 240;
    const rng = Orb().createRng(20261222);
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const weight = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = 2.4 + rng() * 5.0;
      const th = Math.acos(rng() * 2 - 1);
      const ph = rng() * TAU;
      pos[i * 3] = r * Math.sin(th) * Math.cos(ph);
      pos[i * 3 + 1] = r * Math.cos(th);
      pos[i * 3 + 2] = r * Math.sin(th) * Math.sin(ph) - 1.5;
      size[i] = 1.6 + rng() * 3.0;
      phase[i] = 1;
      weight[i] = 0.35 + rng() * 0.65;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aWeight', new THREE.BufferAttribute(weight, 1));
    this.dustMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPosColor: { value: new THREE.Color('#DCEBFF') },
        uAccent: { value: new THREE.Color('#FFFFFF') },
        uNegColor: { value: new THREE.Color('#92A0FF') },
        uOpacity: { value: 0.45 },
        uUsePhase: { value: 0.0 },
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uSwirl: { value: 0.06 },
        uScale: { value: 1.0 }
      }
    });
    this.dustPoints = new THREE.Points(geo, this.dustMat);
    this.ambientGroup.add(this.dustPoints);
  }

  _buildOgCloud() {
    // 5,400 ultra-sharp diamond particles + 3 faint ELF concentric shells (Jerabek et al. PRL 2018)
    const count = this.quality === 'lite' ? 1800 : (this.quality === 'balanced' ? 3200 : 5400);
    const rng = Orb().createRng(118294);
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const weight = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const u = rng();
      const r = 0.22 + Math.pow(u, 0.58) * 0.85;
      const cosT = rng() * 2 - 1;
      const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
      const ph = rng() * TAU;
      pos[i * 3] = r * sinT * Math.cos(ph);
      pos[i * 3 + 1] = r * cosT;
      pos[i * 3 + 2] = r * sinT * Math.sin(ph);
      size[i] = 1.8 + Math.pow(rng(), 2.2) * 4.8;
      phase[i] = rng() > 0.32 ? 1 : -1;
      weight[i] = clamp(0.25 + (1 - r / 1.08) * 0.75, 0.2, 1.0);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aWeight', new THREE.BufferAttribute(weight, 1));
    this.ogMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPosColor: { value: new THREE.Color('#2EFFC6') },
        uAccent: { value: new THREE.Color('#82FFF0') },
        uNegColor: { value: new THREE.Color('#1CB2FF') },
        uOpacity: { value: 0.94 },
        uUsePhase: { value: 0.38 },
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uSwirl: { value: 0.48 },
        uScale: { value: 1.0 }
      }
    });
    this.ogPoints = new THREE.Points(geo, this.ogMat);
    this.ogGroup.add(this.ogPoints);
    this.ogGroup.visible = false;
  }

  _clearGroup(group) {
    while (group.children.length) {
      const child = group.children[group.children.length - 1];
      group.remove(child);
      if (child.material && !child.userData.sharedMat) {
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
        else child.material.dispose();
      }
    }
  }

  _getLobeGeo(l, m) {
    const key = `${l},${m}`;
    if (!this.lobeGeoCache.has(key)) {
      const segT = this.quality === 'lite' ? 22 : 30;
      const segP = this.quality === 'lite' ? 32 : 48;
      this.lobeGeoCache.set(key, lobeSurfaceToGeometry(l, m, segT, segP));
    }
    return this.lobeGeoCache.get(key);
  }

  _getCloudGeo(n, l, m, threshold = 0.02) {
    const count = Math.round((this.quality === 'lite' ? 1400 : (this.quality === 'balanced' ? 2600 : 4200)) * clamp(this.particleDensity, 0.25, 1.8));
    const key = `${n},${l},${m},${count},${threshold.toFixed(2)}`;
    if (this.cloudGeoCache.has(key)) return this.cloudGeoCache.get(key);
    const sample = Orb().sampleOrbitalCloud(n, l, m, count, { threshold });
    const sizes = new Float32Array(sample.count);
    const rng = Orb().createRng(n * 31 + l * 17 + (m + 9) * 13);
    for (let i = 0; i < sample.count; i++) sizes[i] = 1.9 + sample.weight[i] * 3.8 + rng() * 1.6;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(sample.positions, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(sample.phase, 1));
    geo.setAttribute('aWeight', new THREE.BufferAttribute(sample.weight, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    if (this.cloudGeoCache.size > 24) {
      const firstKey = this.cloudGeoCache.keys().next().value;
      this.cloudGeoCache.get(firstKey).dispose();
      this.cloudGeoCache.delete(firstKey);
    }
    this.cloudGeoCache.set(key, geo);
    return geo;
  }

  _radiusNormFor(pm, convention) {
    const maxScale = convention === 'vdw' ? 370 : (convention === 'calculated' ? 315 : (convention === 'empirical' ? 280 : 250));
    const t = clamp((pm - 25) / (maxScale - 25), 0, 1);
    return 0.62 + Math.pow(t, 0.76) * 0.56;
  }

  _resolveColors(el) {
    const ov = COLOR_MODES[this.colorMode];
    if (ov === 'physical') {
      const pHex = el.physicalColor || el.color || '#7FD9FF';
      const base = new THREE.Color(pHex);
      const hsl = {};
      base.getHSL(hsl);
      return {
        color: base,
        accent: new THREE.Color().setHSL((hsl.h + 0.06) % 1, Math.min(1, hsl.s + 0.15), Math.min(0.84, hsl.l + 0.16)),
        halo: new THREE.Color().setHSL((hsl.h + 0.88) % 1, Math.min(1, hsl.s + 0.2), Math.max(0.45, hsl.l * 0.92)),
        neg: new THREE.Color('#529BFF')
      };
    }
    if (ov) {
      return {
        color: new THREE.Color(ov.color),
        accent: new THREE.Color(ov.accent),
        halo: new THREE.Color(ov.halo),
        neg: new THREE.Color(ov.neg)
      };
    }
    return {
      color: new THREE.Color(el.color || '#7FD9FF'),
      accent: new THREE.Color(el.accent || '#C4A6FF'),
      halo: new THREE.Color(el.halo || el.color || '#5FEBF4'),
      neg: new THREE.Color('#529BFF')
    };
  }

  setElement(el, transition = 'morph', immediate = false) {
    if (!el) return;
    const prevZ = this.activeElement?.z;
    const changed = prevZ !== el.z;
    this.activeElement = el;
    this.labOrbital = null;

    const rInfo = resolveRadius(el, this.radiusConvention);
    this.targetPm = rInfo.pm;
    this.targetRadiusNorm = this._radiusNormFor(rInfo.pm, rInfo.convention);

    const cols = this._resolveColors(el);
    this.targetColor.copy(cols.color);
    this.targetAccent.copy(cols.accent);
    this.targetHalo.copy(cols.halo);
    this.negColor.copy(cols.neg);

    if (immediate) {
      this.displayPm = this.targetPm;
      this.currentRadiusNorm = this.targetRadiusNorm;
      this.currentColor.copy(this.targetColor);
      this.currentAccent.copy(this.targetAccent);
      this.currentHalo.copy(this.targetHalo);
      this.transProgress = 1;
      this.comets = [];
    } else if (changed) {
      this.transType = transition || 'morph';
      this.transProgress = 0;
      // Big jump: clear stale differently-colored comets cleanly
      if (Math.abs((prevZ || el.z) - el.z) > 2) this.comets = [];
      if (this.showComets && this.comets.length < 2) {
        this.spawnComet(`#${cols.color.getHexString()}`, `#${cols.accent.getHexString()}`);
      }
    }

    if (this.webglOk) this._rebuildAtomGeometry();
  }

  setLabOrbital(n, l, m, threshold = 0.02) {
    this.labOrbital = { n, l, m, threshold };
    const cols = COLOR_MODES[this.colorMode === 'physical' ? 'phase' : this.colorMode] || COLOR_MODES.phase;
    this.targetColor.set(cols.color);
    this.targetAccent.set(cols.accent);
    this.targetHalo.set(cols.halo);
    this.negColor.set(cols.neg);
    this.targetRadiusNorm = 1.04;
    this.transProgress = 0;
    this.transType = 'orbital';
    this.comets = [];
    if (this.webglOk) this._rebuildAtomGeometry();
  }

  setOptions(opts = {}) {
    let rebuild = false;
    for (const [k, v] of Object.entries(opts)) {
      if (k === 'mode' && this.mode !== v) { this.mode = v; rebuild = true; }
      else if (k === 'colorMode' && this.colorMode !== v) {
        this.colorMode = v;
        if (this.activeElement && !this.labOrbital) {
          const cols = this._resolveColors(this.activeElement);
          this.targetColor.copy(cols.color);
          this.targetAccent.copy(cols.accent);
          this.targetHalo.copy(cols.halo);
          this.negColor.copy(cols.neg);
          this.currentColor.copy(cols.color);
          this.currentAccent.copy(cols.accent);
          this.currentHalo.copy(cols.halo);
        }
        rebuild = true;
      } else if (k === 'radiusConvention' && this.radiusConvention !== v) {
        this.radiusConvention = v;
        if (this.activeElement) {
          const ri = resolveRadius(this.activeElement, v);
          this.targetPm = ri.pm;
          this.targetRadiusNorm = this._radiusNormFor(ri.pm, ri.convention);
        }
      } else if (k === 'particleDensity' && Math.abs(this.particleDensity - v) > 0.01) {
        this.particleDensity = v;
        this.cloudGeoCache.forEach(g => g.dispose());
        this.cloudGeoCache.clear();
        rebuild = true;
      } else if (k === 'quality' && this.quality !== v) {
        this.quality = v;
        rebuild = true;
      } else if (k in this) {
        this[k] = v;
      }
    }
    if (rebuild && this.webglOk) this._rebuildAtomGeometry();
    this._syncVisibility();
  }

  _syncVisibility() {
    if (!this.webglOk) return;
    const isOg = this.activeElement && this.activeElement.specialMode === 'og_electrongas' && !this.labOrbital;
    this.shellGroup.visible = this.showShells && this.mode !== 'cloud';
    this.lobeGroup.visible = this.showOrbitals && (this.mode === 'hybrid' || this.mode === 'cinematic') && !isOg;
    this.cloudGroup.visible = this.showOrbitals && (this.mode === 'cloud' || this.mode === 'hybrid') && !isOg;
    this.ogGroup.visible = isOg;
    this.nucleusGroup.visible = this.showNucleus;
  }

  _rebuildAtomGeometry() {
    this._clearGroup(this.shellGroup);
    this._clearGroup(this.lobeGroup);
    this._clearGroup(this.cloudGroup);
    this.shellMeshes = [];
    this.lobeMeshes = [];

    const prevZ = this.nucleusGroup.userData.z;
    const targetZ = this.labOrbital ? 1 : (this.activeElement ? this.activeElement.z : 1);
    const targetN = this.labOrbital ? 0 : (this.activeElement ? this.activeElement.isoN : 0);
    if (prevZ !== targetZ) {
      if (this.nucleusInstP) { this.nucleusGroup.remove(this.nucleusInstP); this.nucleusInstP.material.dispose(); this.nucleusInstP = null; }
      if (this.nucleusInstN) { this.nucleusGroup.remove(this.nucleusInstN); this.nucleusInstN.material.dispose(); this.nucleusInstN = null; }
      const coords = packNucleons(targetZ, targetN);
      const protons = coords.filter(c => c.isProton);
      const neutrons = coords.filter(c => !c.isProton);
      const nucScale = clamp(0.05 + Math.cbrt(targetZ + targetN) * 0.017, 0.06, 0.145);
      const rDot = clamp(0.02 + 0.028 / Math.sqrt(Math.max(1, coords.length)), 0.015, 0.036);

      const pMat = new THREE.MeshStandardMaterial({
        color: '#FF9E6E',
        emissive: '#FF5638',
        emissiveIntensity: 0.78,
        roughness: 0.22,
        metalness: 0.18
      });
      this.nucleusInstP = new THREE.InstancedMesh(this.nucleonGeo, pMat, Math.max(1, protons.length));
      this.nucleusInstP.userData.sharedGeo = true;
      const m4 = new THREE.Matrix4();
      protons.forEach((p, idx) => {
        m4.makeTranslation(p.x * nucScale, p.y * nucScale, p.z * nucScale);
        m4.scale(new THREE.Vector3(rDot, rDot, rDot));
        this.nucleusInstP.setMatrixAt(idx, m4);
      });
      this.nucleusInstP.instanceMatrix.needsUpdate = true;
      this.nucleusGroup.add(this.nucleusInstP);

      if (neutrons.length > 0) {
        const nMat = new THREE.MeshStandardMaterial({
          color: '#79B4FF',
          emissive: '#2E6DFF',
          emissiveIntensity: 0.52,
          roughness: 0.28,
          metalness: 0.25
        });
        this.nucleusInstN = new THREE.InstancedMesh(this.nucleonGeo, nMat, neutrons.length);
        this.nucleusInstN.userData.sharedGeo = true;
        neutrons.forEach((p, idx) => {
          m4.makeTranslation(p.x * nucScale, p.y * nucScale, p.z * nucScale);
          m4.scale(new THREE.Vector3(rDot, rDot, rDot));
          this.nucleusInstN.setMatrixAt(idx, m4);
        });
        this.nucleusInstN.instanceMatrix.needsUpdate = true;
        this.nucleusGroup.add(this.nucleusInstN);
      }
      this.nucleusGroup.userData.z = targetZ;
    }

    if (this.labOrbital) {
      const { n, l, m, threshold } = this.labOrbital;
      const refShell = this._createShellMesh(1.02, 0.22, 0.45, 0.2, 0.0, 0.0);
      this.shellGroup.add(refShell);
      this.shellMeshes.push(refShell);

      const geo = this._getLobeGeo(l, m);
      const lobeMat = this._createLobeMat(0.76, 1.0, 0.0);
      const mesh = new THREE.Mesh(geo, lobeMat);
      mesh.userData.sharedGeo = true;
      mesh.scale.setScalar(l === 0 ? 0.62 : 0.96);
      this.lobeGroup.add(mesh);
      this.lobeMeshes.push(mesh);

      const cGeo = this._getCloudGeo(n, l, m, threshold);
      const cMat = this._createParticleMat(1.0, 0.9);
      const pts = new THREE.Points(cGeo, cMat);
      pts.userData.sharedGeo = true;
      pts.scale.setScalar(1.02);
      this.cloudGroup.add(pts);
      this.currentCloudPoints = pts;
      this._syncVisibility();
      return;
    }

    const el = this.activeElement;
    if (!el) return;
    const shells = el.shells || [1];
    const isOg = el.specialMode === 'og_electrongas';
    const isFl = el.specialMode === 'fl_relativistic';
    const isLv = el.specialMode === 'lv_spinorbit';

    if (isOg) {
      // Crisp glowing inner core + 3 faint misty relativistic ELF bands inside smeared electron gas
      [0.29, 0.56, 0.84].forEach((r, idx) => {
        const op = idx === 0 ? 0.68 : (0.14 - idx * 0.03);
        const s = this._createShellMesh(r, op, idx === 0 ? 0.65 : 0.0, idx === 0 ? 0.6 : 0.0, 0.0, idx > 0 ? 1.0 : 0.0);
        this.shellGroup.add(s);
        this.shellMeshes.push(s);
      });
    } else if (isFl) {
      // 5 razor-sharp concentric nested relativistic 7p1/2 glass spheres
      [1.0, 0.68, 0.49, 0.34, 0.22].forEach((r, idx) => {
        const sm = this._createShellMesh(r, idx === 0 ? 0.96 : 0.62 - idx * 0.09, idx === 0 ? 0.98 : 0.35, idx === 0 ? 1.0 : 0.22, 0.0, idx > 0 ? 1.0 : 0.0);
        this.shellGroup.add(sm);
        this.shellMeshes.push(sm);
      });
    } else if (isLv) {
      const outer = this._createShellMesh(0.96, 0.95, 0.88, 0.92, 1.0, 0.0);
      this.shellGroup.add(outer);
      this.shellMeshes.push(outer);
      [0.68, 0.48, 0.30].forEach((r, idx) => {
        const inner = this._createShellMesh(r, 0.56 - idx * 0.1, 0.3, 0.18, 0.62, 1.0);
        this.shellGroup.add(inner);
        this.shellMeshes.push(inner);
      });
    } else {
      const outer = this._createShellMesh(1.0, 0.96, 0.98, 1.0, 0.0, 0.0);
      this.shellGroup.add(outer);
      this.shellMeshes.push(outer);
      const innerVisible = Math.min(shells.length - 1, 3);
      for (let i = 1; i <= innerVisible; i++) {
        const ratio = 1.0 - (i / (innerVisible + 1)) * 0.72;
        const sm = this._createShellMesh(ratio, 0.40 - i * 0.07, 0.28, 0.18, 0.0, 1.0);
        this.shellGroup.add(sm);
        this.shellMeshes.push(sm);
      }
      if (el.valenceL === 0) {
        const nCore = this._createShellMesh(el.z === 1 ? 0.14 : 0.18, 0.48, 0.22, 0.35, 0.0, 1.0);
        this.shellGroup.add(nCore);
        this.shellMeshes.push(nCore);
      }
    }

    if (!isOg && !isFl && !isLv) {
      const l = el.valenceL;
      const n = el.valenceN;
      const usePhase = this.colorMode === 'phase' ? 1.0 : 0.0;

      if (l === 0) {
        const sHalo = this._createShellMesh(el.z <= 4 ? 0.60 : 0.46, 0.30, 0.0, 0.15, 0.0, 1.0);
        this.lobeGroup.add(sHalo);
        this.shellMeshes.push(sHalo);
      } else {
        const ms = Orb().getSubshellMValues(l);
        const lobeScale = l === 1 ? 0.78 : (l === 2 ? 0.65 : 0.56);
        // Balanced jewel opacity so overlapping 5 d / 7 f petals NEVER clip to blown-out white!
        const lobeOp = l === 1 ? 0.64 : (l === 2 ? 0.44 : 0.34);
        for (let i = 0; i < ms.length; i++) {
          const geo = this._getLobeGeo(l, ms[i]);
          const mat = this._createLobeMat(lobeOp, usePhase, i * 1.15);
          const mesh = new THREE.Mesh(geo, mat);
          mesh.userData.sharedGeo = true;
          mesh.scale.setScalar(lobeScale * (el.z <= 18 ? 1.06 : 0.98));
          if (i > 0 && l === 3) mesh.rotation.set(i * 0.22, i * 0.41, 0);
          this.lobeGroup.add(mesh);
          this.lobeMeshes.push(mesh);
        }
      }

      const cGeo = this._getCloudGeo(Math.min(n, 5), l, 0, 0.03);
      const cMat = this._createParticleMat(
        this.mode === 'cloud' ? 1.0 : 0.42,
        this.mode === 'cloud' ? 0.95 : 0.42
      );
      const pts = new THREE.Points(cGeo, cMat);
      pts.userData.sharedGeo = true;
      pts.scale.setScalar(l === 0 ? 0.94 : 0.92);
      this.cloudGroup.add(pts);
      this.currentCloudPoints = pts;
    }

    this._syncVisibility();
  }

  _createShellMesh(radius, opacity, arcStrength, softbox, dimple, inner) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: SHELL_VERT,
      fragmentShader: SHELL_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: this.currentColor.clone() },
        uAccent: { value: this.currentAccent.clone() },
        uHalo: { value: this.currentHalo.clone() },
        uOpacity: { value: opacity * this.shellOpacity },
        uArcStrength: { value: arcStrength },
        uSoftbox: { value: softbox },
        uTime: { value: this.time },
        uDimple: { value: dimple },
        uPulse: { value: 0 },
        uInner: { value: inner },
        uDissolve: { value: 0 }
      }
    });
    const m = new THREE.Mesh(inner > 0.5 ? this.innerSphere : this.unitSphere, mat);
    m.scale.setScalar(radius);
    m.userData.sharedGeo = true;
    m.userData.baseOpacity = opacity;
    return m;
  }

  _createLobeMat(opacity, usePhase, phaseShift) {
    return new THREE.ShaderMaterial({
      vertexShader: LOBE_VERT,
      fragmentShader: LOBE_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPosColor: { value: this.currentColor.clone() },
        uAccent: { value: this.currentAccent.clone() },
        uHalo: { value: this.currentHalo.clone() },
        uNegColor: { value: this.negColor.clone() },
        uOpacity: { value: opacity },
        uUsePhase: { value: usePhase },
        uHighlight: { value: 0 },
        uTime: { value: this.time },
        uPhaseShift: { value: phaseShift }
      }
    });
  }

  _createParticleMat(usePhase, opacity) {
    return new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPosColor: { value: this.currentColor.clone() },
        uAccent: { value: this.currentAccent.clone() },
        uNegColor: { value: this.negColor.clone() },
        uOpacity: { value: opacity },
        uUsePhase: { value: usePhase },
        uTime: { value: this.time },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uSwirl: { value: 0.14 },
        uScale: { value: 1.0 }
      }
    });
  }

  spawnComet(hexColor, accentHex) {
    // Keep comets strictly in the middle cosmic margins (never obscuring top symbol or bottom ruler!)
    const fromLeft = Math.random() > 0.5;
    const x = fromLeft ? -0.1 : 1.1;
    const y = 0.28 + Math.random() * 0.36;
    const vx = (fromLeft ? 1 : -1) * (1.15 + Math.random() * 0.45);
    const vy = (Math.random() - 0.5) * 0.32;
    this.comets.push({
      x, y, vx, vy,
      life: 0,
      maxLife: 0.8 + Math.random() * 0.35,
      color: hexColor || `#${this.targetColor.getHexString()}`,
      accent: accentHex || `#${this.targetAccent.getHexString()}`
    });
  }

  resize(width, height, dpr) {
    const safeW = Math.max(1, Math.round(width));
    const safeH = Math.max(1, Math.round(height));
    const effDpr = dpr || Math.min(window.devicePixelRatio || 1, this.quality === 'lite' ? 1.5 : 2);
    if (!this.webglOk) {
      this.canvas.width = Math.round(safeW * effDpr);
      this.canvas.height = Math.round(safeH * effDpr);
      return;
    }
    this.renderer.setPixelRatio(effDpr);
    this.renderer.setSize(safeW, safeH, false);
    this.camera.aspect = safeW / safeH;
    this.baseDist = this.camera.aspect < 0.7 ? 5.55 : (this.camera.aspect > 1.35 ? 4.35 : 4.95);
    this.camera.updateProjectionMatrix();
    if (this.dustMat) this.dustMat.uniforms.uPixelRatio.value = effDpr;
    if (this.ogMat) this.ogMat.uniforms.uPixelRatio.value = effDpr;
    if (this.currentCloudPoints) this.currentCloudPoints.material.uniforms.uPixelRatio.value = effDpr;
  }

  resetCamera() {
    this.targetYaw = 0.42;
    this.targetPitch = 0.22;
    this.targetZoom = 1.0;
  }

  step(dtRaw) {
    const dt = Math.min(dtRaw || 0.016, 0.05);
    const activeSpeed = (this.paused || this.reduceMotion) ? 0 : this.speed;
    this.time += dt * activeSpeed;

    // Frame-rate-independent exponential smoothing + vivid HSL color glide (silky at 30/60/120 Hz!)
    this.currentRadiusNorm = damp(this.currentRadiusNorm, this.targetRadiusNorm, 9.5, dt);
    this.displayPm = damp(this.displayPm, this.targetPm, 10.5, dt);
    if (Math.abs(this.displayPm - this.targetPm) < 0.45) this.displayPm = this.targetPm;
    dampColorVivid(this.currentColor, this.targetColor, 7.5, dt);
    dampColorVivid(this.currentAccent, this.targetAccent, 7.5, dt);
    dampColorVivid(this.currentHalo, this.targetHalo, 7.5, dt);

    if (this.transProgress < 1) this.transProgress = Math.min(1, this.transProgress + dt * 2.2);
    const tp = easeOutCubic(this.transProgress);

    if (!this.dragging && activeSpeed > 0) this.targetYaw += dt * this.autoSpin * activeSpeed;
    this.yaw = damp(this.yaw, this.targetYaw + this.hoverX * 0.16, 8.5, dt);
    this.pitch = damp(this.pitch, clamp(this.targetPitch + this.hoverY * 0.12, -1.25, 1.25), 8.5, dt);
    this.zoom = damp(this.zoom, clamp(this.targetZoom, 0.55, 2.3), 9.0, dt);

    if (this.showComets && activeSpeed > 0) {
      this.cometCooldown -= dt * activeSpeed;
      if (this.cometCooldown <= 0 && this.comets.length < 1) {
        this.spawnComet(`#${this.currentColor.getHexString()}`, `#${this.currentAccent.getHexString()}`);
        this.cometCooldown = 2.8 + Math.random() * 2.4;
      }
      for (let i = this.comets.length - 1; i >= 0; i--) {
        const c = this.comets[i];
        c.life += dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        if (c.life >= c.maxLife) this.comets.splice(i, 1);
      }
    }

    if (!this.webglOk) return;

    let transScale = 1.0, pulse = 0.0, dissolve = 0.0, camBoost = 1.0;
    if (this.transProgress < 1 && !this.reduceMotion) {
      const inv = 1 - tp;
      if (this.transType === 'zoom') { camBoost = 1 + inv * 0.42; transScale = 0.88 + tp * 0.12; }
      else if (this.transType === 'pulse') { pulse = Math.sin(this.transProgress * Math.PI) * 1.2; transScale = 1 + pulse * 0.08; }
      else if (this.transType === 'dissolve') { dissolve = Math.sin((1 - tp) * Math.PI) * 0.35; }
      else if (this.transType === 'orbital') { this.lobeGroup.rotation.y += dt * 3.0 * inv; }
      else if (this.transType === 'sweep') { this.targetYaw += dt * 0.8 * inv; }
      else if (this.transType === 'fade') { dissolve = inv * 0.45; }
    }

    const baseDist = this.baseDist || 4.95;
    this.camera.position.set(0, 0, (baseDist * camBoost) / this.zoom);

    this.atomRoot.rotation.y = this.yaw;
    this.atomRoot.rotation.x = this.pitch;
    this.atomRoot.scale.setScalar(this.currentRadiusNorm * transScale);

    // Armillary-style counter-precession of nested electron shells for mesmerizing living depth!
    this.shellMeshes.forEach((sm, idx) => {
      if (idx === 0) {
        sm.rotation.y = this.time * 0.14;
        sm.rotation.z = Math.sin(this.time * 0.18) * 0.08;
      } else {
        const dir = idx % 2 === 0 ? 1 : -1;
        sm.rotation.y = dir * this.time * (0.22 + idx * 0.08);
        sm.rotation.x = dir * Math.sin(this.time * (0.25 + idx * 0.05)) * 0.24;
      }
    });
    this.lobeGroup.rotation.y = this.time * 0.30;
    this.lobeGroup.rotation.z = Math.sin(this.time * 0.24) * 0.14;
    this.lobeGroup.rotation.x = Math.cos(this.time * 0.17) * 0.08;
    this.nucleusGroup.rotation.y = -this.time * 0.42;
    this.starSprite.material.opacity = 0.72 + 0.24 * Math.sin(this.time * 3.1);
    const starS = 0.29 + 0.07 * Math.sin(this.time * 2.3);
    this.starSprite.scale.set(starS, starS, 1);

    this.haloMat.color.copy(this.currentHalo);
    const haloScale = 3.6 + this.currentRadiusNorm * 1.5;
    this.haloSprite.scale.set(haloScale, haloScale, 1);
    this.haloMat.opacity = 0.22 + 0.05 * Math.sin(this.time * 1.5);

    for (const sm of this.shellMeshes) {
      const u = sm.material.uniforms;
      u.uColor.value.copy(this.currentColor);
      u.uAccent.value.copy(this.currentAccent);
      u.uHalo.value.copy(this.currentHalo);
      u.uOpacity.value = sm.userData.baseOpacity * this.shellOpacity * (1 - dissolve * 0.7);
      u.uTime.value = this.time;
      u.uPulse.value = pulse;
      u.uDissolve.value = dissolve;
    }
    for (const lm of this.lobeMeshes) {
      const u = lm.material.uniforms;
      u.uPosColor.value.copy(this.currentColor);
      u.uAccent.value.copy(this.currentAccent);
      u.uHalo.value.copy(this.currentHalo);
      u.uNegColor.value.copy(this.negColor);
      u.uUsePhase.value = this.colorMode === 'phase' ? 1.0 : 0.0;
      u.uTime.value = this.time;
      u.uHighlight.value = pulse;
    }
    if (this.currentCloudPoints) {
      const u = this.currentCloudPoints.material.uniforms;
      u.uPosColor.value.copy(this.currentColor);
      u.uAccent.value.copy(this.currentAccent);
      u.uNegColor.value.copy(this.negColor);
      u.uTime.value = this.time;
      u.uUsePhase.value = this.mode === 'cloud' || this.colorMode === 'phase' ? 1.0 : 0.42;
    }
    if (this.ogMat) {
      this.ogMat.uniforms.uPosColor.value.copy(this.currentColor);
      this.ogMat.uniforms.uAccent.value.copy(this.currentAccent);
      this.ogMat.uniforms.uNegColor.value.copy(this.currentHalo);
      this.ogMat.uniforms.uTime.value = this.time;
    }
    if (this.dustMat) {
      this.dustMat.uniforms.uPosColor.value.copy(this.currentAccent);
      this.dustMat.uniforms.uTime.value = this.time;
    }

    this.renderer.render(this.scene, this.camera);
  }

  /* Crisp slender comet streak strictly behind HUD text */
  _drawComets2D(ctx, W, H) {
    if (!this.showComets || !this.comets.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const c of this.comets) {
      const p = c.life / c.maxLife;
      const fade = Math.sin(p * Math.PI);
      const px = c.x * W;
      const py = c.y * H;
      const len = Math.min(W, H) * 0.22;
      const spd = Math.hypot(c.vx, c.vy) || 1;
      const tx = px - (c.vx / spd) * len;
      const ty = py - (c.vy / spd) * len;

      const grad = ctx.createLinearGradient(tx, ty, px, py);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.65, `${c.color}55`);
      grad.addColorStop(0.95, `${c.accent}DD`);
      grad.addColorStop(1, '#FFFFFF');
      ctx.globalAlpha = fade * 0.85;
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(2, W * 0.0042);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(px, py);
      ctx.stroke();

      const hr = Math.max(4, W * 0.011);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(px, py, hr * 0.52, 0, TAU);
      ctx.fill();
      ctx.fillStyle = `${c.color}66`;
      ctx.beginPath();
      ctx.arc(px, py, hr * 1.6, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /* Crisp real NIST atomic emission line fingerprint bar (380-740 nm) */
  _drawEmissionBar(ctx, lines, x, y, w, h) {
    if (!Array.isArray(lines) || !lines.length) return;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    for (const nm of lines) {
      const t = clamp((nm - 380) / (740 - 380), 0, 1);
      const lx = x + t * w;
      const col = wavelengthToHex(nm);
      ctx.fillStyle = col;
      ctx.fillRect(lx - 1.1, y + 1, 2.2, h - 2);
    }
    ctx.restore();
  }

  /* Composite ultra-sharp HiDPI cinematic frame (zero muddy blur on text!) */
  composePosterFrame(ctx, W, H, opts = {}) {
    const el = this.activeElement;
    if (!el) return;
    const hex = `#${this.currentColor.getHexString()}`;
    const accHex = `#${this.currentAccent.getHexString()}`;
    const haloHex = `#${this.currentHalo.getHexString()}`;
    const rInfo = resolveRadius(el, this.radiusConvention);
    const pmRounded = Math.round(opts.exactPm ? rInfo.pm : this.displayPm);
    const portrait = H >= W;

    ctx.save();
    // 1. Deep obsidian backdrop + rich tri-stop jewel radial nebula
    ctx.fillStyle = '#03030A';
    ctx.fillRect(0, 0, W, H);
    const atomX = portrait ? W * 0.5 : W * 0.61;
    const nebY = portrait ? H * 0.468 : H * 0.50;
    const bg1 = ctx.createRadialGradient(atomX, nebY, 0, atomX, nebY, Math.max(W, H) * 0.52);
    bg1.addColorStop(0, `${hex}32`);
    bg1.addColorStop(0.28, `${haloHex}1A`);
    bg1.addColorStop(0.65, '#04040D00');
    ctx.fillStyle = bg1;
    ctx.fillRect(0, 0, W, H);

    // 2. Comets strictly behind atom & text
    this._drawComets2D(ctx, W, H);

    // 3. Blit razor-sharp WebGL 3D atom canvas (strictly 1:1 uniform scale, never stretched!)
    if (this.webglOk) {
      const srcW = this.canvas.width, srcH = this.canvas.height;
      if (srcW > 0 && srcH > 0) {
        const size = portrait ? Math.min(W * 0.94, H * 0.50) : Math.min(W * 0.56, H * 0.80);
        const sAsp = srcW / srcH;
        let dw = size, dh = size;
        if (sAsp > 1) dh = size / sAsp; else dw = size * sAsp;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(this.canvas, atomX - dw * 0.5, nebY - dh * 0.5, dw, dh);
      }
    }

    // 4. Razor-sharp, zero-blur editorial typography
    const unit = portrait ? Math.min(W, H * 0.58) : Math.min(H * 0.76, W * 0.48);
    const fontSans = opts.fontFamily || '"Schibsted Grotesk", system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (portrait) {
      // Atomic number
      ctx.font = `700 ${Math.round(unit * 0.036)}px ${fontSans}`;
      ctx.fillStyle = accHex;
      ctx.fillText(String(el.z), W * 0.5, H * 0.098);

      // Ultra-crisp symbol (pure sharp white, tiny subtle color fringe only!)
      ctx.save();
      ctx.font = `800 ${Math.round(unit * 0.168)}px ${fontSans}`;
      ctx.shadowColor = `${hex}66`;
      ctx.shadowBlur = unit * 0.014;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(el.symbol, W * 0.5, H * 0.165, W * 0.84);
      ctx.restore();

      // Wide-tracked uppercase name (auto-fits long lab strings cleanly!)
      ctx.font = `600 ${Math.round(unit * (el.name.length > 18 ? 0.026 : 0.034))}px ${fontSans}`;
      ctx.fillStyle = 'rgba(248,248,255,0.94)';
      this._drawTrackedText(ctx, el.name.toUpperCase(), W * 0.5, H * 0.232, unit * (el.name.length > 18 ? 0.005 : 0.011), W * 0.86);
    } else {
      const compactBox = H < 920;
      ctx.textAlign = 'left';
      const lx = W * 0.065;
      ctx.font = `700 ${Math.round(unit * 0.038)}px ${fontSans}`;
      ctx.fillStyle = accHex;
      ctx.fillText(`Z = ${el.z} · ${(el.category || '').toUpperCase()}`, lx, compactBox ? H * 0.19 : H * 0.14);

      ctx.save();
      ctx.font = `800 ${Math.round(unit * 0.172)}px ${fontSans}`;
      ctx.shadowColor = `${hex}66`;
      ctx.shadowBlur = unit * 0.012;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(el.symbol, lx, compactBox ? H * 0.31 : H * 0.26);
      ctx.restore();

      ctx.font = `600 ${Math.round(unit * 0.036)}px ${fontSans}`;
      ctx.fillStyle = 'rgba(248,248,255,0.94)';
      this._drawTrackedTextLeft(ctx, el.name.toUpperCase(), lx, compactBox ? H * 0.42 : H * 0.37, unit * 0.011);
    }

    // Bottom: crisp 0–350/400 pm Ruler Bar (or 0 → r_max a₀ in Orbital Lab mode!)
    const isLab = Boolean(opts.isLab);
    const maxRuler = isLab ? (opts.labRMax || 24) : (rInfo.convention === 'vdw' ? 400 : 350);
    const rx = portrait ? W * 0.5 : W * 0.065;
    const rw = portrait ? W * 0.50 : W * 0.26;
    const rulerY = portrait ? H * 0.692 : H * 0.65;
    const xStart = portrait ? rx - rw * 0.5 : rx;

    ctx.strokeStyle = 'rgba(230,235,255,0.42)';
    ctx.lineWidth = Math.max(1.2, unit * 0.0022);
    ctx.beginPath();
    ctx.moveTo(xStart, rulerY);
    ctx.lineTo(xStart + rw, rulerY);
    ctx.stroke();

    for (let i = 0; i <= 5; i++) {
      const tx = xStart + (i / 5) * rw;
      ctx.beginPath();
      ctx.moveTo(tx, rulerY - unit * 0.009);
      ctx.lineTo(tx, rulerY + unit * 0.009);
      ctx.stroke();
    }

    ctx.font = `500 ${Math.round(unit * 0.02)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = 'rgba(218,226,250,0.72)';
    ctx.textAlign = 'right';
    ctx.fillText('0', xStart - unit * 0.012, rulerY + 1);
    ctx.textAlign = 'left';
    ctx.fillText(isLab ? `${maxRuler.toFixed(0)} a₀` : `${maxRuler} pm`, xStart + rw + unit * 0.012, rulerY + 1);

    const markVal = isLab ? (opts.labPeakR || maxRuler * 0.45) : pmRounded;
    const mx = xStart + clamp(markVal / maxRuler, 0.04, 0.98) * rw;
    ctx.fillStyle = hex;
    ctx.beginPath();
    ctx.arc(mx, rulerY, Math.max(5, unit * 0.011), 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(mx, rulerY, Math.max(2.6, unit * 0.0058), 0, TAU);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.font = `700 ${Math.round(unit * 0.027)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(isLab ? `r ≈ ${markVal.toFixed(1)} a₀` : `${pmRounded} pm`, mx, rulerY - unit * 0.032);

    // Valence subshell or quantum formula (crisp gradient ink + auto-fit maxWidth!)
    const textX = portrait ? W * 0.5 : rx;
    const textMaxW = portrait ? W * 0.88 : W * 0.36;
    ctx.textAlign = portrait ? 'center' : 'left';
    const valY = portrait ? H * 0.752 : H * 0.75;
    const vg = ctx.createLinearGradient(textX - unit * 0.14, valY, textX + unit * 0.14, valY);
    vg.addColorStop(0, accHex);
    vg.addColorStop(0.55, hex);
    vg.addColorStop(1, haloHex);
    const valFontSize = isLab ? Math.round(unit * 0.044) : Math.round(unit * 0.068);
    ctx.font = `700 ${valFontSize}px ${fontSans}`;
    ctx.fillStyle = vg;
    ctx.fillText(el.valence, textX, valY, textMaxW);

    ctx.font = `500 ${Math.round(unit * 0.028)}px ${fontSans}`;
    ctx.fillStyle = 'rgba(242,244,255,0.88)';
    ctx.fillText(el.orbitalLabel, textX, portrait ? H * 0.798 : H * 0.818, textMaxW);

    // Optional real NIST visible emission line fingerprint strip (380–740 nm)!
    if (Array.isArray(el.emissionNm) && el.emissionNm.length) {
      const ew = portrait ? W * 0.42 : W * 0.24;
      const eh = Math.max(7, unit * 0.012);
      const ex = portrait ? W * 0.5 - ew * 0.5 : rx;
      const ey = portrait ? H * 0.824 : H * 0.855;
      this._drawEmissionBar(ctx, el.emissionNm, ex, ey, ew, eh);
    }

    const provTag = `${rInfo.label}${el.uncertainty === 'predicted' ? ' · predicted' : ''}`;
    ctx.font = `500 ${Math.round(unit * 0.02)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = 'rgba(216,226,250,0.68)';
    ctx.fillText(
      opts.brandText !== undefined ? opts.brandText : `ATOMVERSE · ${provTag}`,
      textX,
      portrait ? (el.emissionNm ? H * 0.862 : H * 0.844) : H * 0.91,
      textMaxW
    );

    if (opts.caption) {
      ctx.textAlign = 'center';
      ctx.font = `600 ${Math.round(unit * 0.026)}px ${fontSans}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(opts.caption, W * 0.5, H * 0.915, W * 0.86);
    }

    ctx.restore();
  }

  _drawTrackedText(ctx, str, cx, y, tracking, maxW) {
    let total = 0;
    const widths = [...str].map(ch => { const w = ctx.measureText(ch).width; total += w + tracking; return w; });
    total -= tracking;
    let scale = 1;
    if (maxW && total > maxW && total > 0) scale = maxW / total;
    ctx.save();
    ctx.translate(cx, y);
    ctx.scale(scale, 1);
    let x = -total * 0.5;
    [...str].forEach((ch, i) => { ctx.fillText(ch, x + widths[i] * 0.5, 0); x += widths[i] + tracking; });
    ctx.restore();
  }

  _drawTrackedTextLeft(ctx, str, x0, y, tracking) {
    let x = x0;
    [...str].forEach(ch => { const w = ctx.measureText(ch).width; ctx.fillText(ch, x + w * 0.5, y); x += w + tracking; });
  }

  dispose() {
    if (!this.webglOk) return;
    this._clearGroup(this.shellGroup);
    this._clearGroup(this.lobeGroup);
    this._clearGroup(this.cloudGroup);
    if (this.nucleusInstP) this.nucleusInstP.material.dispose();
    if (this.nucleusInstN) this.nucleusInstN.material.dispose();
    this.lobeGeoCache.forEach(g => g.dispose());
    this.cloudGeoCache.forEach(g => g.dispose());
    this.unitSphere.dispose();
    this.innerSphere.dispose();
    this.nucleonGeo.dispose();
    this.starTex.dispose();
    this.glowTex.dispose();
    this.renderer.dispose();
    this.webglOk = false;
  }
}

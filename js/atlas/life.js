/* The living things around a landmark: grass that bends as gusts cross the field, drifting leaves, water lilies,
   kash grass, and birds that fly, soar, wade and perch. Shapes come from tools/atlas/nature.py; how they move is here. */
import * as THREE from '../../assets/vendor/three.module.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/* One wind for everything: a gust starts upwind and visibly travels over grass, crowns and palms. */
export const WIND = `
  uniform float uTime,uWind;
  float gust(vec2 p){ float a=dot(p,vec2(.8,.6)),b=dot(p,vec2(-.6,.8));
    float w=.5+.5*sin(a*.075-uTime*1.05+1.6*sin(b*.045+uTime*.13));
    return uWind*(.22+.78*w*w*(.72+.28*sin(a*.33-uTime*2.3+b*.21))); }`;
/* Noise, and the shadows of clouds drifting slowly across the fields by day. Expects uTime to be declared. */
export const CLOUD = `
  uniform float uNight;
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float cloud(vec2 p){ p=p*.0052-uTime*vec2(.019,.014); return 1.-.32*smoothstep(.42,.74,ns(p)*.80+ns(p*2.3+3.)*.20)*(1.-uNight); }`;
/* The colour of the soil at a point. The land and the grass on it both ask this, so blades blend into the field.
   The second grass picture is about four times darker than the first, so it is lifted to match; otherwise it shows as burnt patches.
   `m` is how trodden the ground is: x near walls, y on a footpath. Out past the trees lie paddy fields, each at its own
   stage from young green to ripe gold, with grassy banks between them; `uFld` is their centre, where they begin, and 1 for fields, -1 for forest, 0 for plain grass. `uWet` is 1
   where there is water, so its banks turn to mud. */
export const SOIL = (look) => `${CLOUD}
  uniform vec4 uFld; uniform float uWet;
  vec3 paddy(vec2 u,vec3 g,vec3 A){ vec2 p=mat2(.94,.34,-.34,.94)*u; p+=3.*vec2(ns(p*.03),ns(p*.03+7.)); float row=floor(p.y/27.); p.x+=h2(vec2(row,3.))*31.;
    float wide=34.+22.*h2(vec2(row,9.)); vec2 cell=vec2(floor(p.x/wide),row), f=vec2(fract(p.x/wide)*wide,fract(p.y/27.)*27.);
    float e=min(min(f.x,wide-f.x),min(f.y,27.-f.y)), k=h2(cell+.5), l=.55+1.9*dot(A,vec3(.33));
    vec3 c=k<.34?vec3(.20,.31,.13):k<.62?vec3(.35,.38,.18):k<.86?vec3(.72,.44,.27):vec3(.31,.21,.27);
    return mix(g*vec3(.9,.95,.9),c*l*(.86+.28*ns(u*.35)),smoothstep(.5,1.3,e)); }
  vec3 soil(vec2 u,float y,vec2 m){ float n1=ns(u*.045),n2=ns(u*.21),n3=ns(u*.013+9.),n4=ns(u*1.3);
    vec3 A=${look('tA', 'u*.21')}*.6+${look('tA', 'u*.037')}*.4, B=${look('tB', 'u*.17')}, C=${look('tC', 'u*.13')};
    vec3 g=mix(A*vec3(.92,1.02,.62),B*vec3(2.9,3.9,5.2),smoothstep(.46,.72,n1*.65+n2*.35));
    g*=mix(.68,1.14,n3)*mix(vec3(.80,.94,.92),vec3(.98,.98,.74),n1*.6);
    float out_=smoothstep(uFld.z,uFld.z+14.,length(u-uFld.xy)+18.*(n1-.5));
    if(uFld.w>.5) g=mix(g,paddy(u,g,A),out_); else if(uFld.w<-.5) g=mix(g,g*vec3(.34,.52,.42)*(.55+.9*n2),out_*(.65+.35*n1));      // the hills wear forest, dark between the crowns
    float worn=max(smoothstep(.34,.62,m.y+(n2-.5)*.35+(n4-.5)*.25),.8*smoothstep(.30,.95,m.x+(n2-.5)*.6+(n4-.5)*.3));
    g=mix(g,C*vec3(4.5,2.65,4.3)*(.74+.45*n4),worn)*(1.-.42*m.x*m.x);
    return mix(g,C*vec3(.85,.78,.66),uWet*smoothstep(-.35,-1.0,y+n2*.3))*1.12*cloud(u); }`;
/* Sunlight that comes through a leaf from behind. */
export const GLOW = (k) => `#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
  { vec3 L=directionalLights[0].direction; float thru=pow(max(0.,dot(-geometryViewDir,L)),3.);
    reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.95,1.05,.35)*(.075+${k}*thru); }
  #endif`;

/* ctx: { U, small, still, tex, ground, nature, dirty } */
export function makeLife(s, ctx) {
  const { U, small, still, ground, nature } = ctx;
  const own = [], cover = s.cover, river = s.env.water?.[0] === 'river';
  const life = { s, rings: [], update: () => {}, dispose: () => own.forEach((o) => o.dispose()), thin: () => thin(life) };
  const mine = (o) => { own.push(o); return o; };
  const steps = [];
  const size = clamp(s.R / 20, 1.15, 2.5), day = () => 1 - smooth(0.55, 0.9, U.uNight.value), F = s.focus;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YZX'), S3 = new THREE.Vector3();
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3();
  const done = (f) => { f.im.instanceMatrix.needsUpdate = true; f.fl.needsUpdate = true; };

  if (!river) {
    const reach = s.R * 2.5, near = clamp(reach * 0.75, 26, 58), wide = clamp(reach * 2.3, 90, 330);
    const add = (geo, n, L, tall, seed) => {
      const ring = grassRing(s, ctx, cover, geo, n, L, tall, seed); mine(ring.mesh.geometry); mine(ring.mesh.material); s.group.add(ring.mesh); life.rings.push(ring);
    };
    add(tuft(small ? 5 : 8, 0.013, 3, 0.2), small ? 5200 : 26000, near, 1, 3);
    add(tuft(small ? 7 : 11, 0.026, 4, 0.85), small ? 5200 : 30000, wide, 1.05, 5);
    add(flower(), small ? 160 : 620, near, 1, 9);
    leaves(); kash(); if (!still) butterflies();
  }
  if (s.env.water && !river) { lilies(); if (!still) ducks(); }
  waders();
  if (!river && !s.env.town) cattle();
  walkers();
  if (!still) { egrets(); kites(); crows(); doves(); }
  mine(cover.tex);

  const eye = new THREE.Vector3(), look = new THREE.Vector3();
  life.update = (t, dt, camera) => {
    eye.copy(camera.position); camera.getWorldDirection(look); look.y = 0;
    const flat = look.length(); look.normalize();
    const far = Math.hypot(eye.x - s.focus.x, eye.z - s.focus.z);
    for (const r of life.rings) { const q = Math.min(r.L * 0.42 * flat, far); r.c.set(eye.x + look.x * q, eye.z + look.z * q); }
    for (const f of steps) f(t, dt, eye, look);
  };
  return life;

  /* ---------------------------------------------------------------- plants */
  function leaves() {                          // single leaves letting go of the nearby trees
    const trees = s.trees || []; if (!trees.length || still) return;
    const n = small ? 40 : 150, g = mine(new THREE.InstancedBufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0, 0.05, -0.24, 0.5, 0, 0, 0, 0.05, 0.24, 0, -0.03, 0]), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    g.setIndex([0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0]); g.instanceCount = n;
    const o = new Float32Array(n * 4), q = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const [x, z, sc] = trees[Math.floor(Math.random() * trees.length)], a = Math.random() * TAU, r = (1.5 + Math.random() * 3.5) * sc;
      o.set([x + Math.cos(a) * r, (4 + Math.random() * 4.5) * sc, z + Math.sin(a) * r, Math.random()], i * 4); q.set([Math.random(), 0.75 + Math.random() * 0.6], i * 2);
    }
    g.setAttribute('o', new THREE.InstancedBufferAttribute(o, 4)); g.setAttribute('q', new THREE.InstancedBufferAttribute(q, 2));
    const m = mine(new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }));
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uTime: U.uTime, uWind: U.uWind, uH: { value: cover.tex }, uR: { value: cover.rect } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${WIND}\nuniform sampler2D uH; uniform vec3 uR; attribute vec4 o; attribute vec2 q; varying vec3 vC;
        mat3 spin(vec3 a){ vec3 c=cos(a),n=sin(a); return mat3(c.y,0.,-n.y,0.,1.,0.,n.y,0.,c.y)*mat3(1.,0.,0.,0.,c.x,n.x,0.,-n.x,c.x)*mat3(c.z,n.z,0.,-n.z,c.z,0.,0.,0.,1.); }`)
        .replace('#include <beginnormal_vertex>', `float cyc=uTime*(.045+.03*q.x)+o.w, k=fract(cyc), fall=min(1.,k/.72);
          vec2 at=o.xz+vec2(.8,.6)*fall*(3.+5.*q.x)+vec2(sin(fall*19.*q.y+o.w*40.),cos(fall*16.*q.y+o.w*17.))*.55*fall*(1.-fall)*3.;
          float g0=textureLod(uH,(at-uR.xy)*uR.z,0.).r+.05;
          mat3 T=spin(mix(vec3(sin(fall*31.+o.w*9.)*1.3,fall*15.+o.w*30.,cos(fall*27.+q.x*9.)*1.2),vec3(.15,o.w*30.+15.,.1),smoothstep(.93,1.,fall)));
          vec3 objectNormal=T*normal; vC=mix(vec3(.36,.42,.10),mix(vec3(.62,.44,.10),vec3(.36,.19,.08),q.x),smoothstep(.2,.6,fract(o.w*7.)));`)
        .replace('#include <begin_vertex>', `vec3 transformed=T*position*.17*q.y*smoothstep(0.,.04,k)*(1.-smoothstep(.96,1.,k)); transformed+=vec3(at.x,mix(o.y,g0,fall),at.y);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC;').replace('#include <color_fragment>', 'diffuseColor.rgb*=vC;');
    };
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.layers.set(1); s.group.add(mesh);
  }

  function scatter(parts, spots, mat, up = 0) {
    if (!parts || !spots.length) return;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), V = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    for (const p of parts) {
      const im = new THREE.InstancedMesh(p.g, mat(p.mat), spots.length); mine(im);
      spots.forEach(([x, y, z, sc], i) => im.setMatrixAt(i, M.compose(P.set(x, y + up, z), Q.setFromAxisAngle(Y, Math.random() * TAU), V.setScalar(sc))));
      im.frustumCulled = false; im.receiveShadow = true; s.group.add(im);
    }
  }
  /* Points where the land's height falls in a band, near the landmark: the shore, or the shallows just off it. */
  function shore(n, lo, hi, reach = 2.6, clump = 0) {
    const out = []; let seed = null;
    for (let i = 0; i < n * 260 && out.length < n; i++) {
      let x, z;
      if (clump && seed && Math.random() < clump) { x = seed[0] + (Math.random() - 0.5) * 9; z = seed[1] + (Math.random() - 0.5) * 9; }
      else { const a = Math.random() * TAU, d = s.R * reach * Math.sqrt(Math.random()); x = s.focus.x + Math.cos(a) * d; z = s.focus.z + Math.sin(a) * d; }
      const h = ground(s, x, z);
      if (h > lo && h < hi && !out.some((o) => Math.hypot(o[0] - x, o[2] - z) < 1.3)) { out.push([x, h, z]); seed = [x, z]; }
    }
    return out;
  }
  function lilies() { scatter(nature.shapla, shore(small ? 12 : 34, -2.9, -1.15, 2.2, 0.82).map(([x, , z]) => [x, s.level + 0.02, z, 1.1 + Math.random() * 0.9]), (m) => ctx.plantMat(m, 'float')); }
  function kash() {
    const n = small ? 8 : 26, spots = s.env.water ? shore(n, -0.55, -0.08, 2.4, 0.75) : [];
    if (!spots.length) {                       // no water here: a few stands out in the field, off to the sides
      for (let i = 0; i < n * 0.6; i++) { const sd = i % 2 ? 1 : -1, x = s.focus.x + sd * s.R * (1.35 + Math.random() * 0.5), z = s.focus.z + s.R * (0.1 + Math.random() * 0.5), y = ground(s, x, z); if (cover.at(x, z)) spots.push([x, y, z]); }
    }
    scatter(nature.kash, spots.map(([x, y, z]) => [x, y - 0.06, z, 0.75 + Math.random() * 0.4]), (m) => ctx.plantMat(m, 'reed'));
  }

  /* ---------------------------------------------------------------- people and cattle */
  function figure(kind, layer = 0) {            // one figure, moved as a whole
    const g = new THREE.Group(); for (const p of nature[kind] || []) { const m = new THREE.Mesh(p.g, ctx.still_()); m.castShadow = !small; m.receiveShadow = true; m.layers.set(layer); g.add(m); }
    s.group.add(g); return g;
  }
  function walkers() {                         // a few people on the path, each at their own pace; they turn round at either end
    const L = cover.line; let long = 0; const at = [0]; for (let i = 1; i < L.length; i++) at.push(long += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    if (long < 9) return;
    const end = Math.min(long, s.R * 1.6), who = [['man', 0.82, 0.55], ['woman', 0.70, 0.30], ['woman2', 0.66, 0.36], ['man2', 0.9, 0.85]].slice(0, small || end < 25 ? 2 : 4);
    const put = who.map(([k, v, a], i) => ({ g: figure(k), v, a: a * end * 2 + i, off: (i % 2 ? 1 : -1) * 0.45, i }));
    steps.push((t) => {
      for (const p of put) {
        const q = (t * p.v + p.a) % (end * 2), back = q > end, d = back ? end * 2 - q : q; let i = 1; while (i < at.length - 1 && at[i] < d) i++;
        const [ax, az] = L[i - 1], [bx, bz] = L[i], f = (d - at[i - 1]) / Math.max(1e-3, at[i] - at[i - 1]), l = Math.hypot(bx - ax, bz - az), sx = back ? -1 : 1, dx = (bx - ax) / l * sx, dz = (bz - az) / l * sx, x = ax + (bx - ax) * f - dz * p.off, z = az + (bz - az) * f + dx * p.off, w = t * p.v * 4.1 + p.i * 2;
        p.g.position.set(x, ground(s, x, z) + 0.02 + Math.abs(Math.sin(w)) * 0.025, z); p.g.rotation.set(0, Math.atan2(-dz, dx) + Math.sin(w) * 0.05, Math.sin(w * 2) * 0.012 - 0.02);
        const edge = Math.min(q, Math.abs(q - end), end * 2 - q); p.g.scale.setScalar(smooth(0, 0.5, edge) || 1e-3);
      }
    });
  }
  function cattle() {
    const n = small ? 2 : 5; let m = 0, hx = 0, hz = 0;
    for (let t = 0; t < 200 && m < n; t++) {
      const sd = m || Math.random() < 0.5 ? -1 : 1, x = m ? hx + (Math.random() - 0.5) * 15 : s.focus.x + sd * s.R * (1.0 + Math.random() * 0.45), z = m ? hz + (Math.random() - 0.5) * 11 : s.focus.z + s.R * (0.05 + Math.random() * 0.6);
      if (!cover.at(x, z) || !cover.at(x + 1.5, z) || !cover.at(x - 1.5, z) || (x > s.lo[0] - 3 && x < s.hi[0] + 3 && z < -s.lo[1] + 3)) continue;
      if (!m) { hx = x; hz = z; }
      const g = figure(m % 3 === 1 ? 'cow2' : 'cow'), a = Math.random() * TAU, k = Math.random() * 9; g.scale.setScalar(0.92 + Math.random() * 0.2); m++;
      g.position.set(x, ground(s, x, z) - 0.02, z); g.rotation.y = a;
      steps.push((t) => { g.rotation.y = a + Math.sin(t * 0.11 + k) * 0.22; g.rotation.z = Math.sin(t * 0.9 + k) * 0.008; });
    }
  }

  /* ---------------------------------------------------------------- birds */
  /* A flock is one instanced mesh. `fl` tells the shader each bird's place in its wing beat and how hard it is beating. */
  function flock(kind, n, wing, layer = 1) {
    const src = nature[kind]?.[0]; if (!src) return null;
    const g = new THREE.BufferGeometry(); g.setIndex(src.g.index); for (const k in src.g.attributes) g.setAttribute(k, src.g.attributes[k]);
    const fl = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); fl.setUsage(THREE.DynamicDrawUsage); g.setAttribute('fl', fl); mine(g);
    const m = mine(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, envMapIntensity: 0.9, side: THREE.DoubleSide }));
    if (wing) {
      const [w0, elbow, back, up, a, b] = wing;
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fl;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
          { float az=abs(position.z), d=position.x>${back.toFixed(3)}?max(0.,az-${w0.toFixed(3)}):0.;       // shoulder first, then the wrist a moment later
            float a1=${up.toFixed(3)}+fl.y*${a.toFixed(3)}*sin(fl.x), a2=-${(up * 0.9).toFixed(3)}+fl.y*${b.toFixed(3)}*sin(fl.x-1.2), i=min(d,${elbow.toFixed(3)}), o=max(0.,d-${elbow.toFixed(3)});
            if(d>0.){ transformed.y+=sin(a1)*i+sin(a1+a2)*o; transformed.z=sign(position.z)*(${w0.toFixed(3)}+cos(a1)*i+cos(a1+a2)*o); transformed.x-=o*fl.y*.16*max(0.,cos(fl.x)); }
            transformed.y-=fl.y*.045*sin(fl.x); }`);
      };
      m.customProgramCacheKey = () => kind;
    }
    const im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; im.layers.set(layer); mine(im); s.group.add(im);
    return { im, fl, phase: Float32Array.from({ length: n }, () => Math.random() * TAU), beat: new Float32Array(n).fill(1) };
  }
  /* Puts bird i on its path, facing where it is going and leaning into the turn. */
  function fly(f, i, path, t, size, lean = 5) {
    path(i, t, p0); path(i, t + 0.12, p1); path(i, t + 0.5, p2);
    const ax = p1.x - p0.x, az = p1.z - p0.z, bx = p2.x - p1.x, bz = p2.z - p1.z, turn = (ax * bz - az * bx) / ((Math.hypot(ax, az) * Math.hypot(bx, bz)) || 1);
    E.set(clamp(turn * lean, -0.8, 0.8), Math.atan2(-az, ax), clamp(Math.atan2(p1.y - p0.y, Math.hypot(ax, az)), -0.6, 0.6) * 0.8);
    f.im.setMatrixAt(i, M.compose(p0, Q.setFromEuler(E), S3.setScalar(size)));
  }
  function stand(f, i, x, y, z, yaw, tilt, size) { E.set(0, yaw, tilt); f.im.setMatrixAt(i, M.compose(p0.set(x, y, z), Q.setFromEuler(E), S3.setScalar(size))); }
  function flap(f, i, dt, rate, want) {         // glides are eased into, never switched
    f.beat[i] += (want - f.beat[i]) * Math.min(1, dt * 3); f.phase[i] = (f.phase[i] + dt * rate * (0.45 + 0.55 * f.beat[i])) % TAU; f.fl.setXY(i, f.phase[i], f.beat[i]);
  }
  function egrets() {                          // a loose line crossing the sky
    const n = small ? 4 : 7, f = flock('egret', n, [0.06, 0.34, -0.18, 0.12, 0.62, 0.55]); if (!f) return;
    const r = s.R * 1.75, w = (4.2 + s.R * 0.045) / r, a0 = Math.random() * TAU, h = F.y + s.R * 0.52;
    const path = (i, t, o) => { const k = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, a = a0 + (t - k * 0.42 * size) * w, q = r + sd * k * 1.35 * size;
      return o.set(F.x + Math.cos(a) * q, h + Math.sin(a * 2.3 + 1) * s.R * 0.07 + Math.sin(t * 0.7 + i * 2) * 0.25, F.z - s.R * 0.25 + Math.sin(a) * q * 0.82); };
    steps.push((t, dt) => { const k = day(); for (let i = 0; i < n; i++) { flap(f, i, dt, 13.5 + (i % 3), Math.sin(t * 0.31 + i * 0.35) > 0.86 ? 0.05 : 1); fly(f, i, path, t, size * k); } done(f); });
  }
  function kites() {                           // two of them, riding warm air and hardly ever beating their wings
    const n = 2, f = flock('kite', n, [0.05, 0.32, -0.185, 0.16, 0.42, 0.34]); if (!f) return;
    const path = (i, t, o) => { const a = t * (0.21 + i * 0.03) + i * 2.6, r = s.R * (0.44 + i * 0.12);
      return o.set(F.x + s.R * (0.55 - i * 0.95) + Math.sin(t * 0.021 + i) * s.R * 0.2 + Math.cos(a) * r, F.y + s.R * (0.72 + i * 0.08) + Math.sin(t * 0.09 + i * 2) * s.R * 0.05, F.z - s.R * 0.5 + Math.sin(a) * r); };
    steps.push((t, dt) => { const k = day(); for (let i = 0; i < n; i++) { flap(f, i, dt, 11, Math.sin(t * 0.37 + i * 2.1) > 0.8 ? 0.9 : 0.04); fly(f, i, path, t, size * 1.05 * k, 4.2); } done(f); });
  }
  function crows() {                           // each keeps its own way through a wandering, untidy group
    const n = small ? 5 : 11, f = flock('crow', n, [0.04, 0.17, -0.118, 0.10, 0.66, 0.5]); if (!f) return;
    const q = Array.from({ length: n }, () => [Math.random() * TAU, Math.random() * TAU, 0.7 + Math.random() * 0.6, Math.random() * 2.6]);
    const path = (i, t, o) => { const [a, b, c, lag] = q[i], u = t - lag, r = s.R * 1.28, w = u * 0.15;
      return o.set(F.x + Math.cos(w) * r + Math.sin(u * 0.53 * c + a) * 3.2 * size, F.y + s.R * 0.30 + Math.sin(u * 0.41 + b) * 1.6 * size + Math.sin(w * 1.7) * s.R * 0.1, F.z - s.R * 0.3 + Math.sin(w * 1.31 + 0.6) * r * 0.75 + Math.cos(u * 0.47 * c + b) * 3.2 * size); };
    steps.push((t, dt) => { const k = day(); for (let i = 0; i < n; i++) { flap(f, i, dt, 22 + q[i][2] * 5, Math.sin(t * 0.9 + q[i][0] * 3) > 0.55 ? 0.1 : 1); fly(f, i, path, t, size * 1.1 * k, 3); } done(f); });
  }
  /* Pigeons live on the building. They sit on real ledges found by dropping lines onto the model, and now and then
     the whole group bursts off, wheels round the building and settles again. */
  function doves() {
    const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), want = small ? 5 : 12, spots = [];
    const [x0, y0] = s.lo, [x1, y1, top] = s.hi, open = river ? 0.3 : 1; ray.far = top + 20;
    for (let i = 0; i < 26 && spots.length < want; i++) {
      const c = i % 3 && spots.length ? spots[spots.length - 1] : null;   // they like to sit near each other
      const x = c ? c[0] + (Math.random() - 0.5) * 3 : F.x + (Math.random() - 0.5) * (x1 - x0) * 0.8 * open, z = c ? c[2] + (Math.random() - 0.5) * 1.5 : -(y0 + (y1 - y0) * (0.1 + Math.random() * 0.8));
      ray.set(p0.set(x, top + 5, z), down); const h = ray.intersectObject(s.model, true)[0];
      if (h && h.face && Math.abs(h.face.normal.y) > 0.8 && h.point.y > 2 && !spots.some((o) => Math.hypot(o[0] - x, o[2] - z) < 0.5)) spots.push([x, h.point.y, z]);
    }
    const pair = spots.length > 5 ? spots.splice(-2) : [], n = spots.length; if (!n) return;
    const doel = pair.length ? flock('doel', 2, null) : null;            // and a pair of magpie-robins, the national bird, tails up on the ledge
    const sit = flock('dove_s', n, null), air = flock('dove', n, [0.036, 0.14, -0.092, 0.16, 0.85, 0.6]); if (!sit || !air) return;
    const yaw = spots.map(() => Math.random() * TAU), T = 34, OUT = 13, big = size * 1.15, lag = spots.map(() => Math.random() * 0.8), C = [F.x, F.z];
    const path = (i, t, o) => { const u = clamp((t - lag[i]) / (OUT - 0.9)), k = smooth(0, 0.16, u) * (1 - smooth(0.82, 1, u)), a0 = Math.atan2(spots[i][2] - C[1], spots[i][0] - C[0]), a = a0 + u * TAU * 1.0, r = s.R * 0.95 + (i % 4) * 0.8 * size;
      return o.set(spots[i][0] + (C[0] + Math.cos(a) * r - spots[i][0]) * k, spots[i][1] + (F.y + s.R * 0.34 + (i % 3) * 0.7 * size + Math.sin(u * 14 + i) * 0.6 - spots[i][1]) * k + Math.sin(Math.min(1, u * 9) * Math.PI) * 0.8, spots[i][2] + (C[1] + Math.sin(a) * r * 0.85 - spots[i][2]) * k); };
    const from = Math.random() * 6 - 9;
    steps.push((t, dt) => {
      const built = U.uReveal.value > 9e3 ? 1 : 0, k = day() * built, c = ((t + from) % T + T) % T - (T - OUT);
      for (let i = 0; i < n; i++) {
        const up = c > lag[i] && c < lag[i] + OUT - 0.95, [x, y, z] = spots[i];
        if (up) { flap(air, i, dt, 34, c > 3 && Math.sin(c * 2.1 + i) > 0.75 ? 0.15 : 1); fly(air, i, path, c, big * k, 3); } else stand(air, i, 0, -99, 0, 0, 0, 0);
        const q = t * 0.6 + i * 7.3, turn = Math.floor(q / 3), e = smooth(0, 0.12, (q / 3) % 1);      // small, quick changes of heart
        const w = (j) => yaw[i] + Math.sin(j * 12.9 + i * 3) * 0.9;
        stand(sit, i, x, y, z, w(turn - 1) + (w(turn) - w(turn - 1)) * e, Math.sin(turn * 5.1 + i) > 0.35 ? -0.42 * Math.max(0, Math.sin(q * 5)) : 0, up ? 0 : big * built);
      }
      if (doel) { pair.forEach(([x, y, z], i) => { const j = Math.floor(t * 0.55 + i * 0.5), u = smooth(0, 0.10, (t * 0.55 + i * 0.5) % 1), a = (k) => Math.sin(k * 7.9 + i * 4) * 2.4; stand(doel, i, x, y + Math.sin(u * Math.PI) * 0.12, z, a(j - 1) + (a(j) - a(j - 1)) * u, 0.12 * Math.sin(t * 3 + i) ** 8, big * 1.15 * built); }); done(doel); }
      done(sit); done(air);
    });
  }
  function waders() {                          // white egrets stalking along the water, or through wet grass
    const wet = s.env.water && !river, n = river ? 0 : small ? 2 : 5; if (!n) return;
    const spots = (wet ? shore(n, -1.0, -0.35, 1.9, 0.5) : shore(40, -9, 9, 1.35).filter(([x, , z]) => cover.at(x, z) && z > F.z + s.R * 0.1 && Math.abs(x - F.x) > s.R * 0.35)).slice(0, n);
    const f = spots.length && flock('egret_s', spots.length, null); if (!f) return;
    f.im.castShadow = true; const yaw = spots.map(() => Math.random() * TAU), sc = Math.min(1.7, size * 1.05);
    const place = (t) => { spots.forEach(([x, , z], i) => {
      const T = 9 + i, c = t / T + i * 0.37, k = Math.floor(c), u = smooth(0.62, 0.95, c - k), a = (j) => yaw[i] + Math.sin(j * 7.7 + i) * 1.2, at = (j) => [x + Math.sin(j * 3.1 + i) * 1.1, z + Math.cos(j * 2.3 + i * 2) * 1.1];
      const [xa, za] = at(k), [xb, zb] = at(k + 1), px = xa + (xb - xa) * u, pz = za + (zb - za) * u, step = u > 0 && u < 1 ? Math.sin(u * 28) : 0;
      stand(f, i, px, Math.max(ground(s, px, pz), (s.level ?? -9) - 0.22) - 0.02 + Math.abs(step) * 0.02, pz, a(k) + (a(k + 1) - a(k)) * smooth(0.5, 0.66, c - k), step * 0.05 - 0.10 * Math.max(0, Math.sin(t * 0.8 + i * 2)) ** 4, sc);
    }); f.im.instanceMatrix.needsUpdate = true; };
    place(0); if (!still) steps.push(place);
  }
  function ducks() {
    const n = small ? 4 : 7, f = flock('duck', n, null, 0), home = shore(1, -4.3, -2.2, 1.7)[0]; if (!f || !home) return;
    const at = (t, o) => { o.x = home[0] + Math.sin(t * 0.083) * 5.5 + Math.sin(t * 0.19 + 2) * 1.6; o.z = home[2] + Math.cos(t * 0.067) * 3.2; return o; };
    const path = (i, t, o) => { at(t - i * 1.9, o); const a = i ? Math.sin(i * 5.3) * 0.5 : 0; o.x += a; o.z += Math.cos(i * 3.7) * (i ? 0.5 : 0); o.y = s.level - 0.01 + Math.sin(t * 2 + i * 1.7) * 0.015; if (ground(s, o.x, o.z) > s.level - 0.15) o.y = -50; return o; };
    steps.push((t) => { for (let i = 0; i < n; i++) fly(f, i, path, t, i ? 1.35 : 1.5, 0); f.im.instanceMatrix.needsUpdate = true; });
  }
  function butterflies() {                     // they keep to the grass in front of whoever is looking
    const n = small ? 4 : 9, f = flock('butterfly', n, [0.010, 9, -9, 0.35, 1.05, 0]); if (!f) return;
    const L = 17, q = Array.from({ length: n }, () => [Math.random() * L, Math.random() * L, Math.random() * TAU, 0.7 + Math.random() * 0.6]); let cx = 0, cz = 0;
    const wrap = (v, c) => ((v - c + L / 2) % L + L) % L - L / 2 + c;
    const path = (i, t, o) => { const [x, z, a, c] = q[i], wx = wrap(x, cx), wz = wrap(z, cz);
      o.x = wx + Math.sin(t * 0.43 * c + a) * 1.7 + Math.sin(t * 1.9 + a * 3) * 0.28; o.z = wz + Math.cos(t * 0.37 * c + a * 2) * 1.7 + Math.cos(t * 1.6 + a) * 0.28; o.y = cover.height(o.x, o.z) + 0.62 + Math.sin(t * 0.6 + a) * 0.25 + Math.abs(Math.sin(t * 3.3 * c + a)) * 0.16; return o; };
    steps.push((t, dt, eye, look) => { cx = eye.x + look.x * 10; cz = eye.z + look.z * 10; const k = day(); for (let i = 0; i < n; i++) { flap(f, i, dt, 27 * q[i][3], 1); fly(f, i, path, t, cover.at(wrap(q[i][0], cx), wrap(q[i][1], cz)) ? 0.42 * k : 0, 2); } done(f); });
  }
}

/* Fewer but broader blades when the machine is struggling; the page asks for this before it softens the picture. */
function thin(life) {
  let left = false;
  for (const r of life.rings) { const g = r.mesh.geometry; if (g.instanceCount > r.n * 0.3) { g.instanceCount = Math.floor(g.instanceCount * 0.72); r.full.value = Math.sqrt(r.n / g.instanceCount); left = true; } }
  return left;
}

/* A small picture of the land: its height, where grass may grow (not on paving, floors or in water), how close the
   walls are, and the footpath that leads away from the front of the building. */
export function coverMap(s, ground, small) {
  const n = small ? 192 : 384, half = clamp(s.R * 4.4 + 40, 90, 460), x0 = s.focus.x - half, z0 = s.focus.z - half, cell = half * 2 / n;
  const H = new Float32Array(n * n), G = new Float32Array(n * n).fill(1), W = new Float32Array(n * n), T = new Float32Array(n * n), wet = s.env.water ? s.level ?? -0.75 : -1e3;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const h = ground(s, x0 + (i + 0.5) * cell, z0 + (j + 0.5) * cell); H[j * n + i] = h; if (h < wet + 0.25) G[j * n + i] = 0; }
  // everything the building lays on the ground is stamped out, triangle by triangle
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  s.model.updateMatrixWorld(true);
  s.model.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position, ix = o.geometry.index, m = ix ? ix.count : p.count;
    for (let k = 0; k < m; k += 3) {
      const g = (v, q) => v.fromBufferAttribute(p, ix ? ix.getX(k + q) : k + q).applyMatrix4(o.matrixWorld);
      g(a, 0); g(b, 1); g(c, 2);
      if (Math.min(a.y, b.y, c.y) > 0.55) continue;
      const w = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)), q = Math.min(160, Math.ceil(w / cell * 1.5) + 1);
      for (let u = 0; u <= q; u++) for (let v = 0; v <= q - u; v++) {
        const r = q - u - v, i = Math.floor(((a.x * u + b.x * v + c.x * r) / q - x0) / cell), j = Math.floor(((a.z * u + b.z * v + c.z * r) / q - z0) / cell);
        if (i >= 0 && j >= 0 && i < n && j < n) { G[j * n + i] = 0; W[j * n + i] = 1; }
      }
    }
  });
  const road = [];                             // the middle of the path, point by point, for those who walk it
  path();
  for (let k = 0, w = Math.max(1, Math.round(1.1 / cell)); k < 2; k++) soften(W, n, w);     // from the wall outwards
  const d = new Uint16Array(n * n * 4), hf = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < n * n; i++) { d[i * 4] = hf(H[i]); d[i * 4 + 1] = hf(G[i]); d[i * 4 + 2] = hf(W[i]); d[i * 4 + 3] = hf(T[i]); }
  const tex = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const id = (x, z) => { const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell); return i < 0 || j < 0 || i >= n || j >= n ? -1 : j * n + i; };
  return { tex, rect: new THREE.Vector3(x0, z0, 1 / (half * 2)), at: (x, z) => { const i = id(x, z); return i >= 0 && G[i] > 0 && T[i] < 0.2; }, path: (x, z) => { const i = id(x, z); return i < 0 ? 0 : T[i]; }, line: road, height: (x, z) => { const i = id(x, z); return i < 0 ? 0 : H[i]; } };

  function path() {                            // starts where the building comes furthest towards the visitor
    if (['river', 'lake'].includes(s.env.water?.[0]) || s.env.town) return;
    const mid = Math.round((s.cx - x0) / cell), span = Math.ceil(s.Rb / cell); let front = -1, sum = 0, m = 0;
    for (let j = n - 1; j >= 0 && front < 0; j--) { let c = 0; for (let i = Math.max(0, mid - span); i < Math.min(n, mid + span); i++) c += W[j * n + i]; if (c * cell > 1.7) front = j; }      // a flagpole out in front is not the way in
    if (front < 0) return;
    for (let j = Math.max(0, front - Math.ceil(1.2 / cell)); j <= front; j++) for (let i = Math.max(0, mid - span); i < Math.min(n, mid + span); i++) if (W[j * n + i]) { sum += i; m++; }
    const px = x0 + (sum / m + 0.5) * cell, wide = clamp((s.hi[0] - s.lo[0]) * 0.06, 0.9, 2.1);
    for (let j = front - 1; j < n; j++) {
      const go = (j - front) * cell, e = smooth(3, 45, go), x = px + e * (Math.sin(go * 0.055) * 3.4 + Math.sin(go * 0.021 + 1) * 6);
      if (go > 2 && H[j * n + clamp(Math.round((x - x0) / cell), 0, n - 1)] < wet + 0.3) break;             // down to the water's edge
      if (go > 1) road.push([x, z0 + (j + 0.5) * cell]);
      for (let i = 0; i < n; i++) { const v = 1 - smooth(wide * 0.7, wide * 1.5 + cell * 0.5, Math.abs(x0 + (i + 0.5) * cell - x)); if (v > T[j * n + i]) T[j * n + i] = v; }
    }
  }
}
function soften(a, n, r) {                     // a plain box blur, along the rows and then down the columns
  const b = new Float32Array(n);
  for (const [step, line] of [[1, n], [n, 1]]) for (let q = 0; q < n; q++) {
    for (let i = 0; i < n; i++) { let v = 0; for (let k = -r; k <= r; k++) v += a[q * line + clamp(i + k, 0, n - 1) * step]; b[i] = v / (r * 2 + 1); }
    for (let i = 0; i < n; i++) a[q * line + i * step] = b[i];
  }
}

/* A tuft of real blades: each one curves outwards and narrows to a point. `sd` is the blade's sideways direction,
   so far-off blades can be widened instead of flickering. */
function tuft(blades, width, seed, spread) {
  const P = [], Nn = [], Sd = [], T = [], I = []; let r = seed * 0.137;
  const R = () => (r = (r * 9301.7 + 0.2113) % 1);
  for (let k = 0; k < blades; k++) {
    const a = k / blades * TAU + R(), d = 0.02 + Math.sqrt(R()) * spread, h = 0.55 + R() * 0.55, lean = 0.12 + R() * 0.42, ox = Math.cos(a) * d, oz = Math.sin(a) * d, dx = Math.cos(a + R() - 0.5), dz = Math.sin(a + R() - 0.5), b = P.length / 3;
    for (const [t, w] of [[0, 0.8], [0.38, 1], [0.74, 0.66], [1, 0]]) for (const e of w ? [-1, 1] : [0]) {
      P.push(ox + dx * lean * h * t * t, h * (t - 0.22 * lean * t * t), oz + dz * lean * h * t * t); Sd.push(-dz * e * w * width, 0, dx * e * w * width);
      const l = Math.hypot(dx * 0.35, 1, dz * 0.35); Nn.push(dx * 0.35 / l, 1 / l, dz * 0.35 / l); T.push(t, 0);
    }
    for (const q of [0, 2]) I.push(b + q, b + q + 1, b + q + 3, b + q, b + q + 3, b + q + 2);
    I.push(b + 4, b + 5, b + 6);
  }
  return [P, Nn, Sd, T, I];
}
/* A field flower: a stem and five petals. The second value of `t` marks petals (1) and the heart (2). */
function flower() {
  const P = [0, 0, 0, 0, 1, 0], Nn = [0, 1, 0, 0, 1, 0], Sd = [-0.007, 0, 0, 0.007, 0, 0], T = [0, 0, 1, 0], I = [];
  P.push(0, 0, 0, 0, 1, 0); Nn.push(0, 1, 0, 0, 1, 0); Sd.push(0.007, 0, 0, -0.007, 0, 0); T.push(0, 0, 1, 0); I.push(0, 2, 3, 0, 3, 1);
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, b = P.length / 3, q = (r, e, y) => { P.push(Math.cos(a + e) * r, y, Math.sin(a + e) * r); Nn.push(0, 1, 0); Sd.push(0, 0, 0); T.push(1, 1); }; q(0, 0, 1); q(0.075, -0.45, 1.03); q(0.115, 0, 1.02); q(0.075, 0.45, 1.03); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const b = P.length / 3; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; P.push(Math.cos(a) * 0.028, 1.045, Math.sin(a) * 0.028); Nn.push(0, 1, 0); Sd.push(0, 0, 0); T.push(1, 2); } I.push(b, b + 1, b + 2, b, b + 2, b + 3, b, b + 3, b + 4, b, b + 4, b + 5);
  return [P, Nn, Sd, T, I];
}
/* A square of plants that follows the viewer. Each plant keeps its place in the world; those left behind reappear ahead. */
function grassRing(s, { U, tex }, cover, [P, Nn, Sd, T, I], n, L, tall, seed) {
  const g = new THREE.InstancedBufferGeometry(), f = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k), o = new Float32Array(n * 4), side = Math.ceil(Math.sqrt(n));
  g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(Nn, 3)); g.setAttribute('sd', f(Sd, 3)); g.setAttribute('t', f(T, 2)); g.setIndex(I);
  const order = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }   // shuffled, so thinning is even
  order.forEach((q, i) => o.set([(q % side + Math.random()) / side, (Math.floor(q / side) + Math.random()) / side, Math.random(), Math.random()], i * 4));
  g.setAttribute('o', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
  const full = { value: 1 }, c = new THREE.Vector2(), m = new THREE.MeshStandardMaterial({ roughness: 0.82, side: THREE.DoubleSide, envMapIntensity: 0.75, color: '#b7d69c' });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: U.uTime, uWind: U.uWind, uNight: U.uNight, uC: { value: c }, uL: { value: L }, uFull: full, uTall: { value: tall }, uH: { value: cover.tex }, uR: { value: cover.rect }, uFld: { value: s.fields }, uWet: { value: s.env.water ? 1 : 0 }, tA: { value: tex('grass', 'col') }, tB: { value: tex('grass2', 'col') }, tC: { value: tex('mud', 'col') } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${WIND}\nuniform sampler2D uH,tA,tB,tC; uniform vec2 uC; uniform vec3 uR; uniform float uL,uTall,uFull; attribute vec4 o; attribute vec3 sd; attribute vec2 t; varying vec3 vC;
      ${SOIL((a, u) => `textureLod(${a},${u},3.5).rgb`)}`)
      .replace('#include <beginnormal_vertex>', `vec2 w=mod((o.xy-.5)*uL-uC+.5*uL,uL)-.5*uL+uC; vec4 land=textureLod(uH,(w-uR.xy)*uR.z,0.);
        float yw=o.w*6.283, cy=cos(yw), sy=sin(yw); mat2 Y2=mat2(cy,sy,-sy,cy);
        vec3 objectNormal=normal; objectNormal.xz=Y2*objectNormal.xz;`)
      .replace('#include <begin_vertex>', `
        float away=length(w-uC), wild=smoothstep(.35,.8,ns(w*.075+4.)*.7+ns(w*.31)*.3), H=mix(.17,.52,wild)*(.65+.7*o.z)*uTall;
        H*=step(.55,land.g)*(1.-smoothstep(.37*uL,.5*uL,away))*(1.-smoothstep(.18,.6,land.a+(o.z-.5)*.3))*(1.-.6*land.b); if(t.y>0.||${seed}.>8.) H*=1.; 
        float eye=distance(cameraPosition.xz,w), G=gust(w)+.10*sin(uTime*5.3+o.z*40.+w.x)*uWind, bow=t.x*t.x*G;
        vec3 q=position; float hh=${seed}.>8.?max(H,.001)*1.15:H; q=${seed}.>8.?vec3(q.x*step(.02,H),q.y*hh,q.z*step(.02,H)):q*vec3(step(.02,H)*uFull,hh,step(.02,H)*uFull); q+=sd*step(.02,H)*(1.+eye*.045)*uFull;
        q.xz=Y2*q.xz; q.xz+=vec2(.8,.6)*bow*hh*.75; q.y-=bow*G*hh*.24;
        vec3 transformed=vec3(w.x+q.x,land.r-.03+q.y,w.y+q.z);
        vec3 dirt=soil(w,land.r,land.ba); vC=mix(dirt*.50,dirt*mix(vec3(1.,1.,.96),mix(vec3(1.16,1.24,1.),vec3(1.5,1.36,.90),o.z*o.z),exp(-eye*.022))*(1.+.20*G*t.x),t.x); vC=mix(vC,dirt*(1.+.15*G),smoothstep(30.,150.,eye)*.6);
        if(t.y>.5) vC=t.y>1.5?vec3(.86,.58,.08):(o.w<.45?vec3(.92,.94,.90):o.w<.8?vec3(.98,.80,.16):vec3(.62,.42,.82));`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC;').replace('#include <color_fragment>', 'diffuseColor.rgb*=vC;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>', GLOW('.20'));
  };
  m.customProgramCacheKey = () => `grass${seed}`;
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.layers.set(1);
  return { mesh, n, L, c, full };
}

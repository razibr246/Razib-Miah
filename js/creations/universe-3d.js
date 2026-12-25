/* ============================================================================
   UNIVERSE 3D ENGINE — Single-Context WebGL + GLSL Earth & B-DNA Visualizer
   Maintains ONE shared THREE.WebGLRenderer across creations/science.html so
   browsers never hit WebGL context limits, and blits frames cleanly to any active
   2D stage (Powers of Ten Intro, #earth, #biology).
   ============================================================================ */
import * as THREE from '../../assets/vendor/three.module.js';

(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* Real recognizable continental landmass polygons [lon deg, lat deg] */
  const WORLD_POLYS = [
    // North America + Central America
    [[-168,65],[-162,70],[-138,70],[-112,72],[-95,70],[-82,63],[-76,62],[-65,58],[-55,52],[-60,46],[-67,45],[-70,41],[-75,36],[-81,30],[-80,25],[-83,29],[-90,29],[-97,26],[-96,19],[-88,21],[-84,11],[-78,8],[-82,9],[-89,14],[-95,16],[-105,20],[-112,28],[-117,32],[-122,38],[-124,48],[-135,57],[-152,60],[-166,61]],
    // Greenland
    [[-52,60],[-42,60],[-20,70],[-18,79],[-36,83],[-64,81],[-72,76],[-54,68]],
    // South America
    [[-78,10],[-70,12],[-62,10],[-50,2],[-35,-6],[-38,-14],[-40,-22],[-48,-27],[-54,-34],[-62,-40],[-67,-46],[-69,-54],[-74,-53],[-75,-42],[-72,-32],[-70,-18],[-78,-12],[-81,-5],[-79,3]],
    // Africa
    [[-17,15],[-13,28],[-6,36],[10,37],[12,33],[25,31],[33,31],[43,12],[51,12],[49,4],[41,-3],[40,-15],[35,-24],[28,-33],[18,-35],[14,-22],[12,-12],[9,4],[2,6],[-8,4],[-16,11]],
    // Madagascar
    [[49,-12],[50,-18],[46,-25],[43,-24],[45,-16]],
    // Europe + Eurasia West
    [[-9,37],[-9,43],[-2,43],[-4,48],[2,51],[8,54],[8,58],[5,61],[12,66],[20,70],[30,71],[42,67],[60,69],[60,52],[42,42],[28,41],[24,37],[16,38],[14,44],[9,44],[3,43],[-5,36]],
    // Britain & Ireland
    [[-6,50],[2,52],[-2,58],[-6,57]],
    // Asia + Arabia + India + Bengal + China + Siberia + Indochina
    [[28,41],[35,36],[35,28],[43,13],[58,22],[56,26],[62,25],[68,24],[73,18],[77,8],[81,16],[89,22],[92,21],[97,16],[100,8],[104,2],[104,10],[109,13],[107,21],[114,22],[121,25],[122,32],[120,38],[127,36],[129,40],[135,44],[141,52],[138,57],[152,60],[162,55],[172,64],[178,66],[160,70],[130,72],[104,76],[82,72],[60,69],[58,52],[44,42]],
    // Japan arc
    [[130,32],[136,34],[141,38],[144,44],[140,42],[136,37]],
    // Indonesia / Borneo / Sumatra / New Guinea
    [[96,5],[105,-5],[106,-7],[114,-8],[110,-6]],
    [[109,2],[117,5],[118,-3],[111,-3]],
    [[131,-2],[141,-3],[150,-9],[138,-8],[132,-5]],
    // Australia + New Zealand
    [[114,-22],[122,-17],[132,-12],[136,-15],[142,-11],[146,-18],[153,-27],[150,-37],[140,-38],[130,-32],[115,-34]],
    [[174,-36],[178,-38],[172,-44],[167,-46],[171,-41]],
    // Antarctica ice continent
    [[-180,-72],[-140,-74],[-100,-72],[-65,-65],[-52,-75],[-20,-71],[20,-69],[60,-68],[100,-66],[145,-68],[180,-72],[180,-90],[-180,-90]]
  ];

  /* Real major urban corridors [lon, lat, radiusPx, brightness] for night terminator glow */
  const CITY_CLUSTERS = [
    [-74,40.7,11,1.0],[-87.6,41.8,8,0.8],[-118.2,34,9,0.85],[-122.4,37.7,7,0.75],[-99.1,19.4,8,0.75],[-46.6,-23.5,9,0.8],[-58.4,-34.6,7,0.7],
    [-0.1,51.5,9,0.95],[2.3,48.8,9,0.95],[12.5,41.9,7,0.78],[13.4,52.5,8,0.8],[37.6,55.7,10,0.85],[31.2,30.0,10,0.95],[3.4,6.5,7,0.72],[28,-26.2,6,0.7],
    [55.3,25.2,7,0.82],[77.2,28.6,11,0.95],[72.8,19.1,9,0.85],[90.4,23.8,10,0.92],[88.3,22.5,8,0.82],[100.5,13.7,8,0.78],[106.8,-6.2,9,0.8],
    [116.4,39.9,11,0.95],[121.4,31.2,11,0.95],[114.1,22.3,10,0.92],[127.0,37.5,9,0.9],[139.7,35.7,12,1.0],[151.2,-33.8,7,0.72]
  ];

  /* Major curated geographic / climate observatories */
  const EARTH_LOCATIONS = {
    global:   { lon: 22,    lat: 18,    label: 'Global Orbital View',           fact: 'Solar constant 1,361 W/m² · Axial tilt 23.44°' },
    maunaLoa: { lon: -155.6,lat: 19.5,  label: 'Mauna Loa Obs. (19.5°N, 156°W)', fact: 'Continuous atmospheric CO₂ baseline since 1958 (Keeling/NOAA)' },
    dhaka:    { lon: 90.4,  lat: 23.8,  label: 'Bengal Delta (23.8°N, 90.4°E)',  fact: 'Low-elevation Himalayan river delta highly sensitive to sea-level warming' },
    arctic:   { lon: 15,    lat: 78.2,  label: 'High Arctic / Svalbard (78°N)', fact: 'Bright sea-ice albedo amplifies polar warming via ice-albedo feedback' },
    amazon:   { lon: -60.0, lat: -3.1,  label: 'Amazon Basin (3.1°S, 60°W)',    fact: 'Major terrestrial carbon sink and latent heat tropical convection engine' }
  };

  /* Deterministic 2D hash / value noise for coastlines, mountains & clouds */
  const hash2 = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };
  const vnoise = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy), b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  const fbm = (x, y, oct = 4) => {
    let val = 0, amp = 0.5, freq = 1;
    for (let i = 0; i < oct; i++) {
      val += amp * vnoise(x * freq, y * freq);
      freq *= 2.04; amp *= 0.5;
    }
    return val;
  };

  /* Check GPU WebGL capability and boot ONE shared offscreen renderer */
  let renderer = null;
  let glAvailable = false;
  try {
    const probeCanvas = document.createElement('canvas');
    renderer = new THREE.WebGLRenderer({
      canvas: probeCanvas,
      antialias: true,
      alpha: true,
      premultipliedAlpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    glAvailable = true;
  } catch (_) {
    glAvailable = false;
  }

  const OCEAN_CUTOUTS = [
    // Mediterranean + Aegean Sea
    [[-5,36],[5,37],[9,42],[12,44],[18,40],[23,38],[28,36],[35,36],[35,32],[28,31],[12,33],[10,36],[0,36]],
    // Red Sea
    [[32,30],[35,28],[43,13],[41,12],[34,27]],
    // Persian Gulf
    [[48,30],[56,26],[55,24],[50,26]],
    // Black Sea
    [[28,42],[30,46],[38,45],[41,42],[35,41]],
    // Hudson Bay
    [[-94,63],[-84,64],[-78,61],[-79,52],[-88,55],[-93,59]],
    // Great Lakes Basin
    [[-92,47],[-84,48],[-81,43],[-87,42]]
  ];

  /* ============================================================================
     PROCEDURAL WORLD TEXTURE GENERATOR (Albedo/Biomes, Specular/Bathymetry, Night, Clouds)
     ============================================================================ */
  let earthResources = null;

  function ensureEarthResources() {
    if (earthResources || !glAvailable) return earthResources;

    const coarse = matchMedia('(pointer: coarse), (max-width: 760px)').matches;
    const TW = coarse ? 512 : 768, TH = coarse ? 256 : 384;
    const dayCv = document.createElement('canvas'); dayCv.width = TW; dayCv.height = TH;
    const dCtx = dayCv.getContext('2d');

    const maskCv = document.createElement('canvas'); maskCv.width = TW; maskCv.height = TH;
    const mCtx = maskCv.getContext('2d');

    const nightCv = document.createElement('canvas'); nightCv.width = TW; nightCv.height = TH;
    const nCtx = nightCv.getContext('2d');

    const cloudCv = document.createElement('canvas'); cloudCv.width = TW; cloudCv.height = TH;
    const cCtx = cloudCv.getContext('2d');

    /* 1. Fill smooth land + inland-sea mask buffer */
    mCtx.fillStyle = '#000';
    mCtx.fillRect(0, 0, TW, TH);
    mCtx.fillStyle = '#fff';
    WORLD_POLYS.forEach(poly => {
      mCtx.beginPath();
      poly.forEach(([lon, lat], idx) => {
        const x = ((lon + 180) / 360) * TW;
        const y = ((90 - lat) / 180) * TH;
        if (idx === 0) mCtx.moveTo(x, y); else mCtx.lineTo(x, y);
      });
      mCtx.closePath();
      mCtx.fill();
    });
    mCtx.fillStyle = '#000';
    OCEAN_CUTOUTS.forEach(poly => {
      mCtx.beginPath();
      poly.forEach(([lon, lat], idx) => {
        const x = ((lon + 180) / 360) * TW;
        const y = ((90 - lat) / 180) * TH;
        if (idx === 0) mCtx.moveTo(x, y); else mCtx.lineTo(x, y);
      });
      mCtx.closePath();
      mCtx.fill();
    });

    /* Subtle coastal blur creates natural shallow continental shelf gradients */
    const blurCv = document.createElement('canvas'); blurCv.width = TW; blurCv.height = TH;
    const bCtx = blurCv.getContext('2d');
    bCtx.filter = 'blur(2.5px)';
    bCtx.drawImage(maskCv, 0, 0);

    const sharpMask = mCtx.getImageData(0, 0, TW, TH).data;
    const softMask = bCtx.getImageData(0, 0, TW, TH).data;
    const dayImg = dCtx.createImageData(TW, TH);
    const reliefImg = mCtx.createImageData(TW, TH);
    const cloudImg = cCtx.createImageData(TW, TH);

    /* Mountain range boost zones [lon, lat, radiusDeg] for Rockies, Andes, Alps, Himalayas */
    const PEAKS = [
      [-112, 46, 16], [-69, -22, 16], [10, 46, 7], [84, 31, 14]
    ];

    /* The map wraps round the globe, so its right edge has to flow into its left edge.
       Over the last eighth, fade into the noise that sits just left of x = 0; without this
       a straight line shows in the clouds. */
    const wrapped = (x, noise) => {
      const f = x / TW, u = f * 14, k = clamp((f - 0.875) / 0.125, 0, 1);
      return k ? noise(u) * (1 - k) + noise(u - 14) * k : noise(u);
    };

    for (let y = 0; y < TH; y++) {
      const latDeg = 90 - (y / TH) * 180;
      const absLat = Math.abs(latDeg);
      for (let x = 0; x < TW; x++) {
        const idx = (y * TW + x) * 4;
        const lonDeg = (x / TW) * 360 - 180;
        const ny = (y / TH) * 7;
        const n = wrapped(x, u => fbm(u, ny, 4));
        const soft = softMask[idx] / 255;
        const sharp = sharpMask[idx] / 255;
        const landMix = clamp(soft * 1.15 + (n - 0.5) * 0.28, 0, 1);
        const isLand = sharp > 0.35 || (soft > 0.14 && n > 0.44);

        /* Cloud FBM band with trade-wind zonal shear + cyclone eddies */
        const storm = wrapped(x, u => fbm(u * 1.3 + Math.sin(latDeg * 0.08) * 1.5, ny * 1.9, 4));
        const cloudMask = clamp((storm - 0.50) * 2.6 * (0.65 + 0.35 * Math.cos(latDeg * 0.05)), 0, 1);
        cloudImg.data[idx] = 248;
        cloudImg.data[idx + 1] = 250;
        cloudImg.data[idx + 2] = 255;
        cloudImg.data[idx + 3] = Math.round(cloudMask * 205);

        /* OPAQUE Day Texture (alpha ALWAYS 255 so GPU never premultiplies ocean RGB to black!) */
        if (!isLand) {
          const shelf = clamp(soft * 2.2 + (1.0 - Math.abs(n - 0.5) * 2) * 0.18, 0, 1);
          dayImg.data[idx]     = Math.round(12 + shelf * 28);
          dayImg.data[idx + 1] = Math.round(48 + shelf * 78 + n * 16);
          dayImg.data[idx + 2] = Math.round(108 + shelf * 82 + n * 24);
          dayImg.data[idx + 3] = 255;

          reliefImg.data[idx] = Math.round(clamp(landMix * 95, 0, 110)); // < 128 => OCEAN
          reliefImg.data[idx + 1] = Math.round(n * 40);
          reliefImg.data[idx + 2] = 0;
          reliefImg.data[idx + 3] = 255;
        } else {
          let elev = n;
          for (let p = 0; p < PEAKS.length; p++) {
            const dx = (lonDeg - PEAKS[p][0]) / PEAKS[p][2];
            const dy = (latDeg - PEAKS[p][1]) / PEAKS[p][2];
            const d2 = dx * dx + dy * dy;
            if (d2 < 1) elev += (1 - d2) * 0.48;
          }
          const aridBelt = Math.exp(-Math.pow((absLat - 25) / 11, 2));
          const polar = clamp((absLat - 64) / 20, 0, 1);
          const dryNoise = clamp(n * 0.72 + aridBelt * 0.65 - 0.35, 0, 1);

          let r = 38 + n * 42;
          let g = 104 + n * 58;
          let b = 52 + n * 28;
          if (dryNoise > 0.50) {
            const d = clamp((dryNoise - 0.50) * 2.4, 0, 1);
            r = r + (192 - r) * d;
            g = g + (156 - g) * d;
            b = b + (102 - b) * d;
          }
          if (elev > 0.85 || polar > 0.68) {
            const s = clamp(Math.max((elev - 0.85) * 5, (polar - 0.68) * 3.1), 0, 1);
            r = r + (240 - r) * s;
            g = g + (244 - g) * s;
            b = b + (250 - b) * s;
          }
          dayImg.data[idx] = Math.round(r);
          dayImg.data[idx + 1] = Math.round(g);
          dayImg.data[idx + 2] = Math.round(b);
          dayImg.data[idx + 3] = 255;

          reliefImg.data[idx] = Math.round(clamp(145 + soft * 110, 130, 255)); // >= 130 => LAND
          reliefImg.data[idx + 1] = Math.round(clamp(elev * 185, 0, 255));
          reliefImg.data[idx + 2] = 0;
          reliefImg.data[idx + 3] = 255;
        }
      }
    }

    dCtx.putImageData(dayImg, 0, 0);
    mCtx.putImageData(reliefImg, 0, 0);
    cCtx.putImageData(cloudImg, 0, 0);

    /* Paint night-side amber urban constellations strictly over land areas */
    nCtx.fillStyle = '#000';
    nCtx.fillRect(0, 0, TW, TH);
    CITY_CLUSTERS.forEach(([lon, lat, rad, bright]) => {
      const cx = ((lon + 180) / 360) * TW;
      const cy = ((90 - lat) / 180) * TH;
      const grad = nCtx.createRadialGradient(cx, cy, 0, cx, cy, rad * 1.9);
      grad.addColorStop(0, `rgba(255, 214, 138, ${bright})`);
      grad.addColorStop(0.42, `rgba(244, 168, 86, ${bright * 0.45})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      nCtx.fillStyle = grad;
      nCtx.beginPath(); nCtx.arc(cx, cy, rad * 1.9, 0, TAU); nCtx.fill();
      for (let s = 0; s < 5; s++) {
        const ang = (lon * 0.3 + s * 1.3);
        const sx = cx + Math.cos(ang) * rad * 0.8;
        const sy = cy + Math.sin(ang) * rad * 0.65;
        nCtx.fillStyle = `rgba(255, 232, 178, ${bright * 0.7})`;
        nCtx.fillRect(sx, sy, 1.5, 1.5);
      }
    });

    const dayTex = new THREE.CanvasTexture(dayCv);
    dayTex.wrapS = THREE.RepeatWrapping;
    dayTex.colorSpace = THREE.SRGBColorSpace;
    dayTex.anisotropy = 4;

    const maskTex = new THREE.CanvasTexture(maskCv);
    maskTex.wrapS = THREE.RepeatWrapping;
    maskTex.colorSpace = THREE.NoColorSpace;

    const nightTex = new THREE.CanvasTexture(nightCv);
    nightTex.wrapS = THREE.RepeatWrapping;
    nightTex.colorSpace = THREE.SRGBColorSpace;

    const cloudTex = new THREE.CanvasTexture(cloudCv);
    cloudTex.wrapS = THREE.RepeatWrapping;
    cloudTex.colorSpace = THREE.SRGBColorSpace;

    /* GLSL Planetary Surface Shader */
    const earthMat = new THREE.ShaderMaterial({
      uniforms: {
        uDayMap: { value: dayTex },
        uMaskMap: { value: maskTex },
        uNightMap: { value: nightTex },
        uCloudMap: { value: cloudTex },
        uSunDir: { value: new THREE.Vector3(-0.48, 0.24, 0.84).normalize() },
        uCloudOff: { value: 0.0 },
        uIceLat: { value: 0.80 },     // Cosine polar threshold (1.0 = poles, 0.0 = Snowball equator)
        uWarmth: { value: 0.0 },      // Greenhouse/high-CO2 land warm tint [0..1]
        uShowClouds: { value: 1.0 }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vPosW;
        varying vec3 vLocal;
        void main() {
          vUv = uv;
          vLocal = position;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vPosW = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform sampler2D uDayMap;
        uniform sampler2D uMaskMap;
        uniform sampler2D uNightMap;
        uniform sampler2D uCloudMap;
        uniform vec3 uSunDir;
        uniform float uCloudOff;
        uniform float uIceLat;
        uniform float uWarmth;
        uniform float uShowClouds;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vPosW;
        varying vec3 vLocal;

        void main() {
          vec3 baseAlbedo = texture2D(uDayMap, vUv).rgb;
          vec2 maskSample = texture2D(uMaskMap, vUv).rg;
          float landFrac = smoothstep(0.45, 0.56, maskSample.r);
          float elev = maskSample.g;

          /* Screen-space derivative relief lighting over land topography */
          vec3 N = normalize(vNormalW);
          if (landFrac > 0.2) {
            float hx = dFdx(elev);
            float hy = dFdy(elev);
            N = normalize(N - vec3(hx, hy, 0.0) * 1.15 * landFrac);
          }

          vec3 V = normalize(cameraPosition - vPosW);
          float ndotl = dot(N, uSunDir);
          float dayWeight = smoothstep(-0.16, 0.22, ndotl);
          float twi = smoothstep(-0.24, 0.02, ndotl) * (1.0 - smoothstep(0.02, 0.28, ndotl));

          /* Surface color + warmth desertification / glacial albedo expansion */
          vec3 col = baseAlbedo;
          if (landFrac > 0.2 && uWarmth > 0.01) {
            col = mix(col, vec3(col.r * 1.24 + 0.05, col.g * 0.94, col.b * 0.72), uWarmth * 0.45 * landFrac);
          }
          float absLat = abs(normalize(vLocal).y);
          float iceEdge = uIceLat + sin(vUv.x * 38.0) * 0.025 + cos(vUv.y * 22.0) * 0.018;
          float iceMask = smoothstep(iceEdge - 0.04, iceEdge + 0.03, absLat);
          col = mix(col, vec3(0.92, 0.95, 0.99), iceMask * 0.92);

          /* Diffuse lighting + GGX sun specular glint strictly over unfrozen oceans */
          float diff = max(ndotl, 0.0);
          vec3 H = normalize(uSunDir + V);
          float oceanMask = (1.0 - landFrac) * (1.0 - iceMask);
          float spec = pow(max(dot(N, H), 0.0), 42.0) * 0.44 * dayWeight * oceanMask;

          /* Cloud layer shadow + lit wisps */
          vec4 cl = texture2D(uCloudMap, vec2(vUv.x + uCloudOff, vUv.y));
          float cloudA = cl.a * uShowClouds * 0.74;
          col *= (1.0 - cloudA * 0.24 * dayWeight);
          vec3 litSurface = col * (0.095 + 0.95 * pow(diff, 0.82)) + vec3(1.0, 0.96, 0.88) * spec;
          litSurface += vec3(0.95, 0.97, 1.0) * cloudA * (0.06 + 0.90 * dayWeight);

          /* Sunset / Rayleigh twilight scattering band along terminator */
          litSurface += vec3(0.95, 0.45, 0.18) * twi * 0.20 * (1.0 - iceMask * 0.5);

          /* Night side city constellations fading away cleanly across twilight */
          vec3 cities = texture2D(uNightMap, vUv).rgb;
          float nightFade = smoothstep(0.06, -0.22, ndotl) * landFrac * (1.0 - iceMask * 0.85);
          litSurface += cities * nightFade * 1.45;

          /* Subtle Fresnel Rayleigh atmospheric rim bounce */
          float fres = pow(1.0 - max(dot(normalize(vNormalW), V), 0.0), 3.4);
          litSurface += mix(vec3(0.32, 0.66, 1.0), vec3(0.98, 0.56, 0.28), twi) * fres * (0.20 + 0.62 * dayWeight);

          gl_FragColor = vec4(litSurface, 1.0);
        }
      `
    });

    /* Atmospheric Halo Sphere around Earth */
    const atmoMat = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: earthMat.uniforms.uSunDir.value },
        uTint: { value: new THREE.Color(0x63b2ff) }
      },
      vertexShader: `
        varying vec3 vNorm;
        varying vec3 vView;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNorm = normalize(normalMatrix * normal);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform vec3 uTint;
        varying vec3 vNorm;
        varying vec3 vView;
        void main() {
          float rim = pow(0.68 - dot(vNorm, vView), 3.2);
          float alpha = clamp(rim, 0.0, 1.0) * 0.68;
          gl_FragColor = vec4(uTint, alpha);
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false
    });

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05060c);

    /* Deep 3D cosmic starfield */
    const starCount = 1200;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const u = hash2(i, 1.3) * 2 - 1;
      const phi = hash2(i, 7.9) * TAU;
      const rad = 18 + hash2(i, 19.1) * 22;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      starPos[i * 3] = rad * s * Math.cos(phi);
      starPos[i * 3 + 1] = rad * u;
      starPos[i * 3 + 2] = rad * s * Math.sin(phi);
      const tint = i % 5 === 0 ? [1.0, 0.88, 0.72] : i % 3 === 0 ? [0.76, 0.88, 1.0] : [0.97, 0.96, 1.0];
      starCol[i * 3] = tint[0]; starCol[i * 3 + 1] = tint[1]; starCol[i * 3 + 2] = tint[2];
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.14, vertexColors: true, transparent: true, opacity: 0.88 }));
    scene.add(stars);

    const earthPivot = new THREE.Group();
    earthPivot.rotation.z = THREE.MathUtils.degToRad(23.44); // Exact planetary axial obliquity!
    scene.add(earthPivot);

    const sphereGeo = new THREE.SphereGeometry(1, 72, 48);
    const globe = new THREE.Mesh(sphereGeo, earthMat);
    earthPivot.add(globe);

    const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.065, 64, 40), atmoMat);
    earthPivot.add(atmo);

    /* Subtle pinpoint beacon marker for active geographic location */
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xf4c98b })
    );
    beacon.visible = false;
    globe.add(beacon);

    const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 100);
    camera.position.set(0, 0, 3.6);

    earthResources = { scene, camera, earthPivot, globe, earthMat, atmoMat, beacon, stars, textures: [dayTex, maskTex, nightTex, cloudTex] };
    return earthResources;
  }

  /* Project lon/lat (deg) to unit sphere coordinates matching equirectangular Three SphereGeometry UV */
  function lonLatToVec3(lonDeg, latDeg, radius = 1.0) {
    const phi = THREE.MathUtils.degToRad(90 - latDeg);
    const theta = THREE.MathUtils.degToRad(lonDeg + 180);
    return new THREE.Vector3(
      -radius * Math.sin(phi) * Math.cos(theta),
       radius * Math.cos(phi),
       radius * Math.sin(phi) * Math.sin(theta)
    );
  }

  function targetRotForLonLat(lonDeg, latDeg) {
    const v = lonLatToVec3(lonDeg, latDeg, 1.0);
    return {
      rotY: Math.atan2(-v.x, v.z),
      rotX: clamp(THREE.MathUtils.degToRad(latDeg * 0.52), -0.52, 0.52)
    };
  }

  function renderEarthTo(destCtx, W, H, opts) {
    const res = ensureEarthResources();
    if (!res || !renderer) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.max(2, Math.round(W * dpr));
    const ph = Math.max(2, Math.round(H * dpr));
    if (renderer.domElement.width !== pw || renderer.domElement.height !== ph) {
      renderer.setSize(pw, ph, false);
    }
    res.camera.aspect = W / H;
    res.camera.position.set(opts.camX || 0, opts.camY || 0, opts.camDist || 3.45);
    res.camera.lookAt(0, 0, 0);
    res.camera.updateProjectionMatrix();

    res.globe.rotation.y = opts.rotY || 0;
    res.earthPivot.rotation.x = opts.rotX || 0;
    res.stars.rotation.y = (opts.rotY || 0) * 0.12;

    res.earthMat.uniforms.uCloudOff.value = (opts.time || 0) * 0.012;
    res.earthMat.uniforms.uIceLat.value = clamp(opts.iceLat ?? 0.80, 0.02, 0.94);
    res.earthMat.uniforms.uWarmth.value = clamp(opts.warmth ?? 0, 0, 1);
    res.earthMat.uniforms.uShowClouds.value = opts.showClouds ?? 1.0;

    if (opts.atmoHex) res.atmoMat.uniforms.uTint.value.set(opts.atmoHex);
    if (opts.beaconLon !== undefined && opts.beaconLat !== undefined && opts.showBeacon) {
      res.beacon.position.copy(lonLatToVec3(opts.beaconLon, opts.beaconLat, 1.022));
      res.beacon.visible = true;
    } else {
      res.beacon.visible = false;
    }

    if (opts.transparent) {
      res.scene.background = null;
      res.stars.visible = false;
      renderer.setClearColor(0x000000, 0);
    } else {
      res.stars.visible = true;
      renderer.setClearColor(0x05060c, 1);
    }
    renderer.render(res.scene, res.camera);
    destCtx.save();
    destCtx.setTransform(1, 0, 0, 1, 0, 0);
    if (opts.transparent) destCtx.clearRect(0, 0, pw, ph);
    destCtx.drawImage(renderer.domElement, 0, 0, pw, ph);
    destCtx.restore();
    return true;
  }

  /* Compute 2D screen coordinates of a geographic location for clean HUD pointer labels */
  function projectEarthPin(lonDeg, latDeg, W, H, opts) {
    const res = ensureEarthResources();
    if (!res) return null;
    res.camera.aspect = W / H;
    res.camera.position.set(opts.camX || 0, opts.camY || 0, opts.camDist || 3.45);
    res.camera.lookAt(0, 0, 0);
    res.camera.updateProjectionMatrix();
    res.globe.rotation.y = opts.rotY || 0;
    res.earthPivot.rotation.x = opts.rotX || 0;
    res.earthPivot.updateMatrixWorld(true);

    const worldPos = lonLatToVec3(lonDeg, latDeg, 1.025).applyMatrix4(res.globe.matrixWorld);
    const camDir = new THREE.Vector3().subVectors(res.camera.position, worldPos).normalize();
    const surfNorm = lonLatToVec3(lonDeg, latDeg, 1.0).transformDirection(res.globe.matrixWorld).normalize();
    if (surfNorm.dot(camDir) < 0.08) return null; // Back-facing hemisphere

    const p = worldPos.project(res.camera);
    return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H };
  }

  /* ============================================================================
     THREE.JS STRUCTURAL-BIOLOGY B-DNA DOUBLE HELIX ENGINE
     Extruded Purine/Pyrimidine Aromatics, Phosphodiester Tube Splines & Hydrogen Bonds
     ============================================================================ */
  let dnaResources = null;

  function makePurineGeometry() {
    /* Fused 6-member pyrimidine ring + 5-member imidazole ring along +X [0 .. 0.62] */
    const shape = new THREE.Shape();
    shape.moveTo(0.02, 0.06);
    shape.lineTo(0.18, 0.14);
    shape.lineTo(0.36, 0.12);
    shape.lineTo(0.42, 0.04);
    shape.lineTo(0.58, 0.09);
    shape.lineTo(0.64, 0.0);
    shape.lineTo(0.58, -0.09);
    shape.lineTo(0.42, -0.04);
    shape.lineTo(0.36, -0.12);
    shape.lineTo(0.18, -0.14);
    shape.lineTo(0.02, -0.06);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 2 });
  }

  function makePyrimidineGeometry() {
    /* Monocyclic 6-member ring along +X [0 .. 0.36] */
    const shape = new THREE.Shape();
    shape.moveTo(0.02, 0.055);
    shape.lineTo(0.16, 0.13);
    shape.lineTo(0.30, 0.11);
    shape.lineTo(0.36, 0.0);
    shape.lineTo(0.30, -0.11);
    shape.lineTo(0.16, -0.13);
    shape.lineTo(0.02, -0.055);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 2 });
  }

  const COMP = { A: 'T', T: 'A', G: 'C', C: 'G' };
  const IS_PURINE = { A: true, G: true, T: false, C: false };
  const BASE_HEX = { A: 0xf4c98b, T: 0x7fd3a8, G: 0x8ae4ff, C: 0xff9f88 };

  function ensureDnaResources() {
    if (dnaResources || !glAvailable) return dnaResources;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05060c);

    const amb = new THREE.AmbientLight(0xd9e4ff, 0.72);
    scene.add(amb);
    const key = new THREE.DirectionalLight(0xfff1dc, 2.3);
    key.position.set(5, 6, 8);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x88a8ff, 1.45);
    rim.position.set(-6, -3, -5);
    scene.add(rim);

    /* Subtle depth ambient bio-dust particles */
    const pCount = 240;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3]     = (hash2(i, 3.1) - 0.5) * 14;
      pPos[i * 3 + 1] = (hash2(i, 8.7) - 0.5) * 10;
      pPos[i * 3 + 2] = (hash2(i, 15.2) - 0.5) * 10 - 2;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const bioDust = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.045, color: 0xf4c98b, transparent: true, opacity: 0.42 }));
    scene.add(bioDust);

    const helixGroup = new THREE.Group();
    scene.add(helixGroup);

    const purineGeo = makePurineGeometry();
    purineGeo.translate(0, 0, -0.0225);
    const pyrimGeo = makePyrimidineGeometry();
    pyrimGeo.translate(0, 0, -0.0225);
    const phosGeo = new THREE.SphereGeometry(0.11, 14, 12);
    const hBondGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8);
    hBondGeo.rotateZ(Math.PI * 0.5);

    const matStrandA = new THREE.MeshPhysicalMaterial({ color: 0xf4c98b, roughness: 0.26, metalness: 0.25, clearcoat: 0.7 });
    const matStrandB = new THREE.MeshPhysicalMaterial({ color: 0x92a0ff, roughness: 0.26, metalness: 0.25, clearcoat: 0.7 });
    const matHBondAT = new THREE.MeshBasicMaterial({ color: 0xfef5e4, transparent: true, opacity: 0.72 });
    const matHBondGC = new THREE.MeshBasicMaterial({ color: 0x9ae6ff, transparent: true, opacity: 0.88 });
    const baseMats = {
      A: new THREE.MeshPhysicalMaterial({ color: BASE_HEX.A, roughness: 0.32, metalness: 0.15, emissive: BASE_HEX.A, emissiveIntensity: 0.14 }),
      T: new THREE.MeshPhysicalMaterial({ color: BASE_HEX.T, roughness: 0.32, metalness: 0.15, emissive: BASE_HEX.T, emissiveIntensity: 0.14 }),
      G: new THREE.MeshPhysicalMaterial({ color: BASE_HEX.G, roughness: 0.32, metalness: 0.15, emissive: BASE_HEX.G, emissiveIntensity: 0.14 }),
      C: new THREE.MeshPhysicalMaterial({ color: BASE_HEX.C, roughness: 0.32, metalness: 0.15, emissive: BASE_HEX.C, emissiveIntensity: 0.14 }),
    };

    /* Helicase hexameric enzyme ring torus around replication fork */
    const helicaseMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.13, 18, 42),
      new THREE.MeshPhysicalMaterial({ color: 0xc4a6ff, roughness: 0.22, metalness: 0.2, transparent: true, opacity: 0.86, emissive: 0x9b78ff, emissiveIntensity: 0.28 })
    );
    helicaseMesh.visible = false;
    helixGroup.add(helicaseMesh);

    const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 100);
    camera.position.set(0, 0, 9.2);

    const spinGroup = new THREE.Group();
    const dynamicGroup = new THREE.Group();
    spinGroup.add(dynamicGroup);
    helixGroup.add(spinGroup);

    dnaResources = {
      scene, camera, helixGroup, bioDust, helicaseMesh,
      purineGeo, pyrimGeo, phosGeo, hBondGeo,
      matStrandA, matStrandB, matHBondAT, matHBondGC, baseMats,
      bpMeshes: [], spinGroup, dynamicGroup, lastKey: '',
      raycaster: new THREE.Raycaster()
    };
    return dnaResources;
  }

  function renderDnaTo(destCtx, W, H, opts) {
    const res = ensureDnaResources();
    if (!res || !renderer) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.max(2, Math.round(W * dpr));
    const ph = Math.max(2, Math.round(H * dpr));
    if (renderer.domElement.width !== pw || renderer.domElement.height !== ph) {
      renderer.setSize(pw, ph, false);
    }

    const seq = opts.seq || 'CGATCGATCGATCGATCGATCGATCG';
    const bpCount = seq.length;
    const unzip = clamp(opts.unzip || 0, 0, 1);
    const synth = clamp(opts.synth || 0, 0, 1);
    const phase = opts.phase || 0;
    const selIdx = opts.selectedIdx ?? -1;
    const isSpinOnly = unzip === 0 && synth === 0;
    const geomPhase = isSpinOnly ? 0 : phase;
    const cacheKey = isSpinOnly
      ? `${seq}|0|0|${selIdx}`
      : `${seq}|${unzip.toFixed(3)}|${synth.toFixed(3)}|${selIdx}|${phase.toFixed(3)}`;

    const dg = res.dynamicGroup;
    const len = 7.4;
    const forkIdx = Math.round(bpCount * (0.78 - unzip * 0.46));

    if (res.lastKey !== cacheKey) {
      res.lastKey = cacheKey;
      while (dg.children.length) {
        const child = dg.children.pop();
        if (child.userData?.disposableGeo) child.geometry.dispose();
      }
      res.bpMeshes = [];

      const ptsA = [], ptsB = [];
      for (let i = 0; i < bpCount; i++) {
        const x = ((i / (bpCount - 1)) - 0.5) * len;
        const th = (i * TAU) / 10.5 - geomPhase; // Right-handed 10.5 bp/turn B-DNA twist
        const thB = th + 2.374;                 // 136 deg glycosidic offset -> Major (2.2 nm) & Minor (1.2 nm) grooves
        const sep = i > forkIdx ? Math.min(1, (i - forkIdx) / 5) * unzip * 1.15 : 0;

        const rad = 0.96;
        const pA = new THREE.Vector3(x, Math.sin(th) * rad + sep, Math.cos(th) * rad);
        const pB = new THREE.Vector3(x, Math.sin(thB) * rad - sep, Math.cos(thB) * rad);
        ptsA.push(pA);
        ptsB.push(pB);

        const nPhosA = new THREE.Mesh(res.phosGeo, res.matStrandA);
        nPhosA.position.copy(pA);
        dg.add(nPhosA);

        const nPhosB = new THREE.Mesh(res.phosGeo, res.matStrandB);
        nPhosB.position.copy(pB);
        dg.add(nPhosB);

        const b1 = seq[i];
        const b2 = COMP[b1] || 'T';
        const broken = i > forkIdx && unzip > 0.22;

        const dir = new THREE.Vector3().subVectors(pB, pA);
        const chord = dir.length();
        const uDir = dir.clone().normalize();
        const refAxis = Math.abs(uDir.x) > 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
        const yA = new THREE.Vector3().crossVectors(refAxis, uDir).normalize();
        const zA = new THREE.Vector3().crossVectors(uDir, yA).normalize();
        const quatA = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(uDir, yA, zA));
        const uOpp = uDir.clone().negate();
        const yB = new THREE.Vector3().crossVectors(refAxis, uOpp).normalize();
        const zB = new THREE.Vector3().crossVectors(uOpp, yB).normalize();
        const quatB = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(uOpp, yB, zB));

        const mat1 = res.baseMats[b1] || res.baseMats.A;
        const mat2 = res.baseMats[b2] || res.baseMats.T;
        const isHi = i === selIdx;

        if (!broken) {
          const sc1 = chord * 0.88;
          const sc2 = chord * 0.88;
          const m1 = new THREE.Mesh(IS_PURINE[b1] ? res.purineGeo : res.pyrimGeo, mat1);
          m1.position.copy(pA);
          m1.quaternion.copy(quatA);
          m1.scale.set(sc1 * 0.9, isHi ? 1.55 : 1.0, isHi ? 1.8 : 1.0);
          m1.userData.bpIdx = i;
          dg.add(m1);
          res.bpMeshes.push(m1);

          const m2 = new THREE.Mesh(IS_PURINE[b2] ? res.purineGeo : res.pyrimGeo, mat2);
          m2.position.copy(pB);
          m2.quaternion.copy(quatB);
          m2.scale.set(sc2 * 0.9, isHi ? 1.55 : 1.0, isHi ? 1.8 : 1.0);
          m2.userData.bpIdx = i;
          dg.add(m2);
          res.bpMeshes.push(m2);

          /* Hydrogen bonds bridging center gap (2 for A=T, 3 for G===C) */
          const nH = (b1 === 'G' || b1 === 'C') ? 3 : 2;
          const midFrac = IS_PURINE[b1] ? 0.57 : 0.43;
          const mid = pA.clone().lerp(pB, midFrac);
          const hMat = nH === 3 ? res.matHBondGC : res.matHBondAT;
          for (let k = 0; k < nH; k++) {
            const offsetZ = (k - (nH - 1) * 0.5) * 0.085;
            const hb = new THREE.Mesh(res.hBondGeo, hMat);
            hb.position.copy(mid).add(new THREE.Vector3(0, 0, offsetZ));
            hb.quaternion.copy(quatA);
            dg.add(hb);
          }
        } else {
          /* Exposed template strands + incoming daughter nucleotide polymerization */
          const m1 = new THREE.Mesh(IS_PURINE[b1] ? res.purineGeo : res.pyrimGeo, mat1);
          m1.position.copy(pA);
          m1.quaternion.copy(quatA);
          m1.scale.set(0.85, isHi ? 1.5 : 1.0, 1.0);
          m1.userData.bpIdx = i;
          dg.add(m1);
          res.bpMeshes.push(m1);

          const m2 = new THREE.Mesh(IS_PURINE[b2] ? res.purineGeo : res.pyrimGeo, mat2);
          m2.position.copy(pB);
          m2.quaternion.copy(quatB);
          m2.scale.set(0.85, isHi ? 1.5 : 1.0, 1.0);
          m2.userData.bpIdx = i;
          dg.add(m2);
          res.bpMeshes.push(m2);

          const synF = synth > 0.04 ? clamp((synth * (bpCount - forkIdx) - (i - forkIdx)) * 0.85, 0, 1) : 0;
          if (synF > 0.06) {
            const dA = new THREE.Mesh(IS_PURINE[b2] ? res.purineGeo : res.pyrimGeo, mat2);
            dA.position.copy(pA).lerp(pB, 0.25 + 0.14 * synF).add(new THREE.Vector3(0, (1 - synF) * 0.85, 0));
            dA.quaternion.copy(quatB);
            dA.scale.setScalar(0.82 * synF);
            dg.add(dA);

            const dB = new THREE.Mesh(IS_PURINE[b1] ? res.purineGeo : res.pyrimGeo, mat1);
            dB.position.copy(pB).lerp(pA, 0.25 + 0.14 * synF).add(new THREE.Vector3(0, -(1 - synF) * 0.85, 0));
            dB.quaternion.copy(quatA);
            dB.scale.setScalar(0.82 * synF);
            dg.add(dB);
          }
        }
      }

      const tubeA = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), 92, 0.068, 10, false), res.matStrandA);
      tubeA.userData.disposableGeo = true;
      const tubeB = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), 92, 0.068, 10, false), res.matStrandB);
      tubeB.userData.disposableGeo = true;
      dg.add(tubeA, tubeB);
    }

    res.spinGroup.rotation.x = isSpinOnly ? phase : 0;

    if (unzip > 0.15 && forkIdx < bpCount) {
      res.helicaseMesh.visible = true;
      const hx = ((forkIdx / (bpCount - 1)) - 0.5) * len;
      res.helicaseMesh.position.set(hx, 0, 0);
      res.helicaseMesh.rotation.y = Math.PI * 0.5;
      res.helicaseMesh.rotation.z = phase * 1.8;
      res.helicaseMesh.scale.setScalar(clamp(unzip * 1.15, 0.2, 1.08));
    } else {
      res.helicaseMesh.visible = false;
    }

    res.helixGroup.rotation.set(opts.tiltX || 0, opts.yawY || 0, 0);
    res.bioDust.rotation.y = phase * 0.05;

    res.camera.aspect = W / H;
    res.camera.position.set(0, 0, opts.camDist || 9.0);
    res.camera.lookAt(0, 0, 0);
    res.camera.updateProjectionMatrix();

    if (opts.transparent) {
      res.scene.background = null;
      res.bioDust.visible = false;
      renderer.setClearColor(0x000000, 0);
    } else {
      res.bioDust.visible = true;
      renderer.setClearColor(0x05060c, 1);
    }
    renderer.render(res.scene, res.camera);
    destCtx.save();
    destCtx.setTransform(1, 0, 0, 1, 0, 0);
    if (opts.transparent) destCtx.clearRect(0, 0, pw, ph);
    destCtx.drawImage(renderer.domElement, 0, 0, pw, ph);
    destCtx.restore();
    return true;
  }

  function pickDnaBase(nx, ny, W, H, opts) {
    const res = ensureDnaResources();
    if (!res || !res.bpMeshes.length) return -1;
    res.camera.aspect = W / H;
    res.camera.position.set(0, 0, opts.camDist || 9.0);
    res.camera.lookAt(0, 0, 0);
    res.camera.updateProjectionMatrix();
    res.helixGroup.rotation.set(opts.tiltX || 0, opts.yawY || 0, 0);
    res.helixGroup.updateMatrixWorld(true);
    res.raycaster.setFromCamera(new THREE.Vector2(nx, ny), res.camera);
    const hits = res.raycaster.intersectObjects(res.bpMeshes, false);
    return hits.length ? hits[0].object.userData.bpIdx : -1;
  }

  function disposeAll() {
    if (earthResources) {
      earthResources.textures.forEach(t => t.dispose());
      earthResources.earthMat.dispose();
      earthResources.atmoMat.dispose();
    }
    if (dnaResources) {
      dnaResources.purineGeo.dispose();
      dnaResources.pyrimGeo.dispose();
      dnaResources.phosGeo.dispose();
      dnaResources.hBondGeo.dispose();
    }
    if (renderer) renderer.dispose();
  }

  window.addEventListener('pagehide', disposeAll);

  window.RMUniverse3D = {
    get ready() { return glAvailable; },
    EARTH_LOCATIONS,
    targetRotForLonLat,
    renderEarthTo,
    projectEarthPin,
    renderDnaTo,
    pickDnaBase,
    dispose: disposeAll
  };
  window.dispatchEvent(new CustomEvent('rm:universe3d-ready'));
})();

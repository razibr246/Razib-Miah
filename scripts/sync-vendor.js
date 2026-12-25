'use strict';

const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');
const vendorDir = path.join(rootDir, 'assets', 'vendor');

const VENDOR_ASSETS = [
  ['gsap/dist/gsap.min.js', 'gsap.min.js'],
  ['gsap/dist/ScrollTrigger.min.js', 'ScrollTrigger.min.js'],
  ['gsap/dist/Flip.min.js', 'Flip.min.js'],
  ['motion/dist/motion.js', 'motion.min.js'],
  ['lottie-web/build/player/lottie_light.min.js', 'lottie_light.min.js'],
  ['three/build/three.module.js', 'three.module.js'],
  ['three/build/three.core.js', 'three.core.js'],
  // Loaders for the PHENOMENA landmark models and skies.
  ['three/examples/jsm/loaders/GLTFLoader.js', 'three-addons/GLTFLoader.js'],
  ['three/examples/jsm/loaders/DRACOLoader.js', 'three-addons/DRACOLoader.js'],
  ['three/examples/jsm/loaders/HDRLoader.js', 'three-addons/HDRLoader.js'],
  ['three/examples/jsm/objects/Water.js', 'three-addons/Water.js'],
  ['three/examples/jsm/utils/BufferGeometryUtils.js', 'three-addons/BufferGeometryUtils.js'],
  ['three/examples/jsm/utils/SkeletonUtils.js', 'three-addons/SkeletonUtils.js'],
  ['three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js', 'three-addons/draco/draco_wasm_wrapper.js'],
  ['three/examples/jsm/libs/draco/gltf/draco_decoder.wasm', 'three-addons/draco/draco_decoder.wasm'],
  ['three/examples/jsm/libs/draco/gltf/draco_decoder.js', 'three-addons/draco/draco_decoder.js']
];

fs.mkdirSync(vendorDir, { recursive: true });

for (const [sourceRel, destName] of VENDOR_ASSETS) {
  const srcPath = path.join(rootDir, 'node_modules', sourceRel);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing vendor asset in node_modules: ${sourceRel}`);
  }
  const destPath = path.join(vendorDir, destName);
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  if (/^three-addons\/[^/]+\.js$/.test(destName)) {
    // These import the bare name "three", which only a bundler understands, so point them at our own files.
    const code = fs.readFileSync(srcPath, 'utf8')
      .replace(/from\s+(['"])three\1/g, "from '../three.module.js'")
      .replace(/from\s+(['"])(?:\.\.?\/)+(?:[\w-]+\/)*([\w-]+\.js)\1/g, (m, q, file) =>
        file === 'three.module.js' ? m : `from './${file}'`);
    fs.writeFileSync(destPath, code);
  } else {
    fs.copyFileSync(srcPath, destPath);
  }
}

console.log(`Synced ${VENDOR_ASSETS.length} vendor bundles to assets/vendor/`);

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
  ['three/build/three.core.js', 'three.core.js']
];

fs.mkdirSync(vendorDir, { recursive: true });

for (const [sourceRel, destName] of VENDOR_ASSETS) {
  const srcPath = path.join(rootDir, 'node_modules', sourceRel);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing vendor asset in node_modules: ${sourceRel}`);
  }
  const destPath = path.join(vendorDir, destName);
  fs.copyFileSync(srcPath, destPath);
}

console.log(`Synced ${VENDOR_ASSETS.length} vendor bundles to assets/vendor/`);

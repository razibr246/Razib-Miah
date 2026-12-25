'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Orb = require('../js/atomverse/orbitals.js');

const dataPath = path.join(__dirname, '..', 'data', 'elements-118.json');
const dataset = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const elements = dataset.elements;

const EXPECTED_EXCEPTIONS = [24, 29, 41, 42, 44, 45, 46, 47, 57, 58, 64, 78, 79, 89, 90, 91, 92, 93, 96, 103];

test('contains all 118 unique chemical elements from H (1) to Og (118)', () => {
  assert.equal(elements.length, 118);
  assert.deepEqual(elements.map(e => e.z), Array.from({ length: 118 }, (_, i) => i + 1));
  assert.equal(new Set(elements.map(e => e.symbol)).size, 118);
  assert.equal(new Set(elements.map(e => e.name)).size, 118);
  assert.equal(elements[0].symbol, 'H');
  assert.equal(elements[117].symbol, 'Og');
});

test('every element shell distribution and electron configuration sums exactly to Z', () => {
  for (const el of elements) {
    const shellSum = el.shells.reduce((a, b) => a + b, 0);
    assert.equal(shellSum, el.z, `Shell sum mismatch for ${el.z} ${el.symbol}: ${el.shells}`);

    const matches = [...el.configRaw.matchAll(/[1-7][spdfg](\d+)/g)];
    const cfgSum = matches.reduce((sum, m) => sum + Number(m[1]), 0);
    assert.equal(cfgSum, el.z, `Config sum mismatch for ${el.z} ${el.symbol}: ${el.configRaw}`);
  }
});

test('preserves all 20 established Aufbau exceptions accurately', () => {
  const actual = elements.filter(e => e.exceptional).map(e => e.z).sort((a, b) => a - b);
  assert.deepEqual(actual, EXPECTED_EXCEPTIONS);

  const byZ = Object.fromEntries(elements.map(e => [e.z, e]));
  assert.match(byZ[24].valence, /3d⁵ 4s¹/);
  assert.match(byZ[29].valence, /3d¹⁰ 4s¹/);
  assert.match(byZ[42].valence, /4d⁵ 5s¹/);
  assert.equal(byZ[46].valence, '4d¹⁰'); // Pd has zero 5s electrons
  assert.match(byZ[79].valence, /5d¹⁰ 6s¹/);
  assert.match(byZ[93].valence, /5f⁴ 6d¹/);
  assert.match(byZ[103].configSem, /7p¹/); // Sato et al., Nature 2015
  assert.equal(byZ[103].ie1Ev, 4.96);
});

test('every element carries sourced radii with provenance and superheavy uncertainty flags', () => {
  for (const el of elements) {
    assert.ok(typeof el.radii.covalent === 'number' && el.radii.covalent >= 25 && el.radii.covalent <= 260,
      `Invalid covalent radius for ${el.z} ${el.symbol}: ${el.radii.covalent}`);
    assert.ok(el.covalentSource && el.covalentSource.includes('Pyykkö'), `Missing covalent source for ${el.symbol}`);
    if (el.radii.vdw !== null) {
      assert.ok(el.radii.vdw >= 100 && el.radii.vdw <= 380, `Out-of-range vdW for ${el.symbol}: ${el.radii.vdw}`);
    }
    if (el.z >= 104) {
      assert.equal(el.uncertainty, 'predicted', `${el.symbol} must be labeled predicted`);
      assert.equal(el.ie1Ev, null, `${el.symbol} unmeasured IE1 must stay null`);
      assert.equal(el.en, null, `${el.symbol} unmeasured EN must stay null`);
    }
  }
  const byZ = Object.fromEntries(elements.map(e => [e.z, e]));
  assert.equal(byZ[2].radii.empirical, null);
  assert.equal(byZ[10].radii.empirical, null);
  assert.equal(byZ[114].specialMode, 'fl_relativistic');
  assert.equal(byZ[116].specialMode, 'lv_spinorbit');
  assert.equal(byZ[118].specialMode, 'og_electrongas');
  assert.equal(byZ[118].isoN, 176); // 294Og: 118p + 176n
  for (const el of elements) {
    assert.match(el.physicalColor, /^#[0-9A-Fa-f]{6}$/, `Missing physicalColor for ${el.z} ${el.symbol}`);
    assert.ok(typeof el.appearance === 'string' && el.appearance.length > 8, `Missing nature appearance note for ${el.symbol}`);
  }
});

test('reference 19-element highlight list is valid and ordered', () => {
  const seq = dataset.meta.highlightSequence19;
  assert.equal(seq.length, 19);
  assert.equal(seq[0], 4);
  assert.equal(seq[seq.length - 1], 118);
  for (let i = 1; i < seq.length; i++) {
    assert.ok(seq[i] > seq[i - 1]);
  }
});

test('quantum orbital math enforces valid quantum numbers and matches analytical normalization', () => {
  assert.equal(Orb.validateQuantumNumbers(1, 0, 0).valid, true);
  assert.equal(Orb.validateQuantumNumbers(1, 1, 0).valid, false);
  assert.equal(Orb.validateQuantumNumbers(2, 1, 2).valid, false);
  assert.equal(Orb.validateQuantumNumbers(3, 2, -2).radialNodes, 0);
  assert.equal(Orb.validateQuantumNumbers(3, 2, -2).angularNodes, 2);
  assert.equal(Orb.validateQuantumNumbers(4, 1, 0).radialNodes, 2);

  // Numerical integral of 4pi r^2 |R_{10}(r)|^2? R_{10}(r) = 2 e^{-r} => integral_0^inf r^2 |R|^2 dr == 1
  let sum = 0;
  const dr = 0.01;
  for (let r = 0; r < 25; r += dr) {
    sum += Orb.radialProbability(1, 0, r, 1) * dr;
  }
  assert.ok(Math.abs(sum - 1.0) < 0.01, `1s radial norm should be ~1, got ${sum}`);

  // 2s orbital has 1 radial node at r = 2 a_0
  const curve2s = Orb.computeRadialCurve(2, 0, 260, 1);
  assert.equal(curve2s.nodes.length, 1);
  assert.ok(Math.abs(curve2s.nodes[0] - 2.0) < 0.2, `2s node expected near 2 a0, got ${curve2s.nodes[0]}`);

  // 3d_z2 vanishes at cos^2(theta) = 1/3
  const magicAngle = Math.acos(1 / Math.sqrt(3));
  assert.ok(Math.abs(Orb.realSphericalHarmonic(2, 0, magicAngle, 0)) < 1e-6);

  // Monte-Carlo cloud sampler produces both +psi and -psi phases for 2p_z
  const cloud = Orb.sampleOrbitalCloud(2, 1, 0, 600, { seed: 42 });
  assert.ok(cloud.count > 450);
  const posCount = cloud.phase.filter(v => v > 0).length;
  const negCount = cloud.phase.filter(v => v < 0).length;
  assert.ok(posCount > 100 && negCount > 100);

  // Lobe surface builder creates valid non-NaN geometry for f_xyz
  const lobe = Orb.buildLobeSurface(3, -2, 16, 24, 1);
  assert.equal(lobe.positions.some(v => !Number.isFinite(v)), false);
  assert.ok(lobe.indices.length > 0);
});

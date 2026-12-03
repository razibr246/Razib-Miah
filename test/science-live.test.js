'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const scienceLive = require('../api/science-live');

function fakeRes() {
  return {
    headers: {}, code: 0, body: null,
    setHeader(k, v) { this.headers[k] = v; return this; },
    status(c) { this.code = c; return this; },
    json(b) { this.body = b; return this; }
  };
}

test('parses valid NOAA MLO CSV and ignores missing -9.99 rows', () => {
  const csv = [
    '# NOAA comment header',
    'year,month,decimal date,average,deseasonalized,ndays,sdev,unc',
    '2025,10,2025.79,424.10,427.15,28,0.4,0.1',
    '2026,10,2026.79,427.05,430.12,30,0.5,0.1',
    '2026,11,2026.87,-9.99,-9.99,0,-9.99,-0.99'
  ].join('\n');

  const out = scienceLive.parseNoaaCo2Csv(csv);
  assert.equal(out.available, true);
  assert.equal(out.mode, 'live');
  assert.equal(out.year, 2026);
  assert.equal(out.month, 10);
  assert.equal(out.co2Ppm, 427.05);
  assert.equal(out.yoyDeltaPpm, 2.95);
  assert.ok(Math.abs(out.deltaForcingWm2 - 5.35 * Math.log(427.05 / 280.0)) < 0.02);
});

test('parses RCSB PDB 1BNA entry JSON accurately', () => {
  const sample = {
    entry: { id: '1BNA' },
    exptl: [{ method: 'X-RAY DIFFRACTION' }],
    cell: { length_a: 24.87, length_b: 40.39, length_c: 66.2 },
    citation: [{ year: 1981, title: 'Structure of a B-DNA dodecamer: conformation and dynamics.' }],
    refine_hist: [{ d_res_high: 1.9, pdbx_number_atoms_nucleic_acid: 486, number_atoms_solvent: 80 }]
  };
  const out = scienceLive.parseRcsb1Bna(sample);
  assert.equal(out.available, true);
  assert.equal(out.mode, 'experimental');
  assert.equal(out.pdbId, '1BNA');
  assert.equal(out.sequence, 'CGCGAATTCGCG');
  assert.equal(out.resolutionA, 1.9);
  assert.equal(out.nucleicAcidAtoms, 486);
  assert.deepEqual(out.unitCellA, [24.87, 40.39, 66.2]);
});

test('handles individual upstream failures cleanly without fabricating data', async () => {
  const fakeFetch = async url => {
    if (url.includes('gml.noaa.gov')) throw new Error('NOAA down');
    return {
      ok: true,
      async json() {
        return {
          entry: { id: '1BNA' },
          exptl: [{ method: 'X-RAY DIFFRACTION' }],
          refine_hist: [{ d_res_high: 1.9 }]
        };
      }
    };
  };
  const data = await scienceLive.fetchLiveData(fakeFetch);
  assert.equal(data.earth.available, false);
  assert.equal(data.earth.mode, 'unavailable');
  assert.equal(data.dna.available, true);
  assert.equal(data.dna.pdbId, '1BNA');
});

test('rejects non-GET requests safely', async () => {
  scienceLive._resetCache();
  const res = fakeRes();
  await scienceLive({ method: 'POST', headers: {} }, res);
  assert.equal(res.code, 405);
});

// Live open-science telemetry for the Earth and DNA worlds in creations/science.html.
// Pulls public authoritative observations from NOAA GML (Mauna Loa CO2) and RCSB PDB (1BNA B-DNA),
// with explicit source attribution, validation, 30-minute in-memory caching, and honest failure states.
'use strict';

const NOAA_MLO_CSV = 'https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_mm_mlo.csv';
const RCSB_1BNA_JSON = 'https://data.rcsb.org/rest/v1/core/entry/1BNA';
const CACHE_MS = 30 * 60 * 1000;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT = 60;

const ipHits = new Map();
let cache = null;

function isRateLimited(ip) {
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || now - entry.start > RATE_WINDOW_MS) {
    ipHits.set(ip, { start: now, count: 1 });
    if (ipHits.size > 2000) {
      for (const [key, value] of ipHits) {
        if (now - value.start > RATE_WINDOW_MS) ipHits.delete(key);
      }
      if (ipHits.size > 2000) ipHits.delete(ipHits.keys().next().value);
    }
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

/* Parse NOAA GML co2_mm_mlo.csv -> latest monthly observation & IPCC radiative forcing delta */
function parseNoaaCo2Csv(csvText) {
  const rows = [];
  for (const rawLine of String(csvText || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('year,')) continue;
    const cols = line.split(',');
    if (cols.length < 5) continue;
    const year = Number(cols[0]);
    const month = Number(cols[1]);
    const average = Number(cols[3]);
    const deseasonalized = Number(cols[4]);
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isFinite(average) || average <= 0) continue;
    rows.push({
      year,
      month,
      average: +average.toFixed(2),
      deseasonalized: Number.isFinite(deseasonalized) && deseasonalized > 0 ? +deseasonalized.toFixed(2) : null
    });
  }
  if (!rows.length) return null;

  const latest = rows[rows.length - 1];
  const prevYear = rows.find(r => r.year === latest.year - 1 && r.month === latest.month);
  const deltaForcingWm2 = +(5.35 * Math.log(latest.average / 280.0)).toFixed(2);
  return {
    available: true,
    mode: 'live',
    co2Ppm: latest.average,
    deseasonalizedPpm: latest.deseasonalized,
    year: latest.year,
    month: latest.month,
    yoyDeltaPpm: prevYear ? +(latest.average - prevYear.average).toFixed(2) : null,
    preindustrialPpm: 280.0,
    deltaForcingWm2,
    source: 'NOAA Global Monitoring Laboratory (Mauna Loa)',
    sourceUrl: 'https://gml.noaa.gov/ccgg/trends/'
  };
}

/* Parse RCSB PDB 1BNA entry JSON -> verified experimental X-ray structural metadata */
function parseRcsb1Bna(json) {
  if (!json || typeof json !== 'object' || !json.entry || json.entry.id !== '1BNA') return null;
  const hist = Array.isArray(json.refine_hist) ? json.refine_hist[0] : null;
  const cite = Array.isArray(json.citation) ? json.citation[0] : null;
  const exptl = Array.isArray(json.exptl) ? json.exptl[0] : null;
  const cell = json.cell || {};
  return {
    available: true,
    mode: 'experimental',
    pdbId: '1BNA',
    sequence: 'CGCGAATTCGCG',
    resolutionA: hist && Number.isFinite(hist.d_res_high) ? hist.d_res_high : null,
    method: exptl && exptl.method ? String(exptl.method) : 'X-RAY DIFFRACTION',
    year: cite && Number.isInteger(cite.year) ? cite.year : 1981,
    title: cite && cite.title ? String(cite.title) : 'Structure of a B-DNA dodecamer',
    nucleicAcidAtoms: hist && Number.isInteger(hist.pdbx_number_atoms_nucleic_acid) ? hist.pdbx_number_atoms_nucleic_acid : null,
    solventAtoms: hist && Number.isInteger(hist.number_atoms_solvent) ? hist.number_atoms_solvent : null,
    unitCellA: [cell.length_a, cell.length_b, cell.length_c].every(Number.isFinite)
      ? [cell.length_a, cell.length_b, cell.length_c]
      : null,
    doi: '10.2210/pdb1bna/pdb',
    source: 'RCSB Protein Data Bank (1BNA)',
    sourceUrl: 'https://www.rcsb.org/structure/1bna'
  };
}

async function fetchLiveData(fetchImpl = fetch) {
  const [noaaRes, pdbRes] = await Promise.allSettled([
    (async () => {
      const r = await fetchImpl(NOAA_MLO_CSV, {
        headers: { Accept: 'text/csv,text/plain' },
        signal: AbortSignal.timeout(7000)
      });
      if (!r.ok) throw new Error(`NOAA HTTP ${r.status}`);
      const parsed = parseNoaaCo2Csv((await r.text()).slice(0, 600_000));
      if (!parsed) throw new Error('Invalid NOAA CSV');
      return parsed;
    })(),
    (async () => {
      const r = await fetchImpl(RCSB_1BNA_JSON, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(7000)
      });
      if (!r.ok) throw new Error(`RCSB HTTP ${r.status}`);
      const parsed = parseRcsb1Bna(await r.json());
      if (!parsed) throw new Error('Invalid RCSB payload');
      return parsed;
    })()
  ]);

  return {
    fetchedAt: new Date().toISOString(),
    earth: noaaRes.status === 'fulfilled'
      ? noaaRes.value
      : { available: false, mode: 'unavailable', error: noaaRes.reason?.message || 'NOAA unavailable' },
    dna: pdbRes.status === 'fulfilled'
      ? pdbRes.value
      : { available: false, mode: 'unavailable', error: pdbRes.reason?.message || 'RCSB PDB unavailable' }
  };
}

async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const ip = String(req.headers?.['x-real-ip'] || req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  if (isRateLimited(ip)) {
    return res.status(429).json({ error: 'Rate limit exceeded' });
  }
  res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400');

  if (cache && Date.now() - cache.at < CACHE_MS) {
    return res.status(200).json(cache.body);
  }

  const body = await fetchLiveData();
  if (body.earth.available || body.dna.available) {
    cache = { at: Date.now(), body };
  } else if (cache) {
    return res.status(200).json({ ...cache.body, stale: true });
  }
  return res.status(200).json(body);
}

module.exports = handler;
module.exports.parseNoaaCo2Csv = parseNoaaCo2Csv;
module.exports.parseRcsb1Bna = parseRcsb1Bna;
module.exports.fetchLiveData = fetchLiveData;
module.exports._resetCache = () => { cache = null; ipHits.clear(); };

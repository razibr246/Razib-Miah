// Precomputes 768-dim unit-normalized gemini-embedding-2 vectors for lib/portfolio-knowledge.js
// and writes data/knowledge-embeddings.json so Vercel runtime Hybrid RAG only embeds the query.
// Reads GEMINI_API_KEYS / GEMINI_API_KEY / GEMINI_API_KEY_N from process.env or .env.local.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const knowledge = require('../lib/portfolio-knowledge');

const ROOT = path.join(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'data', 'knowledge-embeddings.json');
const MODEL = 'gemini-embedding-2';
const DIMENSIONS = 768;

function loadEnvLocal() {
  const envFile = path.join(ROOT, '.env.local');
  if (!fs.existsSync(envFile)) return;
  for (const rawLine of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = rawLine.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!m || process.env[m[1]]) continue;
    process.env[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
}

async function main() {
  loadEnvLocal();
  const gemini = require('../lib/gemini-provider');
  if (!gemini.status().configured) {
    console.error('No GEMINI_API_KEY configured in env or .env.local.');
    process.exit(1);
  }
  const items = {};
  let count = 0;
  for (const doc of knowledge) {
    // Match gemini-embedding-2 retrieval convention: embed title + text individually (never batched list-to-one).
    const payload = `title: ${doc.label} | text: ${doc.text}${doc.keys ? ` | keywords: ${doc.keys}` : ''}`;
    const res = await gemini.embed(payload, { model: MODEL, outputDimensionality: DIMENSIONS, timeoutMs: 12_000 });
    const rounded = res.values.map(v => Math.round(v * 10000) / 10000);
    items[doc.id] = rounded;
    count += 1;
    process.stdout.write(`[${count}/${knowledge.length}] ${doc.id} (${res.latencyMs}ms)\n`);
  }
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  const output = {
    model: MODEL,
    dimensions: DIMENSIONS,
    generatedAt: new Date().toISOString(),
    count,
    items
  };
  fs.writeFileSync(OUT_FILE, JSON.stringify(output));
  const kb = (fs.statSync(OUT_FILE).size / 1024).toFixed(1);
  console.log(`Wrote ${OUT_FILE} (${count} chunks, ${DIMENSIONS}d, ${kb} KB)`);
}

main().catch(err => {
  console.error('Embedding build failed:', err.message || err);
  process.exit(1);
});

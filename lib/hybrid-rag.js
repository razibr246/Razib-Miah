// Hybrid RAG engine for Qubiq: BM25 lexical scoring fused with dense gemini-embedding-2 vectors
// via Reciprocal Rank Fusion (RRF). Precomputed corpus vectors live in data/knowledge-embeddings.json,
// so runtime semantic search only embeds the visitor's query (cached in memory) and gracefully falls
// back to pure BM25 whenever embeddings are unconfigured, offline, slow, or rate-limited.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const knowledge = require('./portfolio-knowledge');

const STOP_WORDS = new Set([
  'a', 'about', 'an', 'and', 'are', 'did', 'do', 'does', 'for', 'from', 'he',
  'his', 'how', 'i', 'in', 'is', 'it', 'me', 'of', 'on', 'or', 'tell', 'that',
  'the', 'their', 'them', 'they', 'this', 'to', 'was', 'what', 'when', 'where',
  'which', 'who', 'why', 'with', 'you', 'your'
]);

const SYNONYMS = {
  won: ['win', 'prize', 'award', 'runner-up', 'finalist', 'winner'],
  win: ['prize', 'award', 'runner-up', 'finalist'],
  award: ['prize', 'win', 'achievement'],
  achievement: ['award', 'prize', 'hackathon'],
  competition: ['hackathon', 'buildathon'],
  job: ['hire', 'available', 'role'],
  hire: ['available', 'contact'],
  cv: ['contact', 'hire'],
  resume: ['contact', 'hire'],
  build: ['project'], built: ['project'], made: ['project'], work: ['project'], app: ['project'],
  featured: ['project'], timeline: ['experience', 'journey'],
  study: ['education', 'university'], college: ['university', 'education'], school: ['university', 'education'],
  stack: ['skill', 'tech'], tech: ['skill'], language: ['skill', 'programming'], know: ['skill'],
  hobby: ['hobbie', 'free'], interest: ['research', 'hobbie'],
  health: ['shasthogrid'], farm: ['fieldshift', 'agros', 'crop'], farming: ['agros', 'fieldshift', 'crop'],
  legal: ['dlas', 'law'], email: ['contact'], phone: ['contact'],
  qubiq: ['portfolio', 'assistant', 'gemini'], lab: ['research', 'creative'],
  accessibility: ['proofa11y', 'wcag', 'a11y'], a11y: ['proofa11y', 'accessibility'],
  security: ['cyber', 'guard', 'aes-256'], cybersecurity: ['cyber', 'guard', 'security'],
  agros: ['cloudcamp'],
  escrow: ['scopeledger'], scopeledger: ['escrow', 'psa', 'erq'],
  domain: ['subdomain', 'category', 'domains'], domains: ['domain', 'subdomain', 'category'],
  subdomain: ['domain', 'domains', 'focus'], 'sub-subdomain': ['domain', 'subdomain', 'category'],
  category: ['domain', 'subdomain', 'categories'], categories: ['domain', 'subdomain', 'category'],
  fintech: ['scopeledger', 'kormopath'],
  agritech: ['fieldshift', 'agros', 'farming'], healthtech: ['shasthogrid', 'clinical'],
  govtech: ['dlas', 'legaltech'], devtools: ['proofa11y', 'accessibility'],
  স্বাস্থ্যগ্রিড: ['shasthogrid', 'healthtech'], শাস্থগ্রিড: ['shasthogrid', 'healthtech'],
  স্কোপলেজার: ['scopeledger', 'fintech', 'escrow'], অ্যাগ্রোস: ['agros', 'agritech'],
  কর্মপথ: ['kormopath', 'consumer'], কথা: ['kotha', 'rag'],
  প্রুফএ১১ওয়াই: ['proofa11y', 'wcag'], সাইবারগার্ড: ['cyber', 'guard'],
  ডিএলএএস: ['dlas', 'legaltech'], ফিল্ডশিফট: ['fieldshift', 'agritech'],
  ডোমেইন: ['domain', 'subdomain', 'category'], সাবডোমেইন: ['subdomain', 'domain'],
  'সাব-সাবডোমেইন': ['subdomain', 'domain', 'category'], ক্যাটাগরি: ['category', 'domain'],
  ফিনটেক: ['fintech', 'scopeledger'], এগ্রিটেক: ['agritech', 'fieldshift', 'agros'],
  হেলথটেক: ['healthtech', 'shasthogrid'], এস্ক্রো: ['scopeledger', 'escrow'],
  অ্যাটমভার্স: ['atomverse', 'elements'], ফেনোমেনা: ['phenomena', 'atlas'],
  প্রজেক্ট: ['project', 'featured'], স্কিল: ['skill', 'tech'], গবেষণা: ['research', 'quantum'],
  কোয়ান্টাম: ['quantum', 'qiskit'], অ্যাওয়ার্ড: ['award', 'achievement'],
  অ্যাচিভমেন্ট: ['achievement', 'award'], এক্সপেরিয়েন্স: ['experience', 'journey'],
  climate: ['agros', 'fieldshift', 'noaa'],
  orbital: ['atomverse', 'elements'], atlas: ['phenomena', 'bangladesh'],
  blender: ['phenomena', '3d'], glsl: ['atomverse', 'webgl', 'three.js'],
  time: ['dhaka', 'available', 'availability'], awake: ['available', 'dhaka']
};

const hasBangla = value => /[\u0980-\u09ff]/.test(value);

// Strip URLs before indexing body text so domain words like "github" do not match social-activity queries.
function stripUrls(value) {
  return String(value || '').replace(/https?:\/\/\S+|(?:github\.com|[\w.-]+\.(?:vercel\.app|workers\.dev))\S*/gi, ' ');
}

// Unicode-aware tokenizer so Bangla vowel marks remain attached to their words.
function words(value) {
  return (String(value || '').toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\p{N}+#.\-]+/gu) || [])
    .map(word => word.replace(/^[.\-]+|[.\-]+$/g, ''))
    .filter(word => word.length > 1 && !STOP_WORDS.has(word));
}

function stem(word) {
  if (!/^[a-z]+$/.test(word)) return word;
  if (word.length > 5 && word.endsWith('ing')) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith('ed')) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

const bm25Index = (() => {
  const docs = knowledge.map(doc => {
    const label = words(doc.label).map(stem);
    const keys = words(doc.keys || '').map(stem);
    const body = words(stripUrls(doc.text)).map(stem);
    const tf = new Map();
    // Title hits carry 8x weight so a chunk's subject always outranks passing mentions or common verbs.
    label.forEach(t => tf.set(t, (tf.get(t) || 0) + 8));
    keys.forEach(t => tf.set(t, (tf.get(t) || 0) + 2));
    body.forEach(t => tf.set(t, (tf.get(t) || 0) + 1));
    return { doc, tf, len: label.length * 8 + keys.length * 2 + body.length };
  });
  const df = new Map();
  docs.forEach(d => d.tf.forEach((_, t) => df.set(t, (df.get(t) || 0) + 1)));
  const avg = docs.reduce((a, d) => a + d.len, 0) / Math.max(1, docs.length);
  return { docs, df, avg, n: docs.length };
})();

function bm25Scored(question) {
  const { docs, df, avg, n } = bm25Index;
  const rawWords = [...new Set(words(question))];
  const base = [...new Set(rawWords.map(stem))];
  const terms = new Map(base.map(t => [t, 1]));
  rawWords.forEach(raw => {
    const st = stem(raw);
    const list = [...(SYNONYMS[raw] || []), ...(st !== raw ? (SYNONYMS[st] || []) : [])];
    list.forEach(x => {
      const xs = stem(x);
      if (!terms.has(xs)) terms.set(xs, 0.6);
    });
  });
  return docs.map(d => {
    let score = 0;
    terms.forEach((weight, t) => {
      let tf = d.tf.get(t) || 0;
      if (!tf && t.length > 4) {
        d.tf.forEach((c, w) => {
          if (w.length > 4 && (w.startsWith(t) || t.startsWith(w))) tf = Math.max(tf, c * 0.7);
        });
      }
      if (!tf) return;
      const idf = Math.log(1 + (n - (df.get(t) || 1) + 0.5) / ((df.get(t) || 1) + 0.5));
      score += weight * idf * (tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * d.len / avg));
    });
    return { doc: d.doc, score };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score);
}

// Synchronous BM25 retrieval (kept deterministic for offline tests and fast fallback).
function rankBm25(question, limit = 11) {
  const scored = bm25Scored(question);
  if (!scored.length) {
    return hasBangla(question) ? knowledge.filter(k => ['overview', 'contact'].includes(k.id)) : [];
  }
  const top = scored[0].score;
  return scored.filter(x => x.score >= top * 0.25).slice(0, limit).map(x => x.doc);
}

function cosine(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || !a.length) return 0;
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i], y = b[i];
    dot += x * y;
    na += x * x;
    nb += y * y;
  }
  const denom = Math.sqrt(na * nb);
  return denom > 0 ? dot / denom : 0;
}

// Reciprocal Rank Fusion merges lexical (BM25) and semantic (embedding cosine) rankings cleanly.
function reciprocalRankFusion(bm25List, vecList, { k = 60, bm25Weight = 1.0, vecWeight = 1.25 } = {}) {
  const scores = new Map();
  const byId = new Map();
  bm25List.forEach((item, rank) => {
    const id = item.doc.id;
    byId.set(id, item.doc);
    scores.set(id, (scores.get(id) || 0) + bm25Weight / (k + rank + 1));
  });
  vecList.forEach((item, rank) => {
    const id = item.doc.id;
    byId.set(id, item.doc);
    scores.set(id, (scores.get(id) || 0) + vecWeight / (k + rank + 1));
  });
  return [...scores.entries()]
    .map(([id, score]) => ({ doc: byId.get(id), score }))
    .sort((a, b) => b.score - a.score);
}

let cachedCorpus = undefined;
const queryVecCache = new Map();

function loadCorpusEmbeddings() {
  if (cachedCorpus !== undefined) return cachedCorpus;
  try {
    const file = path.join(__dirname, '..', 'data', 'knowledge-embeddings.json');
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (parsed && parsed.items && typeof parsed.items === 'object' && parsed.dimensions > 0) {
      cachedCorpus = parsed;
      return cachedCorpus;
    }
  } catch {}
  cachedCorpus = null;
  return null;
}

function hasCorpusEmbeddings() {
  const corpus = loadCorpusEmbeddings();
  if (!corpus) return false;
  return knowledge.some(doc => Array.isArray(corpus.items[doc.id]) && corpus.items[doc.id].length === corpus.dimensions);
}

function buildEmbedQueryText(question) {
  return `task: question answering | query: ${String(question || '').trim()}`;
}

async function hybridRetrieve(question, { embedFn = null, limit = 11, useEmbeddings = true, minVecSim = 0.28 } = {}) {
  const bm25List = bm25Scored(question);
  const corpus = useEmbeddings && embedFn ? loadCorpusEmbeddings() : null;
  if (!corpus || !hasCorpusEmbeddings()) {
    return {
      sources: bm25List.length
        ? bm25List.filter(x => x.score >= bm25List[0].score * 0.25).slice(0, limit).map(x => x.doc)
        : (hasBangla(question) ? knowledge.filter(k => ['overview', 'contact'].includes(k.id)) : []),
      mode: 'bm25'
    };
  }

  const cacheKey = String(question || '').trim().toLowerCase().replace(/\s+/g, ' ');
  let qVec = queryVecCache.get(cacheKey);
  if (!qVec) {
    try {
      const res = await embedFn(buildEmbedQueryText(question), {
        model: corpus.model || 'gemini-embedding-2',
        outputDimensionality: corpus.dimensions,
        timeoutMs: 1500
      });
      if (Array.isArray(res?.values) && res.values.length === corpus.dimensions) {
        qVec = res.values;
        queryVecCache.set(cacheKey, qVec);
        if (queryVecCache.size > 300) queryVecCache.delete(queryVecCache.keys().next().value);
      }
    } catch {
      return {
        sources: bm25List.length
          ? bm25List.filter(x => x.score >= bm25List[0].score * 0.25).slice(0, limit).map(x => x.doc)
          : (hasBangla(question) ? knowledge.filter(k => ['overview', 'contact'].includes(k.id)) : []),
        mode: 'bm25'
      };
    }
  }

  const vecList = knowledge
    .map(doc => {
      const dVec = corpus.items[doc.id];
      return Array.isArray(dVec) && dVec.length === corpus.dimensions
        ? { doc, score: cosine(qVec, dVec) }
        : null;
    })
    .filter(item => item && item.score >= minVecSim)
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(limit + 3, 12));

  if (!bm25List.length && !vecList.length) {
    return {
      sources: hasBangla(question) ? knowledge.filter(k => ['overview', 'contact'].includes(k.id)) : [],
      mode: 'hybrid'
    };
  }

  const fused = reciprocalRankFusion(bm25List.slice(0, 14), vecList);
  // Keep exact BM25 hits when a visitor asks broadly (e.g., "Featured projects" must include all 9).
  const keepThreshold = bm25List.length ? 0 : fused[0].score * 0.45;
  const sources = fused.filter(item => item.score >= keepThreshold).slice(0, limit).map(item => item.doc);
  return { sources, mode: 'hybrid' };
}

module.exports = {
  rankBm25,
  bm25Scored,
  cosine,
  reciprocalRankFusion,
  hybridRetrieve,
  hasCorpusEmbeddings,
  buildEmbedQueryText,
  hasBangla,
  _resetCaches: () => { cachedCorpus = undefined; queryVecCache.clear(); }
};

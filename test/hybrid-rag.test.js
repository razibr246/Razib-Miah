const test = require('node:test');
const assert = require('node:assert/strict');
const knowledge = require('../lib/portfolio-knowledge');
const rag = require('../lib/hybrid-rag');

test('cosine similarity computes normalized dot product accurately', () => {
  assert.equal(rag.cosine([1, 0], [1, 0]), 1);
  assert.equal(rag.cosine([1, 0], [0, 1]), 0);
  assert.ok(Math.abs(rag.cosine([3, 4], [6, 8]) - 1) < 1e-9);
  assert.equal(rag.cosine([], []), 0);
  assert.equal(rag.cosine([1, 2], [1]), 0);
});

test('reciprocalRankFusion prioritizes items ranked high by both BM25 and dense search', () => {
  const docA = { id: 'a' }, docB = { id: 'b' }, docC = { id: 'c' };
  const fused = rag.reciprocalRankFusion(
    [{ doc: docA, score: 10 }, { doc: docB, score: 8 }],
    [{ doc: docB, score: 0.9 }, { doc: docC, score: 0.85 }]
  );
  assert.equal(fused[0].doc.id, 'b');
  assert.ok(fused.map(x => x.doc.id).includes('a'));
  assert.ok(fused.map(x => x.doc.id).includes('c'));
});

test('precomputed gemini-embedding-2 corpus covers every knowledge entry at consistent dimensions', () => {
  rag._resetCaches();
  assert.equal(rag.hasCorpusEmbeddings(), true);
  const data = require('../data/knowledge-embeddings.json');
  assert.equal(data.model, 'gemini-embedding-2');
  assert.equal(data.dimensions, 768);
  for (const entry of knowledge) {
    const vec = data.items[entry.id];
    assert.ok(Array.isArray(vec), `Missing embedding for ${entry.id}`);
    assert.equal(vec.length, 768, `Wrong dimension for ${entry.id}`);
    const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0));
    assert.ok(norm > 0.95 && norm < 1.05, `Embedding not unit-normalized for ${entry.id}: ${norm}`);
  }
});

test('hybridRetrieve uses embeddings, caches query vectors, and falls back to BM25 on error', async () => {
  rag._resetCaches();
  const data = require('../data/knowledge-embeddings.json');
  let calls = 0;
  const fakeEmbed = async text => {
    calls += 1;
    assert.match(text, /^task: question answering \| query:/);
    return { values: data.items['project-proofa11y'] };
  };
  const first = await rag.hybridRetrieve('Which tool fixes contrast without overlays?', { embedFn: fakeEmbed, limit: 4 });
  assert.equal(first.mode, 'hybrid');
  assert.equal(first.sources[0].id, 'project-proofa11y');
  assert.equal(calls, 1);

  const second = await rag.hybridRetrieve('Which tool fixes contrast without overlays?', { embedFn: fakeEmbed, limit: 4 });
  assert.equal(second.mode, 'hybrid');
  assert.equal(calls, 1, 'Repeated query should hit the in-memory query vector cache');

  const fallback = await rag.hybridRetrieve('Tell me about ShasthoGrid', {
    embedFn: async () => { throw new Error('quota'); },
    limit: 4
  });
  assert.equal(fallback.mode, 'bm25');
  assert.equal(fallback.sources[0].id, 'project-shasthogrid');
});

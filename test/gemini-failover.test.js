const test = require('node:test');
const assert = require('node:assert/strict');

const NAMES = ['GEMINI_API_KEYS', 'GEMINI_API_KEY', 'GEMINI_API_KEY_2', 'GEMINI_API_KEY_3', 'DISABLE_HYBRID_RAG'];
const good = text => ({ ok: true, status: 200, async json() { return { steps: [{ type: 'model_output', content: [{ type: 'text', text }] }] }; } });
const bad = (status, body = {}) => ({ ok: false, status, async text() { return JSON.stringify(body); } });

// Each test gets a fresh provider (nothing resting) and its own keys.
async function withKeys(env, fetcher, run) {
  const oldRandom = Math.random;
  Math.random = () => 0;   // the first turn normally goes to a random key
  const old = Object.fromEntries(NAMES.map(name => [name, process.env[name]])), oldFetch = global.fetch;
  NAMES.forEach(name => delete process.env[name]);
  process.env.DISABLE_HYBRID_RAG = '1';
  Object.assign(process.env, env);
  const calls = [];
  global.fetch = (url, options) => {
    const body = JSON.parse(options.body);
    const call = { key: options.headers['x-goog-api-key'], model: body.model, body, signal: options.signal };
    calls.push(call);
    return fetcher(call, calls);
  };
  for (const file of ['../lib/gemini-provider', '../api/assistant']) delete require.cache[require.resolve(file)];
  try { await run(require('../lib/gemini-provider'), calls); }
  finally {
    Math.random = oldRandom;
    global.fetch = oldFetch;
    NAMES.forEach(name => { if (old[name] === undefined) delete process.env[name]; else process.env[name] = old[name]; });
  }
}

test('keys from every variable are merged in order, without duplicates', () => withKeys(
  { GEMINI_API_KEYS: 'a,b', GEMINI_API_KEY: 'b', GEMINI_API_KEY_3: 'd', GEMINI_API_KEY_2: 'c' },
  async ({ key }) => key === 'd' ? good('ok') : bad(429),
  async (provider, calls) => {
    assert.equal(provider.status().keyCount, 4);
    await provider.request({ model: 'm' });
    assert.deepEqual(calls.map(call => call.key), ['a', 'b', 'c', 'd']);
  }));

test('a refused key (Google says 400) is skipped at once and left alone afterwards', () => withKeys(
  { GEMINI_API_KEY: 'dead', GEMINI_API_KEY_2: 'live' },
  async ({ key }) => key === 'dead' ? bad(400, { error: { message: 'API key not valid. Please pass a valid API key.' } }) : good('ok'),
  async (provider, calls) => {
    await provider.request({ model: 'm' });
    await provider.request({ model: 'm' });
    assert.deepEqual(calls.map(call => call.key), ['dead', 'live', 'live']);
    assert.equal(provider.status().keysReady, 1);
  }));

test('an overloaded model hands over to the fallback model without wasting the other keys', () => withKeys(
  { GEMINI_API_KEY: 'a', GEMINI_API_KEY_2: 'b' },
  async ({ model }) => model === 'main' ? bad(503) : good('ok'),
  async (provider, calls) => {
    const result = await provider.request({ model: 'main' }, { fallbackModels: ['spare'] });
    assert.deepEqual(calls.map(call => call.key + ':' + call.model), ['a:main', 'a:spare']);
    assert.equal(result.failover, true);
  }));

test('a silent model is overtaken by the fallback, and the slow request is cancelled', () => withKeys(
  { GEMINI_API_KEY: 'a', GEMINI_API_KEY_2: 'b' },
  ({ model, signal }) => model === 'main' ? new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted')))) : Promise.resolve(good('ok')),
  async (provider, calls) => {
    const result = await provider.request({ model: 'main' }, { fallbackModels: ['spare'], hedgeMs: 20 });
    assert.equal(result.model, 'spare');
    assert.equal(calls[0].signal.aborted, true);
  }));

test('a mistake in our own request is reported, not retried on every key', () => withKeys(
  { GEMINI_API_KEY: 'a', GEMINI_API_KEY_2: 'b' },
  async () => bad(400, { error: { message: 'Unknown field' } }),
  async (provider, calls) => {
    await assert.rejects(provider.request({ model: 'm' }), /upstream_400/);
    assert.equal(calls.length, 1);
  }));

test('a stream that breaks is repaired with a whole answer, and a repeated question is remembered', () => withKeys(
  { GEMINI_API_KEY: 'a' },
  async (_call, calls) => calls.length === 1
    ? { ok: true, status: 200, body: new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('data: {"event_type":"step.delta","delta":{"type":"text","text":"{\\"answer\\": \\"DLAS is"}}\n\n')); c.error(new Error('cut')); } }) }
    : good(JSON.stringify({ answer: 'DLAS is a voice agent.', actions: [], followUps: [] })),
  async (_provider, calls) => {
    const assistant = require('../api/assistant');
    const ask = async () => {
      let out = '';
      const res = { setHeader() { return this; }, write(chunk) { out += chunk; }, end() {} };
      await assistant({ method: 'POST', headers: { host: 'localhost', 'x-forwarded-for': 'repair' }, socket: {}, body: { question: 'What is DLAS?', stream: true } }, res);
      return out;
    };
    assert.match(await ask(), /event: done\ndata: \{"answer":"DLAS is a voice agent\."/);
    assert.match(await ask(), /DLAS is a voice agent\./);
    assert.equal(calls.length, 2);
  }));

test('all keys stay in use: each takes its turn, and a resting one is left out and then rejoins', () => {
  const oldNow = Date.now;
  let now = 1_000_000, tired = false;
  Date.now = () => now;
  return withKeys(
    { GEMINI_API_KEY: 'a', GEMINI_API_KEY_2: 'b', GEMINI_API_KEY_3: 'c' },
    async ({ key }) => tired && key === 'b' ? bad(401) : good('ok'),
    async (provider, calls) => {
      const ask = async times => {
        calls.length = 0;
        const used = [];
        for (let i = 0; i < times; i += 1) used.push(await provider.request({ model: 'm' }));
        return used;
      };
      const normal = await ask(6);
      assert.deepEqual(calls.map(call => call.key), ['a', 'b', 'c', 'a', 'b', 'c']);
      assert.equal(normal.some(result => result.failover), false);   // taking turns is not a failure

      tired = true;
      const covered = await ask(3);
      assert.equal(covered.filter(result => result.failover).length, 1);
      await ask(4);
      assert.equal(calls.some(call => call.key === 'b'), false);
      assert.equal(calls.filter(call => call.key === 'a').length, 2);

      tired = false;
      now += 10 * 60_000 + 1;
      await ask(3);
      assert.deepEqual(calls.map(call => call.key).sort(), ['a', 'b', 'c']);
    }).finally(() => { Date.now = oldNow; });
});

test('Bangla in, Bangla out: the question asks for a Bangla answer and speech uses a Bangla voice setting', () => withKeys(
  { GEMINI_API_KEY: 'a' },
  async ({ body }) => body.response_format.type === 'audio'
    ? { ok: true, status: 200, async json() { return { steps: [{ type: 'model_output', content: [{ type: 'audio', data: 'dGVzdA==' }] }] }; } }
    : good(JSON.stringify({ answer: 'আমি Qubiq।', actions: [], followUps: [] })),
  async (_provider, calls) => {
    const assistant = require('../api/assistant');
    const post = body => assistant({ method: 'POST', headers: { host: 'localhost', 'x-forwarded-for': 'bangla' }, socket: {}, body }, { status() { return this; }, setHeader() { return this; }, json() {} });
    await post({ question: 'হ্যালো, তুমি কে?' });
    await post({ question: 'Hello, who are you?' });
    await post({ question: 'আমি Qubiq।', mode: 'speech' });
    assert.match(calls[0].body.input, /in natural Bangla/);
    assert.doesNotMatch(calls[1].body.input, /in natural Bangla/);
    assert.equal(calls[2].body.generation_config.speech_config[0].language, 'bn-BD');
  }));

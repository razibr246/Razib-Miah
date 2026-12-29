const test = require('node:test');
const assert = require('node:assert/strict');

function response(status, payload = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async text() { return JSON.stringify(payload); },
    async json() { return payload; }
  };
}

test('Gemini rotates exhausted keys, brings them back into the turn order, and reports only observed health', async () => {
  const oldKeys = process.env.GEMINI_API_KEYS;
  const oldKey = process.env.GEMINI_API_KEY;
  const oldFetch = global.fetch;
  const oldNow = Date.now;
  const oldRandom = Math.random;
  Math.random = () => 0;   // the first turn normally goes to a random key
  process.env.GEMINI_API_KEYS = 'test-key-one,test-key-two';
  delete process.env.GEMINI_API_KEY;
  let now = 1_000_000;
  Date.now = () => now;
  const calls = [];
  global.fetch = async (_url, options) => {
    calls.push(options.headers['x-goog-api-key']);
    return calls.length === 1 ? response(429, { error: { status: 'RESOURCE_EXHAUSTED' } }) : response(200, {
      steps: [{ type: 'model_output', content: [{ type: 'text', text: 'Hello from Gemini.' }] }]
    });
  };

  try {
    const provider = require('../lib/gemini-provider');
    const payload = { model: 'test-model', input: 'Hello', store: false };
    const rotated = await provider.request(payload, { deadline: now + 3000 });
    assert.equal(rotated.keyIndex, 1);
    assert.deepEqual(calls, ['test-key-one', 'test-key-two']);
    assert.equal(provider.status().text.successes, 1);

    now += 45_001;
    calls.length = 0;
    global.fetch = async (_url, options) => {
      calls.push(options.headers['x-goog-api-key']);
      return calls.length === 1 ? response(503, { error: { status: 'UNAVAILABLE' } }) : response(200, {
        steps: [{ type: 'model_output', content: [{ type: 'text', text: 'Recovered after outage.' }] }]
      });
    };
    const outage = await provider.request(payload, { deadline: now + 3000 });
    assert.equal(outage.keyIndex, 0);
    assert.deepEqual(calls, ['test-key-two', 'test-key-one']);

    now += 45_001;
    calls.length = 0;
    global.fetch = async (_url, options) => {
      calls.push(options.headers['x-goog-api-key']);
      return response(200, { steps: [{ type: 'model_output', content: [{ type: 'text', text: 'Primary recovered.' }] }] });
    };
    const recovered = await provider.request(payload, { deadline: now + 3000 });
    assert.equal(recovered.keyIndex, 0);
    assert.deepEqual(calls, ['test-key-one']);
    assert.equal(provider.status().text.successes, 3);
    assert.equal(provider.status().configured, true);
    assert.equal(JSON.stringify(provider.status()).includes('test-key-one'), false);
  } finally {
    Date.now = oldNow;
    Math.random = oldRandom;
    global.fetch = oldFetch;
    if (oldKeys === undefined) delete process.env.GEMINI_API_KEYS; else process.env.GEMINI_API_KEYS = oldKeys;
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldKey;
  }
});

test('narration endpoint uses the selected voice profile and returns audio without rewriting the script', async () => {
  const oldKeys = process.env.GEMINI_API_KEYS;
  const oldKey = process.env.GEMINI_API_KEY;
  const oldFetch = global.fetch;
  process.env.GEMINI_API_KEY = 'test-key';
  delete process.env.GEMINI_API_KEYS;
  let posted;
  global.fetch = async (url, options) => {
    assert.match(url, /\/v1beta\/interactions$/);   // speech models do not exist at the v1 address
    posted = JSON.parse(options.body);
    return response(200, { steps: [{ type: 'model_output', content: [{ type: 'audio', data: 'dGVzdA==', mime_type: 'audio/wav' }] }] });
  };
  try {
    const assistant = require('../api/assistant');
    const script = 'Good evening, and welcome to the programme. '.repeat(12);
    let body;
    const res = {
      status(code) { this.code = code; return this; },
      setHeader() { return this; },
      json(value) { body = value; return value; }
    };
    await assistant({ method: 'POST', headers: { host: 'localhost' }, socket: {}, body: { mode: 'narrate', question: script, profile: 'podcast', voice: 'voice_british_test', speed: 0.95 } }, res);
    assert.equal(res.code, 200);
    assert.equal(body.answer, script);
    assert.equal(body.audio.data, 'dGVzdA==');
    assert.equal(posted.model, 'gemini-3.8-flash-tts');
    assert.equal(posted.generation_config.speech_config[0].voice, 'voice_british_test');
    assert.equal(posted.generation_config.speech_config[0].language, 'en-GB');
    assert.match(posted.input[0].content[0].annotations[0].style, /podcast/i);
    assert.equal(posted.store, false);
  } finally {
    global.fetch = oldFetch;
    if (oldKeys === undefined) delete process.env.GEMINI_API_KEYS; else process.env.GEMINI_API_KEYS = oldKeys;
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldKey;
  }
});

test('short spoken replies use the faster Gemini Flash-Lite speech model', async () => {
  const oldKey = process.env.GEMINI_API_KEY;
  const oldFastModel = process.env.GEMINI_TTS_FAST_MODEL;
  const oldFetch = global.fetch;
  process.env.GEMINI_API_KEY = 'test-key';
  delete process.env.GEMINI_TTS_FAST_MODEL;
  let posted;
  global.fetch = async (_url, options) => {
    posted = JSON.parse(options.body);
    return response(200, { steps: [{ type: 'model_output', content: [{ type: 'audio', data: 'dGVzdA==', mime_type: 'audio/wav' }] }] });
  };
  try {
    const assistant = require('../api/assistant');
    let body;
    const res = {
      status(code) { this.code = code; return this; },
      setHeader() { return this; },
      json(value) { body = value; return value; }
    };
    await assistant({ method: 'POST', headers: { host: 'localhost' }, socket: {}, body: { mode: 'speech', question: 'Hello there.', voice: 'voice_british_test' } }, res);
    assert.equal(res.code, 200);
    assert.equal(posted.model, 'gemini-3.8-flash-lite-tts');
    assert.equal(body.voice, 'voice_british_test');
  } finally {
    global.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldKey;
    if (oldFastModel === undefined) delete process.env.GEMINI_TTS_FAST_MODEL; else process.env.GEMINI_TTS_FAST_MODEL = oldFastModel;
  }
});

test('portfolio answers return before an optional voice request and preserve recent context', async () => {
  const oldKey = process.env.GEMINI_API_KEY;
  const oldDisableRag = process.env.DISABLE_HYBRID_RAG;
  const oldFetch = global.fetch;
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.DISABLE_HYBRID_RAG = '1';
  let posted;
  let calls = 0;
  global.fetch = async (_url, options) => {
    calls += 1;
    posted = JSON.parse(options.body);
    return response(200, { steps: [{ type: 'model_output', content: [{ type: 'text', text: 'FieldShift 360 uses NASA Earth observations.' }] }] });
  };
  try {
    const assistant = require('../api/assistant');
    let body;
    const res = {
      status(code) { this.code = code; return this; },
      setHeader() { return this; },
      json(value) { body = value; return value; }
    };
    await assistant({
      method: 'POST',
      headers: { host: 'localhost', 'x-forwarded-for': 'test-portfolio-chat' },
      socket: {},
      body: {
        question: 'Tell me more about it',
        speak: true,
        history: [{ role: 'user', text: 'What is FieldShift 360?' }]
      }
    }, res);
    assert.equal(res.code, 200);
    assert.equal(body.answer, 'FieldShift 360 uses NASA Earth observations.');
    assert.equal(body.audio, undefined);
    assert.equal(calls, 1);
    assert.match(posted.input, /What is FieldShift 360\?/);
    assert.match(posted.input, /Tell me more about it/);
  } finally {
    global.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldKey;
    if (oldDisableRag === undefined) delete process.env.DISABLE_HYBRID_RAG; else process.env.DISABLE_HYBRID_RAG = oldDisableRag;
  }
});

test('Live transcription receives a single-use scoped token without returning a Gemini API key', async () => {
  const oldKey = process.env.GEMINI_API_KEY;
  const oldFetch = global.fetch;
  process.env.GEMINI_API_KEY = 'server-only-test-key';
  let posted;
  global.fetch = async (_url, options) => {
    posted = JSON.parse(options.body);
    assert.equal(options.headers['x-goog-api-key'], 'server-only-test-key');
    return response(200, { name: 'short-lived-test-token' });
  };
  try {
    const liveToken = require('../api/live-token');
    let body;
    const res = {
      status(code) { this.code = code; return this; },
      setHeader() { return this; },
      json(value) { body = value; return value; }
    };
    await liveToken({ method: 'POST', headers: { host: 'localhost', 'x-forwarded-for': 'test-live-token' }, socket: {} }, res);
    assert.equal(res.code, 200);
    assert.equal(body.token, 'short-lived-test-token');
    assert.equal(body.model, 'models/gemini-transcribe-live-1');
    assert.equal(posted.uses, 1);
    const setup = posted.bidiGenerateContentSetup;
    assert.equal(setup.model, 'models/gemini-transcribe-live-1');
    assert.equal(setup.generationConfig.responseModalities[0], 'TEXT');
    assert.deepEqual(setup.inputAudioTranscription.languageCodes, ['en-GB', 'bn-BD']);
    assert.equal('mode' in setup.inputAudioTranscription, false);
    assert.ok(setup.inputAudioTranscription.customVocabulary.includes('ShasthoGrid'));
    assert.ok(setup.inputAudioTranscription.customVocabulary.includes('ProofA11y'));
    assert.ok(setup.inputAudioTranscription.customVocabulary.includes('Agros'));
    assert.ok(setup.inputAudioTranscription.customVocabulary.includes('ATOMVERSE'));
    assert.ok(setup.inputAudioTranscription.customVocabulary.includes('PHENOMENA'));
    assert.equal(JSON.stringify(body).includes('server-only-test-key'), false);
  } finally {
    global.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldKey;
  }
});

test('voice catalogue exposes only British English voice options from Gemini', async () => {
  const oldKey = process.env.GEMINI_API_KEY;
  const oldFetch = global.fetch;
  process.env.GEMINI_API_KEY = 'voice-list-test-key';
  global.fetch = async (url, options) => {
    assert.match(url, /language_code=en-GB/);
    assert.match(url, /type=prebuilt/);
    assert.doesNotMatch(url, /accent=/);
    assert.equal(options.method, 'GET');
    return response(200, { voices: [
      { id: 'en-gb-advisor-10', display_name: 'British Narrator', language_code: 'en-GB', accent: 'Bristol English', region_code: 'GB', description: 'A measured UK narrator.' },
      { id: 'voice_us_test', display_name: 'US Voice', language_code: ['en-US'], accent: ['American'], region_code: ['US'] }
    ] });
  };
  try {
    const voices = require('../api/voices');
    let body;
    const res = {
      status(code) { this.code = code; return this; },
      setHeader() { return this; },
      json(value) { body = value; return value; }
    };
    await voices({ method: 'GET', headers: { host: 'localhost' }, socket: {} }, res);
    assert.equal(res.code, 200);
    assert.equal(body.voices.length, 1);
    assert.equal(body.voices[0].id, 'en-gb-advisor-10');
    assert.equal(JSON.stringify(body).includes('voice-list-test-key'), false);
  } finally {
    global.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldKey;
  }
});

test('chat uses Gemini Helium structured output with minimal thinking on short lookups and sanitizes actions', async () => {
  const oldKey = process.env.GEMINI_API_KEY;
  const oldModel = process.env.GEMINI_MODEL;
  const oldDisableRag = process.env.DISABLE_HYBRID_RAG;
  const oldFetch = global.fetch;
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.DISABLE_HYBRID_RAG = '1';
  delete process.env.GEMINI_MODEL;
  let posted;
  global.fetch = async (_url, options) => {
    posted = JSON.parse(options.body);
    return response(200, {
      steps: [{
        type: 'model_output',
        content: [{
          type: 'text',
          text: JSON.stringify({
            answer: 'Razib built **ShasthoGrid** for clinical decision support.',
            actions: [
              { label: 'Browse projects', target: 'projects' },
              { label: 'Unsafe', target: 'javascript:alert(1)' }
            ],
            followUps: ['Tell me about DLAS', 'What stack does it use?']
          })
        }]
      }]
    });
  };
  try {
    const assistant = require('../api/assistant');
    let body;
    const res = {
      status(code) { this.code = code; return this; },
      setHeader() { return this; },
      json(value) { body = value; return value; }
    };
    await assistant({
      method: 'POST',
      headers: { host: 'localhost', 'x-forwarded-for': 'test-gemini-helium-structured' },
      socket: {},
      body: { question: 'Tell me about ShasthoGrid' }
    }, res);
    assert.equal(res.code, 200);
    assert.equal(posted.model, 'gemini-helium');
    assert.equal(posted.generation_config.thinking_level, 'minimal');
    assert.equal('temperature' in posted.generation_config, false);
    assert.equal('max_output_tokens' in posted.generation_config, false);
    assert.equal(posted.response_format.mime_type, 'application/json');
    assert.equal(body.answer, 'Razib built **ShasthoGrid** for clinical decision support.');
    assert.deepEqual(body.actions, [{ label: 'Browse projects', target: 'projects' }]);
    assert.deepEqual(body.followUps, ['Tell me about DLAS', 'What stack does it use?']);
  } finally {
    global.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldKey;
    if (oldModel === undefined) delete process.env.GEMINI_MODEL; else process.env.GEMINI_MODEL = oldModel;
    if (oldDisableRag === undefined) delete process.env.DISABLE_HYBRID_RAG; else process.env.DISABLE_HYBRID_RAG = oldDisableRag;
  }
});

test('embed helper calls gemini-embedding-2 and tracks stats without exposing keys', async () => {
  const oldKey = process.env.GEMINI_API_KEY;
  const oldKeys = process.env.GEMINI_API_KEYS;
  const oldFetch = global.fetch;
  process.env.GEMINI_API_KEY = 'embed-secret-key';
  delete process.env.GEMINI_API_KEYS;
  let captured;
  global.fetch = async (url, options) => {
    captured = { url, body: JSON.parse(options.body), key: options.headers['x-goog-api-key'] };
    return response(200, { embedding: { values: [0.6, 0.8] } });
  };
  try {
    const provider = require('../lib/gemini-provider');
    const out = await provider.embed('task: question answering | query: ProofA11y', { outputDimensionality: 768 });
    assert.match(captured.url, /gemini-embedding-2:embedContent$/);
    assert.equal(captured.body.outputDimensionality, 768);
    assert.equal(captured.key, 'embed-secret-key');
    assert.deepEqual(out.values, [0.6, 0.8]);
    assert.ok(provider.status().embed.successes >= 1);
    assert.equal(JSON.stringify(provider.status()).includes('embed-secret-key'), false);
  } finally {
    global.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldKey;
    if (oldKeys === undefined) delete process.env.GEMINI_API_KEYS; else process.env.GEMINI_API_KEYS = oldKeys;
  }
});

test('Google Search 429 isolates search cooldown and skips fallback models on that exhausted key', async () => {
  const oldKey = process.env.GEMINI_API_KEY;
  const oldKeys = process.env.GEMINI_API_KEYS;
  const oldFetch = global.fetch;
  process.env.GEMINI_API_KEY = 'search-test-key';
  delete process.env.GEMINI_API_KEYS;
  const calls = [];
  global.fetch = async (_url, options) => {
    const body = JSON.parse(options.body);
    calls.push({ model: body.model, hasTools: Boolean(body.tools?.length) });
    if (body.tools?.length) return response(429, { error: { status: 'RESOURCE_EXHAUSTED' } });
    return response(200, { steps: [{ type: 'model_output', content: [{ type: 'text', text: 'Normal chat healthy.' }] }] });
  };
  try {
    delete require.cache[require.resolve('../lib/gemini-provider')];
    const provider = require('../lib/gemini-provider');
    await assert.rejects(
      provider.request({ model: 'main', tools: [{ type: 'google_search' }] }, { fallbackModels: ['spare1', 'spare2'] }),
      /upstream_429/
    );
    assert.equal(calls.length, 1, 'Search 429 must not retry every fallback model on the same key');
    const chat = await provider.request({ model: 'main' });
    assert.equal(chat.data.steps[0].content[0].text, 'Normal chat healthy.');
  } finally {
    global.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldKey;
    if (oldKeys === undefined) delete process.env.GEMINI_API_KEYS; else process.env.GEMINI_API_KEYS = oldKeys;
  }
});

test('stream answer extractor decodes JSON string deltas incrementally across escape boundaries', () => {
  const { createAnswerStreamExtractor, parseStructuredAnswer } = require('../api/assistant');
  const extractor = createAnswerStreamExtractor();
  const chunks = [
    '{"ans',
    'wer": "Hello\\',
    'n- **DLAS**: \\u09ac',
    'াংলা \\"voice\\"", "actions": [{"label": "Browse", "target": "projects"}], "followUps": ["More?"]}'
  ];
  const emitted = chunks.map(c => extractor.push(c)).join('');
  assert.equal(emitted, 'Hello\n- **DLAS**: বাংলা "voice"');
  const parsed = parseStructuredAnswer(extractor.rawText());
  assert.equal(parsed.answer, 'Hello\n- **DLAS**: বাংলা "voice"');
  assert.deepEqual(parsed.actions, [{ label: 'Browse', target: 'projects' }]);
  assert.deepEqual(parsed.followUps, ['More?']);
});

test('streaming chat endpoint emits SSE deltas and final structured metadata', async () => {
  const oldKey = process.env.GEMINI_API_KEY;
  const oldFetch = global.fetch;
  process.env.GEMINI_API_KEY = 'test-key';
  const sseChunks = [
    'data: {"event_type":"step.delta","delta":{"type":"text","text":"{\\"answer\\": \\"DLAS is a "}}\n\n',
    'data: {"event_type":"step.delta","delta":{"type":"text","text":"Bangla voice agent.\\", \\"actions\\": [{\\"label\\": \\"See Projects\\", \\"target\\": \\"projects\\"}], \\"followUps\\": [\\"What tech does DLAS use?\\"]}"}}\n\n',
    'data: {"event_type":"interaction.completed","interaction":{"steps":[{"type":"model_output","content":[{"type":"text","text":"{\\"answer\\": \\"DLAS is a Bangla voice agent.\\", \\"actions\\": [{\\"label\\": \\"See Projects\\", \\"target\\": \\"projects\\"}], \\"followUps\\": [\\"What tech does DLAS use?\\"]}"}]}]}}\n\n'
  ];
  global.fetch = async (_url, options) => {
    const reqBody = JSON.parse(options.body);
    assert.equal(reqBody.stream, true);
    const stream = new ReadableStream({
      start(controller) {
        const enc = new TextEncoder();
        for (const chunk of sseChunks) controller.enqueue(enc.encode(chunk));
        controller.close();
      }
    });
    return { ok: true, status: 200, body: stream };
  };
  try {
    const assistant = require('../api/assistant');
    const written = [];
    let ended = false;
    const headers = {};
    const res = {
      statusCode: 0,
      setHeader(k, v) { headers[k.toLowerCase()] = v; return this; },
      write(chunk) { written.push(chunk); },
      end() { ended = true; }
    };
    await assistant({
      method: 'POST',
      headers: { host: 'localhost', 'x-forwarded-for': 'test-sse-stream' },
      socket: {},
      body: { question: 'Tell me about DLAS', stream: true }
    }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(ended, true);
    assert.match(headers['content-type'], /text\/event-stream/);
    const output = written.join('');
    assert.match(output, /event: delta/);
    assert.match(output, /DLAS is a /);
    assert.match(output, /event: done/);
    assert.match(output, /What tech does DLAS use\?/);
  } finally {
    global.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldKey;
  }
});

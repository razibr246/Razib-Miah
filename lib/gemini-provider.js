const endpoint = 'https://generativelanguage.googleapis.com/v1/interactions';
const embedBase = 'https://generativelanguage.googleapis.com/v1beta/models/';
// What is resting, and until when. Three kinds of name are used:
//   "key:0"            this key is refused everywhere (wrong, expired or blocked)
//   "model:x"          Google is overloaded for this model, whichever key asks
//   "key:0|model:x"    this key has used up its quota for this model (quota is counted per model)
const resting = new Map();
const observations = { text: blankStats(), speech: blankStats(), live: blankStats(), embed: blankStats() };
// Whose turn it is. It starts at a random key because every new server copy starts from scratch;
// always beginning with the first key would put most of the work on it.
let turn = Math.floor(Math.random() * 1000);
const COOLDOWN_MS = 45_000;
const BAD_KEY_MS = 10 * 60_000;

function blankStats() {
  return { requests: 0, successes: 0, failures: 0, failovers: 0, lastLatencyMs: null, lastError: null, lastSuccessAt: null, lastFailoverAt: null, lastModel: null };
}

// Keys may sit in one list (GEMINI_API_KEYS), alone (GEMINI_API_KEY), or numbered
// (GEMINI_API_KEY_2, GEMINI_API_KEY_3 …), so one can be added without retyping the others.
function keys() {
  const numbered = Object.keys(process.env).filter(name => /^GEMINI_API_KEY_\d+$/.test(name))
    .sort((a, b) => Number(a.slice(15)) - Number(b.slice(15))).map(name => process.env[name]);
  const list = [process.env.GEMINI_API_KEYS, process.env.GEMINI_API_KEY, ...numbered]
    .filter(Boolean).flatMap(value => value.split(/[\n,;]+/).map(key => key.trim()).filter(Boolean));
  return [...new Set(list)];
}

// Decide what a failed reply says about: the key, its quota, the model, or our own request.
function diagnose(status, detail = '') {
  if (status === 401 || (status === 400 && /api.?key.{0,40}(invalid|not valid|expired)|API_KEY_INVALID/i.test(detail))) return 'key';
  if (status === 429) return 'quota';
  if (status === 403) return /quota|rate.?limit|resource.?exhausted/i.test(detail) ? 'quota' : 'key';
  if (status === 408 || status >= 500) return 'busy';
  if (status === 404) return 'model';
  return 'request';
}

function retryAfterMs(response) {
  const seconds = Number(response.headers?.get?.('retry-after'));
  return Number.isFinite(seconds) && seconds > 0 ? Math.min(seconds * 1000, BAD_KEY_MS) : COOLDOWN_MS;
}

const restUntil = (index, model, hasSearch = false) => Math.max(
  resting.get(`key:${index}`) || 0,
  resting.get(`model:${model}`) || 0,
  resting.get(`key:${index}|model:${model}`) || 0,
  hasSearch ? (resting.get(`key:${index}|search`) || 0) : 0
);

function status() {
  const now = Date.now();
  const list = keys();
  for (const [name, until] of resting) if (until <= now) resting.delete(name);
  const nextProbe = [...resting.values()].sort((a, b) => a - b)[0] || null;
  return {
    provider: 'Gemini',
    configured: list.length > 0,
    keyCount: list.length,
    keysReady: list.filter((_, index) => !resting.has(`key:${index}`)).length,
    text: { ...observations.text },
    speech: { ...observations.speech },
    live: { ...observations.live },
    embed: { ...observations.embed },
    nextProbeAt: nextProbe ? new Date(nextProbe).toISOString() : null
  };
}

// Every healthy key takes its turn to go first, so the work (and the quota used) is shared between them.
function inTurn(available) {
  const list = available.map((key, index) => ({ key, index }));
  const healthy = list.filter(({ index }) => (resting.get(`key:${index}`) || 0) <= Date.now());
  const order = healthy.length ? healthy : list;
  const start = turn++ % order.length;
  return [...order.slice(start), ...order.slice(0, start)];
}

// Send one request, moving on by itself until something answers.
// `fallbackModels` are tried when the main model is overloaded or out of quota. With `hedgeMs`, a second
// attempt starts alongside a slow first one, and whichever answers first is used.
async function send(payload, { kind = 'text', timeoutMs = 9000, deadline = Date.now() + 24_000, url = endpoint, method = 'POST', stream = false, fallbackModels = [], hedgeMs = 0 } = {}) {
  const available = keys();
  if (!available.length) {
    const error = new Error('not_configured');
    error.code = 'not_configured';
    throw error;
  }
  const stats = observations[kind] || observations.text;
  const mainModel = payload?.model || '';
  const hasSearch = Array.isArray(payload?.tools) && payload.tools.some(t => t?.type === 'google_search');
  const models = [...new Set([mainModel, ...(mainModel ? fallbackModels : [])])];
  const order = inTurn(available);
  const all = models.flatMap(model => order.map(({ key, index }) => ({ key, index, model })));
  const ready = all.filter(item => restUntil(item.index, item.model, hasSearch) <= Date.now());
  // If everything is resting, still try the one that is due back first.
  let queue = ready.length ? ready : [...all].sort((a, b) => restUntil(a.index, a.model, hasSearch) - restUntil(b.index, b.model, hasSearch)).slice(0, 1);
  const first = queue[0];
  const running = new Map();
  let lastError, attempted = 0;

  const launch = () => {
    const item = queue.shift();
    if (attempted > 0) {
      stats.failovers += 1;
      stats.lastFailoverAt = new Date().toISOString();
    }
    attempted += 1;
    stats.requests += 1;
    const controller = new AbortController();
    const started = Date.now();
    const timer = setTimeout(() => controller.abort(), Math.max(1, Math.min(timeoutMs, deadline - started)));
    const run = (async () => {
      try {
        const response = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': item.key,
            'Api-Revision': '2026-05-20',
            ...(stream ? { Accept: 'text/event-stream' } : {})
          },
          signal: controller.signal,
          ...(method === 'GET' ? {} : { body: JSON.stringify(item.model ? { ...payload, model: item.model } : payload) })
        });
        if (!response.ok) {
          let detail = '';
          try { detail = (await response.text()).slice(0, 1200); } catch {}
          const error = new Error('upstream_' + response.status);
          error.status = response.status;
          error.detail = detail.slice(0, 240);
          return { item, error, verdict: diagnose(response.status, detail), restMs: retryAfterMs(response) };
        }
        return stream ? { item, value: { response } } : { item, value: { data: await response.json() } };
      } catch (error) {
        return { item, error, verdict: 'busy', restMs: COOLDOWN_MS };
      } finally {
        clearTimeout(timer);
      }
    })().then(outcome => ({ ...outcome, latencyMs: Date.now() - started }));
    running.set(item, { run, controller });
  };

  launch();
  while (running.size) {
    let hedge;
    const waiting = [...running.values()].map(entry => entry.run);
    if (hedgeMs && queue.length && running.size === 1) waiting.push(new Promise(resolve => { hedge = setTimeout(resolve, hedgeMs, null); }));
    const outcome = await Promise.race(waiting);
    clearTimeout(hedge);
    if (!outcome) {
      // Slow, not failed. Prefer another model for the second runner: a slow model is slow for every key.
      const current = [...running.keys()][0].model;
      const other = queue.findIndex(item => item.model !== current);
      if (other > 0) queue.unshift(...queue.splice(other, 1));
      launch();
      continue;
    }

    const { item, value, error, verdict, restMs, latencyMs } = outcome;
    running.delete(item);
    stats.lastLatencyMs = latencyMs;
    if (value) {
      for (const entry of running.values()) entry.controller.abort();
      for (const name of [`key:${item.index}`, `model:${item.model}`, `key:${item.index}|model:${item.model}`]) resting.delete(name);
      stats.successes += 1;
      stats.lastError = null;
      stats.lastSuccessAt = new Date().toISOString();
      stats.lastModel = item.model || null;
      return { ...value, keyIndex: item.index, model: item.model, failover: item !== first || item.model !== mainModel, latencyMs };
    }

    lastError = error;
    const moreModels = queue.some(next => next.model !== item.model);
    const rest = (name, ms) => resting.set(name, Date.now() + ms);
    if (verdict === 'key') {
      rest(`key:${item.index}`, BAD_KEY_MS);
      queue = queue.filter(next => next.index !== item.index);
    } else if (verdict === 'quota') {
      // Keep non-search chat hot when only the Google Search grounding quota is exhausted,
      // and skip remaining fallback models on this same key so we fail over immediately.
      if (hasSearch) {
        rest(`key:${item.index}|search`, restMs);
        queue = queue.filter(next => next.index !== item.index);
      } else {
        rest(`key:${item.index}|model:${item.model}`, restMs);
      }
    } else if (verdict === 'busy' && !moreModels) {
      rest(`key:${item.index}|model:${item.model}`, restMs);
    } else {
      // The model itself is the trouble, so asking it again with another key would only waste time.
      if (verdict === 'busy') rest(`model:${item.model}`, restMs);
      if (verdict === 'model') rest(`model:${item.model}`, BAD_KEY_MS);
      queue = queue.filter(next => next.model !== item.model);
    }
    if (!running.size && queue.length && Date.now() < deadline) {
      // A short pause before asking the same model again; a different model can be asked at once.
      const pause = queue[0].model === item.model ? Math.min(150 * (2 ** (attempted - 1)), 1200, Math.max(0, deadline - Date.now() - 50)) : 0;
      if (pause > 0) await new Promise(resolve => setTimeout(resolve, pause));
      launch();
    }
  }

  stats.failures += 1;
  stats.lastError = lastError?.status ? `HTTP ${lastError.status}` : lastError?.name === 'AbortError' ? 'timeout' : 'unavailable';
  stats.lastSuccessAt = null;
  const error = new Error(lastError?.message || 'provider_unavailable');
  error.code = lastError?.status ? 'upstream_error' : 'provider_unavailable';
  error.status = lastError?.status;
  throw error;
}

function request(payload, options = {}) {
  return send(payload, { ...options, stream: false });
}

function requestStream(payload, options = {}) {
  return send(payload, { ...options, stream: true });
}

// Dense embedding helper using gemini-embedding-2 (unit-normalized MRL vectors).
async function embed(text, { model = 'gemini-embedding-2', outputDimensionality = 768, timeoutMs = 1800 } = {}) {
  const available = keys();
  if (!available.length) {
    const error = new Error('not_configured');
    error.code = 'not_configured';
    throw error;
  }
  const stats = observations.embed;
  const order = inTurn(available);
  const started = Date.now();
  const url = `${embedBase}${encodeURIComponent(model)}:embedContent`;
  let lastError;
  for (const item of order) {
    if (restUntil(item.index, model) > Date.now()) continue;
    stats.requests += 1;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': item.key },
        signal: controller.signal,
        body: JSON.stringify({
          model: `models/${model}`,
          content: { parts: [{ text: String(text || '') }] },
          outputDimensionality
        })
      });
      if (!response.ok) {
        let detail = '';
        try { detail = (await response.text()).slice(0, 600); } catch {}
        const verdict = diagnose(response.status, detail);
        if (verdict === 'key') resting.set(`key:${item.index}`, Date.now() + BAD_KEY_MS);
        else if (verdict === 'quota' || verdict === 'busy') resting.set(`key:${item.index}|model:${model}`, Date.now() + retryAfterMs(response));
        lastError = new Error(`embed_http_${response.status}`);
        lastError.status = response.status;
        if (verdict === 'request') break;
        continue;
      }
      const data = await response.json();
      const values = data?.embedding?.values;
      if (!Array.isArray(values) || !values.length) {
        lastError = new Error('empty_embedding');
        continue;
      }
      stats.successes += 1;
      stats.lastLatencyMs = Date.now() - started;
      stats.lastError = null;
      stats.lastSuccessAt = new Date().toISOString();
      stats.lastModel = model;
      return { values, model, latencyMs: stats.lastLatencyMs };
    } catch (error) {
      if (error?.name === 'AbortError') resting.set(`key:${item.index}|model:${model}`, Date.now() + 30_000);
      lastError = error;
    } finally {
      clearTimeout(timer);
    }
  }
  stats.failures += 1;
  stats.lastError = lastError?.status ? `HTTP ${lastError.status}` : 'unavailable';
  throw lastError || new Error('embed_unavailable');
}

module.exports = { request, requestStream, embed, status };

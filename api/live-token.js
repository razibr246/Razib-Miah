const gemini = require('../lib/gemini-provider');

const TOKEN_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/auth_tokens';
const LIVE_MODEL = 'models/gemini-transcribe-live-1';

function reply(res, status, body) {
  return res.status(status).setHeader('Cache-Control', 'no-store').json(body);
}

function rateLimited(req) {
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const store = globalThis.__razibLiveTokenLimit || (globalThis.__razibLiveTokenLimit = new Map());
  const entry = store.get(ip);
  if (!entry || now - entry.start >= 10 * 60 * 1000) {
    store.set(ip, { start: now, count: 1 });
    if (store.size > 2000) {
      for (const [key, value] of store) if (now - value.start >= 10 * 60 * 1000) store.delete(key);
      if (store.size > 2000) store.delete(store.keys().next().value);
    }
    return false;
  }
  entry.count += 1;
  return entry.count > 12;
}

module.exports = async function liveToken(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(res, 405, { error: 'method_not_allowed' });
  }
  const origin = req.headers.origin;
  if (origin) {
    try {
      if (new URL(origin).host !== req.headers.host) return reply(res, 403, { error: 'origin_not_allowed' });
    } catch { return reply(res, 403, { error: 'origin_not_allowed' }); }
  }
  if (rateLimited(req)) return reply(res, 429, { error: 'rate_limited' });
  if (!gemini.status().configured) return reply(res, 503, { error: 'assistant_not_configured' });

  const now = Date.now();
  try {
    const result = await gemini.request({
      uses: 1,
      expireTime: new Date(now + 5 * 60 * 1000).toISOString(),
      newSessionExpireTime: new Date(now + 60 * 1000).toISOString(),
      // The token only opens this one kind of session, so it is useless for anything else if it leaks.
      // The default (word-for-word) mode is meant: "SMART" resends the whole text each turn and obeys spoken edits.
      bidiGenerateContentSetup: {
        model: LIVE_MODEL,
        generationConfig: { responseModalities: ['TEXT'] },
        inputAudioTranscription: {
          languageCodes: ['en-GB', 'bn-BD'],
          customVocabulary: [
            'Qubiq', 'Razib Miah', 'DLAS', 'FieldShift 360', 'KormoPath', 'Kotha', 'ShasthoGrid',
            'ProofA11y', 'DIU Cyber-Guard', 'SurakkhaMesh', 'Agros', 'CloudCamp',
            'ScopeLedger OS', 'Kontrora', 'SOW-RAG', 'ERQ', 'Stripe Connect', 'FastAPI', 'Playwright', 'Supabase', 'PostgreSQL',
            'FinTech', 'AgriTech', 'HealthTech', 'GovTech', 'DevTools', 'Cybersecurity',
            'ATOMVERSE', 'PHENOMENA', 'Living Atlas', 'Heartbeat',
            'AIgnite', 'Qiskit', 'PennyLane', 'Daffodil', 'LangGraph', 'Three.js',
            'GLSL', 'Blender', 'WebAssembly', 'OR-Tools', 'AWaRe', 'NEWS2', 'OKLCH', 'Bangla'
          ]
        }
      }
    }, { kind: 'live', timeoutMs: 7000, deadline: now + 12_000, url: TOKEN_ENDPOINT });
    const token = result.data.name;
    if (typeof token !== 'string' || !token) return reply(res, 502, { error: 'invalid_live_token' });
    return reply(res, 200, {
      token,
      model: LIVE_MODEL,
      expiresAt: new Date(now + 5 * 60 * 1000).toISOString(),
      failover: result.failover
    });
  } catch (error) {
    console.error('Gemini Live token request failed', error.code || error.name || 'Error');
    return reply(res, error.code === 'not_configured' ? 503 : 502, { error: error.code || 'live_transcription_unavailable' });
  }
};

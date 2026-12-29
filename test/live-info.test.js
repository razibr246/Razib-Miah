const test = require('node:test');
const assert = require('node:assert/strict');
const live = require('../lib/live-info');

test('detectLiveIntents classifies time, GitHub, LinkedIn, Facebook, blog, science, and URL context cleanly', () => {
  assert.equal(live.detectLiveIntents('What time is it in Dhaka right now?').dhakaTime, true);
  assert.equal(live.detectLiveIntents('Available now?').dhakaTime, true);
  assert.equal(live.detectLiveIntents('Show his latest GitHub repos').github, true);
  assert.equal(live.detectLiveIntents('Tell me about Agros GitHub commits').githubRepos[0]?.slug, 'Agros');
  assert.equal(live.detectLiveIntents('রাজিবের গিটহাবে নতুন কী প্রজেক্ট আছে?').github, true);
  assert.equal(live.detectLiveIntents('Read his latest blog posts').blog, true);
  assert.equal(live.detectLiveIntents('What is the latest NOAA Mauna Loa CO2 level?').science, true);
  assert.equal(live.detectLiveIntents('What is live on ProofA11y right now?').urlContextUrls[0]?.url, 'https://proofa11y.vercel.app/');
  assert.equal(live.detectLiveIntents('Check https://evil.example.com live').urlContextUrls.length, 0);
  const li = live.detectLiveIntents('What are his latest LinkedIn updates?');
  assert.equal(li.linkedin, true);
  assert.equal(li.webSearch, true);
  const fbBn = live.detectLiveIntents('ফেসবুকে রাজিবের নতুন পোস্ট কী?');
  assert.equal(fbBn.facebook, true);
  assert.equal(fbBn.webSearch, true);
  assert.equal(live.detectLiveIntents('Tell me about Kotha').webSearch, false);
});

test('getDhakaTimeInfo formats Asia/Dhaka clock and availability accurately', () => {
  const day = live.getDhakaTimeInfo(new Date('2026-12-29T06:30:00Z')); // 12:30 Dhaka
  assert.equal(day.time, '12:30');
  assert.match(day.availability, /working hours/i);

  const night = live.getDhakaTimeInfo(new Date('2026-12-29T20:00:00Z')); // 02:00 Dhaka
  assert.equal(night.time, '02:00');
  assert.match(night.availability, /night in Dhaka/i);
});

test('gatherLiveContext falls back to public GitHub Atom + repo commits when REST API returns 403', async () => {
  live._resetCaches();
  const userAtom = `<?xml version="1.0"?><feed><entry><title>razibr246 pushed Agros</title><updated>2026-12-29T01:41:26Z</updated><link href="https://github.com/razibr246/Agros/compare/a...b"/></entry></feed>`;
  const commitsAtom = `<?xml version="1.0"?><feed><entry><title>Refresh data 2026-12-28: NASA POWER &amp; MODIS</title><updated>2026-12-28T20:19:24Z</updated><link href="https://github.com/razibr246/Agros/commit/abc"/></entry></feed>`;
  const fallbackFetch = async url => {
    if (url.startsWith('https://api.github.com/')) return { ok: false, status: 403, async json() { return {}; } };
    if (url.endsWith('/razibr246.atom')) return { ok: true, status: 200, async text() { return userAtom; } };
    if (url.endsWith('/Agros/commits.atom')) return { ok: true, status: 200, async text() { return commitsAtom; } };
    return { ok: false, status: 404, async text() { return ''; } };
  };
  const res = await live.gatherLiveContext(live.detectLiveIntents('Show latest GitHub commits for Agros'), { fetchImpl: fallbackFetch });
  assert.ok(res.liveSources.includes('github'));
  assert.match(res.text, /razibr246 pushed Agros/);
  assert.match(res.text, /Refresh data 2026-12-28: NASA POWER & MODIS/);
  assert.ok(res.citations.some(c => c.kind === 'live' && c.href === 'https://github.com/razibr246/Agros'));
});

test('gatherLiveContext reads configured LinkedIn JSON feed and honestly reports missing Facebook feed', async () => {
  live._resetCaches();
  const oldLi = process.env.LINKEDIN_FEED_URL;
  const oldFb = process.env.FACEBOOK_FEED_URL;
  process.env.LINKEDIN_FEED_URL = 'https://example.com/linkedin.json';
  delete process.env.FACEBOOK_FEED_URL;
  try {
    const res = await live.gatherLiveContext(live.detectLiveIntents('What are his latest LinkedIn and Facebook posts?'), {
      fetchImpl: async url => {
        if (url === 'https://example.com/linkedin.json') {
          return {
            ok: true,
            status: 200,
            async text() {
              return JSON.stringify([{ title: 'Shipped ProofA11y v2', url: 'https://www.linkedin.com/in/razibr246', date: '2026-12-28' }]);
            }
          };
        }
        return { ok: false, status: 404, async text() { return ''; } };
      }
    });
    assert.ok(res.liveSources.includes('linkedin'));
    assert.match(res.text, /Shipped ProofA11y v2/);
    assert.match(res.text, /No direct Facebook feed/i);
  } finally {
    if (oldLi === undefined) delete process.env.LINKEDIN_FEED_URL; else process.env.LINKEDIN_FEED_URL = oldLi;
    if (oldFb === undefined) delete process.env.FACEBOOK_FEED_URL; else process.env.FACEBOOK_FEED_URL = oldFb;
  }
});

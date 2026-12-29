// Live external context helpers for Qubiq.
// Pulls real, verifiable data only when a visitor asks a current/live question:
//   - Dhaka clock & working-hours availability (Asia/Dhaka, zero latency)
//   - GitHub live profile, repos & recent commits (REST API with optional GITHUB_TOKEN,
//     plus rate-limit-free public Atom feed fallback: github.com/razibr246.atom & <repo>/commits.atom)
//   - LinkedIn & Facebook public updates (optional LINKEDIN_FEED_URL / FACEBOOK_FEED_URL RSS/JSON feeds
//     + Gemini Google Search grounding strictly against verified public URLs — zero private-feed scraping)
//   - Blog RSS feed (reuses api/blog.js parser when BLOG_FEED_URL is set)
//   - Open science telemetry (reuses api/science-live.js NOAA CO2 & RCSB 1BNA)
//   - Allowlisted live project URLs for Gemini's url_context tool
'use strict';

const { parseFeed } = require('../api/blog');
const { fetchLiveData: fetchScienceTelemetry } = require('../api/science-live');

const GITHUB_USER = 'razibr246';
const GITHUB_CACHE_MS = 10 * 60 * 1000;
const SOCIAL_CACHE_MS = 15 * 60 * 1000;
let githubCache = null;
const repoCommitsCache = new Map();
const socialFeedCache = new Map();

// Verified featured repo slugs so visitors asking about a project on GitHub pull its exact live commits.
const FEATURED_REPOS = [
  { match: /\bproofa11y\b|proof ?a11y/i, slug: 'proofA11y', label: 'ProofA11y' },
  { match: /\bcyber.?guard\b|surakkhamesh/i, slug: 'DIU-Cyber-Guard', label: 'DIU Cyber-Guard' },
  { match: /\bagros\b|এগ্রোস|অ্যাগ্রোস/i, slug: 'Agros', label: 'Agros' },
  { match: /\bscope ?ledger\b|এসক্রো/i, slug: 'ScopeLedger-OS', label: 'ScopeLedger OS' },
  { match: /\bshastho/i, slug: 'ShasthoGrid', label: 'ShasthoGrid' },
  { match: /\bkormo ?path\b|কর্মপথ/i, slug: 'Kormopath', label: 'KormoPath' },
  { match: /\bfield ?shift\b/i, slug: 'fieldshift360', label: 'FieldShift 360' },
  { match: /\bkotha\b|কথা/i, slug: 'Kotha', label: 'Kotha' },
  { match: /\bdlas\b|legal.?voice|legal.?aid/i, slug: 'Digital-Legal-Aid-System', label: 'DLAS' },
  { match: /\bportfolio\b|razib-miah|this site/i, slug: 'Razib-Miah', label: 'Razib-Miah (Portfolio)' }
];

// Strictly allowlisted URLs owned by Razib so url_context cannot be abused for arbitrary SSRF.
const PROJECT_URL_ALLOWLIST = [
  { match: /\bproofa11y\b|proof ?a11y/i, url: 'https://proofa11y.vercel.app/', label: 'ProofA11y live site' },
  { match: /\bcyber.?guard\b|surakkhamesh/i, url: 'https://diu-cyber-guard.vercel.app/', label: 'DIU Cyber-Guard live site' },
  { match: /\bagros\b|এগ্রোস/i, url: 'https://agroscongress.vercel.app/', label: 'Agros live site' },
  { match: /\bscope ?ledger\b|এসক্রো/i, url: 'https://scopeledger-os.vercel.app/', label: 'ScopeLedger OS live site' },
  { match: /\bshastho/i, url: 'https://shasthogrid.vercel.app/', label: 'ShasthoGrid live site' },
  { match: /\bkormo ?path\b|কর্মপথ/i, url: 'https://kormopath.vercel.app/', label: 'KormoPath live site' },
  { match: /\bfield ?shift\b/i, url: 'https://fieldshift360.vercel.app/', label: 'FieldShift 360 live site' },
  { match: /\bdlas\b|legal.?voice/i, url: 'https://legal-voice-agent.adribmahmud.workers.dev/', label: 'DLAS live site' },
  { match: /\brazib-miah\.vercel\.app\b/i, url: 'https://razib-miah.vercel.app/', label: 'Portfolio live site' }
];

function decodeXml(text) {
  return String(text || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim();
}

function parseAtomEntries(xml, limit = 10) {
  const blocks = String(xml || '').match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  return blocks.slice(0, limit).map(block => {
    const title = decodeXml((block.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
    const updated = decodeXml((block.match(/<updated[^>]*>([\s\S]*?)<\/updated>/i) || block.match(/<published[^>]*>([\s\S]*?)<\/published>/i) || [])[1] || '');
    const href = decodeXml((block.match(/<link[^>]*href="([^"]+)"/i) || [])[1] || '');
    return {
      title: title.slice(0, 140),
      date: updated.slice(0, 10),
      url: /^https:\/\//.test(href) ? href : ''
    };
  }).filter(entry => entry.title);
}

function detectLiveIntents(question) {
  const q = String(question || '');
  const dhakaTime = /\b(time|clock|hour|awake|asleep|working hours|available (?:right )?now|reply today|local time|free now|online now)\b|কয়টা বাজে|কটা বাজে|এখন সময়|এখন ফ্রি|ঘুম/i.test(q);
  const githubWord = /\b(github|git\s*hub|repo|repos|repository|repositories|commit|commits|pushed|stars|open.?source activity|latest code|recent work|recently built|working on lately|github posts?)\b|গিটহাব|গিটহাবে|রিপো|কমিট/i.test(q);
  const blog = /\b(blog|article|articles|rss)\b|ব্লগ/i.test(q) || (/\b(latest|recent)\s+post/i.test(q) && !/linkedin|facebook/i.test(q));
  const science = /\b(co2|carbon dioxide|mauna loa|noaa|1bna|rcsb|pdb|live science)\b/i.test(q);
  const asksLiveSite = /\b(live|right now|currently|check|inspect|status|online|open|url|page|latest|recent|update|commits?)\b|লাইভ|এখন|আপডেট|কমিট/i.test(q);
  const linkedin = /\b(linkedin|linked\s*in)\b|লিংকডইন|লিঙ্কডইন/i.test(q);
  const facebook = /\b(facebook|fb)\b|ফেসবুক/i.test(q);
  const social = linkedin || facebook || /\b(instagram|youtube|social media|social account|social post|social update)\b|সোশ্যাল/i.test(q);
  const current = /\b(latest|recent|newest|today|yesterday|this week|this month|this year|update|updates|post|posts|activity|posted|published|shared|news|what(?:'s| is) new|current|now|live|last)\b|নতুন|সাম্প্রতিক|আজ|এখন|আপডেট|পোস্ট|খবর|লাইভ|সর্বশেষ/i.test(q);

  const matchedRepos = FEATURED_REPOS.filter(item => item.match.test(q));
  const githubRepos = (githubWord || asksLiveSite) ? matchedRepos.slice(0, 2) : [];
  const github = githubWord && (current || /\brepos?|projects?|commits?|pushed|stars|followers|activity|posts?|work\b|গিটহাব|রিপো|প্রজেক্ট|কমিট|পোস্ট/i.test(q));

  const urlContextUrls = asksLiveSite
    ? PROJECT_URL_ALLOWLIST.filter(item => item.match.test(q)).slice(0, 2)
    : [];

  return {
    dhakaTime,
    github,
    githubRepos,
    blog,
    science,
    linkedin,
    facebook,
    urlContextUrls,
    webSearch: (linkedin && (current || /\b(post|posts|profile|feed|activity|update)\b|পোস্ট|আপডেট|প্রোফাইল/i.test(q)))
      || (facebook && (current || /\b(post|posts|profile|feed|activity|update)\b|পোস্ট|আপডেট|প্রোফাইল/i.test(q)))
      || (social && current)
      || (/\b(news|weather|today|latest)\b/i.test(q) && /\b(dhaka|bangladesh|gemini|nasa)\b/i.test(q))
  };
}

function getDhakaTimeInfo(now = new Date()) {
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).format(now);
  const date = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  }).format(now);
  const hour = parseInt(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka', hour: 'numeric', hourCycle: 'h23'
  }).format(now), 10);
  const availability = (hour >= 9 && hour < 21)
    ? 'Currently within typical working hours in Dhaka (09:00–21:00 UTC+6); expect a reply today.'
    : (hour >= 21 ? 'It is evening in Dhaka; expect a reply tomorrow.' : 'It is night in Dhaka; expect a reply in the morning.');
  return { time, date, hour, zone: 'UTC+6 (Asia/Dhaka)', availability };
}

function githubHeaders() {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'razib-portfolio-qubiq' };
  const token = String(process.env.GITHUB_TOKEN || '').trim();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function summarizeGithubEvent(ev) {
  const repo = String(ev?.repo?.name || '').replace(`${GITHUB_USER}/`, '');
  const date = typeof ev?.created_at === 'string' ? ev.created_at.slice(0, 10) : '';
  if (ev?.type === 'PushEvent') {
    const msg = ev.payload?.commits?.[0]?.message?.split('\n')[0]?.trim();
    return `${date}: pushed to ${repo}${msg ? ` — "${msg.slice(0, 90)}"` : ''}`;
  }
  if (ev?.type === 'CreateEvent') return `${date}: created ${ev.payload?.ref_type || 'item'} in ${repo}`;
  if (ev?.type === 'PullRequestEvent') return `${date}: ${ev.payload?.action || 'updated'} PR in ${repo}`;
  if (ev?.type === 'ReleaseEvent') return `${date}: released ${ev.payload?.release?.tag_name || 'version'} in ${repo}`;
  return repo ? `${date}: ${String(ev?.type || 'activity').replace(/Event$/, '')} on ${repo}` : '';
}

async function fetchRepoCommitsAtom(slug, fetchImpl = fetch) {
  const cached = repoCommitsCache.get(slug);
  if (cached && Date.now() - cached.at < GITHUB_CACHE_MS) return cached.commits;
  try {
    const res = await fetchImpl(`https://github.com/${GITHUB_USER}/${encodeURIComponent(slug)}/commits.atom`, {
      headers: { Accept: 'application/atom+xml, application/xml, text/xml', 'User-Agent': 'razib-portfolio-qubiq' },
      signal: AbortSignal.timeout(4000)
    });
    if (!res.ok) return [];
    const commits = parseAtomEntries((await res.text()).slice(0, 200_000), 4);
    repoCommitsCache.set(slug, { at: Date.now(), commits });
    return commits;
  } catch {
    return cached?.commits || [];
  }
}

async function fetchGithubAtomFallback(fetchImpl = fetch) {
  try {
    const res = await fetchImpl(`https://github.com/${GITHUB_USER}.atom`, {
      headers: { Accept: 'application/atom+xml, application/xml, text/xml', 'User-Agent': 'razib-portfolio-qubiq' },
      signal: AbortSignal.timeout(4500)
    });
    if (!res.ok) return { available: false, error: `GitHub Atom HTTP ${res.status}` };
    const entries = parseAtomEntries((await res.text()).slice(0, 300_000), 12);
    if (!entries.length) return { available: false, error: 'GitHub Atom feed empty' };
    const activeRepos = [];
    for (const entry of entries) {
      const m = entry.url.match(new RegExp(`github\\.com/${GITHUB_USER}/([^/?#]+)`, 'i'));
      if (m && !activeRepos.includes(m[1])) activeRepos.push(m[1]);
    }
    return {
      available: true,
      mode: 'atom',
      activity: entries.slice(0, 8),
      activeRepos: activeRepos.slice(0, 5),
      profile: { url: `https://github.com/${GITHUB_USER}` }
    };
  } catch (error) {
    return { available: false, error: error?.message || 'GitHub Atom unavailable' };
  }
}

async function fetchGithubLive(fetchImpl = fetch) {
  if (githubCache && Date.now() - githubCache.at < GITHUB_CACHE_MS) return githubCache.data;
  try {
    const headers = githubHeaders();
    const [uRes, rRes, eRes] = await Promise.all([
      fetchImpl(`https://api.github.com/users/${GITHUB_USER}`, { headers, signal: AbortSignal.timeout(4000) }),
      fetchImpl(`https://api.github.com/users/${GITHUB_USER}/repos?sort=pushed&per_page=8`, { headers, signal: AbortSignal.timeout(4000) }),
      fetchImpl(`https://api.github.com/users/${GITHUB_USER}/events/public?per_page=10`, { headers, signal: AbortSignal.timeout(4000) }).catch(() => null)
    ]);
    if (uRes.ok && rRes.ok) {
      const user = await uRes.json();
      const reposRaw = await rRes.json();
      const eventsRaw = eRes && eRes.ok ? await eRes.json().catch(() => []) : [];
      const repos = (Array.isArray(reposRaw) ? reposRaw : []).slice(0, 8).map(repo => ({
        name: repo.name,
        description: repo.description || '',
        language: repo.language || null,
        stars: Number(repo.stargazers_count || 0),
        forks: Number(repo.forks_count || 0),
        pushedAt: typeof repo.pushed_at === 'string' ? repo.pushed_at.slice(0, 10) : '',
        url: repo.html_url,
        homepage: repo.homepage || ''
      }));
      const events = (Array.isArray(eventsRaw) ? eventsRaw : []).map(summarizeGithubEvent).filter(Boolean).slice(0, 6);
      const data = {
        available: true,
        mode: 'rest',
        profile: {
          publicRepos: Number(user.public_repos || repos.length),
          followers: Number(user.followers || 0),
          url: `https://github.com/${GITHUB_USER}`
        },
        repos,
        events
      };
      githubCache = { at: Date.now(), data };
      return data;
    }
    // REST API hit rate limit (e.g. anonymous 403/429) — fall back to rate-limit-free public Atom feed.
    const atom = await fetchGithubAtomFallback(fetchImpl);
    if (atom.available) {
      githubCache = { at: Date.now(), data: atom };
      return atom;
    }
    return { available: false, error: `GitHub HTTP ${!uRes.ok ? uRes.status : rRes.status}` };
  } catch (error) {
    const atom = await fetchGithubAtomFallback(fetchImpl);
    if (atom.available) {
      githubCache = { at: Date.now(), data: atom };
      return atom;
    }
    if (githubCache) return { ...githubCache.data, stale: true };
    return { available: false, error: error?.message || 'GitHub unavailable' };
  }
}

async function fetchConfiguredFeed(envName, label, fetchImpl = fetch) {
  const raw = String(process.env[envName] || '').trim();
  if (!raw) return { configured: false, label, posts: [] };
  let parsedUrl;
  try {
    parsedUrl = new URL(raw);
    if (!/^https?:$/.test(parsedUrl.protocol)) return { configured: false, label, posts: [] };
  } catch {
    return { configured: false, label, posts: [] };
  }
  const cacheKey = `${envName}:${parsedUrl.href}`;
  const cached = socialFeedCache.get(cacheKey);
  if (cached && Date.now() - cached.at < SOCIAL_CACHE_MS) return cached.data;
  try {
    const r = await fetchImpl(parsedUrl.href, {
      headers: { Accept: 'application/json, application/rss+xml, application/atom+xml, application/xml, text/xml' },
      signal: AbortSignal.timeout(4500)
    });
    if (!r.ok) return { configured: true, available: false, label, posts: [] };
    const bodyText = (await r.text()).slice(0, 1_500_000);
    let posts = [];
    if (/^\s*[\[{]/.test(bodyText)) {
      const json = JSON.parse(bodyText);
      const list = Array.isArray(json) ? json : (Array.isArray(json?.posts) ? json.posts : (Array.isArray(json?.items) ? json.items : []));
      posts = list.slice(0, 6).map(item => ({
        title: String(item?.title || item?.text || '').replace(/\s+/g, ' ').trim().slice(0, 180),
        url: typeof item?.url === 'string' && /^https?:\/\//.test(item.url) ? item.url : '',
        date: String(item?.date || item?.publishedAt || '').slice(0, 20),
        excerpt: String(item?.excerpt || item?.summary || '').replace(/\s+/g, ' ').trim().slice(0, 180)
      })).filter(p => p.title);
    } else {
      posts = parseFeed(bodyText);
    }
    const data = { configured: true, available: true, label, posts };
    socialFeedCache.set(cacheKey, { at: Date.now(), data });
    return data;
  } catch {
    if (cached) return { ...cached.data, stale: true };
    return { configured: true, available: false, label, posts: [] };
  }
}

async function fetchBlogLive(fetchImpl = fetch) {
  return fetchConfiguredFeed('BLOG_FEED_URL', 'Blog', fetchImpl);
}

async function gatherLiveContext(intents, { fetchImpl = fetch, now = new Date() } = {}) {
  const blocks = [];
  const liveSources = [];
  const citations = [];
  const tasks = [];

  if (intents.dhakaTime) {
    const info = getDhakaTimeInfo(now);
    blocks.push(`[Live · Dhaka Time]\nCurrent local time in Dhaka: ${info.time}, ${info.date} (${info.zone}). ${info.availability}`);
    liveSources.push('dhaka-time');
  }

  if (intents.github || intents.githubRepos?.length) {
    tasks.push((async () => {
      const requestedSlugs = (intents.githubRepos || []).map(r => r.slug);
      const [data, ...explicitCommits] = await Promise.all([
        intents.github ? fetchGithubLive(fetchImpl) : Promise.resolve(null),
        ...requestedSlugs.map(slug => fetchRepoCommitsAtom(slug, fetchImpl))
      ]);

      if (data?.available && data.mode === 'rest') {
        const lines = data.repos.map(r => `- ${r.name}${r.language ? ` (${r.language})` : ''}: last pushed ${r.pushedAt}, ${r.stars}★${r.forks ? `, ${r.forks} forks` : ''}${r.description ? ` — ${r.description.slice(0, 120)}` : ''}${r.homepage ? ` [${r.homepage}]` : ''}`);
        const eventSection = data.events?.length ? `\nRecent public activity:\n${data.events.map(e => `- ${e}`).join('\n')}` : '';
        blocks.push(`[Live · GitHub API github.com/${GITHUB_USER}]\nPublic repos: ${data.profile.publicRepos} · Followers: ${data.profile.followers}${data.stale ? ' (cached copy)' : ''}\nRecently pushed repos:\n${lines.join('\n')}${eventSection}`);
        liveSources.push('github');
        citations.push({ label: 'GitHub · Live', href: `https://github.com/${GITHUB_USER}`, kind: 'live' });
      } else if (data?.available && data.mode === 'atom') {
        // Also fetch commits for the top 2 active repos so Qubiq can quote exact commit messages.
        const extraSlugs = data.activeRepos.filter(slug => !requestedSlugs.includes(slug)).slice(0, 2);
        const extraCommits = await Promise.all(extraSlugs.map(slug => fetchRepoCommitsAtom(slug, fetchImpl)));
        const activityLines = data.activity.map(e => `- ${e.date}: ${e.title}${e.url ? ` (${e.url})` : ''}`);
        const commitLines = extraSlugs.flatMap((slug, i) => extraCommits[i].slice(0, 2).map(c => `- ${slug} (${c.date}): ${c.title}`));
        blocks.push(`[Live · GitHub Public Feed github.com/${GITHUB_USER}]\nRecent pushes & events:\n${activityLines.join('\n')}${commitLines.length ? `\nLatest commits:\n${commitLines.join('\n')}` : ''}`);
        liveSources.push('github');
        citations.push({ label: 'GitHub · Live', href: `https://github.com/${GITHUB_USER}`, kind: 'live' });
      } else if (intents.github && data) {
        blocks.push(`[Live · GitHub]\nLive GitHub data could not be fetched right now (${data.error}). Do not guess recent commit counts or stars; point the visitor to https://github.com/${GITHUB_USER}.`);
      }

      requestedSlugs.forEach((slug, i) => {
        const commits = explicitCommits[i] || [];
        if (commits.length) {
          blocks.push(`[Live · GitHub Commits for ${slug}]\n${commits.map(c => `- ${c.date}: ${c.title}`).join('\n')}`);
          if (!liveSources.includes('github')) liveSources.push('github');
          citations.push({ label: `${slug} · GitHub`, href: `https://github.com/${GITHUB_USER}/${slug}`, kind: 'live' });
        }
      });
    })());
  }

  if (intents.linkedin) {
    tasks.push(fetchConfiguredFeed('LINKEDIN_FEED_URL', 'LinkedIn', fetchImpl).then(data => {
      if (data.configured && data.available && data.posts.length) {
        blocks.push(`[Live · LinkedIn Feed]\n${data.posts.slice(0, 5).map(p => `- ${p.title}${p.date ? ` (${p.date})` : ''}${p.excerpt ? ` — ${p.excerpt}` : ''}${p.url ? ` [${p.url}]` : ''}`).join('\n')}`);
        liveSources.push('linkedin');
        citations.push({ label: 'LinkedIn · Live', href: data.posts[0]?.url || 'https://www.linkedin.com/in/razibr246', kind: 'live' });
      } else {
        blocks.push('[Live · LinkedIn]\nNo direct LinkedIn feed is connected. Rely only on verified public search results/citations for https://www.linkedin.com/in/razibr246; never invent posts or private updates, and never mention internal configuration or scraping.');
      }
    }));
  }

  if (intents.facebook) {
    const fbProfile = String(process.env.FACEBOOK_PROFILE_URL || '').trim();
    tasks.push(fetchConfiguredFeed('FACEBOOK_FEED_URL', 'Facebook', fetchImpl).then(data => {
      if (data.configured && data.available && data.posts.length) {
        blocks.push(`[Live · Facebook Feed]\n${data.posts.slice(0, 5).map(p => `- ${p.title}${p.date ? ` (${p.date})` : ''}${p.excerpt ? ` — ${p.excerpt}` : ''}${p.url ? ` [${p.url}]` : ''}`).join('\n')}`);
        liveSources.push('facebook');
        citations.push({ label: 'Facebook · Live', href: data.posts[0]?.url || fbProfile || 'https://www.facebook.com/share/p/1L965f3g6s/', kind: 'live' });
      } else {
        blocks.push(`[Live · Facebook]\nNo direct Facebook feed is connected. Public achievement post on file: https://www.facebook.com/share/p/1L965f3g6s/${fbProfile ? ` and profile ${fbProfile}` : ''}. Rely only on verified public search results; never invent private or unindexed posts, and never mention internal configuration or scraping.`);
      }
    }));
  }

  if (intents.blog) {
    tasks.push(fetchBlogLive(fetchImpl).then(data => {
      if (data.configured && data.available && data.posts.length) {
        blocks.push(`[Live · Blog Feed]\n${data.posts.slice(0, 4).map(p => `- ${p.title}${p.date ? ` (${p.date})` : ''}: ${p.url}`).join('\n')}`);
        liveSources.push('blog');
        if (data.posts[0]?.url?.startsWith('https://')) citations.push({ label: 'Blog · Live', href: data.posts[0].url, kind: 'live' });
      } else if (!data.configured) {
        blocks.push('[Live · Blog Feed]\nNo external blog feed is currently connected; stories and poems are listed directly in Beyond the Code.');
      }
    }));
  }

  if (intents.science) {
    tasks.push(fetchScienceTelemetry(fetchImpl).then(data => {
      const lines = [];
      if (data.earth?.available) {
        lines.push(`Mauna Loa CO₂: ${data.earth.co2Ppm} ppm (${data.earth.year}-${String(data.earth.month).padStart(2, '0')}, Δforcing +${data.earth.deltaForcingWm2} W/m², source: NOAA GML).`);
        citations.push({ label: 'NOAA CO₂ · Live', href: data.earth.sourceUrl, kind: 'live' });
      }
      if (data.dna?.available) {
        lines.push(`RCSB PDB 1BNA B-DNA: ${data.dna.resolutionA ?? '—'} Å (${data.dna.method}, ${data.dna.year}, sequence ${data.dna.sequence}).`);
        citations.push({ label: 'RCSB 1BNA · Live', href: data.dna.sourceUrl, kind: 'live' });
      }
      if (lines.length) {
        blocks.push(`[Live · Science Universe Telemetry]\n${lines.join('\n')}`);
        liveSources.push('science');
      }
    }));
  }

  if (tasks.length) await Promise.allSettled(tasks);
  if (intents.urlContextUrls?.length) {
    liveSources.push('url_context');
    intents.urlContextUrls.forEach(item => citations.push({ label: `${item.label} · Live`, href: item.url, kind: 'live' }));
  }
  return { text: blocks.join('\n\n'), liveSources, citations };
}

module.exports = {
  detectLiveIntents,
  getDhakaTimeInfo,
  parseAtomEntries,
  fetchGithubLive,
  fetchGithubAtomFallback,
  fetchRepoCommitsAtom,
  fetchConfiguredFeed,
  fetchBlogLive,
  gatherLiveContext,
  FEATURED_REPOS,
  PROJECT_URL_ALLOWLIST,
  _resetCaches: () => { githubCache = null; repoCommitsCache.clear(); socialFeedCache.clear(); }
};

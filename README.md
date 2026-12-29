# Razib Miah — Portfolio

A portfolio site: a main page plus a details page for each featured achievement. Plain HTML, CSS and JavaScript, with no build step and no frameworks. 
 
## What's inside
 
```
razib-portfolio/
├── index.html                    the main page
├── achievements/                 one page per featured achievement
│   ├── aignite-buildathon.html
│   ├── legal-tech-hackathon.html
│   └── agent-x-ai-prompting.html
├── creations/                    one page per Creative lab piece
│   ├── heartbeat.html            the particle heart
│   ├── science.html              The Infinite Science Universe (eleven worlds)
│   ├── atomverse.html            ATOMVERSE (118 elements, GLSL orbitals, video studio)
│   └── phenomena.html            PHENOMENA: The Living Atlas (64 landmarks in 3D, and the film)
├── data/
│   ├── life.json                 stories, poems, books, photos and blog posts for "Beyond the Code"
│   ├── knowledge-embeddings.json precomputed 768-dim gemini-embedding-2 vectors for Qubiq Hybrid RAG
│   ├── elements-118.json         verified 118-element scientific dataset for ATOMVERSE
│   └── atlas.json                the 64 districts (written by tools/atlas/data.py)
├── css/style.css                 all styles for every page (colors are at the top)
├── js/
│   ├── shared.js                 every page: theme, "R" cursor, photo viewer, page transitions
│   ├── motion-system.js          every page: the shared animation engine (GSAP, Motion, Lottie)
│   ├── main.js                   main page only: menu, animations, chat, form, clock, Beyond the Code
│   ├── intro.js                  main page only: the opening animation
│   ├── atlas/                    the Living Atlas
│   │   ├── phenomena.js          map, landmarks, build-up effect, times of day
│   │   ├── life.js               its living things: grass, wind, falling leaves, water lilies, birds
│   │   └── sound.js              its sounds, made with Web Audio: wind, water, birds, crickets
│   ├── atomverse/                ATOMVERSE
│   │   ├── orbitals.js           exact hydrogenic quantum orbital math
│   │   ├── engine.js             Three.js + GLSL Fresnel atomic renderer & compositor
│   │   └── ui.js                 periodic table, Orbital Lab, video studio & grounded AI
│   └── creations/                the smaller Creative lab pieces
│       ├── heart.js              the Heartbeat page's particle heart
│       ├── science.js            the Science Universe's opening and eleven simulations
│       └── universe-3d.js        its Earth, DNA and powers-of-ten scenes in 3D
├── api/                          Vercel Functions (each file here is a public endpoint)
│   ├── assistant.js              Qubiq, the AI assistant (answers, voice, retrieval)
│   ├── live-token.js, voices.js  live transcription token and the British voice list
│   ├── blog.js                   latest posts from your blog's RSS feed (BLOG_FEED_URL)
│   └── science-live.js           live CO₂ and DNA data for the Science Universe
├── lib/                          shared server code the functions require (not endpoints)
│   ├── portfolio-knowledge.js    the 31 single-topic facts Qubiq may use (keep in step with the page)
│   ├── hybrid-rag.js             BM25 + gemini-embedding-2 cosine + Reciprocal Rank Fusion retriever
│   ├── live-info.js              Dhaka clock, GitHub REST/Atom, LinkedIn/Facebook feeds, blog & science live context
│   └── gemini-provider.js        shared Gemini client with key rotation, hedging, Search quota isolation & embed()
├── test/                         API tests, run with npm test (kept out of the deploy)
├── tools/atlas/                  Blender scripts that make the Living Atlas models, pictures and film (kept out of the deploy)
├── rust/bloch/                   Rust source for the Quantum ML card's turning sphere (see below)
├── scripts/
│   ├── sync-vendor.js            copies the animation and 3D libraries into assets/vendor/ (runs on npm install)
│   └── build-embeddings.js       regenerates data/knowledge-embeddings.json via gemini-embedding-2
└── assets/
    ├── favicon.svg               browser tab icon
    ├── atlas/                    Living Atlas models (.glb), shared surface textures, skies and film
    ├── images/                   every photo, in .webp; size suffixes: -2x (retina), -800/-720/-480 (phones), -sm (thumbnails)
    │   ├── profile/              portrait.webp (dark theme), portrait-light.webp (light theme), avatar.webp (chat)
    │   ├── projects/             dlas, fieldshift, kormopath, shasthogrid, proofa11y, diu-cyber-guard, agros screenshots
    │   ├── achievements/
    │   │   ├── aignite/          YUNet AIgnite Buildathon photos
    │   │   ├── legal-tech/       Legal-Tech Hackathon photos
    │   │   └── agent-x/          Agent X photos
    │   ├── creations/            Creative lab card pictures and clips, and atlas/ with the 64 district pictures
    │   └── logos/                diu, daffodil-ai-club, arvr-lab
    ├── vendor/                   library files the pages load (GSAP, Motion, Lottie, Three.js); don't edit by hand
    ├── tech/*.svg                tool logos in the Skills strip (from Devicon and Simple Icons)
    └── wasm/bloch.wasm           the Rust sphere, compiled to WebAssembly
```

## Open it on your computer

Double-click `index.html`. Fonts load from Google Fonts, so you need an internet connection for them.

For a local server instead, run one of these inside the folder:

```
npx serve .
python -m http.server 8000
```

## Put it online

- **Vercel:** run `npx vercel` in this folder, or drag the folder into vercel.com → Add New → Project.
- **Netlify:** drag the folder onto app.netlify.com/drop.
- **GitHub Pages:** push the folder to a repo, then Settings → Pages → deploy from the main branch.

### Portfolio assistant

The movable voice orb calls the same-origin `/api/assistant` Vercel Function. Portfolio answers use **Hybrid RAG** (`lib/hybrid-rag.js`: Unicode-aware BM25 fused with 768-dim `gemini-embedding-2` vectors in `data/knowledge-embeddings.json` via Reciprocal Rank Fusion, with instant BM25 fallback) over the 31 chunks in `lib/portfolio-knowledge.js`. After editing `lib/portfolio-knowledge.js`, run `node scripts/build-embeddings.js` (with a Gemini key in `.env.local`) to refresh the committed vectors.

For live questions, `lib/live-info.js` pulls:
- **Dhaka time & availability** (`Asia/Dhaka`, UTC+6).
- **GitHub (`razibr246`)**: REST API (uses optional `GITHUB_TOKEN` to avoid anonymous rate limits) with automatic fallback to the rate-limit-free public Atom feed (`github.com/razibr246.atom`) and per-repo commit feeds (`<repo>/commits.atom`).
- **LinkedIn & Facebook**: Gemini Google Search grounding against the exact verified public URLs (`linkedin.com/in/razibr246`, `facebook.com/share/p/1L965f3g6s/`, plus optional `FACEBOOK_PROFILE_URL`), and optional owner-connected RSS/Atom/JSON feeds (`LINKEDIN_FEED_URL`, `FACEBOOK_FEED_URL`). Private or unindexed posts are never scraped or fabricated.
- **Live project sites (`url_context`)**: strictly allowlisted Razib-owned URLs (`proofa11y.vercel.app`, `diu-cyber-guard.vercel.app`, `agroscongress.vercel.app`, etc.), plus **Blog RSS** (`BLOG_FEED_URL`) and **NOAA CO₂ / RCSB 1BNA** telemetry.

The chat does not store Gemini conversation history. Narration mode accepts scripts up to 20,000 characters, breaks them at sentence boundaries, and plays the chunks in sequence without changing the submitted wording.

#### Provider compatibility matrix

| Provider / capability | State | Configuration and limits |
| --- | --- | --- |
| Gemini Interactions v1 (portfolio answers, `url_context` and grounded public search) | Working; `gemini-helium` default with `gemini-3.5-flash-lite` fast fallback checked live in December 2026 | Uses `/v1/interactions` (`Api-Revision: 2026-05-20`) and `gemini-embedding-2` (768-dim) for Hybrid RAG. All keys share the work in turn; exhausted Search quotas cool down independently (`key:i|search`) so normal chat stays fast. |
| Social activity lookup | Public indexed results or optional RSS/JSON feeds | GitHub works live directly via REST API and Atom feeds (`github.com/razibr246.atom` + `<repo>/commits.atom`). LinkedIn and Facebook restrict unauthenticated feed scraping, so Qubiq uses verified Google Search grounding (or optional `LINKEDIN_FEED_URL` / `FACEBOOK_FEED_URL`). |
| Gemini Live transcription | Working; checked live in December 2026 in English and Bangla | Uses a server-minted, single-use, short-lived token for direct browser streaming with `gemini-transcribe-live-1`; browser speech recognition remains the fallback. |
| Gemini text-to-speech | Working; short replies checked live in December 2026 | Short spoken replies use Gemini 3.8 Flash-Lite TTS for lower latency; full narration uses Gemini 3.8 Flash TTS. Bangla text is read in Bangla. `api/voices.js` lists the UK voices from Gemini’s Voice Library, but the widget has no voice picker yet and uses `GEMINI_TTS_VOICE` (default Kore). Style prompts alone do not guarantee a regional accent. It may incur additional usage charges. |
| Browser speech synthesis | Local fallback | Selects an installed `en-GB` voice when available. Accent and voice quality depend on the visitor’s operating system and browser. |
| Other hosted LLM, STT, or TTS providers | Not configured | The exposed values were all identified as Gemini by the owner. No second provider is configured, so Gemini key rotation is best-effort resilience within one provider, not cross-provider failover. |

Configure fresh Gemini credentials in Vercel → Project Settings → Environment Variables, then redeploy. Set `GEMINI_API_KEYS` to a comma- or newline-separated list of rotated keys (or keep a single key in `GEMINI_API_KEY`). Extra keys can also be added one at a time as `GEMINI_API_KEY_2`, `GEMINI_API_KEY_3` and so on; all of them are used together. Keys from the same Google project share one quota, so use keys from different projects. `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS`, `GEMINI_TTS_MODEL`, `GEMINI_TTS_FAST_MODEL` and `GEMINI_TTS_VOICE` can override the defaults. For local API work, add keys to the ignored `.env.local` file and run `npx vercel dev`. Never put credentials in HTML, JavaScript, commits, or chat. Exposed keys should be revoked and replaced. No remaining quota/credit balance is inferred; status reflects only observed requests, latency, and failures. When Gemini is configured and healthy, the setup warning is hidden; missing configuration or observed failures are shown. Without a server key, the widget falls back to built-in portfolio answers.

## Things to update before you share it

All of these are in `index.html`:

1. **Social links:** already set to LinkedIn (`linkedin.com/in/razibr246`), GitHub (`github.com/razibr246`) and Messenger (`m.me/razibr246`).
2. **Projects:** the eight featured cards link to the DLAS, FieldShift 360, KormoPath, Kotha, ShasthoGrid, ProofA11y, DIU Cyber-Guard and Agros repositories. The KormoPath card uses a screenshot of its live homepage and describes the 12-tool platform. The “Show More Projects” row contains seven clearly labeled portfolio concepts (`09`–`15`) with illustrative data and no external links. Update project details and links in `index.html` when the projects change.
3. **Achievements and experience:** all real now (Legal-Tech Hackathon, Agent X, your learning journey and clubs).
4. **Numbers:** the About stats come from your real wins (2 national prizes, Top 10 of 194 teams, 30th in Agent X). Update them when you win more.
5. **Photo:** replace `assets/images/profile/portrait-light.webp` (light theme) and `assets/images/profile/portrait.webp` (dark theme) with any square photo. Keep the same file names, and make a 480px copy of each for phones, e.g. `cwebp -q 84 -resize 480 0 portrait-light.webp -o portrait-light-480.webp`.

## Add another featured achievement

1. Copy `achievements/agent-x-ai-prompting.html` and rename it.
2. Change its title, text, key facts and photos. Each photo in the gallery is a button with
   `data-full` (big photo) and `data-cap` (caption). To put a link in a caption, add
   `data-cap-link="https://…"` and `data-cap-link-text="the words to link"`.
3. In `index.html`, copy one of the two big achievement cards (`ach-feature`) and point its
   "Details & Gallery" button at your new page.

## Make the contact form send email

Without setup, the form shows the visitor's message ready to copy or open in their email app.
To receive messages in your inbox:

1. Create a free form at formspree.io (or another form service) and copy its endpoint URL.
2. In `index.html`, find `<form class="form" id="contactForm"` and set
   `data-endpoint="https://formspree.io/f/your-id"`.

## Add stories, poems, books and photos (Beyond the Code)

Everything in the "Things I love" cards comes from `data/life.json`. Add an entry and it appears on the site (newest first). Each list starts empty:

```json
{
  "stories": [{ "title": "The last bus to Mirpur", "date": "2026-11-20", "excerpt": "Two lines that pull a reader in.", "url": "https://your-blog/the-last-bus" }],
  "poems":   [{ "title": "Monsoon", "date": "2026-10-02", "lines": ["first line", "second line"], "url": "" }],
  "books":   [{ "title": "Book title", "author": "Author name", "status": "Reading", "note": "Why it stays with me." }],
  "photos":  [{ "src": "assets/photo-example.webp", "thumb": "assets/photo-example-sm.webp", "alt": "What the photo shows", "caption": "Where and when" }],
  "blog":    [{ "title": "A post", "date": "2026-11-01", "excerpt": "One sentence.", "url": "https://your-blog/a-post" }]
}
```

(Those entries are only examples of the fields; the real file starts empty.) `url` is optional; every item gets a share button, which uses the phone's share sheet or copies the link. For books, use `"Reading"` or `"Read"` as the status.

**Blog posts, automatically:** in Vercel → Project Settings → Environment Variables, set `BLOG_FEED_URL` to your blog's RSS or Atom feed (for example a Medium, Substack, Blogger or WordPress feed address) and redeploy. New posts then appear in the Blog card by themselves (refreshed about every 30 minutes) with an "Auto-synced" badge.

## Add a piece to the Creative lab

Each experiment gets a card in the "Beyond the Code" section and a page of its own:

1. Copy `creations/heartbeat.html` to `creations/your-piece.html`, and change its title, text and the code it runs.
2. Save a preview picture of it as `assets/images/creations/your-piece.webp` (1440 × 900) plus a 720px copy `your-piece-720.webp`.
3. In `index.html`, copy the Heartbeat card (`<a class="bx-work" ...>`), point its `href` and images at the new files, and add it to the grid.

## Rebuild the Living Atlas

The landmarks in `creations/phenomena.html` are written as Python and built by Blender 5 (`brew install --cask blender`). To change one, edit its function in `tools/atlas/sites.py`, then:

```sh
blender -b --factory-startup -P tools/atlas/build.py -- dinajpur --glb   # one district, or "all"
python3 tools/atlas/data.py                                             # names, notes and scene settings
python3 tools/atlas/page.py                                             # the district cards on the page
```

After rebuilding, raise `V` near the top of `js/atlas/phenomena.js` (and the `life.js?v=` and `sound.js?v=` imports above it) so browsers fetch the new files. `tools/atlas/film.py` makes the district pictures and film shots, and `tools/atlas/film_cut.py` edits the film (it takes a couple of hours to render). Both need the three CC0 skies named in `film.py`, from [Poly Haven](https://polyhaven.com), in the folder given by `SKIES`. The map comes from open satellite data: `tools/atlas/map_data.py WORK` downloads it, `tools/atlas/map_bake.py WORK` turns it into `assets/atlas/map/` and the files the film needs, and `film_map.py` finds those through `MAP=WORK`. Keep WORK somewhere permanent, not in `/tmp`, which a restart empties; `film_cut.py render WORK` picks up where it stopped. `film_cut.py cards WORK` takes the district pictures again.

## Change the colors

Open `css/style.css`. The colors are the `--` variables at the top: the first block is dark mode, and the next two are light mode.

## The Rust part

The Quantum ML card's wireframe sphere is computed by a small Rust module in `rust/bloch`, compiled to
WebAssembly at `assets/wasm/bloch.wasm`. The page fetches it the first time the card comes near and reads the
sphere's edges straight from its memory every frame. If it can't load (an older browser, or `index.html` opened
straight from disk), the same math runs in JavaScript, so the card always works.

The compiled file is committed, so the site still has no build step. After changing `rust/bloch/src/lib.rs`,
rebuild it (needs [Rust](https://rustup.rs) with the `wasm32-unknown-unknown` target):

```
cd rust/bloch
cargo test
cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/bloch.wasm ../../assets/wasm/
```

`.vercelignore` keeps the Rust source out of the deployed site; only the compiled file is served.


# GEMINI.md

Project guide and architectural reference for Gemini working in `razib-portfolio`.

## Overview

Personal portfolio for Razib Miah hosted on Vercel (`https://razib-miah.vercel.app/`). The frontend uses static HTML, CSS, and vanilla JavaScript with no framework or bundler; browser bundles for **GSAP + ScrollTrigger + Flip** (`gsap`), **Motion** (`motion`), **Lottie Light SVG** (`lottie-web`), and **Three.js** (`three`, ES module used by `js/creations/universe-3d.js`, `js/atomverse/engine.js`, and, with addons, `js/atlas/phenomena.js`) are installed via `package.json` and synced into `assets/vendor/` by `scripts/sync-vendor.js` (`npm run sync-vendor`, also run automatically as `postinstall` on `npm install`) so static deployments work zero-build. (`package.json` intentionally omits `"type": "module"` to keep `api/` CommonJS.)

Two companion pieces sit alongside the static frontend:
- **`api/`** (public endpoints only), **`lib/`** (shared server modules), and **`test/`** (Node test suite): Vercel serverless functions in CommonJS (`require` / `module.exports`) using only Node built-ins and native `fetch`. They power **Qubiq** (the Gemini-backed portfolio assistant, live transcription tokens, and British English TTS), blog RSS/Atom syncing (`api/blog.js`), and live open-science telemetry (`api/science-live.js`).
- **`rust/bloch/`**: A small Rust crate compiled to WebAssembly (`assets/wasm/bloch.wasm`) for the turning geodesic Bloch sphere on the Quantum ML skills card. The compiled `.wasm` is committed so deployments remain static, while `.vercelignore` excludes `rust/`, `tools/`, `artifacts/`, and `test/`.

## Commands

```sh
# Local static preview (avoid opening via file:// — fetch() of bloch.wasm and skill SVGs fails silently from disk)
npx serve .
python -m http.server 8000

# Full local dev including /api serverless functions (reads git-ignored .env.local)
npx vercel dev

# Sync vendored frontend libraries from node_modules to assets/vendor/ (also runs on npm install)
npm run sync-vendor

# Run all API tests (Node built-in test runner; files live in test/)
npm test
node --test test/science-live.test.js
node --test --test-name-pattern "rotates exhausted keys" test/gemini-provider.test.js

# Rust/Wasm Bloch sphere (requires `wasm32-unknown-unknown` target)
cd rust/bloch
cargo test
cargo test projected_points_stay_on_the_disc
cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/bloch.wasm ../../assets/wasm/

# Generate responsive .webp image variants
cwebp -q 84 -resize 480 0 input.webp -o input-480.webp

# Deploy
npx vercel
```

There is no linter, formatter, or frontend test suite.

## Repository Layout

- `index.html`: Single-page main site (`#hero`, `#about`, `#skills`, `#projects`, `#research`, `#achievements`, `#experience`, `#education`, `#beyond`, `#contact`, footer, `#botPanel` Qubiq dialog, and photo lightbox).
- `achievements/`: Standalone detail pages (`aignite-buildathon.html`, `legal-tech-hackathon.html`, `agent-x-ai-prompting.html`) using `<body class="dp">` and `../` relative paths.
- `creations/`: Interactive Creative Lab pages (`heartbeat.html`, `science.html`, `atomverse.html`, `phenomena.html`) sharing the `dp` layout and cross-document view transitions.
- `css/style.css`: Single stylesheet shared by all eight HTML pages. Sections are separated by `/* ---------- section ---------- */` banners with adjacent media queries, `dp-` detail-page rules, liquid-glass styles, view transitions, motion integration rules, and a `device fit` block.
- `js/intro.js`: ~3.5s `3d z²` electron-cloud opening animation (`#intro`), shockwaves, logo/name/role arc flights into the hero, skipped on reduced motion, section links, back/forward, or same-site arrivals.
- `js/motion-system.js`: Loaded on **every** page right after the vendored GSAP/ScrollTrigger/(Flip on `index.html`)/Motion scripts. Exports `window.RMMotion`: GSAP + ScrollTrigger scroll timelines (`hero`, stacked skills, experience beam, kinetic headings, counters, batched card grids), `Flip` modal/disclosure transitions, Motion spring UI controls/modals/nav pill, `gsap.quickTo` delegated card tilt/spotlight, lazy-loaded `lottie_light.min.js` + offscreen-paused Lottie SVG players (`assets/lottie/`), `pagehide`/`pageshow` BFCache teardown/restore, and `prefers-reduced-motion` reactivity.
- `js/shared.js`: Loaded on **every** page as a single IIFE. Handles theme switching (circular View Transition reveal, updating `data-theme`, `meta[name="theme-color"]`, and `favicon.svg` / `favicon-dark.svg`), liquid-glass pointer light and cached-bounds `.is-busy` frosting over media/canvases, magnetic/spring button bindings via `RMMotion`, the custom `"R"` pointer, `pageswap`/`pagereveal` hero-image morphing, detail-page reveals (delegating to `RMMotion.initDetailMotion()`), and the Motion-enhanced `<dialog>` photo lightbox. Must guard against missing DOM elements.
- `js/main.js`: Loaded **only** on `index.html` as a single IIFE. Handles nav/scrollspy, typing effects, word-by-word heading reveals, scroll reveals, skill tickers, draggable project rows, stacked skills cards, Bloch sphere Wasm loader + JS fallback (`blochMesh` / `blochPaths`) and qubit gate sequence, 3D card tilt, degree progress, experience timeline fill, Beyond the Code rendering (`data/life.json` + `/api/blog`), contact form, Dhaka UTC+6 clock, Qubiq UI + offline fallback (`A` / `ROUTES`), and custom smooth scrolling (`glide*`) / section travel (`goTo`).
- `js/creations/heart.js`: Standalone Canvas 2D 3D particle heart for `creations/heartbeat.html` (arc-length curve sampling, ~1/3-resolution bloom buffer, flat typed arrays, spring physics, adaptive particle budget, P-QRS-T ECG strip; runs only while on screen and tab active).
- `js/creations/universe-3d.js`: ES module (`<script type="module">`) loaded on `creations/science.html`, importing `assets/vendor/three.module.js`. Maintains **one** shared `THREE.WebGLRenderer` across the whole page and blits frames onto whichever active 2D stage (`Powers of Ten` intro, `#earth`, `#biology` B-DNA) requires 3D WebGL so browsers never exceed WebGL context limits.
- `js/creations/science.js`: Powers-of-ten intro plus 11 interactive Canvas 2D/3D simulations (`physics`, `chemistry`, `maths`, `geometry`, `biology`, `quantum`, `astronomy`, `cs`, `earth`, `engineering`, `robotics`) managed by a shared `mount()` runner so each world animates only while visible; Earth and DNA worlds query `/api/science-live` and fall back cleanly to calibrated offline values when running statically (e.g. `npx serve`).
- `lib/`: Shared CommonJS server modules required by `api/` (`gemini-provider.js`, `portfolio-knowledge.js`, `hybrid-rag.js`, `live-info.js`). Deployed with the functions.
- `js/atomverse/orbitals.js`: Shared Node+browser hydrogenic quantum math engine (Laguerre, Legendre, real `s/p/d/f` spherical harmonics, radial curves, Monte-Carlo `|ψ|²` cloud sampling, and parametric lobe geometry).
- `js/atomverse/engine.js`: Single Three.js ES module for `creations/atomverse.html` featuring thin-film iridescent Fresnel GLSL shells, softbox reflections, meridian arcs, non-clipping jewel orbital lobes, relativistic `Fl`/`Lv`/`Og` modes, isotropic spherical isotope nucleus packing, real NIST emission line spectrum bar, and HiDPI poster compositor.
- `js/atomverse/ui.js`: Interactive 118-element periodic table + search/filter/compare, Element Dossier, Quantum Orbital Lab (`n, l, m`), timeline Video Studio (`MediaRecorder` export + procedural Web Audio synth + project save), and grounded local science assistant.
- `data/elements-118.json`: Verified 118-element dataset (Pyykkö & Atsumi 2009, Slater 1964, Bondi/Mantina, Clementi–Raimondi, NIST emission lines, all 20 Aufbau exceptions, and `predicted` flags for `Z ≥ 104`).
- `js/atlas/`: `phenomena.js`, `life.js`, and `sound.js` powering `creations/phenomena.html` (**PHENOMENA: The Living Atlas** — 64 Bangladesh district landmarks modelled in Blender 5 via `tools/atlas/`, data in `data/atlas.json`, shared `x_<material>` PBR textures in `assets/atlas/materials.json`, grass/leaves/kash/birds wind layer, Web Audio ambience, sharing cache key `V = 8`).
- `tools/atlas/`: Blender Python build scripts (`sites.py`, `kit.py`, `build.py`, `nature.py`, `data.py`, `page.py`, `map_data.py`, `map_bake.py`, film/score tools) excluded from Vercel deploys via `.vercelignore`.
- `test/`: Node built-in test suite (58 tests across 9 files: `gemini-provider.test.js`, `gemini-failover.test.js`, `blog.test.js`, `assistant-retrieval.test.js`, `hybrid-rag.test.js`, `live-info.test.js`, `science-live.test.js`, `atomverse-science.test.js`, `atlas.test.js`), excluded from Vercel deploys via `.vercelignore`.
- `scripts/`: `sync-vendor.js` (copies vendored browser bundles from `node_modules` into `assets/vendor/`) and `build-embeddings.js` (regenerates `data/knowledge-embeddings.json` from `lib/portfolio-knowledge.js`).
- `data/life.json`: Content arrays (`stories`, `poems`, `books`, `photos`, `blog`) rendered into the "Things I love" cards in `#beyond`.
- `assets/`: `favicon.svg` + `favicon-dark.svg`, `tech/*.svg` (Devicon / Simple Icons), `lottie/*.json` (`check-burst.json`, `loader-dots.json`, `orbital-spark.json`), `vendor/` (7 synced bundles), `wasm/bloch.wasm`, `atlas/` (64 district GLBs, map tiles, textures, film), and `images/` grouped by topic (`achievements/`, `brand/`, `creations/`, `logos/`, `profile/`, `projects/` including `agros-loop.mp4`) in `.webp` with size suffixes (`-2x`, `-800`, `-720`, `-480`, `-sm`, `-av`) plus PNG/SVG brand assets in `brand/`.
- `robots.txt`, `sitemap.xml`, `google15aa6b9cf3c476f4.html`, and `artifacts/` (local Lighthouse/audit outputs excluded from deployment by `.vercelignore`).

## Serverless API (`api/`), Hosting & Environment

`vercel.json` configures function timeouts (`assistant.js`: 45s; `live-token.js`, `voices.js`, `blog.js`, `science-live.js`: 15s), security headers on `/(.*)` (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`), and `Cache-Control` (`/assets/(.*)` cached 7 days `max-age=604800`; `/(css|js|data)/(.*)` cached 1 hour `max-age=3600`).

- `lib/gemini-provider.js`: Shared Gemini Interactions v1 client (`https://generativelanguage.googleapis.com/v1/interactions`, `Api-Revision: 2026-05-20`), supporting unary and SSE streaming calls. Merges `GEMINI_API_KEYS`, `GEMINI_API_KEY` and numbered `GEMINI_API_KEY_2`, `_3` … into one list; every healthy key takes its turn to go first. Refused keys rest 10 minutes and used-up ones 45 seconds, an overloaded model hands over to `GEMINI_FALLBACK_MODELS`, and a slow request gets a second runner (`hedgeMs`). Speech uses the `v1beta` address.
- `api/assistant.js`:
  - `GET` returns provider configuration and observed health stats.
  - `POST` enforces same-origin checks and IP rate limiting (36 requests / 10 min). Supports `chat` (`gemini-helium` default with `gemini-3.5-flash-lite,gemini-4-hydrogen,gemini-3.8-flash` fallbacks, `thinking_level`, structured JSON `{ answer, actions, followUps }` output, and optional SSE streaming when `stream: true`), `speech` (fast TTS via `gemini-3.8-flash-lite-tts`), and `narrate` (`gemini-3.8-flash-tts`), with `MAX_SCRIPT = 2400` per request (client-side `splitNarration` chunks longer scripts at sentence/word boundaries up to 1800 chars per call).
  - Chat answers use **Hybrid RAG** (`lib/hybrid-rag.js`): 33 single-topic chunks in `lib/portfolio-knowledge.js` ranked by Unicode-aware BM25 + precomputed 768-dim `gemini-embedding-2` vectors (`data/knowledge-embeddings.json`) fused with Reciprocal Rank Fusion (automatic BM25 fallback when offline).
  - Live data engine (`lib/live-info.js`) adds real-time Dhaka clock/availability, GitHub public profile, repos & commits (REST API with optional `GITHUB_TOKEN` plus rate-limit-free `github.com/razibr246.atom` and `<repo>/commits.atom` fallback), optional `LINKEDIN_FEED_URL` / `FACEBOOK_FEED_URL` / `BLOG_FEED_URL` RSS/JSON feeds, NOAA CO₂ / RCSB 1BNA science telemetry, allowlisted `url_context` live project checks, and Google Search grounding (with Search quota isolation & graceful retry on `429`).
- `api/live-token.js`: `POST` (12 req / 10 min) mints single-use, 5-minute auth tokens for browser streaming with `models/gemini-transcribe-live-1` (`en-GB` and `bn-BD`, custom portfolio vocabulary).
- `api/voices.js`: `GET` (30 req / 10 min) fetches and caches (10 min) prebuilt `en-GB` / British voices.
- `api/blog.js`: `GET` fetches and parses RSS/Atom from `BLOG_FEED_URL` (30-min in-memory cache + CDN `s-maxage=1800`; returns `{ configured: false, posts: [] }` if unset).
- `api/science-live.js`: `GET` (60 req / 10 min) pulls Mauna Loa CO₂ data from NOAA GML and 1BNA B-DNA structural metadata from RCSB PDB (30-min in-memory cache + CDN `s-maxage=1800`).

**Environment variables** (configure in Vercel Project Settings or `.env.local` for `vercel dev`; never commit or expose in client code):
- `GEMINI_API_KEYS`, `GEMINI_API_KEY`, and numbered `GEMINI_API_KEY_2`, `GEMINI_API_KEY_3` … (all used together)
- Optional overrides: `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS`, `GEMINI_TTS_MODEL`, `GEMINI_TTS_FAST_MODEL`, `GEMINI_TTS_VOICE`
- Optional live/feed & RAG flags: `GITHUB_TOKEN`, `BLOG_FEED_URL`, `LINKEDIN_FEED_URL`, `FACEBOOK_FEED_URL`, `FACEBOOK_PROFILE_URL`, `DISABLE_HYBRID_RAG`

## Key Invariants to Preserve

1. **Theme parity**: Every HTML page (`index.html`, `achievements/*.html`, `creations/*.html`) has an inline `<head>` script setting `data-theme` (`dark` default, overridden by `localStorage` `rm-theme`), `meta[name="theme-color"]` (`#140D09` dark / `#FFF1E2` light), and `link[rel="icon"]` (`favicon-dark.svg` / `favicon.svg`), mirrored in `js/shared.js`. In `css/style.css`, `:root` defines **dark** tokens and **light** tokens are duplicated under `@media (prefers-color-scheme: light){:root:not([data-theme="dark"])}` and `:root[data-theme="light"]` — keep both light blocks identical and always use `--` tokens instead of raw colors.
2. **Cache-busting across all 8 HTML pages**: Because `vercel.json` sets 1-hour caching on `/css/`, `/js/`, and `/data/`, and 7-day caching on `/assets/`, `css/style.css` and every `js/*.js` script tag carry `?v=55`, the favicon links and inline head script carry `?v=14`, and non-`brand/` `assets/images/` URLs carry `?v=2` (replaced covers and Agros picture `?v=3`, `agros-loop.mp4?v=1`, Living Atlas `?v=8`, ATOMVERSE `orbitals.js?v=14` and `engine.js?v=13`). Bump the CSS and JS `?v=N` keys together when changing CSS or JS, the favicon key when changing favicons, and the image/video key when replacing media files in place.
3. **Scroll ownership & motion guards**: When `RMMotion.scrollOwnsChrome` is active, GSAP + ScrollTrigger owns the reading bar, orb parallax, hero depth parallax, sticky stacked skills cards, section reveals, and experience timeline fill (`main.js`'s `frame()` skips overwriting those elements and preserves scrollspy, nav frosting, to-top, and mobile tuck). Keep `glide*` and `goTo` compatible with ScrollTrigger. Gate all motion and Lottie playback on `prefers-reduced-motion` (`ctx.revert()` + static resting state on reduce) and pointer-only effects on `(hover: hover) and (pointer: fine)`, tearing down cleanly on `pagehide` while preserving BFCache when `event.persisted`.
4. **Bloch sphere dual math**: `rust/bloch/src/lib.rs` (`build(n)`, `project(angle, cx, cy, r)`) and `blochMesh` / `blochPaths` in `js/main.js` must stay in sync, along with the qubit state-vector and axis camera projection. Always copy rebuilt `.wasm` to `assets/wasm/bloch.wasm`.
5. **Single WebGL renderer & scientific accuracy in Creative Lab**: Never create extra WebGL contexts alongside the single shared `THREE.WebGLRenderer` in `js/creations/universe-3d.js`, and keep simulations in `js/creations/science.js` faithful to the formulas explained beneath each stage.
6. **Portfolio facts sync**: Whenever projects, skills, achievements, experience, or stats change in `index.html`, update `lib/portfolio-knowledge.js`, add/update retrieval test cases in `test/assistant-retrieval.test.js`, and update the offline fallback answers (`A` / `ROUTES`) in `js/main.js`.
7. **Real vs. concept content**: The nine featured projects (DLAS, FieldShift 360, KormoPath, Kotha, ShasthoGrid, ProofA11y, DIU Cyber-Guard, Agros, ScopeLedger OS), achievements, experience, and About stats are real — never invent details about them. The seven cards behind "Show More Projects" (`#projRow2`) are explicitly labeled portfolio concepts with illustrative data and no external links.
8. **Contact form**: Posts to `#contactForm`'s `data-endpoint` when configured (e.g., Formspree), otherwise displays copy and email-client fallbacks.

## Conventions

- **Comments & copy**: Write concise, plain-English comments explaining *why* (not just *what*) with minimal jargon; keep visitor-facing copy warm and clear.
- **Browser verification**: Always use the Browserbase `browse` plugin (`npx -y browse open http://127.0.0.1:<port>/ --session <name> --local`) against a local HTTP server for live visual, hover, theme, and viewport checks (use `npx -y browse` if another `browse` binary shadows `PATH`, and stop the session when finished).
- **Commits**: Short, sentence-case, plain-English summaries with no conventional-commit prefixes (e.g., `Tune display font fallback metrics to eliminate achievement page CLS`).
- **Agent guides**: Keep `GEMINI.md`, `CLAUDE.md`, and `AGENTS.md` aligned when architectural changes are made.

# GEMINI.md

Project guide and architectural reference for Gemini working in `razib-portfolio`.

## Overview

Personal portfolio for Razib Miah hosted on Vercel. The frontend uses static HTML, CSS, and vanilla JavaScript with no framework or bundler rewrite; browser bundles for GSAP (`gsap` + `ScrollTrigger` + `Flip`), Motion (`motion`), and Lottie Light (`lottie-web`) are installed via `package.json` and synced into `assets/vendor/` (`npm run sync-vendor`) so plain static deployments work offline/zero-build. (`package.json` omits `"type": "module"` to keep `api/` CommonJS.) Two companion pieces sit alongside the static frontend:

- **`api/`**: Vercel serverless functions in CommonJS (`require` / `module.exports`) using only Node built-ins and native `fetch`. They power **Qubiq** (the Gemini-backed portfolio assistant, live transcription tokens, and British English TTS) and automatic blog feed syncing.
- **`rust/bloch/`**: A small Rust crate compiled to WebAssembly (`assets/wasm/bloch.wasm`) for the turning geodesic Bloch sphere on the Quantum ML skills card. The compiled `.wasm` is committed so deployments remain static, while `.vercelignore` excludes `rust/`.

## Commands

```sh
# Local static preview (avoid opening via file:// — fetch() of bloch.wasm and skill SVGs fails silently from disk)
npx serve .
python -m http.server 8000

# Full local dev including /api serverless functions (reads git-ignored .env.local)
npx vercel dev

# Run API tests (Node built-in test runner; list files explicitly because `node --test api/` fails)
node --test api/gemini-provider.test.js api/blog.test.js api/assistant-retrieval.test.js
node --test --test-name-pattern "rotates exhausted keys" api/gemini-provider.test.js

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

- `index.html`: Single-page main site (`#hero`, `#about`, `#skills`, `#projects`, `#research`, `#achievements`, `#experience`, `#education`, `#beyond`, `#contact`, footer, Qubiq assistant dialog, and photo lightbox).
- `achievements/`: Standalone detail pages (`aignite-buildathon.html`, `legal-tech-hackathon.html`, `agent-x-ai-prompting.html`) using `<body class="dp">` and `../` relative paths.
- `creations/`: Interactive Creative Lab pages (`heartbeat.html`, `science.html`) sharing the `dp` layout and cross-document view transitions.
- `css/style.css`: Single stylesheet shared by all pages. Sections are separated by `/* ---------- section ---------- */` banners with adjacent media queries, `dp-` detail-page rules, liquid-glass styles, view transitions, and a `device fit` block at the bottom.
- `js/motion-system.js`: Loaded on **every** page right after the vendored motion libraries. Provides `window.RMMotion`: GSAP + ScrollTrigger scroll timelines (`hero`, stacked skills, experience beam, kinetic headings, counters, batched card grids), `Flip` expandable/Qubiq transitions, Motion spring UI controls/modals/nav pill, `gsap.quickTo` delegated card tilt/spotlight, Lottie SVG lifecycle (`assets/lottie/`), `pagehide`/`pageshow` teardown/restore, and `prefers-reduced-motion` reactivity.
- `js/shared.js`: Loaded on **every** page as a single IIFE. Handles theme switching (with circular View Transition reveal), liquid-glass pointer light and `.is-busy` frosting over media/canvases, magnetic/spring button bindings via `RMMotion`, the custom `"R"` pointer, `pageswap`/`pagereveal` hero-image morphing, detail-page reveals (delegating to `RMMotion.initDetailMotion()` when available), and the Motion-enhanced `<dialog>` photo lightbox. Must guard against missing DOM elements.
- `js/main.js`: Loaded **only** on `index.html` as a single IIFE. Handles nav/scrollspy, typing effects, word-by-word heading reveals, scroll reveals, skill tickers, draggable project rows, stacked skills cards, Bloch sphere Wasm loader + JS fallback and qubit gate sequence, 3D card tilt, degree progress, experience timeline fill, Beyond the Code rendering (`data/life.json` + `/api/blog`), contact form, Dhaka UTC+6 clock, Qubiq UI + offline fallback (`A` / `ROUTES`), and custom smooth scrolling/section travel.
- `js/heart.js`: Standalone Canvas 2D 3D particle heart for `creations/heartbeat.html` (arc-length curve sampling, low-res bloom buffer, flat typed arrays, spring physics, adaptive particle budget).
- `js/science.js`: Powers-of-ten intro plus 11 interactive Canvas 2D science simulations (`physics`, `chemistry`, `maths`, `geometry`, `biology`, `quantum`, `astronomy`, `cs`, `earth`, `engineering`, `robotics`) managed by a shared `mount()` runner for `creations/science.html`.
- `data/life.json`: Content arrays (`stories`, `poems`, `books`, `photos`, `blog`) rendered into the "Things I love" cards in `#beyond`.
- `assets/`: `favicon.svg`, `tech/*.svg` (Devicon / Simple Icons), `wasm/bloch.wasm`, and `images/` grouped by topic (`profile/`, `projects/`, `achievements/<event>/`, `creations/`, `logos/`) in `.webp` with size suffixes (`-2x`, `-800`, `-720`, `-480`, `-sm`).

## Serverless API (`api/`) & Environment

Function timeouts are configured in `vercel.json` (`assistant.js`: 45s; `live-token.js`, `voices.js`, `blog.js`: 15s).

- `api/gemini-provider.js`: Shared Gemini Interactions v1 client (`https://generativelanguage.googleapis.com/v1/interactions`, `Api-Revision: 2026-05-20`). Rotates keys across `GEMINI_API_KEYS` (comma/newline/semicolon-separated) and `GEMINI_API_KEY` with a 45s per-key circuit breaker and exponential backoff on retryable errors (`401`, `408`, `429`, `5xx`, quota/rate-limit/billing `403`).
- `api/assistant.js`:
  - `GET` returns provider configuration and health stats.
  - `POST` enforces same-origin checks and IP rate limiting (24 requests / 10 min). Supports `chat` (using `gemini-4-hydrogen` with `thinking_level`, structured JSON `{ answer, actions, followUps }` output, and optional SSE streaming when `stream: true`), `speech` (fast TTS via `gemini-3.8-flash-lite-tts`), and `narrate` (`gemini-3.8-flash-tts`).
  - Chat answers are grounded exclusively in `api/portfolio-knowledge.js` (21 single-topic entries with English + Bangla `keys`) ranked via a Unicode-aware BM25 scorer with light English stemming and a synonym map under `QUBIQ_RULES` / `SOCIAL_RULES`.
  - Google Search grounding is enabled **only** for questions asking about recent social activity, restricted to the exact public profile URLs hardcoded in `api/assistant.js`.
- `api/live-token.js`: `POST` mints single-use, 5-minute auth tokens for browser streaming with `models/gemini-3.5-transcribe-live` (`en-GB`, `SMART` mode, custom portfolio vocabulary).
- `api/voices.js`: `GET` fetches and caches (10 min) prebuilt `en-GB` / British voices.
- `api/blog.js`: `GET` fetches and parses RSS/Atom from `BLOG_FEED_URL` (30-min in-memory cache + CDN `s-maxage=1800`; returns `{ configured: false, posts: [] }` if unset).

**Environment variables** (configure in Vercel Project Settings or `.env.local` for `vercel dev`; never commit or expose in client code):
- `GEMINI_API_KEYS` or `GEMINI_API_KEY`
- Optional overrides: `GEMINI_MODEL`, `GEMINI_TTS_MODEL`, `GEMINI_TTS_FAST_MODEL`, `GEMINI_TTS_VOICE`
- `BLOG_FEED_URL` (optional RSS/Atom feed URL for `#beyond` Blog card)

## Key Invariants to Preserve

1. **Theme parity**: Every HTML page (`index.html`, `achievements/*.html`, `creations/*.html`) has an inline `<head>` script setting `data-theme` (default `light`, overridden by `localStorage` `rm-theme`) and `meta[name="theme-color"]` (`#140D09` dark / `#FFF1E2` light), mirrored in `js/shared.js`. In `css/style.css`, `:root` defines **dark** tokens and **light** tokens are duplicated under `@media (prefers-color-scheme: light){:root:not([data-theme="dark"])}` and `:root[data-theme="light"]` — keep both light blocks identical and always use `--` tokens instead of raw colors.
2. **Bloch sphere dual math**: `rust/bloch/src/lib.rs` (`build(n)`, `project(angle, cx, cy, r)`) and `blochMesh` / `blochPaths` in `js/main.js` must stay in sync, along with the qubit state vector/axes camera projection. Always copy the rebuilt `.wasm` to `assets/wasm/bloch.wasm`.
3. **Portfolio facts sync**: Whenever projects, skills, achievements, experience, or stats change in `index.html`, update `api/portfolio-knowledge.js`, add/update retrieval test cases in `api/assistant-retrieval.test.js`, and update the offline fallback answers (`A` / `ROUTES`) in `js/main.js`.
4. **Motion, pointer, and performance guards**: Gate all motion on `prefers-reduced-motion` and pointer-only effects on `(hover: hover) and (pointer: fine)`. Keep scroll-linked work in `main.js`'s read-then-write rAF loop, and ensure Canvas animations (`heart.js`, `science.js`) run only while visible on screen and while the tab is active.
5. **Scientific accuracy in Creative Lab**: Every simulation in `js/science.js` uses real underlying formulas explained beneath its stage; keep equations and explanations faithful.
6. **Real vs. concept content**: The five featured projects (DLAS, FieldShift 360, KormoPath, Kotha, ShasthoGrid), achievements, experience, and About stats are real — never invent details about them. The seven cards behind "Show More Projects" (`#projRow2`) are explicitly labeled portfolio concepts with illustrative data and no external links.

## Conventions

- **Comments & copy**: Write concise, plain-English comments explaining *why* (not just *what*) with minimal jargon; keep visitor-facing copy warm and clear.
- **Commits**: Short, sentence-case, plain-English summaries with no conventional-commit prefixes (e.g., `Fix Science Universe stages stuck as a thin strip`).
- **Agent guides**: This repository also maintains `AGENTS.md` and `CLAUDE.md`; keep `GEMINI.md` in step if major architectural changes are made.

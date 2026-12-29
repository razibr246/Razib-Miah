// The factual knowledge base Qubiq (the portfolio assistant) retrieves from.
// Small, single-topic chunks retrieve accurately in both BM25 and dense vector (gemini-embedding-2) search:
// a question about one project or Creative Lab piece pulls that exact chunk rather than drowning the prompt.
// `keys` adds synonyms and Bangla words so English and Bangla questions both find the right facts.
// Keep every fact strictly grounded in the portfolio pages and real deployed projects.
module.exports = [
  {
    id: 'overview', label: 'Razib at a glance', href: '#about',
    keys: 'who overview summary introduce introduction tell about him profile hi hello hey greet রাজিব কে পরিচয় সম্পর্কে হ্যালো',
    text: `Razib Miah (@razibr246) is a full-stack engineer, AI/ML builder, and quantum machine learning (QML) explorer based in Dhaka, Bangladesh (UTC+6). He studies B.Sc. in Computer Science and Engineering at Daffodil International University (Jan 2025 – Dec 2028). His nine featured projects (all 2026) are DLAS, FieldShift 360, KormoPath, Kotha, ShasthoGrid, ProofA11y, DIU Cyber-Guard, Agros and ScopeLedger OS. His Creative Lab holds Heartbeat, The Infinite Science Universe, ATOMVERSE and PHENOMENA: The Living Atlas. He placed 2nd Runner-up at the Legal-Tech Hackathon 2026, Top 20 finalist at the YUNet AIgnite Buildathon 2026, and 30th of 50,000+ in Agent X.`
  },
  {
    id: 'contact', label: 'Contact and email', href: '#contact',
    keys: 'contact email mail reach message send form reply response যোগাযোগ ইমেইল মেইল মেসেজ ঠিকানা',
    text: `Razib’s email is razibmiah2003@gmail.com. Visitors can send a message via the Contact section form or copy his email directly; he usually replies within a day (24 hours). Public links: LinkedIn (linkedin.com/in/razibr246), GitHub (github.com/razibr246), Messenger (m.me/razibr246), and portfolio (razib-miah.vercel.app).`
  },
  {
    id: 'availability', label: 'Availability, location and working hours', href: '#contact',
    keys: 'available availability hire hiring job role freelance full-time remote relocate collaboration time zone dhaka bangladesh working hours awake reply এখন কাজ চাকরি ফ্রিল্যান্স নিয়োগ ঢাকা সময়',
    text: `Razib lives in Dhaka, Bangladesh (Asia/Dhaka, UTC+6) and works remotely with teams across time zones. Typical working hours are 09:00–21:00 Dhaka time (replies usually within a day). He is open to full-time engineering roles, freelance product builds, and research collaborations in AI/ML, quantum ML, or AR/VR.`
  },
  {
    id: 'skills-core', label: 'Skills: languages, web and backend', href: '#skills',
    keys: 'skills stack tech technologies programming languages frontend backend web api database pwa playwright axe-core three.js webgl glsl canvas web audio blender leaflet webassembly wasm cloudflare workers or-tools alembic দক্ষতা স্কিল প্রোগ্রামিং ভাষা',
    text: `Languages: TypeScript, Python, Go, C# and Rust (plus WebAssembly). Frontend & creative web: React, Next.js, TypeScript, Tailwind CSS, Storybook, Playwright, axe-core, Three.js, WebGL/GLSL, Canvas 2D, Web Audio, Leaflet and Blender; design systems, Core Web Vitals and performance, accessibility, offline-first PWAs, and state and data fetching. Backend: Python with FastAPI, Django, Flask, Pydantic, SQLAlchemy, Alembic, Celery and Uvicorn, plus Go, C#, Rust, WebAssembly, Node.js, Fastify, Cloudflare Workers, OR-Tools, gRPC, Redis Streams and OpenTelemetry; REST and GraphQL API design, async Python APIs, background jobs, event-driven services, payments and auth, and observability.`
  },
  {
    id: 'skills-data', label: 'Skills: data, infrastructure, security and leadership', href: '#skills',
    keys: 'devops cloud infrastructure database data redis postgres postgis docker kubernetes aws vercel terraform security cryptography aes sha-256 ci cd deploy leadership mentoring team tools ডেটা ক্লাউড নিরাপত্তা',
    text: `Data, infrastructure and security: PostgreSQL, PostGIS, Redis, Docker, Kubernetes, AWS, Vercel and Terraform; schema design and query tuning, caching and read replicas, CI/CD with preview deploys, web security and cryptography (such as client-side AES-256-GCM encryption and SHA-256 audit proofs), and infrastructure as code. Leadership: mentoring and code review, RFCs and incident reports, honest estimates, and hackathon team lead, using GitHub Projects, Linear, Notion, Slack and Figma.`
  },
  {
    id: 'skills-ai', label: 'Skills: AI/ML and RAG', href: '#skills',
    keys: 'ai ml machine learning deep learning llm rag voice agent nlp vision pytorch tensorflow scikit-learn hugging face langgraph onnx pgvector embeddings এআই মেশিন লার্নিং',
    text: `AI/ML skills: machine learning models, deep learning, NLP and computer vision, LLM apps and RAG, and voice AI and grounded agents. Tools: Python, PyTorch, TensorFlow, scikit-learn, Hugging Face, LangGraph, ONNX and pgvector. Applied in DLAS (Bangla voice legal aid), Kotha (grounded bilingual support), ShasthoGrid (clinical checks), ProofA11y (W3C RAG remediation), and Agros (formula-verified farming AI).`
  },
  {
    id: 'skills-quantum', label: 'Skills: Quantum Computing and QML', href: '#skills',
    keys: 'quantum qml qubit bloch sphere bell state entanglement superposition circuit variational kernel qiskit pennylane cirq numpy pytorch কোয়ান্টাম কিউবিট',
    text: `Quantum ML skills: quantum circuits and gates, variational quantum algorithms, quantum kernels and neural networks, and hybrid quantum-classical models using Qiskit, PennyLane, Cirq, NumPy and PyTorch. The portfolio includes a Bell-state circuit (1,024 simulator shots showing |00⟩ and |11⟩ entanglement) and a rotating 3D Bloch sphere compiled from Rust to WebAssembly running a |0⟩ → H → phase precession → measurement → X reset sequence.`
  },
  {
    id: 'project-dlas', label: 'Project 01: DLAS (Digital Legal Aid System)', href: '#projects',
    keys: 'dlas digital legal aid system voice agent law legal justice bangla voice 16699 gov-tech featured project প্রজেক্ট আইন আইনি সহায়তা',
    text: `DLAS (Digital Legal Aid System, 2026) is a Bangla voice-first legal aid gov-tech platform for Bangladesh. Citizens call a Bangla voice agent (16699 concept flow) to report a legal problem and receive a case ID, then track progress online while legal aid officers, panel lawyers and mediators handle it in dedicated portals. Built with Next.js, TypeScript, Cloudflare Workers and Voice AI. Won 2nd Runner-up (Top 10 of 194 teams) at the Legal-Tech Hackathon 2026. Live site: legal-voice-agent.adribmahmud.workers.dev; code: github.com/razibr246/Digital-Legal-Aid-System.`
  },
  {
    id: 'project-fieldshift', label: 'Project 02: FieldShift 360', href: '#projects',
    keys: 'fieldshift field shift 360 crop rotation farming agriculture farmer nasa earth observation satellite space apps featured project প্রজেক্ট কৃষি ফসল',
    text: `FieldShift 360 (2026) is a bilingual (Bangla + English) crop-rotation decision tool for Bangladesh built for the NASA Space Apps challenge. It combines 25 seasons of NASA Earth observations to compare soil health, water use, income and weather risk, with separate farmer and agriculture officer views. Live site: fieldshift360.vercel.app; code: github.com/razibr246/fieldshift360.`
  },
  {
    id: 'project-kormopath', label: 'Project 03: KormoPath', href: '#projects',
    keys: 'kormopath kormo path 12 tools platform life work study money budget health farming safety bangla-first local-first aignite trust engine featured project প্রজেক্ট কর্মপথ',
    text: `KormoPath (2026) is a Bangla-first, local-first platform packing 12 everyday tools for the journey from study to work and daily life: opportunities, contracts and payouts, household budgets, health, farming and safety. Requires no sign-up, stores personal data on the device, and runs transparent fixed-rule money calculations with sources shown. Pitched at the YUNet AIgnite Buildathon 2026 where it reached the Top 20 finalists out of 400+ participants. Live site: kormopath.vercel.app; code: github.com/razibr246/Kormopath.`
  },
  {
    id: 'project-kotha', label: 'Project 04: Kotha', href: '#projects',
    keys: 'kotha support agent chatbot shop orders customer service bilingual grounded answers citations rag featured project প্রজেক্ট কথা',
    text: `Kotha (2026) is a bilingual shop support agent built with Python and PostgreSQL. It answers customer order questions in Bangla and English using help documents and live order data, and shows the exact sources behind each reply. Code and README: github.com/razibr246/Kotha.`
  },
  {
    id: 'project-shasthogrid', label: 'Project 05: ShasthoGrid', href: '#projects',
    keys: 'shasthogrid shastho grid health healthcare hospital clinical medical icu blood antibiotic who aware news2 ventilator or-tools cp-sat offline pwa featured project প্রজেক্ট স্বাস্থ্য হাসপাতাল',
    text: `ShasthoGrid (2026) is an offline-first clinical decision-support platform for Bangladesh in Bangla and English. It checks antibiotics against WHO AWaRe guidance, scores patients with NEWS2, and matches critical cases to a staffed ICU bed and compatible blood using Google OR-Tools CP-SAT with race-proof bookings (PostgreSQL row locks and idempotency keys) so the last bed is never double-booked. Licensed clinicians always make the final decision. Live site: shasthogrid.vercel.app; code: github.com/razibr246/ShasthoGrid.`
  },
  {
    id: 'project-proofa11y', label: 'Project 06: ProofA11y', href: '#projects',
    keys: 'proofa11y proof a11y accessibility wcag apca oklch axe-core playwright chromium overlay contrast earl sha-256 remediation developer tools featured project প্রজেক্ট অ্যাক্সেসিবিলিটি',
    text: `ProofA11y (2026) is a browser-verified, zero-overlay web accessibility remediation platform for local shops, nonprofits, public institutions and agencies. It audits live pages across four runtime layers with Playwright and axe-core (DOM, Tab focus/occlusion, 320px reflow, overlay-risk scan), solves brand contrast in OKLCH space with minimal hue drift, and blocks regressions in a fresh shadow Chromium re-audit before generating SHA-256 PDF and EARL JSON-LD proof bundles alongside a guided manual screen-reader checklist. Stack: Next.js, FastAPI, SQLAlchemy, PostgreSQL/pgvector, Redis, Alembic and Playwright. Live site: proofa11y.vercel.app; code: github.com/razibr246/proofA11y.`
  },
  {
    id: 'project-diu-cyber-guard', label: 'Project 07: DIU Cyber-Guard', href: '#projects',
    keys: 'diu cyber-guard cyber guard security campus safety harassment anonymous threat shield surakkhamesh aes-256 encrypted audit ledger phishing vishing banglish featured project প্রজেক্ট সাইবার নিরাপত্তা',
    text: `DIU Cyber-Guard (2026) is a confidential student safety and cyber-governance portal pilot for Daffodil International University. It supports optional-identity anonymous reporting with client-side AES-256-GCM encrypted evidence, a Bangla and Banglish SurakkhaMesh Threat Shield for SMS/phishing/vishing checks with verified BD helplines, a Brand-SOC & SSRF sandbox, multi-agent investigations with a cryptographic audit ledger, two-person response approvals, outcome verification probes, and a quick-exit disguise (Esc). Live site: diu-cyber-guard.vercel.app; code: github.com/razibr246/DIU-Cyber-Guard.`
  },
  {
    id: 'project-agros', label: 'Project 08: Agros', href: '#projects',
    keys: 'agros farming agriculture bangladesh bangla cloudcamp congress eight panels farmer buyer seller cold store truck driver bank officer admin nasa power crop doctor chakra langgraph onnx offline pwa featured project প্রজেক্ট কৃষি এগ্রোস',
    text: `Agros (2026, built for CloudCamp Congress AI Builder competition by Team Doom; evolved from NASA Space Apps 2026) is a Bangla-first, offline-capable climate-smart farming platform for Bangladesh connecting eight two-way panels: farmer, buyer, seller, cold store, truck driver, bank, agriculture officer and admin. It replays 25 seasons of NASA weather (NASA POWER) to recommend crop rotations and 16-day irrigation, verifies every Chakra AI explanation against fixed formulas before showing it, routes unclear crop photos to officers, and includes Hat-Bazar trading, cold-store receipts, live truck dispatch and loan workflows. Stack: React, NASA POWER, LangGraph, ONNX, Leaflet/MapLibre, Three.js and offline-first PWA. Live site: agroscongress.vercel.app; code: github.com/razibr246/Agros.`
  },
  {
    id: 'project-scopeledger', label: 'Project 09: ScopeLedger OS', href: '#projects',
    keys: 'scopeledger scope ledger os kontrora psa agency operations escrow dual-rail stripe connect bd_pso_tcsa sow-rag scope guard change order policy gate erq bangladesh bank fepd sha-256 minor-unit bigint featured project প্রজেক্ট স্কোপলেজার এসক্রো',
    text: `ScopeLedger OS (2026, Kontrora PSA) is an AI-native agency operations and non-custodial dual-rail escrow platform featuring a bilingual (English + Bangla) interactive Command Center sandbox (/scopeledger). It protects scope with an untrusted-data delimited SOW-RAG Scope Guard citing verbatim clauses and drafting Change Orders, enforces a deterministic Release Policy Gate (mirrored in TypeScript and Python with zero LLM calls, fail-closed MUST checks and weighted score >= 80%), manages immutable BIGINT minor-unit estimates, supports dual-rail settlement (Stripe Connect 0.5% capped at $150 and Bangladesh local rail with forced $0 buyer fee), and generates Bangladesh Bank July 2026 50% ERQ retention SHA-256 proof packs. Stack: Next.js 16, React 19, TypeScript, Tailwind CSS, Supabase/PostgreSQL 18 + pgvector, FastAPI + Pydantic AI sidecar, Redis, MinIO, Zod 4 and Vitest. Live site: scopeledger-os.vercel.app; code: github.com/razibr246/ScopeLedger-OS.`
  },
  {
    id: 'project-domains', label: 'Project domains, subdomains, sub-subdomains and categories (01–09)', href: '#projects',
    keys: 'domain domains subdomain subdomains sub-subdomain focus category categories niche vertical fintech agritech healthtech govtech legaltech devtools accessibility cybersecurity ai nlp consumer tech ডোমেইন সাবডোমেইন ক্যাটাগরি ফিনটেক এগ্রিটেক হেলথটেক',
    text: `Razib’s nine featured 2026 projects span 8 unique domains classified as Domain › Subdomain › Sub-subdomain [Category]: 01 DLAS (GovTech › LegalTech › Access to Justice (Voice AI) [Civic Platform]); 02 FieldShift 360 (AgriTech › Climate Tech › Precision Agriculture [Decision Support]); 03 KormoPath (Consumer Tech › Civic & FinTech › Personal Productivity [Local-First Super-App]); 04 Kotha (AI & NLP › Customer Support › Grounded RAG Agents [E-Commerce Tooling]); 05 ShasthoGrid (HealthTech › Clinical AI › Triage & Resource Dispatch [Offline-First PWA]); 06 ProofA11y (DevTools › Accessibility (A11y) › Automated WCAG Remediation [Browser QA & Compliance]); 07 DIU Cyber-Guard (Cybersecurity › Campus Safety › E2EE Reporting & Threat Shield [Governance Portal]); 08 Agros (AgriTech › Supply Chain › Climate-Smart Marketplaces [Multi-Role Ecosystem]); 09 ScopeLedger OS (FinTech › Agency PSA › Non-Custodial Dual-Rail Escrow [B2B SaaS / Compliance]).`
  },
  {
    id: 'project-concepts', label: 'Portfolio design concepts (10–16)', href: '#projects',
    keys: 'concepts design study ledgerline tracewell routebox bornomala dorpon shonkha qubit lens sample illustrative show more projects',
    text: `Alongside the nine featured live projects (01–09), the "Show More Projects" row displays seven clearly labelled portfolio design concepts (10–16) with illustrative sample data (not live products): 10 Ledgerline (offline bookkeeping), 11 Tracewell (request flame-graph tracing), 12 Routebox (courier dispatch), 13 Bornomala (Bangla handwriting recognition UI), 14 Dorpon (status and uptime monitor), 15 Shonkha (numbers to Bangla words and taka), and 16 Qubit Lens (quantum vs classical kernel comparison).`
  },
  {
    id: 'research', label: 'Research interests', href: '#research',
    keys: 'research interests paper study collaborate collaboration quantum machine learning variational kernels applied ai ar vr game development গবেষণা',
    text: `Razib’s research sits at the intersection of machine learning and quantum computing: variational quantum circuits, quantum kernels and hybrid quantum-classical models. He also builds applied AI for Bangladesh (such as DLAS, ShasthoGrid and Agros) and works on AR/VR and game development research as an Executive Member of the Research Wing at DIU’s AR/VR & Game Development Lab. He welcomes research collaborations.`
  },
  {
    id: 'ach-aignite', label: 'Achievement: YUNet AIgnite Buildathon 2026', href: '#achievements',
    keys: 'aignite yunet ostad buildathon finalist top 20 hackathon competition award certificate presidency kormopath won win অর্জন হ্যাকাথন প্রতিযোগিতা পুরস্কার',
    text: `Razib was a Top 20 finalist out of 400+ participants (425 total) at Ostad Presents YUNet AIgnite Buildathon 2026, a national AI hackathon for consumer (B2C) solutions. He pitched KormoPath ("12 consumer apps, one trust engine") at the Grand Finale on 21 November 2026 at Presidency University, Dhaka, and received a Certificate of Excellence.`
  },
  {
    id: 'ach-legaltech', label: 'Achievement: Legal-Tech Hackathon 2026', href: '#achievements',
    keys: 'legal-tech legal tech hackathon undp european union runner-up 2nd third prize award won win team law debuggers dlas competition national অর্জন হ্যাকাথন পুরস্কার জিতেছে',
    text: `With Team Law Debuggers (an inter-university team including three Daffodil International University students), Razib won 2nd Runner-up (Top 10 of 194 teams) at the Legal-Tech Hackathon 2026 (26–27 September 2026, Krishibid Institution Bangladesh, Dhaka) with DLAS. Organised by the Directorate of Bangladesh Legal Aid with support from UNDP Bangladesh and the European Union. Prize: BDT 15,000, trophies and certificates.`
  },
  {
    id: 'ach-agentx', label: 'Achievement: Agent X AI Prompting Competition', href: '#achievements',
    keys: 'agent x agentx prompting prompt competition netcom microsoft prize winner 30th top 50 award won win অর্জন প্রতিযোগিতা পুরস্কার',
    text: `Razib ranked 30th nationwide among the Top 50 prize winners of Agent X, an AI prompting competition by NetCom Learning Bangladesh and Microsoft with more than 50,000 participants from 47+ universities. He received his prize at the ceremony on 16 November 2025 at Daffodil International University.`
  },
  {
    id: 'experience', label: 'Experience and learning journey', href: '#experience',
    keys: 'experience journey career history learning timeline since years background অভিজ্ঞতা',
    text: `Razib’s engineering journey: full-stack web development since 2025 (React, Next.js, TypeScript, FastAPI, Node.js, PostgreSQL), AI/ML & applied project building since 2026 (including DLAS, ShasthoGrid, ProofA11y, DIU Cyber-Guard and Agros), and quantum computing & quantum machine learning since 2026 (Qiskit, PennyLane, hybrid models).`
  },
  {
    id: 'clubs', label: 'Clubs and leadership', href: '#experience',
    keys: 'experience timeline club clubs society lab executive member leadership ar vr game development daffodil ai club volunteer ক্লাব',
    text: `At DIU’s AR/VR & Game Development Lab (hybrid), Razib has served as Executive Member of the Research Wing since July 2026, after being a member from May 2025 to June 2026. He also served as an Executive Member of Daffodil AI Club from January to October 2026, selected through the club’s recruitment interview process.`
  },
  {
    id: 'education', label: 'Education', href: '#education',
    keys: 'education study studies university degree bachelor bsc cse diu daffodil college student year experience timeline শিক্ষা পড়াশোনা বিশ্ববিদ্যালয় ড্যাফোডিল',
    text: `Razib is pursuing a B.Sc. in Computer Science and Engineering at Daffodil International University (DIU), Dhaka, Bangladesh, from January 2025 to December 2028.`
  },
  {
    id: 'beyond', label: 'Beyond the Code: hobbies and writing', href: '#beyond',
    keys: 'hobby hobbies free time outside work stories story poetry poems poem books reading photography photos blog writing শখ গল্প কবিতা বই ছবি ফটোগ্রাফি ব্লগ লেখা',
    text: `Outside coding, Razib writes stories and poetry, reads books, and takes photographs. Beyond the Code collects those pieces from data/life.json alongside an auto-synced Blog card fed by /api/blog when BLOG_FEED_URL is configured.`
  },
  {
    id: 'creative-lab', label: 'Creative lab overview', href: '#beyond',
    keys: 'creative lab experiments interactive animation 3d visualizations creations heartbeat science universe atomverse phenomena living atlas ক্রিয়েটিভ ল্যাব',
    text: `The Creative lab houses four interactive web experiments, each on its own page: (1) Heartbeat — 3D glowing particle heart on Canvas 2D; (2) The Infinite Science Universe — powers-of-ten intro plus 11 formula-driven simulations with live NOAA CO₂ and RCSB 1BNA DNA feeds; (3) ATOMVERSE — 118-element 3D atomic orbital visualizer and video studio in Three.js/GLSL; and (4) PHENOMENA: The Living Atlas — bilingual 3D atlas with 64 Bangladesh district landmarks modelled in Blender and rendered live in Three.js.`
  },
  {
    id: 'lab-heartbeat', label: 'Creative lab: Heartbeat', href: 'creations/heartbeat.html',
    keys: 'heartbeat heart particles 3d projection 64 bpm bloom canvas ecg burst rebuild হার্টবিট',
    text: `Heartbeat (creations/heartbeat.html) is a 3D heart sculpted from thousands of glowing particles using hand-written perspective projection and spring physics on plain Canvas 2D with a 1/3-resolution bloom buffer. It beats at 64 bpm with a P-QRS-T ECG strip, reacts to the pointer, bursts and reforms when tapped, adapts particle count on slow frames, and respects prefers-reduced-motion.`
  },
  {
    id: 'lab-science', label: 'Creative lab: The Infinite Science Universe', href: 'creations/science.html',
    keys: 'science universe powers of ten 11 worlds physics chemistry maths geometry mandelbrot tesseract biology dna 1bna quantum double-slit astronomy planck wien sorting earth climate co2 noaa mauna loa engineering suspension robotics inverse kinematics',
    text: `The Infinite Science Universe (creations/science.html) opens with a powers-of-ten journey from galaxy to proton, followed by eleven interactive simulations grounded in real formulas: physics (Kepler orbits), chemistry (hydrogen orbitals), maths (Mandelbrot set), geometry (Platonic solids & 4D tesseract), biology (B-DNA replication using live RCSB PDB 1BNA data), quantum (double-slit experiment), astronomy (Planck & Wien star colour), computer science (sorting algorithms), Earth (energy-balance climate using live NOAA Mauna Loa CO₂), engineering (damped spring suspension), and robotics (3-DOF inverse kinematics with obstacle avoidance). Uses a single shared Three.js WebGL renderer.`
  },
  {
    id: 'lab-atomverse', label: 'Creative lab: ATOMVERSE', href: 'creations/atomverse.html',
    keys: 'atomverse atom periodic table 118 elements orbitals s p d f oganesson aufbau nist spectrum pyykko slater bondi glsl three.js video studio mediarecorder web audio',
    text: `ATOMVERSE (creations/atomverse.html) is a 118-element 3D atomic orbital visualizer and timeline video studio built with Three.js and custom thin-film Fresnel GLSL shaders. Uses verified Pyykkö/Slater/Bondi/Clementi radii, all 20 Aufbau exceptions (including Lr 7p¹ / 4.96 eV), real hydrogenic s/p/d/f orbitals, relativistic Fl/Lv/Og modes, NIST visible emission spectra, an interactive periodic table with compare view, Orbital Lab (n, l, m), Web Audio synth, and MediaRecorder video export.`
  },
  {
    id: 'lab-phenomena', label: 'Creative lab: PHENOMENA: The Living Atlas', href: 'creations/phenomena.html',
    keys: 'phenomena living atlas bangladesh 64 districts 8 divisions blender film jatiya sangsad bhaban sixty dome mosque kantajew temple tajhat palace sundarbans heritage architecture gis bilingual বাংলাদেশ জেলা',
    text: `PHENOMENA: The Living Atlas (creations/phenomena.html, BANGLADESH / বাংলাদেশ) is a bilingual (English and Bangla) 3D atlas featuring one landmark from each of Bangladesh’s 64 districts across all 8 divisions — including Jatiya Sangsad Bhaban, Sixty Dome Mosque, Kantajew Temple and Tajhat Palace. Every model is generated in Blender with Python scripts and rendered live in Three.js with day/golden-hour/dusk/night lighting, wind-driven grass/water/birds, procedural Web Audio soundscapes, and a Blender-rendered film. Models are likenesses, not measured surveys.`
  },
  {
    id: 'social-profiles', label: 'Public social profiles and links', href: '#contact',
    keys: 'social links linkedin github messenger facebook profile url portfolio website সোশ্যাল লিংকডইন গিটহাব ফেসবুক',
    text: `Verified public links for Razib Miah: Portfolio (razib-miah.vercel.app), GitHub (github.com/razibr246), LinkedIn (linkedin.com/in/razibr246), Messenger (m.me/razibr246), and public Facebook Legal-Tech Hackathon achievement post (facebook.com/share/p/1L965f3g6s/).`
  },
  {
    id: 'portfolio-site', label: 'About this portfolio and Qubiq', href: '#hero',
    keys: 'website site portfolio built how made qubiq assistant rag hybrid embeddings gemini helium flash-lite live rust webassembly wasm vercel',
    text: `This portfolio is a zero-build static HTML, CSS and JavaScript site hosted on Vercel with GSAP + ScrollTrigger + Flip, Motion, Lottie SVG, Three.js, and a Rust → WebAssembly Bloch sphere. Qubiq uses Hybrid RAG (BM25 + 768-dim gemini-embedding-2 vectors fused with Reciprocal Rank Fusion), Gemini Helium with fast fallback to Gemini 3.5 Flash-Lite, streaming SSE structured JSON output, Gemini Live English/Bangla voice transcription, Gemini TTS, and live Dhaka time / GitHub / blog / NOAA & RCSB data.`
  }
];

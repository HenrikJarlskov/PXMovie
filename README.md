# PXMovie

Live multiplayer cinema trivia hosted on a shared screen and played on phones, tablets, or laptops over real-time WebSockets.

PXMovie ships with **550 fact-checked movie trivia questions across 14 formats** categorized into **Easy**, **Normal**, and **Hard** tiers, a cinematic pre-lobby briefing screen, an Oscars red-carpet kickoff sequence, a 5-second question reading preview before options unlock, a spoiler-free Host display designed for TVs and projectors, a custom local question studio for hosts, synchronized Web Audio sound effects, and an awards-night podium finale with interactive 60fps canvas fireworks.

---

## Key Features

- **Real-Time Multiplayer Rooms**: Hosts create a room with configurable difficulty (**Easy**, **Normal**, **Hard**), length (`2–200` questions, default `50`), participant limit (`2–50`), and base timer (`16–60s`, default `20s`). Players join via 6-character room code, direct link, or QR code — no accounts required.
- **Pre-Lobby Quiz Briefing**: Opening a newly hosted room presents a dark-cinema briefing framed with 35mm filmstrip outlines and animated jumping popcorn explaining how to play and all 14 question formats before continuing to the Premiere lobby.
- **Red Carpet Lobby & Kickoff Sequence**: Waiting players strut across an animated red carpet with paparazzi camera flashes into the joined roster with 20 animated movie-themed WebP personas and ephemeral lobby chat. Starting the quiz plays an Oscars red-carpet kickoff animation before dissolving into the first countdown.
- **5-Second Reading Preview**: After every 3-second countdown, participants see the question and visual clues for 5 seconds before answer options unlock and the burning filmstrip timer starts.
- **Spoiler-Free Shared Host Screen**: Designed to cast or project to a room monitor. Displays the active question and visual media without revealing answers, a burning 35mm filmstrip countdown with live crackle audio, live standings with animated rank-up / rank-down transitions after each question, and Quiz Master controls to advance or nullify a disputed question (reverting its points).
- **5-Question Race Status Checkpoints**: Every 5 questions, the room pauses on a race status board showing questions remaining, full standings, and top risers/slippers.
- **Quick Rounds & The Finale**:
  - Every 10th question is a **Quick Round** (50% timer, 2× points).
  - The final stretch enters **The Finale** — framed in animated fire, cutting time by **50%** while awarding **2× points**.
- **Awards-Night Podium & PDF Export**: Red velvet curtain backdrop, top-3 podium spotlight, orchestral fanfare, interactive tap-to-launch canvas fireworks, and one-click downloadable PDF results summary.
- **Host Custom Questions**: Hosts can create, edit, import/export JSON, enable/disable, and store custom questions locally in their browser across all 14 formats and blend them automatically into any hosted game.
- **Mobile-Ready UX**: Full-title wrapping on small viewports, Screen Wake Lock support to prevent phones from sleeping mid-game, and automatic WebSocket reconnection.

---

## Question Bank (550 Questions · 14 Formats · Easy / Normal / Hard)

The built-in bank is validated on server startup for uniqueness, asset integrity, and difficulty categorization (`188 Easy`, `190 Normal`, `172 Hard`):

| Format | Interaction | Built-in Count |
| --- | --- | ---: |
| **In Character** | Identify BOTH the iconic character and their movie from an AI portrait | 25 |
| **Posterchild** | Guess the movie from a text-free AI movie poster | 25 |
| **Picture this** | Identify the movie from an iconic scene still | 25 |
| **Role Call** | Select all characters (1–4) played by a featured actor | 25 |
| **Guess the Movie** | Picture, animated video-canvas, or audio motif clue | 50 |
| **Order these by** | Drag/reorder 4 films by release year, revenue, Oscars, or series count | 25 |
| **Finish this Quote** | Complete an iconic movie line | 25 |
| **Exempt from the Script** | Identify the film from a screenplay excerpt | 20 |
| **Plot Summary** | Guess the movie from a cheeky one-line plot summary | 20 |
| **Starred in this Movie** | Match 4 actor portraits to their films | 10 |
| **Actors** | Multiple-choice & eliminate-3-wrong rounds | 75 |
| **Movies** | Multiple-choice & eliminate-3-wrong rounds | 75 |
| **Instructors** | Multiple-choice & eliminate-3-wrong rounds | 75 |
| **Fun Facts** | Multiple-choice & eliminate-3-wrong rounds | 75 |

---

## Tech Stack & Architecture

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Vite 8 (production-mode bundle with route-level `React.lazy` splitting and on-demand dynamic imports for `jsPDF` & `canvas-confetti`).
- **Backend**: Node.js 22+ (native TypeScript execution), Express 4, `compression`, and `ws` WebSockets (`/ws`) sharing a single HTTP server.
- **Audio & Visuals**: Zero-dependency Web Audio synthesizer (`src/utils/sound.ts`) and a 60fps HTML5 Canvas pyrotechnics engine (`src/utils/fireworksEngine.ts`).
- **Performance & Preloading**:
  - Progressive-encoded cinema posters, character portraits, and scene stills served with 7-day `Cache-Control` headers.
  - `usePreloadQuestionMedia` warms each upcoming question's images during the 3-second countdown so posters and portraits render instantaneously when the reading preview opens.
  - Background actor-portrait pre-warming on room creation via an allowlisted, in-memory cached Wikimedia proxy (`/api/actor-portrait/:actorId`).
- **Security Safeguards**:
  - Server-authoritative game state & timing (correct answers are stripped from payloads until `REVEAL`; submissions during `READING` or outside `QUESTION` are ignored).
  - Cryptographically random room codes, constant-time token verification (`crypto.timingSafeEqual`) for Quiz Master controls, and private in-memory participant reconnect tokens with strict WebSocket seat binding so players cannot impersonate or hijack another seat.
  - Strict URL validation on custom questions and JSON imports, redirect-blocked & byte-capped portrait proxying, WebSocket frame size limits (`32 KB`), per-socket message throttling, per-IP room-creation rate limits, and security response headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).

```text
├── server.ts                  # Express API, WebSocket room engine, portrait proxy & static serving
├── index.html                 # App entry point, metadata & font preconnect
├── vite.config.ts             # Vite 8 + Tailwind v4 build config
├── public/                    # Static icons (favicon.svg)
└── src/
    ├── App.tsx                # Top-level view routing & lazy view boundaries
    ├── components/            # HostView, HostBriefingView, PlayerView, HomeView, FinalPodium, RaceStatusView, KickoffSequence & inputs
    ├── data/                  # 550 validated questions + 20 animated WebP avatars
    ├── hooks/                 # WebSocket room sync, question media preloader, Wake Lock
    ├── types/                 # Shared TypeScript contracts (server & client)
    └── utils/                 # Audio engine, fireworks engine, custom local storage, PDF export
```

---

## Local Development

**Prerequisites:** Node.js `>= 22.6` (native TypeScript execution)

```bash
# 1. Install dependencies
npm install

# 2. Run the full-stack dev server (Express + WebSockets + Vite middleware on port 3000)
npm run dev

# 3. Type-check and lint (includes noUnusedLocals & noUnusedParameters)
npm run lint
```

Open `http://localhost:3000` in your browser. To test multiplayer locally, create a quiz in one tab and open the participant join link in a second tab or phone on the same network.

---

## Environment Variables

Copy `.env.example` if you need to override defaults:

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | HTTP and WebSocket listening port |
| `NODE_ENV` | `development` | Set to `production` to serve pre-built assets from `dist/` |
| `APP_URL` | `http://localhost:3000` | Optional public base URL |

---

## Production Deployment

PXMovie runs as a single Node.js process that serves both the pre-built SPA (`dist/`) and the `/api/*` + `/ws` real-time backend:

```bash
# Build the optimized production frontend bundle & copy image assets into dist/
npm run build

# Start in production mode
NODE_ENV=production PORT=3000 npm start
```

### Deployment Notes

- **Health Check**: `GET /api/health` returns `{ status, questions, activeRooms, uptimeSec }` for load-balancer or Cloud Run liveness/readiness probes.
- **WebSockets Behind Proxies**: Server sends 30-second WebSocket `ping`/`pong` heartbeats to keep mobile and host sockets alive behind Cloud Run, Nginx, or reverse proxies, and automatically terminates stale connections.
- **Memory Management**: Finished rooms with no active connections are automatically evicted after 1 hour (4 hours for abandoned rooms), active rooms are capped safely, and all timers/sockets clean up gracefully on `SIGTERM`/`SIGINT`.
- **Single-Instance / Sticky Sessions**: Quiz rooms live in server memory; deploy as a single instance or enable session affinity (sticky sessions) if scaling horizontally.
- **Caching & Compression**: Gzip/deflate compression is enabled on responses `> 1 KB`, with `Cache-Control: public, max-age=31536000, immutable` on hashed `/assets/*` bundles, 7-day caching on cinema images, and `no-cache` on `index.html`.

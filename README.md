# PXMovie

Live multiplayer cinema trivia hosted on a shared screen and played on phones, tablets, or laptops over real-time WebSockets.

PXMovie ships with **500 fact-checked movie trivia questions across 12 formats**, a spoiler-free Host display designed for TVs and projectors, a custom local question studio for hosts, synchronized Web Audio sound effects, and an awards-night podium finale with interactive 60fps canvas fireworks.

---

## Key Features

- **Real-Time Multiplayer Rooms**: Hosts create a room with configurable length (`2–200` questions, default `50`), participant limit (`2–50`), and base timer (`5–30s`, default `20s`). Players join via 6-character room code, direct link, or QR code — no accounts required.
- **Red Carpet Lobby**: Waiting players strut across an animated red carpet with paparazzi camera flashes into the joined roster, complete with 20 animated movie-themed WebP personas and ephemeral lobby chat.
- **Spoiler-Free Shared Host Screen**: Designed to cast or project to a room monitor. Displays the active question without revealing answers, a burning 35mm filmstrip countdown with live crackle audio, live standings with animated rank-up / rank-down transitions after each question, and Quiz Master controls to advance or nullify a disputed question (reverting its points).
- **5-Question Race Status Checkpoints**: Every 5 questions, the room pauses on a race status board showing questions remaining, full standings, and top risers/slippers.
- **Quick Rounds & The Finale**:
  - Every 10th question is a **Quick Round** (50% timer).
  - The final stretch enters **The Finale** — framed in animated fire, cutting time by **50%** while awarding **2× points**.
- **Awards-Night Podium & PDF Export**: Red velvet curtain backdrop, top-3 podium spotlight, orchestral fanfare, interactive tap-to-launch canvas fireworks, and one-click downloadable PDF results summary.
- **Host Custom Questions**: Hosts can create, edit, enable/disable, and store custom questions locally in their browser across multiple formats and blend them automatically into any hosted game.
- **Mobile-Ready UX**: Mobile-first layout, Screen Wake Lock support to prevent phones from sleeping mid-game, and automatic WebSocket reconnection.

---

## Question Bank (500 Questions · 12 Formats)

The built-in bank is validated on server startup for uniqueness and structural integrity:

| Format | Interaction | Built-in Count |
| --- | --- | ---: |
| **Picture this** | Identify the movie from an iconic still | 25 |
| **In Character** | Select all characters (1–4) played by a featured actor | 25 |
| **Exempt from the Script** | Identify the film from a screenplay excerpt | 50 |
| **Plot Summary** | Guess the movie from a spoiler-free synopsis | 50 |
| **Guess the Movie** | Audio, video-canvas, or picture clue round | 50 |
| **Order these by** | Drag/reorder 4 films by release year, runtime, Oscars, or box office | 50 |
| **Finish this Quote** | Complete an iconic movie line | 50 |
| **Starred in this Movie** | Match 4 actors to their films | 50 |
| **Movie History & Studios** | Multiple-choice & eliminate-3-wrong rounds | 38 |
| **Directors & Cinematography** | Multiple-choice & eliminate-3-wrong rounds | 38 |
| **Cast, Characters & Quotes** | Multiple-choice & eliminate-3-wrong rounds | 37 |
| **Awards, Box Office & Soundtracks** | Multiple-choice & eliminate-3-wrong rounds | 37 |

---

## Tech Stack & Architecture

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Vite 8 (with route-level code splitting via `React.lazy` and dynamic imports for `jsPDF` & `canvas-confetti`).
- **Backend**: Node.js (native TypeScript execution on Node 22+), Express 4, `compression`, and `ws` WebSockets (`/ws`) sharing a single HTTP server.
- **Audio & Effects**: Zero-dependency Web Audio synthesizer (`src/utils/sound.ts`) and a 60fps HTML5 Canvas pyrotechnics engine (`src/utils/fireworksEngine.ts`).
- **Portrait Proxy**: Allowlisted, in-memory cached Wikipedia/Wikimedia portrait proxy (`/api/actor-portrait/:actorId`) with non-blocking room pre-warming on quiz creation.

```text
├── server.ts                  # Express API, WebSocket room engine, portrait proxy & static serving
├── index.html                 # App entry point, metadata & font preconnect
├── vite.config.ts             # Vite 8 + Tailwind v4 build config
├── public/                    # Static icons (favicon.svg)
└── src/
    ├── App.tsx                # Top-level view routing & lazy view boundaries
    ├── components/            # HostView, PlayerView, HomeView, FinalPodium, RaceStatusView, inputs & timers
    ├── data/                  # 500 validated questions + 20 animated WebP avatars
    ├── hooks/                 # WebSocket room sync, Wake Lock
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
# Build the optimized frontend bundle & copy image assets into dist/
npm run build

# Start in production mode
NODE_ENV=production PORT=3000 npm start
```

### Deployment Notes

- **Health Check**: `GET /api/health` returns `{ status, questions, activeRooms, uptimeSec }` for load-balancer or Cloud Run liveness/readiness probes.
- **WebSockets Behind Proxies**: Server sends 30-second WebSocket `ping`/`pong` heartbeats to keep mobile and host sockets alive behind Cloud Run, Nginx, or reverse proxies, and automatically terminates stale connections.
- **Memory Management**: Finished rooms with no active connections are automatically evicted after 1 hour (4 hours for abandoned rooms), and all timers/sockets clean up gracefully on `SIGTERM`/`SIGINT`.
- **Single-Instance / Sticky Sessions**: Quiz rooms live in server memory; deploy as a single instance or enable session affinity (sticky sessions) if scaling horizontally.
- **Caching & Compression**: Gzip/deflate compression is enabled on responses `> 1 KB`, with `Cache-Control: public, max-age=31536000, immutable` on hashed `/assets/*` bundles and `no-cache` on `index.html`.

# Legends of the Deep

**Milestone Status:** Frozen at **V25 — The Infinite Voyage (`1.25.0-playtest`)** · Closed Playtest Release  Channel.

**Legends of the Deep** is a browser-based 3D pirate adventure and open-ocean exploration game built with **React 19**, **TypeScript**, **Three.js**, **Tailwind CSS v4**, **Vite 8**, **Express**, and **WebSocket (`ws`)**.

## Core Highlights (V1–V25)

- **3D Open-Ocean Exploration & Sailing:** First/third-person foot exploration, ship helm navigation, wind-aligned sailing, cannons with 4 ammo types, shipboard repairs, boarding combat, underwater diving, and 18 islands across 7 maritime regions.
- **Handcrafted Campaigns & Grand Adventures (V9, V19, V23):** Multi-chapter narrative campaigns, celestial navigation in *The Veil of Stars*, and three multi-stage **Grand Adventures** (*The Crown of Tides*, *The Last Fleet*, *The Hollow King*).
- **Living World Simulation (V24):** Central 4-tier LOD World Simulation Director powering harbor NPC schedules, 9 dynamic settlement states, bounded port market economies, autonomous single-player AI merchant ships, reactive coastal wildlife, and World Memory.
- **The Infinite Voyage Procedural Director (V25):** Deterministic, seed-reproducible procedural voyage generator across 8 mission archetypes plus multi-stage Long Expeditions, validated against real world destinations, objective dependency DAGs, clue consistency, bounded rewards, and V24 live world conditions.
- **Optional Shared Ocean & Community Server (V16–V21):** Same-origin Express + WebSocket server supporting shared sailing sessions, guilds, leaderboards, chat, moderation controls, and playtest feedback/bug reporting. Single-player mode works 100% offline with local 3-slot browser saves.

## Quick Start

### Prerequisites
- Node.js 20+ (or Bun 1.2+)

### Install Dependencies
```bash
npm install
# or
bun install
```

### Run Development Server (Port 3000)
```bash
npm run dev
```
Open `http://localhost:3000` in a WebGL-capable browser. Append `?autostart=1` to jump directly into Tortuga Harbor.

### Build, Type Check & Tests
```bash
# TypeScript strict check
npm run lint

# Run all 148 unit & backend integration tests
npm test

# Production client bundle (outputs to dist/)
npm run build

# Start production server serving dist/ + API/WS on PORT (default 3000)
npm start
```

## Continuous Integration (GitHub Actions)

The CI workflow in [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) runs on `push` and `pull_request` to `main`/`master` (and manually via `workflow_dispatch`) using Node.js 22 on `ubuntu-latest`:

1. `npm ci` (deterministic install from `package-lock.json`)
2. `npm run lint` (`tsc --noEmit`)
3. `npm test` (unit and backend integration test suites via `tsx --test`)
4. `npm run build` (production Vite client bundle to `dist/`)

### CI Scope & Limitations
- **No live browser / WebGL E2E in CI:** Headless browser rendering and WebGL playtest checks are not executed in the GitHub Actions workflow.
- **No deployment step:** The workflow validates build and test readiness only; server deployment and database provisioning remain separate operational steps.
- **Dual lockfiles:** `package-lock.json` (used by `npm ci` in CI) and `bun.lock` (for Bun users) are both tracked—update both if dependencies change.
- **Local workspace git status:** If working from an exported workspace without `.git`, initialize git and push to GitHub to trigger remote workflow runs.

## Environment Configuration

Copy `.env.example` to `.env` for local overrides (never commit `.env`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP and WebSocket server port |
| `DATA_DIR` | `./data` | Local JSON persistence directory for multiplayer/playtest server state |
| `SESSION_SECRET` | *(ephemeral random)* | HMAC signing secret for multiplayer sessions (required in production) |
| `TRUST_PROXY` | `0` | Set to `1` only behind a trusted HTTPS reverse proxy |
| `RELEASE_CHANNEL` | `closed_community_playtest` | `internal_development \| closed_community_playtest \| public_beta \| production` |
| `PLAYTEST_INVITE_CODE` | `""` | Optional invite gate for registration/guest entry |
| `ADMIN_ACCESS_KEY` | `""` | Server-side key protecting `/api/admin/*` operator routes |

## Documentation

- [`AGENT_HANDOFF.md`](./AGENT_HANDOFF.md) — Complete technical handoff guide, architecture map, audit status, and recommended next steps.
- [`docs/V25_INFINITE_VOYAGE.md`](./docs/V25_INFINITE_VOYAGE.md) — V25 Infinite Voyage procedural director specification.
- [`docs/V24_LIVING_WORLD.md`](./docs/V24_LIVING_WORLD.md) — V24 Central World Simulation Director specification.
- [`docs/V23_GREAT_ADVENTURES.md`](./docs/V23_GREAT_ADVENTURES.md) — V23 Grand Adventure Director specification.
- [`docs/DEVELOPER_AND_DEPLOYMENT.md`](./docs/DEVELOPER_AND_DEPLOYMENT.md) — Deployment and operational checklist.
- [`docs/PLAYER_GUIDE.md`](./docs/PLAYER_GUIDE.md) — Controls and gameplay reference.

# Legends of the Deep — Developer, Security & Deployment Guide (`v1.20.0-beta`)

## 1. Architecture Overview
**Legends of the Deep** is a full-stack TypeScript web application combining a Three.js 3D engine, React HUD/modal interface, and an authoritative Express + WebSocket backend:
- **Frontend (`src/`)**: React 19 + TypeScript + Tailwind CSS v4 + Three.js (`WebGLRenderer`, procedural ocean/terrain/sky/vessels, Web Audio synthesis).
- **Pure Simulation & Data (`src/game/`)**: Deterministic physics, combat, economy, diving, fleet warfare, campaigns, Veil of Stars celestial/tide math, save schema migration (`saveSlots.ts`, `simulation.ts`), content registry validation (`contentRegistry.ts`), and version metadata (`version.ts`).
- **Backend (`server.ts`, `server/`)**: Express REST API + two authenticated WebSocket endpoints (`/ws/ocean` for authoritative 10 Hz ocean sessions and `/ws/social` for live social chat & notifications), backed by atomic JSON persistence (`server/store.ts`, `server/communityStore.ts`, `server/reportStore.ts`).

## 2. Build, Test & Run Commands
All commands run from the workspace root:
- **Install dependencies**: `npm install` (or `bun install`)
- **Development server (port 3000)**: `npm run dev` (`tsx server.ts` mounting Vite middleware)
- **Typecheck / Lint**: `npm run lint` (`tsc --noEmit`)
- **Production frontend build**: `npm run build` (`vite build` -> outputs `dist/`)
- **Production server start**: `NODE_ENV=production PORT=3000 npm start` (serves built `dist/` static bundle + `/api/*` + `/ws/*`)
- **Automated unit & integration tests**: `npx --yes tsx --test src/game/*.test.ts server/*.test.ts`

## 3. Environment Variables (`.env.example`)
- `PORT` (default `3000`): HTTP + WebSocket listen port.
- `DATA_DIR` (default `./data`): Directory for atomic JSON persistence (`world-store.json`, `community-store.json`, `playtest-reports.json`). Confined inside workspace root for relative paths.
- `SESSION_SECRET`: High-entropy signing secret (>= 16 chars) for HMAC-SHA256 multiplayer session tokens. **Required for production** so sessions survive restarts and remain cryptographically stable (local dev falls back to an ephemeral 32-byte random secret per boot).
- `TRUST_PROXY` (`"0"` or `"1"`, default `"0"`): Set to `"1"` **only** behind a trusted HTTPS reverse proxy (e.g., Cloud Run, Nginx) so rate limiting uses `X-Forwarded-For` safely. Keep `"0"` when exposed directly to prevent header spoofing.

## 4. Save Data & Migration Architecture
- **Local Saves (`src/game/saveSlots.ts`, `src/game/simulation.ts`)**:
  - 3 independent slots (`Slot 1` preserves the legacy `legends_of_the_deep_save_v1` key for 100% V1–V19 backward compatibility).
  - `writeSaveSlot()` validates serialization before writing and promotes the prior valid primary save into the rolling backup key before updating primary.
  - `parseSaveDataWithRecovery()` sanitizes numeric bounds (gold, reputation, cargo, health) and automatically falls back to the rolling backup if primary JSON is truncated or corrupted.
  - `ErrorBoundary` targets the active slot for backup export and confirmation-gated reset.
- **Server Persistence**: Atomic temp-file write + `fs.renameSync` for `world-store.json`, `community-store.json`, and `playtest-reports.json`.

## 5. Assets, Dependencies & Licensing Audit
- **3D Models, Textures, Shaders, SVG UI & Audio**: 100% original procedural TypeScript/GLSL/Canvas/Web Audio code. Zero external unverified binary models, textures, or sound files.
- **Runtime Dependencies** (verified `0` known vulnerabilities via `bun audit` across 270 packages):
  - `three` (MIT), `react` / `react-dom` (MIT), `@tailwindcss/vite` / `tailwindcss` (MIT), `lucide-react` (ISC), `motion` (MIT), `express` (MIT), `ws` (MIT), `dotenv` (BSD-2-Clause).
- **External Web Fonts (`index.html`)**: Google Fonts (`Cinzel`, `Plus Jakarta Sans`, `JetBrains Mono`) under SIL Open Font License 1.1.

## 6. Deployment, Staging & Rollback Checklist
1. **Pre-Deployment Gate**:
   - Run `npm run lint`, `npm run build`, and `npx --yes tsx --test src/game/*.test.ts server/*.test.ts`.
   - Confirm `GET /api/health` returns `{ ok: true, version: "1.20.0-beta", releaseStage: "PUBLIC BETA" }`.
   - Set `NODE_ENV=production`, a strong `SESSION_SECRET`, and `TRUST_PROXY=1` (if behind HTTPS reverse proxy) in host secrets.
2. **Staging Verification**:
   - Deploy to a staging URL first, verify Title Screen, `?autostart=1`, Graphics presets, Save Slot reload, `/api/health`, Shared Ocean WebSocket connection (`/ws/ocean`), and Social WebSocket (`/ws/social`) over `wss://`.
3. **Rollback Plan**:
   - Back up `DATA_DIR/*.json` before upgrading server code.
   - Keep the previous release container/tag immutable; if an incident occurs, revert to the previous container image and restore the pre-upgrade `DATA_DIR` snapshot. Local browser saves remain forward/backward safe due to schema migration defaults.

## 7. Honest Production Blockers (Why Current Stage = `PUBLIC BETA`)
1. **Managed Database**: Current server persistence uses local JSON files (`DATA_DIR/*.json`), which is suitable for single-instance Closed Playtest / Public Beta but does not support multi-instance horizontal scaling or point-in-time managed backups.
2. **Operator Environment Configuration**: Production `SESSION_SECRET`, HTTPS/TLS termination, and automated server backups must be configured by the operator in the hosting environment before opening to general production traffic.

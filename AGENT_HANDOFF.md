# AGENT HANDOFF — LEGENDS OF THE DEEP (V25 FREEZE)

> **Milestone Freeze Notice:** Feature development on **LEGENDS OF THE DEEP** is officially frozen at **V25 — The Infinite Voyage (`1.25.0-playtest`)**. Do not implement V26 or rebuild existing systems unless explicitly instructed in a new milestone brief. Always treat the actual source code in this repository as the sole source of truth.

---

## A. Project Overview

- **Project Name:** Legends of the Deep
- **Current Version:** `1.25.0-playtest` (`V25` — *The Infinite Voyage*, release stage `CLOSED PLAYTEST`, `saveSchemaVersion: 4`)
- **Description:** A browser-based 3D pirate adventure and open-ocean exploration game featuring on-foot island traversal, wind-driven sailing, naval broadside & boarding combat, treasure digging, underwater diving, faction trade, handcrafted narrative campaigns, Grand Adventures, a central Living World simulation (V24), a deterministic procedural voyage director (V25), and an optional Shared Ocean multiplayer & community server.
- **Actual Technology Stack:**
  - **Frontend:** React `19.0.1`, TypeScript `7.0.2` (`tsc --noEmit`), Vite `8.3.0`, Tailwind CSS `4.3.3` (`@tailwindcss/vite`), Three.js `0.187.0`, `lucide-react`, `motion`
  - **Backend:** Node.js + `tsx`, Express `4.21.2`, WebSocket (`ws` `8.23.0`), `dotenv`
  - **Testing:** Node built-in test runner (`node:test` + `node:assert/strict`) executed via `tsx --test`
- **How to Run:**
  - `npm install` (or `bun install`)
  - `npm run dev` (starts `server.ts` on `http://localhost:3000` with Vite middleware in dev mode)
  - `npm test` (runs all 148 unit & server integration tests)
  - `npm run lint` (`tsc --noEmit`)
  - `npm run build` (`vite build` → `dist/`)

---

## B. Current State (Verified Against Source Code)

### Milestone Frozen At
- **V25: The Infinite Voyage (`1.25.0-playtest`)**

### Working & Verified Systems
- **Core 3D Engine & Gameplay (`src/game/PirateGameEngine.ts`, `worldBuilder.ts`, `simulation.ts`, `models.ts`, `textures.ts`, `audio.ts`):** Foot/helm/cannon controls, wind/sail physics, terrain/dock collisions, digging, sword/pistol/cannon/boarding combat, diving & oxygen management, 3-slot local save persistence with recovery (`saveSlots.ts`).
- **V25 Procedural Voyage Director (`src/game/infiniteVoyage*.ts`, `src/components/InfiniteVoyageBoardView.tsx`):**
  - Deterministic Mulberry32 + FNV-1a seed manager (`infiniteVoyageSeeds.ts`).
  - 8 mission archetypes (`treasure_expedition`, `naval_bounty`, `underwater_salvage`, `merchant_escort`, `lost_expedition`, `monster_contract`, `ancient_mystery`, `emergency_voyage`) + multi-stage Long Expeditions.
  - Destination selector respecting unlocked regions (`frontier.unlockedRegions`), level, diving gear, and anti-repetition.
  - Acyclic objective dependency DAG (`dependsOn`), clue-to-destination consistency validation, bounded rewards with anti-inflation dampening, unique procedural treasure anti-duplication, beginner boss fairness, and handcrafted fallback on validation rejection.
  - Real engine integration: compass bearing, 3D golden destination beacon, arrival proximity, treasure digging, warship/ghost-ship defeat, Abyssal Serpent & Abyssal Guardian monster defeat, diving, NPC dialogue, and trade delivery.
  - Voyage Contract Board (`[J]` → `Infinite Voyages`) with working Category/Difficulty/Region filters, Inspect Charter, Accept/Decline/Refresh, progressive Clue/Hint reveals, field Checkpoint investigation, Abandon, and anti-duplicate Claim Payout.
  - Logbook archive (`[L]` → `Adventures`) displaying active charter seed/clues and completed/abandoned history.
  - Save persistence preserving active charter seed, objectives, and progress verbatim across reloads with V1–V24 backward compatibility.
- **V24 Living World Simulation (`src/game/worldSimulation.ts`, `src/components/WorldIntelligenceView.tsx`):** 4-tier Simulation LOD, harbor NPC routines, 9 settlement states, bounded market shortage modifiers, autonomous single-player AI merchant vessels, reactive coastal wildlife, local harbor opportunities, World Memory, and bounded offline catch-up.
- **V23 Grand Adventures (`src/game/adventureDirector.ts`, `adventureDefinitions.ts`, `AdventureBoardView.tsx`, `AdventureEncounterModal.tsx`):** 3 multi-stage expeditions (*The Crown of Tides*, *The Last Fleet*, *The Hollow King*) with preparation checks, puzzles, branching choices, and 3-phase tactical bosses.
- **V1–V22 Systems:** Story campaign (`campaign.ts`), Pirate Society & factions (`society.ts`), Frontier & diving (`frontier.ts`), Far Meridian (`meridian.ts`), Fleet & Fortresses (`fleet.ts`), Endless Abyss (`abyss.ts`), Seven Seas Diplomacy (`sevenSeas.ts`), Veil of Stars modular expansion (`veilOfStars.ts`, `expansionPack.ts`), Content Registry validation (`contentRegistry.ts`), Onboarding & Release QA (`onboarding.ts`, `version.ts`, `communityLaunchData.ts`).
- **Backend Server (`server.ts`, `server/*.ts`):** Express + WebSocket (`/ws`, `/ws/social`), `scrypt` password hashing, HMAC session tokens, guest mode, guilds, leaderboards, feedback/bug report triage, and `/api/health`.

### Partial Systems & Honest Scope Boundaries
- **V25 World Event Integration (`PARTIAL`):** `detectWorldSimulationTrigger()` in `src/game/infiniteVoyageDirector.ts` reacts directly to live V24 `worldSim` disrupted routes, port shortages/damage, high pirate threat, and weather (`worldSim.lastWeather`), and grants V5 faction reputation (`society.reputation`), but does **not** currently read V10 `livingWorld.activeEvents` or `livingWorld.activeFestivalId` when generating charters.
- **V25 Dynamic Encounter Spawning (`PARTIAL`):** `VoyageEncounterConfig` defines typed encounter metadata (enemy count, ship class, creature kind, threat rating) shown on the board and archived in history, and existing world warships/ghost ships/serpent/guardian/treasure guards advance objectives—however, accepting a procedural voyage does **not** dynamically instantiate bespoke temporary 3D enemy ships or sea monsters exclusively at the charter's coordinates.
- **V25 Single-Player Scope:** Procedural voyages are single-player local contracts built from modular templates and world tables; they are not synchronized online multiplayer world events.

### Known Issues & Technical Limitations
1. **Local JSON Backend Persistence:** Multiplayer accounts, guilds, leaderboards, and playtest reports persist in atomic local JSON files (`data/*.json`). A managed external database and persistent `SESSION_SECRET` are required before advancing beyond Closed Playtest to Production.
2. **No Email Provider:** Self-service password reset is not implemented.
3. **Engine Monolith Size:** `src/game/PirateGameEngine.ts` (~13,130 lines) centralizes Three.js rendering, physics, combat, input, and HUD snapshots; edits must be surgical and verified with `tsc --noEmit` + `vite build`.
4. **WebGL Audio Policy Warnings:** Headless or fresh browser loads emit standard browser autoplay warnings for `AudioContext` until the first user gesture (0 console errors).
5. **GitHub Repository & CI Verification Status:** The public GitHub repository (`AQYV999/legends-of-the-deep`, default branch `main`) has already been created, V25 remains frozen, and the GitHub Actions CI workflow (`.github/workflows/ci.yml`) has been added. GitHub-hosted CI verification is pending until the `chore/v25-handoff-ci` branch is pushed.

---

## C. Project Architecture

### Folder Structure
```text
/
├── AGENT_HANDOFF.md          # This handoff document
├── README.md                 # Setup, commands, and environment guide
├── index.html                # SPA HTML entry point
├── metadata.json             # AI Studio applet metadata & capabilities
├── package.json              # Scripts & dependencies (v1.25.0)
├── bun.lock                  # Dependency lockfile
├── tsconfig.json             # TypeScript compiler configuration
├── vite.config.ts            # Vite 8 + React + Tailwind v4 config
├── .env.example              # Safe environment variable template
├── .gitignore                # Excludes node_modules, dist, .env*, data/*.json, .playwright-cli
├── server.ts                 # Express + WebSocket + Vite dev middleware entry point
├── server/                   # Backend services, stores, routes, and integration tests
│   ├── auth.ts               # Scrypt hashing & HMAC session signing
│   ├── communityRoutes.ts    # Guilds, friends, chat, leaderboards, safety endpoints
│   ├── communityService.ts   # Community domain logic & guild voyages
│   ├── communityStore.ts     # Atomic JSON persistence for community state
│   ├── oceanWorld.ts         # Authoritative 20Hz Shared Ocean WebSocket simulation
│   ├── releaseConfig.ts      # Release channel gating, launch gates & admin auth
│   ├── reportStore.ts        # Feedback & bug report storage and validation
│   ├── store.ts              # Player account & shared world JSON store
│   └── *.test.ts             # Backend integration tests
├── src/
│   ├── main.tsx              # React 19 entry point
│   ├── App.tsx               # Top-level UI router, modal orchestration & engine ref
│   ├── index.css             # Global Tailwind CSS v4 styles
│   ├── shared/               # Shared client/server TypeScript contracts
│   │   ├── communityTypes.ts
│   │   ├── multiplayerTypes.ts
│   │   └── releaseTypes.ts
│   ├── components/           # HUD & modal UI components (28 files + community/)
│   │   ├── GameHud.tsx
│   │   ├── GamePanels.tsx          # Includes QuestLogModal ([J]) with 3 tabs
│   │   ├── InfiniteVoyageBoardView.tsx  # V25 procedural contract board UI
│   │   ├── AdventureBoardView.tsx       # V23 Grand Adventures board UI
│   │   ├── WorldIntelligenceView.tsx    # V24 Living World UI
│   │   ├── LogbookModal.tsx             # [L] Exploration, Adventures & V25 Archive
│   │   ├── LivingOceanModal.tsx         # [U] World Almanac & World Intelligence
│   │   └── community/                   # [8] Pirate Assembly & Release Ops tabs
│   └── game/                 # Core 3D engine, gameplay domains & unit tests
│       ├── PirateGameEngine.ts     # Main Three.js loop, physics, combat, HUD snapshot emitter
│       ├── types.ts                # Canonical ProgressionState & HudSnapshot types
│       ├── constants.ts            # Islands, NPCs, Quests, Ship Upgrades, createInitialProgression()
│       ├── simulation.ts           # Physics, save parsing/migration (parseSaveData)
│       ├── saveSlots.ts            # 3-slot localStorage persistence & backup export/import
│       ├── contentRegistry.ts      # Cross-table validation for all V1–V25 content
│       ├── version.ts              # GAME_VERSION_INFO (1.25.0-playtest / V25) & changelogs
│       ├── infiniteVoyageTypes.ts      # V25 pure TypeScript types
│       ├── infiniteVoyageSeeds.ts      # V25 deterministic FNV-1a + Mulberry32 PRNG
│       ├── infiniteVoyageTemplates.ts  # V25 destinations, 8 archetypes, treasures & validator
│       ├── infiniteVoyageDirector.ts   # V25 director lifecycle, progression & sanitizer
│       ├── worldSimulation*.ts         # V24 central world simulation
│       ├── adventure*.ts               # V23 Grand Adventures
│       └── *.test.ts                   # Unit test suites (including v25InfiniteVoyage.test.ts)
├── docs/                     # Milestone design & operational documentation
├── data/                     # Runtime local JSON storage (ignored by git)
└── public/                   # Static assets (`favicon.ico`)
```

### Data Flow & State Management
1. **Single Source of Truth in Client Gameplay:** `PirateGameEngine` holds mutable `this.progression: ProgressionState` and Three.js scene state.
2. **UI Updates:** Engine actions mutate `this.progression`, persist via `this.saveProgress()` (throttled/immediate `localStorage` save slot write), and emit a cloned `HudSnapshot` to `src/App.tsx`.
3. **React Modals:** Purely presentational/controlled views reading `hud` and invoking typed action methods on `engineRef.current` (e.g., `acceptInfiniteVoyageAction`, `claimInfiniteVoyageRewardAction`).
4. **Save & Migration Pipeline:** `src/game/saveSlots.ts` stores JSON payloads across slots 1–3; `parseSaveData()` in `src/game/simulation.ts` runs per-subsystem sanitizers (`sanitizeWorldSimulationState`, `sanitizeInfiniteVoyageState`, `sanitizeAdventureState`, etc.) so all V1–V24 saves upgrade safely without data loss or active-voyage regeneration.
5. **Backend Integration:** `server.ts` mounts Express API routes (`/api/health`, `/api/auth/*`, `/api/community/*`, `/api/feedback/*`, `/api/admin/*`) and WebSocket servers (`/ws`, `/ws/social`) alongside `vite.middlewares` in dev or static `dist/` in production.

---

## D. Development Instructions

```bash
# 1. Install dependencies (uses bun.lock or npm)
npm install

# 2. Run local dev server (Express + WebSocket + Vite middleware on port 3000)
npm run dev

# 3. TypeScript check (zero errors required)
npm run lint

# 4. Run full unit + server integration test suite (148 tests)
npm test

# 5. Production build (outputs static client bundle to dist/)
npm run build

# 6. Production run (serves dist/ + API/WS on PORT)
npm start
```

### Environment Notes
- Reference `.env.example` for all supported variables.
- Never commit `.env`, credentials, or runtime files in `data/*.json`.
- For production deployment, set `SESSION_SECRET` (32+ random bytes), `ADMIN_ACCESS_KEY` (if enabling `/api/admin/*`), `TRUST_PROXY=1` behind HTTPS reverse proxies, and replace local JSON storage (`server/store.ts`, `server/communityStore.ts`, `server/reportStore.ts`) with a managed database.

---

## E. Agent Handoff Notes

1. **Frozen Milestone:** The project is frozen at **V25: The Infinite Voyage (`1.25.0-playtest`)**. Do not start V26 or expand gameplay scope unless explicitly asked.
2. **Do Not Rebuild Working Systems:** The 3D engine, V1–V25 gameplay directors, save migration pipeline, and test suite all compile cleanly and pass 148/148 tests. Prefer surgical edits.
3. **Verify Before Assuming:** Never assume a feature from an earlier prompt exists—read the actual files in `src/game/`, `src/components/`, and `server/`.
4. **Avoid Circular Imports:** Keep `*Types.ts` files `import type`-only. Never import `constants.ts` inside modules that `constants.ts` imports (`createInitialProgression()`). Cross-validate static tables inside `src/game/contentRegistry.ts`.
5. **Preserve Save Compatibility:** Any future change to `ProgressionState` must add a backward-compatible sanitizer in `parseSaveData()` (`src/game/simulation.ts`) and preserve active V25 voyage seeds without silent regeneration.
6. **Work Incrementally & Verify:** After every meaningful edit, run `npm run lint`, `npm test`, `npm run build`, and live browser checks when UI/runtime behavior changes.

---

## F. Recommended Next Steps (For Future Milestones — Not Started)

1. **GitHub CI Verification & PR Merge:** Push `chore/v25-handoff-ci` to `AQYV999/legends-of-the-deep` (default branch `main`) and verify the GitHub Actions CI workflow (`.github/workflows/ci.yml` running `npm run lint`, `npm test`, and `npm run build`) passes on GitHub-hosted runners before merging.
2. **Managed Database Migration (Production Gate):** Replace local JSON persistence in `server/store.ts`, `server/communityStore.ts`, and `server/reportStore.ts` with PostgreSQL/Cloud SQL or Firestore before moving `RELEASE_CHANNEL` to `production`.
3. **V25 Dynamic Encounter Spawning (Optional Polish):** Spawn dedicated temporary enemy vessels or sea-creature encounters near the active Infinite Voyage waypoint when a `naval_bounty` or `monster_contract` is accepted, instead of relying solely on ambient fleet/boss spawns.
4. **V25 × V10 World Event Trigger Hook:** Extend `detectWorldSimulationTrigger()` in `src/game/infiniteVoyageDirector.ts` to also inspect `progression.livingWorld.activeEvents` and `activeFestivalId`.
5. **Gradual Modularization of `PirateGameEngine.ts`:** Extract self-contained subsystems (e.g., combat projectile loop, HUD snapshot builder) into dedicated helper modules only when touching those areas, keeping tests green at each step.

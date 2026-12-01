# LEGENDS OF THE DEEP — V25: THE INFINITE VOYAGE (`1.25.0-playtest`)

## Architecture Overview

V25 introduces **The Infinite Voyage Director**, a modular, deterministic, strictly validated procedural voyage engine built directly into the existing quest board (`[J]`), Captain's Logbook (`[L]`), compass heading, 3D destination beacon, V24 World Simulation state, and V1–V24 save persistence.

### Core Modules
1. **`src/game/infiniteVoyageTypes.ts`**: Pure TypeScript interfaces (`import type` only, zero circular dependencies) covering archetypes, difficulties, objective dependency DAG steps, clues, encounters, procedural treasures, contracts, validation issues, failure diagnostics, and HUD summary.
2. **`src/game/infiniteVoyageSeeds.ts` (`SEED_MANAGER`)**: Deterministic 32-bit FNV-1a hashing + Mulberry32 PRNG + formatted seed IDs (`IV-<TAG>-D<DAY>-<SEQ>-<CHK>`). Identical seeds with identical player context reproduce identical charters; distinct seeds generate meaningful variation.
3. **`src/game/infiniteVoyageTemplates.ts`**:
   - **`VOYAGE_DESTINATIONS`** & **`VOYAGE_ISSUER_NPCS`**: Canonical playable locations and harbor NPCs cross-validated inside `src/game/contentRegistry.ts` against `ISLANDS`, `UNDERWATER_SITES`, `ABYSSAL_LAIR`, and `HARBOR_NPCS`.
   - **`MISSION_ARCHETYPES`**: 8 distinct playable archetypes (`treasure_expedition`, `naval_bounty`, `underwater_salvage`, `merchant_escort`, `lost_expedition`, `monster_contract`, `ancient_mystery`, `emergency_voyage`) plus multi-stage **Long Expeditions** (4–5 required dependent steps + optional bonus objective).
   - **`DESTINATION_SELECTOR` (`selectValidDestination`)**: Respects unlocked regions (`frontier.unlockedRegions`), player level, diving gear ownership, and recent-destination anti-repetition.
   - **`OBJECTIVE_BUILDER` (`buildObjectiveChainAndClues`)**: Builds acyclic dependency chains (`dependsOn`), matching destination clues (`written`, `visual`, `navigation`, `celestial`, `npc_rumor`, `shipwreck_evidence`, `underwater`), and optional bonus objectives.
   - **`ENCOUNTER_SELECTOR` (`selectEncounterConfig`)**: Scales encounters by difficulty and environmental conditions while forbidding boss encounters on Beginner voyages.
   - **`REWARD_VALIDATOR` (`computeValidatedRewards` & `selectProceduralTreasure`)**: Enforces per-difficulty gold/XP/plank caps, gradual diminishing returns against runaway inflation, and unique-relic anti-duplication.
   - **`MISSION_VALIDATOR` (`validateGeneratedContract`)**: Rejects nonexistent destinations, locked regions, unknown NPCs, missing/cyclic dependencies, mismatched clues, out-of-bounds rewards, unfair Beginner bosses, or story-ID collisions, logging diagnostics (`generationFailures`) and falling back to `buildHandcraftedFallbackContract`.
4. **`src/game/infiniteVoyageDirector.ts` (`VOYAGE_DIRECTOR`)**:
   - Inspects live V24 `worldSim` routes, settlement shortages/damage, and weather to generate reactive harbor dispatches.
   - Manages full lifecycle: board refresh, accept, decline, progressive hint reveal, real gameplay progression (`reach_location`, `talk_npc`, `dig_treasure`, `defeat_warship`, `underwater_dive`, `defeat_monster`, `trade_delivery`, `inspect_checkpoint`), safe abandon, anti-duplicate reward claim, and permanent `history` logging.
   - Backward-compatible save sanitizer (`sanitizeInfiniteVoyageState`) preserves active voyage seeds and objective progress across reloads without ever regenerating an active charter.

## UI Integration
- **Voyage Contracts `[J]` -> `Infinite Voyages` (`src/components/InfiniteVoyageBoardView.tsx`)**: Category, Difficulty, and Region filters, Inspect Charter details, deterministic seed readout, progressive clue reveals, field checkpoint investigation, and safe Abandon / Claim controls.
- **Captain's Logbook `[L]` -> `Adventures` (`src/components/LogbookModal.tsx`)**: Displays active charter seed & clue count alongside the permanent Infinite Voyage Expedition Archive.

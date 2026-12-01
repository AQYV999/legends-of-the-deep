# Legends of the Deep — V23: The Great Adventures

## Overview
**V23 (1.23.0-playtest)** introduces **The Grand Adventure Director**, a multi-stage pirate expedition architecture integrated cleanly into existing Voyage Contracts (`[J]`), Captain's Logbook (`[L]`), ship compass navigation, temporary 3D destination beacons, naval warfare, underwater diving, salvage, faction diplomacy, multi-slot local saves, and optional cooperative Pirate Assembly Guild Voyages.

## Core Architecture
- **`src/game/adventureTypes.ts`**: Type contracts for Grand Adventures, lifecycle states (`available`, `preparation`, `in_progress`, `final_encounter`, `completed`, `failed`, `abandoned`), puzzles, branching decisions, 3-phase tactical bosses, seeded variations, Adventure Journal entries, and HUD summaries.
- **`src/game/adventureDefinitions.ts`**: Handcrafted definitions for all three Grand Adventures with validated world coordinates aligned to `ISLANDS`, `HARBOR_NPCS`, and `ABYSS_BIOMES`.
- **`src/game/adventureDirector.ts`**: Pure state machine & execution engine governing preparation checks, deterministic seeded variation selection, real gameplay progression hooks (`onAdventureNpcTalked`, `onAdventureLocationUpdated`, `onAdventureCombatProgress`, `onAdventureSalvageOrRelic`), puzzle validation, branching decision consequences, 3-phase tactical boss turns, anti-duplicate completion rewards, and V1–V22 save migration (`sanitizeAdventureState`).
- **`src/game/PirateGameEngine.ts`**: Integrates live compass bearing guidance, a temporary 3D golden beacon ring/pillar at active adventure waypoints, periodic world/dive-depth checks, NPC/combat/salvage hooks, and public UI action methods.
- **`src/components/AdventureBoardView.tsx`** & **`src/components/AdventureEncounterModal.tsx`**: Nautical parchment Grand Adventure Board (inside `[J] -> Grand Adventures`) and interactive Encounter Modal for puzzles, branching decisions, and 3-phase boss duels.
- **`src/components/LogbookModal.tsx`**: Adds the `Adventures` tab (`[L] -> Adventures`) displaying the chronological Adventure Journal, discovered clues, met characters, recorded choices, and earned rewards.

## The Three Grand Adventures
1. **The Crown of Tides (6 Stages — Challenging)**
   - Harbor investigation with Barnaby Goldtooth & archaeological symbol deduction puzzle (`Tortuga Harbor`).
   - Abandoned navigation station azimuth sequence puzzle (`The Misty Island`).
   - Rival Expedition confrontation with Captain Corvus Veyne (`Coral Veil` — 3-way choice: Negotiate, Outmaneuver, or Confront).
   - Deep underwater dive beneath `-6m` (`The Sunken Gardens`).
   - 3-phase boss encounter against **The Tidal Guardian** (`Drowned Cathedral Vault Approach`).
   - Final 4-way faction-impacting decision (`PRESERVE`, `TRADE`, `SEAL`, `KEEP`).
2. **The Last Fleet (8 Stages — Perilous)**
   - Watchtower sighting briefing with Captain Vance (`Tortuga Harbor`), derelict ship investigation (`Forgotten Fortress`), fog lantern cadence sequence puzzle (`Whispering Cove`), hostile naval picket & ambush combat stages (warship/ghost-ship defeats), storm flagship approach, 3-phase naval duel against **The Ghost Admiral**, and a 2-way historical chronicle choice.
3. **The Hollow King (9 Stages — Legendary)**
   - Drowned Epitaph briefing with Vespera of the Deep, deep-sea diving readiness with Maren Ironhull, Blackwater Trench (`-8m+`) & Leviathan Graveyard (`-6m+`) dives, relic/salvage recovery, predator approach, underwater conduit sequence puzzle, 3-phase abyssal battle against **The Hollow King's Sentinel**, and a 2-way conclusion tied directly to *The Forgotten Legacy*.

## Save Compatibility & Community Co-op
- **100% V1–V22 Save Compatibility**: `parseSaveData()` runs `sanitizeAdventureState()` automatically so existing local saves upgrade seamlessly without losing gold, ships, upgrades, or quests.
- **No Arbitrary Skip Buttons**: Puzzles, decisions, and boss encounters require physically reaching the stage destination or speaking with the target NPC; ordinary defeat in a boss encounter retreats safely without deleting player gold or ships.
- **Optional Cooperative Guild Voyages**: Added `guild_crown_expedition` and `guild_ghost_fleet_hunt` to `src/shared/communityTypes.ts` for online guilds in The Pirate Assembly.

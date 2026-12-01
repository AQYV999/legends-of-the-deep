# Legends of the Deep — V24: The Living World (`1.24.0-playtest`)

## Architecture Overview

V24 introduces the **Central World Simulation Director** (`src/game/worldSimulation.ts`, `src/game/worldSimulationTypes.ts`), connecting the existing harbor NPCs, 9 canonical ports, port markets (`society.ts`), dynamic weather/day-night cycles, world events (`livingWorld.ts`), coastal/marine wildlife, and player impact into one persistent, performance-disciplined single-player living world.

## Simulation Levels of Detail (4-Tier LOD)

All living world entities are updated through a single centralized `1.0s` interval inside `PirateGameEngine.updateWorldSimulationDirector()` — zero per-NPC browser timers and zero per-frame economic calculations:

- **LOD 0 — Active Player Area (`<= 95m`)**: Full 3D NPC routine navigation and activity animations, reactive beach sand crabs & shallow fish, nearby autonomous AI merchant ship (`The Golden Nautilus`) physical steering, and contextual harbor dialogue.
- **LOD 1 — Visible Regional Area (`<= 320m`)**: Simplified ship transit and regional settlement/weather updates.
- **LOD 2 — Distant Region (same region)**: Abstract merchant cargo transit, route security shifts, and settlement supply balances.
- **LOD 3 — Inactive World (other regions)**: Lightweight state persistence and bounded offline catch-up on save reload.

## Key Systems Implemented

1. **World Time & Schedule Model**: `morning` (`06:00–10:00`), `daytime` (`10:00–14:00`), `afternoon` (`14:00–18:00`), `evening` (`18:00–21:00`), and `night` (`21:00–06:00`) drive 13 living harbor NPC schedules (all 8 Tortuga Harbor citizens plus 5 frontier harbor anchors) with weather shelter behavior during storms and alert/festival adaptations.
2. **Dynamic Settlement States**: All 9 `PORT_ORDER` settlements track bounded `prosperity`, `security`, `foodSupply`, `materialSupply`, `tradingActivity`, `populationActivity`, `merchantAvailability`, `factionInfluence`, and `condition` (`prosperous | stable | shortage | military_alert | damaged | festival`). Bounded price multipliers (`0.88–1.24`) feed directly into `getPortGoodQuote()`.
3. **Autonomous AI Merchant Traffic & Supply Chain**: Five bounded AI NPC merchant vessels (explicitly labeled as single-player autonomous AI NPC traffic) sail port-to-port legs, slow in storms, react to low-security routes with disruption cooldowns, and deliver clamped cargo (`0..36`) into real `society.portMarkets`.
4. **Wildlife & Marine Ecosystems**: Four biome zones (`coastal`, `shallow`, `open_ocean`, `deep_ocean`) react to weather and time of day, shoreline crabs flee nearby player steps, leaping fish scatter near ships/storms, and naturalist observations award one-time discovery XP.
5. **Dynamic Local Opportunities & World Memory**: Interactive local harbor contracts (such as Tortuga outer pier repair using Oak Planks, Golden Cove food shortage relief, and trade-lane raider patrol) persistently update settlement prosperity, supplies, route security, and the persistent World Memory Chronicle.
6. **Bounded Offline Catch-Up & Save Compatibility**: `sanitizeWorldSimulationState()` + `applyBoundedOfflineCatchUp()` guarantee 100% V1–V23 backward compatibility while capping offline catch-up to at most 2 mild normalization steps regardless of elapsed absence.

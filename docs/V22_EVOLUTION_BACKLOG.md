# LEGENDS OF THE DEEP — V22: THE EVOLUTION
## Evidence Audit, Prioritized Improvement Backlog & Change Log

**Release**: `v1.22.0-playtest` (Milestone V22 — The Evolution)  
**Date**: 2026-11-29  
**Save Compatibility**: 100% backward-compatible with V1–V21 local browser saves (Save Slots 1–3 + rolling backup recovery) and existing multiplayer accounts.

---

## 1. Evidence Sources & Honest Audit Status

| Evidence Channel | Actual Count Found in Workspace | Classification |
| --- | --- | --- |
| External Player Feedback (`/data/playtest-reports.json`) | **0 external submissions** (`/data` directory empty) | `PLAYER FEEDBACK` |
| External Player Bug Reports (`/data/playtest-reports.json`) | **0 external submissions** | `PLAYER FEEDBACK` |
| Registered Multiplayer Accounts (`/data/world-store.json`) | **0 external accounts** | `PLAYER FEEDBACK` |
| Direct Source Audit & Automated Unit Test Verification | **9 verified code/balance defects & gaps identified** | `INTERNAL TEST FINDING` |
| UX & Long-Term Progression Analysis | **5 high-leverage player-clarity & replayability opportunities** | `DEVELOPER INFERENCE` |

> **Honesty Commitment**: Zero player quotes, player counts, or playtest reports were invented for V22. Every item below is explicitly tagged with its true evidence source.

---

## 2. Prioritized Improvement Backlog (P0–P3)

### P0 — Critical Gameplay & Integrity Fixes
1. **[INTERNAL TEST FINDING] Broken Settlement NPC Quest Links (`GamePanels.tsx`)**
   - *Finding*: 5 NPCs across Palm Haven, Crownfall Harbor, and Ashen Outpost offered hardcoded quest IDs that did not exist in `QUESTS`, leaving players unable to accept settlement quests cleanly.
   - *V22 Fix*: Created canonical `SETTLEMENT_NPC_QUEST_MAP` in `src/game/constants.ts`, wired `GamePanels.tsx` to use it, and enforced schema validation in `src/game/contentRegistry.ts`.
   - *Status*: **Implemented & Unit-Tested**.
2. **[INTERNAL TEST FINDING] Missing New Haven Expedition Camp NPC Handlers (`GamePanels.tsx`)**
   - *Finding*: `newhaven_expedition_master`, `newhaven_trader`, and `newhaven_archivist` existed in `HARBOR_NPCS` without dedicated modal branches in `NpcModal`.
   - *V22 Fix*: Implemented full interactive views for all 3 New Haven NPCs (frontier quest board, treasure turn-in, diving suit/bell gear, and Mastery/New Horizons navigation).
   - *Status*: **Implemented & Verified**.
3. **[INTERNAL TEST FINDING] Buried Treasure Hold Capacity Ignored Equipment Bonuses (`simulation.ts`)**
   - *Finding*: `collectTreasure()` called `getUpgradeStats(progression.upgrades)` without passing `progression`, ignoring ship equipment `treasureSlotBonus`.
   - *V22 Fix*: Updated `collectTreasure()` to call `getUpgradeStats(progression.upgrades, progression)`.
   - *Status*: **Implemented & Unit-Tested**.

### P1 — High-Impact Progression, Economy & UI Clarity
4. **[INTERNAL TEST FINDING] Trade Routes Disagreed with Live Port Market Quotes (`society.ts`, `SocietyModal.tsx`)**
   - *Finding*: `computeTradeRoutes()` used static base prices while `Port Market` used live Living World / Fleet Blockade / Seven Seas modifiers.
   - *V22 Fix*: Synced `computeTradeRoutes()` with live price modifiers and added `getBestSellPortForGood()` so both Port Market and Captain Inventory [I] display accurate Best Sell Port and Est. Profit hints.
   - *Status*: **Implemented & Unit-Tested**.
5. **[INTERNAL TEST FINDING] Ship Class Level Inversion & Astral Weave Sail Inversion (`navalCombat.ts`, `constants.ts`)**
   - *Finding*: `galleon` required Level 4 while stronger `iron_tide` / `meridian` unlocked at Level 3; `sail_astral_weave` cost 1,450 Gold yet gave `+28%` speed vs cheaper `sails_sovereign` (`+30%`).
   - *V22 Fix*: Set `galleon.minLevel = 3`, `iron_tide.minLevel = 4`, `meridian.minLevel = 4`; rebalanced `sail_astral_weave` to `sailBonus: 1.34` (`+34% speed`, Tier 4).
   - *Status*: **Implemented & Unit-Tested**.
6. **[INTERNAL TEST FINDING] Captain Rank Cap Stalled Early at Level 6 (`constants.ts`)**
   - *Finding*: Endgame players stopped gaining Captain Ranks at 2,450 XP despite extensive late-game activities.
   - *V22 Fix*: Preserved Levels 1–6 thresholds identically and added Level 7 (Dread Commodore — 3,600 XP), Level 8 (Sovereign of the Seven Seas — 5,400 XP), and Level 9 (Eternal Legend — 7,800 XP).
   - *Status*: **Implemented & Unit-Tested**.
7. **[INTERNAL TEST FINDING] Hardcoded Quest Cosmetic Label (`GamePanels.tsx`)**
   - *Finding*: `QuestLogModal` printed `' · Unlocks Abyssal Banner'` for every cosmetic quest reward regardless of actual `rewardCosmeticId`.
   - *V22 Fix*: Resolved the true item label from `SHIP_UPGRADES` and added Quest Status filters (`All`, `Open`, `Completed`).
   - *Status*: **Implemented & Verified**.
8. **[DEVELOPER INFERENCE] Shipyard Decision Clarity & Port Market Filtering (`GamePanels.tsx`, `SocietyModal.tsx`)**
   - *V22 Improvement*: Added live stat delta comparisons (`+Speed`, `+Hull`, `+Cannons`, `+Hold`) in Shipyard against currently equipped ship/upgrades, plus Port Market filters (`All Goods`, `Surplus`, `High Demand`, `In My Hold`).
   - *Status*: **Implemented & Verified**.

### P2 — Content Refresh, Adaptive Guidance & Feedback Lifecycle
9. **[DEVELOPER INFERENCE] Content Refresh — The Captain's New Horizons (`newHorizons.ts`, `PirateGameEngine.ts`, `LegendsMasteryModal.tsx`)**
   - *V22 Addition*: 6 optional, multi-step playable activities (The Lost Cargo Run, The Hunter's Mark, The Forgotten Lighthouse, The Deep Current, The Last Convoy, The Mysterious Cartographer) integrated into real gameplay hooks with anti-duplicate reward claims and zero manipulative timers.
   - *Status*: **Implemented & Unit-Tested**.
10. **[DEVELOPER INFERENCE] Adaptive Recommendations + Restore Dismissed (`endgame.ts`, `LegendsMasteryModal.tsx`)**
    - *V22 Improvement*: Expanded Captain Recommendations to surface claimable New Horizons, affordable Ship Classes/Upgrades, and unexplored regions, plus a one-click `Restore Dismissed` control.
    - *Status*: **Implemented & Unit-Tested**.
11. **[DEVELOPER INFERENCE] Feedback Response Lifecycle (`releaseTypes.ts`, `reportStore.ts`, `server.ts`, `ReleaseOpsTab.tsx`, `LaunchNewsTab.tsx`)**
    - *V22 Improvement*: Added `planned` and `declined` triage statuses, `publicChangeNote` fields, and a sanitized public **Developer Responses & Change Explanations** feed in Community Hub [8] -> Launch & News.
    - *Status*: **Implemented & Unit-Tested**.
12. **[DEVELOPER INFERENCE] Safe Controlled Experiment Registry (`featureFlags.ts`)**
    - *V22 Improvement*: Added developer-gated `CONTROLLED_EXPERIMENTS` and `resolveExperimentVariant()` defaulting safely to `'control'` for public players without changing fair gameplay balance.
    - *Status*: **Implemented & Unit-Tested**.

### P3 — Deferred / External Infrastructure Dependencies
13. **[INTERNAL TEST FINDING] External Managed Database & Persistent Production Secrets**
    - *Status*: **Blocked on External Hosting Provisioning** — Current playtest persistence uses atomic local JSON files (`data/*.json`); external PostgreSQL/Firestore + persistent `SESSION_SECRET` + `ADMIN_ACCESS_KEY` remain required before switching `RELEASE_CHANNEL=production`.
14. **[INTERNAL TEST FINDING] Automated Email Password Recovery**
    - *Status*: **Blocked on External Email Provider** — No SMTP/email provider is configured; honest guidance remains displayed in Account & Support panels.

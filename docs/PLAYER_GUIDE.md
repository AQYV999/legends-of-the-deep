# Legends of the Deep — Player Guide & Playtest Package (`v1.20.0-beta`)

Welcome to **Legends of the Deep**, a browser-based 3D open-ocean pirate adventure spanning the Seven Seas and The Veil of Stars.

## 1. Getting Started & First Voyage
1. Launch the game and click **Play Solo** (or **Continue Voyage** if you have an existing local save).
2. Follow the optional 8-step **Your First Voyage** onboarding sequence at Tortuga Harbor—from captain naming and speaking with harbor NPCs to boarding *The Seafarer*, raising anchor, discovering Skull Island, unearthing buried treasure, and selling loot at port.
3. Open the searchable in-game **Captain's Handbook** anytime with `[?]` or from the Pause menu (`[Esc]`).

## 2. Controls Reference
### On Foot & Underwater Diving
- **Move / Swim**: `W` `A` `S` `D`
- **Look / Aim**: Mouse (click canvas to lock pointer; `Esc` releases pointer)
- **Sprint**: `Shift`
- **Jump / Swim Up / Surface**: `Space`
- **Dive / Descend**: `C` or `Ctrl`
- **Interact / Board / Dig**: `E`
- **Cutlass / Flintlock Attack**: Left Click (`1` Cutlass, `2` Flintlock, `R` Reload)
- **Parry / Block**: Right Click
- **Heal (Grog Provisions)**: `V`
- **Lantern**: `F` · **Spyglass**: `Z` · **Abyssal Sonar**: `X`

### Ship Command & Naval Combat
- **Raise / Lower Sails**: `W` / `S`
- **Steer Rudder**: `A` / `D`
- **Drop / Raise Anchor**: `Space`
- **Fire Broadsides**: Left Click or `Space` (while at cannons)
- **Switch Ammunition**: `1` Standard, `2` Chain Shot, `3` Incendiary, `4` Heavy Iron, or `Q` cycle
- **Damage Control**: `H` Patch Leaks · `X` Douse Fire · `B` Bail Water (when flooded)
- **Board / Ring Ship Bell**: `G` · **Switch Station Role**: `F1`–`F4`

### Ledgers, Maps & Social Panels
- **`M`** World Map & Navigation · **`I`** Captain Inventory & Hold · **`J`** Voyages & Quests
- **`N`** Factions, Trade & Bounties · **`K`** Crew & Ship Roster · **`L`** Discovery Logbook
- **`O`** Story Campaign · **`U`** Living Ocean Events · **`Y`** Captain Mastery & Endgame
- **`T`** Fleet Warfare & Sieges · **`B`** Abyssal Diving Ledger · **`7`** Seven Seas Diplomacy
- **`8`** Pirate Assembly & Community Hub · **`9`** Astral Compass & Veil of Stars
- **`P`** Shared Ocean Multiplayer Lobby · **`?`** Captain's Handbook · **`Esc`** Pause & Settings

## 3. Core Gameplay Pillars
- **Sailing & Weather**: Trim sails relative to the live wind arrow for maximum speed. Storms increase wave swell and fog; use Tortuga or any friendly port to repair and restock.
- **Exploration & Treasure**: Chart islands across the Seven Seas, Far Meridian, and the eastern **Veil of Stars** (guided by constellations and predictable lunar tides via `[9]`). Use treasure maps, spyglass cues, and shovels to dig buried chests.
- **Combat & Fleet Warfare**: Fight island skeletons, rival pirate vessels, naval blockades, coastal fortresses, and ocean bosses. Recruit allied warships and command formations via `[T]`.
- **Deep-Sea Diving**: Equip upgraded diving suits and oxygen gear (`[B]`) to explore sunken wrecks, thermal vents, and ancient ruins while monitoring oxygen and depth pressure.
- **Shared Ocean Multiplayer & Community**: Join public or invite-only Shared Ocean sessions (`[P]`) and collaborate with friends, parties, and guilds via the Pirate Assembly (`[8]`) when connected to the same-origin game server.

## 4. Save Safety & Troubleshooting
- **3 Local Save Slots**: Managed in `Settings -> World & Save` with automatic rolling backup protection if a save write is interrupted.
- **Backup Export/Import**: Export your voyage as a `.json` file at any time and re-import it later.
- **Stuck Ship Recovery**: Use **Emergency Harbor Tow** in `Settings -> World & Save` to return your vessel safely to open harbor water.
- **Performance Tuning**: If frame rates drop on integrated GPUs, open `Settings -> Graphics` and select **Low** or **Medium** (disables 2048px shadows and reduces pixel ratio cap).

## 5. Public Beta Playtest Package
### What to Test
1. **First 10 Minutes**: Complete onboarding at Tortuga Harbor, sail to Skull Island, dig a chest, return, sell loot, and purchase an upgrade.
2. **Naval & Underwater Loops**: Test broadside combat, leak/fire repair, and a deep-sea dive with oxygen management.
3. **Expansion & Social**: Sail east to The Veil of Stars (`[9]`), test celestial tracking/tides, and try Shared Ocean (`[P]`) + Pirate Assembly (`[8]`).
4. **Save & Reload**: Save in Slot 1 or Slot 2, reload the browser, and verify your gold, ship, and discoveries persist intact.

### How to Submit Feedback or Bug Reports
- Open **Pause (`Esc`) -> Feedback & Bug Reporter** (or from Update Notes on the Title Screen).
- Choose **Feedback** or **Report a Bug** (you can optionally attach a canvas screenshot). Reports are saved on the server when connected, or kept as a local exportable draft offline.

### Known Beta Limitations
- Multiplayer/community persistence currently uses local server JSON stores rather than an external managed database; data may be reset between beta deployments.
- Shared Ocean multiplayer and live chat require the same-origin backend server; solo voyages work offline without a server connection.

## V21 Community Launch, Support & Playtest Guide

- **Welcome & Returning Captain Summary**: First-time players see a concise pirate orientation with quick links to Controls, Captain's Handbook (`?`), Latest Updates, Known Issues, and the Community Hub (`8`). Returning players see their real active save summary (Captain Level, Gold, Flagship, Islands Charted, and unfinished expeditions).
- **Community Hub (`[8]`) — Launch & News**: Accessible even without signing in. Read verified official announcements, structured release notes (`New Features`, `Improvements`, `Bug Fixes`, `Known Issues`), confirmed Known Issues, and playable Community Activities.
- **Player Support Center & Community Rules**: Inside `Community Hub -> Support & Rules`, filter help articles by Controls, Gameplay, Account, Saves, or FAQ, review the Community Rules & honest moderation disclosure, or click **Report a Problem** to open the 10-category Feedback & Bug Reporter.
- **Closed Community Playtest Access**: When the server operator configures `PLAYTEST_INVITE_CODE` in Closed Community Playtest mode, enter your invite code during account registration or Guest entry. Single-player exploration remains open and offline-capable at all times.

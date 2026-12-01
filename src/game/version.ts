export interface ChangelogEntry {
  version: string;
  codename: string;
  date: string;
  channel: 'playtest' | 'release-candidate';
  highlights: string[];
  newFeatures?: string[];
  improvements?: string[];
  bugFixes?: string[];
  knownIssues: string[];
  saveCompatibility: string;
}

export interface PlaytestChecklistSection {
  id: string;
  title: string;
  items: string[];
}

export type ReleaseStage =
  | 'INTERNAL TEST'
  | 'CLOSED PLAYTEST'
  | 'PUBLIC BETA'
  | 'PRODUCTION';

export const GAME_VERSION_INFO = {
  version: '1.25.0-playtest',
  semver: '1.25.0',
  milestone: 'V25',
  codename: 'The Infinite Voyage',
  buildDate: '2026-12-01',
  releaseStage: 'CLOSED PLAYTEST' as ReleaseStage,
  channel: 'Controlled Release · Closed Community Playtest',
  saveSchemaVersion: 4,
} as const;

export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    version: '1.25.0-playtest',
    codename: 'The Infinite Voyage',
    date: '2026-12-01',
    channel: 'playtest',
    highlights: [
      'The Infinite Voyage Director: Added a modular, deterministic, world-validated procedural voyage generator integrated directly into Voyage Contracts [J] -> Infinite Voyages, Captain’s Logbook [L], ship compass bearings, and the 3D golden destination beacon.',
      'Eight Distinct Playable Archetypes & Long Expeditions: Generate validated Treasure Expeditions, Naval Bounties, Underwater Salvage dives, Merchant Escorts, Lost Expeditions, Sea Monster Contracts, Ancient Mysteries, Emergency Harbor Dispatches, and multi-stage Long Expeditions.',
      'Strict Mission Validation & Seed Determinism: Every generated contract passes destination, region accessibility, NPC, objective dependency DAG, clue consistency, bounded reward, and beginner boss fairness validation with automatic handcrafted fallback on rejection.',
      'World Simulation Reactivity & Expedition Archive: Live V24 port shortages, disrupted sea lanes, and weather conditions generate reactive harbor dispatches, while every completed or abandoned expedition is permanently archived in Captain’s Logbook [L] with its reproducible seed.',
    ],
    newFeatures: [
      'Infinite Voyages tab inside Voyage Contracts [J] with Category, Difficulty, and Region filters, Inspect Charter details, deterministic Seed badges, progressive Clue/Hint reveals, field Checkpoint investigation, and safe Abandon controls.',
      'Deterministic Seed Manager (Mulberry32 PRNG + FNV-1a hashing) enabling exact seed reproduction of archetype, destination, objective chain, encounter config, clues, and procedural treasures.',
      'Infinite Voyage Expedition Archive inside Captain’s Logbook [L] -> Adventures logging completed and abandoned procedural charters, encounters, clues found, optional bonuses, and rewards.',
    ],
    improvements: [
      'Sailing to waypoints, digging buried treasure, sinking warships, diving underwater, speaking with harbor NPCs, and selling trade cargo automatically feed active procedural voyage objectives.',
      'Procedural treasures integrate directly into your existing Ship Hold (`treasures`) for Gold Merchant appraisal and Logbook tracking, with unique epic/legendary relics guarded against duplication.',
      'Content Registry validation now cross-checks every procedural destination, issuer NPC, archetype template, and procedural treasure against canonical world tables.',
    ],
    bugFixes: [
      'Prevented save reloads from regenerating or overwriting an active procedural voyage by persisting the original contract seed, objective DAG, clues, and step progress verbatim.',
      'Enforced strict reward bounds, diminishing inflation dampening, anti-duplicate contract claim tracking, and safe abandonment without losing ship cargo, gold, or story progress.',
    ],
    knownIssues: [
      'Multiplayer accounts, guilds, leaderboards, and playtest issues currently persist via atomic local JSON files (data/*.json); an external managed database and persistent SESSION_SECRET are required before full Production release.',
      'Self-service email password recovery is not yet configured because no external email provider is attached; store credentials safely or use Guest Mode for temporary sessions.',
      'Shared Ocean multiplayer and live /ws/social chat require the same-origin Express/WebSocket server; offline single-player remains 100% playable.',
      'Procedural voyages operate as single-player local contracts built from curated modular templates and world data rather than online shared-world procedural events.',
    ],
    saveCompatibility:
      '100% backward-compatible with all V1–V24 local browser saves (Save Slots 1–3 automatically initialize the V25 Infinite Voyage board while preserving active charters across reloads).',
  },
  {
    version: '1.24.0-playtest',
    codename: 'The Living World',
    date: '2026-12-01',
    channel: 'playtest',
    highlights: [
      'Central World Simulation Director: Added a unified, 4-tier LOD simulation manager driving living NPC routines, dynamic settlement states, connected supply chains, autonomous AI merchant ships, wildlife ecosystems, and persistent World Memory without per-NPC timers.',
      'Tortuga Living Harbor & 9 Dynamic Settlements: Harbor citizens follow structured morning/daytime/afternoon/evening/night schedules, react to storms, shortages, festivals, and military alerts, and visibly reflect settlement prosperity, security, food, and material stores.',
      'Autonomous AI Merchant Traffic & Supply Chain: Five bounded autonomous AI NPC vessels (including The Golden Nautilus between Tortuga and Skull Island) transport real cargo between ports, react to storms and route security, and update bounded port market stock.',
      'World Intelligence UI & Dynamic Local Opportunities: Open The Living Ocean [U] -> World Intelligence to inspect live settlement conditions, AI shipping lanes, harbor citizen routines, wildlife ecosystems, World Memory, and interactive local contracts such as Tortuga pier repair.',
    ],
    newFeatures: [
      'World Intelligence tab inside The Living Ocean · World Almanac [U] showing live settlement states, autonomous AI merchant ships (clearly labeled as single-player AI NPC traffic), regional route security, harbor NPC schedules, wildlife ecosystems, and World Memory.',
      'Dynamic Local Harbor Opportunities (Harbor Repair, Supply Shortage Relief, and Route Escort) with real inventory & world gameplay requirements, anti-duplicate reward claims, and persistent settlement improvements.',
      '4-Tier Simulation LOD architecture (Active Player Area, Visible Regional Area, Distant Region, Inactive World) paired with bounded offline catch-up capped cleanly on save reload.',
    ],
    improvements: [
      'Living NPC schedules now move Tortuga and frontier harbor NPCs between real schedule stations with role-based activity poses and contextual harbor dialogue inside NpcModal.',
      'Coastal shoreline sand crabs reactively flee nearby player footsteps, shallow leaping fish scatter near approaching hulls and storms, and wildlife ecosystems can be logged in the Almanac for discovery XP.',
      'Settlement shortages and prosperity now apply bounded price modifiers inside Port Markets, and sinking or boarding warships improves regional trade lane security.',
    ],
    bugFixes: [
      'Prevented offline absence from causing runaway inflation or settlement collapse by strictly capping offline simulation catch-up ticks on save load.',
      'Guarded autonomous merchant cargo arrivals and local opportunity claims against negative stock, unbounded stock accumulation, or duplicate reward payouts.',
    ],
    knownIssues: [
      'Multiplayer accounts, guilds, leaderboards, and playtest issues currently persist via atomic local JSON files (data/*.json); an external managed database and persistent SESSION_SECRET are required before full Production release.',
      'Self-service email password recovery is not yet configured because no external email provider is attached; store credentials safely or use Guest Mode for temporary sessions.',
      'Shared Ocean multiplayer and live /ws/social chat require the same-origin Express/WebSocket server; offline single-player remains 100% playable.',
      'High/Ultra graphics presets with 2048px shadows may reduce frame rate on integrated or software-rendered GPUs; switch to Low or Medium in Settings for smoother performance.',
    ],
    saveCompatibility:
      '100% backward-compatible with all V1–V23 local browser saves (Save Slots 1–3 automatically initialize V24 World Simulation state and apply bounded offline catch-up cleanly).',
  },
  {
    version: '1.23.0-playtest',
    codename: 'The Great Adventures',
    date: '2026-11-30',
    channel: 'playtest',
    highlights: [
      'The Grand Adventure Director: Added a unified multi-stage expedition architecture integrated directly into Voyage Contracts [J], Captain’s Logbook [L], the ship compass, temporary 3D destination beacons, and multi-slot save persistence.',
      'Three Handcrafted Grand Adventures: Play The Crown of Tides (6 stages, archaeology, diving, Tidal Guardian boss, 4-way faction ending), The Last Fleet (8 stages, fog navigation puzzle, naval ambush warfare, Ghost Admiral 3-phase boss), and The Hollow King (9 stages, deep-sea trench diving, relic recovery, conduit puzzle, Hollow Sentinel boss, and Forgotten Legacy choice).',
      'Expedition Preparation & Seeded Variation: Live mandatory vs recommended preparation checks against your real supplies, diving gear, and crew, paired with deterministic chart seeds that adjust harbor rumors, sea conditions, and optional discovery bonuses.',
      'Adventure Journal & Community Co-op Voyages: Track started adventures, clues, characters met, fateful decisions, and legendary rewards in Logbook [L] -> Adventures, plus 2 optional server-validated Grand Adventure Guild Voyages.',
    ],
    newFeatures: [
      'Grand Adventures Board inside Voyage Contracts [J] -> Grand Adventures with expedition dossiers, live preparation checklists, stage timelines, and Pause/Resume/Abandon/Retry controls.',
      'Adventure Encounter Modal supporting rule-based deduction & sequence puzzles (with contextual clues and zero skip buttons), branching story decisions with faction reputation & gold/XP consequences, and 3-phase tactical boss encounters with telegraphed attacks and phase counters.',
      'Adventure Journal tab inside Captain’s Logbook [L] recording chronological milestones, discovered clues, met characters, choices made, and earned collectibles & titles.',
      'Two optional server-validated Community Grand Adventure Guild Voyages (Crown of Tides Expedition & Hunt of The Last Fleet) inside The Pirate Assembly.',
    ],
    improvements: [
      'Ship compass and a temporary 3D golden beacon automatically guide you toward your active Grand Adventure stage without creating a duplicate tracking HUD.',
      'NPC interactions, island arrival, underwater dive depth checks, warship/ghost-ship defeats, and shipwreck/treasure/relic salvage all feed live Grand Adventure progression.',
      'Content Registry validation now verifies every Grand Adventure’s NPC references, island IDs, puzzle solutions, branching decisions, and 3-phase boss configurations.',
    ],
    bugFixes: [
      'Ensured ordinary boss encounter failure triggers a clean tactical retreat without destroying gold, ships, equipment, or prior stage progress.',
      'Guarded Grand Adventure completion rewards and optional seeded discovery bonuses against duplicate claims across save/reload cycles.',
    ],
    knownIssues: [
      'Multiplayer accounts, guilds, leaderboards, and playtest issues currently persist via atomic local JSON files (data/*.json); an external managed database and persistent SESSION_SECRET are required before full Production release.',
      'Self-service email password recovery is not yet configured because no external email provider is attached; store credentials safely or use Guest Mode for temporary sessions.',
      'Shared Ocean multiplayer and live /ws/social chat require the same-origin Express/WebSocket server; offline single-player remains 100% playable.',
      'High/Ultra graphics presets with 2048px shadows may reduce frame rate on integrated or software-rendered GPUs; switch to Low or Medium in Settings for smoother performance.',
    ],
    saveCompatibility:
      '100% backward-compatible with all V1–V22 local browser saves (Save Slots 1–3 automatically initialize Grand Adventure state while preserving all existing progress).',
  },
  {
    version: '1.22.0-playtest',
    codename: 'The Evolution',
    date: '2026-11-29',
    channel: 'playtest',
    highlights: [
      'Critical Gameplay & Settlement Fixes: Repaired Frontier & Crownfall settlement NPC quest links, wired full New Haven Expedition Camp NPC interactions, fixed treasure hold capacity to honor ship equipment bonuses, and synced Trade Route forecasts with live Port Market modifiers.',
      'Progression & Economy Balancing: Extended Captain Rank progression beyond Level 6 up to Level 9 (Eternal Legend), fixed ship class progression ordering (Galleon Lv.3 -> Iron Tide / Meridian Lv.4) and Astral Weave Sails speed/cost inversion, and added Best Sell Port hints + Shipyard stat deltas.',
      "Content Refresh — The Captain's New Horizons: Added 6 optional, multi-step replayable activities inside Legends Mastery [Y] -> Trials & Expeditions tied directly to real sailing, trade, combat, salvage, diving, and lighthouse gameplay with anti-duplicate reward claims.",
      'Feedback Response Loop & Adaptive Guidance: Expanded Captain Recommendations with upgrade/horizon awareness and a Restore Dismissed control; upgraded Issue Triage with Planned/Declined statuses and sanitized public Developer Responses & Change Explanations in Community Hub [8].',
    ],
    newFeatures: [
      "The Captain's New Horizons: 6 optional multi-step voyages (The Lost Cargo Run, The Hunter's Mark, The Forgotten Lighthouse, The Deep Current, The Last Convoy, and The Mysterious Cartographer) with level-appropriate goals and gold/XP/reputation payouts.",
      'Port Market Best Sell Port advisor, estimated profit-per-unit indicators, and commodity filters (All Goods, Surplus, High Demand, In My Hold), plus stowed cargo sell guidance in Captain Inventory [I].',
      'Public Developer Responses & Change Explanations section inside Community Hub [8] -> Launch & News, paired with Planned/Declined statuses and public response notes in Release Ops.',
      'Developer-gated Controlled Experiment Registry (src/game/featureFlags.ts) defaulting safely to standard control behavior for public players.',
    ],
    improvements: [
      'Extended Captain Rank Levels from Level 6 (2,450 XP) to Level 9 (7,800 XP — Dread Commodore, Sovereign of the Seven Seas, Eternal Legend) while preserving Level 1–6 thresholds.',
      'Added live Shipyard stat delta comparisons (Speed, Hull, Cannons, Storage vs currently equipped class/upgrades) and Quest Log status filters (All / Open / Completed).',
      'Expanded Adaptive Captain Recommendations with claimable New Horizons, affordable Ship Classes & Upgrades, and a one-click Restore Dismissed option.',
      'Updated Content Registry validation to automatically verify all Settlement NPC quest links and New Horizons activity definitions.',
    ],
    bugFixes: [
      'Fixed 5 broken settlement NPC quest links across Palm Haven, Crownfall Harbor, and Ashen Outpost that previously pointed to non-existent quest IDs.',
      'Added missing modal handlers for New Haven Expedition Camp NPCs (Expedition Master, Outfitter, and Meridian Archivist) so players can accept frontier voyages, sell treasures, and equip diving gear directly.',
      'Fixed buried treasure collection ignoring ship equipment storage bonuses (such as Sovereign Hull or Astral cargo modules) when checking hold capacity.',
      'Synced Society Trade Routes profit estimates with live Living World, Fleet Blockade, and Seven Seas price modifiers so Trade Routes and Port Market always agree.',
      'Fixed hardcoded cosmetic reward text in Voyage Board [J] so quests display their true unlocked Ship Upgrade name.',
      'Corrected ship progression ordering so Galleon unlocks at Level 3 ahead of Iron Tide and Meridian Explorer at Level 4, and rebalanced Astral Weave Sails (+34% speed) to outperform Sovereign Sails.',
    ],
    knownIssues: [
      'Multiplayer accounts, guilds, leaderboards, and playtest issues currently persist via atomic local JSON files (data/*.json); an external managed database and persistent SESSION_SECRET are required before full Production release.',
      'Self-service email password recovery is not yet configured because no external email provider is attached; store credentials safely or use Guest Mode for temporary sessions.',
      'Shared Ocean multiplayer and live /ws/social chat require the same-origin Express/WebSocket server; offline single-player remains 100% playable.',
      'High/Ultra graphics presets with 2048px shadows may reduce frame rate on integrated or software-rendered GPUs; switch to Low or Medium in Settings for smoother performance.',
    ],
    saveCompatibility:
      '100% backward-compatible with all V1–V21 local browser saves (Save Slots 1–3 preserved with rolling backup protection) and existing multiplayer accounts.',
  },
  {
    version: '1.21.0-playtest',
    codename: 'The Community Launch',
    date: '2026-11-29',
    channel: 'playtest',
    highlights: [
      'Server-Enforced Phased Release Management: Controlled release stages (Internal Development, Closed Community Playtest, Public Beta, Production) driven by server environment variables with optional Closed Playtest invite-code gating and real Launch Gate A–J evaluation.',
      'First-Time Welcome & Returning Captain Summary: Concise, dismissible pirate-themed Welcome modal with quick actions (Start Adventure, Learn Controls, Captain Handbook, Latest Updates, Known Issues, Community Hub), plus a real save-backed Welcome-Back overview for returning captains.',
      'Unified Community Hub & Player Support Center: Expanded the existing Community Hub [8] with public Launch & News (Announcements, Structured Update Notes, Confirmed Known Issues, Verified Community Activities) and Support & Rules (Controls, Gameplay, Account, Save Help, FAQ, Community Rules & Social Safety).',
      'Structured Feedback & Issue Tracking Pipeline: Upgraded feedback/bug submission to 10 categories with Expected/Actual result fields, duplicate submission protection, persistent server-side Structured Issue Records, and an admin-gated Release & Issue Triage panel.',
    ],
    newFeatures: [
      'Welcome & Returning-Player Summary modal tailored to first-time vs returning local voyages (dismissible anytime and bypassed cleanly for quick-launch links).',
      'Public Community Launch & News tab and Player Support Center inside Community Hub [8] — accessible without signing in.',
      'Server-enforced Phased Release Channel API (/api/release/status) and admin-authenticated Issue Triage & Release Ops panel (/api/admin/issues, /api/admin/release-panel).',
      'Operations, Incident Response (Procedures A–D), and 9-step Safe Update & Rollback Playbook in docs/OPERATIONS_AND_INCIDENT_RESPONSE.md.',
    ],
    improvements: [
      'Upgraded Update Notes modal to organize changes clearly under New Features, Improvements, Bug Fixes, and Known Issues.',
      'Improved Multiplayer & Community account entry with clear 401 session-expiration recovery, honest password-recovery guidance, and Playtest Invite Code input when server gating is active.',
      'Expanded Feedback & Bug Reporter to 10 categories (Gameplay, Visuals, Performance, Controls, Quests, Ships, Combat, Saves, Audio, Suggestion) with Expected Result and Actual Result fields.',
      'Extended Runtime Diagnostics with Auth and Asset event categories while preserving privacy key scrubbing.',
    ],
    bugFixes: [
      'Prevented accidental duplicate feedback or bug submissions within a 60-second window via normalized content fingerprinting.',
      'Automatically cleared stale in-memory session tokens when the server responds with HTTP 401 so players get a clear sign-in prompt instead of repeating auth errors.',
    ],
    knownIssues: [
      'Multiplayer accounts, guilds, leaderboards, and playtest issues currently persist via atomic local JSON files (data/*.json); an external managed database and persistent SESSION_SECRET are required before full Production release.',
      'Self-service email password recovery is not yet configured because no external email provider is attached; store credentials safely or use Guest Mode for temporary sessions.',
      'Shared Ocean multiplayer and live /ws/social chat require the same-origin Express/WebSocket server; offline single-player remains 100% playable.',
      'High/Ultra graphics presets with 2048px shadows may reduce frame rate on integrated or software-rendered GPUs; switch to Low or Medium in Settings for smoother performance.',
    ],
    saveCompatibility:
      '100% backward-compatible with all V1–V20 local browser saves (Save Slots 1–3 preserved with rolling backup protection) and existing multiplayer accounts.',
  },
  {
    version: '1.20.0-beta',
    codename: 'The Grand Release',
    date: '2026-11-29',
    channel: 'release-candidate',
    highlights: [
      'Production-Readiness & Stabilization Pass (Feature Freeze): Full end-to-end verification across sailing, combat, treasure hunting, diving, fleet command, story campaigns, Veil of Stars, Shared Ocean multiplayer, and Pirate Assembly community systems.',
      'Security & Abuse Hardening: Trusted-proxy IP extraction guard (prevents X-Forwarded-For rate-limit spoofing), bounded rate-limiter memory pruning, invite-code lookup throttling, per-socket WebSocket message flood limits, Permissions-Policy headers, clean JSON 404/500 API error handling, and zero innerHTML sinks.',
      'Multi-Slot Crash Recovery Fix: ErrorBoundary recovery now targets the active Save Slot (1–3) for JSON backup export and confirmation-gated reset instead of Slot 1 only.',
      'Controls, Attribution & Documentation Polish: Updated Captain Control Reference with Community [8], Veil of Stars [9], and Handbook [?]; expanded Credits & Licensing modal with full open-source and procedural asset attributions; added Player Guide and Developer/Deployment documentation.',
    ],
    knownIssues: [
      'Multiplayer accounts, guilds, leaderboards, and playtest reports persist via atomic local JSON stores (data/*.json); before full public production launch at scale, operators should attach a managed external database and configure SESSION_SECRET + TRUST_PROXY.',
      'Shared Ocean multiplayer and live /ws/social chat require the Express/WebSocket backend server running on the same origin; offline single-player remains 100% playable.',
      'High/Ultra graphics presets with 2048px shadows may reduce frame rate on integrated or software-rendered GPUs; switch to Low or Medium in Settings for smoother performance.',
    ],
    saveCompatibility:
      '100% backward-compatible with all V1–V19 local browser saves (Save Slots 1–3 preserved with rolling backup protection) and existing multiplayer accounts.',
  },
  {
    version: '1.19.0-expanding-ocean',
    codename: 'The Expanding Ocean',
    date: '2026-11-29',
    channel: 'playtest',
    highlights: [
      'New Playable Region — The Veil of Stars: Physically reachable beyond the eastern edge of the Shattered Isles with bioluminescent indigo water, Stellar Fog, swirling currents, and 4 hidden playable islands (Starfall Atoll, Moonwake Island, The Broken Constellation, and The Astral Observatory).',
      'Celestial Navigation & Dynamic Night Sky: 6 deterministic constellations rendered in both the 3D sky dome and the Astral Compass & Star Chart Table [9], plus an 8-day Moon Phase cycle synced to the world calendar.',
      'Predictable Lunar Tides & Tidal Landmarks: Semi-diurnal Low/High Tide ocean elevation changes unlock Moonwake Island’s Low-Tide Tidal Vault and High-Tide Submerged Reef Archway, with anti-trap buoyancy safety and an Astral Chronometer wait option.',
      "6-Chapter Expansion Campaign ('The Cartographer's Last Light'): Follow retired cartographer Elias Northwind, Lyra Vane, Commander Ravenholt, and The Starless Captain across celestial pillar puzzles, the Grand Astral Orrery, 3 Veil world encounters, and a 3-way Chapter 6 ending choice.",
      'Modular Content Expansion Architecture & V18 Compatibility: Standardized ContentExpansionPack registry validated by validateContentRegistry(), 5 new exploration ship modules, 5 new Captain Titles, 4 Achievements, Solo Veil Challenges, and 2 cooperative Veil Guild Voyages.',
    ],
    knownIssues: [
      'Multiplayer Shared Ocean sync & V18 Guild Voyages require the same-origin Express/WebSocket server; offline play preserves full single-player Veil of Stars exploration and Solo Challenges.',
      'High graphics presets with 2048px shadows may reduce frame rate on integrated or software-rendered GPUs; switch to Low or Medium in Settings if needed.',
    ],
    saveCompatibility:
      'Fully backward-compatible with V1–V18 local browser saves (Save Slots 1–3 automatically initialize Veil of Stars state without resetting existing progress).',
  },
  {
    version: '1.18.0-community',
    codename: 'The Community Era',
    date: '2026-11-29',
    channel: 'playtest',
    highlights: [
      'Captain Identity & Profiles: Customizable Captain portraits, heraldic emblems, preferred ship showcase, bio, earned community rewards, and server-enforced profile visibility (Public, Friends Only, Private).',
      'Friends & Live Presence: Search real registered captains by Player ID, username, or name; send, accept, reject, or cancel friend requests; view real online/session/crew presence; block or remove players.',
      'Pirate Guilds & The Pirate Assembly: Charter guilds, browse and filter public guilds, manage applications & invites, enforce 6-tier server-validated ranks (Guild Master to Recruit), customize 5 Guild HQ themes, and advance 6 Guild Levels.',
      'Guild Voyages, Notice Board & Activity Feed: Launch cooperative Guild Voyages with anti-farm cooldowns, Guild XP, and anti-duplicate gold reward claims, plus officer-managed Guild Notices and activity logs.',
      'Parties & Real-Time Multi-Channel Social Chat: Form up to 4-player parties that launch directly into Shared Ocean sessions, and chat over authenticated WebSocket (/ws/social) across Global, Proximity, Guild, Party, and Direct Messages.',
      'Server-Validated Leaderboards, Community Events & Safety Controls: 7 verified leaderboard categories across 4 time periods (client score tampering rejected), 6 community events with cosmetic rewards, plus mute, block, abuse reports, and privacy permissions.',
    ],
    knownIssues: [
      'Community accounts, guilds, chat history, and verified leaderboards persist via atomic server-side JSON stores (data/world-store.json and data/community-store.json); large public deployments should attach an external managed database and set SESSION_SECRET.',
      'Shared Ocean multiplayer and live /ws/social chat require the Express/WebSocket backend server on the same origin.',
      'High graphics presets with 2048px shadows may reduce frame rate on integrated or software-rendered GPUs; switch to Low or Medium in Settings if needed.',
    ],
    saveCompatibility:
      'Fully backward-compatible with V1–V17 local browser saves (Save Slots 1–3 preserved) and existing V7–V17 multiplayer accounts.',
  },
  {
    version: '1.17.0-playtest',
    codename: 'Beyond the Launch',
    date: '2026-11-29',
    channel: 'playtest',
    highlights: [
      'Onboarding 2.0 ("Your First Voyage"): 8-step gameplay-guided introduction from Captain identity & harbor orientation to sailing, treasure discovery, and port trade, with Skip & Settings Replay.',
      "Captain's Handbook: Searchable 9-category in-game guide covering Controls, Sailing, Exploration, Combat, Treasure, Diving, Economy, Factions, and Advanced Systems.",
      'In-Game Feedback & Bug Reporter: Validated player feedback and bug submission forms with optional canvas screenshot capture, confirmation step, live server storage, and honest local JSON draft fallback.',
      'Multi-Slot Save System (3 Local Slots): Preserves existing Slot 1 saves automatically while adding Slots 2 and 3, captain metadata previews, and rolling backup recovery.',
      'Runtime Diagnostics, Content Schema Validation, Feature Flags, and optional Developer-Only Performance Monitor (?devperf=1).',
      'Quality-of-Life: Rarity sorting in Captain Inventory, clear save status feedback, keyboard focus outlines, and opt-out local playtest milestone logging.',
    ],
    knownIssues: [
      'Shared Ocean multiplayer requires the local or hosted Express/WebSocket server to be running on the same origin.',
      'Memory telemetry inside the optional developer performance overlay is only exposed in Chromium-based browsers that implement performance.memory.',
      'High graphics presets with 2048px shadows may reduce frame rate on integrated or software-rendered GPUs; switch to Low or Medium in Settings if needed.',
    ],
    saveCompatibility:
      'Fully backward-compatible with V1–V16 local browser saves (automatically mounted in Save Slot 1).',
  },
  {
    version: '1.16.0-rc',
    codename: 'The Living Legend',
    date: '2026-11-28',
    channel: 'release-candidate',
    highlights: [
      'Release Candidate integration across all Seven Seas, Abyssal Diving, Fleet Warfare, Story Campaign, Living Ocean events, and Far Meridian frontier.',
      'Rolling backup save protection, JSON backup export/import, Emergency Harbor Tow (Unstuck Ship), and top-level React ErrorBoundary.',
      'Accessibility controls for Reduced Camera Shake, HUD Readability Scale, High-Contrast HUD, and pause audio attenuation.',
      'Resolved hotkey collisions across Abyssal Sonar, Fire Dousing, Bilge Bailing, and Shared Ocean Lobby.',
    ],
    knownIssues: [
      'WebGL2 context loss recovers via manual reload prompt when the host GPU resets.',
    ],
    saveCompatibility: 'Compatible with all prior Legends of the Deep save files.',
  },
];

export const PLAYTEST_CHECKLIST: PlaytestChecklistSection[] = [
  {
    id: 'what_to_test',
    title: 'What to Test During Closed Community Playtest',
    items: [
      'First 10 minutes: Review the Welcome screen, follow "Your First Voyage" from Tortuga Harbor to Captain Vance, board The Seafarer, weigh anchor, and sail toward Skull Island.',
      'Core loop: Dig up buried treasure, fight skeleton patrols or rival ships, return to Tortuga, and sell treasure or commission upgrades.',
      'Deep systems: Try underwater diving ([C] in deep water), Fleet Command ([T]), Story Campaign ([O]), Living Ocean ([U]), Seven Seas Diplomacy ([7]), and The Veil of Stars ([9]).',
      'Community & Support: Open Community Hub ([8]) to check Launch & News, Support & Rules, Leaderboards, and Guilds, then try submitting a Feedback or Bug report.',
      'Save safety: Switch Save Slots or export/import a JSON backup from Settings -> World & Save, then reload the page to verify persistence and the Returning Captain summary.',
    ],
  },
  {
    id: 'what_to_report',
    title: 'What to Report',
    items: [
      'Any moment where you felt lost, unsure what key to press, or blocked from progressing a quest or onboarding step.',
      'Terrain collisions, ship stuck states, invisible walls, or underwater camera clipping.',
      'UI overlap, unreadable text, cut-off panels, or unresponsive buttons at your screen resolution.',
      'Unexpected frame drops, audio glitches, or save/load issues (include Expected vs Actual result and a screenshot when helpful).',
    ],
  },
];

export function formatVersionBadge(): string {
  return `v${GAME_VERSION_INFO.version}`;
}

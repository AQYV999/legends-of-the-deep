import type {
  CommunityActivityEntry,
  CommunityRuleItem,
  OfficialAnnouncement,
  SupportGuideItem,
} from '../shared/releaseTypes';
import { GAME_VERSION_INFO } from './version';

/**
 * Verified official launch announcements (factual, zero invented population numbers or promises).
 */
export const OFFICIAL_ANNOUNCEMENTS: OfficialAnnouncement[] = [
  {
    id: 'ann_v25_infinite_voyage',
    tag: 'RELEASE',
    title: `Legends of the Deep v${GAME_VERSION_INFO.version} — V25: The Infinite Voyage`,
    date: GAME_VERSION_INFO.buildDate,
    summary:
      'V25 introduces The Infinite Voyage Director: deterministic, seed-reproducible procedural voyages across 8 maritime archetypes and multi-stage Long Expeditions, strictly validated against real world destinations and live V24 world conditions.',
    details: [
      'Open Voyage Contracts [J] -> Infinite Voyages to filter procedural charters by Category, Difficulty, or Region, inspect clues and encounter previews, and set your golden compass beacon.',
      'Complete Treasure Expeditions, Naval Bounties, Underwater Salvage dives, Merchant Escorts, Lost Expeditions, Monster Contracts, Ancient Mysteries, and World-Sim Emergency Dispatches.',
      'Open Captain’s Logbook [L] -> Adventures to review your Infinite Voyage Expedition Archive with every completed charter’s reproducible seed, encounters, clues, and rewards.',
    ],
  },
  {
    id: 'ann_v24_living_world',
    tag: 'RELEASE',
    title: 'Legends of the Deep v1.24.0-playtest — V24: The Living World',
    date: '2026-12-01',
    summary:
      'V24 introduces the Central World Simulation Director: living harbor NPC routines, 9 dynamic settlement states, connected supply chains with autonomous AI merchant ships, reactive coastal wildlife ecosystems, dynamic local harbor opportunities, and persistent World Memory.',
    details: [
      'Open The Living Ocean [U] -> World Intelligence to inspect live settlement conditions, autonomous AI merchant routes (explicitly single-player AI traffic), regional route security, harbor NPC schedules, and wildlife ecosystems.',
      'Supply oak planks to reinforce Tortuga Harbor’s damaged outer pier, deliver provisions to relieve Golden Cove’s food shortage, or sink raiders to strengthen regional sea-lane security.',
      'All existing V1–V23 saves migrate automatically with bounded offline catch-up so returning captains never lose progress.',
    ],
  },
  {
    id: 'ann_v23_great_adventures',
    tag: 'RELEASE',
    title: 'Legends of the Deep v1.23.0-playtest — V23: The Great Adventures',
    date: '2026-11-30',
    summary:
      'V23 introduces The Grand Adventure Director and three multi-stage pirate expeditions — The Crown of Tides, The Last Fleet, and The Hollow King — integrating puzzles, underwater diving, naval combat, 3-phase tactical bosses, and consequence-bearing choices.',
    details: [
      'Open Voyage Contracts [J] -> Grand Adventures to inspect expedition briefings, complete live preparation checks, and launch multi-stage voyages guided by your compass and 3D destination beacons.',
      'Open Captain’s Logbook [L] -> Adventures to review your Adventure Journal, discovered clues, met characters, fateful decisions, and earned legendary collectibles & titles.',
      'Online guilds in The Pirate Assembly can also launch two optional cooperative Grand Adventure Guild Voyages: Crown of Tides Expedition and Hunt of The Last Fleet.',
    ],
  },
  {
    id: 'ann_v22_evolution',
    tag: 'RELEASE',
    title: 'Legends of the Deep v1.22.0-playtest — V22: The Evolution',
    date: '2026-11-29',
    summary:
      'V22 focuses on core gameplay polish, progression & economy balance, repaired Frontier & Crownfall NPC quests, clearer trade and shipyard comparisons, and 6 new optional activities in The Captain’s New Horizons.',
    details: [
      'Gameplay & Economy Polish: Fixed broken settlement quest links, wired full New Haven Camp NPCs, added Best Sell Port hints to Port Market & Hold, and extended Captain Ranks up to Level 9.',
      "The Captain's New Horizons: Open Legends Mastery [Y] -> Trials & Expeditions to charter 6 optional multi-step voyages across sailing, combat, diving, trade, and exploration — with zero expiring FOMO timers.",
      'Transparent Feedback Loop: Reviewed player reports and suggestions now surface in the Developer Responses & Change Explanations panel below as submissions arrive.',
    ],
  },
  {
    id: 'ann_v21_persistence',
    tag: 'RELEASE',
    title: 'Honest Release Status: Local Saves & Playtest Persistence',
    date: GAME_VERSION_INFO.buildDate,
    summary:
      'Single-player voyages save locally in your browser across 3 Save Slots, while Shared Ocean accounts, guilds, and playtest reports currently persist via server-side JSON storage during Closed Playtest.',
    details: [
      'Export a JSON backup periodically from Settings -> World & Save if you clear browser data or switch devices.',
      'Before advancing to full Production release, server storage will be migrated to a managed external database with persistent secrets configured.',
    ],
  },
  {
    id: 'ann_v21_safety',
    tag: 'SAFETY',
    title: 'Pirate Assembly Code of Conduct & In-Game Safety Controls',
    date: GAME_VERSION_INFO.buildDate,
    summary:
      'Keep the Shared Ocean welcoming for every captain. Mute, Block, Report, and Privacy permissions are active inside Community Hub [8] -> Safety & Privacy.',
    details: [
      'Players can immediately mute chat messages, block direct messages and invites, and restrict profile visibility to Public, Friends Only, or Private.',
      'Abuse reports are logged to the server moderation queue for manual review; there is no automated ban bot in this playtest build.',
    ],
  },
];

/**
 * Verified community activities grounded strictly in implemented single-player and V18 multiplayer systems.
 */
export const COMMUNITY_ACTIVITIES: CommunityActivityEntry[] = [
  {
    id: 'act_weekly_treasure_hunt',
    title: 'The Weekly Treasure Hunt',
    cadence: 'Ongoing Solo & Shared Ocean',
    mode: 'shared_ocean_or_solo',
    objective:
      'Chart islands, buy Treasure Maps at Tortuga Harbor, and unearth buried chests across the Core Archipelago and Shattered Isles.',
    howToParticipate:
      'Sail to marked islands, dig with [E] at glowing X sites, or sign in to Community Hub -> Leaderboards & Events to track verified Treasures Found.',
    rewardSummary: 'Gold haul, Captain XP, Explorer Mastery progress, and verified Leaderboard placement.',
    verifiedFeatureRef: 'TREASURE_SPOTS + V18 Community Events / Leaderboards',
  },
  {
    id: 'act_naval_weekend',
    title: 'The Naval Weekend',
    cadence: 'Repeatable Naval Combat',
    mode: 'shared_ocean_or_solo',
    objective:
      'Command your flagship or pirate fleet against rival warships, coastal fortresses, and harbor blockades.',
    howToParticipate:
      'Engage rival vessels at sea with broadsides ([Click]), or open Fleet Command [T] to launch Fortress Sieges and War Campaigns.',
    rewardSummary: 'Bounty gold, Naval Combat Mastery ranks, and Warlord leaderboard progress.',
    verifiedFeatureRef: 'Naval Combat + V13 Fleet Command [T]',
  },
  {
    id: 'act_explorers_challenge',
    title: "The Explorers' Challenge — Veil of Stars",
    cadence: 'Ongoing Expedition',
    mode: 'single_player',
    objective:
      'Navigate beyond the eastern Shattered Isles into The Veil of Stars using constellations and lunar tides to uncover all 4 hidden astral islands.',
    howToParticipate:
      'Open the Astral Compass & Star Chart Table [9] to track constellations, align tidal windows, and claim Solo Veil Challenges.',
    rewardSummary: 'Astral ship modules, exclusive Captain Titles, and Campaign chapter rewards.',
    verifiedFeatureRef: 'V19 Veil of Stars [9] Solo Challenges',
  },
  {
    id: 'act_guild_expedition',
    title: 'Guild Expedition',
    cadence: 'Cooperative Guild Voyages',
    mode: 'guild_coop',
    objective:
      'Charter or join a guild in The Pirate Assembly and complete cooperative Guild Voyages — including Astral Veil expeditions.',
    howToParticipate:
      'Sign in with a registered Captain account, open Community Hub [8] -> Pirate Assembly, and launch or contribute to an active Guild Voyage.',
    rewardSummary: 'Guild XP, Guild Level unlocks, HQ themes, and shared voyage gold payouts.',
    verifiedFeatureRef: 'V18 Guild Voyages (server-validated)',
  },
  {
    id: 'act_deep_sea_challenge',
    title: 'The Deep Sea Challenge',
    cadence: 'Ongoing Abyssal Diving',
    mode: 'single_player',
    objective:
      'Dive beneath deep ocean trenches with upgraded diving suits and Abyssal Sonar to recover lost First Dynasty relics.',
    howToParticipate:
      'Anchor over deep water and press [C] to dive, or open Abyssal Diving [B] to equip higher-pressure suits and deploy Diving Bells.',
    rewardSummary: 'Rare sunken relics, Abyssal Lore entries, and Deep Diver mastery progress.',
    verifiedFeatureRef: 'V14 Endless Abyss [B]',
  },
  {
    id: 'act_captains_competition',
    title: "The Captain's Competition",
    cadence: 'Verified Server Leaderboards',
    mode: 'shared_ocean_or_solo',
    objective:
      'Compete legitimately across 7 server-validated leaderboard categories (Gold Earned, Treasures Found, Ships Sunk, Bosses Defeated, Fleet Power, Quests, Guild Rank).',
    howToParticipate:
      'Open Community Hub [8] -> Leaderboards & Events to inspect live rankings and join active Community Events.',
    rewardSummary: 'Verified seasonal leaderboard rank and earned cosmetic community badges.',
    verifiedFeatureRef: 'V18 Server-Validated Leaderboards & Events',
  },
];

/**
 * Community Rules & Social Safety Guidelines covering all required conduct standards.
 */
export const COMMUNITY_RULES: CommunityRuleItem[] = [
  {
    id: 'rule_respectful_chat',
    title: '1. Respectful Chat & Crew Conduct',
    rule: 'Keep Global, Proximity, Guild, Party, and Direct Message chat respectful. Friendly pirate banter is welcome; personal attacks are not.',
    enforcementNote: 'Use Mute or Block immediately in Safety & Privacy if another player disrupts your voyage.',
  },
  {
    id: 'rule_no_harassment',
    title: '2. Zero Harassment, Hate Speech, or Threats',
    rule: 'Harassment, targeted bullying, slurs, hate speech, or real-world threats are strictly prohibited across all names, bios, guild notices, and chat channels.',
    enforcementNote: 'Submit a Safety Report with the player ID or username so operators can review the incident.',
  },
  {
    id: 'rule_no_spam',
    title: '3. No Spam or Chat Flooding',
    rule: 'Do not flood chat channels, repeat invite requests aggressively, or spam duplicate bug/feedback reports.',
    enforcementNote: 'Server rate limits and duplicate submission checks automatically throttle rapid flooding.',
  },
  {
    id: 'rule_no_exploits',
    title: '4. No Exploits or Bug Abuse',
    rule: 'If you discover a gold duplication, combat, or progression bug, report it via the Bug Reporter rather than exploiting it in Shared Ocean sessions.',
    enforcementNote: 'Server-authoritative validation rejects tampered leaderboard scores and invalid trade/voyage claims.',
  },
  {
    id: 'rule_no_cheating',
    title: '5. No Cheating or Automated Bots',
    rule: 'Using automated scripts, packet tampering, or modified clients to gain unfair advantages in multiplayer or leaderboards is forbidden.',
    enforcementNote: 'Shared Ocean combat, movement bounds, and reward payouts are verified server-side.',
  },
  {
    id: 'rule_no_impersonation',
    title: '6. No Impersonation',
    rule: 'Do not impersonate game developers, server operators, moderators, or other community captains.',
    enforcementNote: 'Official announcements appear only in the verified Launch & News tab.',
  },
  {
    id: 'rule_guild_conduct',
    title: '7. Fair Guild Leadership & Membership',
    rule: 'Guild leaders and officers must not use guild descriptions, notices, or ranks to scam, harass, or mislead recruits.',
    enforcementNote: 'Players may leave any guild freely and report abusive guild content via Safety & Privacy.',
  },
  {
    id: 'rule_no_unauthorized_access',
    title: '8. No Unauthorized Access or Account Sharing',
    rule: 'Never attempt to access another captain’s account, probe admin endpoints, or bypass playtest invite controls.',
    enforcementNote: 'Admin operations and rate-limited authentication endpoints are strictly server-enforced.',
  },
];

/**
 * Player Support Center structured help & FAQ entries.
 */
export const SUPPORT_GUIDE_ITEMS: SupportGuideItem[] = [
  {
    id: 'sup_ctrl_move',
    section: 'controls',
    question: 'What are the core movement, sailing, and interaction keys?',
    answer:
      'On foot: WASD move, Mouse look, Space jump, Shift sprint, E interact/dig/board, Left-Click attack, 1/2 switch Cutlass or Pistol, V drink Grog, F lantern, Z spyglass, C dive in water. At the helm: W/S raise or lower sails, A/D steer rudder, Space raise or drop anchor, Left-Click fire broadsides, 1–4 switch cannon ammo, R repair hull, F douse fires, B bail bilge water.',
  },
  {
    id: 'sup_ctrl_panels',
    section: 'controls',
    question: 'How do I open Maps, Fleet Command, Diving, Veil of Stars, and Community Hub?',
    answer:
      'M Map · I Hold/Inventory · J Voyages · L Logbook · N Society & Trade · K Crew · O Story Campaign · U Living Ocean · Y Legends Mastery · T Fleet Command · B Abyssal Diving · 7 Seven Seas · 8 Community Hub · 9 Veil of Stars · P Shared Ocean Multiplayer · ? Captain Handbook · Esc Pause & Settings.',
  },
  {
    id: 'sup_game_stuck',
    section: 'gameplay',
    question: 'My ship is stuck on rocks or a shoal — how do I get free?',
    answer:
      'Press Esc to open Voyage Paused -> World & Save -> click "Emergency Harbor Tow (Unstuck Ship)". This safely returns your vessel to open harbor water without losing gold, quests, or cargo.',
  },
  {
    id: 'sup_game_perf',
    section: 'gameplay',
    question: 'The ocean feels sluggish or low FPS on my laptop — what should I change?',
    answer:
      'Open Settings -> Graphics and switch from High/Ultra to Medium or Low. Low disables shadow maps and reduces particle bursts while keeping full gameplay visibility.',
  },
  {
    id: 'sup_acc_guest',
    section: 'account',
    question: 'What is the difference between a Registered Captain Account and Guest Mode?',
    answer:
      'Registered Captain accounts persist your multiplayer profile, friends, guilds, and verified leaderboards on the server. Guest Mode creates a temporary Shared Ocean identity that cannot charter guilds or save multiplayer progress after you sign out. Single-player local saves always work regardless of sign-in.',
  },
  {
    id: 'sup_acc_password',
    section: 'account',
    question: 'I forgot my multiplayer account password — can I reset it?',
    answer:
      'Because this Closed Community Playtest does not collect email addresses or connect to an external email service, automated password reset emails are not yet available. Keep your credentials in a password manager, or contact the playtest host operator if you need manual account assistance.',
  },
  {
    id: 'sup_acc_expired',
    section: 'account',
    question: 'Why did my multiplayer session sign me out after a server restart?',
    answer:
      'When SESSION_SECRET is unset in development or playtest preview, session tokens reset when the server restarts. Your registered username and password remain saved — simply sign in again via Shared Ocean [P] or Community Hub [8].',
  },
  {
    id: 'sup_save_slots',
    section: 'saves',
    question: 'How do local saves, rolling backups, and JSON export work?',
    answer:
      'Your voyage auto-saves to your active Save Slot (Slots 1–3) in browser storage and maintains a rolling backup automatically. Open Settings -> World & Save to manually save, switch slots, or download a JSON backup file that you can re-import anytime.',
  },
  {
    id: 'sup_save_compat',
    section: 'saves',
    question: 'Will my earlier V1–V21 save file keep working in V22?',
    answer:
      'Yes. V22 is 100% backward-compatible with V1–V21 saves. Legacy single-slot saves automatically load in Save Slot 1 with all ships, gold, quests, Veil of Stars, Abyss, and New Horizons progress initialized safely.',
  },
  {
    id: 'sup_faq_offline',
    section: 'faq',
    question: 'Can I play Legends of the Deep completely offline / single-player?',
    answer:
      'Yes. Sailing, islands, quests, buried treasure, Fleet Command, Abyssal Diving, Story Campaigns, Seven Seas diplomacy, and The Veil of Stars run locally in your browser. Only Shared Ocean lobbies, live chat, guilds, and online leaderboards require the backend server.',
  },
  {
    id: 'sup_faq_report',
    section: 'faq',
    question: 'How do I report a bug or suggest a balance improvement?',
    answer:
      'Click "Report a Problem" below (or open Pause -> Feedback & Bug Report). Choose the matching category, include Expected vs Actual results, optionally attach an in-game screenshot, and submit. If the server is offline, your report is honestly saved as an exportable local JSON draft.',
  },
];

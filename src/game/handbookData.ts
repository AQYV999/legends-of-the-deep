export type HandbookCategoryId =
  | 'controls'
  | 'sailing'
  | 'exploration'
  | 'combat'
  | 'treasure'
  | 'diving'
  | 'economy'
  | 'factions'
  | 'advanced';

export type HandbookOverlayLink =
  | 'map'
  | 'inventory'
  | 'quests'
  | 'logbook'
  | 'society'
  | 'crew'
  | 'campaign'
  | 'living_world'
  | 'endgame'
  | 'fleet'
  | 'abyss'
  | 'seven_seas'
  | 'veil';

export interface HandbookCategoryMeta {
  id: HandbookCategoryId;
  label: string;
  tagline: string;
}

export interface HandbookTopic {
  id: string;
  category: HandbookCategoryId;
  title: string;
  summary: string;
  details: string[];
  controls: string[];
  keywords: string[];
  openOverlay?: {
    id: HandbookOverlayLink;
    label: string;
  };
}

export const HANDBOOK_CATEGORIES: HandbookCategoryMeta[] = [
  { id: 'controls', label: 'Controls', tagline: 'Movement, camera, interaction, and menu keys' },
  { id: 'sailing', label: 'Sailing & Navigation', tagline: 'Helm, sails, wind alignment, compass, and ship upkeep' },
  { id: 'exploration', label: 'Exploration', tagline: 'Regions, islands, landmarks, weather, and sea charts' },
  { id: 'combat', label: 'Combat & Naval Warfare', tagline: 'Cutlass, flintlock, broadsides, ammo, and boarding' },
  { id: 'treasure', label: 'Treasure & Quests', tagline: 'Dig sites, treasure maps, voyages, and story campaign' },
  { id: 'diving', label: 'Underwater & Diving', tagline: 'Diving gear, oxygen, pressure zones, sonar, and relics' },
  { id: 'economy', label: 'Economy & Progression', tagline: 'Trading, shipyards, upgrades, crew, and captain ranks' },
  { id: 'factions', label: 'Factions & Diplomacy', tagline: 'Reputation, bounties, treaties, and Seven Seas powers' },
  { id: 'advanced', label: 'Advanced Systems', tagline: 'Fleet command, fortress sieges, mastery, and multiplayer' },
];

export const HANDBOOK_TOPICS: HandbookTopic[] = [
  // CONTROLS
  {
    id: 'controls_foot',
    category: 'controls',
    title: 'On-Foot Movement & Interaction',
    summary: 'Move around islands, harbors, and ship decks, interact with NPCs, and use tools.',
    details: [
      'Use WASD to walk or swim, hold Shift to sprint, and press Space to jump (or swim upward in water).',
      'Click the 3D viewport to capture mouse look, or drag while holding mouse button if pointer lock is inactive.',
      'Press E when an interaction prompt appears to talk to NPCs, dig treasure mounds, inspect landmarks, or board the helm.',
      'Press F to toggle your brass lantern at night or in caves, and hold Z to look through your spyglass.',
    ],
    controls: ['WASD Move', 'Shift Sprint', 'Space Jump', 'E Interact', 'F Lantern', 'Z Spyglass'],
    keywords: ['walk', 'run', 'camera', 'mouse', 'interact', 'lantern', 'spyglass', 'controls'],
  },
  {
    id: 'controls_ledgers',
    category: 'controls',
    title: 'Ledgers, Menus & Accessibility',
    summary: 'Every major system opens directly via keyboard shortcut or the top-right HUD buttons.',
    details: [
      'Press M for World Map, I for Inventory & Hold, J for Voyage Contracts, L for Captain Logbook, and K for Crew & Captain Profile.',
      'Press N for Pirate Society & Trade, O for Story Campaign, U for Living Ocean, Y for Mastery & Endgame, T for Fleet Command, B for Abyss Journal, and 7 for Seven Seas Diplomacy.',
      'Press ? (or /) to open this Captain Handbook anytime, and Esc to pause or adjust Graphics, Audio, HUD Scale, High-Contrast HUD, and Save Slots.',
    ],
    controls: ['M Map', 'I Hold', 'J Voyages', 'L Logbook', 'K Crew', '? Handbook', 'Esc Pause'],
    keywords: ['hotkeys', 'shortcuts', 'menus', 'settings', 'accessibility', 'hud', 'pause'],
  },

  // SAILING
  {
    id: 'sailing_helm',
    category: 'sailing',
    title: 'Taking the Helm & Catching the Wind',
    summary: 'Command your vessel smoothly using anchor control, variable sail trim, and wind direction.',
    details: [
      'Walk onto your ship deck and press E at the wooden wheel to enter Helm Mode. Press E again to step away.',
      'Press Space to weigh (raise) or drop your anchor. Your ship will not sail while anchored.',
      'Hold W to unfurl sails (0%–100%) and S to reef/slow them; steer left and right with A and D.',
      'Watch the HUD Wind Alignment readout: Full Wind grants maximum knots, Crosswind gives balanced speed, and Headwind slows progress.',
    ],
    controls: ['E Take/Leave Helm', 'Space Anchor', 'W/S Sails', 'A/D Rudder'],
    keywords: ['ship', 'sail', 'anchor', 'wind', 'helm', 'steer', 'speed', 'knots'],
  },
  {
    id: 'sailing_damage_control',
    category: 'sailing',
    title: 'Ship Repairs, Fire, Leaks & Bilge Water',
    summary: 'Keep your hull afloat during storms and cannon duels through active damage control.',
    details: [
      'Cannon hits and reefs can open hull leaks, tear sails, or ignite deck fires.',
      'Press H aboard ship (requires Timber Planks) to patch active leaks and mend torn sails.',
      'Press X aboard ship to douse active deck fires before they drain hull integrity.',
      'Press B aboard ship when your bilge water rises to bail water overboard, or visit any Shipwright for a full drydock repair.',
    ],
    controls: ['H Patch Leaks/Sails', 'X Douse Fire', 'B Bail Bilge Water', 'F1–F4 Station Role'],
    keywords: ['repair', 'planks', 'leaks', 'fire', 'water', 'sink', 'hull', 'bilge', 'unstuck'],
  },

  // EXPLORATION
  {
    id: 'exploration_regions',
    category: 'exploration',
    title: 'Charting Islands & Maritime Regions',
    summary: 'Explore six distinct ocean regions from Tortuga Harbor to the frozen Far Meridian.',
    details: [
      'Sail within sight of uncharted islands to discover them, earn XP, and reveal landmarks on your World Map [M].',
      'Regions include the Core Archipelago, Shattered Archipelago, Crownfall Coast, The Sunken Kingdom, Ashen Frontier, and The Far Meridian.',
      'Use your Spyglass [Z] to identify distant islands, merchant vessels, world events, and enemy warships.',
      'Claim completed regional exploration milestones in your Captain Logbook [L] for bonus gold and reputation.',
    ],
    controls: ['M World Map', 'Z Spyglass', 'L Logbook'],
    keywords: ['islands', 'map', 'regions', 'compass', 'tortuga', 'skull island', 'meridian', 'crownfall'],
    openOverlay: { id: 'map', label: 'Open World Map [M]' },
  },
  {
    id: 'exploration_weather',
    category: 'exploration',
    title: 'Dynamic Weather, Seasons & Living Ocean',
    summary: 'Navigate shifting winds, tropical squalls, dense sea fog, and recurring world events.',
    details: [
      'Weather transitions dynamically between Clear, Cloudy, Foggy, Rain, and Storm conditions (and can also be previewed in Pause Settings).',
      'The Living Ocean calendar cycles seasons, harbor festivals, ghost fleets, merchant convoys, and world boss appearances.',
      'Open the World Almanac [U] to track active world events, participate in harbor festivals, and claim seasonal challenges.',
    ],
    controls: ['U World Almanac', 'F Lantern (Fog/Night)'],
    keywords: ['weather', 'storm', 'fog', 'night', 'season', 'festival', 'world events', 'living ocean'],
    openOverlay: { id: 'living_world', label: 'Open Living Ocean [U]' },
  },
  {
    id: 'exploration_veil_of_stars',
    category: 'exploration',
    title: 'The Veil of Stars, Celestial Navigation & Tides',
    summary: 'Steer by constellations, track Moon Phases & Low/High Tides, and uncover 4 hidden Veil islands.',
    details: [
      'Open the Astral Compass & Star Chart Table [9] to inspect constellations and lock a live celestial sailing bearing onto your HUD compass.',
      'The Veil of Stars lies beyond the eastern edge of the Shattered Isles and features 4 hidden islands: Starfall Atoll, Moonwake Island, The Broken Constellation, and The Astral Observatory.',
      'Watch the Lunar & Tidal Chronometer: Low Tide (~03:00 & ~15:00) opens Moonwake’s Tidal Vault, while High Tide (~09:00 & ~21:00) makes shallow reef channels navigable.',
      'Speak with Elias Northwind in Tortuga Harbor to begin the 6-chapter campaign "The Cartographer’s Last Light".',
    ],
    controls: ['9 Astral Compass', 'M Veil Map Layer', 'E Inspect Landmarks'],
    keywords: ['veil of stars', 'constellation', 'astral compass', 'tide', 'moon phase', 'hidden island', 'observatory', 'elias'],
    openOverlay: { id: 'veil', label: 'Open Veil of Stars [9]' },
  },

  // COMBAT
  {
    id: 'combat_melee_ranged',
    category: 'combat',
    title: 'Cutlass Duels, Flintlock & Healing',
    summary: 'Fight skeleton patrols, fortress guardians, and rival boarding crews on land and deck.',
    details: [
      'Press 1 for your Cutlass and 2 for your Flintlock Pistol.',
      'Left Click swings your cutlass or fires your pistol; Right Click raises a defensive cutlass block to reduce incoming melee damage.',
      'Press R to reload your flintlock when ammo runs low, and press V to drink Grog Provisions to restore health.',
    ],
    controls: ['1 Cutlass', '2 Pistol', 'LMB Attack', 'RMB Block', 'R Reload', 'V Grog Heal'],
    keywords: ['sword', 'cutlass', 'pistol', 'gun', 'shoot', 'block', 'heal', 'grog', 'skeleton', 'combat'],
  },
  {
    id: 'combat_naval',
    category: 'combat',
    title: 'Naval Broadsides, Ordnance & Boarding',
    summary: 'Man port or starboard cannons, swap specialized shot, and board crippled enemy warships.',
    details: [
      'Approach a cannon battery on your ship deck and press E to aim. Use Mouse or WASD to elevate/traverse, then Click or Space to fire.',
      'Switch between 4 ammo types using keys 1–4 or Q: Standard Iron (balanced), Chain Shot (shreds sails), Incendiary (ignites fires), and Heavy Shot (crushing hull damage).',
      'When an enemy ship is severely crippled and close alongside, press G to launch a Boarding Assault for bonus capture gold.',
    ],
    controls: ['E Man Cannon', 'Click/Space Fire', '1–4 / Q Ammo', 'R Reload', 'G Board Ship'],
    keywords: ['cannon', 'broadside', 'ammo', 'chain shot', 'incendiary', 'heavy', 'boarding', 'enemy ship'],
  },

  // TREASURE
  {
    id: 'treasure_hunting',
    category: 'treasure',
    title: 'Treasure Maps, Dig Sites & Stowed Hold',
    summary: 'Follow map clues to X-marked shores, dig up chests, and return them safely to port.',
    details: [
      'Inspect your owned Treasure Charts and active quests to identify target islands and landmarks.',
      'Look for glowing X-marked sand mounds on island beaches and ruins, then press E to dig.',
      'Collected chests are stowed in your Cargo Hold [I] up to your ship storage capacity. Sell them at any Gold Merchant or roaming Merchant Vessel.',
    ],
    controls: ['E Dig Mound', 'I Cargo Hold', 'J Voyages'],
    keywords: ['dig', 'chest', 'gold', 'relic', 'map', 'treasure', 'sell', 'merchant'],
    openOverlay: { id: 'inventory', label: 'Open Cargo Hold [I]' },
  },
  {
    id: 'treasure_story',
    category: 'treasure',
    title: 'Voyage Contracts & The Forgotten Legacy Story',
    summary: 'Balance repeatable contracts with the multi-chapter original pirate story campaign.',
    details: [
      'Track any accepted contract in Voyages [J] to display its golden compass bearing and distance at the top of your HUD.',
      'Open the Story Journal [O] to follow The Forgotten Legacy chapters, speak with key story characters, and review your branching choices.',
    ],
    controls: ['J Voyages', 'O Story Campaign', 'E Talk to NPCs'],
    keywords: ['quest', 'voyage', 'story', 'campaign', 'chapter', 'dialogue', 'vance', 'vale'],
    openOverlay: { id: 'campaign', label: 'Open Story Campaign [O]' },
  },

  // DIVING
  {
    id: 'diving_basics',
    category: 'diving',
    title: 'Diving Beneath the Waves & Oxygen Survival',
    summary: 'Submerge into coral gardens, sunken wrecks, and abyssal trenches while managing oxygen and pressure.',
    details: [
      'Jump into open water and hold C (or Ctrl) to dive downward; hold Space to ascend toward the surface.',
      'Watch your Oxygen gauge and Abyssal Depth readout carefully—deeper zones increase pressure and require upgraded diving gear.',
      'Use Underwater Sonar [X] while submerged to ping nearby sunken relics, diving bells, and abyssal landmarks.',
      'Equip stronger diving suits, air tanks, and pressure gear via the Shipwright Outfitter or Abyss Journal [B].',
    ],
    controls: ['C/Ctrl Dive Down', 'Space Surface', 'X Abyss Sonar', 'E Salvage/Bell', 'B Abyss Journal'],
    keywords: ['underwater', 'dive', 'swim', 'oxygen', 'pressure', 'sonar', 'abyss', 'bell', 'shark'],
    openOverlay: { id: 'abyss', label: 'Open Abyss Journal [B]' },
  },

  // ECONOMY
  {
    id: 'economy_ships_trade',
    category: 'economy',
    title: 'Shipyards, Upgrades, Crew & Port Trade',
    summary: 'Reinvest treasure into faster sails, tougher hulls, larger ship classes, crew specialists, and trade routes.',
    details: [
      'Visit a Shipwright ([E]) to buy functional upgrades (Sails, Hull, Cannons, Storage) and visual customization (Flags, Figureheads, Outfits), or commission larger ship classes up to Legendary vessels.',
      'Open Pirate Society [N] while docked to buy low-priced local commodities and sell them at ports where demand is high.',
      'Recruit and train Sailors, Gunners, Repairers, Navigators, and Mercenaries in Crew & Captain [K] for passive ship bonuses.',
    ],
    controls: ['E Shipwright/Merchant', 'N Society & Trade', 'K Crew & Captain'],
    keywords: ['gold', 'buy', 'sell', 'upgrade', 'shipyard', 'sloop', 'brigantine', 'galleon', 'crew', 'trade'],
    openOverlay: { id: 'society', label: 'Open Society & Trade [N]' },
  },

  // FACTIONS
  {
    id: 'factions_diplomacy',
    category: 'factions',
    title: 'Reputation, Notoriety & Seven Seas Diplomacy',
    summary: 'Shape your standing with the four local factions and the Great Powers of the Seven Seas.',
    details: [
      'Trading, completing contracts, and defeating rival raiders raise standing with the Free Sailors, Royal Navy, Golden Trade Company, or Abyssal Order.',
      'High Notoriety draws Royal Navy patrols and bounty hunters; pay off a Royal Pardon in Society [N] to restore lawful access to Crownfall.',
      'Open Seven Seas Diplomacy [7] to negotiate treaties, resolve political conflicts, and guide the Accord of the Seven Seas.',
    ],
    controls: ['N Factions & Bounties', '7 Seven Seas Diplomacy'],
    keywords: ['faction', 'reputation', 'notoriety', 'bounty', 'pardon', 'treaty', 'diplomacy', 'kingdom'],
    openOverlay: { id: 'seven_seas', label: 'Open Seven Seas [7]' },
  },

  // ADVANCED
  {
    id: 'advanced_fleet_mastery',
    category: 'advanced',
    title: 'Fleet Warfare, Fortress Sieges & Captain Mastery',
    summary: 'Command multi-ship formations, besiege coastal fortresses, and specialize your endgame build.',
    details: [
      'Open Fleet Command [T] to recruit escort vessels, commission legendary warships, set battle formations, and launch coastal fortress sieges or blockade battles.',
      'Open Captain Mastery [Y] to unlock mastery paths, equip Ship & Combat Specializations, launch Far Meridian expeditions, and attempt Legends Trials.',
      'Press P to open the Shared Ocean Multiplayer lobby when connected to the game server.',
    ],
    controls: ['T Fleet Command', 'Y Mastery & Endgame', 'P Shared Ocean'],
    keywords: ['fleet', 'formation', 'fortress', 'siege', 'mastery', 'endgame', 'multiplayer', 'coop'],
    openOverlay: { id: 'fleet', label: 'Open Fleet Command [T]' },
  },
  {
    id: 'advanced_community_guilds',
    category: 'advanced',
    title: 'The Pirate Assembly, Guilds, Friends & Community',
    summary: 'Build your Captain identity, add friends, charter Pirate Guilds, form 4-player parties, and compete on verified leaderboards.',
    details: [
      'Press 8 (or click Community on the Title Screen or HUD) to open The Pirate Assembly & Community Hub.',
      'Register a persistent Captain account to customize your portrait, emblem, bio, ship showcase, and privacy settings.',
      'Search real registered captains by Player ID or username to add friends, form up to 4-player parties, and launch Shared Ocean voyages together.',
      'Charter or join a Pirate Guild to run cooperative Guild Voyages, post officer notices, climb Guild Levels, and chat in real time across Global, Guild, Party, Direct, and Proximity channels.',
    ],
    controls: ['8 Community Hub', 'P Shared Ocean', 'Esc Close Modal'],
    keywords: ['guild', 'community', 'friends', 'party', 'chat', 'leaderboard', 'events', 'pirate assembly', 'profile', 'block', 'mute'],
  },
];

export function searchHandbookTopics(
  query: string,
  category: HandbookCategoryId | 'all' = 'all',
): HandbookTopic[] {
  const normalized = query.trim().toLowerCase();
  return HANDBOOK_TOPICS.filter((topic) => {
    if (category !== 'all' && topic.category !== category) return false;
    if (!normalized) return true;
    const haystack = [
      topic.title,
      topic.summary,
      ...topic.details,
      ...topic.controls,
      ...topic.keywords,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized);
  });
}

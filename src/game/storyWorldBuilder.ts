import * as THREE from 'three';
import {
  LORE_ENTRIES,
  STORY_CHARACTERS,
  STORY_CHARACTER_ORDER,
  STORY_WORLD_MARKERS,
} from './campaignData';
import type { LoreEntryDef, StoryCharacterId, StoryCharacterProfile } from './campaignTypes';
import { buildPirateCharacter, type PirateCharacterRig } from './models';
import { getDockHeightAt, getTerrainHeightAt } from './simulation';
import type { ProceduralTextureSet } from './textures';

export type StoryLandmarkId = keyof typeof STORY_WORLD_MARKERS;

export interface StoryNpcEntity {
  id: StoryCharacterId;
  profile: StoryCharacterProfile;
  rig: PirateCharacterRig;
  beacon: THREE.Mesh;
  baseY: number;
  x: number;
  z: number;
}

export interface StoryLandmarkEntity {
  id: StoryLandmarkId;
  label: string;
  x: number;
  y: number;
  z: number;
  group: THREE.Group;
  pulseMesh: THREE.Mesh;
  underwater?: boolean;
}

export interface LoreTabletEntity {
  entry: LoreEntryDef;
  x: number;
  y: number;
  z: number;
  group: THREE.Group;
  glint: THREE.Mesh;
  discovered: boolean;
}

export interface StoryBossRig {
  root: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  telegraphRing: THREE.Mesh;
  shockwaveRing: THREE.Mesh;
  crownOrHalo: THREE.Object3D;
}

export interface StoryWorldHandles {
  storyNpcs: StoryNpcEntity[];
  landmarks: StoryLandmarkEntity[];
  loreTablets: LoreTabletEntity[];
  morganBossRig: StoryBossRig;
  drownedKingRig: StoryBossRig;
  updateStoryWorld: (time: number) => void;
}

function resolveGroundY(x: number, z: number, minLandY = 1.25): number {
  const dockY = getDockHeightAt(x, z);
  if (dockY !== null) return dockY;
  const terrain = getTerrainHeightAt(x, z);
  return Math.max(minLandY, terrain.height);
}

export function buildStoryWorld(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  discoveredLoreIds: string[] = [],
): StoryWorldHandles {
  const storyNpcs: StoryNpcEntity[] = [];
  const landmarks: StoryLandmarkEntity[] = [];
  const loreTablets: LoreTabletEntity[] = [];

  // 1. Physical Story NPCs (5 living characters across Tortuga, Crownfall, Skull Reach, Misty Island)
  for (const charId of STORY_CHARACTER_ORDER) {
    const profile = STORY_CHARACTERS[charId];
    if (!profile.worldPos) continue;
    const { x, z, facing } = profile.worldPos;
    const rig = buildPirateCharacter(textures, {
      coatColor: profile.coatColor,
      hatColor: profile.hatColor,
      sashColor: profile.sashColor,
      isPlayer: false,
    });
    const baseY = resolveGroundY(x, z, 1.35);
    rig.root.position.set(x, baseY, z);
    rig.root.rotation.y = facing;

    // Distinctive floating story-quest diamond above character's hat
    const beaconMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(profile.accentColor),
      transparent: true,
      opacity: 0.92,
    });
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), beaconMat);
    beacon.position.set(0, 2.75, 0);
    rig.root.add(beacon);

    // Subtle ground ring to signify main story character
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.86, 20),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(profile.accentColor),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.36,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    rig.root.add(ring);

    scene.add(rig.root);
    storyNpcs.push({
      id: charId,
      profile,
      rig,
      beacon,
      baseY,
      x,
      z,
    });
  }

  const ancientStoneMat = new THREE.MeshStandardMaterial({
    color: 0x2a363c,
    roughness: 0.62,
    metalness: 0.18,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xc29346,
    roughness: 0.32,
    metalness: 0.78,
  });
  const emeraldGlowMat = new THREE.MeshStandardMaterial({
    color: 0x3ef0c2,
    emissive: 0x1fcfa2,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const goldGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd76e,
    emissive: 0xd99b26,
    emissiveIntensity: 1.2,
    roughness: 0.25,
  });

  // 2A. Tortuga First Dynasty Resonator Pedestal beside Elara Wren
  {
    const m = STORY_WORLD_MARKERS.tortugaResonator;
    const y = resolveGroundY(m.x, m.z, 1.4);
    const g = new THREE.Group();
    g.position.set(m.x, y, m.z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.98, 1.05, 8), ancientStoneMat);
    base.position.y = 0.52;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.06, 8, 20), bronzeMat);
    ring.position.y = 1.62;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), emeraldGlowMat);
    crystal.position.y = 1.62;
    g.add(base, ring, crystal);
    scene.add(g);
    landmarks.push({ id: 'tortugaResonator', label: m.label, x: m.x, y, z: m.z, group: g, pulseMesh: crystal });
  }

  // 2B. Chapter 1 Luminous Reef Anomaly at Sea (north-northeast of Tortuga)
  {
    const m = STORY_WORLD_MARKERS.ch1SeaAnomaly;
    const g = new THREE.Group();
    g.position.set(m.x, 0.15, m.z);

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x4df5cf,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 3.6, 26, 16, 1, true), beamMat);
    beam.position.y = 13;

    const surfaceRing = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 6.4, 28),
      new THREE.MeshBasicMaterial({
        color: 0x5effd8,
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
      }),
    );
    surfaceRing.rotation.x = -Math.PI / 2;
    surfaceRing.position.y = 0.35;

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), emeraldGlowMat);
    core.position.y = 3.2;

    g.add(beam, surfaceRing, core);
    scene.add(g);
    landmarks.push({ id: 'ch1SeaAnomaly', label: m.label, x: m.x, y: 0.5, z: m.z, group: g, pulseMesh: core });
  }

  // 2C. Chapter 1 Mysterious First Dynasty Shipwreck (tilted ancient barque with glowing prow astrolabe)
  {
    const m = STORY_WORLD_MARKERS.ch1Shipwreck;
    const g = new THREE.Group();
    g.position.set(m.x, 0.25, m.z);

    const rockMat = new THREE.MeshStandardMaterial({ color: 0x3a4348, roughness: 0.92 });
    const reefRock = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 1), rockMat);
    reefRock.scale.set(1.5, 0.65, 1.3);
    reefRock.position.set(0, -0.4, 0);

    const darkCedar = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.88 });
    const hullGroup = new THREE.Group();
    hullGroup.rotation.set(0.18, 0.72, -0.26);

    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 10.6), darkCedar);
    hull.position.set(0, 1.1, 0);
    const prow = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.2, 4), darkCedar);
    prow.rotation.x = Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.position.set(0, 1.25, 6.8);

    const brokenMast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 7.6, 8), darkCedar);
    brokenMast.position.set(0, 4.5, 0.4);
    brokenMast.rotation.z = 0.22;

    const yardArm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.6, 6), darkCedar);
    yardArm.rotation.z = Math.PI / 2 + 0.3;
    yardArm.position.set(0.6, 5.6, 0.4);

    // Glowing carved First Dynasty astrolabe symbol on the prow
    const prowAstrolabe = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 8, 20), emeraldGlowMat);
    prowAstrolabe.position.set(0, 2.25, 6.5);
    const glyphCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), emeraldGlowMat);
    glyphCore.position.set(0, 2.25, 6.5);

    hullGroup.add(hull, prow, brokenMast, yardArm, prowAstrolabe, glyphCore);
    g.add(reefRock, hullGroup);
    scene.add(g);
    landmarks.push({ id: 'ch1Shipwreck', label: m.label, x: m.x, y: 1.5, z: m.z, group: g, pulseMesh: glyphCore });
  }

  // 2D. Chapter 2 Lost Cartographer's Vault Stone (Verdant Ruins)
  {
    const m = STORY_WORLD_MARKERS.ch2MapFragment;
    const y = resolveGroundY(m.x, m.z, 1.5);
    const g = new THREE.Group();
    g.position.set(m.x, y, m.z);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.35, 1.2), ancientStoneMat);
    slab.position.y = 0.68;
    const mapOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), goldGlowMat);
    mapOrb.position.y = 1.85;
    g.add(slab, mapOrb);
    scene.add(g);
    landmarks.push({ id: 'ch2MapFragment', label: m.label, x: m.x, y, z: m.z, group: g, pulseMesh: mapOrb });
  }

  // 2E. Chapter 3 Crownfall Restricted Admiralty Archives Chest
  {
    const m = STORY_WORLD_MARKERS.ch3ArchiveDesk;
    const y = resolveGroundY(m.x, m.z, 1.5);
    const g = new THREE.Group();
    g.position.set(m.x, y, m.z);
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 1.05, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x1d304d, roughness: 0.55 }),
    );
    desk.position.y = 0.52;
    const seal = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), goldGlowMat);
    seal.position.y = 1.55;
    g.add(desk, seal);
    scene.add(g);
    landmarks.push({ id: 'ch3ArchiveDesk', label: m.label, x: m.x, y, z: m.z, group: g, pulseMesh: seal });
  }

  // 2F. Chapter 4 Blacktide's Stolen Dynasty Cargo Crate (Skull Reach)
  {
    const m = STORY_WORLD_MARKERS.ch4StolenCargo;
    const y = resolveGroundY(m.x, m.z, 1.4);
    const g = new THREE.Group();
    g.position.set(m.x, y, m.z);
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.3, 1.6),
      new THREE.MeshStandardMaterial({ color: 0x5c231c, roughness: 0.78 }),
    );
    crate.position.y = 0.65;
    const starKey = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), emeraldGlowMat);
    starKey.position.y = 1.85;
    g.add(crate, starKey);
    scene.add(g);
    landmarks.push({ id: 'ch4StolenCargo', label: m.label, x: m.x, y, z: m.z, group: g, pulseMesh: starKey });
  }

  // 2G. Chapter 8 Submerged Altar of the Heart of the Abyss (Sunken Kingdom)
  {
    const m = STORY_WORLD_MARKERS.ch8AbyssalCore;
    const y = -13.2;
    const g = new THREE.Group();
    g.position.set(m.x, y, m.z);

    const dais = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.4, 1.6, 10), ancientStoneMat);
    dais.position.y = 0.8;
    const arch1 = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.22, 8, 24), bronzeMat);
    arch1.position.y = 3.6;
    const heartCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.1, 1),
      new THREE.MeshStandardMaterial({
        color: 0x62f2ff,
        emissive: 0x26cfff,
        emissiveIntensity: 2.0,
        roughness: 0.12,
      }),
    );
    heartCore.position.y = 3.6;

    // Towering light beam visible from the surface so players can locate the submerged sanctum
    const sanctumBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 2.2, 22, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x60f0ff,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    sanctumBeam.position.y = 11.5;

    g.add(dais, arch1, heartCore, sanctumBeam);
    scene.add(g);
    landmarks.push({
      id: 'ch8AbyssalCore',
      label: m.label,
      x: m.x,
      y,
      z: m.z,
      group: g,
      pulseMesh: heartCore,
      underwater: true,
    });
  }

  // 3. Physical Inspectable Lore Tablets & Harbor Ledgers
  for (const entry of LORE_ENTRIES) {
    if (!entry.worldPos) continue;
    const { x, z } = entry.worldPos;
    const y = resolveGroundY(x, z, 1.3);
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const isLedger = entry.id === 'lore_tortuga_ledger';
    if (isLedger) {
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.85, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x6b4728, roughness: 0.82 }),
      );
      crate.position.y = 0.42;
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.1, 0.34),
        new THREE.MeshStandardMaterial({ color: 0xebd7aa, roughness: 0.65 }),
      );
      book.position.set(0, 0.9, 0);
      book.rotation.y = 0.3;
      g.add(crate, book);
    } else {
      const stele = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.75, 0.38), ancientStoneMat);
      stele.position.y = 0.88;
      const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.9, 0.42), emeraldGlowMat);
      runeStrip.position.y = 0.98;
      g.add(stele, runeStrip);
    }

    const discovered = discoveredLoreIds.includes(entry.id);
    const glint = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshBasicMaterial({
        color: isLedger ? 0xffdf75 : 0x5ef7d2,
        transparent: true,
        opacity: discovered ? 0.2 : 0.88,
      }),
    );
    glint.position.y = isLedger ? 1.55 : 2.2;
    glint.visible = !discovered;
    g.add(glint);

    scene.add(g);
    loreTablets.push({
      entry,
      x,
      y,
      z,
      group: g,
      glint,
      discovered,
    });
  }

  // 4. Story Boss B Rig: Morgan Blacktide (Crimson Corsair Warlord, hidden until duel triggered)
  const morganBossRig: StoryBossRig = (() => {
    const root = new THREE.Group();
    const rig = buildPirateCharacter(textures, {
      coatColor: 0x8b1616,
      hatColor: 0x141010,
      sashColor: 0xffc247,
      isPlayer: false,
    });
    rig.root.scale.setScalar(1.24);
    root.add(rig.root);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xff5a36,
      emissive: 0xd9381e,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    });
    const aura = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 8, 24), bodyMat);
    aura.rotation.x = Math.PI / 2;
    aura.position.y = 0.14;
    root.add(aura);

    const telegraphRing = new THREE.Mesh(
      new THREE.RingGeometry(2.4, 3.2, 28),
      new THREE.MeshBasicMaterial({
        color: 0xff5436,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
      }),
    );
    telegraphRing.rotation.x = -Math.PI / 2;
    telegraphRing.position.y = 0.16;
    telegraphRing.visible = false;
    root.add(telegraphRing);

    const shockwaveRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 2.2, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffa64d,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      }),
    );
    shockwaveRing.rotation.x = -Math.PI / 2;
    shockwaveRing.position.y = 0.25;
    shockwaveRing.visible = false;
    root.add(shockwaveRing);

    root.visible = false;
    scene.add(root);
    return { root, bodyMat, telegraphRing, shockwaveRing, crownOrHalo: aura };
  })();

  // 5. Story Boss D Rig: Vaelor, The Drowned King (Towering Spectral Sovereign at Sunken Sanctum)
  const drownedKingRig: StoryBossRig = (() => {
    const root = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x227c9d,
      emissive: 0x24d4ff,
      emissiveIntensity: 0.95,
      roughness: 0.22,
      metalness: 0.55,
      transparent: true,
      opacity: 0.92,
    });
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x102836,
      roughness: 0.4,
      metalness: 0.72,
    });

    // Floating spectral robe & royal chestplate
    const cloak = new THREE.Mesh(new THREE.ConeGeometry(1.35, 3.6, 8), armorMat);
    cloak.position.y = 1.8;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.72, 1.8, 8), bodyMat);
    torso.position.y = 3.0;
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), bodyMat);
    head.position.y = 4.35;

    // Abyssal Crown & Orbiting Rune Halo
    const crownGroup = new THREE.Group();
    crownGroup.position.y = 4.95;
    const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.09, 8, 16), goldGlowMat);
    crownBand.rotation.x = Math.PI / 2;
    crownGroup.add(crownBand);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 5), goldGlowMat);
      spire.position.set(Math.cos(a) * 0.62, 0.28, Math.sin(a) * 0.62);
      crownGroup.add(spire);
    }
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.08, 8, 28), emeraldGlowMat);
    halo.position.y = -1.7;
    crownGroup.add(halo);

    // Royal Abyssal Trident Scepter
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 8), bronzeMat);
    staff.position.set(1.35, 2.9, 0.35);
    staff.rotation.z = -0.18;
    const tridentTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), emeraldGlowMat);
    tridentTip.position.set(1.75, 5.1, 0.35);

    const telegraphRing = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 5.4, 32),
      new THREE.MeshBasicMaterial({
        color: 0x45f2ff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.62,
      }),
    );
    telegraphRing.rotation.x = -Math.PI / 2;
    telegraphRing.position.y = 0.6;
    telegraphRing.visible = false;

    const shockwaveRing = new THREE.Mesh(
      new THREE.RingGeometry(2.0, 3.8, 32),
      new THREE.MeshBasicMaterial({
        color: 0x7ef7ff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      }),
    );
    shockwaveRing.rotation.x = -Math.PI / 2;
    shockwaveRing.position.y = 1.6;
    shockwaveRing.visible = false;

    root.add(cloak, torso, head, crownGroup, staff, tridentTip, telegraphRing, shockwaveRing);
    root.position.set(
      STORY_WORLD_MARKERS.ch8AbyssalCore.x,
      -10.5,
      STORY_WORLD_MARKERS.ch8AbyssalCore.z,
    );
    root.visible = false;
    scene.add(root);
    return { root, bodyMat, telegraphRing, shockwaveRing, crownOrHalo: crownGroup };
  })();

  const updateStoryWorld = (time: number) => {
    for (let i = 0; i < storyNpcs.length; i++) {
      const npc = storyNpcs[i];
      npc.beacon.rotation.y = time * 1.9 + i;
      npc.beacon.position.y = 2.72 + Math.sin(time * 2.6 + i * 1.1) * 0.14;
      npc.rig.root.position.y = npc.baseY + Math.sin(time * 2.1 + i * 0.8) * 0.025;
    }
    for (let i = 0; i < landmarks.length; i++) {
      const lm = landmarks[i];
      lm.pulseMesh.rotation.y = time * 1.6 + i;
      lm.pulseMesh.rotation.x = Math.sin(time * 1.2 + i) * 0.22;
      const s = 0.94 + Math.sin(time * 3.1 + i) * 0.1;
      lm.pulseMesh.scale.setScalar(s);
    }
    for (let i = 0; i < loreTablets.length; i++) {
      const lt = loreTablets[i];
      if (!lt.discovered) {
        lt.glint.rotation.y = time * 2.2 + i;
        lt.glint.position.y = (lt.entry.id === 'lore_tortuga_ledger' ? 1.55 : 2.2) + Math.sin(time * 2.8 + i) * 0.12;
      }
    }
    if (morganBossRig.root.visible) {
      morganBossRig.crownOrHalo.rotation.z = time * 2.4;
    }
    if (drownedKingRig.root.visible) {
      drownedKingRig.crownOrHalo.rotation.y = time * 1.65;
    }
  };

  return {
    storyNpcs,
    landmarks,
    loreTablets,
    morganBossRig,
    drownedKingRig,
    updateStoryWorld,
  };
}

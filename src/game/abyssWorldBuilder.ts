import * as THREE from 'three';
import {
  ABYSS_BIOMES,
  ABYSS_BIOME_ORDER,
  ABYSS_BOSSES,
  ABYSS_BOSS_ORDER,
  ABYSS_PUZZLES,
  ABYSS_PUZZLE_ORDER,
  ABYSS_SALVAGE_NODES,
  ABYSS_SHIPWRECKS,
  AIR_POCKETS,
  CORAL_HAZARDS,
  DIVING_BELL_STATIONS,
  MARINE_SPECIES,
  SUBMERGED_ARCHIVES,
  THERMAL_VENTS,
  getThermalVentState,
} from './abyss';
import type {
  AbyssBiomeId,
  AbyssBossId,
  AbyssBossRuntime,
  AbyssPuzzleId,
  MarineCreatureRuntime,
  MarineSpeciesId,
} from './abyssTypes';

export interface AbyssVentVisual {
  id: string;
  biomeId: AbyssBiomeId;
  root: THREE.Group;
  plumeMesh: THREE.Mesh;
  glowMat: THREE.MeshStandardMaterial;
}

export interface AbyssSalvageVisual {
  id: string;
  biomeId: AbyssBiomeId;
  root: THREE.Group;
  orbMesh: THREE.Mesh;
}

export interface AbyssPuzzleNodeVisual {
  puzzleId: AbyssPuzzleId;
  nodeId: string;
  root: THREE.Group;
  gemMat: THREE.MeshStandardMaterial;
  rotatableMesh?: THREE.Object3D;
}

export interface AbyssBossVisual {
  id: AbyssBossId;
  root: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
  shieldMesh?: THREE.Mesh;
  tailSegments: THREE.Object3D[];
}

export interface AbyssCreatureVisual {
  uid: string;
  speciesId: MarineSpeciesId;
  biomeId: AbyssBiomeId;
  root: THREE.Group;
  tailMesh?: THREE.Object3D;
  wingLeft?: THREE.Object3D;
  wingRight?: THREE.Object3D;
}

export interface AbyssWorldRig {
  root: THREE.Group;
  biomeGroups: Record<AbyssBiomeId, THREE.Group>;
  vents: AbyssVentVisual[];
  airPocketRings: THREE.Mesh[];
  divingBellRings: THREE.Mesh[];
  salvageVisuals: Map<string, AbyssSalvageVisual>;
  puzzleNodeVisuals: AbyssPuzzleNodeVisual[];
  archiveBeacons: Map<string, THREE.Mesh>;
  cathedralVaultDoor: THREE.Mesh;
  creatures: Map<string, AbyssCreatureVisual>;
  bosses: Record<AbyssBossId, AbyssBossVisual>;
  fishSchoolMesh: THREE.InstancedMesh;
  fishSchoolOffsets: Array<{ baseX: number; baseY: number; baseZ: number; phase: number; radius: number }>;
  marineSnowMesh: THREE.InstancedMesh;
  marineSnowSeeds: Float32Array;
  sunShaftsGroup: THREE.Group;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildCompositeShipwreck(
  length: number,
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  barnacleMat: THREE.Material,
  brassMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const half = length * 0.5;
  const beam = length * 0.27;

  // Primary keel & split hull sides
  const keel = new THREE.Mesh(new THREE.BoxGeometry(beam * 0.45, 1.0, length * 0.96), darkWoodMat);
  keel.position.y = 0.5;
  g.add(keel);

  const portHull = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.8, length * 0.85), woodMat);
  portHull.position.set(-beam * 0.48, 1.8, -0.5);
  portHull.rotation.z = 0.18;
  g.add(portHull);

  const stbdHull = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.4, length * 0.72), woodMat);
  stbdHull.position.set(beam * 0.48, 1.6, 1.1);
  stbdHull.rotation.z = -0.26;
  g.add(stbdHull);

  // Curved broken ribs arching above open cargo hold
  const ribGeo = new THREE.TorusGeometry(beam * 0.48, 0.16, 6, 12, Math.PI);
  for (let i = -3; i <= 3; i++) {
    const rib = new THREE.Mesh(ribGeo, darkWoodMat);
    rib.position.set(0, 1.2, i * (length * 0.11));
    rib.rotation.x = Math.PI;
    g.add(rib);
  }

  // Tilted stern forecastle cabin (accessible entrance gap)
  const sternDeck = new THREE.Mesh(new THREE.BoxGeometry(beam * 0.94, 0.4, length * 0.28), woodMat);
  sternDeck.position.set(0, 2.8, -half * 0.62);
  sternDeck.rotation.x = 0.12;
  g.add(sternDeck);

  // Snapped mainmast + fallen yardarm
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, length * 0.42, 8), darkWoodMat);
  mast.position.set(0.2, length * 0.22, 0.8);
  mast.rotation.z = 0.24;
  mast.rotation.x = -0.14;
  g.add(mast);

  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, length * 0.3, 7), darkWoodMat);
  bowsprit.position.set(0, 2.2, half * 0.85);
  bowsprit.rotation.x = Math.PI * 0.36;
  g.add(bowsprit);

  // Barnacle & coral encrustation accents + brass stern lantern
  const crust = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), barnacleMat);
  crust.position.set(-beam * 0.35, 1.2, half * 0.3);
  crust.scale.set(1.2, 0.7, 1.4);
  g.add(crust);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.55, 6), brassMat);
  lantern.position.set(0, 3.35, -half * 0.82);
  g.add(lantern);

  return g;
}

function buildCompositeCreatureMesh(speciesId: MarineSpeciesId): {
  root: THREE.Group;
  tailMesh?: THREE.Object3D;
  wingLeft?: THREE.Object3D;
  wingRight?: THREE.Object3D;
} {
  const spec = MARINE_SPECIES[speciesId];
  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: spec.primaryHex,
    roughness: 0.45,
    metalness: 0.1,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: spec.accentHex,
    emissive: spec.accentHex,
    emissiveIntensity: spec.behavior === 'light_curious' || speciesId === 'blackwater_angler' ? 0.85 : 0.25,
    roughness: 0.3,
  });

  if (speciesId === 'azure_moon_jelly') {
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
      new THREE.MeshStandardMaterial({
        color: spec.primaryHex,
        emissive: spec.accentHex,
        emissiveIntensity: 0.65,
        transparent: true,
        opacity: 0.72,
        roughness: 0.15,
      }),
    );
    root.add(bell);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), accentMat);
    core.position.y = 0.1;
    root.add(core);
    const tendrils = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.015, 1.4, 5), accentMat);
      t.position.set(Math.cos(a) * 0.32, -0.7, Math.sin(a) * 0.32);
      tendrils.add(t);
    }
    root.add(tendrils);
    return { root, tailMesh: tendrils };
  }

  if (speciesId === 'emerald_sand_ray' || speciesId === 'royal_manta_ray') {
    const scale = speciesId === 'royal_manta_ray' ? 1.65 : 0.92;
    const torso = new THREE.Mesh(new THREE.ConeGeometry(0.65 * scale, 1.6 * scale, 5), bodyMat);
    torso.rotation.x = Math.PI * 0.5;
    torso.scale.set(1, 1, 0.26);
    root.add(torso);

    const wingGeo = new THREE.BoxGeometry(1.4 * scale, 0.1 * scale, 1.1 * scale);
    const wingLeft = new THREE.Group();
    const wl = new THREE.Mesh(wingGeo, bodyMat);
    wl.position.x = -0.68 * scale;
    wingLeft.add(wl);
    root.add(wingLeft);

    const wingRight = new THREE.Group();
    const wr = new THREE.Mesh(wingGeo, bodyMat);
    wr.position.x = 0.68 * scale;
    wingRight.add(wr);
    root.add(wingRight);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42 * scale, 0.14 * scale, 0.9 * scale), accentMat);
    stripe.position.y = 0.08 * scale;
    root.add(stripe);

    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * scale, 0.015 * scale, 1.7 * scale, 5), accentMat);
    tail.rotation.x = Math.PI * 0.5;
    tail.position.z = -1.3 * scale;
    root.add(tail);
    return { root, tailMesh: tail, wingLeft, wingRight };
  }

  if (speciesId === 'ancient_sea_turtle') {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1.45, 12, 8), bodyMat);
    shell.scale.set(1.0, 0.45, 1.25);
    root.add(shell);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.16, 6, 14), accentMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.scale.set(1, 1.2, 1);
    root.add(rim);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 8, 8), bodyMat);
    head.position.set(0, -0.05, 1.9);
    root.add(head);

    const flpGeo = new THREE.BoxGeometry(1.3, 0.14, 0.52);
    const wingLeft = new THREE.Group();
    wingLeft.position.set(-1.1, -0.1, 0.65);
    const fl = new THREE.Mesh(flpGeo, bodyMat);
    fl.position.x = -0.55;
    wingLeft.add(fl);
    root.add(wingLeft);

    const wingRight = new THREE.Group();
    wingRight.position.set(1.1, -0.1, 0.65);
    const fr = new THREE.Mesh(flpGeo, bodyMat);
    fr.position.x = 0.55;
    wingRight.add(fr);
    root.add(wingRight);
    return { root, wingLeft, wingRight };
  }

  if (speciesId === 'trench_giant_squid') {
    const mantle = new THREE.Mesh(new THREE.ConeGeometry(0.78, 3.2, 10), bodyMat);
    mantle.rotation.x = -Math.PI * 0.5;
    mantle.position.z = 0.6;
    root.add(mantle);

    const finL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.9), accentMat);
    finL.position.set(0, 0, 1.7);
    root.add(finL);

    const eyes = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), accentMat);
    eyes.position.set(0, 0.25, -0.75);
    root.add(eyes);

    const tentacles = new THREE.Group();
    tentacles.position.z = -1.0;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.04, 2.8, 6), bodyMat);
      tent.rotation.x = Math.PI * 0.5;
      tent.position.set(Math.cos(a) * 0.35, Math.sin(a) * 0.35, -1.2);
      tentacles.add(tent);
    }
    root.add(tentacles);
    return { root, tailMesh: tentacles };
  }

  if (speciesId === 'amber_seabed_crab') {
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.28, 8), bodyMat);
    root.add(shell);
    const clawL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), accentMat);
    clawL.position.set(-0.55, 0.08, 0.5);
    root.add(clawL);
    const clawR = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), accentMat);
    clawR.position.set(0.55, 0.08, 0.5);
    root.add(clawR);
    return { root };
  }

  // Shark / Moray / Angler / Stalker / Dartfish composite fish hull
  const scale =
    speciesId === 'graveyard_stalker'
      ? 1.8
      : speciesId === 'silvertip_reef_shark'
        ? 1.35
        : speciesId === 'abyssal_moray'
          ? 1.2
          : speciesId === 'blackwater_angler'
            ? 1.15
            : 0.65;

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.52 * scale, 2.6 * scale, 8), bodyMat);
  body.rotation.x = Math.PI * 0.5;
  body.scale.set(0.82, 1.0, 1.0);
  root.add(body);

  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.22 * scale, 0.85 * scale, 4), accentMat);
  dorsal.position.set(0, 0.52 * scale, 0.1 * scale);
  dorsal.rotation.x = -0.35;
  root.add(dorsal);

  const pecGeo = new THREE.BoxGeometry(1.1 * scale, 0.08 * scale, 0.42 * scale);
  const pec = new THREE.Mesh(pecGeo, bodyMat);
  pec.position.set(0, -0.1 * scale, 0.25 * scale);
  root.add(pec);

  if (speciesId === 'blackwater_angler') {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.2, 5), bodyMat);
    stalk.position.set(0, 0.55, 1.15);
    stalk.rotation.x = 0.65;
    root.add(stalk);
    const lure = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), accentMat);
    lure.position.set(0, 0.85, 1.65);
    root.add(lure);
  }

  const tailGroup = new THREE.Group();
  tailGroup.position.z = -1.25 * scale;
  const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.48 * scale, 0.9 * scale, 4), accentMat);
  tailFin.rotation.x = -Math.PI * 0.5;
  tailFin.scale.set(0.24, 1, 1);
  tailFin.position.z = -0.35 * scale;
  tailGroup.add(tailFin);
  root.add(tailGroup);

  return { root, tailMesh: tailGroup };
}

function buildCompositeBossRig(id: AbyssBossId): AbyssBossVisual {
  const spec = ABYSS_BOSSES[id];
  const root = new THREE.Group();
  const tailSegments: THREE.Object3D[] = [];

  const armorMat = new THREE.MeshStandardMaterial({
    color: spec.primaryHex,
    roughness: id === 'abyssal_warden' ? 0.35 : 0.6,
    metalness: id === 'abyssal_warden' ? 0.22 : 0.08,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: spec.accentHex,
    emissive: spec.accentHex,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  if (id === 'abyssal_warden') {
    // Colossal First Dynasty Mechanical Construct
    const torso = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 1), armorMat);
    torso.scale.set(1.0, 1.35, 0.9);
    root.add(torso);

    const core = new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 12), coreMat);
    core.position.z = 1.65;
    root.add(core);

    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.24, 8, 20), coreMat);
    root.add(outerRing);
    tailSegments.push(outerRing);

    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.18, 8, 18), armorMat);
    innerRing.rotation.x = Math.PI * 0.5;
    root.add(innerRing);
    tailSegments.push(innerRing);

    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.6, 1.1), armorMat);
      arm.position.set(side * 3.4, -0.4, 0.5);
      arm.rotation.z = side * 0.25;
      root.add(arm);
    }

    const shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(4.6, 16, 12),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.26,
        roughness: 0.1,
      }),
    );
    shieldMesh.visible = false;
    root.add(shieldMesh);

    return { id, root, coreMat, shieldMesh, tailSegments };
  }

  // Hollow Maw & Leviathan's Heir — multi-segment serpentine apex leviathans
  const scale = id === 'leviathans_heir' ? 1.3 : 1.12;
  const head = new THREE.Mesh(new THREE.BoxGeometry(2.8 * scale, 2.0 * scale, 3.6 * scale), armorMat);
  root.add(head);

  const upperJaw = new THREE.Mesh(new THREE.ConeGeometry(1.5 * scale, 2.8 * scale, 6), armorMat);
  upperJaw.rotation.x = Math.PI * 0.5;
  upperJaw.position.set(0, 0.35 * scale, 2.5 * scale);
  root.add(upperJaw);

  const jawGlow = new THREE.Mesh(new THREE.SphereGeometry(0.95 * scale, 10, 10), coreMat);
  jawGlow.position.set(0, -0.1 * scale, 1.9 * scale);
  root.add(jawGlow);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.32 * scale, 8, 8), coreMat);
    eye.position.set(side * 1.15 * scale, 0.45 * scale, 1.2 * scale);
    root.add(eye);

    const fin = new THREE.Mesh(new THREE.BoxGeometry(2.6 * scale, 0.18 * scale, 1.3 * scale), coreMat);
    fin.position.set(side * 2.1 * scale, 0, -0.3 * scale);
    fin.rotation.y = side * -0.3;
    root.add(fin);
  }

  for (let i = 1; i <= 5; i++) {
    const segScale = Math.max(0.38, 1 - i * 0.14) * scale;
    const seg = new THREE.Group();
    seg.position.z = -i * 2.4 * scale;
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.35 * segScale, 10, 8), armorMat);
    body.scale.set(0.9, 0.85, 1.45);
    seg.add(body);
    const spine = new THREE.Mesh(new THREE.ConeGeometry(0.35 * segScale, 1.5 * segScale, 5), coreMat);
    spine.position.y = 1.1 * segScale;
    seg.add(spine);
    root.add(seg);
    tailSegments.push(seg);
  }

  return { id, root, coreMat, tailSegments };
}

export function buildAbyssWorld(creaturesList: MarineCreatureRuntime[]): AbyssWorldRig {
  const root = new THREE.Group();
  root.name = 'V14_EndlessAbyss';

  const biomeGroups = {} as Record<AbyssBiomeId, THREE.Group>;
  for (const id of ABYSS_BIOME_ORDER) {
    const g = new THREE.Group();
    g.name = `AbyssBiome_${id}`;
    biomeGroups[id] = g;
    root.add(g);
  }

  // Shared materials (low-metalness PBR safe without envMap)
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4b636b, roughness: 0.88, metalness: 0.06 });
  const darkBasaltMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.92, metalness: 0.08 });
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xcbd5c8, roughness: 0.78, metalness: 0.04 });
  const cathedralStoneMat = new THREE.MeshStandardMaterial({ color: 0x3b5368, roughness: 0.76, metalness: 0.12 });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd4a348,
    emissive: 0x6b4810,
    emissiveIntensity: 0.35,
    roughness: 0.36,
    metalness: 0.22,
  });
  const wreckWoodMat = new THREE.MeshStandardMaterial({ color: 0x4b3626, roughness: 0.9, metalness: 0.05 });
  const wreckDarkMat = new THREE.MeshStandardMaterial({ color: 0x2a1f18, roughness: 0.92, metalness: 0.05 });
  const barnacleMat = new THREE.MeshStandardMaterial({ color: 0x2d6a6e, roughness: 0.85, metalness: 0.05 });

  /* ---------- BIOME A: THE CORAL VEIL ---------- */
  const coralGroup = biomeGroups.coral_veil;
  const randCoral = seededRand(1401);
  const coralPalette = [0xff6b6b, 0xff9f43, 0x2ed573, 0x38bdf8, 0xe879f9, 0xfacc15];
  const coralInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1.0, 0),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.05 }),
    90,
  );
  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();
  for (let i = 0; i < 90; i++) {
    const a = randCoral() * Math.PI * 2;
    const r = 8 + randCoral() * 56;
    const cx = ABYSS_BIOMES.coral_veil.centerX + Math.cos(a) * r;
    const cz = ABYSS_BIOMES.coral_veil.centerZ + Math.sin(a) * r;
    dummy.position.set(cx, -12.6 + randCoral() * 0.9, cz);
    dummy.rotation.set(randCoral() * 0.5, randCoral() * Math.PI * 2, randCoral() * 0.5);
    const sx = 0.9 + randCoral() * 1.9;
    const sy = 1.2 + randCoral() * 3.1;
    dummy.scale.set(sx, sy, sx * (0.7 + randCoral() * 0.6));
    dummy.updateMatrix();
    coralInst.setMatrixAt(i, dummy.matrix);
    cColor.setHex(coralPalette[i % coralPalette.length]);
    coralInst.setColorAt(i, cColor);
  }
  coralInst.instanceMatrix.needsUpdate = true;
  if (coralInst.instanceColor) coralInst.instanceColor.needsUpdate = true;
  coralInst.frustumCulled = false;
  coralGroup.add(coralInst);

  // Sunlit coral limestone archways & shallow cave tunnel
  for (let i = 0; i < 3; i++) {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(8.5 + i * 1.6, 1.5, 7, 16, Math.PI),
      stoneMat,
    );
    arch.position.set(145 + i * 11, -12.8, 354 + (i - 1) * 14);
    arch.rotation.y = 0.4 + i * 0.5;
    coralGroup.add(arch);
  }

  // Sun shafts filtering down into Coral Veil
  const sunShaftsGroup = new THREE.Group();
  const shaftMat = new THREE.MeshBasicMaterial({
    color: 0x7ef2ff,
    transparent: true,
    opacity: 0.11,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (let i = 0; i < 6; i++) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 4.2, 13.5, 8, 1, true), shaftMat);
    shaft.position.set(
      ABYSS_BIOMES.coral_veil.centerX + (i - 2.5) * 14,
      -6.2,
      ABYSS_BIOMES.coral_veil.centerZ + ((i % 2) * 18 - 9),
    );
    shaft.rotation.z = 0.14;
    sunShaftsGroup.add(shaft);
  }
  coralGroup.add(sunShaftsGroup);

  /* ---------- BIOME B: THE SUNKEN GARDENS ---------- */
  const gardenGroup = biomeGroups.sunken_gardens;
  // First Dynasty temple colonnade & bioluminescent kelp forest
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const px = ABYSS_BIOMES.sunken_gardens.centerX + Math.cos(ang) * 26;
    const pz = ABYSS_BIOMES.sunken_gardens.centerZ + Math.sin(ang) * 26;
    const h = i % 3 === 0 ? 5.5 : 10.5;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, h, 10), stoneMat);
    col.position.set(px, -21 + h * 0.5, pz);
    gardenGroup.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.7, 2.7), goldTrimMat);
    cap.position.set(px, -21 + h + 0.35, pz);
    gardenGroup.add(cap);
  }
  // Instanced bioluminescent kelp stalks
  const randKelp = seededRand(1402);
  const kelpInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.14, 0.28, 7.2, 6),
    new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.48,
      roughness: 0.55,
    }),
    65,
  );
  for (let i = 0; i < 65; i++) {
    const a = randKelp() * Math.PI * 2;
    const r = 10 + randKelp() * 58;
    dummy.position.set(
      ABYSS_BIOMES.sunken_gardens.centerX + Math.cos(a) * r,
      -17.6 + randKelp() * 1.4,
      ABYSS_BIOMES.sunken_gardens.centerZ + Math.sin(a) * r,
    );
    dummy.rotation.set((randKelp() - 0.5) * 0.25, randKelp() * Math.PI, (randKelp() - 0.5) * 0.25);
    const sc = 0.75 + randKelp() * 0.8;
    dummy.scale.set(sc, sc * (0.85 + randKelp() * 0.5), sc);
    dummy.updateMatrix();
    kelpInst.setMatrixAt(i, dummy.matrix);
  }
  kelpInst.instanceMatrix.needsUpdate = true;
  kelpInst.frustumCulled = false;
  gardenGroup.add(kelpInst);

  /* ---------- BIOME C: THE BLACKWATER TRENCH ---------- */
  const trenchGroup = biomeGroups.blackwater_trench;
  for (let i = 0; i < 12; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const idx = Math.floor(i / 2);
    const wall = new THREE.Mesh(
      new THREE.ConeGeometry(8.5 + (i % 3) * 2.5, 22 + (i % 4) * 3, 6),
      darkBasaltMat,
    );
    wall.position.set(
      ABYSS_BIOMES.blackwater_trench.centerX + side * (32 + (i % 3) * 6),
      -23,
      ABYSS_BIOMES.blackwater_trench.centerZ - 42 + idx * 17,
    );
    trenchGroup.add(wall);
  }
  // Glowing cyan deep-trench crystal spires
  const trenchCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.75,
    roughness: 0.22,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const crys = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), trenchCrystalMat);
    crys.scale.set(0.65, 2.3, 0.65);
    crys.position.set(
      ABYSS_BIOMES.blackwater_trench.centerX + Math.cos(a) * 24,
      -31.6,
      ABYSS_BIOMES.blackwater_trench.centerZ + Math.sin(a) * 24,
    );
    trenchGroup.add(crys);
  }

  /* ---------- BIOME D: THE LEVIATHAN GRAVEYARD ---------- */
  const graveGroup = biomeGroups.leviathan_graveyard;
  // Colossal arched Leviathan ribcage spanning across the bone basin
  const gx = ABYSS_BIOMES.leviathan_graveyard.centerX;
  const gz = ABYSS_BIOMES.leviathan_graveyard.centerZ;
  for (let i = 0; i < 7; i++) {
    const ribRadius = 15 + Math.sin((i / 6) * Math.PI) * 7;
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(ribRadius, 1.05, 8, 20, Math.PI * 0.92),
      boneMat,
    );
    rib.position.set(gx, -35.8, gz - 28 + i * 9.5);
    rib.rotation.y = 0.14;
    graveGroup.add(rib);
  }
  // Colossal Leviathan Skull & Jawbone archway
  const skull = new THREE.Group();
  skull.position.set(gx + 10, -33.2, gz - 14);
  const cranium = new THREE.Mesh(new THREE.DodecahedronGeometry(6.8, 1), boneMat);
  cranium.scale.set(1.15, 0.85, 1.65);
  skull.add(cranium);
  for (const side of [-1, 1]) {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.9, 9.5, 7), boneMat);
    tusk.position.set(side * 4.2, -1.5, 7.5);
    tusk.rotation.x = Math.PI * 0.42;
    tusk.rotation.z = side * -0.18;
    skull.add(tusk);
  }
  graveGroup.add(skull);

  /* ---------- BIOME E: THE DROWNED CATHEDRAL ---------- */
  const cathGroup = biomeGroups.drowned_cathedral;
  const cx = ABYSS_BIOMES.drowned_cathedral.centerX;
  const cz = ABYSS_BIOMES.drowned_cathedral.centerZ;
  // Grand stone sanctuary nave floor dais
  const naveFloor = new THREE.Mesh(new THREE.BoxGeometry(46, 1.2, 62), cathedralStoneMat);
  naveFloor.position.set(cx, -45.2, cz + 6);
  cathGroup.add(naveFloor);

  // Twin colonnade pillars + pointed vault arches
  for (let i = 0; i < 5; i++) {
    const pz = cz - 18 + i * 11.5;
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 19, 10), cathedralStoneMat);
      pillar.position.set(cx + side * 18, -35.5, pz);
      cathGroup.add(pillar);
      const brazier = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.85, 0),
        new THREE.MeshStandardMaterial({
          color: 0x22d3ee,
          emissive: 0x06b6d4,
          emissiveIntensity: 0.9,
          roughness: 0.2,
        }),
      );
      brazier.position.set(cx + side * 16.2, -39.5, pz);
      cathGroup.add(brazier);
    }
    const vault = new THREE.Mesh(new THREE.TorusGeometry(18, 1.0, 8, 22, Math.PI), cathedralStoneMat);
    vault.position.set(cx, -26.5, pz);
    cathGroup.add(vault);
  }
  // Cathedral Celestial Rose Window & Sealed Vault Door at northern apse
  const roseRing = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.55, 8, 24), goldTrimMat);
  roseRing.position.set(cx, -31.5, cz + 35);
  cathGroup.add(roseRing);

  const cathedralVaultDoor = new THREE.Mesh(new THREE.BoxGeometry(9.5, 10.5, 1.4), goldTrimMat);
  cathedralVaultDoor.position.set(cx, -39.8, cz + 23.5);
  cathGroup.add(cathedralVaultDoor);

  /* ---------- 4 EXPLORABLE SHIPWRECKS ---------- */
  for (const wreck of ABYSS_SHIPWRECKS) {
    const wMesh = buildCompositeShipwreck(
      wreck.hullLength,
      wreckWoodMat,
      wreckDarkMat,
      barnacleMat,
      goldTrimMat,
    );
    wMesh.position.set(wreck.x, wreck.y, wreck.z);
    wMesh.rotation.y = wreck.rotationY;
    biomeGroups[wreck.biomeId].add(wMesh);
  }

  /* ---------- THERMAL VENTS ---------- */
  const vents: AbyssVentVisual[] = [];
  for (const vent of THERMAL_VENTS) {
    const vg = new THREE.Group();
    vg.position.set(vent.x, vent.y, vent.z);
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.8, 3.6, 8), darkBasaltMat);
    chimney.position.y = 1.6;
    vg.add(chimney);

    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xff6b35,
      emissive: 0xff4500,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.65,
      roughness: 0.4,
    });
    const plumeMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 1.1, vent.plumeHeight, 10, 1, true),
      glowMat,
    );
    plumeMesh.position.y = 3.2 + vent.plumeHeight * 0.5;
    plumeMesh.visible = false;
    vg.add(plumeMesh);

    biomeGroups[vent.biomeId].add(vg);
    vents.push({ id: vent.id, biomeId: vent.biomeId, root: vg, plumeMesh, glowMat });
  }

  /* ---------- AIR POCKETS ---------- */
  const airPocketRings: THREE.Mesh[] = [];
  const airRingMat = new THREE.MeshBasicMaterial({
    color: 0x99f6e4,
    transparent: true,
    opacity: 0.62,
  });
  for (const pocket of AIR_POCKETS) {
    const pg = new THREE.Group();
    pg.position.set(pocket.x, pocket.y, pocket.z);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.4, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.28,
        roughness: 0.1,
      }),
    );
    pg.add(dome);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.14, 6, 18), airRingMat);
    ring.rotation.x = Math.PI * 0.5;
    pg.add(ring);
    airPocketRings.push(ring);
    biomeGroups[pocket.biomeId].add(pg);
  }

  /* ---------- CORAL HAZARDS ---------- */
  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 0.55,
    roughness: 0.5,
  });
  for (const haz of CORAL_HAZARDS) {
    const hg = new THREE.Group();
    hg.position.set(haz.x, haz.y, haz.z);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 5), hazardMat);
      spike.position.set(Math.cos(a) * 1.4, 0.9, Math.sin(a) * 1.4);
      spike.rotation.z = Math.cos(a) * 0.25;
      hg.add(spike);
    }
    biomeGroups[haz.biomeId].add(hg);
  }

  /* ---------- DIVING BELL SUPPORT STATIONS ---------- */
  const divingBellRings: THREE.Mesh[] = [];
  const buoyRedMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.5, metalness: 0.12 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.22 });
  for (const bell of DIVING_BELL_STATIONS) {
    const bg = new THREE.Group();
    // Surface buoy marker (always visible above water so players can navigate to dive sites!)
    const buoy = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 2.2, 10), buoyRedMat);
    buoy.position.set(bell.x, 0.6, bell.z);
    bg.add(buoy);
    const buoyLantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x22d3ee,
        emissiveIntensity: 1.0,
      }),
    );
    buoyLantern.position.set(bell.x, 2.4, bell.z);
    bg.add(buoyLantern);

    // Steel suspension cable down to bell
    const cableLen = Math.abs(bell.bellY);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, cableLen, 6), cableMat);
    cable.position.set(bell.x, bell.bellY * 0.5, bell.z);
    bg.add(cable);

    // Underwater brass-and-glass Diving Bell chamber
    const bellDome = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.1, 3.2, 12), goldTrimMat);
    bellDome.position.set(bell.x, bell.bellY + 1.2, bell.z);
    bg.add(bellDome);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.16, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 }),
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(bell.x, bell.bellY - 0.3, bell.z);
    bg.add(ring);
    divingBellRings.push(ring);
    root.add(bg); // keep bells visible at longer range as navigational buoys
  }

  /* ---------- SALVAGE NODES ---------- */
  const salvageVisuals = new Map<string, AbyssSalvageVisual>();
  for (const node of ABYSS_SALVAGE_NODES) {
    const sg = new THREE.Group();
    sg.position.set(node.x, node.y, node.z);
    const baseColor =
      node.category === 'legendary_salvage'
        ? 0xfbbf24
        : node.category === 'deep_sea_mining'
          ? 0x2dd4bf
          : node.category === 'ancient_relic'
            ? 0x38bdf8
            : 0xd97706;
    const baseMesh =
      node.category === 'deep_sea_mining'
        ? new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.95, 0),
            new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 }),
          )
        : new THREE.Mesh(
            new THREE.BoxGeometry(1.3, 0.85, 0.9),
            new THREE.MeshStandardMaterial({ color: 0x5c3c22, roughness: 0.72 }),
          );
    baseMesh.position.y = 0.45;
    sg.add(baseMesh);

    const orbMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      }),
    );
    orbMesh.position.y = 1.55;
    sg.add(orbMesh);

    biomeGroups[node.biomeId].add(sg);
    salvageVisuals.set(node.id, { id: node.id, biomeId: node.biomeId, root: sg, orbMesh });
  }

  /* ---------- FIRST DYNASTY PUZZLE NODES ---------- */
  const puzzleNodeVisuals: AbyssPuzzleNodeVisual[] = [];
  for (const pid of ABYSS_PUZZLE_ORDER) {
    const puzzle = ABYSS_PUZZLES[pid];
    for (const node of puzzle.nodes) {
      const pg = new THREE.Group();
      pg.position.set(node.x, node.y, node.z);
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 2.2, 8), cathedralStoneMat);
      plinth.position.y = 1.1;
      pg.add(plinth);

      const gemMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        roughness: 0.22,
      });
      const rotatable =
        puzzle.mechanic === 'celestial_dial'
          ? new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.2, 6, 16), gemMat)
          : new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), gemMat);
      rotatable.position.y = 2.9;
      pg.add(rotatable);

      biomeGroups[puzzle.biomeId].add(pg);
      puzzleNodeVisuals.push({
        puzzleId: pid,
        nodeId: node.nodeId,
        root: pg,
        gemMat,
        rotatableMesh: rotatable,
      });
    }
  }

  /* ---------- SUBMERGED ARCHIVE TABLETS ---------- */
  const archiveBeacons = new Map<string, THREE.Mesh>();
  for (const arch of SUBMERGED_ARCHIVES) {
    const ag = new THREE.Group();
    ag.position.set(arch.x, arch.y, arch.z);
    const stele = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.6, 0.45), stoneMat);
    stele.position.y = 1.3;
    ag.add(stele);
    const runeFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 1.8),
      new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.7,
        side: THREE.DoubleSide,
      }),
    );
    runeFace.position.set(0, 1.4, 0.26);
    ag.add(runeFace);
    archiveBeacons.set(arch.id, runeFace);
    biomeGroups[arch.biomeId].add(ag);
  }

  /* ---------- MARINE CREATURES ---------- */
  const creatures = new Map<string, AbyssCreatureVisual>();
  for (const cr of creaturesList) {
    const built = buildCompositeCreatureMesh(cr.speciesId);
    built.root.position.set(cr.x, cr.y, cr.z);
    biomeGroups[cr.biomeId].add(built.root);
    creatures.set(cr.uid, {
      uid: cr.uid,
      speciesId: cr.speciesId,
      biomeId: cr.biomeId,
      ...built,
    });
  }

  /* ---------- INSTANCED TROPICAL FISH SCHOOL (CORAL VEIL) ---------- */
  const fishCount = 48;
  const fishSchoolMesh = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.16, 0.65, 5),
    new THREE.MeshStandardMaterial({
      color: 0xff8a5b,
      emissive: 0x7a2e18,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    }),
    fishCount,
  );
  fishSchoolMesh.frustumCulled = false;
  const fishSchoolOffsets: AbyssWorldRig['fishSchoolOffsets'] = [];
  const randFish = seededRand(1409);
  for (let i = 0; i < fishCount; i++) {
    fishSchoolOffsets.push({
      baseX: ABYSS_BIOMES.coral_veil.centerX + (randFish() - 0.5) * 34,
      baseY: -5.5 - randFish() * 5.0,
      baseZ: ABYSS_BIOMES.coral_veil.centerZ + (randFish() - 0.5) * 34,
      phase: randFish() * Math.PI * 2,
      radius: 4.5 + randFish() * 6.5,
    });
  }
  coralGroup.add(fishSchoolMesh);

  /* ---------- FLOATING UNDERWATER MARINE SNOW PARTICLES ---------- */
  const snowCount = 72;
  const marineSnowMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.08, 4, 4),
    new THREE.MeshBasicMaterial({ color: 0x99f6e4, transparent: true, opacity: 0.52 }),
    snowCount,
  );
  marineSnowMesh.frustumCulled = false;
  marineSnowMesh.visible = false;
  const marineSnowSeeds = new Float32Array(snowCount * 3);
  const randSnow = seededRand(1414);
  for (let i = 0; i < snowCount; i++) {
    marineSnowSeeds[i * 3] = (randSnow() - 0.5) * 34;
    marineSnowSeeds[i * 3 + 1] = (randSnow() - 0.5) * 18;
    marineSnowSeeds[i * 3 + 2] = (randSnow() - 0.5) * 34;
  }
  root.add(marineSnowMesh);

  /* ---------- 3 COMPOSITE UNDERWATER BOSSES ---------- */
  const bosses = {} as Record<AbyssBossId, AbyssBossVisual>;
  for (const id of ABYSS_BOSS_ORDER) {
    const bRig = buildCompositeBossRig(id);
    const spec = ABYSS_BOSSES[id];
    bRig.root.position.set(spec.homeX, spec.homeY, spec.homeZ);
    biomeGroups[spec.biomeId].add(bRig.root);
    bosses[id] = bRig;
  }

  return {
    root,
    biomeGroups,
    vents,
    airPocketRings,
    divingBellRings,
    salvageVisuals,
    puzzleNodeVisuals,
    archiveBeacons,
    cathedralVaultDoor,
    creatures,
    bosses,
    fishSchoolMesh,
    fishSchoolOffsets,
    marineSnowMesh,
    marineSnowSeeds,
    sunShaftsGroup,
  };
}

const _animDummy = new THREE.Object3D();

/** Update distance culling & live underwater animations (zero GC allocations) */
export function updateAbyssWorldVisuals(
  rig: AbyssWorldRig,
  params: {
    elapsed: number;
    playerX: number;
    playerY: number;
    playerZ: number;
    isDiving: boolean;
    collectedSalvageIds: string[];
    solvedPuzzleIds: AbyssPuzzleId[];
    sealSequenceProgress: string[];
    celestialDialValues: [number, number, number];
    energyChannelsLit: string[];
    creatures: MarineCreatureRuntime[];
    bosses: Record<AbyssBossId, AbyssBossRuntime>;
  },
): void {
  const { elapsed, playerX, playerY, playerZ, isDiving } = params;

  // Distance-based biome visibility culling for smooth FPS
  for (const id of ABYSS_BIOME_ORDER) {
    const b = ABYSS_BIOMES[id];
    const dist = Math.hypot(playerX - b.centerX, playerZ - b.centerZ);
    rig.biomeGroups[id].visible = dist < 245;
  }

  // Marine snow particles follow diver smoothly when submerged
  rig.marineSnowMesh.visible = isDiving;
  if (isDiving) {
    const seeds = rig.marineSnowSeeds;
    const count = rig.marineSnowMesh.count;
    for (let i = 0; i < count; i++) {
      const sx = seeds[i * 3];
      const sy = seeds[i * 3 + 1];
      const sz = seeds[i * 3 + 2];
      const driftY = ((sy + elapsed * 0.45 + 9) % 18) - 9;
      _animDummy.position.set(
        playerX + sx + Math.sin(elapsed * 0.6 + i) * 0.9,
        Math.min(-1.2, playerY + driftY),
        playerZ + sz + Math.cos(elapsed * 0.5 + i) * 0.9,
      );
      _animDummy.rotation.set(0, 0, 0);
      _animDummy.scale.setScalar(1);
      _animDummy.updateMatrix();
      rig.marineSnowMesh.setMatrixAt(i, _animDummy.matrix);
    }
    rig.marineSnowMesh.instanceMatrix.needsUpdate = true;
  }

  // Animate Coral Veil fish school only when Coral Veil is visible
  if (rig.biomeGroups.coral_veil.visible) {
    for (let i = 0; i < rig.fishSchoolOffsets.length; i++) {
      const f = rig.fishSchoolOffsets[i];
      const ang = elapsed * 0.85 + f.phase;
      const fx = f.baseX + Math.cos(ang) * f.radius;
      const fz = f.baseZ + Math.sin(ang) * f.radius;
      const fy = f.baseY + Math.sin(elapsed * 2.1 + f.phase) * 0.45;
      _animDummy.position.set(fx, fy, fz);
      _animDummy.rotation.set(Math.PI * 0.5, 0, -ang);
      _animDummy.scale.setScalar(1);
      _animDummy.updateMatrix();
      rig.fishSchoolMesh.setMatrixAt(i, _animDummy.matrix);
    }
    rig.fishSchoolMesh.instanceMatrix.needsUpdate = true;
    rig.sunShaftsGroup.visible = isDiving;
  }

  // Thermal vents eruption visuals
  for (const v of rig.vents) {
    if (!rig.biomeGroups[v.biomeId].visible) continue;
    const spec = THERMAL_VENTS.find((t) => t.id === v.id);
    if (!spec) continue;
    const state = getThermalVentState(spec, elapsed);
    v.plumeMesh.visible = state.erupting || state.telegraphing;
    if (state.erupting) {
      v.plumeMesh.scale.set(1.0 + Math.sin(elapsed * 14) * 0.12, 1.0, 1.0 + Math.cos(elapsed * 14) * 0.12);
      v.glowMat.emissiveIntensity = 1.2 * state.intensity;
      v.glowMat.opacity = 0.72;
    } else if (state.telegraphing) {
      v.plumeMesh.scale.set(0.55, 0.3, 0.55);
      v.glowMat.emissiveIntensity = 0.65;
      v.glowMat.opacity = 0.4;
    }
  }

  // Pulse Air Pocket & Diving Bell rings
  for (let i = 0; i < rig.airPocketRings.length; i++) {
    const s = 1 + Math.sin(elapsed * 3.2 + i) * 0.12;
    rig.airPocketRings[i].scale.set(s, s, 1);
  }
  for (let i = 0; i < rig.divingBellRings.length; i++) {
    const s = 1 + Math.sin(elapsed * 2.4 + i) * 0.08;
    rig.divingBellRings[i].scale.set(s, s, 1);
  }

  // Salvage nodes spin / hide once collected
  for (const [id, sv] of rig.salvageVisuals) {
    const collected = params.collectedSalvageIds.includes(id);
    sv.root.visible = !collected;
    if (!collected && rig.biomeGroups[sv.biomeId].visible) {
      sv.orbMesh.rotation.y = elapsed * 1.9;
      sv.orbMesh.position.y = 1.55 + Math.sin(elapsed * 2.6) * 0.22;
    }
  }

  // Puzzle pedestals glow state & dial rotation
  for (const pv of rig.puzzleNodeVisuals) {
    const solved = params.solvedPuzzleIds.includes(pv.puzzleId);
    const active =
      solved ||
      params.sealSequenceProgress.includes(pv.nodeId) ||
      params.energyChannelsLit.includes(pv.nodeId);
    pv.gemMat.emissive.setHex(solved ? 0x4ade80 : active ? 0xfbbf24 : 0x0284c7);
    pv.gemMat.emissiveIntensity = solved ? 1.15 : active ? 0.95 : 0.4;
    if (pv.rotatableMesh) {
      if (pv.puzzleId === 'puzzle_celestial_dial') {
        const idx = pv.nodeId === 'dial_0' ? 0 : pv.nodeId === 'dial_1' ? 1 : 2;
        pv.rotatableMesh.rotation.z = params.celestialDialValues[idx] * ((Math.PI * 2) / 3);
      } else {
        pv.rotatableMesh.rotation.y = elapsed * (active ? 2.4 : 0.9);
      }
    }
  }

  // Cathedral vault door slides down into floor once Celestial Dial or Energy Channels solved
  const vaultOpen =
    params.solvedPuzzleIds.includes('puzzle_celestial_dial') ||
    params.solvedPuzzleIds.includes('puzzle_energy_channels');
  const targetDoorY = vaultOpen ? -49.5 : -39.8;
  rig.cathedralVaultDoor.position.y += (targetDoorY - rig.cathedralVaultDoor.position.y) * 0.08;

  // Creatures positions & fin animation
  for (const cr of params.creatures) {
    const vis = rig.creatures.get(cr.uid);
    if (!vis || !rig.biomeGroups[vis.biomeId].visible) continue;
    vis.root.visible = cr.alive;
    if (!cr.alive) continue;
    vis.root.position.set(cr.x, cr.y, cr.z);
    vis.root.rotation.y = cr.heading;
    if (vis.tailMesh) {
      vis.tailMesh.rotation.y = Math.sin(elapsed * 7.5 + cr.orbitPhase) * 0.35;
    }
    if (vis.wingLeft && vis.wingRight) {
      const flap = Math.sin(elapsed * 4.2 + cr.orbitPhase) * 0.32;
      vis.wingLeft.rotation.z = flap;
      vis.wingRight.rotation.z = -flap;
    }
  }

  // 3 Underwater Bosses visual sync
  for (const id of ABYSS_BOSS_ORDER) {
    const bState = params.bosses[id];
    const bVis = rig.bosses[id];
    if (!bState || !bVis) continue;
    bVis.root.visible = bState.alive;
    if (!bState.alive) continue;
    bVis.root.position.set(bState.x, bState.y, bState.z);
    bVis.root.rotation.y = bState.heading;

    if (bVis.shieldMesh) {
      bVis.shieldMesh.visible = bState.shieldActive;
    }
    if (bState.hitFlashTimer > 0) {
      bVis.coreMat.emissive.setHex(0xffffff);
      bVis.coreMat.emissiveIntensity = 1.8;
    } else if (bState.phase === 'telegraph_primary' || bState.phase === 'telegraph_special') {
      bVis.coreMat.emissive.setHex(0xff5252);
      bVis.coreMat.emissiveIntensity = 1.4 + Math.sin(elapsed * 18) * 0.5;
    } else if (bState.phase === 'vulnerable') {
      bVis.coreMat.emissive.setHex(0x4ade80);
      bVis.coreMat.emissiveIntensity = 1.25;
    } else {
      bVis.coreMat.emissive.setHex(ABYSS_BOSSES[id].accentHex);
      bVis.coreMat.emissiveIntensity = 0.85;
    }

    for (let i = 0; i < bVis.tailSegments.length; i++) {
      const seg = bVis.tailSegments[i];
      if (id === 'abyssal_warden') {
        seg.rotation.z = elapsed * (i === 0 ? 1.1 : -1.4);
        seg.rotation.y = elapsed * (i === 0 ? 0.6 : -0.9);
      } else {
        seg.position.x = Math.sin(elapsed * 4.2 - i * 0.85) * (0.45 + i * 0.16);
      }
    }
  }
}

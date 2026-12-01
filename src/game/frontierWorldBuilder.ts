import * as THREE from 'three';
import {
  PALM_HAVEN_FISHING_SPOT,
  UNDERWATER_RELICS,
  UNDERWATER_SITES,
  VERDANT_RUNE_PILLARS,
  VOLCANIC_MINERAL_NODES,
  VOLCANIC_VENTS,
  getSeabedHeightAt,
  type UnderwaterRelicSpec,
} from './frontier';
import { buildHarborBrazier, buildMarketStall, buildPalmTree, buildTavern } from './models';
import { ICEBERG_OBSTACLES } from './meridian';
import { getTerrainHeightAt } from './simulation';
import type { ProceduralTextureSet } from './textures';
import type { RegionId } from './types';

export interface RunePillarEntity {
  id: 'rune_sun' | 'rune_tide' | 'rune_crown';
  name: string;
  x: number;
  z: number;
  crystal: THREE.Mesh;
  activated: boolean;
}

export interface MineralNodeEntity {
  id: string;
  name: string;
  x: number;
  z: number;
  group: THREE.Group;
  crystal: THREE.Mesh;
  harvested: boolean;
}

export interface UnderwaterRelicEntity {
  spec: UnderwaterRelicSpec;
  group: THREE.Group;
  glowMesh: THREE.Mesh;
  collected: boolean;
}

export interface UnderwaterWildlifeEntity {
  id: string;
  kind: 'fish_school' | 'jellyfish' | 'reef_shark' | 'moray_eel';
  mesh: THREE.Group;
  homeX: number;
  homeY: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  heading: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  hostile: boolean;
  attackCooldown: number;
  phase: number;
}

export interface AbyssalGuardianRig {
  root: THREE.Group;
  crest: THREE.Mesh;
  tail: THREE.Group;
  leftFin: THREE.Mesh;
  rightFin: THREE.Mesh;
  shockwaveRing: THREE.Mesh;
}

export interface FrontierWorldHandles {
  regionGroups: Record<RegionId, THREE.Group>;
  sunkenGroup: THREE.Group;
  runePillars: RunePillarEntity[];
  mineralNodes: MineralNodeEntity[];
  underwaterRelics: UnderwaterRelicEntity[];
  underwaterWildlife: UnderwaterWildlifeEntity[];
  abyssalGuardianRig: AbyssalGuardianRig;
  ventPlumes: Array<{ id: string; mesh: THREE.Mesh; x: number; z: number; cycleSec: number; phaseOffset: number }>;
  lavaPoolMesh: THREE.Mesh;
  sunkenLightRays: THREE.Mesh[];
  updateRegionCulling: (playerX: number, playerZ: number, playerY: number) => void;
}

function buildStoneWatchtower(stoneMat: THREE.Material, roofMat: THREE.Material, bannerColor: number): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.1, 11.5, 8), stoneMat);
  base.position.y = 5.75;
  base.castShadow = true;
  base.receiveShadow = true;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.75, 2.2, 8), stoneMat);
  crown.position.y = 12.2;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.45, 3.8, 8), roofMat);
  roof.position.y = 15.1;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 3.6, 6),
    new THREE.MeshStandardMaterial({ color: 0x3b2c1d }),
  );
  pole.position.y = 17.8;
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.95, 0.08),
    new THREE.MeshStandardMaterial({ color: bannerColor, roughness: 0.72 }),
  );
  banner.position.set(1.1, 19.0, 0);
  g.add(base, crown, roof, pole, banner);
  return g;
}

function buildAbyssalGuardianRig(): AbyssalGuardianRig {
  const root = new THREE.Group();

  const shellMat = new THREE.MeshStandardMaterial({
    color: 0x163848,
    roughness: 0.42,
    metalness: 0.35,
  });
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x0f2533,
    roughness: 0.36,
    metalness: 0.55,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x3bf7df,
    emissive: 0x12d8c5,
    emissiveIntensity: 1.65,
    roughness: 0.2,
  });

  // Armored core torso
  const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(3.1, 1), shellMat);
  torso.scale.set(1.05, 0.88, 1.55);
  root.add(torso);

  // Armored head & glowing eyes
  const head = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.1, 2.8), plateMat);
  head.position.set(0, 0.4, 4.4);
  const eyeGeo = new THREE.SphereGeometry(0.38, 8, 8);
  const eyeL = new THREE.Mesh(eyeGeo, glowMat);
  eyeL.position.set(-0.9, 0.55, 5.55);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.9;
  root.add(head, eyeL, eyeR);

  // Glowing dorsal crest (pulses orange-red during telegraph!)
  const crest = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.6, 5), glowMat.clone());
  crest.position.set(0, 2.9, 1.2);
  crest.rotation.x = -0.35;
  root.add(crest);

  // Sweeping side fins
  const finGeo = new THREE.BoxGeometry(4.4, 0.36, 2.2);
  const leftFin = new THREE.Mesh(finGeo, plateMat);
  leftFin.position.set(-3.9, 0.1, 0.6);
  leftFin.rotation.z = -0.25;
  const rightFin = new THREE.Mesh(finGeo, plateMat);
  rightFin.position.set(3.9, 0.1, 0.6);
  rightFin.rotation.z = 0.25;
  root.add(leftFin, rightFin);

  // Articulated tail
  const tail = new THREE.Group();
  tail.position.set(0, 0, -4.1);
  const seg1 = new THREE.Mesh(new THREE.ConeGeometry(1.9, 4.8, 7), shellMat);
  seg1.rotation.x = -Math.PI / 2;
  seg1.position.z = -2.1;
  const fluke = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.28, 1.9), glowMat);
  fluke.position.z = -4.8;
  tail.add(seg1, fluke);
  root.add(tail);

  // Expanding tidal shockwave ring (hidden until shockwave)
  const shockwaveRing = new THREE.Mesh(
    new THREE.RingGeometry(2.5, 3.8, 28),
    new THREE.MeshBasicMaterial({
      color: 0x3efce8,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    }),
  );
  shockwaveRing.rotation.x = -Math.PI / 2;
  shockwaveRing.visible = false;
  root.add(shockwaveRing);

  return { root, crest, tail, leftFin, rightFin, shockwaveRing };
}

function buildReefSharkMesh(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x4b6375, roughness: 0.48, metalness: 0.12 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xcbd5df, roughness: 0.55 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.68, 3.8, 7), bodyMat);
  body.rotation.x = Math.PI / 2;
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 4), bodyMat);
  dorsal.position.set(0, 0.65, 0.1);
  dorsal.rotation.x = -0.35;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.7), bodyMat);
  tail.position.set(0, 0.1, -2.0);
  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.35, 1.8), bellyMat);
  belly.position.set(0, -0.32, 0.2);
  g.add(body, dorsal, tail, belly);
  return g;
}

function buildMorayEelMesh(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x265e4c,
    emissive: 0x0b2e24,
    emissiveIntensity: 0.45,
    roughness: 0.5,
  });
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.24 - i * 0.03, 0.26 - i * 0.03, 0.85, 6), mat);
    seg.rotation.x = Math.PI / 2;
    seg.position.set(Math.sin(i * 1.1) * 0.18, 0, -i * 0.72);
    g.add(seg);
  }
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe45e });
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.07, 5, 5), eyeMat);
  eL.position.set(-0.14, 0.08, 0.38);
  const eR = eL.clone();
  eR.position.x = 0.14;
  g.add(eL, eR);
  return g;
}

function buildJellyfishMesh(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.95,
    transparent: true,
    opacity: 0.78,
    roughness: 0.25,
  });
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mat);
  g.add(bell);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, 1.35, 5), mat);
    tent.position.set(Math.cos(a) * 0.26, -0.68, Math.sin(a) * 0.26);
    g.add(tent);
  }
  return g;
}

export function buildFrontierRegions(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  activatedRunes: string[],
  harvestedMineralIds: string[],
  collectedUnderwaterRelicIds: string[],
): FrontierWorldHandles {
  const regionGroups: Record<RegionId, THREE.Group> = {
    core_archipelago: new THREE.Group(),
    shattered_archipelago: new THREE.Group(),
    crownfall_coast: new THREE.Group(),
    sunken_kingdom: new THREE.Group(),
    ashen_frontier: new THREE.Group(),
    far_meridian: new THREE.Group(),
    veil_of_stars: new THREE.Group(),
  };
  for (const g of Object.values(regionGroups)) {
    scene.add(g);
  }

  // Shared materials to minimize WebGL state changes
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x8b613c,
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.05,
    roughness: 0.85,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.86 });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x9b9992,
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.06,
    roughness: 0.82,
  });
  const royalStoneMat = new THREE.MeshStandardMaterial({
    color: 0xc2beb2,
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.05,
    roughness: 0.72,
  });
  const royalRoofMat = new THREE.MeshStandardMaterial({ color: 0x1d4375, roughness: 0.65 });
  const mossyStoneMat = new THREE.MeshStandardMaterial({
    color: 0x5c735a,
    map: textures.stoneAlbedo,
    roughness: 0.9,
  });
  const basaltMat = new THREE.MeshStandardMaterial({ color: 0x262326, roughness: 0.92, metalness: 0.08 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0xc9a35b, roughness: 0.9 });

  /* ================ REGION A: THE SHATTERED ARCHIPELAGO ================ */
  const shGroup = regionGroups.shattered_archipelago;

  // 1. Palm Haven (410, 40) — Wooden pier, tavern, cottages, fishing boat, palms
  const phPier = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.45, 22.0), woodMat);
  phPier.position.set(410, 1.82, 68.0);
  phPier.receiveShadow = true;
  phPier.castShadow = true;
  shGroup.add(phPier);
  for (const [px, pz] of [
    [407.2, 60], [412.8, 60], [407.2, 69], [412.8, 69], [407.2, 77], [412.8, 77],
  ]) {
    const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 5.8, 7), darkWoodMat);
    piling.position.set(px, -0.2, pz);
    shGroup.add(piling);
  }
  // Fishing spot bobber lantern at pier end
  const fishPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.8, 6), darkWoodMat);
  fishPost.position.set(PALM_HAVEN_FISHING_SPOT.x + 2.4, 3.2, PALM_HAVEN_FISHING_SPOT.z);
  const fishLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 7, 7),
    new THREE.MeshStandardMaterial({ color: 0xffe48f, emissive: 0xffa62b, emissiveIntensity: 1.5 }),
  );
  fishLamp.position.set(PALM_HAVEN_FISHING_SPOT.x + 2.4, 4.6, PALM_HAVEN_FISHING_SPOT.z);
  shGroup.add(fishPost, fishLamp);

  // Palm Haven Tavern & Market Stall
  const phTavern = buildTavern(textures);
  phTavern.position.set(418, getTerrainHeightAt(418, 42).height, 42);
  phTavern.rotation.y = -0.3;
  shGroup.add(phTavern);
  const phStall = buildMarketStall(0x28998c);
  phStall.position.set(399, getTerrainHeightAt(399, 49).height, 49);
  phStall.rotation.y = 0.45;
  shGroup.add(phStall);
  // Fishing cottages
  for (const [cx, cz, ry] of [
    [396, 36, 0.5],
    [422, 26, -0.8],
  ]) {
    const cottage = new THREE.Group();
    const walls = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.1, 4.2), woodMat);
    walls.position.y = 1.55;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 2.4, 4), thatchMat);
    roof.position.y = 4.25;
    roof.rotation.y = Math.PI / 4;
    cottage.add(walls, roof);
    cottage.position.set(cx, getTerrainHeightAt(cx, cz).height, cz);
    cottage.rotation.y = ry;
    shGroup.add(cottage);
  }
  for (const [tx, tz] of [
    [402, 24], [416, 20], [428, 38], [392, 46], [426, 52],
  ]) {
    const p = buildPalmTree(tx * 0.1);
    p.position.set(tx, getTerrainHeightAt(tx, tz).height - 0.1, tz);
    shGroup.add(p);
  }

  // 2. Skull Reach (580, 185) — Timber palisade, watchtower, cargo crates, secret cave arch
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    if (a > 0.7 && a < 1.5) continue; // front gate opening
    const wx = 580 + Math.cos(a) * 19;
    const wz = 185 + Math.sin(a) * 19;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.4, 0.9), darkWoodMat);
    wall.position.set(wx, getTerrainHeightAt(wx, wz).height + 2.0, wz);
    wall.rotation.y = -a + Math.PI / 2;
    wall.castShadow = true;
    shGroup.add(wall);
  }
  const srTower = buildStoneWatchtower(darkWoodMat, thatchMat, 0xa8201a);
  srTower.position.set(573, getTerrainHeightAt(573, 192).height - 0.2, 192);
  srTower.scale.setScalar(0.85);
  shGroup.add(srTower);
  // Secret Cave Arch at (594, 196)
  const srCaveArch = new THREE.Mesh(new THREE.TorusGeometry(4.4, 1.45, 7, 12, Math.PI), basaltMat);
  srCaveArch.position.set(594, getTerrainHeightAt(594, 196).height + 0.5, 196);
  srCaveArch.rotation.y = -0.6;
  shGroup.add(srCaveArch);

  // 3. Verdant Ruins (465, 345) — Stepped ancient stone temple & 3 interactive Rune Obelisks
  const vrBaseY = getTerrainHeightAt(465, 345).height;
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(19, 2.0, 19), mossyStoneMat);
  step1.position.set(465, vrBaseY + 0.8, 345);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(13, 2.0, 13), mossyStoneMat);
  step2.position.set(465, vrBaseY + 2.6, 345);
  const step3 = new THREE.Mesh(new THREE.BoxGeometry(7.5, 2.2, 7.5), mossyStoneMat);
  step3.position.set(465, vrBaseY + 4.4, 345);
  shGroup.add(step1, step2, step3);

  // Ruined temple archways & palms
  for (const [ax, az] of [[455, 345], [475, 345]]) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.65, 6, 10, Math.PI), mossyStoneMat);
    arch.position.set(ax, vrBaseY + 1.5, az);
    arch.rotation.y = Math.PI / 2;
    shGroup.add(arch);
  }
  for (const [tx, tz] of [[447, 330], [482, 332], [449, 360], [481, 359]]) {
    const p = buildPalmTree(tx * 0.2);
    p.position.set(tx, getTerrainHeightAt(tx, tz).height - 0.1, tz);
    shGroup.add(p);
  }

  const runePillars: RunePillarEntity[] = VERDANT_RUNE_PILLARS.map((rp) => {
    const active = activatedRunes.includes(rp.id);
    const py = getTerrainHeightAt(rp.x, rp.z).height;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.4, 1.4), mossyStoneMat);
    pillar.position.set(rp.x, py + 2.1, rp.z);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.62, 0),
      new THREE.MeshStandardMaterial({
        color: active ? 0x4fffc3 : 0x56757a,
        emissive: active ? 0x1ee6a5 : 0x172b30,
        emissiveIntensity: active ? 1.8 : 0.35,
        roughness: 0.22,
      }),
    );
    crystal.position.set(rp.x, py + 5.1, rp.z);
    shGroup.add(pillar, crystal);
    return { id: rp.id, name: rp.name, x: rp.x, z: rp.z, crystal, activated: active };
  });

  // 4. Whispering Cove (640, -110) — Beached Shipwreck Hull & Fog Grotto Arch
  const wcWreck = new THREE.Group();
  const wcY = getTerrainHeightAt(638, -114).height;
  wcWreck.position.set(638, wcY + 1.1, -114);
  wcWreck.rotation.set(0.18, 0.62, -0.28);
  const wreckHull = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.8, 13.5), darkWoodMat);
  const brokenMast = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 8.2, 7), darkWoodMat);
  brokenMast.position.set(0, 4.4, 1.2);
  brokenMast.rotation.z = 0.25;
  wcWreck.add(wreckHull, brokenMast);
  shGroup.add(wcWreck);

  const wcGrotto = new THREE.Mesh(new THREE.TorusGeometry(4.8, 1.5, 7, 12, Math.PI), stoneMat);
  wcGrotto.position.set(652, getTerrainHeightAt(652, -102).height + 0.8, -102);
  wcGrotto.rotation.y = 0.8;
  shGroup.add(wcGrotto);

  /* ================ REGION B: CROWNFALL COAST (GRAND CAPITAL) ================ */
  const cfGroup = regionGroups.crownfall_coast;

  // Grand Stone Royal Harbor Quay: x in [-488, -444], z in [-48, -24]
  const cfQuay = new THREE.Mesh(new THREE.BoxGeometry(44, 2.8, 24), royalStoneMat);
  cfQuay.position.set(-466, 0.98, -36);
  cfQuay.receiveShadow = true;
  cfQuay.castShadow = true;
  cfGroup.add(cfQuay);

  // Quay harbor braziers & stone bollards
  for (const [bx, bz] of [[-484, -26], [-466, -26], [-448, -26], [-484, -46], [-448, -46]]) {
    const braz = buildHarborBrazier();
    braz.group.position.set(bx, 2.38, bz);
    cfGroup.add(braz.group);
  }

  // Grand Market Square stalls (Royal Blue, Crimson, Gold)
  const cfMarketY = getTerrainHeightAt(-484, -60).height;
  const cfStall1 = buildMarketStall(0x1f5fa8);
  cfStall1.position.set(-484, cfMarketY, -60);
  cfStall1.rotation.y = 0.5;
  const cfStall2 = buildMarketStall(0x9e2a3b);
  cfStall2.position.set(-490, cfMarketY, -69);
  cfStall2.rotation.y = 0.9;
  const cfStall3 = buildMarketStall(0xd49b35);
  cfStall3.position.set(-477, cfMarketY, -68);
  cfStall3.rotation.y = -0.2;
  cfGroup.add(cfStall1, cfStall2, cfStall3);

  // Crownfall Tavern District
  const cfTavern = buildTavern(textures);
  cfTavern.position.set(-492, getTerrainHeightAt(-492, -82).height, -82);
  cfTavern.rotation.y = 0.65;
  cfGroup.add(cfTavern);

  // Royal Shipyard Crane & Drydock Shed (east quay)
  const craneBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 8.5, 3.4), darkWoodMat);
  craneBase.position.set(-446, 6.2, -50);
  const craneArm = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.7, 0.7), darkWoodMat);
  craneArm.position.set(-441, 10.2, -50);
  craneArm.rotation.z = 0.2;
  cfGroup.add(craneBase, craneArm);

  // Naval Fortress Twin Watchtowers & Battlement Wall
  const cfTowerL = buildStoneWatchtower(royalStoneMat, royalRoofMat, 0x1d5aa6);
  cfTowerL.position.set(-494, getTerrainHeightAt(-494, -52).height - 0.3, -52);
  const cfTowerR = buildStoneWatchtower(royalStoneMat, royalRoofMat, 0x1d5aa6);
  cfTowerR.position.set(-442, getTerrainHeightAt(-442, -56).height - 0.3, -56);
  cfGroup.add(cfTowerL, cfTowerR);

  // Royal Maritime Archive Hall (columned limestone temple)
  const archY = getTerrainHeightAt(-470, -98).height;
  const archBase = new THREE.Mesh(new THREE.BoxGeometry(15, 7.5, 11), royalStoneMat);
  archBase.position.set(-470, archY + 3.7, -98);
  const archRoof = new THREE.Mesh(new THREE.ConeGeometry(11.2, 4.2, 4), royalRoofMat);
  archRoof.position.set(-470, archY + 9.4, -98);
  archRoof.rotation.y = Math.PI / 4;
  cfGroup.add(archBase, archRoof);
  for (let c = -2; c <= 2; c++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 7.0, 8), royalStoneMat);
    col.position.set(-470 + c * 2.8, archY + 3.5, -91.8);
    cfGroup.add(col);
  }

  // Grand Royal Castle crowning the northern acropolis (-470, -118)
  const castleY = getTerrainHeightAt(-470, -118).height;
  const keep = new THREE.Mesh(new THREE.BoxGeometry(20, 14, 15), royalStoneMat);
  keep.position.set(-470, castleY + 6.5, -118);
  keep.castShadow = true;
  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(13.5, 6.5, 4), royalRoofMat);
  keepRoof.position.set(-470, castleY + 16.5, -118);
  keepRoof.rotation.y = Math.PI / 4;
  const spireL = buildStoneWatchtower(royalStoneMat, royalRoofMat, 0xe6b84c);
  spireL.position.set(-482, castleY + 2.5, -114);
  const spireR = buildStoneWatchtower(royalStoneMat, royalRoofMat, 0xe6b84c);
  spireR.position.set(-458, castleY + 2.5, -114);
  cfGroup.add(keep, keepRoof, spireL, spireR);

  /* ================ REGION C: THE SUNKEN KINGDOM (UNDERWATER) ================ */
  const sunkenGroup = regionGroups.sunken_kingdom;

  // Sculpted Underwater Seabed Terrain covering the Sunken Kingdom basin (260 x 260m)
  const seabedGeo = new THREE.PlaneGeometry(280, 280, 44, 44);
  seabedGeo.rotateX(-Math.PI / 2);
  const sbPos = seabedGeo.attributes.position;
  const sbColors = new Float32Array(sbPos.count * 3);
  const cShallowSand = new THREE.Color(0x286b7a);
  const cDeepBasin = new THREE.Color(0x0f3246);
  const cTrench = new THREE.Color(0x071a29);
  const sbTmp = new THREE.Color();
  for (let i = 0; i < sbPos.count; i++) {
    const wx = 265 + sbPos.getX(i);
    const wz = 465 + sbPos.getZ(i);
    const sy = getSeabedHeightAt(wx, wz);
    sbPos.setY(i, sy);
    if (sy > -15) sbTmp.copy(cShallowSand);
    else if (sy > -21) sbTmp.copy(cShallowSand).lerp(cDeepBasin, (-15 - sy) / 6);
    else sbTmp.copy(cDeepBasin).lerp(cTrench, Math.min(1, (-21 - sy) / 5));
    sbColors[i * 3] = sbTmp.r;
    sbColors[i * 3 + 1] = sbTmp.g;
    sbColors[i * 3 + 2] = sbTmp.b;
  }
  seabedGeo.setAttribute('color', new THREE.BufferAttribute(sbColors, 3));
  seabedGeo.computeVertexNormals();
  const seabedMesh = new THREE.Mesh(
    seabedGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.04 }),
  );
  seabedMesh.position.set(265, 0, 465);
  sunkenGroup.add(seabedMesh);

  // Sunken Stone & Bioluminescent Coral Materials
  const sunkenStoneMat = new THREE.MeshStandardMaterial({
    color: 0x386670,
    map: textures.stoneAlbedo,
    roughness: 0.85,
  });
  const coralTealMat = new THREE.MeshStandardMaterial({
    color: 0x2df2d4,
    emissive: 0x10b8a6,
    emissiveIntensity: 0.95,
    roughness: 0.35,
  });
  const coralPinkMat = new THREE.MeshStandardMaterial({
    color: 0xf46ba8,
    emissive: 0xb82b6f,
    emissiveIntensity: 0.78,
    roughness: 0.35,
  });
  const coralGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf5b942,
    emissive: 0xc27c19,
    emissiveIntensity: 0.72,
    roughness: 0.35,
  });

  // Surface beacon ring floating gently above Sunken Kingdom so sailing ships spot the glowing caldera!
  const calderaBeacon = new THREE.Mesh(
    new THREE.RingGeometry(24, 30, 32),
    new THREE.MeshBasicMaterial({
      color: 0x2ef7e0,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  calderaBeacon.rotation.x = -Math.PI / 2;
  calderaBeacon.position.set(275, -0.35, 485);
  sunkenGroup.add(calderaBeacon);

  // 1. The Coral Gardens (215, -13, 425)
  const coralMats = [coralTealMat, coralPinkMat, coralGoldMat];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const r = 6 + (i % 4) * 5.2;
    const cx = 215 + Math.cos(a) * r;
    const cz = 425 + Math.sin(a) * r;
    const cy = getSeabedHeightAt(cx, cz);
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(0.9 + (i % 3) * 0.45, 3.2 + (i % 4) * 1.1, 6),
      coralMats[i % coralMats.length],
    );
    spire.position.set(cx, cy + 1.5, cz);
    sunkenGroup.add(spire);
  }
  const coralArch = new THREE.Mesh(new THREE.TorusGeometry(6.5, 1.1, 7, 14, Math.PI), coralTealMat);
  coralArch.position.set(215, getSeabedHeightAt(215, 425), 425);
  sunkenGroup.add(coralArch);

  // 2. The Drowned Archive (295, -16, 420) — Colonnade & glowing slate tablets
  const daY = getSeabedHeightAt(295, 420);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 7.2, 8), sunkenStoneMat);
    col.position.set(295 + Math.cos(a) * 9.5, daY + 3.4, 420 + Math.sin(a) * 9.5);
    sunkenGroup.add(col);
  }
  for (let t = -1; t <= 1; t++) {
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.4, 0.35), coralTealMat);
    tablet.position.set(295 + t * 3.1, daY + 2.0, 420);
    sunkenGroup.add(tablet);
  }

  // 3. The Abyssal Temple (210, -18, 505) — Stepped sunken ziggurat
  const atY = getSeabedHeightAt(210, 505);
  const atStep1 = new THREE.Mesh(new THREE.BoxGeometry(16, 2.2, 16), sunkenStoneMat);
  atStep1.position.set(210, atY + 1.0, 505);
  const atStep2 = new THREE.Mesh(new THREE.BoxGeometry(10.5, 2.2, 10.5), sunkenStoneMat);
  atStep2.position.set(210, atY + 3.0, 505);
  const atObelisk = new THREE.Mesh(new THREE.ConeGeometry(1.4, 6.2, 4), coralTealMat);
  atObelisk.position.set(210, atY + 7.0, 505);
  sunkenGroup.add(atStep1, atStep2, atObelisk);

  // 4. The Lost Capital (275, -20, 485) — Grand submerged dome plaza & aqueduct arches
  const lcY = getSeabedHeightAt(275, 485);
  const lcPlaza = new THREE.Mesh(new THREE.CylinderGeometry(16, 18, 1.4, 16), sunkenStoneMat);
  lcPlaza.position.set(275, lcY + 0.4, 485);
  const lcDome = new THREE.Mesh(
    new THREE.SphereGeometry(9.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    sunkenStoneMat,
  );
  lcDome.position.set(275, lcY + 5.8, 485);
  sunkenGroup.add(lcPlaza, lcDome);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 6.4, 8), sunkenStoneMat);
    pillar.position.set(275 + Math.cos(a) * 9.0, lcY + 3.4, 485 + Math.sin(a) * 9.0);
    sunkenGroup.add(pillar);
  }
  const lcAqueduct = new THREE.Mesh(new THREE.TorusGeometry(11.0, 1.2, 7, 16, Math.PI), sunkenStoneMat);
  lcAqueduct.position.set(252, lcY + 1.2, 472);
  lcAqueduct.rotation.y = 0.65;
  sunkenGroup.add(lcAqueduct);

  // 5. The Deep Trench (335, -25, 530) — Chasm pillars & glowing vault gate
  const dtY = getSeabedHeightAt(335, 530);
  const dtGate = new THREE.Mesh(new THREE.TorusGeometry(8.5, 1.35, 7, 14, Math.PI), coralTealMat);
  dtGate.position.set(335, dtY + 1.0, 530);
  dtGate.rotation.y = -0.6;
  sunkenGroup.add(dtGate);

  // Descending Underwater Light-Ray Shafts across the 5 Sunken Kingdom sites
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0x62f2ff,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const sunkenLightRays: THREE.Mesh[] = UNDERWATER_SITES.map((s) => {
    const h = Math.abs(s.y) + 2;
    const ray = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 6.8, h, 10, 1, true), rayMat);
    ray.position.set(s.x, s.y * 0.5, s.z);
    sunkenGroup.add(ray);
    return ray;
  });

  // 5 Collectible Underwater Relics
  const underwaterRelics: UnderwaterRelicEntity[] = UNDERWATER_RELICS.map((spec) => {
    const collected = collectedUnderwaterRelicIds.includes(spec.id);
    const grp = new THREE.Group();
    grp.position.set(spec.x, spec.y, spec.z);
    const chest = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.78, 0.85),
      new THREE.MeshStandardMaterial({ color: 0xb88625, roughness: 0.35, metalness: 0.65 }),
    );
    chest.position.y = 0.4;
    const glowMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshBasicMaterial({ color: 0x4fffde, transparent: true, opacity: 0.86 }),
    );
    glowMesh.position.y = 1.55;
    grp.add(chest, glowMesh);
    grp.visible = !collected;
    sunkenGroup.add(grp);
    return { spec, group: grp, glowMesh, collected };
  });

  // Underwater Wildlife: Fish Schools, Jellyfish, Reef Sharks & Moray Eels
  const underwaterWildlife: UnderwaterWildlifeEntity[] = [];
  const fishBodyMat = new THREE.MeshStandardMaterial({ color: 0xf7b93e, emissive: 0x6b3e0a, emissiveIntensity: 0.3 });
  for (let s = 0; s < 3; s++) {
    const school = new THREE.Group();
    for (let f = 0; f < 5; f++) {
      const fm = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.72, 5), fishBodyMat);
      fm.rotation.x = Math.PI / 2;
      fm.position.set((f - 2) * 0.75, Math.sin(f) * 0.4, (f % 2) * 0.65);
      school.add(fm);
    }
    const hx = 225 + s * 32;
    const hz = 435 + s * 22;
    const hy = -8.5 - s * 2.2;
    school.position.set(hx, hy, hz);
    sunkenGroup.add(school);
    underwaterWildlife.push({
      id: `fish_school_${s}`,
      kind: 'fish_school',
      mesh: school,
      homeX: hx,
      homeY: hy,
      homeZ: hz,
      x: hx,
      y: hy,
      z: hz,
      heading: 0,
      hp: 10,
      maxHp: 10,
      alive: true,
      hostile: false,
      attackCooldown: 0,
      phase: s * 2.1,
    });
  }

  for (let j = 0; j < 4; j++) {
    const jelly = buildJellyfishMesh(j % 2 === 0 ? 0xff70c8 : 0x52f2ff);
    const jx = 240 + j * 24;
    const jz = 445 + (j % 2) * 42;
    const jy = -11 - j * 1.8;
    jelly.position.set(jx, jy, jz);
    sunkenGroup.add(jelly);
    underwaterWildlife.push({
      id: `jellyfish_${j}`,
      kind: 'jellyfish',
      mesh: jelly,
      homeX: jx,
      homeY: jy,
      homeZ: jz,
      x: jx,
      y: jy,
      z: jz,
      heading: 0,
      hp: 25,
      maxHp: 25,
      alive: true,
      hostile: false,
      attackCooldown: 0,
      phase: j * 1.7,
    });
  }

  const sharkCoords: [number, number, number][] = [
    [245, -10.5, 455],
    [292, -13.5, 468],
    [260, -15.5, 505],
  ];
  sharkCoords.forEach(([sx, sy, sz], idx) => {
    const shark = buildReefSharkMesh();
    shark.position.set(sx, sy, sz);
    sunkenGroup.add(shark);
    underwaterWildlife.push({
      id: `reef_shark_${idx}`,
      kind: 'reef_shark',
      mesh: shark,
      homeX: sx,
      homeY: sy,
      homeZ: sz,
      x: sx,
      y: sy,
      z: sz,
      heading: 0,
      hp: 65,
      maxHp: 65,
      alive: true,
      hostile: true,
      attackCooldown: 0,
      phase: idx * 2.2,
    });
  });

  const eelCoords: [number, number, number][] = [
    [214, -15.8, 498],
    [288, -14.2, 428],
  ];
  eelCoords.forEach(([ex, ey, ez], idx) => {
    const eel = buildMorayEelMesh();
    eel.position.set(ex, ey, ez);
    sunkenGroup.add(eel);
    underwaterWildlife.push({
      id: `moray_eel_${idx}`,
      kind: 'moray_eel',
      mesh: eel,
      homeX: ex,
      homeY: ey,
      homeZ: ez,
      x: ex,
      y: ey,
      z: ez,
      heading: 0,
      hp: 55,
      maxHp: 55,
      alive: true,
      hostile: true,
      attackCooldown: 0,
      phase: idx * 1.5,
    });
  });

  // The Abyssal Guardian Underwater Boss
  const abyssalGuardianRig = buildAbyssalGuardianRig();
  abyssalGuardianRig.root.position.set(325, -21, 520);
  sunkenGroup.add(abyssalGuardianRig.root);

  /* ================ REGION D: THE ASHEN FRONTIER (VOLCANIC) ================ */
  const ashenGroup = regionGroups.ashen_frontier;

  // Glowing Lava Pool in the central caldera (-412, 458)
  const lavaPoolMesh = new THREE.Mesh(
    new THREE.CircleGeometry(7.2, 22),
    new THREE.MeshStandardMaterial({
      color: 0xff5a1f,
      emissive: 0xff3b08,
      emissiveIntensity: 1.9,
      roughness: 0.25,
    }),
  );
  lavaPoolMesh.rotation.x = -Math.PI / 2;
  lavaPoolMesh.position.set(-412, getTerrainHeightAt(-412, 458).height + 0.16, 458);
  ashenGroup.add(lavaPoolMesh);

  // Dramatic jagged basalt volcanic spires circling the caldera rim
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const sx = -410 + Math.cos(a) * 29;
    const sz = 455 + Math.sin(a) * 29;
    const sy = getTerrainHeightAt(sx, sz).height;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.2 + (i % 3), 11 + (i % 4) * 3.5, 6), basaltMat);
    spire.position.set(sx, sy + 4.5, sz);
    ashenGroup.add(spire);
  }

  // Obsidian Fumarole Cavern Arch (-427, 452)
  const ashenCave = new THREE.Mesh(new THREE.TorusGeometry(4.8, 1.5, 7, 12, Math.PI), basaltMat);
  ashenCave.position.set(-427, getTerrainHeightAt(-427, 452).height + 0.5, 452);
  ashenCave.rotation.y = 1.1;
  ashenGroup.add(ashenCave);

  // Prospector Camp Stall & Brazier at South Landing (-406, 416)
  const ashStall = buildMarketStall(0xb8401e);
  ashStall.position.set(-403, getTerrainHeightAt(-403, 416).height, 416);
  ashStall.rotation.y = 3.0;
  ashenGroup.add(ashStall);

  // Periodic Volcanic Steam Vents
  const ventPlumeMat = new THREE.MeshBasicMaterial({
    color: 0xffb380,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const ventPlumes = VOLCANIC_VENTS.map((v) => {
    const vy = getTerrainHeightAt(v.x, v.z).height;
    const crater = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.9, 1.2, 8), basaltMat);
    crater.position.set(v.x, vy + 0.4, v.z);
    const plume = new THREE.Mesh(new THREE.ConeGeometry(1.4, 7.5, 8), ventPlumeMat.clone());
    plume.position.set(v.x, vy + 4.2, v.z);
    plume.visible = false;
    ashenGroup.add(crater, plume);
    return { id: v.id, mesh: plume, x: v.x, z: v.z, cycleSec: v.cycleSec, phaseOffset: v.phaseOffset };
  });

  // 4 Harvestable Ember Obsidian Mineral Veins
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x1c1521,
    emissive: 0xff5a1f,
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.65,
  });
  const mineralNodes: MineralNodeEntity[] = VOLCANIC_MINERAL_NODES.map((n) => {
    const harvested = harvestedMineralIds.includes(n.id);
    const ny = getTerrainHeightAt(n.x, n.z).height;
    const grp = new THREE.Group();
    grp.position.set(n.x, ny, n.z);
    const baseRock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 0), basaltMat);
    baseRock.position.y = 0.55;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.88, 0), obsidianMat.clone());
    crystal.scale.set(0.85, 1.65, 0.85);
    crystal.position.y = 1.65;
    crystal.visible = !harvested;
    grp.add(baseRock, crystal);
    ashenGroup.add(grp);
    return { id: n.id, name: n.name, x: n.x, z: n.z, group: grp, crystal, harvested };
  });

  /* ================= V11 FAR MERIDIAN LANDMARKS (DISTANCE-CULLED) ================= */
  const meridianGroup = regionGroups.far_meridian;
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.9,
    roughness: 0.22,
    metalness: 0.35,
  });
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xdaf0ff,
    roughness: 0.32,
    metalness: 0.1,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a438,
    roughness: 0.34,
    metalness: 0.72,
  });

  // A. NEW HAVEN FRONTIER OUTPOST (85, 760)
  const nhPier = new THREE.Mesh(new THREE.BoxGeometry(16, 0.8, 28), woodMat);
  nhPier.position.set(85, 1.82, 790);
  meridianGroup.add(nhPier);
  for (const px of [78, 92]) {
    for (const pz of [779, 790, 801]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.6, 6), darkWoodMat);
      piling.position.set(px, -0.3, pz);
      meridianGroup.add(piling);
    }
  }
  const nhTavern = buildTavern(textures);
  nhTavern.position.set(68, getTerrainHeightAt(68, 762).height, 762);
  meridianGroup.add(nhTavern);
  const nhStall = buildMarketStall(0x1e6091);
  nhStall.position.set(99, getTerrainHeightAt(99, 766).height, 766);
  meridianGroup.add(nhStall);
  const nhArchiveTower = buildStoneWatchtower(stoneMat, royalRoofMat, 0x38bdf8);
  nhArchiveTower.position.set(78, getTerrainHeightAt(78, 745).height, 745);
  meridianGroup.add(nhArchiveTower);
  const nhBrazier = buildHarborBrazier();
  nhBrazier.group.position.set(85, 2.25, 801);
  meridianGroup.add(nhBrazier.group);

  // B. STORMGLASS ISLAND ANCIENT LIGHTHOUSE & CRYSTAL SPIRES (410, 880)
  const lhY = getTerrainHeightAt(414, 888).height;
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.2, 16, 8), stoneMat);
  lhBase.position.set(414, lhY + 8, 888);
  const lhBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 0), crystalMat);
  lhBeacon.position.set(414, lhY + 18, 888);
  const lhCap = new THREE.Mesh(new THREE.ConeGeometry(3.6, 3.2, 8), brassMat);
  lhCap.position.set(414, lhY + 21.4, 888);
  meridianGroup.add(lhBase, lhBeacon, lhCap);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const cx = 410 + Math.cos(a) * 26;
    const cz = 880 + Math.sin(a) * 26;
    const cy = getTerrainHeightAt(cx, cz).height;
    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(1.8 + (i % 2) * 0.9, 0), crystalMat);
    spire.scale.set(0.7, 2.8, 0.7);
    spire.position.set(cx, cy + 2.5, cz);
    meridianGroup.add(spire);
  }

  // C. FROSTBOUND COAST: ICEBERGS & FROZEN WRECK OF THE BOREALIS (-340, 910)
  for (const berg of ICEBERG_OBSTACLES) {
    const iceCone = new THREE.Mesh(new THREE.DodecahedronGeometry(berg.radius * 0.82, 0), iceMat);
    iceCone.scale.set(1.05, berg.height / Math.max(1, berg.radius), 0.95);
    iceCone.position.set(berg.x, berg.height * 0.35, berg.z);
    meridianGroup.add(iceCone);
  }
  const wreckY = Math.max(0.6, getTerrainHeightAt(-322, 926).height);
  const borealisHull = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.8, 14.5), darkWoodMat);
  borealisHull.position.set(-322, wreckY + 1.0, 926);
  borealisHull.rotation.set(0.18, 0.45, 0.28);
  const borealisMast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 10, 6), woodMat);
  borealisMast.position.set(-322, wreckY + 5.2, 926);
  borealisMast.rotation.z = 0.45;
  meridianGroup.add(borealisHull, borealisMast);

  // D. THE LAST HORIZON: COLOSSAL CELESTIAL OBSERVATORY (-45, 1190)
  const obsY = getTerrainHeightAt(-45, 1190).height;
  const obsPlinth = new THREE.Mesh(new THREE.CylinderGeometry(12, 14.5, 2.4, 12), stoneMat);
  obsPlinth.position.set(-45, obsY + 1.1, 1190);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(10.5, 0.65, 8, 28), brassMat);
  ring1.position.set(-45, obsY + 11.5, 1190);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.52, 8, 24), crystalMat);
  ring2.position.set(-45, obsY + 11.5, 1190);
  ring2.rotation.y = Math.PI / 3;
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(6.0, 0.45, 8, 20), brassMat);
  ring3.position.set(-45, obsY + 11.5, 1190);
  ring3.rotation.x = Math.PI / 2.6;
  meridianGroup.add(obsPlinth, ring1, ring2, ring3);

  // E. MERIDIAN MAELSTROM & SUNKEN FRONTIER SUBMERGED ASTROLABE
  const maelstromRing = new THREE.Mesh(
    new THREE.RingGeometry(14, 62, 32),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  maelstromRing.rotation.x = -Math.PI / 2;
  maelstromRing.position.set(55, 0.28, 1045);
  meridianGroup.add(maelstromRing);

  const sunkenAstrolabe = new THREE.Mesh(new THREE.TorusGeometry(9, 0.7, 8, 24), brassMat);
  sunkenAstrolabe.rotation.x = Math.PI / 2;
  sunkenAstrolabe.position.set(255, -18.5, 1080);
  const sunkenCore = new THREE.Mesh(new THREE.OctahedronGeometry(2.4, 0), crystalMat);
  sunkenCore.position.set(255, -17.5, 1080);
  meridianGroup.add(sunkenAstrolabe, sunkenCore);

  // Region-based visibility culling for smooth performance across the expanded 1520m-radius world
  const updateRegionCulling = (playerX: number, playerZ: number, playerY: number) => {
    const dShattered = Math.hypot(playerX - 525, playerZ - 120);
    regionGroups.shattered_archipelago.visible = dShattered < 480;

    const dCrownfall = Math.hypot(playerX - -470, playerZ - -85);
    regionGroups.crownfall_coast.visible = dCrownfall < 420;

    const dAshen = Math.hypot(playerX - -410, playerZ - 455);
    regionGroups.ashen_frontier.visible = dAshen < 420;

    const dSunken = Math.hypot(playerX - 265, playerZ - 465);
    sunkenGroup.visible = dSunken < 280 || playerY < -0.5;

    regionGroups.far_meridian.visible = playerZ > 400;
  };

  return {
    regionGroups,
    sunkenGroup,
    runePillars,
    mineralNodes,
    underwaterRelics,
    underwaterWildlife,
    abyssalGuardianRig,
    ventPlumes,
    lavaPoolMesh,
    sunkenLightRays,
    updateRegionCulling,
  };
}

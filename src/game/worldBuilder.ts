import * as THREE from 'three';
import { HARBOR_NPCS, ISLAND_SITES, ISLANDS, TREASURE_SPOTS } from './constants';
import {
  buildHarborBrazier,
  buildHarborWatchtower,
  buildMarketStall,
  buildPalmTree,
  buildPirateCharacter,
  buildSandCrab,
  buildSeabird,
  buildTavern,
  buildTreasureChest,
  type ChestRig,
  type PirateCharacterRig,
  type SeabirdRig,
} from './models';
import { getDockHeightAt, getTerrainHeightAt } from './simulation';
import { buildFrontierRegions, type FrontierWorldHandles } from './frontierWorldBuilder';
import { buildStoryWorld, type StoryWorldHandles } from './storyWorldBuilder';
import { buildVeilWorld, type VeilWorldHandles } from './veilWorldBuilder';
import type { ProceduralTextureSet } from './textures';
import type { IslandConfig, IslandSiteConfig, NpcConfig, TreasureSpotConfig } from './types';

export interface NpcEntity {
  config: NpcConfig;
  rig: PirateCharacterRig;
  baseY: number;
  homeX: number;
  homeZ: number;
  patrolRadius: number;
  patrolPhase: number;
}

export interface SiteMarkerEntity {
  config: IslandSiteConfig;
  group: THREE.Group;
  glint: THREE.Mesh;
  discovered: boolean;
}

export interface SeabirdEntity {
  rig: SeabirdRig;
  centerX: number;
  centerZ: number;
  orbitRadius: number;
  altitude: number;
  speed: number;
  phase: number;
  tracksShipwreck?: boolean;
}

export interface CrabEntity {
  mesh: THREE.Group;
  homeX: number;
  homeZ: number;
  dirAngle: number;
  phase: number;
}

export interface FishEntity {
  mesh: THREE.Mesh;
  centerX: number;
  centerZ: number;
  phase: number;
  period: number;
}

export interface TreasureSpotEntity {
  config: TreasureSpotConfig;
  markerGroup: THREE.Group;
  chestRig: ChestRig;
  groundY: number;
  dug: boolean;
  collected: boolean;
  openAnim: number;
}

export interface HazardPool {
  x: number;
  z: number;
  radius: number;
}

export interface OceanUniforms {
  uTime: { value: number };
  uStormFactor: { value: number };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
  uSkyColor: { value: THREE.Color };
  uDeepColor: { value: THREE.Color };
  uMidColor: { value: THREE.Color };
  uShallowColor: { value: THREE.Color };
  uFogColor: { value: THREE.Color };
  uFogDensity: { value: number };
  uNightFactor: { value: number };
  uRippleDetail: { value: number };
  uBiolumFactor: { value: number };
  uTideOffset: { value: number };
}

export interface SkyUniforms {
  uZenithColor: { value: THREE.Color };
  uHorizonColor: { value: THREE.Color };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
  uSunGlow: { value: number };
  uNightFactor: { value: number };
  uStormFactor: { value: number };
  uTime: { value: number };
}

export interface WorldHandles {
  oceanMesh: THREE.Mesh;
  oceanUniforms: OceanUniforms;
  skyMesh: THREE.Mesh;
  skyUniforms: SkyUniforms;
  cloudsGroup: THREE.Group;
  cloudMat: THREE.MeshStandardMaterial;
  sunMesh: THREE.Mesh;
  rainMesh: THREE.InstancedMesh;
  rainDrops: { x: number; y: number; z: number; speed: number }[];
  npcs: NpcEntity[];
  treasureSpots: TreasureSpotEntity[];
  siteMarkers: SiteMarkerEntity[];
  seabirds: SeabirdEntity[];
  crabs: CrabEntity[];
  leapingFish: FishEntity[];
  hazardPools: HazardPool[];
  mistyRunes: THREE.Mesh[];
  brazierFlames: THREE.Mesh[];
  waterfallMesh: THREE.Mesh | null;
  frontier: FrontierWorldHandles;
  story: StoryWorldHandles;
  veil: VeilWorldHandles;
  updateOcean: (time: number, stormFactor: number) => void;
}

/** Build terrain mesh for an island using deterministic getTerrainHeightAt */
function buildIslandTerrain(
  isl: IslandConfig,
  textures: ProceduralTextureSet,
): THREE.Mesh {
  const size = (isl.radius + 16) * 2;
  const segs = 38;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cSand = new THREE.Color(
    isl.biome === 'volcanic'
      ? 0x262324
      : isl.biome === 'astral'
        ? 0x2a3a5e
        : isl.biome === 'frost'
          ? 0xdcebf5
          : isl.biome === 'stormglass'
            ? 0x3b4d63
            : isl.biome === 'observatory'
              ? 0x4b5563
              : isl.biome === 'capital' || isl.biome === 'frontier_port'
                ? 0xd9cfa8
                : 0xdcc28f,
  );
  const cGrass = new THREE.Color(
    isl.biome === 'volcanic'
      ? 0x382825
      : isl.biome === 'astral'
        ? 0x1d4a5c
        : isl.biome === 'frost'
          ? 0xeef6fc
          : isl.biome === 'stormglass'
            ? 0x254861
            : isl.biome === 'observatory'
              ? 0x344657
              : isl.biome === 'frontier_port'
                ? 0x3b634b
                : isl.biome === 'capital'
                  ? 0x567d46
                  : isl.biome === 'misty'
                    ? 0x264843
                    : isl.biome === 'fortress'
                      ? 0x4c5d41
                      : 0x3b7a42,
  );
  const cRock = new THREE.Color(
    isl.biome === 'volcanic'
      ? 0x1d191c
      : isl.biome === 'astral'
        ? 0x232946
        : isl.biome === 'frost'
          ? 0x8fb5cf
          : isl.biome === 'stormglass'
            ? 0x1d344a
            : isl.biome === 'observatory'
              ? 0x2b3340
              : isl.biome === 'capital'
                ? 0x8f8c84
                : isl.biome === 'misty'
                  ? 0x2f3b44
                  : 0x5c5b57,
  );
  const cWet = new THREE.Color(
    isl.biome === 'volcanic'
      ? 0x181617
      : isl.biome === 'astral'
        ? 0x193856
        : isl.biome === 'frost'
          ? 0x8db2c7
          : isl.biome === 'stormglass'
            ? 0x25384a
            : 0x9a8866,
  );
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    const wx = isl.x + lx;
    const wz = isl.z + lz;
    const { height } = getTerrainHeightAt(wx, wz);
    pos.setY(i, height);

    if (height < 0.25) {
      tmp.copy(cWet);
    } else if (height < 2.2) {
      tmp.copy(cSand).lerp(cGrass, Math.max(0, (height - 1.1) / 1.1));
    } else if (height < 8.0) {
      tmp.copy(cGrass).lerp(cRock, Math.max(0, (height - 5.2) / 2.8));
    } else {
      tmp.copy(cRock);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: textures.sandAlbedo,
    roughness: 0.9,
    metalness: 0.02,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(isl.x, 0, isl.z);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}

/** Build wooden Tortuga Harbor dock piers with pilings & mooring posts */
function buildHarborDocks(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x9b724b,
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.06,
    roughness: 0.85,
  });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x4b2f1c, roughness: 0.86 });

  // Main pier walkway: x in [-2.2, 10.2], z in [12.0, 23.8]
  const pier1 = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.45, 11.8), deckMat);
  pier1.position.set(4.0, 1.92, 17.9);
  pier1.receiveShadow = true;
  pier1.castShadow = true;
  g.add(pier1);

  // East ship-berth finger pier: slightly offset on Y (1.90) to prevent coplanar Z-fighting with Pier 1
  const pier2 = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.45, 7.0), deckMat);
  pier2.position.set(14.25, 1.9, 23.0);
  pier2.receiveShadow = true;
  pier2.castShadow = true;
  g.add(pier2);

  // Pilings beneath piers
  const pilingCoords: [number, number][] = [
    [-1.5, 13], [9.5, 13], [-1.5, 23], [9.5, 23],
    [13.5, 20], [21.2, 20], [13.5, 26], [21.2, 26],
  ];
  for (const [px, pz] of pilingCoords) {
    const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 6.2, 8), postMat);
    piling.position.set(px, 0.05, pz);
    g.add(piling);
  }

  // Harbor crates, barrels & lantern post on dock
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x623d22, roughness: 0.8 });
  for (const [bx, bz] of [
    [-1.1, 15.2], [-1.2, 16.4], [8.8, 15.8], [19.8, 21.2], [20.6, 21.8],
  ]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.9, 10), barrelMat);
    b.position.set(bx, 2.6, bz);
    b.castShadow = true;
    g.add(b);
  }

  // Quest Board near Harbor Master
  const boardGroup = new THREE.Group();
  boardGroup.position.set(8.2, 2.15, 13.5);
  boardGroup.rotation.y = -0.35;
  const pL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.3, 0.16), postMat);
  pL.position.set(-0.9, 1.15, 0);
  const pR = pL.clone();
  pR.position.x = 0.9;
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 0.12), deckMat);
  board.position.set(0, 1.55, 0);
  const notice1 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.45, 0.56),
    new THREE.MeshStandardMaterial({ color: 0xead8b1, roughness: 0.9 }),
  );
  notice1.position.set(-0.4, 1.6, 0.08);
  const notice2 = notice1.clone();
  notice2.position.set(0.32, 1.48, 0.08);
  boardGroup.add(pL, pR, board, notice1, notice2);
  g.add(boardGroup);

  // Mooring bollards & glowing dock braziers
  for (const [bx, bz] of [[9.2, 22.8], [19.5, 25.5], [-1.3, 22.5]]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.85, 8), postMat);
    bollard.position.set(bx, 2.48, bz);
    g.add(bollard);
  }

  return g;
}

/** Build instanced tropical shrubs & coastal rocks across all 4 islands (2 draw calls total) */
function buildInstancedIslandProps(scene: THREE.Scene): void {
  const rockGeo = new THREE.DodecahedronGeometry(1.15, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x676b69,
    roughness: 0.92,
    metalness: 0.04,
  });
  const bushGeo = new THREE.DodecahedronGeometry(0.95, 1);
  const bushMat = new THREE.MeshStandardMaterial({
    color: 0x2d6e3b,
    roughness: 0.86,
    metalness: 0.02,
  });

  const rockTransforms: { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; color: number }[] = [];
  const bushTransforms: { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; color: number }[] = [];

  for (const isl of ISLANDS) {
    // Deterministic seeded coastal boulders
    const rockCount = isl.id === 'tortuga' ? 18 : 24;
    for (let i = 0; i < rockCount; i++) {
      const a = (i / rockCount) * Math.PI * 2 + isl.x * 0.013;
      const r = isl.radius * (0.72 + ((i * 37) % 100) / 360);
      const rx = isl.x + Math.cos(a) * r;
      const rz = isl.z + Math.sin(a) * r;
      // Keep harbor bays and quays clear
      if (isl.id === 'tortuga' && rx > -5 && rx < 24 && rz > 10 && rz < 30) continue;
      if (isl.id === 'palm_haven' && rx > 403 && rx < 417 && rz > 54 && rz < 82) continue;
      if (isl.id === 'crownfall' && rx > -492 && rx < -440 && rz > -52 && rz < -20) continue;
      const h = getTerrainHeightAt(rx, rz).height;
      if (h < -0.6 || h > 9.5) continue;
      const sc = 0.8 + ((i * 19) % 14) * 0.14;
      rockTransforms.push({
        x: rx,
        y: h + sc * 0.28,
        z: rz,
        sx: sc * 1.25,
        sy: sc * 0.78,
        sz: sc * 1.1,
        ry: i * 1.7,
        color: isl.biome === 'misty' ? 0x37474f : isl.biome === 'fortress' ? 0x696d6b : 0x7a766d,
      });
    }

    // Tropical fern/shrub clusters
    const bushCount = isl.id === 'tortuga' ? 16 : 26;
    for (let i = 0; i < bushCount; i++) {
      const a = (i / bushCount) * Math.PI * 2 + 0.35 + isl.z * 0.01;
      const r = isl.radius * (0.36 + ((i * 53) % 100) / 210);
      const bx = isl.x + Math.cos(a) * r;
      const bz = isl.z + Math.sin(a) * r;
      if (isl.id === 'tortuga' && Math.hypot(bx, bz) < 20) continue;
      if (isl.id === 'forgotten_fortress' && Math.hypot(bx - isl.x, bz - isl.z) < 21) continue;
      const h = getTerrainHeightAt(bx, bz).height;
      if (h < 1.15 || h > 8.5) continue;
      const sc = 0.72 + ((i * 13) % 10) * 0.11;
      bushTransforms.push({
        x: bx,
        y: h + sc * 0.32,
        z: bz,
        sx: sc * 1.35,
        sy: sc * 0.72,
        sz: sc * 1.25,
        ry: i * 2.1,
        color: isl.biome === 'misty' ? 0x22544a : isl.biome === 'fortress' ? 0x3b5c37 : i % 2 === 0 ? 0x2f7d3d : 0x3e9449,
      });
    }
  }

  const mat4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const col = new THREE.Color();

  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rockTransforms.length);
  rockTransforms.forEach((rt, idx) => {
    pos.set(rt.x, rt.y, rt.z);
    euler.set(0.15 * (idx % 3), rt.ry, 0.1 * (idx % 2));
    quat.setFromEuler(euler);
    scl.set(rt.sx, rt.sy, rt.sz);
    mat4.compose(pos, quat, scl);
    rockMesh.setMatrixAt(idx, mat4);
    rockMesh.setColorAt(idx, col.setHex(rt.color));
  });
  rockMesh.instanceMatrix.needsUpdate = true;
  if (rockMesh.instanceColor) rockMesh.instanceColor.needsUpdate = true;
  rockMesh.receiveShadow = true;
  scene.add(rockMesh);

  const bushMesh = new THREE.InstancedMesh(bushGeo, bushMat, bushTransforms.length);
  bushTransforms.forEach((bt, idx) => {
    pos.set(bt.x, bt.y, bt.z);
    euler.set(0, bt.ry, 0);
    quat.setFromEuler(euler);
    scl.set(bt.sx, bt.sy, bt.sz);
    mat4.compose(pos, quat, scl);
    bushMesh.setMatrixAt(idx, mat4);
    bushMesh.setColorAt(idx, col.setHex(bt.color));
  });
  bushMesh.instanceMatrix.needsUpdate = true;
  if (bushMesh.instanceColor) bushMesh.instanceColor.needsUpdate = true;
  scene.add(bushMesh);
}

/** Build landmark architecture for Skull Island, Forgotten Fortress & The Misty Island */
function buildIslandLandmarks(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
): {
  hazardPools: HazardPool[];
  mistyRunes: THREE.Mesh[];
  brazierFlames: THREE.Mesh[];
  waterfallMesh: THREE.Mesh | null;
} {
  const hazardPools: HazardPool[] = [];
  const mistyRunes: THREE.Mesh[] = [];
  const brazierFlames: THREE.Mesh[] = [];
  let waterfallMesh: THREE.Mesh | null = null;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x707577,
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.09,
    roughness: 0.84,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 });

  // --- LOCATION A: TORTUGA HARBOR ---
  const tavern = buildTavern(textures);
  const tavY = getTerrainHeightAt(-4, -12).height;
  tavern.position.set(-4, Math.max(2.0, tavY - 0.1), -12);
  scene.add(tavern);

  const watchtower = buildHarborWatchtower(textures);
  const wtY = getTerrainHeightAt(-19, -8).height;
  watchtower.position.set(-19, Math.max(2.0, wtY - 0.2), -8);
  scene.add(watchtower);

  const stall1 = buildMarketStall(0xa82e26); // Gold merchant red awning
  stall1.position.set(-10.5, getTerrainHeightAt(-10.5, 11.5).height - 0.05, 11.5);
  stall1.rotation.y = 0.55;
  scene.add(stall1);

  const stall2 = buildMarketStall(0x236a5b); // Map trader emerald awning
  stall2.position.set(-16.2, getTerrainHeightAt(-16.2, 4.0).height - 0.05, 4.0);
  stall2.rotation.y = 1.05;
  scene.add(stall2);

  const stall3 = buildMarketStall(0x284e75); // Shipwright navy drydock awning
  stall3.position.set(17.2, getTerrainHeightAt(17.2, 9.2).height - 0.05, 9.2);
  stall3.rotation.y = -0.65;
  scene.add(stall3);

  scene.add(buildHarborDocks(textures));

  // Warm flickering dock & plaza braziers on Tortuga Harbor
  const harborBraziers: [number, number, number][] = [
    [-1.4, 2.15, 13.0],
    [9.4, 2.15, 13.0],
    [13.4, 2.13, 25.4],
    [-4.0, Math.max(2.0, getTerrainHeightAt(-4, -5.5).height), -5.5],
  ];
  for (const [bx, by, bz] of harborBraziers) {
    const { group, flame } = buildHarborBrazier();
    group.position.set(bx, by, bz);
    scene.add(group);
    brazierFlames.push(flame);
  }

  // Shipwright drydock stacked timber planks beside stall 3
  const timberY = getTerrainHeightAt(15.2, 12.6).height;
  for (let t = 0; t < 3; t++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 0.42), woodMat);
    beam.position.set(15.2, timberY + 0.16 + t * 0.28, 12.6 + (t % 2) * 0.35);
    beam.rotation.y = 0.2;
    scene.add(beam);
  }

  // Palms around Tortuga Harbor
  const tortugaPalms: [number, number, number][] = [
    [-22, 6, 1.15], [-18, 16, 0.95], [19, -4, 1.2], [14, -15, 1.05],
    [-12, -20, 1.3], [5, -18, 1.1], [24, 5, 0.9],
  ];
  for (const [px, pz, sc] of tortugaPalms) {
    const h = getTerrainHeightAt(px, pz).height;
    if (h > 0.6) {
      const p = buildPalmTree(sc);
      p.position.set(px, h - 0.15, pz);
      p.rotation.y = (px + pz) * 0.7;
      scene.add(p);
    }
  }

  // --- LOCATION B: SKULL ISLAND (175, 135) ---
  const skullGroup = new THREE.Group();
  const cragY = getTerrainHeightAt(179, 140).height;
  const cragMat = new THREE.MeshStandardMaterial({
    color: 0xa69b88,
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.14,
    roughness: 0.88,
  });
  // Tapered natural limestone Skull Crag merged into peak + Sea Cave Mouth + Cascading Waterfall
  const rockBase = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 11.8, 11.5, 9), cragMat);
  rockBase.position.set(179, cragY - 4.4, 140);
  const rockShoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(5.4, 1), cragMat);
  rockShoulder.scale.set(1.25, 0.8, 1.05);
  rockShoulder.position.set(173.2, cragY - 2.1, 142.8);
  const rockShoulderR = new THREE.Mesh(new THREE.DodecahedronGeometry(4.8, 1), cragMat);
  rockShoulderR.scale.set(1.15, 0.78, 1.05);
  rockShoulderR.position.set(184.8, cragY - 2.3, 141.6);
  const skullCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(5.6, 1), cragMat);
  skullCrown.scale.set(1.06, 0.94, 0.92);
  skullCrown.position.set(179, cragY + 3.0, 139.2);
  const browRidge = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.5, 3.8), cragMat);
  browRidge.position.set(179, cragY + 4.1, 135.4);
  const eyeSocketMat = new THREE.MeshStandardMaterial({
    color: 0x0e1d1b,
    emissive: 0x22c794,
    emissiveIntensity: 0.9,
    roughness: 0.5,
  });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.65, 1.3), eyeSocketMat);
  eyeL.position.set(176.4, cragY + 2.4, 134.2);
  const eyeR = eyeL.clone();
  eyeR.position.set(181.6, cragY + 2.4, 134.2);
  // Dark recessed sea cave entrance carved into the crag's base
  const caveBack = new THREE.Mesh(
    new THREE.CylinderGeometry(2.8, 3.2, 4.4, 8, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x090d11, roughness: 0.95 }),
  );
  caveBack.rotation.x = Math.PI / 2;
  caveBack.position.set(179, cragY - 3.2, 130.8);
  skullGroup.add(rockBase, rockShoulder, rockShoulderR, skullCrown, browRidge, eyeL, eyeR, caveBack);

  // Cascading animated Waterfall pouring off Skull Crag flank into a misty lagoon pool
  const wfMat = new THREE.MeshStandardMaterial({
    color: 0x8ef0ff,
    emissive: 0x269cb8,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.78,
    roughness: 0.18,
    side: THREE.DoubleSide,
  });
  waterfallMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 12.8, 4, 8), wfMat);
  waterfallMesh.position.set(170.5, cragY + 0.5, 135.8);
  waterfallMesh.rotation.y = -0.62;
  waterfallMesh.rotation.x = -0.18;
  const splashPool = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 18),
    new THREE.MeshBasicMaterial({
      color: 0xb6f7ff,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    }),
  );
  splashPool.rotation.x = -Math.PI / 2;
  splashPool.position.set(168.4, getTerrainHeightAt(168.4, 133.2).height + 0.16, 133.2);
  skullGroup.add(waterfallMesh, splashPool);

  // Ruined Stone Archway east of crag (near gold chest)
  const archY = getTerrainHeightAt(189, 149).height;
  const archP1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.2, 1.5), stoneMat);
  archP1.position.set(186.5, archY + 2.8, 149);
  const archP2 = archP1.clone();
  archP2.position.set(191.5, archY + 2.8, 149);
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.35, 1.8), stoneMat);
  archTop.position.set(189, archY + 6.1, 149);
  skullGroup.add(archP1, archP2, archTop);

  // Abandoned Pirate Campfire + Lean-To Tent + Tattered Banner on SW beach (162, 122)
  const campY = getTerrainHeightAt(162, 122).height;
  const tent = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 2.4, 4),
    new THREE.MeshStandardMaterial({ color: 0xc2ab86, roughness: 0.88 }),
  );
  tent.position.set(159, campY + 1.1, 124);
  tent.rotation.y = 0.5;
  const fireLogs = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 0.32, 7), woodMat);
  fireLogs.position.set(162.8, campY + 0.16, 120.8);
  const embers = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xff823a, emissive: 0xff4500, emissiveIntensity: 1.9 }),
  );
  embers.position.set(162.8, campY + 0.38, 120.8);
  brazierFlames.push(embers);
  const campPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.6, 6), woodMat);
  campPole.position.set(156.8, campY + 2.2, 121.5);
  const campFlag = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x8f1e1c, roughness: 0.8, side: THREE.DoubleSide }),
  );
  campFlag.position.set(157.8, campY + 3.9, 121.5);
  skullGroup.add(tent, fireLogs, embers, campPole, campFlag);

  // Dense palm grove on Skull Island
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.2;
    const r = 18 + (i % 3) * 7.5;
    const px = 175 + Math.cos(a) * r;
    const pz = 135 + Math.sin(a) * r;
    const h = getTerrainHeightAt(px, pz).height;
    if (h > 0.8) {
      const palm = buildPalmTree(0.95 + (i % 4) * 0.15);
      palm.position.set(px, h - 0.15, pz);
      palm.rotation.y = i * 1.1;
      skullGroup.add(palm);
    }
  }
  scene.add(skullGroup);

  // --- LOCATION C: FORGOTTEN FORTRESS (-185, 145) ---
  const fortGroup = new THREE.Group();
  const fx = -185;
  const fz = 145;
  const fy = 4.05;

  // 4 Corner Stone Watchtowers
  const towerOffsets: [number, number][] = [
    [-16, -16], [16, -16], [-16, 16], [16, 16],
  ];
  for (const [ox, oz] of towerOffsets) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.9, 13.5, 8), stoneMat);
    t.position.set(fx + ox, fy + 6.4, fz + oz);
    t.castShadow = true;
    const parapet = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 3.6, 1.4, 8), stoneMat);
    parapet.position.set(fx + ox, fy + 13.4, fz + oz);
    fortGroup.add(t, parapet);
  }

  // Curtain Walls (leaving a wide southern entrance gap for the player!)
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(30, 7.2, 2.2), stoneMat);
  northWall.position.set(fx, fy + 3.4, fz + 16);
  const westWall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.2, 30), stoneMat);
  westWall.position.set(fx - 16, fy + 3.4, fz);
  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.2, 30), stoneMat);
  eastWall.position.set(fx + 16, fy + 3.4, fz);
  const southWallL = new THREE.Mesh(new THREE.BoxGeometry(10.5, 7.2, 2.2), stoneMat);
  southWallL.position.set(fx - 10.5, fy + 3.4, fz - 16);
  const southWallR = southWallL.clone();
  southWallR.position.set(fx + 10.5, fy + 3.4, fz - 16);
  fortGroup.add(northWall, westWall, eastWall, southWallL, southWallR);

  // Courtyard stone paving, flickering braziers & fortress banners
  const courtyard = new THREE.Mesh(new THREE.BoxGeometry(26, 0.25, 26), stoneMat);
  courtyard.position.set(fx, fy + 0.14, fz);
  courtyard.receiveShadow = true;
  fortGroup.add(courtyard);

  const bannerMat = new THREE.MeshStandardMaterial({ color: 0x7d1e1c, roughness: 0.78, side: THREE.DoubleSide });
  for (const [bx, bz] of [[-7, -14], [7, -14], [-10, 10], [10, 10]]) {
    const { group, flame } = buildHarborBrazier();
    group.position.set(fx + bx, fy + 0.2, fz + bz);
    fortGroup.add(group);
    brazierFlames.push(flame);
  }
  for (const ox of [-10.5, 10.5]) {
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 4.4), bannerMat);
    banner.position.set(fx + ox, fy + 4.4, fz - 17.2);
    fortGroup.add(banner);
  }
  scene.add(fortGroup);

  // --- LOCATION D: THE MISTY ISLAND (15, 275) ---
  const mistyGroup = new THREE.Group();
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x1e282e,
    roughness: 0.42,
    metalness: 0.35,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x62ffd0,
    emissive: 0x1ee3aa,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });

  // Ring of 6 Glowing Ancient Monoliths around (24, 279)
  for (let m = 0; m < 6; m++) {
    const a = (m / 6) * Math.PI * 2;
    const mx = 24 + Math.cos(a) * 8.5;
    const mz = 279 + Math.sin(a) * 8.5;
    const my = getTerrainHeightAt(mx, mz).height;

    const obelisk = new THREE.Mesh(new THREE.ConeGeometry(1.15, 7.5, 5), obsidianMat);
    obelisk.position.set(mx, my + 3.4, mz);
    obelisk.rotation.z = (m % 2 === 0 ? 1 : -1) * 0.08;
    const runeCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), runeMat);
    runeCrystal.position.set(mx, my + 7.9, mz);
    mistyGroup.add(obelisk, runeCrystal);
    mistyRunes.push(runeCrystal);
  }

  // Northern Obsidian Altar at (4, 288)
  const altarY = getTerrainHeightAt(4, 288).height;
  const altarBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.0, 1.4, 6), obsidianMat);
  altarBase.position.set(4, altarY + 0.6, 288);
  const altarBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), runeMat);
  altarBeacon.position.set(4, altarY + 3.2, 288);
  const altarShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 1.45, 24, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x2ef5b6,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  altarShaft.position.set(4, altarY + 13, 288);
  mistyGroup.add(altarBase, altarBeacon, altarShaft);
  mistyRunes.push(altarBeacon);

  // Bubbling Emerald Mist Hazard Pools on The Misty Island
  const poolCoords: [number, number, number][] = [
    [11, 267, 4.2],
    [22, 265, 3.8],
    [8, 280, 3.6],
  ];
  const poolMat = new THREE.MeshBasicMaterial({
    color: 0x19d89c,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  for (const [px, pz, pr] of poolCoords) {
    const py = getTerrainHeightAt(px, pz).height;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(pr, 18), poolMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(px, py + 0.14, pz);
    mistyGroup.add(disc);
    hazardPools.push({ x: px, z: pz, radius: pr });
  }
  scene.add(mistyGroup);

  buildInstancedIslandProps(scene);

  // V8 Environmental Storytelling Landmarks (low-draw-call harbor cargo, pirate warnings & coastal ruins)
  const storyGroup = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x6e4a2a, roughness: 0.88 });
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x57361c, roughness: 0.85 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb69c6d, roughness: 0.92 });
  const flagRedMat = new THREE.MeshStandardMaterial({
    color: 0x9c2824,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });

  // Tortuga Harbor Quay: stacked trade crates, rum barrels & coiled mooring ropes seated flush on pier deck (y = 2.15)
  const quayCargo: Array<[number, number, number, number]> = [
    [8.2, 14.6, 2.15, 0.25],
    [7.8, 21.8, 2.15, -0.35],
    [16.8, 20.6, 2.13, 0.5],
  ];
  for (const [cx, cz, deckY, ry] of quayCargo) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.88, 0.95), crateMat);
    crate.position.set(cx, deckY + 0.44, cz);
    crate.rotation.y = ry;
    crate.castShadow = true;
    crate.receiveShadow = true;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.40, 0.92, 8), barrelMat);
    barrel.position.set(cx + 0.92, deckY + 0.46, cz + 0.22);
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    const ropeCoil = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.08, 6, 12), ropeMat);
    ropeCoil.rotation.x = Math.PI / 2;
    ropeCoil.position.set(cx - 0.78, deckY + 0.08, cz + 0.42);
    storyGroup.add(crate, barrel, ropeCoil);
  }

  // Skull Island Warning Totem & Wrecked Longboat Ribs near landing cove
  const skullPoleY = getTerrainHeightAt(-148, 86).height;
  const warningPole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 4.6, 7), barrelMat);
  warningPole.position.set(-148, skullPoleY + 2.2, 86);
  warningPole.rotation.z = 0.09;
  const warningPennant = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.95), flagRedMat);
  warningPennant.position.set(-147.0, skullPoleY + 3.9, 86);
  const skullOrb = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.34, 0),
    new THREE.MeshStandardMaterial({ color: 0xe6decb, roughness: 0.72 }),
  );
  skullOrb.position.set(-148.2, skullPoleY + 4.55, 86);
  storyGroup.add(warningPole, warningPennant, skullOrb);

  // Forgotten Fortress weathered coastal cannon & supply stack near approach
  const fortPropY = getTerrainHeightAt(156, 128).height;
  const fortCarriage = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 1.4), crateMat);
  fortCarriage.position.set(156, fortPropY + 0.3, 128);
  fortCarriage.rotation.y = -0.5;
  const fortBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 1.85, 8),
    new THREE.MeshStandardMaterial({ color: 0x2c3036, metalness: 0.72, roughness: 0.45 }),
  );
  fortBarrel.rotation.x = Math.PI / 2 - 0.14;
  fortBarrel.rotation.z = 0.5;
  fortBarrel.position.set(156, fortPropY + 0.72, 128);
  storyGroup.add(fortCarriage, fortBarrel);

  scene.add(storyGroup);

  return { hazardPools, mistyRunes, brazierFlames, waterfallMesh };
}

/** Build the complete 3D ocean (GPU wave shader), sky dome, islands, clouds, NPCs, hidden sites & wildlife */
export function buildGameWorld(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  dugSpotIds: string[],
  discoveredSiteIds: string[] = [],
  frontierSaved?: {
    activatedRunes: string[];
    harvestedMineralIds: string[];
    collectedUnderwaterRelicIds: string[];
  },
): WorldHandles {
  // 1. Stylized Animated Ocean Shader Mesh (4600 x 4600 covering V19 Veil of Stars + Far Meridian + DoubleSide underwater ceiling)
  const oceanGeo = new THREE.PlaneGeometry(4600, 4600, 118, 118);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanPos = oceanGeo.attributes.position;
  const depthAttr = new Float32Array(oceanPos.count);

  for (let i = 0; i < oceanPos.count; i++) {
    const wx = oceanPos.getX(i) + 280;
    const wz = oceanPos.getZ(i) + 420;
    const { height } = getTerrainHeightAt(wx, wz);
    // 0 = deep open ocean, 1 = shallow coastline
    depthAttr[i] = THREE.MathUtils.clamp((height + 5.8) / 5.9, 0, 1);
  }
  oceanGeo.setAttribute('aDepth', new THREE.BufferAttribute(depthAttr, 3 - 2));

  const oceanUniforms: OceanUniforms = {
    uTime: { value: 0 },
    uStormFactor: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.55, 0.7, -0.45).normalize() },
    uSunColor: { value: new THREE.Color(0xfff0cf) },
    uSkyColor: { value: new THREE.Color(0x63a6d4) },
    uDeepColor: { value: new THREE.Color(0x0b4c7a) },
    uMidColor: { value: new THREE.Color(0x1374a8) },
    uShallowColor: { value: new THREE.Color(0x26c4bf) },
    uFogColor: { value: new THREE.Color(0x6fb4d8) },
    uFogDensity: { value: 0.0014 },
    uNightFactor: { value: 0 },
    uRippleDetail: { value: 1.0 },
    uBiolumFactor: { value: 0.0 },
    uTideOffset: { value: 0.0 },
  };

  const oceanMat = new THREE.ShaderMaterial({
    uniforms: oceanUniforms as unknown as Record<string, THREE.IUniform>,
    side: THREE.DoubleSide,
    transparent: true,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uStormFactor;
      uniform float uTideOffset;
      attribute float aDepth;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vDepth;
      varying float vWaveHeight;

      float waveElevation(vec2 p, float t, float storm) {
        float amp = 0.44 + storm * 0.88;
        float w1 = sin(p.x * 0.044 + p.y * 0.015 + t * 1.12) * 0.54;
        float w2 = cos(p.y * 0.056 - p.x * 0.022 - t * 0.94) * 0.42;
        float w3 = sin((p.x - p.y) * 0.095 + t * 1.68) * 0.22;
        float w4 = cos((p.x * 0.14 + p.y * 0.11) - t * 2.35) * (0.09 + storm * 0.12);
        return (w1 + w2 + w3 + w4) * amp;
      }

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        float h = waveElevation(worldPos.xz, uTime, uStormFactor);
        // Calm waves gently right at very shallow beaches & apply real lunar tide offset
        float shoreDamp = mix(1.0, 0.45, smoothstep(0.65, 1.0, aDepth));
        worldPos.y += h * shoreDamp + uTideOffset;

        float eps = 0.9;
        float hx = waveElevation(worldPos.xz + vec2(eps, 0.0), uTime, uStormFactor) * shoreDamp;
        float hz = waveElevation(worldPos.xz + vec2(0.0, eps), uTime, uStormFactor) * shoreDamp;
        vec3 n = normalize(vec3(h * shoreDamp - hx, eps, h * shoreDamp - hz));

        vWorldPos = worldPos.xyz;
        vNormal = n;
        vDepth = aDepth;
        vWaveHeight = h;

        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uStormFactor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyColor;
      uniform vec3 uDeepColor;
      uniform vec3 uMidColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uNightFactor;
      uniform float uRippleDetail;
      uniform float uBiolumFactor;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vDepth;
      varying float vWaveHeight;

      void main() {
        vec3 viewVec = cameraPosition - vWorldPos;
        float dist = length(viewVec);
        vec3 V = viewVec / max(0.001, dist);

        // Multi-scale animated surface micro-ripples scaled by Graphics Quality Preset
        vec2 p = vWorldPos.xz;
        float r1 = sin(p.x * 0.44 + uTime * 2.1 + cos(p.y * 0.36 - uTime * 1.4));
        float r2 = cos(p.y * 0.58 - uTime * 1.85 + sin(p.x * 0.31 + uTime * 1.1));
        float r3 = sin((p.x + p.y) * 0.92 + uTime * 2.7) * 0.5;
        float rippleAmt = (0.068 + uStormFactor * 0.062) * uRippleDetail;
        vec3 N = normalize(vNormal + vec3((r1 + r3) * rippleAmt, 0.0, (r2 - r3) * rippleAmt));

        // Distance & depth-driven stylized Caribbean/deep ocean color gradient
        float distFade = smoothstep(52.0, 440.0, dist);
        float troughDeep = smoothstep(0.18, -0.58, vWaveHeight) * 0.24;
        vec3 baseWater = mix(uMidColor, uDeepColor, clamp(distFade * 0.70 + (1.0 - vDepth) * 0.38 + troughDeep, 0.0, 1.0));
        baseWater = mix(baseWater, uShallowColor, smoothstep(0.28, 0.86, vDepth));

        // Shimmering coastal lagoon caustics in shallow sandbars
        float causticNet = pow(max(0.0, sin(p.x * 0.85 + uTime * 1.7) * cos(p.y * 0.85 - uTime * 1.45)), 2.0);
        baseWater += vec3(0.14, 0.38, 0.40) * smoothstep(0.45, 0.92, vDepth) * causticNet * 0.34 * (1.0 - uNightFactor * 0.8) * uRippleDetail;

        // Darken & desaturate slightly during storms and night
        vec3 stormTint = vec3(0.08, 0.17, 0.24);
        baseWater = mix(baseWater, stormTint, uStormFactor * 0.52);
        baseWater *= mix(1.0, 0.34, uNightFactor);

        // Vibrant subsurface turquoise scatter on wave crests facing sun
        float crestLift = smoothstep(0.10, 0.74, vWaveHeight);
        vec3 sssColor = mix(vec3(0.14, 0.72, 0.79), vec3(0.14, 0.34, 0.44), uStormFactor);
        baseWater += sssColor * crestLift * 0.30 * (1.0 - uNightFactor * 0.72);

        // Diffuse sun shading (bright vibrant daytime water)
        vec3 L = normalize(uSunDir);
        float NdotL = max(dot(N, L), 0.0);
        vec3 color = baseWater * (0.76 + 0.48 * NdotL);

        // Controlled Fresnel reflection of sky (capped so water never turns milky white!)
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.6);
        vec3 skyRefl = mix(uSkyColor * 0.78, uMidColor * 1.18, 0.34);
        color = mix(color, skyRefl, clamp(fresnel * 0.38, 0.0, 0.38));

        // Crisp twinkling sun specular path across wave ripples (no blurry white spotlight!)
        vec3 H = normalize(L + V);
        float specTight = pow(max(dot(N, H), 0.0), 210.0);
        float specSparkle = pow(max(dot(N, H), 0.0), 46.0) * smoothstep(0.08, 0.88, r1 * r2 + 0.46);
        color += uSunColor * (specTight * 0.95 + specSparkle * 0.28) * (1.0 - uStormFactor * 0.65) * (1.0 - uNightFactor * 0.46);

        // Dual-layer animated coastal shoreline surf foam + crisp wave crest whitecaps
        float surfWave = sin(vDepth * 28.0 - uTime * 3.1 + r1 * 1.45);
        float surfRing = smoothstep(0.72, 0.96, vDepth) * smoothstep(0.02, 0.62, surfWave) * 0.68;
        float beachEdge = smoothstep(0.90, 0.99, vDepth) * 0.55;
        float whitecap = smoothstep(0.66, 1.20, vWaveHeight + r1 * 0.14) * (0.30 + uStormFactor * 0.38);
        float foamMask = clamp(surfRing + beachEdge + whitecap, 0.0, 0.86);
        vec3 foamColor = mix(vec3(0.94, 0.98, 1.0), vec3(0.20, 0.28, 0.38), clamp(uNightFactor * 0.86 + uStormFactor * 0.22, 0.0, 0.9));
        // V19 Veil of Stars bioluminescent indigo waters & luminous cyan-violet wave glow
        if (uBiolumFactor > 0.01) {
          vec3 veilIndigo = vec3(0.05, 0.09, 0.25);
          color = mix(color, veilIndigo, uBiolumFactor * 0.46);
          float bioWave = pow(max(0.0, sin(p.x * 0.26 + uTime * 1.4) * cos(p.y * 0.28 - uTime * 1.1)), 2.0);
          float bioGlow = (smoothstep(0.20, 0.95, vDepth) * 0.65 + smoothstep(0.22, 0.85, vWaveHeight) * 0.55 + bioWave * 0.35);
          color += vec3(0.14, 0.84, 0.96) * bioGlow * uBiolumFactor * 0.42;
          foamColor = mix(foamColor, vec3(0.45, 0.95, 1.0), uBiolumFactor * 0.72);
        }
        color = mix(color, foamColor, foamMask);

        // Match Three.js FogExp2 seamlessly at the horizon
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        color = mix(color, uFogColor, clamp(fogFactor, 0.0, 0.94));

        if (!gl_FrontFacing) {
          // Looking up from underwater: shimmering translucent teal ocean surface
          vec3 uwSurface = mix(vec3(0.08, 0.42, 0.56), vec3(0.45, 0.92, 0.98), clamp(crestLift * 0.65 + 0.25, 0.0, 1.0));
          gl_FragColor = vec4(mix(uwSurface, uFogColor, clamp(fogFactor * 0.7, 0.0, 0.85)), 0.64);
          return;
        }

        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(280, 0, 420);
  scene.add(oceanMesh);

  // 2. Procedural Gradient Sky Dome with Sun Halo, Sunset Glow, Moon & Twinkling Night Stars
  const skyUniforms: SkyUniforms = {
    uZenithColor: { value: new THREE.Color(0x1f6aa5) },
    uHorizonColor: { value: new THREE.Color(0x8ecae6) },
    uSunDir: { value: new THREE.Vector3(0.55, 0.7, -0.45).normalize() },
    uSunColor: { value: new THREE.Color(0xffe9a8) },
    uSunGlow: { value: 0.4 },
    uNightFactor: { value: 0 },
    uStormFactor: { value: 0 },
    uTime: { value: 0 },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms as unknown as Record<string, THREE.IUniform>,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunGlow;
      uniform float uNightFactor;
      uniform float uStormFactor;
      uniform float uTime;

      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uZenithColor, pow(h, 0.58));

        // Warm atmospheric scattering glow around sun & horizon during sunrise/golden hour/sunset
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        float halo = pow(sunDot, 12.0) * (0.45 + uSunGlow * 0.65) * (1.0 - uStormFactor * 0.75);
        float sunDisc = smoothstep(0.9965, 0.9988, sunDot) * (1.0 - uStormFactor * 0.85) * (1.0 - uNightFactor);
        col += uSunColor * (halo + sunDisc * 1.4);

        // Twinkling stars & soft moon at Night
        if (uNightFactor > 0.05 && d.y > 0.06) {
          vec2 starUv = floor(d.xz / (d.y + 0.25) * 95.0);
          float starSeed = hash(starUv);
          if (starSeed > 0.992) {
            float twinkle = 0.55 + 0.45 * sin(uTime * 2.8 + starSeed * 62.0);
            col += vec3(0.88, 0.94, 1.0) * twinkle * uNightFactor * (1.0 - uStormFactor * 0.85) * smoothstep(0.06, 0.25, d.y);
          }
          vec3 moonDir = normalize(vec3(-0.45, 0.52, -0.72));
          float moonDot = max(dot(d, moonDir), 0.0);
          float moonDisc = smoothstep(0.9975, 0.999, moonDot);
          float moonHalo = pow(moonDot, 32.0) * 0.25;
          col += vec3(0.82, 0.9, 1.0) * (moonDisc + moonHalo) * uNightFactor * (1.0 - uStormFactor * 0.8);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(2400, 28, 16), skyMat);
  scene.add(skyMesh);

  // 3. Islands terrain meshes
  for (const isl of ISLANDS) {
    scene.add(buildIslandTerrain(isl, textures));
  }

  // 4. Landmarks, Harbor Buildings, Docks, Waterfall, Ruins, Braziers & Monoliths
  const { hazardPools, mistyRunes, brazierFlames, waterfallMesh } = buildIslandLandmarks(scene, textures);

  // 4b. V6 Frontier Regions (Shattered Archipelago, Crownfall Capital, Sunken Kingdom Underwater, Ashen Frontier)
  const frontier = buildFrontierRegions(
    scene,
    textures,
    frontierSaved?.activatedRunes ?? [],
    frontierSaved?.harvestedMineralIds ?? [],
    frontierSaved?.collectedUnderwaterRelicIds ?? [],
  );

  // 5. Layered Stylized Moving Clouds & Sun Disc
  const cloudsGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xf7f2e8,
    roughness: 0.95,
    metalness: 0,
  });
  for (let c = 0; c < 22; c++) {
    const cg = new THREE.Group();
    const angle = (c / 22) * Math.PI * 2;
    const dist = 110 + (c % 5) * 90;
    cg.position.set(Math.cos(angle) * dist, 72 + (c % 4) * 14, 120 + Math.sin(angle) * dist);
    for (let p = 0; p < 4; p++) {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(8.5 + (p === 1 ? 5.5 : p === 2 ? 3.5 : 0), 1),
        cloudMat,
      );
      puff.scale.set(1.55, 0.52, 1.05);
      puff.position.set((p - 1.5) * 9.5, p === 1 ? 2.8 : p === 2 ? 1.5 : 0, (p % 2) * 3.5);
      cg.add(puff);
    }
    cloudsGroup.add(cg);
  }
  scene.add(cloudsGroup);

  const sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(14, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0xffe7a8 }),
  );
  sunMesh.visible = false; // Rendered cleanly inside the procedural Sky Dome shader
  scene.add(sunMesh);

  // 6. Rain Particle InstancedMesh (hidden when clear/cloudy/foggy)
  const rainCount = 280;
  const rainGeo = new THREE.BoxGeometry(0.055, 1.65, 0.055);
  const rainMat = new THREE.MeshBasicMaterial({
    color: 0xc2d8e8,
    transparent: true,
    opacity: 0.58,
  });
  const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
  rainMesh.frustumCulled = false;
  rainMesh.visible = false;
  const rainDrops: { x: number; y: number; z: number; speed: number }[] = [];
  for (let i = 0; i < rainCount; i++) {
    rainDrops.push({
      x: (Math.random() - 0.5) * 68,
      y: Math.random() * 32,
      z: (Math.random() - 0.5) * 68,
      speed: 28 + Math.random() * 14,
    });
  }
  scene.add(rainMesh);

  // 7. Settlement & Outpost Interactive NPCs across all 4 archipelago ports
  const npcs: NpcEntity[] = HARBOR_NPCS.map((cfg, idx) => {
    const rig = buildPirateCharacter(textures, {
      coatColor: cfg.coatColor,
      hatColor: cfg.hatColor,
      sashColor:
        cfg.id === 'navy_quartermaster' || cfg.id === 'faction_envoy'
          ? 0xe6c36a
          : cfg.id === 'abyssal_archivist'
            ? 0x4be3b5
            : 0xc48b2d,
      isPlayer: false,
    });
    rig.cutlass.visible = false;
    const terrainY = getTerrainHeightAt(cfg.x, cfg.z).height;
    const dockY = getDockHeightAt(cfg.x, cfg.z);
    const baseY = dockY !== null ? dockY : cfg.islandId === 'tortuga' ? Math.max(2.12, terrainY) : Math.max(1.25, terrainY);
    rig.root.position.set(cfg.x, baseY, cfg.z);
    rig.root.rotation.y = cfg.facing;
    scene.add(rig.root);

    // Give core outer-island trading posts a distinct faction market stall landmark
    if (cfg.islandId === 'skull_island' || cfg.islandId === 'forgotten_fortress' || cfg.islandId === 'misty_island') {
      const awningColor =
        cfg.islandId === 'skull_island'
          ? 0xc8932b
          : cfg.islandId === 'forgotten_fortress'
            ? 0x245585
            : 0x1f7d68;
      const stall = buildMarketStall(awningColor);
      const sx = cfg.x - Math.sin(cfg.facing) * 2.4;
      const sz = cfg.z - Math.cos(cfg.facing) * 2.4;
      const sy = Math.max(1.15, getTerrainHeightAt(sx, sz).height);
      stall.position.set(sx, sy, sz);
      stall.rotation.y = cfg.facing;
      scene.add(stall);
    }

    return {
      config: cfg,
      rig,
      baseY,
      homeX: cfg.x,
      homeZ: cfg.z,
      patrolRadius: cfg.id === 'harbor_master' ? 1.8 : 1.15,
      patrolPhase: idx * 1.4,
    };
  });

  // 8. Buried Treasure Spots (red weathered X-mark + buried chest that pops out when dug!)
  const xMat = new THREE.MeshStandardMaterial({
    color: 0x9f241e,
    emissive: 0x5c110d,
    emissiveIntensity: 0.45,
    roughness: 0.75,
  });
  const treasureSpots: TreasureSpotEntity[] = TREASURE_SPOTS.map((cfg: TreasureSpotConfig) => {
    const groundY = Math.max(1.2, getTerrainHeightAt(cfg.x, cfg.z).height);
    const markerGroup = new THREE.Group();
    markerGroup.position.set(cfg.x, groundY + 0.08, cfg.z);

    const mound = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.5, 0.25, 10),
      new THREE.MeshStandardMaterial({ color: 0x8f6b43, roughness: 0.95 }),
    );
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.26), xMat);
    bar1.position.y = 0.16;
    bar1.rotation.y = Math.PI / 4;
    const bar2 = bar1.clone();
    bar2.rotation.y = -Math.PI / 4;

    const glint = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({ color: 0xffdf75, transparent: true, opacity: 0.78 }),
    );
    glint.position.y = 1.45;
    markerGroup.add(mound, bar1, bar2, glint);
    scene.add(markerGroup);

    const chestRig = buildTreasureChest(cfg.tier);
    chestRig.root.position.set(cfg.x, groundY - 0.8, cfg.z);
    chestRig.root.visible = false;
    scene.add(chestRig.root);

    const alreadyDug = dugSpotIds.includes(cfg.id);
    if (alreadyDug) {
      markerGroup.visible = false;
    }

    return {
      config: cfg,
      markerGroup,
      chestRig,
      groundY,
      dug: alreadyDug,
      collected: alreadyDug,
      openAnim: 0,
    };
  });

  // 9. Interactive Hidden Island Exploration Sites (caves, wreck beach, smuggler camp, armory, rune sanctum)
  const siteWoodMat = new THREE.MeshStandardMaterial({ color: 0x5d3b22, roughness: 0.85 });
  const siteBrassMat = new THREE.MeshStandardMaterial({ color: 0xd9a845, roughness: 0.28, metalness: 0.82 });
  const siteCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x5effcf,
    emissive: 0x1ed89e,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  const siteMarkers: SiteMarkerEntity[] = ISLAND_SITES.map((cfg) => {
    const groundY = Math.max(0.85, getTerrainHeightAt(cfg.x, cfg.z).height);
    const group = new THREE.Group();
    group.position.set(cfg.x, groundY, cfg.z);

    if (cfg.kind === 'camp') {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 1.15), siteWoodMat);
      crate.position.set(0, 0.42, 0);
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.46, 7), siteCrystalMat);
      bottle.position.set(0.15, 1.06, 0.1);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.9, 8), siteWoodMat);
      barrel.position.set(-0.95, 0.45, 0.35);
      group.add(crate, bottle, barrel);
    } else if (cfg.kind === 'cave') {
      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 1.0, 0.72, 7),
        new THREE.MeshStandardMaterial({ color: 0x565c5e, roughness: 0.88 }),
      );
      plinth.position.y = 0.36;
      const idol = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), siteCrystalMat);
      idol.position.y = 1.25;
      group.add(plinth, idol);
    } else if (cfg.kind === 'shipwreck_beach') {
      const boat = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.62, 1.4), siteWoodMat);
      boat.position.set(0, 0.28, 0);
      boat.rotation.set(0.18, 0.42, -0.22);
      const sextant = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 6, 12, Math.PI), siteBrassMat);
      sextant.position.set(0.3, 0.88, 0.15);
      group.add(boat, sextant);
    } else if (cfg.kind === 'ruins') {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.35, 0.45), siteWoodMat);
      rack.position.y = 0.68;
      const keg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 0.85, 8),
        new THREE.MeshStandardMaterial({ color: 0x7c1f1a, roughness: 0.72 }),
      );
      keg.position.set(1.05, 0.42, 0.25);
      const ledger = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.36), siteBrassMat);
      ledger.position.set(0, 1.42, 0);
      group.add(rack, keg, ledger);
    } else {
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 1.15, 0.95, 6),
        new THREE.MeshStandardMaterial({ color: 0x1d282e, roughness: 0.48 }),
      );
      pedestal.position.y = 0.48;
      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), siteCrystalMat);
      prism.position.y = 1.65;
      group.add(pedestal, prism);
    }

    const discovered = discoveredSiteIds.includes(cfg.id);
    const glint = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      new THREE.MeshBasicMaterial({
        color: cfg.kind === 'sanctum' || cfg.kind === 'cave' ? 0x66ffd8 : 0xffdf75,
        transparent: true,
        opacity: discovered ? 0.18 : 0.86,
      }),
    );
    glint.position.y = 2.45;
    glint.visible = !discovered;
    group.add(glint);
    scene.add(group);

    return { config: cfg, group, glint, discovered };
  });

  // 10. Ambient Living World Wildlife: Soaring Seabirds, Shoreline Sand Crabs & Leaping Sea Fish
  const seabirds: SeabirdEntity[] = [];
  const birdAnchors: Array<{ x: number; z: number; r: number; alt: number; speed: number; tracksShipwreck?: boolean }> = [
    { x: 0, z: 8, r: 28, alt: 19, speed: 0.44 },
    { x: 4, z: 16, r: 34, alt: 23, speed: 0.36 },
    { x: -6, z: -4, r: 26, alt: 26, speed: -0.4 },
    { x: 175, z: 135, r: 38, alt: 27, speed: 0.38 },
    { x: 175, z: 135, r: 44, alt: 31, speed: -0.32 },
    { x: -185, z: 145, r: 42, alt: 25, speed: 0.35 },
    { x: 15, z: 275, r: 36, alt: 28, speed: 0.34 },
    { x: 60, z: 95, r: 22, alt: 16, speed: 0.56, tracksShipwreck: true },
    { x: 60, z: 95, r: 17, alt: 19, speed: -0.62, tracksShipwreck: true },
    { x: 95, z: 70, r: 48, alt: 24, speed: 0.3 },
  ];
  birdAnchors.forEach((b, idx) => {
    const rig = buildSeabird();
    rig.root.position.set(b.x + b.r, b.alt, b.z);
    scene.add(rig.root);
    seabirds.push({
      rig,
      centerX: b.x,
      centerZ: b.z,
      orbitRadius: b.r,
      altitude: b.alt,
      speed: b.speed,
      phase: idx * 1.15,
      tracksShipwreck: b.tracksShipwreck,
    });
  });

  const crabs: CrabEntity[] = [];
  const crabSpots: [number, number][] = [
    [-19, 17], [-14, 21], [23, 12], [25, -8],
    [152, 118], [164, 112], [198, 126], [-156, 124],
  ];
  crabSpots.forEach(([cx, cz], idx) => {
    const mesh = buildSandCrab();
    const cy = Math.max(0.45, getTerrainHeightAt(cx, cz).height);
    mesh.position.set(cx, cy, cz);
    scene.add(mesh);
    crabs.push({
      mesh,
      homeX: cx,
      homeZ: cz,
      dirAngle: idx * 0.9,
      phase: idx * 1.3,
    });
  });

  const leapingFish: FishEntity[] = [];
  const fishMat = new THREE.MeshStandardMaterial({ color: 0x9ce2f2, roughness: 0.25, metalness: 0.72 });
  const fishSpots: [number, number][] = [
    [34, 42], [68, 72], [128, 108], [-65, 65], [-115, 118], [45, 195],
  ];
  fishSpots.forEach(([fx, fz], idx) => {
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 6), fishMat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(fx, -1.5, fz);
    scene.add(mesh);
    leapingFish.push({
      mesh,
      centerX: fx,
      centerZ: fz,
      phase: idx * 1.9,
      period: 4.5 + (idx % 3) * 1.4,
    });
  });

  const story = buildStoryWorld(scene, textures);
  const veil = buildVeilWorld(scene, textures);

  // Fast GPU-driven ocean update (zero CPU vertex loop!)
  const updateOcean = (time: number, stormFactor: number) => {
    oceanUniforms.uTime.value = time;
    oceanUniforms.uStormFactor.value = stormFactor;
  };

  return {
    oceanMesh,
    oceanUniforms,
    skyMesh,
    skyUniforms,
    cloudsGroup,
    cloudMat,
    sunMesh,
    rainMesh,
    rainDrops,
    npcs,
    treasureSpots,
    siteMarkers,
    seabirds,
    crabs,
    leapingFish,
    hazardPools,
    mistyRunes,
    brazierFlames,
    waterfallMesh,
    frontier,
    story,
    veil,
    updateOcean,
  };
}

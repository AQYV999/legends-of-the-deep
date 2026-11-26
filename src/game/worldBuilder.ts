import * as THREE from 'three';
import { HARBOR_NPCS, ISLANDS, TREASURE_SPOTS } from './constants';
import {
  buildHarborWatchtower,
  buildMarketStall,
  buildPalmTree,
  buildPirateCharacter,
  buildTavern,
  buildTreasureChest,
  type ChestRig,
  type PirateCharacterRig,
} from './models';
import { getTerrainHeightAt, getWaveHeight } from './simulation';
import type { ProceduralTextureSet } from './textures';
import type { IslandConfig, NpcConfig, TreasureSpotConfig } from './types';

export interface NpcEntity {
  config: NpcConfig;
  rig: PirateCharacterRig;
  baseY: number;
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

export interface WorldHandles {
  oceanMesh: THREE.Mesh;
  oceanBasePos: Float32Array;
  cloudsGroup: THREE.Group;
  sunMesh: THREE.Mesh;
  rainMesh: THREE.InstancedMesh;
  rainDrops: { x: number; y: number; z: number; speed: number }[];
  npcs: NpcEntity[];
  treasureSpots: TreasureSpotEntity[];
  hazardPools: HazardPool[];
  mistyRunes: THREE.Mesh[];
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
  const cSand = new THREE.Color(0xdcc28f);
  const cGrass = new THREE.Color(
    isl.biome === 'misty' ? 0x264843 : isl.biome === 'fortress' ? 0x4c5d41 : 0x3b7a42,
  );
  const cRock = new THREE.Color(isl.biome === 'misty' ? 0x2f3b44 : 0x5c5b57);
  const cWet = new THREE.Color(0x9a8866);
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

  return g;
}

/** Build landmark architecture for Skull Island, Forgotten Fortress & The Misty Island */
function buildIslandLandmarks(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
): { hazardPools: HazardPool[]; mistyRunes: THREE.Mesh[] } {
  const hazardPools: HazardPool[] = [];
  const mistyRunes: THREE.Mesh[] = [];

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
    color: 0x5c5b55,
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.12,
    roughness: 0.92,
  });
  // Grounded volcanic rock crag sculpted into the peak (no floating sphere!)
  const rockBase = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 13.5, 14, 7), cragMat);
  rockBase.position.set(179, cragY - 1.5, 140);
  const skullCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(7.2, 0), cragMat);
  skullCrown.scale.set(1.15, 0.92, 0.95);
  skullCrown.position.set(179, cragY + 4.8, 139.2);
  const browRidge = new THREE.Mesh(new THREE.BoxGeometry(10.5, 2.2, 5.2), cragMat);
  browRidge.position.set(179, cragY + 6.4, 134.8);
  const eyeSocketMat = new THREE.MeshStandardMaterial({
    color: 0x101c1a,
    emissive: 0x1ea87c,
    emissiveIntensity: 0.65,
    roughness: 0.6,
  });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.1, 1.4), eyeSocketMat);
  eyeL.position.set(175.8, cragY + 4.3, 133.4);
  const eyeR = eyeL.clone();
  eyeR.position.set(182.2, cragY + 4.3, 133.4);
  skullGroup.add(rockBase, skullCrown, browRidge, eyeL, eyeR);

  // Ruined Stone Archway east of crag (near gold chest)
  const archY = getTerrainHeightAt(189, 149).height;
  const archP1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.2, 1.5), stoneMat);
  archP1.position.set(186.5, archY + 2.8, 149);
  const archP2 = archP1.clone();
  archP2.position.set(191.5, archY + 2.8, 149);
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.35, 1.8), stoneMat);
  archTop.position.set(189, archY + 6.1, 149);
  skullGroup.add(archP1, archP2, archTop);

  // Abandoned Pirate Campfire + Lean-To Tent on SW beach (162, 122)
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
    new THREE.SphereGeometry(0.42, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xff6b2b, emissive: 0xff4500, emissiveIntensity: 1.5 }),
  );
  embers.position.set(162.8, campY + 0.35, 120.8);
  skullGroup.add(tent, fireLogs, embers);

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

  // Courtyard stone paving & decorative fortress cannon
  const courtyard = new THREE.Mesh(new THREE.BoxGeometry(26, 0.25, 26), stoneMat);
  courtyard.position.set(fx, fy + 0.14, fz);
  courtyard.receiveShadow = true;
  fortGroup.add(courtyard);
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
  mistyGroup.add(altarBase, altarBeacon);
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

  return { hazardPools, mistyRunes };
}

/** Build the complete 3D ocean, islands, sky, clouds, NPCs, and treasure spots */
export function buildGameWorld(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  dugSpotIds: string[],
): WorldHandles {
  // 1. Dynamic Ocean Mesh (980 x 980, centered on world midpoint (0, 130))
  const oceanGeo = new THREE.PlaneGeometry(1180, 1180, 64, 64);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanPos = oceanGeo.attributes.position;
  const oceanBasePos = new Float32Array(oceanPos.array.length);
  oceanBasePos.set(oceanPos.array);

  const oceanColors = new Float32Array(oceanPos.count * 3);
  const cDeep = new THREE.Color(0x06385c);
  const cMid = new THREE.Color(0x0b5e85);
  const cShallow = new THREE.Color(0x1da2ab);
  const tmpC = new THREE.Color();

  for (let i = 0; i < oceanPos.count; i++) {
    const wx = oceanPos.getX(i);
    const wz = oceanPos.getZ(i) + 120;
    const { height } = getTerrainHeightAt(wx, wz);
    if (height > -1.5) {
      tmpC.copy(cShallow);
    } else if (height > -4.5) {
      tmpC.copy(cMid);
    } else {
      tmpC.copy(cDeep);
    }
    oceanColors[i * 3] = tmpC.r;
    oceanColors[i * 3 + 1] = tmpC.g;
    oceanColors[i * 3 + 2] = tmpC.b;
  }
  oceanGeo.setAttribute('color', new THREE.BufferAttribute(oceanColors, 3));

  const oceanMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.08,
    envMapIntensity: 0.24,
    flatShading: false,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(0, 0, 120);
  oceanMesh.receiveShadow = true;
  scene.add(oceanMesh);

  // Deep ocean skirt extending to horizon so no edges ever show
  const skirtMesh = new THREE.Mesh(
    new THREE.RingGeometry(560, 1650, 32),
    new THREE.MeshStandardMaterial({
      color: 0x063457,
      roughness: 0.42,
      metalness: 0.06,
      envMapIntensity: 0.2,
    }),
  );
  skirtMesh.rotation.x = -Math.PI / 2;
  skirtMesh.position.set(0, -0.45, 120);
  scene.add(skirtMesh);

  // 2. Islands terrain meshes
  for (const isl of ISLANDS) {
    scene.add(buildIslandTerrain(isl, textures));
  }

  // 3. Landmarks, Harbor Buildings, Docks, Ruins & Monoliths
  const { hazardPools, mistyRunes } = buildIslandLandmarks(scene, textures);

  // 4. Stylized Moving Clouds & Sun Disc
  const cloudsGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xf7f2e8,
    roughness: 0.95,
    metalness: 0,
  });
  for (let c = 0; c < 18; c++) {
    const cg = new THREE.Group();
    const angle = (c / 18) * Math.PI * 2;
    const dist = 120 + (c % 4) * 95;
    cg.position.set(Math.cos(angle) * dist, 68 + (c % 3) * 14, 120 + Math.sin(angle) * dist);
    for (let p = 0; p < 3; p++) {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(9 + (p === 1 ? 5 : 0), 1),
        cloudMat,
      );
      puff.scale.set(1.5, 0.55, 1.0);
      puff.position.set((p - 1) * 10, p === 1 ? 2.5 : 0, (p % 2) * 3);
      cg.add(puff);
    }
    cloudsGroup.add(cg);
  }
  scene.add(cloudsGroup);

  const sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(18, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffe7a8 }),
  );
  sunMesh.position.set(320, 210, -240);
  scene.add(sunMesh);

  // 5. Rain Particle InstancedMesh (hidden when clear/cloudy)
  const rainCount = 240;
  const rainGeo = new THREE.BoxGeometry(0.06, 1.5, 0.06);
  const rainMat = new THREE.MeshBasicMaterial({
    color: 0xc2d8e8,
    transparent: true,
    opacity: 0.55,
  });
  const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
  rainMesh.frustumCulled = false;
  rainMesh.visible = false;
  const rainDrops: { x: number; y: number; z: number; speed: number }[] = [];
  for (let i = 0; i < rainCount; i++) {
    rainDrops.push({
      x: (Math.random() - 0.5) * 65,
      y: Math.random() * 32,
      z: (Math.random() - 0.5) * 65,
      speed: 26 + Math.random() * 14,
    });
  }
  scene.add(rainMesh);

  // 6. Tortuga Harbor Interactive NPCs
  const npcs: NpcEntity[] = HARBOR_NPCS.map((cfg) => {
    const rig = buildPirateCharacter(textures, {
      coatColor: cfg.coatColor,
      hatColor: cfg.hatColor,
      sashColor: 0xc48b2d,
      isPlayer: false,
    });
    // Hide weapons on peaceful harbor merchants
    rig.cutlass.visible = false;
    const baseY = Math.max(2.12, getTerrainHeightAt(cfg.x, cfg.z).height);
    rig.root.position.set(cfg.x, baseY, cfg.z);
    rig.root.rotation.y = cfg.facing;
    scene.add(rig.root);
    return { config: cfg, rig, baseY };
  });

  // 7. Buried Treasure Spots (red weathered X-mark + buried chest that pops out when dug!)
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

    // Subtle dirt mound + X-mark
    const mound = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.5, 0.25, 10),
      new THREE.MeshStandardMaterial({ color: 0x8f6b43, roughness: 0.95 }),
    );
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.26), xMat);
    bar1.position.y = 0.16;
    bar1.rotation.y = Math.PI / 4;
    const bar2 = bar1.clone();
    bar2.rotation.y = -Math.PI / 4;

    // Subtle golden glint beacon so treasure hunters can spot it once near the landmark
    const glint = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({ color: 0xffdf75, transparent: true, opacity: 0.72 }),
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

  // Ocean vertex updater (every frame or paced frame, zero allocations)
  let oceanTick = 0;
  const updateOcean = (time: number, stormFactor: number) => {
    oceanTick++;
    // Smooth wave update without saturating software CPU
    const pos = oceanGeo.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < pos.count; i++) {
      const idx = i * 3;
      const wx = oceanBasePos[idx];
      const wz = oceanBasePos[idx + 2] + 120;
      arr[idx + 1] = getWaveHeight(wx, wz, time, stormFactor);
    }
    pos.needsUpdate = true;
    if (oceanTick % 3 === 0) {
      oceanGeo.computeVertexNormals();
    }
  };

  return {
    oceanMesh,
    oceanBasePos,
    cloudsGroup,
    sunMesh,
    rainMesh,
    rainDrops,
    npcs,
    treasureSpots,
    hazardPools,
    mistyRunes,
    updateOcean,
  };
}

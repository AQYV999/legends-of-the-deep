import * as THREE from 'three';
import { buildPirateCharacter, type PirateCharacterRig } from './models';
import { getDockHeightAt, getTerrainHeightAt } from './simulation';
import type { ProceduralTextureSet } from './textures';
import {
  CONSTELLATION_ORDER,
  VEIL_ACTIVITY_SITES,
  VEIL_CHARACTER_ORDER,
  VEIL_CHARACTERS,
  VEIL_CONSTELLATIONS,
  VEIL_ENCOUNTERS,
} from './veilOfStars';
import type {
  ConstellationId,
  MoonPhaseState,
  TideState,
  VeilCharacterId,
  VeilEncounterId,
  VeilOfStarsState,
} from './veilOfStarsTypes';

export interface VeilNpcEntity {
  id: VeilCharacterId;
  rig: PirateCharacterRig;
  baseY: number;
  x: number;
  z: number;
}

export interface VeilEncounterRig {
  id: VeilEncounterId;
  group: THREE.Group;
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  patrolRadius: number;
  orbitAngle: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  resolved: boolean;
  hitFlash: number;
}

export interface VeilWorldHandles {
  root: THREE.Group;
  celestialDome: THREE.Group;
  moonMesh: THREE.Mesh;
  moonGlowMat: THREE.MeshBasicMaterial;
  constellationLines: Record<ConstellationId, THREE.LineSegments>;
  constellationMats: Record<ConstellationId, THREE.LineBasicMaterial>;
  starPointsMat: THREE.PointsMaterial;
  starfallPillarMeshes: THREE.Group[];
  starfallBeaconBeam: THREE.Mesh;
  reefBeaconBeam: THREE.Mesh;
  observatoryRings: THREE.Mesh[];
  observatorySkyBeam: THREE.Mesh;
  moonwakeTideGateWater: THREE.Mesh;
  moonwakeArchBeacon: THREE.Mesh;
  currentSwirlRings: THREE.Mesh[];
  activityMarkers: Record<string, THREE.Mesh>;
  npcs: VeilNpcEntity[];
  encounters: Record<VeilEncounterId, VeilEncounterRig>;
  update: (params: {
    time: number;
    dt: number;
    cameraPos: THREE.Vector3;
    nightFactor: number;
    inVeilFactor: number;
    moonPhase: MoonPhaseState;
    tide: TideState;
    veilState: VeilOfStarsState;
  }) => void;
}

/** Convert world azimuth (0 = North/+Z, 90 = East/+X) & elevation degrees into a unit sky vector */
function skyDirFromAzEl(azimuthDeg: number, elevationDeg: number, radius: number): THREE.Vector3 {
  const az = THREE.MathUtils.degToRad(azimuthDeg);
  const el = THREE.MathUtils.degToRad(elevationDeg);
  const cosEl = Math.cos(el);
  return new THREE.Vector3(
    Math.sin(az) * cosEl * radius,
    Math.sin(el) * radius,
    Math.cos(az) * cosEl * radius,
  );
}

/** Build a composite sailing frigate/cutter rig for Veil world encounters */
function buildEncounterVessel(hullHex: number, sailHex: number, accentHex: number): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: hullHex, roughness: 0.78, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.35,
    roughness: 0.4,
    metalness: 0.6,
  });
  const sailMat = new THREE.MeshStandardMaterial({
    color: sailHex,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.8, 15.5), hullMat);
  hull.position.y = 1.1;
  g.add(hull);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(2.8, 5.2, 4), hullMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0, 1.3, 9.6);
  g.add(bow);

  const stern = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.2, 3.6), hullMat);
  stern.position.set(0, 2.6, -6.2);
  g.add(stern);

  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), trimMat);
  lantern.position.set(0, 4.3, -7.8);
  g.add(lantern);

  const mast1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 14.5, 8), hullMat);
  mast1.position.set(0, 8.2, 1.2);
  const mast2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 11.5, 8), hullMat);
  mast2.position.set(0, 6.8, -3.4);
  g.add(mast1, mast2);

  const sail1 = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.6), sailMat);
  sail1.position.set(0, 9.2, 1.5);
  const sail2 = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.8), sailMat);
  sail2.position.set(0, 7.8, -3.1);
  g.add(sail1, sail2);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.45, 0.45, 14.2), trimMat);
  stripe.position.set(0, 1.9, 0);
  g.add(stripe);

  return g;
}

/** Build the bioluminescent Tidal Guardian reef sentinel */
function buildTidalGuardianRig(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x38e8ff,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });

  const body = new THREE.Mesh(new THREE.OctahedronGeometry(4.2, 1), stoneMat);
  body.scale.set(1.5, 0.48, 1.8);
  g.add(body);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 0), glowMat);
  core.position.y = 1.1;
  g.add(core);

  const wingL = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.55, 4.2), stoneMat);
  wingL.position.set(-5.8, 0.1, -0.4);
  wingL.rotation.z = 0.16;
  const wingR = wingL.clone();
  wingR.position.x = 5.8;
  wingR.rotation.z = -0.16;

  const rimL = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.22, 0.45), glowMat);
  rimL.position.set(-5.8, 0.38, 1.4);
  const rimR = rimL.clone();
  rimR.position.x = 5.8;

  const tail = new THREE.Mesh(new THREE.ConeGeometry(1.1, 8.5, 6), stoneMat);
  tail.rotation.x = -Math.PI / 2;
  tail.position.set(0, 0, -9.2);

  g.add(wingL, wingR, rimL, rimR, tail);
  return g;
}

export function buildVeilWorld(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
): VeilWorldHandles {
  const root = new THREE.Group();
  root.name = 'VeilOfStarsWorld';
  scene.add(root);

  /* ========== 1. DYNAMIC CONSTELLATION SKY LAYER & MOON DISC ========== */
  const celestialDome = new THREE.Group();
  celestialDome.name = 'VeilCelestialDome';
  scene.add(celestialDome);

  const SKY_R = 1720;
  const starPositions: number[] = [];
  const starColors: number[] = [];
  const tmpColor = new THREE.Color();

  // Add the 6 deterministic navigation constellations first so they stand out crisply
  const constellationLines = {} as Record<ConstellationId, THREE.LineSegments>;
  const constellationMats = {} as Record<ConstellationId, THREE.LineBasicMaterial>;

  for (const cid of CONSTELLATION_ORDER) {
    const spec = VEIL_CONSTELLATIONS[cid];
    tmpColor.set(spec.accentHex);

    const pts = spec.stars.map((s) => skyDirFromAzEl(s.azimuthDeg, s.elevationDeg, SKY_R));
    for (const p of pts) {
      starPositions.push(p.x, p.y, p.z);
      starColors.push(
        Math.min(1, tmpColor.r * 0.7 + 0.35),
        Math.min(1, tmpColor.g * 0.7 + 0.35),
        Math.min(1, tmpColor.b * 0.7 + 0.35),
      );
    }

    const lineCoords: number[] = [];
    for (const [a, b] of spec.edges) {
      const pa = pts[a];
      const pb = pts[b];
      if (!pa || !pb) continue;
      lineCoords.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z);
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineCoords, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(spec.accentHex),
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      fog: false,
    });
    const lines = new THREE.LineSegments(lineGeo, lineMat);
    lines.frustumCulled = false;
    celestialDome.add(lines);
    constellationLines[cid] = lines;
    constellationMats[cid] = lineMat;
  }

  // Add deterministic ambient starfield canopy (220 stars)
  for (let i = 0; i < 220; i++) {
    const az = ((i * 137.508) % 360);
    const el = 10 + ((i * 53.7) % 74);
    const p = skyDirFromAzEl(az, el, SKY_R + 40);
    starPositions.push(p.x, p.y, p.z);
    const tint = i % 5 === 0 ? 0x93c5fd : i % 7 === 0 ? 0xfde68a : 0xe2e8f0;
    tmpColor.setHex(tint);
    starColors.push(tmpColor.r, tmpColor.g, tmpColor.b);
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.Float32BufferAttribute(starColors, 3));
  const starPointsMat = new THREE.PointsMaterial({
    size: 16,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    fog: false,
  });
  const starPoints = new THREE.Points(starGeo, starPointsMat);
  starPoints.frustumCulled = false;
  celestialDome.add(starPoints);

  // 3D Moon Phase Disc
  const moonGlowMat = new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.85,
    fog: false,
  });
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(48, 16, 16), moonGlowMat);
  moonMesh.frustumCulled = false;
  celestialDome.add(moonMesh);

  /* ========== SHARED ARCHITECTURAL MATERIALS ========== */
  const astralStoneMat = new THREE.MeshStandardMaterial({
    color: 0x2c3448,
    map: textures.stoneAlbedo,
    roughness: 0.82,
    metalness: 0.14,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a448,
    roughness: 0.32,
    metalness: 0.78,
  });
  const cyanCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x7ef2ff,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });
  const violetCrystalMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 0.65,
    roughness: 0.28,
  });
  const goldGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.75,
    roughness: 0.3,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x453224,
    map: textures.woodAlbedo,
    roughness: 0.88,
  });

  /* ========== 2. STARFALL ATOLL LANDMARKS (740, 540) ========== */
  const starfallGroup = new THREE.Group();
  root.add(starfallGroup);

  // Stone Observatory Ring (734, 534)
  const ringGround = Math.max(2.2, getTerrainHeightAt(734, 534).height);
  const ringDisc = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 0.5, 24), astralStoneMat);
  ringDisc.position.set(734, ringGround + 0.15, 534);
  starfallGroup.add(ringDisc);
  const brassInlay = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.18, 8, 28), brassMat);
  brassInlay.rotation.x = Math.PI / 2;
  brassInlay.position.set(734, ringGround + 0.42, 534);
  starfallGroup.add(brassInlay);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const mx = 734 + Math.cos(a) * 6.5;
    const mz = 534 + Math.sin(a) * 6.5;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.6 + (i % 2) * 1.4, 1.1), astralStoneMat);
    pillar.position.set(mx, ringGround + 2.3, mz);
    pillar.rotation.y = -a;
    starfallGroup.add(pillar);
    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), cyanCrystalMat);
    cap.position.set(mx, ringGround + 4.9 + (i % 2) * 1.4, mz);
    starfallGroup.add(cap);
  }

  // 3 Rotatable Starfall Pillars (744, 526)
  const starfallPillarMeshes: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const px = 740 + i * 4.2;
    const pz = 526;
    const py = Math.max(2.2, getTerrainHeightAt(px, pz).height);
    const pg = new THREE.Group();
    pg.position.set(px, py, pz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.8, 10), astralStoneMat);
    base.position.y = 0.4;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 3.8, 8), astralStoneMat);
    shaft.position.y = 2.4;
    const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.5, 4), brassMat);
    pointer.rotation.x = Math.PI / 2;
    pointer.position.set(0, 3.4, 0.9);
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), cyanCrystalMat);
    crown.position.y = 4.65;
    pg.add(base, shaft, pointer, crown);
    starfallGroup.add(pg);
    starfallPillarMeshes.push(pg);
  }

  // Starfall Abandoned Navigation Tower / Lighthouse (756, 552)
  const towerY = Math.max(2.4, getTerrainHeightAt(756, 552).height);
  const towerBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.4, 15.5, 12), astralStoneMat);
  towerBase.position.set(756, towerY + 7.4, 552);
  const towerGallery = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.6, 0.8, 12), brassMat);
  towerGallery.position.set(756, towerY + 15.2, 552);
  const towerLens = new THREE.Mesh(new THREE.OctahedronGeometry(1.75, 0), cyanCrystalMat);
  towerLens.position.set(756, towerY + 17.3, 552);
  const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 3.4, 12), astralStoneMat);
  towerRoof.position.set(756, towerY + 20.1, 552);
  const starfallBeaconBeam = new THREE.Mesh(
    new THREE.ConeGeometry(11, 88, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x7ef2ff,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  starfallBeaconBeam.position.set(756, towerY + 17.3, 552);
  starfallBeaconBeam.rotation.z = Math.PI / 2;
  starfallBeaconBeam.visible = false;
  starfallGroup.add(towerBase, towerGallery, towerLens, towerRoof, starfallBeaconBeam);

  // Glowing Bioluminescent Coastal Flora on Starfall Atoll & Moonwake
  const floraPositions: Array<[number, number, number]> = [
    [714, 535, 0], [724, 565, 1], [762, 526, 0], [748, 572, 1],
    [972, 608, 0], [1012, 628, 1], [988, 650, 0], [1008, 594, 1],
  ];
  for (const [fx, fz, kind] of floraPositions) {
    const fy = Math.max(0.6, getTerrainHeightAt(fx, fz).height);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.35, 2.2, 6),
      kind === 0 ? cyanCrystalMat : violetCrystalMat,
    );
    stem.position.set(fx, fy + 0.9, fz);
    const orb = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.7, 0),
      kind === 0 ? cyanCrystalMat : violetCrystalMat,
    );
    orb.position.set(fx, fy + 2.2, fz);
    starfallGroup.add(stem, orb);
  }

  /* ========== 3. MOONWAKE ISLAND LANDMARKS & TIDAL VAULT (990, 620) ========== */
  const moonwakeGroup = new THREE.Group();
  root.add(moonwakeGroup);

  // Ancient Moonwake Pier & Ruins
  const mwRuinsY = Math.max(2.6, getTerrainHeightAt(990, 620).height);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.92, 6.4, 8), astralStoneMat);
    col.position.set(990 + Math.cos(a) * 9, mwRuinsY + 3.0, 620 + Math.sin(a) * 9);
    moonwakeGroup.add(col);
  }
  const mwDock = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.45, 16), darkWoodMat);
  mwDock.position.set(986, 1.9, 575);
  moonwakeGroup.add(mwDock);

  // Moonwake Basalt Tidal Vault Arch (1004, 602) — Low Tide Cave Entrance
  const vaultY = Math.max(0.8, getTerrainHeightAt(1004, 602).height);
  const archL = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.2, 3.6), astralStoneMat);
  archL.position.set(1000.5, vaultY + 3.2, 602);
  const archR = archL.clone();
  archR.position.x = 1007.5;
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.1, 4.2), astralStoneMat);
  archTop.position.set(1004, vaultY + 6.9, 602);
  const vaultPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 1.6, 8), brassMat);
  vaultPedestal.position.set(1004, vaultY + 0.8, 602);
  const vaultTablet = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 0.25), cyanCrystalMat);
  vaultTablet.position.set(1004, vaultY + 2.2, 602);
  // Animated tidal water barrier inside the vault arch
  const moonwakeTideGateWater = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 5.2),
    new THREE.MeshBasicMaterial({
      color: 0x1d4ed8,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
    }),
  );
  moonwakeTideGateWater.position.set(1004, 0.4, 600.2);
  moonwakeGroup.add(archL, archR, archTop, vaultPedestal, vaultTablet, moonwakeTideGateWater);

  // Moonwake Submerged Reef Archway (970, 644) — High Tide Channel
  const reefArch = new THREE.Mesh(new THREE.TorusGeometry(6.8, 1.35, 8, 18, Math.PI), astralStoneMat);
  reefArch.position.set(970, 0.6, 644);
  reefArch.rotation.y = 0.7;
  const moonwakeArchBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(1.0, 0), cyanCrystalMat);
  moonwakeArchBeacon.position.set(970, 7.4, 644);
  moonwakeGroup.add(reefArch, moonwakeArchBeacon);

  /* ========== 4. THE BROKEN CONSTELLATION (840, 890) ========== */
  const brokenGroup = new THREE.Group();
  root.add(brokenGroup);

  // Wreck of The Astral Dawn (828, 882)
  const wreckY = Math.max(1.2, getTerrainHeightAt(828, 882).height);
  const wreckHull = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 16.5), darkWoodMat);
  wreckHull.position.set(828, wreckY + 1.0, 882);
  wreckHull.rotation.set(0.18, 0.65, -0.34);
  const wreckMast = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 13.5, 8), darkWoodMat);
  wreckMast.position.set(829, wreckY + 5.8, 883);
  wreckMast.rotation.z = -0.45;
  const wreckLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), goldGlowMat);
  wreckLantern.position.set(826, wreckY + 3.4, 878);
  brokenGroup.add(wreckHull, wreckMast, wreckLantern);

  // Constellation Reef Beacon Spire (858, 904)
  const spireY = Math.max(2.5, getTerrainHeightAt(858, 904).height);
  const spireShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.8, 17, 10), astralStoneMat);
  spireShaft.position.set(858, spireY + 8.2, 904);
  const spireGem = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0), violetCrystalMat);
  spireGem.position.set(858, spireY + 18.2, 904);
  const reefBeaconBeam = new THREE.Mesh(
    new THREE.ConeGeometry(10, 80, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  reefBeaconBeam.position.set(858, spireY + 18.2, 904);
  reefBeaconBeam.rotation.z = -Math.PI / 2;
  reefBeaconBeam.visible = false;
  brokenGroup.add(spireShaft, spireGem, reefBeaconBeam);

  // Swirling Current Visual Rings in water around Broken Constellation
  const currentSwirlRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const r = 68 + i * 24;
    const swirl = new THREE.Mesh(
      new THREE.RingGeometry(r - 1.1, r + 1.1, 36),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    swirl.rotation.x = -Math.PI / 2;
    swirl.position.set(840, 0.35 + i * 0.04, 890);
    brokenGroup.add(swirl);
    currentSwirlRings.push(swirl);
  }

  /* ========== 5. THE ASTRAL OBSERVATORY (1120, 920) ========== */
  const obsGroup = new THREE.Group();
  root.add(obsGroup);

  const obsY = Math.max(5.8, getTerrainHeightAt(1120, 916).height);
  const rotundaBase = new THREE.Mesh(new THREE.CylinderGeometry(16, 18.5, 4.2, 20), astralStoneMat);
  rotundaBase.position.set(1120, obsY + 1.8, 916);
  obsGroup.add(rotundaBase);

  // Colonnade ring of 10 tall First Dynasty columns
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 13.5, 8), astralStoneMat);
    col.position.set(1120 + Math.cos(a) * 14.5, obsY + 10.2, 916 + Math.sin(a) * 14.5);
    obsGroup.add(col);
  }
  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(14.5, 1.1, 10, 28), brassMat);
  crownRing.rotation.x = Math.PI / 2;
  crownRing.position.set(1120, obsY + 17.0, 916);
  obsGroup.add(crownRing);

  // 3 Concentric Rotating Brass Orrery Rings
  const observatoryRings: THREE.Mesh[] = [
    new THREE.Mesh(new THREE.TorusGeometry(10.5, 0.52, 10, 32), brassMat),
    new THREE.Mesh(new THREE.TorusGeometry(7.8, 0.44, 10, 28), cyanCrystalMat),
    new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.38, 10, 24), goldGlowMat),
  ];
  for (const ring of observatoryRings) {
    ring.position.set(1120, obsY + 14.8, 916);
    obsGroup.add(ring);
  }

  const orreryCore = new THREE.Mesh(new THREE.OctahedronGeometry(2.1, 0), goldGlowMat);
  orreryCore.position.set(1120, obsY + 14.8, 916);
  obsGroup.add(orreryCore);

  // Soaring Observatory Sky-Beam visible across the Veil of Stars
  const observatorySkyBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 4.6, 260, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  observatorySkyBeam.position.set(1120, obsY + 142, 916);
  obsGroup.add(observatorySkyBeam);

  // Sanctum of the Last Light Alcove (1144, 938)
  const sanctumY = Math.max(4.5, getTerrainHeightAt(1144, 938).height);
  const sanctumBase = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 1.1, 12), astralStoneMat);
  sanctumBase.position.set(1144, sanctumY + 0.5, 938);
  const sanctumArch = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.55, 8, 18, Math.PI), brassMat);
  sanctumArch.position.set(1144, sanctumY + 1.2, 938);
  sanctumArch.rotation.y = -0.8;
  const sanctumPrism = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), goldGlowMat);
  sanctumPrism.position.set(1144, sanctumY + 3.2, 938);
  obsGroup.add(sanctumBase, sanctumArch, sanctumPrism);

  /* ========== 6. DRIFTING STAR-CHART WRECKAGE OFF SKULL ISLAND (205, 168) ========== */
  const driftWreck = new THREE.Group();
  driftWreck.position.set(205, 0.2, 168);
  const driftPlank = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.7, 7.6), darkWoodMat);
  driftPlank.rotation.set(0.12, 0.5, 0.16);
  const driftMast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 5.2, 6), darkWoodMat);
  driftMast.position.set(0.4, 2.2, 0);
  driftMast.rotation.z = 0.28;
  const driftBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), cyanCrystalMat);
  driftBeacon.position.set(0, 2.8, 0);
  driftWreck.add(driftPlank, driftMast, driftBeacon);
  root.add(driftWreck);

  /* ========== 7. ACTIVITY SITE GLINT MARKERS ========== */
  const activityMarkers: Record<string, THREE.Mesh> = {};
  const markerGeo = new THREE.OctahedronGeometry(0.62, 0);
  for (const site of VEIL_ACTIVITY_SITES) {
    const isWaterSite = site.id === 'act_chart_tortuga_wreck' || site.id === 'act_moonwake_underwater_arch';
    const baseY = isWaterSite ? 2.4 : Math.max(1.8, getTerrainHeightAt(site.x, site.z).height + 2.4);
    const mat = new THREE.MeshBasicMaterial({
      color: site.requiredTide === 'low' ? 0x38bdf8 : site.requiredTide === 'high' ? 0x818cf8 : 0x7ef2ff,
      transparent: true,
      opacity: 0.82,
    });
    const m = new THREE.Mesh(markerGeo, mat);
    m.position.set(site.x, baseY, site.z);
    root.add(m);
    activityMarkers[site.id] = m;
  }

  /* ========== 8. FIVE VEIL CHARACTERS ========== */
  const npcs: VeilNpcEntity[] = VEIL_CHARACTER_ORDER.map((id) => {
    const cfg = VEIL_CHARACTERS[id];
    const rig = buildPirateCharacter(textures, {
      coatColor: cfg.coatColor,
      hatColor: cfg.hatColor,
      sashColor: new THREE.Color(cfg.accentHex).getHex(),
      isPlayer: false,
    });
    rig.cutlass.visible = false;
    const dockY = getDockHeightAt(cfg.x, cfg.z);
    const terrainY = getTerrainHeightAt(cfg.x, cfg.z).height;
    const baseY = dockY !== null ? dockY : Math.max(1.8, terrainY);
    rig.root.position.set(cfg.x, baseY, cfg.z);
    rig.root.rotation.y = cfg.facing;
    root.add(rig.root);
    return { id, rig, baseY, x: cfg.x, z: cfg.z };
  });

  /* ========== 9. THREE VEIL WORLD ENCOUNTERS ========== */
  const encounters = {} as Record<VeilEncounterId, VeilEncounterRig>;
  const starlessSpec = VEIL_ENCOUNTERS.starless_fleet;
  const starlessMesh = buildEncounterVessel(0x161426, 0x1e1b38, 0xa855f7);
  starlessMesh.position.set(starlessSpec.x, 0.2, starlessSpec.z);
  root.add(starlessMesh);
  encounters.starless_fleet = {
    id: 'starless_fleet',
    group: starlessMesh,
    homeX: starlessSpec.x,
    homeZ: starlessSpec.z,
    x: starlessSpec.x,
    z: starlessSpec.z,
    patrolRadius: starlessSpec.patrolRadius,
    orbitAngle: 0,
    hp: starlessSpec.maxHp,
    maxHp: starlessSpec.maxHp,
    alive: true,
    resolved: false,
    hitFlash: 0,
  };

  const guardianSpec = VEIL_ENCOUNTERS.tidal_guardian;
  const guardianMesh = buildTidalGuardianRig();
  guardianMesh.position.set(guardianSpec.x, 0.8, guardianSpec.z);
  root.add(guardianMesh);
  encounters.tidal_guardian = {
    id: 'tidal_guardian',
    group: guardianMesh,
    homeX: guardianSpec.x,
    homeZ: guardianSpec.z,
    x: guardianSpec.x,
    z: guardianSpec.z,
    patrolRadius: guardianSpec.patrolRadius,
    orbitAngle: 1.8,
    hp: guardianSpec.maxHp,
    maxHp: guardianSpec.maxHp,
    alive: true,
    resolved: false,
    hitFlash: 0,
  };

  const rivalSpec = VEIL_ENCOUNTERS.rival_expedition;
  const rivalMesh = buildEncounterVessel(0x4a1d24, 0xf1f5f9, 0xf59e0b);
  rivalMesh.position.set(rivalSpec.x, 0.2, rivalSpec.z);
  root.add(rivalMesh);
  encounters.rival_expedition = {
    id: 'rival_expedition',
    group: rivalMesh,
    homeX: rivalSpec.x,
    homeZ: rivalSpec.z,
    x: rivalSpec.x,
    z: rivalSpec.z,
    patrolRadius: rivalSpec.patrolRadius,
    orbitAngle: 3.5,
    hp: rivalSpec.maxHp,
    maxHp: rivalSpec.maxHp,
    alive: true,
    resolved: false,
    hitFlash: 0,
  };

  /* ========== 10. ZERO-ALLOCATION PER-FRAME UPDATE ========== */
  const update: VeilWorldHandles['update'] = ({
    time,
    dt,
    cameraPos,
    nightFactor,
    inVeilFactor,
    moonPhase,
    tide,
    veilState,
  }) => {
    // Keep celestial star canopy centered on the camera
    celestialDome.position.copy(cameraPos);

    // Stars & constellations are vivid at Night AND always softly legible inside The Veil of Stars
    const starVis = Math.max(nightFactor * 0.95, inVeilFactor * 0.82);
    celestialDome.visible = starVis > 0.04;
    if (celestialDome.visible) {
      starPointsMat.opacity = Math.min(0.95, starVis * 0.95);
      for (const cid of CONSTELLATION_ORDER) {
        const isTracked = veilState.trackedConstellationId === cid;
        const isDiscovered = veilState.discoveredConstellations.includes(cid);
        const baseOp = isTracked ? 0.92 : isDiscovered ? 0.44 : 0.16;
        constellationMats[cid].opacity = baseOp * starVis;
      }

      // Position 3D Moon disc by deterministic lunar azimuth & elevation
      const mVec = skyDirFromAzEl(moonPhase.azimuthDeg, moonPhase.elevationDeg, SKY_R - 40);
      moonMesh.position.copy(mVec);
      moonGlowMat.opacity = (0.28 + moonPhase.illumination * 0.72) * Math.max(nightFactor, inVeilFactor * 0.85);
    }

    // Rotate the 3 Starfall Pillars smoothly to match puzzle state
    for (let i = 0; i < 3; i++) {
      const targetRot = (veilState.starfallPuzzle.pillars[i] ?? 0) * (Math.PI / 2);
      const mesh = starfallPillarMeshes[i];
      if (mesh) {
        mesh.rotation.y += (targetRot - mesh.rotation.y) * Math.min(1, dt * 6);
      }
    }

    // Lighthouses & Beacon beams
    const starfallLit = veilState.restoredLighthouseIds.includes('act_starfall_lighthouse');
    starfallBeaconBeam.visible = starfallLit;
    if (starfallLit) {
      starfallBeaconBeam.rotation.y = time * 0.55;
    }
    const reefLit = veilState.restoredLighthouseIds.includes('act_broken_constellation_spire');
    reefBeaconBeam.visible = reefLit;
    if (reefLit) {
      reefBeaconBeam.rotation.y = -time * 0.48;
    }

    // Grand Astral Orrery rotating brass rings
    const obsSolved = veilState.observatoryMechanism.solved;
    for (let i = 0; i < 3; i++) {
      const r = observatoryRings[i];
      if (!r) continue;
      if (obsSolved) {
        r.rotation.y = time * (0.45 + i * 0.22) * (i % 2 === 0 ? 1 : -1);
        r.rotation.x = Math.PI * 0.18 * (i + 1) + Math.sin(time * 0.5 + i) * 0.25;
      } else {
        const dialAngle = (veilState.observatoryMechanism.dials[i] ?? 0) * (Math.PI / 2);
        r.rotation.y += (dialAngle - r.rotation.y) * Math.min(1, dt * 5);
        r.rotation.x = 0.35 + i * 0.42;
      }
    }
    observatorySkyBeam.visible = obsSolved || inVeilFactor > 0.15;

    // Moonwake Tidal Vault visual water gate (opens completely during Low Tide!)
    moonwakeTideGateWater.visible = !tide.lowTidePassagesOpen;
    moonwakeTideGateWater.position.y = 0.2 + tide.waterOffsetMeters * 1.4;
    moonwakeArchBeacon.position.y = 7.4 + Math.sin(time * 2.2) * 0.35;

    // Swirling currents visual rotation
    for (let i = 0; i < currentSwirlRings.length; i++) {
      currentSwirlRings[i].rotation.z = time * (0.32 - i * 0.06);
    }

    // Bob drifting wreckage & activity markers
    driftWreck.position.y = 0.15 + tide.waterOffsetMeters + Math.sin(time * 1.6) * 0.22;
    for (const site of VEIL_ACTIVITY_SITES) {
      const m = activityMarkers[site.id];
      if (!m) continue;
      const done = veilState.completedActivityIds.includes(site.id);
      m.visible = !done;
      if (!done) {
        m.rotation.y = time * 1.8;
      }
    }

    // Subtle breathing animation for Veil NPCs
    for (const npc of npcs) {
      npc.rig.root.position.y = npc.baseY + Math.sin(time * 1.9 + npc.x * 0.1) * 0.03;
    }

    // Patrol animation for the 3 Veil encounters
    for (const id of ['starless_fleet', 'tidal_guardian', 'rival_expedition'] as VeilEncounterId[]) {
      const enc = encounters[id];
      if (id === 'rival_expedition' && veilState.rivalExpeditionOutcome !== 'unresolved') {
        enc.resolved = true;
      }
      enc.group.visible = enc.alive;
      if (!enc.alive) continue;
      enc.orbitAngle += dt * (id === 'tidal_guardian' ? 0.34 : 0.18);
      const prevX = enc.x;
      const prevZ = enc.z;
      enc.x = enc.homeX + Math.cos(enc.orbitAngle) * enc.patrolRadius * 0.55;
      enc.z = enc.homeZ + Math.sin(enc.orbitAngle) * enc.patrolRadius * 0.55;
      const heading = Math.atan2(enc.x - prevX, enc.z - prevZ);
      const bobY =
        id === 'tidal_guardian'
          ? 0.7 + tide.waterOffsetMeters + Math.sin(time * 2.4) * 0.55
          : 0.15 + tide.waterOffsetMeters + Math.sin(time * 1.5 + enc.orbitAngle) * 0.22;
      enc.group.position.set(enc.x, bobY, enc.z);
      enc.group.rotation.y = heading;
    }
  };

  return {
    root,
    celestialDome,
    moonMesh,
    moonGlowMat,
    constellationLines,
    constellationMats,
    starPointsMat,
    starfallPillarMeshes,
    starfallBeaconBeam,
    reefBeaconBeam,
    observatoryRings,
    observatorySkyBeam,
    moonwakeTideGateWater,
    moonwakeArchBeacon,
    currentSwirlRings,
    activityMarkers,
    npcs,
    encounters,
    update,
  };
}

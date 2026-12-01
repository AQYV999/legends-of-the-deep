import * as THREE from 'three';
import type { FleetShipRecord, FortressState } from './fleetTypes';
import type { ProceduralTextureSet } from './textures';
import type { FactionId } from './types';

export interface FleetVesselRig {
  root: THREE.Group;
  hullMat: THREE.MeshStandardMaterial;
  sailMeshes: THREE.Mesh[];
  flagMesh: THREE.Mesh;
  fireGroup: THREE.Group;
  flagshipBeacon?: THREE.Mesh;
}

export interface CoastalFortressRig {
  root: THREE.Group;
  batteryGroups: Array<{
    id: string;
    intactGroup: THREE.Group;
    ruinGroup: THREE.Group;
    barrelMesh: THREE.Mesh;
  }>;
  ammoDepotGroup: THREE.Group;
  commandCenterGroup: THREE.Group;
  commandFireGroup: THREE.Group;
  bannerMat: THREE.MeshStandardMaterial;
  captureRingMesh: THREE.Mesh;
  watchtowerFlames: THREE.Mesh[];
  garrisonMeshes: THREE.Group[];
}

function makeSimpleHullGeometry(length: number, beam: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const halfB = beam * 0.5;
  const halfL = length * 0.5;
  shape.moveTo(0, halfL);
  shape.quadraticCurveTo(halfB * 0.96, halfL * 0.42, halfB, -halfL * 0.25);
  shape.quadraticCurveTo(halfB * 0.88, -halfL * 0.9, halfB * 0.55, -halfL);
  shape.lineTo(-halfB * 0.55, -halfL);
  shape.quadraticCurveTo(-halfB * 0.88, -halfL * 0.9, -halfB, -halfL * 0.25);
  shape.quadraticCurveTo(-halfB * 0.96, halfL * 0.42, 0, halfL);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.28,
    bevelSize: 0.24,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, depth * 0.55, 0);
  return geo;
}

/** Build distinct composite 3D fleet vessel per role and legendary warship (zero external 404s) */
export function buildFleetVesselRig(
  textures: ProceduralTextureSet,
  ship: Pick<
    FleetShipRecord,
    'role' | 'legendaryId' | 'hullColorHex' | 'sailColorHex' | 'trimColorHex' | 'isFlagship'
  >,
  isHostile = false,
): FleetVesselRig {
  const root = new THREE.Group();
  const role = ship.role;
  const leg = ship.legendaryId;

  const isHeavy = role === 'heavy_warship' || leg === 'iron_sovereign';
  const isFlag = role === 'special_flagship' || leg === 'abyssal_crown';
  const isSupply = role === 'supply_ship' || leg === 'golden_empress';
  const isScout = role === 'scout' || leg === 'tempest';
  const isFrigate = role === 'frigate' || leg === 'dread_veil';

  const length = isFlag ? 21.5 : isHeavy ? 20.5 : isFrigate ? 17.5 : isSupply ? 16.4 : isScout ? 12.2 : 14.4;
  const beam = isFlag ? 7.2 : isHeavy ? 7.4 : isSupply ? 6.8 : isFrigate ? 5.9 : isScout ? 4.4 : 5.4;
  const depth = isFlag || isHeavy ? 3.2 : isSupply ? 2.8 : isFrigate ? 2.6 : isScout ? 2.0 : 2.3;

  const hullMat = new THREE.MeshStandardMaterial({
    color: ship.hullColorHex,
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.06,
    roughness: isHeavy ? 0.52 : 0.72,
    metalness: leg === 'iron_sovereign' ? 0.48 : isFlag ? 0.26 : 0.12,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: ship.trimColorHex,
    roughness: 0.3,
    metalness: 0.78,
    emissive: leg === 'dread_veil' || leg === 'abyssal_crown' ? ship.trimColorHex : 0x000000,
    emissiveIntensity: leg === 'dread_veil' || leg === 'abyssal_crown' ? 0.65 : 0,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x72563c,
    roughness: 0.86,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x262b33,
    roughness: 0.34,
    metalness: 0.86,
  });

  // 1. Primary Silhouette: Hull + Deck + Gunwale Trim
  const hull = new THREE.Mesh(makeSimpleHullGeometry(length, beam, depth), hullMat);
  hull.position.y = 0.35;
  root.add(hull);

  const deck = new THREE.Mesh(makeSimpleHullGeometry(length * 0.86, beam * 0.84, 0.2), deckMat);
  deck.position.y = depth * 0.65;
  root.add(deck);

  const trimBand = new THREE.Mesh(new THREE.BoxGeometry(beam + 0.16, 0.38, length * 0.72), trimMat);
  trimBand.position.set(0, depth * 0.6, -0.2);
  root.add(trimBand);

  // 2. Role-Specific Superstructure & Silhouette Differentiators
  const sternHeight = isFlag ? 2.5 : isHeavy ? 2.2 : isSupply ? 1.5 : isScout ? 0.8 : 1.3;
  const stern = new THREE.Mesh(new THREE.BoxGeometry(beam * 0.82, sternHeight, length * 0.26), hullMat);
  stern.position.set(0, depth * 0.68 + sternHeight * 0.5, -length * 0.33);
  root.add(stern);

  // Bowsprit
  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, length * 0.36, 6), hullMat);
  bowsprit.rotation.x = Math.PI * 0.38;
  bowsprit.position.set(0, depth * 0.72 + 0.9, length * 0.55);
  root.add(bowsprit);

  if (isSupply) {
    // Distinct Supply Tender silhouette: stacked cargo crates + deck barrels + timber loading boom!
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x9c7244, roughness: 0.85 });
    for (const [cx, cz, s] of [
      [-1.1, 0.8, 1.3],
      [1.1, 0.6, 1.2],
      [0, -0.8, 1.4],
      [-0.8, 2.5, 1.0],
    ]) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.85, s), crateMat);
      crate.position.set(cx, depth * 0.74 + s * 0.42, cz);
      root.add(crate);
    }
    const craneBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 5.4, 6), trimMat);
    craneBoom.rotation.z = -0.65;
    craneBoom.position.set(1.4, depth * 0.75 + 2.8, 0.4);
    root.add(craneBoom);
  }

  if (isHeavy) {
    // Heavy Warship armor plating strakes & iron ramming prow
    const prowRam = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.6, 6), ironMat);
    prowRam.rotation.x = Math.PI / 2;
    prowRam.position.set(0, 1.35, length * 0.55);
    root.add(prowRam);
    for (const side of [-1, 1]) {
      const armorPlate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.15, length * 0.66), ironMat);
      armorPlate.position.set(side * (beam * 0.5 + 0.08), depth * 0.52, 0);
      root.add(armorPlate);
    }
  }

  if (leg === 'abyssal_crown') {
    // First Dynasty luminous stormglass crystal prow spire
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.6,
      roughness: 0.16,
      metalness: 0.45,
    });
    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), crystalMat);
    spire.scale.set(0.65, 1.1, 1.85);
    spire.position.set(0, depth * 0.72 + 0.6, length * 0.54);
    root.add(spire);
  }

  // Broadside cannon barrels proportional to role firepower
  const gunPairs = isHeavy || isFlag ? 3 : isFrigate ? 2 : isSupply ? 1 : isScout ? 1 : 2;
  for (let i = 0; i < gunPairs; i++) {
    const gz = gunPairs === 1 ? 0.5 : -length * 0.16 + (i / (gunPairs - 1)) * (length * 0.34);
    for (const side of [-1, 1]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 1.45, 6), ironMat);
      barrel.rotation.z = side * (Math.PI / 2);
      barrel.position.set(side * (beam * 0.52), depth * 0.68, gz);
      root.add(barrel);
    }
  }

  // 3. Masts, Sails & Faction Pennant
  const sailMat = new THREE.MeshStandardMaterial({
    color: ship.sailColorHex,
    roughness: 0.84,
    transparent: leg === 'dread_veil',
    opacity: leg === 'dread_veil' ? 0.82 : 1.0,
    side: THREE.DoubleSide,
  });
  const sailMeshes: THREE.Mesh[] = [];
  const mastSpecs: Array<[number, number, number, number]> =
    isHeavy || isFlag
      ? [
          [length * 0.24, 13.6, 7.2, 5.8],
          [-0.4, 16.0, 8.8, 6.8],
          [-length * 0.26, 12.2, 6.0, 4.9],
        ]
      : isScout
        ? [[0.4, 11.4, 6.2, 5.4]]
        : [
            [length * 0.16, 13.4, 7.4, 5.8],
            [-length * 0.2, 11.2, 5.8, 4.8],
          ];

  for (const [mz, mh, sw, sh] of mastSpecs) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, mh, 7), hullMat);
    mast.position.set(0, mh * 0.5 + 0.9, mz);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), sailMat);
    sail.position.set(0, mh * 0.56 + 1.0, mz + 0.38);
    root.add(mast, sail);
    sailMeshes.push(sail);
  }

  // Distinct Allied (Emerald/Gold) vs Hostile (Crimson) Naval Pennant
  const flagColor = isHostile ? 0xdc2626 : ship.isFlagship ? 0xfbbf24 : 0x22c55e;
  const flagMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(ship.isFlagship || isFlag ? 3.8 : 2.8, 1.15),
    new THREE.MeshStandardMaterial({
      color: flagColor,
      emissive: flagColor,
      emissiveIntensity: 0.32,
      side: THREE.DoubleSide,
    }),
  );
  const topMastY = mastSpecs[0][1] + 1.1;
  flagMesh.position.set(1.6, topMastY, mastSpecs[0][0]);
  root.add(flagMesh);

  let flagshipBeacon: THREE.Mesh | undefined;
  if (ship.isFlagship || isFlag || leg === 'golden_empress') {
    const beaconMat = new THREE.MeshStandardMaterial({
      color: isHostile ? 0xff5a36 : 0xffd166,
      emissive: isHostile ? 0xff3b14 : 0xffb703,
      emissiveIntensity: 2.0,
      roughness: 0.25,
    });
    flagshipBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), beaconMat);
    flagshipBeacon.position.set(0, depth * 0.68 + sternHeight + 0.85, -length * 0.44);
    root.add(flagshipBeacon);
  }

  // Battle Damage Fire Group (toggled dynamically when HP < 45%)
  const fireGroup = new THREE.Group();
  const fireMat = new THREE.MeshStandardMaterial({
    color: 0xff6b1a,
    emissive: 0xff3d00,
    emissiveIntensity: 2.2,
    roughness: 0.3,
  });
  for (const [fx, fz] of [
    [-1.0, 1.2],
    [1.1, -1.0],
    [0, 2.4],
  ]) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.9, 5), fireMat);
    flame.position.set(fx, depth * 0.72 + 1.0, fz);
    fireGroup.add(flame);
  }
  fireGroup.visible = false;
  root.add(fireGroup);

  return { root, hullMat, sailMeshes, flagMesh, fireGroup, flagshipBeacon };
}

function getFactionBannerColor(faction: FactionId): number {
  switch (faction) {
    case 'free_sailors':
      return 0x22c55e;
    case 'royal_navy':
      return 0x2563eb;
    case 'golden_trade':
      return 0xfbbf24;
    case 'abyssal_order':
      return 0x9333ea;
  }
}

/** Build a composite, destructible 3D Coastal Sea Fortress with ramparts, towers, batteries, gate, ammo depot, wharf, command keep & landing jetty */
export function buildCoastalFortressRig(
  textures: ProceduralTextureSet,
  fort: FortressState,
): CoastalFortressRig {
  const root = new THREE.Group();
  root.position.set(fort.x, 0, fort.z);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: fort.id === 'fort_ashen_bastion' ? 0x3b3536 : 0x6f685c,
    roughness: 0.9,
    metalness: 0.08,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x3c3731,
    roughness: 0.92,
  });
  const sandMat = new THREE.MeshStandardMaterial({
    color: fort.id === 'fort_ashen_bastion' ? 0x574c45 : 0xcfb78c,
    roughness: 0.95,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5d3f25,
    map: textures.woodAlbedo,
    roughness: 0.82,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x8a6d3b,
    roughness: 0.34,
    metalness: 0.82,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: fort.id === 'fort_crown_redoubt' ? 0x3d2252 : 0x6b221e,
    roughness: 0.72,
  });
  const fireMat = new THREE.MeshStandardMaterial({
    color: 0xff7b29,
    emissive: 0xff3d00,
    emissiveIntensity: 2.3,
    roughness: 0.3,
  });
  const bannerMat = new THREE.MeshStandardMaterial({
    color: getFactionBannerColor(fort.controllingFaction),
    emissive: getFactionBannerColor(fort.controllingFaction),
    emissiveIntensity: 0.35,
    side: THREE.DoubleSide,
  });

  // 1. Solid Sea-Rock Island Foundation + Sloped Landing Beach (grounded below sea level so zero floating!)
  const rockBase = new THREE.Mesh(new THREE.CylinderGeometry(24, 30, 7.5, 10), darkStoneMat);
  rockBase.position.y = 0.6;
  root.add(rockBase);

  const paradeGround = new THREE.Mesh(new THREE.CylinderGeometry(22.5, 24, 1.1, 10), sandMat);
  paradeGround.position.y = 4.4;
  root.add(paradeGround);

  // Landing Beach Jetty extending toward (fort.landingX, fort.landingZ)
  const relLandX = fort.landingX - fort.x;
  const relLandZ = fort.landingZ - fort.z;
  const landAngle = Math.atan2(relLandX, relLandZ);
  const jettyGroup = new THREE.Group();
  jettyGroup.rotation.y = landAngle;
  const jettyDeck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.7, 18), woodMat);
  jettyDeck.position.set(0, 1.9, 25);
  const jettyRamp = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.65, 9), woodMat);
  jettyRamp.rotation.x = -0.32;
  jettyRamp.position.set(0, 3.2, 16);
  jettyGroup.add(jettyDeck, jettyRamp);
  root.add(jettyGroup);

  // Repair Wharf pier on opposite flank
  const repairWharf = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.7, 11), woodMat);
  repairWharf.position.set(-22, 1.85, 12);
  root.add(repairWharf);

  // 2. Defensive Stone Rampart Walls & Harbor Sea Gate
  const wallAngles = [0, 1, 2, 3, 4, 5, 6, 7];
  for (const idx of wallAngles) {
    const a = (idx / 8) * Math.PI * 2;
    const wx = Math.sin(a) * 19.5;
    const wz = Math.cos(a) * 19.5;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(13.8, 5.2, 2.4), stoneMat);
    wall.position.set(wx, 7.2, wz);
    wall.rotation.y = a;
    root.add(wall);
  }

  // Harbor Gate archway pillars
  for (const gx of [-3.4, 3.4]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 8.6, 2.8), stoneMat);
    pillar.position.set(gx, 8.6, -19.5);
    root.add(pillar);
  }
  const gateLintel = new THREE.Mesh(new THREE.BoxGeometry(9.2, 2.0, 3.0), darkStoneMat);
  gateLintel.position.set(0, 12.6, -19.5);
  root.add(gateLintel);

  // 3. Two Elevated Watchtowers with Glowing Detection Braziers
  const watchtowerFlames: THREE.Mesh[] = [];
  for (const [tx, tz] of [
    [-14, -14],
    [14, 14],
  ]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.3, 14.5, 8), stoneMat);
    tower.position.set(tx, 11.4, tz);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 3.2, 8), roofMat);
    roof.position.set(tx, 20.1, tz);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), fireMat);
    flame.position.set(tx, 18.0, tz);
    root.add(tower, roof, flame);
    watchtowerFlames.push(flame);
  }

  // 4. Three Destructible Coastal Cannon Batteries
  const batteryGroups: CoastalFortressRig['batteryGroups'] = [];
  for (const bat of fort.batteries) {
    const intactGroup = new THREE.Group();
    intactGroup.position.set(bat.offsetX, 9.8, bat.offsetZ);

    const platform = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 1.4, 8), darkStoneMat);
    const carriage = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.2, 2.8), woodMat);
    carriage.position.y = 1.1;
    const barrelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 4.2, 8), bronzeMat);
    barrelMesh.rotation.x = Math.PI / 2;
    barrelMesh.position.set(0, 1.7, 1.2);
    intactGroup.rotation.y = Math.atan2(bat.offsetX, bat.offsetZ);
    intactGroup.add(platform, carriage, barrelMesh);

    const ruinGroup = new THREE.Group();
    ruinGroup.position.set(bat.offsetX, 9.6, bat.offsetZ);
    const rubble = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 0), darkStoneMat);
    rubble.scale.set(1.2, 0.55, 1.2);
    const smokeFlame = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.2, 6), fireMat);
    smokeFlame.position.y = 1.7;
    ruinGroup.add(rubble, smokeFlame);
    ruinGroup.visible = bat.destroyed;
    intactGroup.visible = !bat.destroyed;

    root.add(intactGroup, ruinGroup);
    batteryGroups.push({ id: bat.id, intactGroup, ruinGroup, barrelMesh });
  }

  // 5. Explosive Ammunition Storage Depot (crimson-banded powder kegs under timber shelter)
  const ammoDepotGroup = new THREE.Group();
  ammoDepotGroup.position.set(-9, 5.2, 8);
  const kegMat = new THREE.MeshStandardMaterial({ color: 0x9f231b, roughness: 0.65 });
  for (const [kx, kz] of [
    [-1.0, -0.7],
    [1.0, -0.7],
    [0, 0.9],
  ]) {
    const keg = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.5, 8), kegMat);
    keg.position.set(kx, 0.75, kz);
    ammoDepotGroup.add(keg);
  }
  const shelterRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 3.8), woodMat);
  shelterRoof.position.y = 2.6;
  ammoDepotGroup.add(shelterRoof);
  ammoDepotGroup.visible = fort.ammoDepotIntact;
  root.add(ammoDepotGroup);

  // 6. Central Fortress Command Center Keep + Faction Banner + Battle Smoke
  const commandCenterGroup = new THREE.Group();
  commandCenterGroup.position.set(0, 5.0, 0);
  const keepBody = new THREE.Mesh(new THREE.BoxGeometry(10.5, 9.5, 10.5), stoneMat);
  keepBody.position.y = 4.75;
  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 4.4, 4), roofMat);
  keepRoof.rotation.y = Math.PI / 4;
  keepRoof.position.y = 11.7;
  const flagpole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 9.0, 6), bronzeMat);
  flagpole.position.set(0, 17.5, 0);
  const bannerMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.4), bannerMat);
  bannerMesh.position.set(2.8, 20.6, 0);
  commandCenterGroup.add(keepBody, keepRoof, flagpole, bannerMesh);
  root.add(commandCenterGroup);

  const commandFireGroup = new THREE.Group();
  commandFireGroup.position.set(0, 14.5, 0);
  for (const [fx, fz] of [
    [-2.2, 1.4],
    [2.0, -1.6],
    [0, 0],
  ]) {
    const fl = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4.2, 6), fireMat);
    fl.position.set(fx, 1.5, fz);
    commandFireGroup.add(fl);
  }
  commandFireGroup.visible = false;
  root.add(commandFireGroup);

  // Glowing Capture Zone Ring near the Landing Assault Courtyard (visible when landing is open!)
  const captureRingMesh = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 5.4, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  captureRingMesh.rotation.x = -Math.PI / 2;
  captureRingMesh.position.set(relLandX * 0.48, 5.15, relLandZ * 0.48);
  captureRingMesh.visible = false;
  root.add(captureRingMesh);

  // 7. Garrison Defender Silhouettes (3 defenders visible until cleared during landing assault)
  const garrisonMeshes: THREE.Group[] = [];
  const guardCoatMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.75 });
  const guardHatMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.7 });
  const guardPositions: Array<[number, number]> = [
    [relLandX * 0.42 - 3.0, relLandZ * 0.42],
    [relLandX * 0.42 + 3.0, relLandZ * 0.42],
    [relLandX * 0.32, relLandZ * 0.32],
  ];
  for (const [gx, gz] of guardPositions) {
    const g = new THREE.Group();
    g.position.set(gx, 5.0, gz);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 1.2, 7), guardCoatMat);
    torso.position.y = 0.8;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), sandMat);
    head.position.y = 1.65;
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.16, 6), guardHatMat);
    hat.position.y = 1.9;
    g.add(torso, head, hat);
    root.add(g);
    garrisonMeshes.push(g);
  }

  return {
    root,
    batteryGroups,
    ammoDepotGroup,
    commandCenterGroup,
    commandFireGroup,
    bannerMat,
    captureRingMesh,
    watchtowerFlames,
    garrisonMeshes,
  };
}

/** Lightweight zero-allocation visual sync for Coastal Fortresses */
export function syncCoastalFortressRig(
  rig: CoastalFortressRig,
  fort: FortressState,
  landingOpen: boolean,
  elapsed: number,
): void {
  const targetColor = getFactionBannerColor(fort.controllingFaction);
  if (rig.bannerMat.color.getHex() !== targetColor) {
    rig.bannerMat.color.setHex(targetColor);
    rig.bannerMat.emissive.setHex(targetColor);
  }

  for (let i = 0; i < fort.batteries.length; i++) {
    const b = fort.batteries[i];
    const bg = rig.batteryGroups[i];
    if (!bg) continue;
    bg.intactGroup.visible = !b.destroyed;
    bg.ruinGroup.visible = b.destroyed;
  }

  rig.ammoDepotGroup.visible = fort.ammoDepotIntact;
  rig.commandFireGroup.visible =
    !fort.captured && fort.commandCenterHp < fort.commandCenterMaxHp * 0.65;
  rig.captureRingMesh.visible = landingOpen && !fort.captured;
  if (rig.captureRingMesh.visible) {
    const s = 1 + Math.sin(elapsed * 3.4) * 0.08;
    rig.captureRingMesh.scale.set(s, s, 1);
  }

  for (let i = 0; i < rig.watchtowerFlames.length; i++) {
    const fl = rig.watchtowerFlames[i];
    fl.visible = i < fort.watchtowersAlive;
    if (fl.visible) {
      fl.rotation.y = elapsed * 2.2 + i;
    }
  }

  for (let i = 0; i < rig.garrisonMeshes.length; i++) {
    rig.garrisonMeshes[i].visible = !fort.captured && i < fort.garrisonRemaining;
  }
}

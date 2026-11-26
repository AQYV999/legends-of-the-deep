import * as THREE from 'three';
import { SHIP_UPGRADES, TREASURE_CATALOG } from './constants';
import type { ProceduralTextureSet } from './textures';
import type { ShipUpgradesState, TreasureTier } from './types';

export interface PirateCharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  cutlass: THREE.Group;
  pistol: THREE.Group;
  lanternGroup: THREE.Group;
  lanternLight: THREE.PointLight | null;
  lanternBulbMat: THREE.MeshStandardMaterial;
}

export interface PlayerShipRig {
  root: THREE.Group;
  hullMesh: THREE.Mesh;
  hullTrimMat: THREE.MeshStandardMaterial;
  sailPivot: THREE.Group;
  sailMesh: THREE.Mesh;
  sailMat: THREE.MeshStandardMaterial;
  flagMesh: THREE.Mesh;
  flagMat: THREE.MeshStandardMaterial;
  helmWheel: THREE.Group;
  portCannons: THREE.Group[];
  starboardCannons: THREE.Group[];
  cannonBarrelsMat: THREE.MeshStandardMaterial;
  anchorMesh: THREE.Group;
  leakMeshes: THREE.Group[];
  bilgeWaterMesh: THREE.Mesh;
  wakeParticlesAnchor: THREE.Object3D;
}

export interface EnemyShipRig {
  root: THREE.Group;
  hullMat: THREE.MeshStandardMaterial;
  sailMesh: THREE.Mesh;
  flagMesh: THREE.Mesh;
}

export interface SkeletonRig {
  root: THREE.Group;
  body: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  boneMat: THREE.MeshStandardMaterial;
  telegraphRing: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  hpBarGroup: THREE.Group;
}

export interface SerpentRig {
  root: THREE.Group;
  segments: THREE.Group[];
  jaw: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
}

export interface ChestRig {
  root: THREE.Group;
  lidPivot: THREE.Group;
  glowMesh: THREE.Mesh;
}

export function createContactShadowDisc(
  textures: ProceduralTextureSet,
  radius: number,
  opacity = 0.44,
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 18), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.03;
  return mesh;
}

/** Composite 12+ part stylized pirate character (player or NPC), bottom-center pivoted */
export function buildPirateCharacter(
  textures: ProceduralTextureSet,
  options: {
    coatColor: number;
    hatColor: number;
    sashColor?: number;
    isPlayer?: boolean;
  },
): PirateCharacterRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const coatMat = new THREE.MeshStandardMaterial({
    color: options.coatColor,
    roughness: 0.78,
    metalness: 0.06,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xe6dbc4,
    roughness: 0.85,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x3a2315,
    roughness: 0.62,
    metalness: 0.12,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a845,
    roughness: 0.28,
    metalness: 0.82,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd8a07c,
    roughness: 0.72,
  });
  const hatMat = new THREE.MeshStandardMaterial({
    color: options.hatColor,
    roughness: 0.74,
  });
  const sashMat = new THREE.MeshStandardMaterial({
    color: options.sashColor ?? 0x9f2822,
    roughness: 0.8,
  });

  // Ground contact shadow
  root.add(createContactShadowDisc(textures, 0.75, 0.42));

  // Legs (pivoted at hip y = 0.82)
  const makeLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.82, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.46, 8), leatherMat);
    thigh.position.y = -0.23;
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.4, 8), hatMat);
    boot.position.y = -0.62;
    const bootCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.14, 0.1, 8), leatherMat);
    bootCuff.position.y = -0.44;
    leg.add(thigh, boot, bootCuff);
    leg.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) c.castShadow = true;
    });
    return leg;
  };
  const leftLeg = makeLeg(-0.18);
  const rightLeg = makeLeg(0.18);
  bodyGroup.add(leftLeg, rightLeg);

  // Torso + Coat Tails + Sash + Belt Buckle
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.76, 10), coatMat);
  torso.position.y = 1.22;
  torso.castShadow = true;
  const chestShirt = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.46, 0.38), shirtMat);
  chestShirt.position.set(0, 1.28, 0.14);
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.33, 0.16, 10), sashMat);
  sash.position.y = 0.92;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.08), brassMat);
  buckle.position.set(0, 0.92, 0.32);
  const coatTail = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.36, 10, 1, true), coatMat);
  coatTail.position.y = 0.72;
  bodyGroup.add(torso, chestShirt, sash, buckle, coatTail);

  // Head + Beard + Bandana + Stylized Tricorn Hat
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), skinMat);
  head.position.y = 1.82;
  head.castShadow = true;
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.24, 8), leatherMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, 1.66, 0.14);
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.2, 8), hatMat);
  hatCrown.position.y = 2.04;
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.42, 0.06, 3), hatMat);
  hatBrim.position.y = 1.97;
  hatBrim.rotation.y = Math.PI;
  const hatTrim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 6, 14), brassMat);
  hatTrim.rotation.x = Math.PI / 2;
  hatTrim.position.y = 2.0;
  bodyGroup.add(head, beard, hatCrown, hatBrim, hatTrim);

  // Arms
  const makeArm = (x: number) => {
    const arm = new THREE.Group();
    arm.position.set(x, 1.5, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.54, 8), coatMat);
    sleeve.position.y = -0.25;
    sleeve.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.12, 8), shirtMat);
    cuff.position.y = -0.48;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), skinMat);
    hand.position.y = -0.56;
    arm.add(sleeve, cuff, hand);
    return arm;
  };
  const leftArm = makeArm(-0.37);
  const rightArm = makeArm(0.37);
  bodyGroup.add(leftArm, rightArm);

  // Cutlass (in right hand)
  const cutlass = new THREE.Group();
  cutlass.position.set(0, -0.56, 0.12);
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd5dfe8,
    roughness: 0.22,
    metalness: 0.9,
  });
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.2, 6), leatherMat);
  grip.rotation.x = Math.PI / 2;
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 12, Math.PI), brassMat);
  guard.rotation.y = Math.PI / 2;
  guard.position.z = 0.09;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.095, 0.92), steelMat);
  blade.position.set(0, 0.02, 0.56);
  const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4), steelMat);
  bladeTip.rotation.x = Math.PI / 2;
  bladeTip.position.set(0, 0.02, 1.1);
  cutlass.add(grip, guard, blade, bladeTip);
  rightArm.add(cutlass);

  // Flintlock Pistol (in right hand, toggled when equipped)
  const pistol = new THREE.Group();
  pistol.position.set(0, -0.54, 0.14);
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.24), leatherMat);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.44, 8), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.06, 0.22);
  const muzzleRing = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.05, 8), brassMat);
  muzzleRing.rotation.x = Math.PI / 2;
  muzzleRing.position.set(0, 0.06, 0.42);
  pistol.add(stock, barrel, muzzleRing);
  pistol.visible = false;
  rightArm.add(pistol);

  // Brass Lantern (in left hand)
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(0, -0.62, 0.12);
  const lanternTop = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.1, 6), brassMat);
  lanternTop.position.y = 0.12;
  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.06, 6), brassMat);
  lanternBase.position.y = -0.1;
  const lanternBulbMat = new THREE.MeshStandardMaterial({
    color: 0xffd780,
    emissive: 0xffa733,
    emissiveIntensity: 0,
    roughness: 0.25,
  });
  const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 6), lanternBulbMat);
  lanternGroup.add(lanternTop, lanternBase, lanternGlass);
  let lanternLight: THREE.PointLight | null = null;
  if (options.isPlayer) {
    lanternLight = new THREE.PointLight(0xffb44c, 0, 16, 1.8);
    lanternLight.position.set(0, 0, 0.1);
    lanternGroup.add(lanternLight);
  }
  lanternGroup.visible = false;
  leftArm.add(lanternGroup);

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    cutlass,
    pistol,
    lanternGroup,
    lanternLight,
    lanternBulbMat,
  };
}

/** Build a curved stylized ship hull using ExtrudeGeometry */
function createShipHullGeometry(length: number, width: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hw = width * 0.5;
  const hl = length * 0.5;
  shape.moveTo(0, hl + 1.8); // pointed bow
  shape.quadraticCurveTo(hw * 1.05, hl * 0.45, hw, -hl * 0.45);
  shape.quadraticCurveTo(hw * 0.92, -hl, hw * 0.72, -hl);
  shape.lineTo(-hw * 0.72, -hl);
  shape.quadraticCurveTo(-hw * 0.92, -hl, -hw, -hl * 0.45);
  shape.quadraticCurveTo(-hw * 1.05, hl * 0.45, 0, hl + 1.8);

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.35,
    bevelSize: 0.28,
    bevelSegments: 2,
  });
  // Rotate so shape X stays X, shape Y becomes +Z (bow forward), extrude depth goes -Y..+Y
  extrude.rotateX(Math.PI / 2);
  extrude.translate(0, depth * 0.5, 0);
  extrude.computeVertexNormals();
  return extrude;
}

/** Composite 20+ part player ship "THE SEAFARER" with moving helm, billowing sails, cannons & leak meshes */
export function buildPlayerShip(
  textures: ProceduralTextureSet,
  upgrades: ShipUpgradesState,
): PlayerShipRig {
  const root = new THREE.Group();

  const hullCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.hull);
  const cannonCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.cannons);
  const flagCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.flag);

  const hullMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hullCfg?.colorHex ?? '#6c472a'),
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.08,
    roughness: 0.76,
    metalness: 0.06,
  });

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xdcc39e,
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.04,
    roughness: 0.84,
  });

  const hullTrimMat = new THREE.MeshStandardMaterial({
    color: upgrades.hull === 'hull_gilded' ? 0xe0b243 : 0x3b2416,
    roughness: upgrades.hull === 'hull_gilded' ? 0.28 : 0.65,
    metalness: upgrades.hull === 'hull_gilded' ? 0.85 : 0.15,
  });

  const cannonBarrelsMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cannonCfg?.colorHex ?? '#34383d'),
    roughness: 0.3,
    metalness: 0.84,
  });

  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0x9b8259,
    roughness: 0.92,
  });

  // 1. Primary sculpted hull
  const hullGeo = createShipHullGeometry(13.6, 5.4, 2.2);
  const hullMesh = new THREE.Mesh(hullGeo, hullMat);
  hullMesh.position.y = 0.2;
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  root.add(hullMesh);

  // 2. Deck surface (slightly inset on top of hull)
  const deckGeo = createShipHullGeometry(12.2, 4.75, 0.18);
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.y = 1.48;
  deckMesh.receiveShadow = true;
  root.add(deckMesh);

  // 3. Raised stern quarterdeck + gunwale rails
  const sternDeck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.85, 3.6), hullMat);
  sternDeck.position.set(0, 1.92, -4.6);
  sternDeck.castShadow = true;
  sternDeck.receiveShadow = true;
  root.add(sternDeck);

  const railGeo = new THREE.BoxGeometry(0.22, 0.62, 9.6);
  const leftRail = new THREE.Mesh(railGeo, hullTrimMat);
  leftRail.position.set(-2.55, 1.82, 0.2);
  const rightRail = new THREE.Mesh(railGeo, hullTrimMat);
  rightRail.position.set(2.55, 1.82, 0.2);
  const sternRail = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.56, 0.24), hullTrimMat);
  sternRail.position.set(0, 2.55, -6.3);
  root.add(leftRail, rightRail, sternRail);

  // Stern lantern glowing warm amber
  const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), hullTrimMat);
  lanternPost.position.set(0, 2.95, -6.42);
  const sternLamp = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffe49e,
      emissive: 0xff9b28,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    }),
  );
  sternLamp.position.set(0, 3.45, -6.48);
  root.add(lanternPost, sternLamp);

  // 4. Bowsprit spar extending forward
  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, 5.2, 8), hullTrimMat);
  bowsprit.rotation.x = Math.PI / 2 - 0.28;
  bowsprit.position.set(0, 2.55, 8.2);
  bowsprit.castShadow = true;
  root.add(bowsprit);

  // 5. Main Mast, Yardarm & Crow's Nest
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 12.2, 10), hullTrimMat);
  mast.position.set(0, 7.2, 0.4);
  mast.castShadow = true;
  const crowsNest = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.65, 0.85, 10), hullMat);
  crowsNest.position.set(0, 10.6, 0.4);
  const yardarm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 8.2, 8), hullTrimMat);
  yardarm.rotation.z = Math.PI / 2;
  yardarm.position.set(0, 9.2, 0.68);
  root.add(mast, crowsNest, yardarm);

  // Rigging ropes from mast to gunwales
  const makeRope = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) => {
    const start = new THREE.Vector3(x1, y1, z1);
    const end = new THREE.Vector3(x2, y2, z2);
    const len = start.distanceTo(end);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 4), ropeMat);
    mesh.position.copy(start).lerp(end, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
    return mesh;
  };
  root.add(
    makeRope(0, 10.5, 0.4, -2.5, 1.9, -0.8),
    makeRope(0, 10.5, 0.4, 2.5, 1.9, -0.8),
    makeRope(0, 10.5, 0.4, 0, 3.2, 9.6),
    makeRope(0, 10.5, 0.4, 0, 2.5, -6.2),
  );

  // 6. Billowing Canvas Sail (scales smoothly vertically with sailDeployment)
  const sailPivot = new THREE.Group();
  sailPivot.position.set(0, 9.15, 0.72);
  const sailGeo = new THREE.PlaneGeometry(7.2, 5.8, 10, 8);
  // Pre-curve sail outward in +Z so it looks wind-filled
  const posAttr = sailGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const u = posAttr.getX(i) / 3.6;
    const v = posAttr.getY(i) / 2.9;
    const bulge = (1 - u * u * 0.45) * (1 - v * v * 0.65) * 1.15;
    posAttr.setZ(i, bulge);
  }
  sailGeo.computeVertexNormals();
  const sailMat = new THREE.MeshStandardMaterial({
    map: textures.sailTextures[upgrades.sails] ?? textures.sailTextures.sails_basic,
    color: 0xffffff,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const sailMesh = new THREE.Mesh(sailGeo, sailMat);
  sailMesh.position.set(0, -2.9, 0);
  sailMesh.castShadow = true;
  sailPivot.add(sailMesh);
  root.add(sailPivot);

  // 7. Animated Masthead Pennant Flag
  const flagGeo = new THREE.PlaneGeometry(2.6, 0.95, 8, 2);
  flagGeo.translate(1.3, 0, 0);
  const flagMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(flagCfg?.colorHex ?? '#d9a441'),
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(0, 12.9, 0.4);
  root.add(flagMesh);

  // 8. Captain's Helm Wheel on Quarterdeck
  const helmStand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.42), hullTrimMat);
  helmStand.position.set(0, 2.82, -3.55);
  root.add(helmStand);

  const helmWheel = new THREE.Group();
  helmWheel.position.set(0, 3.22, -3.28);
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 8, 18), hullMat);
  helmWheel.add(wheelRim);
  for (let s = 0; s < 8; s++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.48, 6), hullTrimMat);
    spoke.rotation.z = (s * Math.PI) / 4;
    helmWheel.add(spoke);
  }
  root.add(helmWheel);

  // 9. Four Deck Cannons (2 Port + 2 Starboard)
  const makeCannon = (side: 'port' | 'starboard', zOffset: number) => {
    const group = new THREE.Group();
    const xPos = side === 'port' ? 2.15 : -2.15;
    group.position.set(xPos, 1.85, zOffset);
    group.rotation.y = side === 'port' ? Math.PI / 2 : -Math.PI / 2;

    const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.92), hullTrimMat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 1.48, 10), cannonBarrelsMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.34, 0.3);
    barrel.castShadow = true;
    const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.04, 6, 12), cannonBarrelsMat);
    muzzle.position.set(0, 0.34, 1.02);
    group.add(carriage, barrel, muzzle);
    return group;
  };
  const portCannons = [makeCannon('port', 2.0), makeCannon('port', -0.9)];
  const starboardCannons = [makeCannon('starboard', 2.0), makeCannon('starboard', -0.9)];
  root.add(...portCannons, ...starboardCannons);

  // 10. Anchor Winch & Hanging Iron Anchor
  const anchorMesh = new THREE.Group();
  anchorMesh.position.set(0, 1.85, 4.7);
  const capstan = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.72, 10), hullTrimMat);
  const capstanBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), hullMat);
  capstanBar.rotation.z = Math.PI / 2;
  capstanBar.position.y = 0.25;
  anchorMesh.add(capstan, capstanBar);
  root.add(anchorMesh);

  // Cargo Barrels & Supply Crates on deck
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x5c3c22, roughness: 0.8 });
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.75, 10), barrelMat);
  b1.position.set(-1.55, 1.95, 3.6);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.75), hullMat);
  b2.position.set(1.55, 1.9, 3.7);
  root.add(b1, b2);

  // 11. Hull Leak Breaches (visible splintered holes + water jet when damaged)
  const leakCoords = [
    [-2.1, 1.65, 1.8],
    [2.1, 1.65, -1.4],
    [-2.0, 1.65, -2.5],
  ];
  const leakMat = new THREE.MeshStandardMaterial({ color: 0x160e09, roughness: 0.95 });
  const sprayMat = new THREE.MeshStandardMaterial({
    color: 0x7de0ff,
    emissive: 0x2b9bc4,
    emissiveIntensity: 0.6,
    transparent: true,
    opacity: 0.78,
  });
  const leakMeshes: THREE.Group[] = leakCoords.map(([lx, ly, lz]) => {
    const g = new THREE.Group();
    g.position.set(lx, ly, lz);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.35, 0.16, 8), leakMat);
    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.95, 8), sprayMat);
    jet.position.y = 0.5;
    g.add(hole, jet);
    g.visible = false;
    root.add(g);
    return g;
  });

  // 12. Rising Bilge Water Plane on Deck
  const bilgeWaterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 9.5),
    new THREE.MeshStandardMaterial({
      color: 0x155d78,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.68,
    }),
  );
  bilgeWaterMesh.rotation.x = -Math.PI / 2;
  bilgeWaterMesh.position.set(0, 1.54, 0.4);
  bilgeWaterMesh.visible = false;
  root.add(bilgeWaterMesh);

  const wakeParticlesAnchor = new THREE.Object3D();
  wakeParticlesAnchor.position.set(0, 0.25, -6.5);
  root.add(wakeParticlesAnchor);

  return {
    root,
    hullMesh,
    hullTrimMat,
    sailPivot,
    sailMesh,
    sailMat,
    flagMesh,
    flagMat,
    helmWheel,
    portCannons,
    starboardCannons,
    cannonBarrelsMat,
    anchorMesh,
    leakMeshes,
    bilgeWaterMesh,
    wakeParticlesAnchor,
  };
}

/** Update existing player ship visuals immediately when an upgrade is equipped */
export function applyUpgradesToShipRig(
  rig: PlayerShipRig,
  textures: ProceduralTextureSet,
  upgrades: ShipUpgradesState,
): void {
  const hullCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.hull);
  const cannonCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.cannons);
  const flagCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.flag);

  const hullMat = rig.hullMesh.material as THREE.MeshStandardMaterial;
  hullMat.color.set(hullCfg?.colorHex ?? '#6c472a');
  rig.hullTrimMat.color.set(upgrades.hull === 'hull_gilded' ? '#e0b243' : '#3b2416');
  rig.hullTrimMat.metalness = upgrades.hull === 'hull_gilded' ? 0.85 : 0.15;
  rig.hullTrimMat.roughness = upgrades.hull === 'hull_gilded' ? 0.28 : 0.65;

  rig.sailMat.map = textures.sailTextures[upgrades.sails] ?? textures.sailTextures.sails_basic;
  rig.sailMat.needsUpdate = true;

  rig.cannonBarrelsMat.color.set(cannonCfg?.colorHex ?? '#34383d');
  rig.flagMat.color.set(flagCfg?.colorHex ?? '#d9a441');
}

/** Build AI Rival Pirate Warship ("The Crimson Reaver") */
export function buildEnemyShip(textures: ProceduralTextureSet): EnemyShipRig {
  const root = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x261d1c,
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.08,
    roughness: 0.72,
    metalness: 0.18,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0x8e1e1c,
    roughness: 0.55,
  });

  const hull = new THREE.Mesh(createShipHullGeometry(16.5, 6.2, 2.7), hullMat);
  hull.position.y = 0.35;
  hull.castShadow = true;
  root.add(hull);

  const stern = new THREE.Mesh(new THREE.BoxGeometry(5.1, 1.4, 4.2), hullMat);
  stern.position.set(0, 2.35, -5.8);
  const redStripe = new THREE.Mesh(new THREE.BoxGeometry(6.35, 0.38, 12.2), crimsonMat);
  redStripe.position.set(0, 1.5, -0.4);
  root.add(stern, redStripe);

  // Twin masts
  const mast1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 14, 8), hullMat);
  mast1.position.set(0, 8.2, 2.0);
  const mast2 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.25, 11.5, 8), hullMat);
  mast2.position.set(0, 7.0, -3.6);
  root.add(mast1, mast2);

  const sailMat = new THREE.MeshStandardMaterial({
    map: textures.sailTextures.enemy,
    color: 0xffffff,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  const sailMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 6.4), sailMat);
  sailMesh.position.set(0, 8.4, 2.45);
  const aftSail = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 5.2), sailMat);
  aftSail.position.set(0, 7.4, -3.2);
  root.add(sailMesh, aftSail);

  const flagMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 1.1),
    new THREE.MeshStandardMaterial({ color: 0xb01e1c, side: THREE.DoubleSide }),
  );
  flagMesh.position.set(1.5, 15.0, 2.0);
  root.add(flagMesh);

  return { root, hullMat, sailMesh, flagMesh };
}

/** Build Skeleton Pirate or Skeleton Captain mini-boss */
export function buildSkeleton(
  textures: ProceduralTextureSet,
  isCaptain: boolean,
  isSkirmisher: boolean,
): SkeletonRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const scale = isCaptain ? 1.38 : 1.0;
  body.scale.setScalar(scale);
  root.add(body);

  root.add(createContactShadowDisc(textures, isCaptain ? 1.05 : 0.72, 0.46));

  const boneMat = new THREE.MeshStandardMaterial({
    color: isCaptain ? 0xe7dec8 : 0xd9d2c1,
    roughness: 0.64,
    metalness: 0.08,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: isCaptain ? 0x8f1e22 : isSkirmisher ? 0x1d5f5b : 0x5c3626,
    roughness: 0.76,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: isCaptain ? 0xff4c29 : 0x52ffb8,
    emissive: isCaptain ? 0xff3b14 : 0x2de094,
    emissiveIntensity: 1.8,
  });

  // Legs
  const makeLeg = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.85, 0);
    const femur = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.82, 6), boneMat);
    femur.position.y = -0.42;
    g.add(femur);
    return g;
  };
  const leftLeg = makeLeg(-0.15);
  const rightLeg = makeLeg(0.15);
  body.add(leftLeg, rightLeg);

  // Spine & Ribcage
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.72, 6), boneMat);
  spine.position.y = 1.25;
  const ribcage = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.45, 8), boneMat);
  ribcage.position.y = 1.36;
  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.42, 8), accentMat);
  vest.position.y = 1.32;
  body.add(spine, ribcage, vest);

  // Skull + glowing eyes
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), boneMat);
  skull.position.y = 1.82;
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.18), boneMat);
  jaw.position.set(0, 1.64, 0.06);
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
  leftEye.position.set(-0.08, 1.84, 0.18);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.08;
  body.add(skull, jaw, leftEye, rightEye);

  // Headgear
  if (isCaptain) {
    const hat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.44, 0.08, 3),
      new THREE.MeshStandardMaterial({ color: 0x1b1518, roughness: 0.7 }),
    );
    hat.position.y = 2.02;
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.44, 6), accentMat);
    plume.position.set(0.2, 2.22, -0.05);
    plume.rotation.z = -0.35;
    body.add(hat, plume);
  } else {
    const bandana = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.045, 6, 12), accentMat);
    bandana.rotation.x = Math.PI / 2;
    bandana.position.y = 1.93;
    body.add(bandana);
  }

  // Arms & Weapon
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.32, 1.52, 0);
  const lBone = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.62, 6), boneMat);
  lBone.position.y = -0.3;
  leftArm.add(lBone);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.32, 1.52, 0);
  const rBone = lBone.clone();
  rightArm.add(rBone);

  const bladeMat = new THREE.MeshStandardMaterial({
    color: isCaptain ? 0xff7043 : 0xa5b4bf,
    emissive: isCaptain ? 0x9c2010 : 0x000000,
    roughness: 0.25,
    metalness: 0.85,
  });
  const weapon = new THREE.Mesh(
    isSkirmisher ? new THREE.CylinderGeometry(0.035, 0.045, 0.88, 6) : new THREE.BoxGeometry(0.05, 0.1, isCaptain ? 1.25 : 0.9),
    bladeMat,
  );
  if (isSkirmisher) {
    weapon.rotation.x = Math.PI / 2;
  }
  weapon.position.set(0, -0.56, 0.48);
  rightArm.add(weapon);
  body.add(leftArm, rightArm);

  // Attack telegraph ground ring (visible during heavy windup)
  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.32, 24),
    new THREE.MeshBasicMaterial({
      color: 0xff4b2b,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.08;
  telegraphRing.visible = false;
  root.add(telegraphRing);

  // World-space health bar above head
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.y = isCaptain ? 3.25 : 2.55;
  const barBg = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 0.16),
    new THREE.MeshBasicMaterial({ color: 0x161210, side: THREE.DoubleSide }),
  );
  const hpGeo = new THREE.PlaneGeometry(1.22, 0.1);
  hpGeo.translate(0.61, 0, 0);
  const hpBarFill = new THREE.Mesh(
    hpGeo,
    new THREE.MeshBasicMaterial({ color: isCaptain ? 0xf59e0b : 0xdc2626, side: THREE.DoubleSide }),
  );
  hpBarFill.position.set(-0.61, 0, 0.01);
  hpBarGroup.add(barBg, hpBarFill);
  root.add(hpBarGroup);

  return {
    root,
    body,
    leftLeg,
    rightLeg,
    rightArm,
    leftArm,
    boneMat,
    telegraphRing,
    hpBarFill,
    hpBarGroup,
  };
}

/** Build The Abyssal Serpent sea monster (8 undulating armored segments + fanged head) */
export function buildAbyssalSerpent(): SerpentRig {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x114f52,
    roughness: 0.36,
    metalness: 0.25,
  });
  const finMat = new THREE.MeshStandardMaterial({
    color: 0x26b59d,
    emissive: 0x0b5247,
    emissiveIntensity: 0.55,
    roughness: 0.4,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0xff8c1a,
    emissiveIntensity: 2.0,
  });

  const segments: THREE.Group[] = [];
  const jaw = new THREE.Group();

  for (let i = 0; i < 8; i++) {
    const seg = new THREE.Group();
    const radius = i === 0 ? 2.4 : Math.max(0.95, 2.35 - i * 0.22);
    const bodySphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), bodyMat);
    bodySphere.scale.set(1, 0.95, 1.35);
    seg.add(bodySphere);

    const dorsalFin = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.45, radius * 1.45, 5), finMat);
    dorsalFin.position.set(0, radius * 0.95, 0);
    dorsalFin.rotation.x = -0.3;
    seg.add(dorsalFin);

    if (i === 0) {
      // Head crest, glowing eyes & articulated lower jaw
      const snout = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 3.2), bodyMat);
      snout.position.set(0, 0.4, 2.2);
      const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), eyeMat);
      lEye.position.set(-1.15, 0.95, 2.1);
      const rEye = lEye.clone();
      rEye.position.x = 1.15;
      const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.38, 2.4, 6), finMat);
      hornL.position.set(-1.2, 1.8, 0.2);
      hornL.rotation.set(-0.55, 0, 0.32);
      const hornR = hornL.clone();
      hornR.position.x = 1.2;
      hornR.rotation.z = -0.32;

      jaw.position.set(0, -0.35, 1.4);
      const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 2.8), bodyMat);
      lowerJaw.position.set(0, -0.2, 1.1);
      jaw.add(lowerJaw);
      seg.add(snout, lEye, rEye, hornL, hornR, jaw);
    }

    seg.position.set(0, 0, -i * 4.4);
    root.add(seg);
    segments.push(seg);
  }

  return { root, segments, jaw, bodyMat, eyeMat };
}

/** Build a composite Treasure Chest with hinged lid & glowing treasure interior */
export function buildTreasureChest(tier: TreasureTier): ChestRig {
  const spec = TREASURE_CATALOG[tier];
  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: spec.color,
    roughness: 0.52,
    metalness: tier === 'common_chest' ? 0.15 : 0.45,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: spec.accent,
    roughness: 0.24,
    metalness: 0.85,
    emissive: tier === 'ancient_relic' || tier === 'legendary_artifact' ? spec.accent : 0x000000,
    emissiveIntensity: tier === 'ancient_relic' || tier === 'legendary_artifact' ? 0.5 : 0,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.56, 0.76), bodyMat);
  base.position.y = 0.28;
  base.castShadow = true;

  const band1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.6, 0.8), trimMat);
  band1.position.set(-0.38, 0.29, 0);
  const band2 = band1.clone();
  band2.position.x = 0.38;
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.1), trimMat);
  lock.position.set(0, 0.48, 0.4);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.56, -0.38);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.16, 10, 1, false, 0, Math.PI), bodyMat);
  lid.rotation.z = Math.PI / 2;
  lid.position.set(0, 0, 0.38);
  lidPivot.add(lid);

  const glowMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.16, 0.54),
    new THREE.MeshStandardMaterial({
      color: 0xffea94,
      emissive: spec.accent,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );
  glowMesh.position.y = 0.54;

  root.add(base, band1, band2, lock, lidPivot, glowMesh);
  return { root, lidPivot, glowMesh };
}

/** Stylized curved tropical palm tree (4-part group) */
export function buildPalmTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7b5636, roughness: 0.88 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d3c, roughness: 0.72, side: THREE.DoubleSide });

  let y = 0;
  let leanX = 0;
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.24 - i * 0.035, 0.3 - i * 0.035, 1.85, 7), trunkMat);
    seg.position.set(leanX, y + 0.9, 0);
    seg.rotation.z = -0.07 * (i + 1);
    seg.castShadow = true;
    g.add(seg);
    y += 1.72;
    leanX += 0.16 * (i + 1);
  }

  const crown = new THREE.Group();
  crown.position.set(leanX, y + 0.1, 0);
  for (let f = 0; f < 6; f++) {
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.2, 4), leafMat);
    const angle = (f / 6) * Math.PI * 2;
    frond.rotation.order = 'YXZ';
    frond.rotation.y = angle;
    frond.rotation.x = 1.15;
    frond.position.set(Math.sin(angle) * 1.2, 0.1, Math.cos(angle) * 1.2);
    crown.add(frond);
  }
  g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

/** Tortuga Harbor Tavern with pitched roof, porch pillars, sign & glowing windows */
export function buildTavern(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xd7c19e,
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.05,
    roughness: 0.85,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3820,
    map: textures.woodAlbedo,
    roughness: 0.78,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x7b2d26, roughness: 0.8 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffd57e,
    emissive: 0xff9d2e,
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });

  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(11.5, 5.2, 8.2), wallMat);
  mainHall.position.y = 2.6;
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.8, 3.8, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 7.0;
  roof.castShadow = true;

  const beam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.45, 2.4), woodMat);
  beam.position.set(0, 3.2, 5.1);

  for (const px of [-4.8, -1.8, 1.8, 4.8]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.2, 6), woodMat);
    pillar.position.set(px, 1.6, 5.9);
    g.add(pillar);
  }

  // Doorway flanked by glowing windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.7, 0.25), woodMat);
  door.position.set(0, 1.35, 4.15);
  const w1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 0.2), winMat);
  w1.position.set(-3.2, 2.5, 4.15);
  const w2 = w1.clone();
  w2.position.x = 3.2;

  g.add(mainHall, roof, beam, door, w1, w2);
  return g;
}

/** Harbor Lighthouse Watchtower landmark visible across the bay */
export function buildHarborWatchtower(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xbcb8ad,
    map: textures.stoneAlbedo,
    bumpMap: textures.stoneBump,
    bumpScale: 0.08,
    roughness: 0.84,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4c2f1c, roughness: 0.8 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xfff0b3,
    emissive: 0xffa62b,
    emissiveIntensity: 2.1,
  });

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 3.3, 14.5, 10), stoneMat);
  tower.position.y = 7.25;
  tower.castShadow = true;
  const balcony = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.6, 0.9, 10), woodMat);
  balcony.position.y = 14.5;
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 2.1, 8), beaconMat);
  beacon.position.y = 16.0;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.8, 8), new THREE.MeshStandardMaterial({ color: 0x7c2d23, roughness: 0.72 }));
  cap.position.y = 18.2;

  g.add(tower, balcony, beacon, cap);
  return g;
}

/** Market stall with striped cloth awning & wares */
export function buildMarketStall(awningColor: number): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x674226, roughness: 0.84 });
  const clothMat = new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.82, side: THREE.DoubleSide });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 1.3), woodMat);
  counter.position.y = 0.52;
  counter.castShadow = true;

  for (const [px, pz] of [
    [-1.55, -0.55],
    [1.55, -0.55],
    [-1.55, 0.55],
    [1.55, 0.55],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.85, 6), woodMat);
    post.position.set(px, 1.42, pz);
    g.add(post);
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.16, 2.2), clothMat);
  roof.position.set(0, 2.95, 0);
  roof.rotation.x = 0.18;
  roof.castShadow = true;

  g.add(counter, roof);
  return g;
}

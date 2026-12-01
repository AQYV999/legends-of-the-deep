import * as THREE from 'three';
import { SHIP_UPGRADES, TREASURE_CATALOG } from './constants';
import type { ProceduralTextureSet } from './textures';
import type { EnemyShipClassId, ShipUpgradesState, TreasureTier } from './types';

export interface PirateCharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  cutlass: THREE.Group;
  pistol: THREE.Group;
  shovel: THREE.Group;
  slashArcMesh: THREE.Mesh;
  lanternGroup: THREE.Group;
  lanternLight: THREE.PointLight | null;
  lanternBulbMat: THREE.MeshStandardMaterial;
  coatMat: THREE.MeshStandardMaterial;
}

export interface PlayerShipRig {
  root: THREE.Group;
  hullMesh: THREE.Mesh;
  hullTrimMat: THREE.MeshStandardMaterial;
  sailPivot: THREE.Group;
  sailMesh: THREE.Mesh;
  sailMat: THREE.MeshStandardMaterial;
  jibSailMesh: THREE.Mesh;
  flagMesh: THREE.Mesh;
  flagMat: THREE.MeshStandardMaterial;
  helmWheel: THREE.Group;
  shipBellGroup: THREE.Group;
  portCannons: THREE.Group[];
  starboardCannons: THREE.Group[];
  portCannonBarrels: THREE.Group[];
  starboardCannonBarrels: THREE.Group[];
  cannonBarrelsMat: THREE.MeshStandardMaterial;
  anchorMesh: THREE.Group;
  anchorDropGroup: THREE.Group;
  figureheadGroup: THREE.Group;
  figureheadMat: THREE.MeshStandardMaterial;
  brigantineExtras: THREE.Group;
  galleonExtras: THREE.Group;
  fireGroup: THREE.Group;
  leakMeshes: THREE.Group[];
  bilgeWaterMesh: THREE.Mesh;
  sternLampMat: THREE.MeshStandardMaterial;
  wakeParticlesAnchor: THREE.Object3D;
  bowSplashAnchorL: THREE.Object3D;
  bowSplashAnchorR: THREE.Object3D;
}

export interface EnemyShipRig {
  root: THREE.Group;
  hullMat: THREE.MeshStandardMaterial;
  sailMesh: THREE.Mesh;
  flagMesh: THREE.Mesh;
}

export interface WarshipRig {
  root: THREE.Group;
  hullMat: THREE.MeshStandardMaterial;
  sailMeshes: THREE.Mesh[];
  sailMat: THREE.MeshStandardMaterial;
  flagMesh: THREE.Mesh;
  fireGroup: THREE.Group;
  bossGlowMat?: THREE.MeshStandardMaterial;
}

export interface ShipwreckRig {
  root: THREE.Group;
  beaconGlint: THREE.Mesh;
  debrisGroup: THREE.Group;
}

export interface GhostShipRig {
  root: THREE.Group;
  hullMat: THREE.MeshStandardMaterial;
  sailMat: THREE.MeshStandardMaterial;
  auraMesh: THREE.Mesh;
  lanternMat: THREE.MeshStandardMaterial;
}

export interface MerchantVesselRig {
  root: THREE.Group;
  sailMesh: THREE.Mesh;
  flagMesh: THREE.Mesh;
  lanternMat: THREE.MeshStandardMaterial;
}

export interface SeabirdRig {
  root: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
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
  auraMesh: THREE.Mesh;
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

  if (options.isPlayer) {
    // Stylish captain's crimson/gold feather plume on tricorn hat
    const plume = new THREE.Mesh(
      new THREE.ConeGeometry(0.065, 0.42, 6),
      new THREE.MeshStandardMaterial({ color: 0xe6b64c, roughness: 0.65 }),
    );
    plume.position.set(0.18, 2.18, -0.06);
    plume.rotation.set(-0.22, 0, -0.45);
    bodyGroup.add(plume);
  }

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

  // Digging Shovel (in right hand, shown when unearthing buried treasure)
  const shovel = new THREE.Group();
  shovel.position.set(0, -0.54, 0.1);
  const shovelShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 1.35, 6), leatherMat);
  shovelShaft.rotation.x = Math.PI / 2;
  shovelShaft.position.z = 0.35;
  const shovelBlade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.34), steelMat);
  shovelBlade.position.set(0, 0, 1.05);
  shovel.add(shovelShaft, shovelBlade);
  shovel.visible = false;
  rightArm.add(shovel);

  // Stylized Sword Slash Arc Mesh (flashes smoothly during cutlass swings)
  const slashArcMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.6),
    new THREE.MeshBasicMaterial({
      map: textures.slashArc,
      color: 0xffe49c,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  slashArcMesh.rotation.x = -Math.PI / 2;
  slashArcMesh.position.set(0, 1.25, 0.65);
  slashArcMesh.visible = false;
  bodyGroup.add(slashArcMesh);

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
    shovel,
    slashArcMesh,
    lanternGroup,
    lanternLight,
    lanternBulbMat,
    coatMat,
  };
}

/** Apply an equipped Captain Outfit color to the player's 3D pirate character rig */
export function applyOutfitToPirateRig(rig: PirateCharacterRig, outfitId: string): void {
  const cfg = SHIP_UPGRADES.find((u) => u.id === outfitId);
  rig.coatMat.color.set(cfg?.colorHex ?? '#8d2420');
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

  // Quarterdeck wooden steps (both sides leading up to helm)
  for (let st = 0; st < 3; st++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.34), deckMat);
    step.position.set(-1.3, 1.65 + st * 0.24, -2.65 - st * 0.26);
    const stepR = step.clone();
    stepR.position.x = 1.3;
    root.add(step, stepR);
  }

  const railGeo = new THREE.BoxGeometry(0.22, 0.62, 9.6);
  const leftRail = new THREE.Mesh(railGeo, hullTrimMat);
  leftRail.position.set(-2.55, 1.82, 0.2);
  const rightRail = new THREE.Mesh(railGeo, hullTrimMat);
  rightRail.position.set(2.55, 1.82, 0.2);
  const sternRail = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.56, 0.24), hullTrimMat);
  sternRail.position.set(0, 2.55, -6.3);
  root.add(leftRail, rightRail, sternRail);

  // Waterline decorative strake trim & brass railing caps
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a845,
    roughness: 0.26,
    metalness: 0.86,
  });
  for (const rz of [-3.6, -1.2, 1.2, 3.6]) {
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.78, 6), hullTrimMat);
    postL.position.set(-2.55, 1.92, rz);
    const postR = postL.clone();
    postR.position.x = 2.55;
    root.add(postL, postR);
  }

  // Stern lantern & Bow lantern glowing warm amber
  const sternLampMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xff9b28,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.95, 6), hullTrimMat);
  lanternPost.position.set(0, 2.95, -6.42);
  const sternLamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), sternLampMat);
  sternLamp.position.set(0, 3.48, -6.48);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 6), brassMat);
  lanternCap.position.set(0, 3.74, -6.48);

  const bowLamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), sternLampMat);
  bowLamp.position.set(0, 2.52, 6.9);
  root.add(lanternPost, sternLamp, lanternCap, bowLamp);

  // Interactive Brass Ship Bell mounted beside the mast
  const shipBellGroup = new THREE.Group();
  shipBellGroup.position.set(0.88, 2.55, 0.68);
  const bellArm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.08), hullTrimMat);
  bellArm.position.set(-0.28, 0.24, 0);
  const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 0.34, 10), brassMat);
  bellBody.position.set(0, 0.05, 0);
  const bellClapper = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), brassMat);
  bellClapper.position.set(0, -0.14, 0);
  shipBellGroup.add(bellArm, bellBody, bellClapper);
  root.add(shipBellGroup);

  // 4. Bowsprit spar extending forward + Customizable Figurehead Crest
  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, 5.4, 8), hullTrimMat);
  bowsprit.rotation.x = Math.PI / 2 - 0.28;
  bowsprit.position.set(0, 2.55, 8.2);
  bowsprit.castShadow = true;

  const figCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.figurehead);
  const figureheadMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(figCfg?.colorHex ?? '#d9a845'),
    emissive: upgrades.figurehead === 'figurehead_spectral' ? new THREE.Color(0x2ce8b5) : new THREE.Color(0x000000),
    emissiveIntensity: upgrades.figurehead === 'figurehead_spectral' ? 1.15 : 0,
    roughness: 0.26,
    metalness: 0.78,
  });
  const figureheadGroup = new THREE.Group();
  figureheadGroup.position.set(0, 1.72, 7.75);
  const figCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 0), figureheadMat);
  figCore.scale.set(0.68, 1.35, 1.15);
  const figCrest = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.95, 5), figureheadMat);
  figCrest.rotation.x = 0.52;
  figCrest.position.set(0, 0.42, 0.32);
  figureheadGroup.add(figCore, figCrest);
  root.add(bowsprit, figureheadGroup);

  // 5. Main Mast, Yardarm & Crow's Nest
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 12.6, 10), hullTrimMat);
  mast.position.set(0, 7.35, 0.4);
  mast.castShadow = true;
  const crowsNest = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.66, 0.88, 10), hullMat);
  crowsNest.position.set(0, 10.7, 0.4);
  const crowsRim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.06, 6, 14), hullTrimMat);
  crowsRim.rotation.x = Math.PI / 2;
  crowsRim.position.set(0, 11.12, 0.4);
  const yardarm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 8.4, 8), hullTrimMat);
  yardarm.rotation.z = Math.PI / 2;
  yardarm.position.set(0, 9.2, 0.68);
  root.add(mast, crowsNest, crowsRim, yardarm);

  // Rigging ropes & shrouds from mast to gunwales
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
    makeRope(0, 10.6, 0.4, -2.5, 1.9, -0.8),
    makeRope(0, 10.6, 0.4, 2.5, 1.9, -0.8),
    makeRope(0, 10.6, 0.4, -2.5, 1.9, 1.4),
    makeRope(0, 10.6, 0.4, 2.5, 1.9, 1.4),
    makeRope(0, 10.6, 0.4, 0, 3.2, 9.8),
    makeRope(0, 10.6, 0.4, 0, 2.5, -6.2),
  );

  // Coiled deck ropes beside mast & capstan
  for (const [cx, cz] of [[-0.95, 1.35], [1.15, 2.95], [-1.35, -1.7]]) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 6, 12), ropeMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(cx, 1.63, cz);
    root.add(coil);
  }

  // 6. Billowing Canvas Main Sail + Triangular Bowsprit Jib Sail
  const sailPivot = new THREE.Group();
  sailPivot.position.set(0, 9.15, 0.72);
  const sailGeo = new THREE.PlaneGeometry(7.4, 5.9, 10, 8);
  const posAttr = sailGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const u = posAttr.getX(i) / 3.7;
    const v = posAttr.getY(i) / 2.95;
    const bulge = (1 - u * u * 0.45) * (1 - v * v * 0.65) * 1.22;
    posAttr.setZ(i, bulge);
  }
  sailGeo.computeVertexNormals();
  const sailMat = new THREE.MeshStandardMaterial({
    map: textures.sailTextures[upgrades.sails] ?? textures.sailTextures.sails_basic,
    color: 0xffffff,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });
  const sailMesh = new THREE.Mesh(sailGeo, sailMat);
  sailMesh.position.set(0, -2.95, 0);
  sailMesh.castShadow = true;
  sailPivot.add(sailMesh);
  root.add(sailPivot);

  // Forward Bowsprit Jib Sail (triangular staysail anchored cleanly to bowsprit tip & forestay)
  const jibShape = new THREE.Shape();
  jibShape.moveTo(0, 0); // tack at bowsprit tip (z = 9.35, y = 3.25)
  jibShape.lineTo(-7.2, 5.75); // head up along forestay near mast (z = 2.15, y = 9.0)
  jibShape.lineTo(-4.8, 0.35); // clew near bow deck (z = 4.55, y = 3.6)
  jibShape.closePath();
  const jibGeo = new THREE.ShapeGeometry(jibShape);
  jibGeo.rotateY(-Math.PI / 2);
  const jibSailMesh = new THREE.Mesh(jibGeo, sailMat);
  jibSailMesh.position.set(0, 3.25, 9.35);
  jibSailMesh.visible = false;
  root.add(jibSailMesh);

  // 7. Animated Masthead Pennant Flag
  const flagGeo = new THREE.PlaneGeometry(2.8, 1.0, 8, 2);
  flagGeo.translate(1.4, 0, 0);
  const flagMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(flagCfg?.colorHex ?? '#d9a441'),
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(0, 13.1, 0.4);
  root.add(flagMesh);

  // 8. Captain's Helm Wheel on Quarterdeck
  const helmStand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.42), hullTrimMat);
  helmStand.position.set(0, 2.82, -3.55);
  root.add(helmStand);

  const helmWheel = new THREE.Group();
  helmWheel.position.set(0, 3.22, -3.28);
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 8, 18), hullMat);
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 8), brassMat);
  wheelHub.rotation.x = Math.PI / 2;
  helmWheel.add(wheelRim, wheelHub);
  for (let s = 0; s < 8; s++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.48, 6), hullTrimMat);
    spoke.rotation.z = (s * Math.PI) / 4;
    helmWheel.add(spoke);
  }
  root.add(helmWheel);

  // 9. Four Deck Cannons (2 Port + 2 Starboard) with dedicated Recoil Barrel Pivots
  const makeCannon = (side: 'port' | 'starboard', zOffset: number) => {
    const group = new THREE.Group();
    const xPos = side === 'port' ? 2.15 : -2.15;
    group.position.set(xPos, 1.85, zOffset);
    group.rotation.y = side === 'port' ? Math.PI / 2 : -Math.PI / 2;

    const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.92), hullTrimMat);
    const barrelGroup = new THREE.Group();
    barrelGroup.position.set(0, 0.34, 0.25);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 1.48, 10), cannonBarrelsMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0, 0.08);
    barrel.castShadow = true;
    const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.04, 6, 12), cannonBarrelsMat);
    muzzle.position.set(0, 0, 0.8);
    const breech = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), cannonBarrelsMat);
    breech.position.set(0, 0, -0.68);
    barrelGroup.add(barrel, muzzle, breech);

    group.add(carriage, barrelGroup);
    return { group, barrelGroup };
  };
  const p1 = makeCannon('port', 2.0);
  const p2 = makeCannon('port', -0.9);
  const s1 = makeCannon('starboard', 2.0);
  const s2 = makeCannon('starboard', -0.9);
  const portCannons = [p1.group, p2.group];
  const starboardCannons = [s1.group, s2.group];
  const portCannonBarrels = [p1.barrelGroup, p2.barrelGroup];
  const starboardCannonBarrels = [s1.barrelGroup, s2.barrelGroup];
  root.add(...portCannons, ...starboardCannons);

  // 10. Anchor Capstan Winch & Visible Hanging Iron Anchor on Bow
  const anchorMesh = new THREE.Group();
  anchorMesh.position.set(0, 1.85, 4.7);
  const capstan = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.72, 10), hullTrimMat);
  const capstanCap = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 10), brassMat);
  capstanCap.position.y = 0.38;
  const capstanBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), hullMat);
  capstanBar.rotation.z = Math.PI / 2;
  capstanBar.position.y = 0.25;
  anchorMesh.add(capstan, capstanCap, capstanBar);
  root.add(anchorMesh);

  // Hanging iron anchor mounted on starboard bow side (lowers visibly when anchored)
  const anchorDropGroup = new THREE.Group();
  anchorDropGroup.position.set(2.38, 1.35, 4.95);
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2c3238, roughness: 0.42, metalness: 0.85 });
  const anchorChain = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.2, 6), ironMat);
  anchorChain.position.y = 0.75;
  const anchorShank = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.15, 6), ironMat);
  anchorShank.position.y = -0.35;
  const anchorCross = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.78), ironMat);
  anchorCross.position.y = 0.02;
  const anchorFluke = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.075, 6, 10, Math.PI), ironMat);
  anchorFluke.rotation.z = Math.PI;
  anchorFluke.position.y = -0.78;
  anchorDropGroup.add(anchorChain, anchorShank, anchorCross, anchorFluke);
  root.add(anchorDropGroup);

  // Interactive Deck Stations: Chart Table, Captain's Logbook Podium & Ship Cargo Hold Chest
  const parchmentMat = new THREE.MeshStandardMaterial({ color: 0xebd8ad, roughness: 0.86 });
  const chartTable = new THREE.Group();
  chartTable.position.set(-1.25, 1.56, -1.65);
  const ctTop = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.84), hullTrimMat);
  ctTop.position.y = 0.76;
  const ctMap = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.03, 0.64), parchmentMat);
  ctMap.position.y = 0.81;
  const ctCompass = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 10), brassMat);
  ctCompass.position.set(0.32, 0.84, 0.16);
  const ctBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.74, 0.62), hullMat);
  ctBase.position.y = 0.37;
  chartTable.add(ctBase, ctTop, ctMap, ctCompass);
  root.add(chartTable);

  // Captain's Logbook Lectern on the stern quarterdeck beside the helm
  const logPodium = new THREE.Group();
  logPodium.position.set(1.38, 2.34, -3.85);
  logPodium.rotation.y = -0.42;
  const podStand = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.88, 8), hullTrimMat);
  podStand.position.y = 0.44;
  const podSlope = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.48), hullMat);
  podSlope.position.set(0, 0.9, 0);
  podSlope.rotation.x = 0.32;
  const bookCover = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.06, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x5d1d1a, roughness: 0.72 }),
  );
  bookCover.position.set(0, 0.96, 0.02);
  bookCover.rotation.x = 0.32;
  const bookPages = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.03, 0.32), parchmentMat);
  bookPages.position.set(0, 0.99, 0.03);
  bookPages.rotation.x = 0.32;
  logPodium.add(podStand, podSlope, bookCover, bookPages);
  root.add(logPodium);

  // Cargo Hold Chest on foredeck (opens inventory / treasure hold)
  const holdChest = new THREE.Group();
  holdChest.position.set(0, 1.56, 2.35);
  const hcBody = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.58, 0.78), hullMat);
  hcBody.position.y = 0.29;
  const hcBandL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.82), brassMat);
  hcBandL.position.set(-0.36, 0.3, 0);
  const hcBandR = hcBandL.clone();
  hcBandR.position.x = 0.36;
  const hcLock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.08), brassMat);
  hcLock.position.set(0, 0.42, 0.41);
  holdChest.add(hcBody, hcBandL, hcBandR, hcLock);
  root.add(holdChest);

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

  // V4 Ship Class Visual Upgrade Packs (Brigantine foremast + twin broadside; Galleon stern castle + 3rd broadside)
  const brigantineExtras = new THREE.Group();
  const foreMast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 9.8, 8), hullTrimMat);
  foreMast.position.set(0, 6.2, 4.1);
  const foreYard = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.9, 6), hullTrimMat);
  foreYard.rotation.z = Math.PI / 2;
  foreYard.position.set(0, 8.2, 4.3);
  const foreSail = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 3.6), sailMat);
  foreSail.position.set(0, 6.3, 4.4);
  brigantineExtras.add(foreMast, foreYard, foreSail);
  brigantineExtras.visible = upgrades.shipClass === 'brigantine' || upgrades.shipClass === 'galleon';
  root.add(brigantineExtras);

  const galleonExtras = new THREE.Group();
  const upperStern = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.35, 3.3), hullMat);
  upperStern.position.set(0, 3.0, -5.0);
  const mizzenMast = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, 9.4, 8), hullTrimMat);
  mizzenMast.position.set(0, 6.4, -4.6);
  const mizzenSail = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 3.2), sailMat);
  mizzenSail.position.set(0, 6.6, -4.25);
  const sternTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.35, 3.4), brassMat);
  sternTrimL.position.set(-2.42, 3.65, -5.0);
  const sternTrimR = sternTrimL.clone();
  sternTrimR.position.x = 2.42;
  // Extra heavy gun barrels along flanks for Galleon silhouette
  for (const sideSign of [-1, 1]) {
    const extraGun = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 1.55, 8), cannonBarrelsMat);
    extraGun.rotation.z = sideSign * (Math.PI / 2);
    extraGun.position.set(sideSign * 2.62, 1.92, -1.6);
    galleonExtras.add(extraGun);
  }
  galleonExtras.add(upperStern, mizzenMast, mizzenSail, sternTrimL, sternTrimR);
  galleonExtras.visible = upgrades.shipClass === 'galleon';
  root.add(galleonExtras);

  // V4 Visible 3D Deck Fire Flame Cluster (toggled when fireLevel > 0)
  const fireGroup = new THREE.Group();
  const flameOuterMat = new THREE.MeshStandardMaterial({
    color: 0xff6218,
    emissive: 0xff4400,
    emissiveIntensity: 2.2,
    roughness: 0.3,
    transparent: true,
    opacity: 0.88,
  });
  const flameInnerMat = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    emissive: 0xffb326,
    emissiveIntensity: 2.6,
    roughness: 0.2,
  });
  for (const [fx, fz, sc] of [
    [-1.2, 1.4, 1.0],
    [1.3, -0.6, 0.85],
    [0.1, 2.8, 0.92],
  ] as const) {
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.52 * sc, 1.65 * sc, 6), flameOuterMat);
    outer.position.set(fx, 2.25, fz);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.28 * sc, 1.05 * sc, 5), flameInnerMat);
    inner.position.set(fx, 2.05, fz);
    fireGroup.add(outer, inner);
  }
  fireGroup.visible = false;
  root.add(fireGroup);

  const wakeParticlesAnchor = new THREE.Object3D();
  wakeParticlesAnchor.position.set(0, 0.25, -6.5);
  const bowSplashAnchorL = new THREE.Object3D();
  bowSplashAnchorL.position.set(-1.7, 0.35, 6.2);
  const bowSplashAnchorR = new THREE.Object3D();
  bowSplashAnchorR.position.set(1.7, 0.35, 6.2);
  root.add(wakeParticlesAnchor, bowSplashAnchorL, bowSplashAnchorR);

  return {
    root,
    hullMesh,
    hullTrimMat,
    sailPivot,
    sailMesh,
    sailMat,
    jibSailMesh,
    flagMesh,
    flagMat,
    helmWheel,
    shipBellGroup,
    portCannons,
    starboardCannons,
    portCannonBarrels,
    starboardCannonBarrels,
    cannonBarrelsMat,
    anchorMesh,
    anchorDropGroup,
    figureheadGroup,
    figureheadMat,
    brigantineExtras,
    galleonExtras,
    fireGroup,
    leakMeshes,
    bilgeWaterMesh,
    sternLampMat,
    wakeParticlesAnchor,
    bowSplashAnchorL,
    bowSplashAnchorR,
  };
}

/** Update existing player ship visuals immediately when an upgrade or ship class is equipped */
export function applyUpgradesToShipRig(
  rig: PlayerShipRig,
  textures: ProceduralTextureSet,
  upgrades: ShipUpgradesState,
): void {
  const hullCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.hull);
  const cannonCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.cannons);
  const flagCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.flag);
  const figCfg = SHIP_UPGRADES.find((u) => u.id === upgrades.figurehead);

  const hullMat = rig.hullMesh.material as THREE.MeshStandardMaterial;
  hullMat.color.set(hullCfg?.colorHex ?? '#6c472a');
  rig.hullTrimMat.color.set(upgrades.hull === 'hull_gilded' ? '#e0b243' : '#3b2416');
  rig.hullTrimMat.metalness = upgrades.hull === 'hull_gilded' ? 0.85 : 0.15;
  rig.hullTrimMat.roughness = upgrades.hull === 'hull_gilded' ? 0.28 : 0.65;

  rig.sailMat.map = textures.sailTextures[upgrades.sails] ?? textures.sailTextures.sails_basic;
  rig.sailMat.needsUpdate = true;

  rig.cannonBarrelsMat.color.set(cannonCfg?.colorHex ?? '#34383d');
  rig.flagMat.color.set(flagCfg?.colorHex ?? '#d9a441');

  rig.figureheadMat.color.set(figCfg?.colorHex ?? '#d9a845');
  const isSpectral = upgrades.figurehead === 'figurehead_spectral';
  const isDread = upgrades.figurehead === 'figurehead_dread_sovereign';
  rig.figureheadMat.emissive.set(isSpectral ? '#2ce8b5' : isDread ? '#d95b16' : '#000000');
  rig.figureheadMat.emissiveIntensity = isSpectral ? 1.25 : isDread ? 0.85 : 0;
  rig.figureheadGroup.scale.setScalar(
    upgrades.figurehead === 'figurehead_kraken' || isDread ? 1.32 : 1.0,
  );

  // Toggle Ship Class superstructure (Sloop -> Brigantine -> Galleon + V11 Legendary Classes)
  const cls = upgrades.shipClass ?? 'sloop';
  rig.brigantineExtras.visible =
    cls === 'brigantine' ||
    cls === 'galleon' ||
    cls === 'wayfarer' ||
    cls === 'iron_tide' ||
    cls === 'meridian';
  rig.galleonExtras.visible =
    cls === 'galleon' || cls === 'iron_tide' || cls === 'meridian';
  if (cls === 'wayfarer') {
    rig.root.scale.set(0.96, 1.04, 1.14);
  } else if (cls === 'iron_tide') {
    rig.root.scale.set(1.16, 1.1, 1.16);
  } else if (cls === 'meridian') {
    rig.root.scale.set(1.08, 1.08, 1.18);
  } else {
    rig.root.scale.set(1, 1, 1);
  }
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

/** Build distinct V4 composite enemy warship models: Pirate Sloop, Brigantine, Galleon, or Dread Admiral Flagship */
export function buildWarshipModel(
  textures: ProceduralTextureSet,
  shipClass: EnemyShipClassId,
): WarshipRig {
  const root = new THREE.Group();
  const isAdmiral = shipClass === 'dread_admiral';
  const isGalleon = shipClass === 'galleon' || isAdmiral;
  const isSloop = shipClass === 'sloop';

  const length = isAdmiral ? 22.5 : isGalleon ? 20.0 : isSloop ? 12.6 : 16.5;
  const beam = isAdmiral ? 7.6 : isGalleon ? 7.0 : isSloop ? 4.8 : 6.2;
  const depth = isAdmiral ? 3.4 : isGalleon ? 3.1 : isSloop ? 2.1 : 2.7;

  const hullMat = new THREE.MeshStandardMaterial({
    color: isAdmiral ? 0x171418 : isGalleon ? 0x2c221d : isSloop ? 0x3b2a20 : 0x261d1c,
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.08,
    roughness: isAdmiral ? 0.58 : 0.72,
    metalness: isAdmiral ? 0.32 : 0.16,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: isAdmiral ? 0xd99b29 : isGalleon ? 0x73231d : isSloop ? 0x993622 : 0x8e1e1c,
    roughness: isAdmiral ? 0.3 : 0.55,
    metalness: isAdmiral ? 0.78 : 0.15,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x24282e,
    roughness: 0.34,
    metalness: 0.85,
  });

  const hull = new THREE.Mesh(createShipHullGeometry(length, beam, depth), hullMat);
  hull.position.y = 0.4;
  hull.castShadow = true;
  root.add(hull);

  // Walkable dark timber deck surface for live boarding combat
  const deck = new THREE.Mesh(
    createShipHullGeometry(length * 0.88, beam * 0.86, 0.22),
    new THREE.MeshStandardMaterial({ color: isAdmiral ? 0x3c2c22 : 0x6e5138, roughness: 0.86 }),
  );
  deck.position.y = depth * 0.65;
  root.add(deck);

  // Side combat stripe + raised sterncastle
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(beam + 0.18, 0.42, length * 0.72), accentMat);
  stripe.position.set(0, depth * 0.62, -0.3);
  const stern = new THREE.Mesh(
    new THREE.BoxGeometry(beam * 0.84, isGalleon ? 2.4 : 1.35, length * 0.26),
    hullMat,
  );
  stern.position.set(0, depth * 0.78 + (isGalleon ? 0.65 : 0.2), -length * 0.34);
  root.add(stripe, stern);

  // Broadside cannon barrels along port & starboard gunwales
  const gunPairs = isAdmiral ? 4 : isGalleon ? 3 : isSloop ? 1 : 2;
  for (let i = 0; i < gunPairs; i++) {
    const gz = gunPairs === 1 ? 0.6 : -length * 0.18 + (i / (gunPairs - 1)) * (length * 0.38);
    for (const s of [-1, 1]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.6, 7), ironMat);
      barrel.rotation.z = s * (Math.PI / 2);
      barrel.position.set(s * (beam * 0.52), depth * 0.72, gz);
      root.add(barrel);
    }
  }

  // Masts & Sails
  const sailMat = new THREE.MeshStandardMaterial({
    map: textures.sailTextures.enemy,
    color: isAdmiral ? 0xffe4cc : 0xffffff,
    roughness: 0.84,
    side: THREE.DoubleSide,
  });
  const sailMeshes: THREE.Mesh[] = [];
  const mastSpecs: Array<[number, number, number, number]> = isGalleon
    ? [
        [length * 0.22, 14.2, 7.6, 6.2],
        [-0.4, 16.4, 9.2, 7.2],
        [-length * 0.26, 12.6, 6.4, 5.2],
      ]
    : isSloop
      ? [[0.5, 11.4, 6.4, 5.2]]
      : [
          [2.0, 14.0, 8.2, 6.4],
          [-3.6, 11.5, 6.4, 5.2],
        ];

  for (const [mz, mh, sw, sh] of mastSpecs) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, mh, 8), hullMat);
    mast.position.set(0, mh * 0.5 + 1.0, mz);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), sailMat);
    sail.position.set(0, mh * 0.56 + 1.1, mz + 0.42);
    root.add(mast, sail);
    sailMeshes.push(sail);
  }

  const flagMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(isAdmiral ? 4.2 : 3.0, isAdmiral ? 1.45 : 1.1),
    new THREE.MeshStandardMaterial({
      color: isAdmiral ? 0xd93829 : isSloop ? 0xc24926 : 0xb01e1c,
      side: THREE.DoubleSide,
    }),
  );
  flagMesh.position.set(isAdmiral ? 2.1 : 1.5, isGalleon ? 17.4 : isSloop ? 12.5 : 15.0, isGalleon ? -0.4 : 2.0);
  root.add(flagMesh);

  let bossGlowMat: THREE.MeshStandardMaterial | undefined;
  if (isAdmiral) {
    // Dread Admiral Flagship Signature: Obsidian-Gold Ramming Prow & Twin Glowing War Braziers
    bossGlowMat = new THREE.MeshStandardMaterial({
      color: 0xff9f38,
      emissive: 0xff4510,
      emissiveIntensity: 2.2,
      roughness: 0.25,
    });
    const bowRam = new THREE.Mesh(new THREE.ConeGeometry(0.95, 4.4, 6), accentMat);
    bowRam.rotation.x = Math.PI / 2;
    bowRam.position.set(0, 1.5, length * 0.56);
    root.add(bowRam);

    for (const bx of [-2.8, 2.8]) {
      const brazier = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), bossGlowMat);
      brazier.position.set(bx, 5.2, -length * 0.42);
      root.add(brazier);
    }
  }

  // Enemy Deck Fire Flames (shown when player hits enemy with Incendiary Shot!)
  const fireGroup = new THREE.Group();
  const fireMat = new THREE.MeshStandardMaterial({
    color: 0xff6b1a,
    emissive: 0xff3d00,
    emissiveIntensity: 2.4,
    roughness: 0.3,
  });
  for (const [fx, fz] of [
    [-1.4, 1.6],
    [1.5, -1.2],
    [0, 3.2],
  ] as const) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.1, 6), fireMat);
    flame.position.set(fx, depth * 0.8 + 1.1, fz);
    fireGroup.add(flame);
  }
  fireGroup.visible = false;
  root.add(fireGroup);

  return { root, hullMat, sailMeshes, sailMat, flagMesh, fireGroup, bossGlowMat };
}

/** Visual grappling hook rope pair connecting player ship and boarded warship */
export function buildGrappleRopes(): THREE.Group {
  const group = new THREE.Group();
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb99a62, roughness: 0.9 });
  const hookMat = new THREE.MeshStandardMaterial({ color: 0x3b424c, metalness: 0.85, roughness: 0.3 });
  for (const zOff of [-2.4, 2.4]) {
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), ropeMat);
    line.rotation.x = Math.PI / 2;
    line.position.set(0, 0, zOff);
    line.name = zOff < 0 ? 'ropeA' : 'ropeB';
    const hook = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), hookMat);
    hook.position.set(0, 0.1, zOff);
    group.add(line, hook);
  }
  group.visible = false;
  return group;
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
    new THREE.BoxGeometry(0.92, 0.18, 0.54),
    new THREE.MeshStandardMaterial({
      color: 0xffea94,
      emissive: spec.accent,
      emissiveIntensity: 1.75,
      roughness: 0.2,
    }),
  );
  glowMesh.position.y = 0.54;

  // Golden treasure reveal aura beam when chest opens
  const auraMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.72, 2.8, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: spec.accent,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  auraMesh.position.y = 1.65;
  auraMesh.visible = false;

  // Ornate jewel on high-tier chests
  if (tier === 'gold_chest' || tier === 'ancient_relic' || tier === 'legendary_artifact') {
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12, 0),
      new THREE.MeshStandardMaterial({
        color: tier === 'legendary_artifact' ? 0x52ffd0 : 0xff4f3b,
        emissive: tier === 'legendary_artifact' ? 0x1ee3aa : 0xc42010,
        emissiveIntensity: 1.2,
        roughness: 0.15,
      }),
    );
    gem.position.set(0, 0.5, 0.44);
    root.add(gem);
  }

  root.add(base, band1, band2, lock, lidPivot, glowMesh, auraMesh);
  return { root, lidPivot, glowMesh, auraMesh };
}

/** Stylized curved tropical palm tree with layered fronds & coconuts */
export function buildPalmTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7b5636, roughness: 0.88 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2c7d3b, roughness: 0.72, side: THREE.DoubleSide });
  const leafHiMat = new THREE.MeshStandardMaterial({ color: 0x3b9647, roughness: 0.7, side: THREE.DoubleSide });
  const nutMat = new THREE.MeshStandardMaterial({ color: 0x4b2f19, roughness: 0.82 });

  let y = 0;
  let leanX = 0;
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.24 - i * 0.035, 0.31 - i * 0.035, 1.85, 7), trunkMat);
    seg.position.set(leanX, y + 0.9, 0);
    seg.rotation.z = -0.07 * (i + 1);
    seg.castShadow = true;
    g.add(seg);
    y += 1.72;
    leanX += 0.16 * (i + 1);
  }

  const crown = new THREE.Group();
  crown.position.set(leanX, y + 0.1, 0);
  // Coconuts tucked under fronds
  for (let c = 0; c < 3; c++) {
    const a = (c / 3) * Math.PI * 2;
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 6), nutMat);
    nut.position.set(Math.cos(a) * 0.28, -0.22, Math.sin(a) * 0.28);
    crown.add(nut);
  }
  for (let f = 0; f < 7; f++) {
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.68, 3.4, 4), f % 2 === 0 ? leafMat : leafHiMat);
    const angle = (f / 7) * Math.PI * 2;
    frond.rotation.order = 'YXZ';
    frond.rotation.y = angle;
    frond.rotation.x = 1.12 + (f % 2) * 0.14;
    frond.position.set(Math.sin(angle) * 1.25, 0.12, Math.cos(angle) * 1.25);
    crown.add(frond);
  }
  g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

/** Warm glowing iron brazier / torch post for harbor piers, camps & fortress ramparts */
export function buildHarborBrazier(): { group: THREE.Group; flame: THREE.Mesh } {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.45, metalness: 0.8 });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xffd27a,
    emissive: 0xff7b1c,
    emissiveIntensity: 2.2,
    roughness: 0.25,
  });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.35, 6), ironMat);
  post.position.y = 1.18;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.18, 0.34, 8), ironMat);
  bowl.position.y = 2.42;
  const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), flameMat);
  flame.scale.set(0.9, 1.45, 0.9);
  flame.position.y = 2.74;
  group.add(post, bowl, flame);
  return { group, flame };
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

/** Build a half-submerged tilted Shipwreck with broken mast, floating debris & golden salvage glint */
export function buildShipwreckModel(textures: ProceduralTextureSet): ShipwreckRig {
  const root = new THREE.Group();
  const wreckMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c20,
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.08,
    roughness: 0.92,
  });
  const tornSailMat = new THREE.MeshStandardMaterial({
    color: 0xb7a78a,
    roughness: 0.95,
    side: THREE.DoubleSide,
  });

  const hullGroup = new THREE.Group();
  hullGroup.rotation.z = 0.34;
  hullGroup.rotation.x = -0.22;
  const hull = new THREE.Mesh(createShipHullGeometry(12.8, 5.0, 2.0), wreckMat);
  hull.position.y = -0.55;
  const snappedMast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 7.6, 8), wreckMat);
  snappedMast.position.set(0.3, 3.2, 0.5);
  snappedMast.rotation.z = -0.32;
  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 6.2, 6), wreckMat);
  yard.rotation.z = Math.PI / 2 - 0.38;
  yard.position.set(0.9, 5.2, 0.7);
  const tatteredSail = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 3.2), tornSailMat);
  tatteredSail.position.set(1.1, 3.6, 0.9);
  tatteredSail.rotation.z = -0.25;
  hullGroup.add(hull, snappedMast, yard, tatteredSail);
  root.add(hullGroup);

  // Floating debris barrels & timber planks around wreck
  const debrisGroup = new THREE.Group();
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x5c3d24, roughness: 0.85 });
  const offsets: [number, number][] = [
    [-5.2, 3.4], [5.8, -2.6], [-4.6, -4.1], [4.2, 4.9],
  ];
  for (const [ox, oz] of offsets) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.9, 8), barrelMat);
    barrel.rotation.z = Math.PI / 2 - 0.25;
    barrel.position.set(ox, 0.12, oz);
    debrisGroup.add(barrel);
  }
  const plank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.45), wreckMat);
  plank.position.set(-2.2, 0.08, 6.2);
  plank.rotation.y = 0.5;
  debrisGroup.add(plank);
  root.add(debrisGroup);

  // Warm golden salvage glint visible from afar so players can spot shipwrecks on the horizon
  const beaconGlint = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshBasicMaterial({ color: 0xffdf75, transparent: true, opacity: 0.82 }),
  );
  beaconGlint.position.set(0.8, 7.6, 0.5);
  root.add(beaconGlint);

  return { root, beaconGlint, debrisGroup };
}

/** Build The Phantom Galleon spectral ghost ship with translucent emerald sails & eerie mist glow */
export function buildGhostShipModel(textures: ProceduralTextureSet): GhostShipRig {
  const root = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x162b2b,
    emissive: 0x0b4c42,
    emissiveIntensity: 0.65,
    map: textures.woodAlbedo,
    roughness: 0.55,
    metalness: 0.25,
    transparent: true,
    opacity: 0.9,
  });
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0x62ffd0,
    emissive: 0x1cd8a2,
    emissiveIntensity: 1.05,
    roughness: 0.4,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0x9bffdf,
    emissive: 0x26f5bc,
    emissiveIntensity: 2.2,
  });

  const hull = new THREE.Mesh(createShipHullGeometry(17.2, 6.4, 2.8), hullMat);
  hull.position.y = 0.4;
  const stern = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.7, 4.4), hullMat);
  stern.position.set(0, 2.55, -5.9);
  const mast1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 14.8, 8), hullMat);
  mast1.position.set(0, 8.6, 2.2);
  const mast2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 12.2, 8), hullMat);
  mast2.position.set(0, 7.2, -3.5);
  const sail1 = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 6.8), sailMat);
  sail1.position.set(0, 8.8, 2.6);
  const sail2 = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 5.4), sailMat);
  sail2.position.set(0, 7.6, -3.1);
  const pennant = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.15), sailMat);
  pennant.position.set(1.7, 15.8, 2.2);

  const bowLamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), lanternMat);
  bowLamp.position.set(0, 2.8, 8.6);
  const sternLamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), lanternMat);
  sternLamp.position.set(0, 4.1, -8.1);

  const auraMesh = new THREE.Mesh(
    new THREE.RingGeometry(4.5, 8.8, 24),
    new THREE.MeshBasicMaterial({
      color: 0x2cf2b8,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  auraMesh.rotation.x = -Math.PI / 2;
  auraMesh.position.y = 0.35;

  root.add(hull, stern, mast1, mast2, sail1, sail2, pennant, bowLamp, sternLamp, auraMesh);
  return { root, hullMat, sailMat, auraMesh, lanternMat };
}

/** Build The Golden Nautilus neutral trade brigantine with ivory/cobalt sails & deck crates */
export function buildMerchantVesselModel(textures: ProceduralTextureSet): MerchantVesselRig {
  const root = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x7c5432,
    map: textures.woodAlbedo,
    bumpMap: textures.woodBump,
    bumpScale: 0.06,
    roughness: 0.72,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1d4d7c,
    roughness: 0.45,
    metalness: 0.25,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe8b944,
    roughness: 0.28,
    metalness: 0.85,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffe9a6,
    emissive: 0xffb338,
    emissiveIntensity: 1.75,
  });

  const hull = new THREE.Mesh(createShipHullGeometry(15.2, 5.8, 2.5), hullMat);
  hull.position.y = 0.3;
  hull.castShadow = true;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.95, 0.36, 11.4), trimMat);
  stripe.position.set(0, 1.48, -0.2);
  const goldRail = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.16, 10.6), goldMat);
  goldRail.position.set(0, 1.98, -0.2);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.35, 3.8), hullMat);
  cabin.position.set(0, 2.25, -5.1);

  const mast1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 13.4, 8), hullMat);
  mast1.position.set(0, 7.9, 1.8);
  const mast2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 10.8, 8), hullMat);
  mast2.position.set(0, 6.6, -3.4);

  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xf4ebd4,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const sailMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 6.0), sailMat);
  sailMesh.position.set(0, 8.2, 2.2);
  const aftSail = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 4.8), sailMat);
  aftSail.position.set(0, 7.0, -3.0);

  const flagMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 1.05),
    new THREE.MeshStandardMaterial({ color: 0xe6b53a, side: THREE.DoubleSide }),
  );
  flagMesh.position.set(1.4, 14.3, 1.8);

  // Stacked merchant trade crates & warm golden lanterns
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x9b7242, roughness: 0.85 });
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1), crateMat);
  c1.position.set(-1.3, 2.0, 3.6);
  const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.8, 0.95), crateMat);
  c2.position.set(1.3, 1.95, 3.8);
  const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), lanternMat);
  lamp.position.set(0, 3.7, -7.1);

  root.add(hull, stripe, goldRail, cabin, mast1, mast2, sailMesh, aftSail, flagMesh, c1, c2, lamp);
  return { root, sailMesh, flagMesh, lanternMat };
}

/** Lightweight stylized coastal seabird with articulated wings */
export function buildSeabird(): SeabirdRig {
  const root = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.78 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x3b444d, roughness: 0.8 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xe6a232, roughness: 0.5 });

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.82, 6), whiteMat);
  body.rotation.x = Math.PI / 2;
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 5), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.z = 0.5;

  const makeWing = (sign: number) => {
    const wg = new THREE.Group();
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.26), whiteMat);
    inner.position.x = sign * 0.34;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.2), tipMat);
    tip.position.x = sign * 0.84;
    wg.add(inner, tip);
    return wg;
  };
  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);
  root.add(body, beak, leftWing, rightWing);
  return { root, leftWing, rightWing };
}

/** Lightweight coastal beach sand crab */
export function buildSandCrab(): THREE.Group {
  const g = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xc94228, roughness: 0.52 });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), shellMat);
  shell.scale.set(1.25, 0.55, 0.95);
  shell.position.y = 0.14;
  const clawL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), shellMat);
  clawL.position.set(-0.26, 0.16, 0.22);
  const clawR = clawL.clone();
  clawR.position.x = 0.26;
  g.add(shell, clawL, clawR);
  return g;
}

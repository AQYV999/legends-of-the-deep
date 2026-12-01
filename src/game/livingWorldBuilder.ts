import * as THREE from 'three';
import { HARBOR_FESTIVALS, MAX_CONCURRENT_WORLD_EVENTS } from './livingWorld';
import type {
  ActiveDirectorEvent,
  HarborFestivalId,
  LeviathanBossState,
} from './livingWorldTypes';

export const FESTIVAL_PAVILION_POS = { x: 8.4, y: 2.15, z: 18.8 };

export interface LeviathanRig {
  group: THREE.Group;
  head: THREE.Group;
  bodySegments: THREE.Mesh[];
  weakPointNodes: THREE.Mesh[];
  weakPointMat: THREE.MeshStandardMaterial;
  tentacles: THREE.Group[];
  surgeRing: THREE.Mesh;
  surgeRingMat: THREE.MeshBasicMaterial;
  bodyMat: THREE.MeshStandardMaterial;
}

export interface HarborFestivalRig {
  group: THREE.Group;
  lanternMat: THREE.MeshStandardMaterial;
  bannerMat: THREE.MeshStandardMaterial;
  beaconLight: THREE.PointLight;
  banners: THREE.Mesh[];
  lanterns: THREE.Mesh[];
}

export interface WorldEventBeaconNode {
  group: THREE.Group;
  pillar: THREE.Mesh;
  pillarMat: THREE.MeshBasicMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  propGroup: THREE.Group;
  lanternMat: THREE.MeshStandardMaterial;
}

/** Build World Boss A: The Leviathan (4-phase deep-ocean sea boss with 4 rising tentacles & weak points) */
export function buildLeviathanBossRig(scene: THREE.Scene): LeviathanRig {
  const group = new THREE.Group();
  group.visible = false;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x162c38,
    roughness: 0.42,
    metalness: 0.25,
    emissive: 0x06141c,
    emissiveIntensity: 0.3,
  });

  const ridgeMat = new THREE.MeshStandardMaterial({
    color: 0x264b5c,
    roughness: 0.48,
    metalness: 0.2,
  });

  const weakPointMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.4,
    roughness: 0.22,
    metalness: 0.1,
  });

  // Horned Leviathan Head
  const head = new THREE.Group();
  const skull = new THREE.Mesh(new THREE.ConeGeometry(3.4, 7.2, 7), bodyMat);
  skull.rotation.x = Math.PI / 2;
  skull.position.z = 5.4;
  head.add(skull);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.4, 4.6), ridgeMat);
  jaw.position.set(0, -1.0, 4.8);
  head.add(jaw);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.48, 8, 8), eyeMat);
    eye.position.set(side * 1.65, 0.7, 5.8);
    head.add(eye);

    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.4, 6), ridgeMat);
    horn.position.set(side * 1.9, 2.2, 3.6);
    horn.rotation.z = -side * 0.42;
    horn.rotation.x = -0.35;
    head.add(horn);
  }
  group.add(head);

  // Segmented armored spine + glowing weak-point plates
  const bodySegments: THREE.Mesh[] = [];
  const weakPointNodes: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const rad = Math.max(1.3, 3.2 - i * 0.38);
    const seg = new THREE.Mesh(new THREE.SphereGeometry(rad, 10, 8), bodyMat);
    seg.scale.set(1.05, 0.88, 1.35);
    seg.position.set(0, 0.2 - i * 0.12, 1.4 - i * 3.8);
    group.add(seg);
    bodySegments.push(seg);

    if (i < 3) {
      const wp = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), weakPointMat);
      wp.position.set(0, rad * 0.95 + 0.55, 1.4 - i * 3.8);
      group.add(wp);
      weakPointNodes.push(wp);
    }
  }

  // 4 Articulated Sea Tentacles surrounding the Leviathan
  const tentacles: THREE.Group[] = [];
  const tentacleAngles = [0.7, 2.35, -0.7, -2.35];
  for (let t = 0; t < tentacleAngles.length; t++) {
    const tGroup = new THREE.Group();
    const ang = tentacleAngles[t];
    tGroup.position.set(Math.cos(ang) * 9.5, -1.4, Math.sin(ang) * 9.5);

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.25, 6.2, 7), bodyMat);
    lower.position.y = 3.1;
    tGroup.add(lower);

    const upper = new THREE.Mesh(new THREE.ConeGeometry(0.72, 5.4, 7), ridgeMat);
    upper.position.set(0, 8.2, 0.4);
    upper.rotation.x = 0.25;
    tGroup.add(upper);

    group.add(tGroup);
    tentacles.push(tGroup);
  }

  // Expanding Water Surge Telegraph Ring
  const surgeRingMat = new THREE.MeshBasicMaterial({
    color: 0x38e8d6,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const surgeRing = new THREE.Mesh(new THREE.RingGeometry(4.5, 6.4, 32), surgeRingMat);
  surgeRing.rotation.x = -Math.PI / 2;
  surgeRing.position.y = 0.35;
  group.add(surgeRing);

  scene.add(group);
  return {
    group,
    head,
    bodySegments,
    weakPointNodes,
    weakPointMat,
    tentacles,
    surgeRing,
    surgeRingMat,
    bodyMat,
  };
}

/** Update Leviathan 3D visuals from its pure 4-phase state */
export function syncLeviathanBossRig(
  rig: LeviathanRig,
  boss: LeviathanBossState,
  elapsedTime: number,
): void {
  rig.group.visible = boss.active && boss.alive;
  if (!rig.group.visible) return;

  rig.group.position.set(boss.x, boss.y, boss.z);
  rig.group.rotation.y = boss.heading;

  // Hit flash
  rig.bodyMat.emissive.setHex(boss.hitFlash > 0 ? 0xff7043 : 0x06141c);
  rig.bodyMat.emissiveIntensity = boss.hitFlash > 0 ? 0.95 : 0.3;

  // Undulate body segments like a living deep-sea titan
  rig.bodySegments.forEach((seg, idx) => {
    seg.position.x = Math.sin(elapsedTime * 2.8 - idx * 0.75) * (0.45 + idx * 0.22);
    seg.position.y = 0.2 + Math.cos(elapsedTime * 2.2 - idx * 0.65) * 0.45;
  });

  // Glowing dorsal weak points pulse dramatically in Phase 3 & Phase 4
  const wpGlow = boss.weakPointExposed
    ? 1.2 + Math.sin(elapsedTime * 10) * 0.55
    : 0.15;
  rig.weakPointMat.emissive.setHex(boss.weakPointExposed ? 0xffbe0b : 0x475569);
  rig.weakPointMat.color.setHex(boss.weakPointExposed ? 0xff5a36 : 0x334155);
  rig.weakPointMat.emissiveIntensity = wpGlow;
  rig.weakPointNodes.forEach((wp, idx) => {
    const scale = boss.weakPointExposed ? 1.25 + Math.sin(elapsedTime * 8 + idx) * 0.2 : 0.7;
    wp.scale.setScalar(scale);
    wp.rotation.y = elapsedTime * 2.2 + idx;
  });

  // Rise & whip tentacles during Tentacle Surge / Abyssal Frenzy
  rig.tentacles.forEach((tGroup, idx) => {
    const baseY = -6.2 + boss.tentaclesRaised * 6.4;
    tGroup.position.y = baseY + Math.sin(elapsedTime * 3.8 + idx * 1.4) * 0.5;
    tGroup.rotation.z = Math.sin(elapsedTime * 3.2 + idx * 1.7) * (0.18 + boss.tentaclesRaised * 0.28);
    tGroup.rotation.x = Math.cos(elapsedTime * 2.7 + idx) * 0.2;
  });

  // Expanding water surge ring telegraph
  if (boss.surgeWaveProgress > 0.02) {
    rig.surgeRing.visible = true;
    const s = 1 + boss.surgeWaveProgress * 4.8;
    rig.surgeRing.scale.set(s, s, 1);
    rig.surgeRingMat.opacity = Math.max(0, (1 - boss.surgeWaveProgress) * 0.72);
    rig.surgeRingMat.color.setHex(boss.phase === 'abyssal_frenzy' ? 0xf43f5e : 0x38e8d6);
  } else {
    rig.surgeRing.visible = false;
  }
}

/** Build Tortuga Harbor Festival 3D Lantern Pavilion, String Lights & Banners */
export function buildHarborFestivalRig(scene: THREE.Scene): HarborFestivalRig {
  const group = new THREE.Group();
  group.position.set(FESTIVAL_PAVILION_POS.x, FESTIVAL_PAVILION_POS.y, FESTIVAL_PAVILION_POS.z);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3c22, roughness: 0.85 });
  const bannerMat = new THREE.MeshStandardMaterial({
    color: 0xd99329,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0xffb84d,
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });

  // Two decorative timber archway posts on the Tortuga pier
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.1, 7), woodMat);
    post.position.set(0, 2.05, side * 2.1);
    group.add(post);
  }

  // Crossbeam arch
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 4.6), woodMat);
  beam.position.set(0, 4.0, 0);
  group.add(beam);

  // Festive hanging banners
  const banners: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const zPos = -1.5 + i * 1.0;
    const banner = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 4), bannerMat);
    banner.rotation.z = Math.PI;
    banner.position.set(0.14, 3.45, zPos);
    group.add(banner);
    banners.push(banner);
  }

  // Glowing harbor festival paper lanterns hung directly under the timber archway crossbeam
  const lanterns: THREE.Mesh[] = [];
  const lanternOffsets: Array<[number, number, number]> = [
    [0, 3.55, -1.85],
    [0, 3.45, -0.62],
    [0, 3.45, 0.62],
    [0, 3.55, 1.85],
  ];
  const cordMat = new THREE.MeshStandardMaterial({ color: 0x3b2615, roughness: 0.9 });
  for (const [lx, ly, lz] of lanternOffsets) {
    const cordHeight = Math.max(0.15, 3.96 - (ly + 0.24));
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, cordHeight, 5),
      cordMat,
    );
    cord.position.set(lx, ly + 0.24 + cordHeight * 0.5, lz);
    group.add(cord);

    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), lanternMat);
    lantern.scale.set(1, 1.28, 1);
    lantern.position.set(lx, ly, lz);
    group.add(lantern);
    lanterns.push(lantern);
  }

  // Festival table & celebratory chalice centerpiece
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 1.8), woodMat);
  table.position.set(0.7, 0.42, 0);
  group.add(table);

  const chalice = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.1, 0.42, 8),
    new THREE.MeshStandardMaterial({ color: 0xf5c542, metalness: 0.75, roughness: 0.25 }),
  );
  chalice.position.set(0.7, 1.05, 0);
  group.add(chalice);

  const beaconLight = new THREE.PointLight(0xffb84d, 4.5, 22, 1.6);
  beaconLight.position.set(0, 3.3, 0);
  group.add(beaconLight);

  scene.add(group);
  return {
    group,
    lanternMat,
    bannerMat,
    beaconLight,
    banners,
    lanterns,
  };
}

export function syncHarborFestivalRig(
  rig: HarborFestivalRig,
  activeFestivalId: HarborFestivalId | null,
  elapsedTime: number,
): void {
  rig.group.visible = activeFestivalId !== null;
  if (!activeFestivalId) return;

  const cfg = HARBOR_FESTIVALS[activeFestivalId];
  rig.lanternMat.color.set(cfg.lanternHex);
  rig.lanternMat.emissive.set(cfg.lanternHex);
  rig.bannerMat.color.set(cfg.bannerHex);
  rig.beaconLight.color.set(cfg.lanternHex);
  rig.beaconLight.intensity = 4.2 + Math.sin(elapsedTime * 3.1) * 0.7;

  rig.banners.forEach((b, idx) => {
    b.rotation.x = Math.sin(elapsedTime * 2.6 + idx * 0.8) * 0.18;
  });
}

/** Build reusable pool of 3D open-ocean world event encounter beacons (prevents leaks/churn) */
export function buildWorldEventBeaconPool(scene: THREE.Scene): WorldEventBeaconNode[] {
  const pool: WorldEventBeaconNode[] = [];
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x4b3422, roughness: 0.88 });
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xd9cbb0,
    roughness: 0.8,
    side: THREE.DoubleSide,
  });

  for (let i = 0; i < MAX_CONCURRENT_WORLD_EVENTS; i++) {
    const group = new THREE.Group();
    group.visible = false;

    const pillarMat = new THREE.MeshBasicMaterial({
      color: 0xf5b841,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.2, 42, 10, 1, true), pillarMat);
    pillar.position.y = 21;
    group.add(pillar);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf5b841,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(8.5, 10.5, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.55;
    group.add(ring);

    // Floating maritime encounter prop (derelict/convoy buoy raft + lantern)
    const propGroup = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.5, 8.2), hullMat);
    hull.position.y = 0.25;
    propGroup.add(hull);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 7.2, 6), hullMat);
    mast.position.set(0, 3.8, 0);
    propGroup.add(mast);

    const sail = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.2), sailMat);
    sail.position.set(0, 4.4, 0.2);
    propGroup.add(sail);

    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xffd86b,
      emissive: 0xffb84d,
      emissiveIntensity: 1.5,
    });
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), lanternMat);
    lantern.position.set(0, 7.5, 0);
    propGroup.add(lantern);

    group.add(propGroup);
    scene.add(group);

    pool.push({
      group,
      pillar,
      pillarMat,
      ring,
      ringMat,
      propGroup,
      lanternMat,
    });
  }

  return pool;
}

export function syncWorldEventBeaconPool(
  pool: WorldEventBeaconNode[],
  events: ActiveDirectorEvent[],
  elapsedTime: number,
): void {
  for (let i = 0; i < pool.length; i++) {
    const node = pool[i];
    const ev = events[i];
    if (!ev || ev.completed) {
      node.group.visible = false;
      continue;
    }
    node.group.visible = true;
    node.group.position.set(ev.x, 0, ev.z);
    node.pillarMat.color.set(ev.beaconHex);
    node.ringMat.color.set(ev.beaconHex);
    node.lanternMat.color.set(ev.beaconHex);
    node.lanternMat.emissive.set(ev.beaconHex);

    const pulse = 1 + Math.sin(elapsedTime * 3.0 + i) * 0.14;
    node.ring.scale.set(pulse, pulse, 1);
    node.propGroup.position.y = Math.sin(elapsedTime * 1.9 + i) * 0.35;
    node.propGroup.rotation.z = Math.sin(elapsedTime * 1.4 + i) * 0.08;
    node.propGroup.rotation.y = elapsedTime * 0.2 + i;
  }
}

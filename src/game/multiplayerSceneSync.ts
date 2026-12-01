import * as THREE from 'three';
import type {
  NetPlayerState,
  NetShipState,
  PlayerAnimState,
} from '../shared/multiplayerTypes';
import {
  buildPirateCharacter,
  buildPlayerShip,
  type PirateCharacterRig,
  type PlayerShipRig,
} from './models';
import { getWaveHeight } from './simulation';
import type { ProceduralTextureSet } from './textures';

interface RemotePlayerEntry {
  playerId: string;
  rig: PirateCharacterRig;
  nameplate: THREE.Sprite;
  labelKey: string;
  targetPos: THREE.Vector3;
  targetHeading: number;
  anim: PlayerAnimState;
  connected: boolean;
  alive: boolean;
}

interface RemoteShipEntry {
  shipId: string;
  rig: PlayerShipRig;
  nameplate: THREE.Sprite;
  labelKey: string;
  targetX: number;
  targetZ: number;
  targetHeading: number;
  sailDeployment: number;
  hullRatio: number;
}

const REMOTE_COAT_PALETTE = [0x244968, 0x7b2d26, 0x265c42, 0x5c366b, 0x805121, 0x2b5d69];

function hashColorIndex(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) | 0;
  }
  return Math.abs(h) % REMOTE_COAT_PALETTE.length;
}

function createNameplateSprite(title: string, subtitle: string, accentColor: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 84;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Dark nautical placard
    ctx.fillStyle = 'rgba(11, 18, 28, 0.84)';
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3;
    const r = 10;
    const w = 304;
    const h = 68;
    const x = 8;
    const y = 8;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fbf0d8';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title.slice(0, 22), canvas.width / 2, 30);

    ctx.fillStyle = accentColor;
    ctx.font = '600 16px sans-serif';
    ctx.fillText(subtitle.slice(0, 28), canvas.width / 2, 56);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.15, 0.56, 1);
  return sprite;
}

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
      if (obj instanceof THREE.Mesh && obj.geometry) {
        obj.geometry.dispose();
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        if ('map' in m && m.map instanceof THREE.Texture) {
          // Only dispose canvas nameplate textures, never shared procedural textures
          if (obj instanceof THREE.Sprite) {
            m.map.dispose();
          }
        }
        m.dispose();
      }
    }
  });
}

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

/**
 * Manages synchronized 3D remote pirate characters, remote crew ships, and floating nameplates
 * inside the Three.js scene while connected to a Shared Ocean multiplayer session.
 */
export class MultiplayerSceneSync {
  private readonly scene: THREE.Scene;
  private readonly textures: ProceduralTextureSet;
  private readonly remotePlayers = new Map<string, RemotePlayerEntry>();
  private readonly remoteShips = new Map<string, RemoteShipEntry>();

  constructor(scene: THREE.Scene, textures: ProceduralTextureSet) {
    this.scene = scene;
    this.textures = textures;
  }

  public syncEntities(
    selfPlayerId: string,
    selfCrewId: string | null,
    selfShipId: string | null,
    players: NetPlayerState[],
    ships: NetShipState[],
  ): void {
    // 1. Sync Remote Players
    const seenPlayers = new Set<string>();
    for (const p of players) {
      if (p.playerId === selfPlayerId) continue;
      seenPlayers.add(p.playerId);

      const isCrewmate = Boolean(selfCrewId && p.crewId === selfCrewId);
      const accent = !p.connected ? '#94a3b8' : isCrewmate ? '#5eead4' : '#f87171';
      const subtitle = !p.connected
        ? 'Reconnecting...'
        : isCrewmate
          ? `Crew · ${p.role.replace('_', ' ')}`
          : `Lv.${p.level} Rival Captain`;
      const labelKey = `${p.captainName}|${subtitle}|${accent}`;

      let entry = this.remotePlayers.get(p.playerId);
      if (!entry) {
        const coatColor = isCrewmate
          ? 0x1f5a6b
          : REMOTE_COAT_PALETTE[hashColorIndex(p.playerId)];
        const rig = buildPirateCharacter(this.textures, {
          coatColor,
          hatColor: 0x1b1511,
          sashColor: isCrewmate ? 0x38bdf8 : 0xd9483b,
        });
        rig.root.position.set(p.x, p.y, p.z);
        rig.root.rotation.y = p.heading;
        const nameplate = createNameplateSprite(p.captainName, subtitle, accent);
        nameplate.position.set(0, 2.45, 0);
        rig.root.add(nameplate);
        this.scene.add(rig.root);

        entry = {
          playerId: p.playerId,
          rig,
          nameplate,
          labelKey,
          targetPos: new THREE.Vector3(p.x, p.y, p.z),
          targetHeading: p.heading,
          anim: p.anim,
          connected: p.connected,
          alive: p.alive,
        };
        this.remotePlayers.set(p.playerId, entry);
      } else {
        entry.targetPos.set(p.x, p.y, p.z);
        entry.targetHeading = p.heading;
        entry.anim = p.anim;
        entry.connected = p.connected;
        entry.alive = p.alive;
        if (entry.labelKey !== labelKey) {
          entry.rig.root.remove(entry.nameplate);
          disposeObject3D(entry.nameplate);
          entry.nameplate = createNameplateSprite(p.captainName, subtitle, accent);
          entry.nameplate.position.set(0, 2.45, 0);
          entry.rig.root.add(entry.nameplate);
          entry.labelKey = labelKey;
        }
      }
      entry.rig.root.visible = p.alive;
    }

    for (const [pid, entry] of this.remotePlayers.entries()) {
      if (!seenPlayers.has(pid)) {
        this.scene.remove(entry.rig.root);
        disposeObject3D(entry.rig.root);
        this.remotePlayers.delete(pid);
      }
    }

    // 2. Sync Remote Ships (every ship except our own crew's active vessel)
    const seenShips = new Set<string>();
    for (const sh of ships) {
      if (sh.shipId === selfShipId) continue;
      seenShips.add(sh.shipId);

      const isCrewShip = Boolean(selfCrewId && sh.crewId === selfCrewId);
      const accent = isCrewShip ? '#5eead4' : '#f59e0b';
      const subtitle = `${sh.shipClass.toUpperCase()} · Hull ${Math.round(sh.hull)}/${sh.maxHull}`;
      const labelKey = `${sh.name}|${subtitle}|${accent}`;

      let entry = this.remoteShips.get(sh.shipId);
      if (!entry) {
        const rig = buildPlayerShip(this.textures, {
          sails: 'sails_crimson',
          hull: 'hull_ironclad',
          cannons: 'cannons_brass',
          flag: 'flag_kraken',
          outfit: 'outfit_captain',
          shipClass: sh.shipClass,
          ownedShipClasses: [sh.shipClass],
          storage: 'storage_basic',
          figurehead: 'figurehead_none',
          ownedIds: [],
        });
        rig.root.position.set(sh.x, 0, sh.z);
        rig.root.rotation.y = sh.heading;
        const nameplate = createNameplateSprite(sh.name, subtitle, accent);
        nameplate.position.set(0, 12.6, 0);
        nameplate.scale.set(6.4, 1.65, 1);
        rig.root.add(nameplate);
        this.scene.add(rig.root);

        entry = {
          shipId: sh.shipId,
          rig,
          nameplate,
          labelKey,
          targetX: sh.x,
          targetZ: sh.z,
          targetHeading: sh.heading,
          sailDeployment: sh.sailDeployment,
          hullRatio: sh.hull / Math.max(1, sh.maxHull),
        };
        this.remoteShips.set(sh.shipId, entry);
      } else {
        entry.targetX = sh.x;
        entry.targetZ = sh.z;
        entry.targetHeading = sh.heading;
        entry.sailDeployment = sh.sailDeployment;
        entry.hullRatio = sh.hull / Math.max(1, sh.maxHull);
        if (entry.labelKey !== labelKey) {
          entry.rig.root.remove(entry.nameplate);
          disposeObject3D(entry.nameplate);
          entry.nameplate = createNameplateSprite(sh.name, subtitle, accent);
          entry.nameplate.position.set(0, 12.6, 0);
          entry.nameplate.scale.set(6.4, 1.65, 1);
          entry.rig.root.add(entry.nameplate);
          entry.labelKey = labelKey;
        }
      }
      entry.rig.root.visible = !sh.sunk;
    }

    for (const [sid, entry] of this.remoteShips.entries()) {
      if (!seenShips.has(sid)) {
        this.scene.remove(entry.rig.root);
        disposeObject3D(entry.rig.root);
        this.remoteShips.delete(sid);
      }
    }
  }

  public update(dt: number, elapsed: number, stormFactor: number): void {
    const posAlpha = 1 - Math.exp(-10 * dt);
    const shipAlpha = 1 - Math.exp(-7 * dt);

    for (const entry of this.remotePlayers.values()) {
      const root = entry.rig.root;
      const dist = root.position.distanceTo(entry.targetPos);
      if (dist > 35) {
        root.position.copy(entry.targetPos);
      } else {
        root.position.lerp(entry.targetPos, posAlpha);
      }
      root.rotation.y = lerpAngle(root.rotation.y, entry.targetHeading, posAlpha);

      // Animate remote limbs cleanly according to synced animation state
      const isMoving =
        entry.anim === 'walk' ||
        entry.anim === 'sprint' ||
        entry.anim === 'swim' ||
        entry.anim === 'dive';
      const freq = entry.anim === 'sprint' ? 11 : 7.5;
      const swing = isMoving ? Math.sin(elapsed * freq) * 0.58 : 0;
      entry.rig.leftLeg.rotation.x = swing;
      entry.rig.rightLeg.rotation.x = -swing;
      if (entry.anim === 'helm') {
        entry.rig.leftArm.rotation.x = -1.05;
        entry.rig.rightArm.rotation.x = -1.05;
      } else if (entry.anim === 'attack') {
        entry.rig.rightArm.rotation.x = -1.35 + Math.sin(elapsed * 18) * 0.45;
        entry.rig.leftArm.rotation.x = -0.35;
      } else {
        entry.rig.leftArm.rotation.x = -swing * 0.7;
        entry.rig.rightArm.rotation.x = swing * 0.7;
      }
    }

    for (const entry of this.remoteShips.values()) {
      const root = entry.rig.root;
      const waveY = getWaveHeight(entry.targetX, entry.targetZ, elapsed, stormFactor);
      const dist = Math.hypot(root.position.x - entry.targetX, root.position.z - entry.targetZ);
      if (dist > 45) {
        root.position.set(entry.targetX, waveY, entry.targetZ);
      } else {
        root.position.x += (entry.targetX - root.position.x) * shipAlpha;
        root.position.z += (entry.targetZ - root.position.z) * shipAlpha;
        root.position.y = waveY;
      }
      root.rotation.y = lerpAngle(root.rotation.y, entry.targetHeading, shipAlpha);
      root.rotation.z = Math.sin(elapsed * 1.4 + entry.targetX * 0.05) * 0.04;
      root.rotation.x = Math.cos(elapsed * 1.1 + entry.targetZ * 0.05) * 0.025;

      const sailScaleY = 0.14 + entry.sailDeployment * 0.86;
      entry.rig.sailPivot.scale.y = sailScaleY;
      entry.rig.sailPivot.scale.z = 0.55 + entry.sailDeployment * 0.65;
      entry.rig.jibSailMesh.visible = entry.sailDeployment > 0.06;
    }
  }

  public clearAll(): void {
    for (const entry of this.remotePlayers.values()) {
      this.scene.remove(entry.rig.root);
      disposeObject3D(entry.rig.root);
    }
    this.remotePlayers.clear();

    for (const entry of this.remoteShips.values()) {
      this.scene.remove(entry.rig.root);
      disposeObject3D(entry.rig.root);
    }
    this.remoteShips.clear();
  }
}

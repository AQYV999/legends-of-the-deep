import * as THREE from 'three';

export interface ProceduralTextureSet {
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  stoneAlbedo: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  sandAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  slashArc: THREE.CanvasTexture;
  sailTextures: Record<string, THREE.CanvasTexture>;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function createWoodTextures(maxAniso: number): { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(256, 256);
  const [bc, bctx] = makeCanvas(256, 256);

  ctx.fillStyle = '#744c2d';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);

  const planks = 6;
  const plankH = 256 / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * plankH;
    const toneShift = ((i * 19) % 24) - 12;
    ctx.fillStyle = `rgb(${116 + toneShift}, ${76 + Math.round(toneShift * 0.7)}, ${45 + Math.round(toneShift * 0.4)})`;
    ctx.fillRect(0, y + 2, 256, plankH - 3);

    // Subtle grain lines
    for (let g = 0; g < 18; g++) {
      const gy = y + 3 + Math.random() * (plankH - 6);
      ctx.strokeStyle = `rgba(38, 22, 11, ${0.12 + Math.random() * 0.14})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(85, gy + (Math.random() - 0.5) * 4, 170, gy + (Math.random() - 0.5) * 4, 256, gy);
      ctx.stroke();

      bctx.strokeStyle = `rgba(195, 195, 195, 0.25)`;
      bctx.beginPath();
      bctx.moveTo(0, gy);
      bctx.lineTo(256, gy);
      bctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = '#2c190c';
    ctx.fillRect(0, y, 256, 2.5);
    bctx.fillStyle = '#181818';
    bctx.fillRect(0, y, 256, 3);

    // Nail heads
    const seamX = ((i * 73 + 40) % 200) + 28;
    ctx.fillStyle = '#1e1612';
    ctx.fillRect(seamX, y, 2, plankH);
    ctx.beginPath();
    ctx.arc(seamX - 6, y + 8, 2, 0, Math.PI * 2);
    ctx.arc(seamX + 8, y + plankH - 8, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  const albedo = new THREE.CanvasTexture(c);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.anisotropy = maxAniso;

  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = maxAniso;

  return { albedo, bump };
}

function createStoneTextures(maxAniso: number): { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(256, 256);
  const [bc, bctx] = makeCanvas(256, 256);

  ctx.fillStyle = '#565c61';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#303030';
  bctx.fillRect(0, 0, 256, 256);

  const rows = 6;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 32;
    const cols = 4;
    const colW = 256 / cols;
    for (let col = -1; col <= cols; col++) {
      const bx = col * colW + offset;
      const by = r * rowH;
      const shade = 92 + ((r * 23 + col * 37) & 31);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade - 4})`;
      ctx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);
      // Occasional moss tint
      if ((r + col) % 5 === 0) {
        ctx.fillStyle = 'rgba(66, 98, 58, 0.22)';
        ctx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);
      }
      bctx.fillStyle = `rgb(${155 + ((r * 17 + col * 11) & 40)}, ${155 + ((r * 17 + col * 11) & 40)}, ${155 + ((r * 17 + col * 11) & 40)})`;
      bctx.fillRect(bx + 3, by + 3, colW - 6, rowH - 6);
    }
  }

  const albedo = new THREE.CanvasTexture(c);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.anisotropy = maxAniso;

  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = maxAniso;

  return { albedo, bump };
}

function createSandTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#d7be8c';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const bright = Math.random() > 0.5;
    ctx.fillStyle = bright ? 'rgba(255,244,214,0.16)' : 'rgba(138,108,65,0.15)';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAniso;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(6, 10, 14, 0.72)');
  grad.addColorStop(0.6, 'rgba(6, 10, 14, 0.28)');
  grad.addColorStop(1, 'rgba(6, 10, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSlashArcTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.save();
  ctx.translate(64, 64);
  const grad = ctx.createRadialGradient(0, 0, 26, 0, 0, 62);
  grad.addColorStop(0, 'rgba(255, 240, 190, 0)');
  grad.addColorStop(0.55, 'rgba(255, 244, 210, 0.78)');
  grad.addColorStop(0.85, 'rgba(255, 210, 110, 0.92)');
  grad.addColorStop(1, 'rgba(255, 210, 110, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 60, -Math.PI * 0.72, Math.PI * 0.12);
  ctx.arc(0, 0, 32, Math.PI * 0.12, -Math.PI * 0.72, true);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSailTexture(
  baseColor: string,
  stripeColor: string,
  emblem: 'compass' | 'crimson' | 'sovereign' | 'enemy',
  maxAniso: number,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  // Woven sail cloth seams
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.lineWidth = 2;
  for (let y = 32; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Border bands
  ctx.fillStyle = stripeColor;
  ctx.fillRect(0, 10, 256, 12);
  ctx.fillRect(0, 234, 256, 12);

  // Emblem in center
  ctx.save();
  ctx.translate(128, 128);
  if (emblem === 'compass') {
    ctx.strokeStyle = '#332518';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#b47d2a';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -56);
      ctx.lineTo(11, -11);
      ctx.lineTo(0, 0);
      ctx.lineTo(-11, -11);
      ctx.closePath();
      ctx.fill();
    }
  } else if (emblem === 'crimson') {
    ctx.fillStyle = '#f2dec0';
    ctx.beginPath();
    ctx.moveTo(0, -58);
    ctx.lineTo(18, -14);
    ctx.lineTo(60, 0);
    ctx.lineTo(18, 14);
    ctx.lineTo(0, 58);
    ctx.lineTo(-18, 14);
    ctx.lineTo(-60, 0);
    ctx.lineTo(-18, -14);
    ctx.closePath();
    ctx.fill();
  } else if (emblem === 'sovereign') {
    ctx.strokeStyle = '#f2c35a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f2c35a';
    ctx.beginPath();
    ctx.moveTo(-40, 24);
    ctx.lineTo(-28, -28);
    ctx.lineTo(0, -4);
    ctx.lineTo(28, -28);
    ctx.lineTo(40, 24);
    ctx.closePath();
    ctx.fill();
  } else {
    // Stylized rival marauder cross-blades emblem
    ctx.strokeStyle = '#e8d8c4';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-48, -48);
    ctx.lineTo(48, 48);
    ctx.moveTo(48, -48);
    ctx.lineTo(-48, 48);
    ctx.stroke();
    ctx.fillStyle = '#e8d8c4';
    ctx.beginPath();
    ctx.arc(0, -4, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1718';
    ctx.beginPath();
    ctx.arc(-9, -6, 5, 0, Math.PI * 2);
    ctx.arc(9, -6, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const wood = createWoodTextures(maxAniso);
  const stone = createStoneTextures(maxAniso);
  const sandAlbedo = createSandTexture(maxAniso);
  const contactShadow = createContactShadowTexture();
  const slashArc = createSlashArcTexture();

  const sailTextures: Record<string, THREE.CanvasTexture> = {
    sails_basic: createSailTexture('#efe5cf', '#b59460', 'compass', maxAniso),
    sails_crimson: createSailTexture('#8f2320', '#e4c288', 'crimson', maxAniso),
    sails_sovereign: createSailTexture('#183354', '#e5b84b', 'sovereign', maxAniso),
    enemy: createSailTexture('#1e191b', '#7d1e1c', 'enemy', maxAniso),
  };

  return {
    woodAlbedo: wood.albedo,
    woodBump: wood.bump,
    stoneAlbedo: stone.albedo,
    stoneBump: stone.bump,
    sandAlbedo,
    contactShadow,
    slashArc,
    sailTextures,
    dispose: () => {
      wood.albedo.dispose();
      wood.bump.dispose();
      stone.albedo.dispose();
      stone.bump.dispose();
      sandAlbedo.dispose();
      contactShadow.dispose();
      slashArc.dispose();
      Object.values(sailTextures).forEach((t) => t.dispose());
    },
  };
}

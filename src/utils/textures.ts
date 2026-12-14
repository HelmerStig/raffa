import * as THREE from 'three';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Large-format honed dark marble / basalt floor slabs (ingresso & right zone in ambiente1.jpg)
 */
export function createSlateFloorTextures(repeatX = 3.5, repeatY = 3.5): PBRTextureSet {
  const size = 1024;
  const [diffCanvas, ctx] = createCanvas(size, size);
  const [bumpCanvas, bCtx] = createCanvas(size, size);
  const [roughCanvas, rCtx] = createCanvas(size, size);
  const rand = seededRandom(42);

  // Base grout
  ctx.fillStyle = '#1b1e22';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#202020';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d0d0d0';
  rCtx.fillRect(0, 0, size, size);

  const tiles = 2;
  const tileSize = size / tiles;
  const grout = 5;

  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const x0 = tx * tileSize + grout / 2;
      const y0 = ty * tileSize + grout / 2;
      const w = tileSize - grout;
      const h = tileSize - grout;

      const baseTone = 46 + Math.floor(rand() * 14);
      const grad = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
      grad.addColorStop(0, `rgb(${baseTone}, ${baseTone + 4}, ${baseTone + 9})`);
      grad.addColorStop(0.5, `rgb(${baseTone - 4}, ${baseTone}, ${baseTone + 5})`);
      grad.addColorStop(1, `rgb(${baseTone + 3}, ${baseTone + 6}, ${baseTone + 10})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x0, y0, w, h);

      const roughTone = 85 + Math.floor(rand() * 30);
      rCtx.fillStyle = `rgb(${roughTone}, ${roughTone}, ${roughTone})`;
      rCtx.fillRect(x0, y0, w, h);

      bCtx.fillStyle = '#c8c8c8';
      bCtx.fillRect(x0, y0, w, h);

      // Subtle dark marble cloudy veins & mineral patches
      for (let i = 0; i < 45; i++) {
        const px = x0 + rand() * w;
        const py = y0 + rand() * h;
        const rad = 14 + rand() * 52;
        const light = rand() > 0.5 ? 255 : 12;
        ctx.fillStyle = `rgba(${light}, ${light + 2}, ${light + 5}, ${0.016 + rand() * 0.025})`;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();

        const rVal = rand() > 0.5 ? 120 : 52;
        rCtx.fillStyle = `rgba(${rVal}, ${rVal}, ${rVal}, 0.14)`;
        rCtx.beginPath();
        rCtx.arc(px, py, rad, 0, Math.PI * 2);
        rCtx.fill();
      }

      // Delicate honed dark marble calcite veins (Pietra Grey / Grigio Carnico look)
      for (let v = 0; v < 5; v++) {
        const startX = x0 + rand() * w;
        const startY = y0 + rand() * h;
        ctx.strokeStyle = `rgba(215, 222, 228, ${0.06 + rand() * 0.09})`;
        ctx.lineWidth = 0.8 + rand() * 1.6;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        let cx = startX;
        let cy = startY;
        for (let s = 0; s < 5; s++) {
          cx = Math.max(x0 + 4, Math.min(x0 + w - 4, cx + (rand() - 0.5) * 140));
          cy = Math.max(y0 + 4, Math.min(y0 + h - 4, cy + (rand() - 0.5) * 140));
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }

      // Fine crystalline flecks
      for (let i = 0; i < 220; i++) {
        const px = x0 + rand() * w;
        const py = y0 + rand() * h;
        const sz = 1 + rand() * 2.2;
        const v = 90 + Math.floor(rand() * 90);
        ctx.fillStyle = `rgba(${v}, ${v + 4}, ${v + 8}, ${0.08 + rand() * 0.12})`;
        ctx.fillRect(px, py, sz, sz);
      }
    }
  }

  return {
    map: configureTexture(diffCanvas, repeatX, repeatY, true),
    bumpMap: configureTexture(bumpCanvas, repeatX, repeatY, false),
    roughnessMap: configureTexture(roughCanvas, repeatX, repeatY, false),
  };
}

/**
 * Light brushed oak plank floor (living area in ambiente1.jpg)
 */
export function createOakFloorTextures(repeatX = 2.6, repeatY = 2.6): PBRTextureSet {
  const size = 1024;
  const [diffCanvas, ctx] = createCanvas(size, size);
  const [bumpCanvas, bCtx] = createCanvas(size, size);
  const [roughCanvas, rCtx] = createCanvas(size, size);
  const rand = seededRandom(108);

  const plankRows = 8;
  const plankH = size / plankRows;

  ctx.fillStyle = '#b9a690';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#c8c8c8';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#9e9e9e';
  rCtx.fillRect(0, 0, size, size);

  for (let row = 0; row < plankRows; row++) {
    const y = row * plankH;
    const jointX = Math.floor((0.2 + rand() * 0.6) * size);
    const segments = [
      { x: 0, w: jointX },
      { x: jointX, w: size - jointX },
    ];

    for (const seg of segments) {
      const r = 186 + Math.floor(rand() * 26);
      const g = 166 + Math.floor(rand() * 24);
      const b = 144 + Math.floor(rand() * 22);
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(seg.x, y, seg.w, plankH);

      const rough = 135 + Math.floor(rand() * 35);
      rCtx.fillStyle = `rgb(${rough}, ${rough}, ${rough})`;
      rCtx.fillRect(seg.x, y, seg.w, plankH);

      for (let i = 0; i < 34; i++) {
        const gy = y + rand() * plankH;
        const alpha = 0.04 + rand() * 0.08;
        const dark = rand() > 0.35;
        ctx.strokeStyle = dark
          ? `rgba(110, 88, 65, ${alpha})`
          : `rgba(232, 220, 204, ${alpha})`;
        ctx.lineWidth = 1 + rand() * 2.4;
        ctx.beginPath();
        ctx.moveTo(seg.x, gy);
        ctx.bezierCurveTo(
          seg.x + seg.w * 0.33,
          gy + (rand() - 0.5) * 6,
          seg.x + seg.w * 0.66,
          gy + (rand() - 0.5) * 6,
          seg.x + seg.w,
          gy
        );
        ctx.stroke();

        bCtx.strokeStyle = `rgba(90, 90, 90, ${alpha * 1.4})`;
        bCtx.lineWidth = 1;
        bCtx.beginPath();
        bCtx.moveTo(seg.x, gy);
        bCtx.lineTo(seg.x + seg.w, gy);
        bCtx.stroke();
      }
    }

    ctx.fillStyle = 'rgba(72, 58, 44, 0.55)';
    ctx.fillRect(0, y, size, 2.5);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(0, y, size, 3);

    ctx.fillStyle = 'rgba(72, 58, 44, 0.45)';
    ctx.fillRect(jointX, y, 2, plankH);
    bCtx.fillStyle = '#3a3a3a';
    bCtx.fillRect(jointX, y, 2.5, plankH);
  }

  return {
    map: configureTexture(diffCanvas, repeatX, repeatY, true),
    bumpMap: configureTexture(bumpCanvas, repeatX, repeatY, false),
    roughnessMap: configureTexture(roughCanvas, repeatX, repeatY, false),
  };
}

/**
 * Warm natural spruce/larch timber for ceiling beams & lintel
 */
export function createTimberTextures(repeatX = 1, repeatY = 2): PBRTextureSet {
  const size = 512;
  const [diffCanvas, ctx] = createCanvas(size, size);
  const [bumpCanvas, bCtx] = createCanvas(size, size);
  const rand = seededRandom(314);

  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#9e6b3b');
  grad.addColorStop(0.5, '#b17c48');
  grad.addColorStop(1, '#946134');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#b0b0b0';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 110; i++) {
    const x = rand() * size;
    const alpha = 0.07 + rand() * 0.14;
    ctx.strokeStyle = rand() > 0.3 ? `rgba(74, 44, 18, ${alpha})` : `rgba(218, 174, 118, ${alpha})`;
    ctx.lineWidth = 1 + rand() * 3.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + (rand() - 0.5) * 14, size * 0.33, x + (rand() - 0.5) * 14, size * 0.66, x, size);
    ctx.stroke();

    bCtx.strokeStyle = `rgba(60, 60, 60, ${alpha})`;
    bCtx.lineWidth = 1.5;
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x, size);
    bCtx.stroke();
  }

  for (let i = 0; i < 4; i++) {
    const kx = 40 + rand() * (size - 80);
    const ky = 40 + rand() * (size - 80);
    ctx.fillStyle = 'rgba(65, 36, 15, 0.38)';
    ctx.beginPath();
    ctx.ellipse(kx, ky, 5 + rand() * 7, 10 + rand() * 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: configureTexture(diffCanvas, repeatX, repeatY, true),
    bumpMap: configureTexture(bumpCanvas, repeatX, repeatY, false),
  };
}

/**
 * Hot-rolled dark steel ("ferro grezzo") for the fireplace portal panel
 */
export function createDarkSteelTextures(): PBRTextureSet {
  const size = 512;
  const [diffCanvas, ctx] = createCanvas(size, size);
  const [roughCanvas, rCtx] = createCanvas(size, size);
  const rand = seededRandom(777);

  ctx.fillStyle = '#2c3035';
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#888888';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 25 + rand() * 90;
    const ry = 35 + rand() * 120;
    const v = rand() > 0.45 ? 72 : 24;
    ctx.fillStyle = `rgba(${v}, ${v + 4}, ${v + 8}, ${0.06 + rand() * 0.09})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();

    const rv = rand() > 0.5 ? 165 : 95;
    rCtx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.14)`;
    rCtx.beginPath();
    rCtx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    rCtx.fill();
  }

  return {
    map: configureTexture(diffCanvas, 1, 1, true),
    roughnessMap: configureTexture(roughCanvas, 1, 1, false),
  };
}

/**
 * Stacked split firewood logs texture for the fireplace niche
 */
export function createFirewoodTextures(repeatX = 1, repeatY = 2.4): PBRTextureSet {
  const size = 512;
  const [diffCanvas, ctx] = createCanvas(size, size);
  const [bumpCanvas, bCtx] = createCanvas(size, size);
  const rand = seededRandom(999);

  ctx.fillStyle = '#1b140e';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#101010';
  bCtx.fillRect(0, 0, size, size);

  const cols = 6;
  const rows = 8;
  const cellW = size / cols;
  const cellH = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = (c + 0.5 + (rand() - 0.5) * 0.25) * cellW;
      const cy = (r + 0.5 + (rand() - 0.5) * 0.22) * cellH;
      const radX = cellW * (0.38 + rand() * 0.16);
      const radY = cellH * (0.36 + rand() * 0.16);
      const angle = rand() * Math.PI;

      ctx.fillStyle = `rgb(${58 + Math.floor(rand() * 25)}, ${40 + Math.floor(rand() * 18)}, ${26 + Math.floor(rand() * 12)})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, radX, radY, angle, 0, Math.PI * 2);
      ctx.fill();

      const wr = 185 + Math.floor(rand() * 45);
      const wg = 152 + Math.floor(rand() * 38);
      const wb = 110 + Math.floor(rand() * 28);
      ctx.fillStyle = `rgb(${wr}, ${wg}, ${wb})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, radX * 0.84, radY * 0.84, angle, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(115, 82, 48, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, radX * 0.5, radY * 0.5, angle, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(55, 34, 18, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * radX * 0.8, cy + Math.sin(angle) * radY * 0.8);
      ctx.stroke();

      bCtx.fillStyle = '#dcdcdc';
      bCtx.beginPath();
      bCtx.ellipse(cx, cy, radX * 0.86, radY * 0.86, angle, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  return {
    map: configureTexture(diffCanvas, repeatX, repeatY, true),
    bumpMap: configureTexture(bumpCanvas, repeatX, repeatY, false),
  };
}

/**
 * Subtle matte architectural plaster / limewash wall texture
 */
export function createPlasterTextures(repeatX = 3, repeatY = 3): PBRTextureSet {
  const size = 512;
  const [diffCanvas, ctx] = createCanvas(size, size);
  const [bumpCanvas, bCtx] = createCanvas(size, size);
  const rand = seededRandom(2026);

  ctx.fillStyle = '#d8d6d0';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 28;
    const v = rand() > 0.5 ? 232 : 198;
    ctx.fillStyle = `rgba(${v}, ${v - 2}, ${v - 5}, 0.05)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bv = rand() > 0.5 ? 148 : 112;
    bCtx.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.08)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.5, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: configureTexture(diffCanvas, repeatX, repeatY, true),
    bumpMap: configureTexture(bumpCanvas, repeatX, repeatY, false),
  };
}

/**
 * Quilted cognac leather ("pelle cuoio trapuntata a riquadri") for Divano Raffa
 */
export function createQuiltedLeatherTextures(repeatX = 4, repeatY = 3): PBRTextureSet {
  const size = 512;
  const [diffCanvas, ctx] = createCanvas(size, size);
  const [bumpCanvas, bCtx] = createCanvas(size, size);
  const [roughCanvas, rCtx] = createCanvas(size, size);
  const rand = seededRandom(515);

  const cells = 2;
  const cell = size / cells;

  ctx.fillStyle = '#5e3b20';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d8d8d8';
  rCtx.fillRect(0, 0, size, size);

  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      const x0 = cx * cell;
      const y0 = cy * cell;

      const radGrad = ctx.createRadialGradient(
        x0 + cell * 0.48,
        y0 + cell * 0.46,
        cell * 0.08,
        x0 + cell * 0.5,
        y0 + cell * 0.5,
        cell * 0.68
      );
      radGrad.addColorStop(0, '#ba8353');
      radGrad.addColorStop(0.65, '#a26d42');
      radGrad.addColorStop(0.92, '#7d4f2c');
      radGrad.addColorStop(1, '#58351c');
      ctx.fillStyle = radGrad;
      ctx.fillRect(x0 + 3, y0 + 3, cell - 6, cell - 6);

      const bGrad = bCtx.createRadialGradient(
        x0 + cell * 0.5,
        y0 + cell * 0.5,
        cell * 0.05,
        x0 + cell * 0.5,
        y0 + cell * 0.5,
        cell * 0.68
      );
      bGrad.addColorStop(0, '#f2f2f2');
      bGrad.addColorStop(0.7, '#c8c8c8');
      bGrad.addColorStop(0.94, '#606060');
      bGrad.addColorStop(1, '#1a1a1a');
      bCtx.fillStyle = bGrad;
      bCtx.fillRect(x0 + 2, y0 + 2, cell - 4, cell - 4);

      const rGrad = rCtx.createRadialGradient(
        x0 + cell * 0.5,
        y0 + cell * 0.5,
        cell * 0.08,
        x0 + cell * 0.5,
        y0 + cell * 0.5,
        cell * 0.68
      );
      rGrad.addColorStop(0, '#787878');
      rGrad.addColorStop(0.75, '#969696');
      rGrad.addColorStop(1, '#cfcfcf');
      rCtx.fillStyle = rGrad;
      rCtx.fillRect(x0 + 2, y0 + 2, cell - 4, cell - 4);

      for (let i = 0; i < 16; i++) {
        const sx = x0 + 18 + rand() * (cell - 36);
        const sy = y0 + 18 + rand() * (cell - 36);
        const angle = rand() * Math.PI * 2;
        const len = 14 + rand() * 34;
        ctx.strokeStyle = `rgba(72, 42, 20, ${0.05 + rand() * 0.07})`;
        ctx.lineWidth = 1 + rand() * 1.4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(angle) * len, sy + Math.sin(angle) * len);
        ctx.stroke();

        bCtx.strokeStyle = 'rgba(95, 95, 95, 0.18)';
        bCtx.lineWidth = 1;
        bCtx.beginPath();
        bCtx.moveTo(sx, sy);
        bCtx.lineTo(sx + Math.cos(angle) * len, sy + Math.sin(angle) * len);
        bCtx.stroke();
      }
    }
  }

  return {
    map: configureTexture(diffCanvas, repeatX, repeatY, true),
    bumpMap: configureTexture(bumpCanvas, repeatX, repeatY, false),
    roughnessMap: configureTexture(roughCanvas, repeatX, repeatY, false),
  };
}

/**
 * Smooth supple cognac leather for sofa armrests & backrest blocks
 */
export function createSmoothLeatherTextures(): PBRTextureSet {
  const size = 512;
  const [diffCanvas, ctx] = createCanvas(size, size);
  const [bumpCanvas, bCtx] = createCanvas(size, size);
  const rand = seededRandom(616);

  ctx.fillStyle = '#a57146';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 220; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 8 + rand() * 32;
    const light = rand() > 0.5;
    ctx.fillStyle = light
      ? `rgba(212, 162, 114, ${0.03 + rand() * 0.04})`
      : `rgba(88, 52, 26, ${0.03 + rand() * 0.04})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 18 + rand() * 45;
    const ang = rand() * Math.PI;
    bCtx.strokeStyle = 'rgba(118, 118, 118, 0.14)';
    bCtx.lineWidth = 1.2;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bCtx.stroke();
  }

  return {
    map: configureTexture(diffCanvas, 1.5, 1.5, true),
    bumpMap: configureTexture(bumpCanvas, 1.5, 1.5, false),
  };
}

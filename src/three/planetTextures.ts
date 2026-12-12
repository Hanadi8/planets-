import * as THREE from 'three';
import { PlanetId } from '../types/planet';

export interface GeneratedPlanetAssets {
  albedoCanvas: HTMLCanvasElement;
  bumpCanvas: HTMLCanvasElement | null;
  cloudCanvas: HTMLCanvasElement | null;
  ringCanvas: HTMLCanvasElement | null;
  previewDataUrl: string;
}

const assetCache = new Map<string, GeneratedPlanetAssets>();

// Fast deterministic 3D value noise for seamless spherical planet textures
function hash3(ix: number, iy: number, iz: number, seed: number): number {
  let n = ix * 374761393 + iy * 668265263 + iz * 2147483647 + seed * 1597334677;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function fade(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function noise3D(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);

  const fx = fade(x - ix);
  const fy = fade(y - iy);
  const fz = fade(z - iz);

  const n000 = hash3(ix, iy, iz, seed);
  const n100 = hash3(ix + 1, iy, iz, seed);
  const n010 = hash3(ix, iy + 1, iz, seed);
  const n110 = hash3(ix + 1, iy + 1, iz, seed);
  const n001 = hash3(ix, iy, iz + 1, seed);
  const n101 = hash3(ix + 1, iy, iz + 1, seed);
  const n011 = hash3(ix, iy + 1, iz + 1, seed);
  const n111 = hash3(ix + 1, iy + 1, iz + 1, seed);

  const nx00 = lerp(n000, n100, fx);
  const nx10 = lerp(n010, n110, fx);
  const nx01 = lerp(n001, n101, fx);
  const nx11 = lerp(n011, n111, fx);

  const nxy0 = lerp(nx00, nx10, fy);
  const nxy1 = lerp(nx01, nx11, fy);

  return lerp(nxy0, nxy1, fz);
}

function fbm3D(x: number, y: number, z: number, seed: number, octaves = 4): number {
  let value = 0;
  let amplitude = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += amplitude * noise3D(x * freq, y * freq, z * freq, seed + i * 31);
    norm += amplitude;
    amplitude *= 0.5;
    freq *= 2.05;
  }
  return value / norm;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function latLonToCanvasXY(lat: number, lon: number, width: number, height: number) {
  const x = ((lon + 180) / 360) * width;
  const y = ((90 - lat) / 180) * height;
  return { x, y };
}

function paintCraters(
  ctx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D | null,
  width: number,
  height: number,
  count: number,
  seed: number,
  lightHex: string,
  darkHex: string
) {
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967295;
  };

  for (let i = 0; i < count; i++) {
    const x = rand() * width;
    const y = (0.1 + rand() * 0.8) * height;
    const latStretch = 1 / Math.max(0.35, Math.sin((y / height) * Math.PI));
    const r = (2 + Math.pow(rand(), 2.4) * 22) * (width / 1024);
    const rx = Math.min(r * latStretch, width * 0.12);

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, rx, r, 0, 0, Math.PI * 2);
    ctx.fillStyle = darkHex;
    ctx.globalAlpha = 0.25 + rand() * 0.25;
    ctx.fill();

    ctx.lineWidth = Math.max(1, r * 0.16);
    ctx.strokeStyle = lightHex;
    ctx.globalAlpha = 0.22 + rand() * 0.22;
    ctx.stroke();
    ctx.restore();

    if (bumpCtx) {
      bumpCtx.save();
      bumpCtx.beginPath();
      bumpCtx.ellipse(x, y, rx, r, 0, 0, Math.PI * 2);
      bumpCtx.fillStyle = '#383838';
      bumpCtx.globalAlpha = 0.35;
      bumpCtx.fill();
      bumpCtx.lineWidth = Math.max(1, r * 0.18);
      bumpCtx.strokeStyle = '#d4d4d4';
      bumpCtx.globalAlpha = 0.45;
      bumpCtx.stroke();
      bumpCtx.restore();
    }
  }
}

function paintLandmarks(
  planetId: PlanetId,
  ctx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D | null,
  width: number,
  height: number,
  venusRadar: boolean
) {
  if (planetId === 'mercury') {
    // Caloris Planitia (30.5 N, 170.2 W)
    const caloris = latLonToCanvasXY(30.5, -170.2, width, height);
    const grad = ctx.createRadialGradient(caloris.x, caloris.y, 4, caloris.x, caloris.y, 68);
    grad.addColorStop(0, 'rgba(174, 166, 154, 0.72)');
    grad.addColorStop(0.75, 'rgba(148, 141, 130, 0.52)');
    grad.addColorStop(0.9, 'rgba(210, 204, 194, 0.48)');
    grad.addColorStop(1, 'rgba(120, 114, 105, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(caloris.x, caloris.y, 76, 62, 0, 0, Math.PI * 2);
    ctx.fill();

    // Discovery Rupes scarp (-56.3 S, -38.3 W)
    const rupes = latLonToCanvasXY(-56.3, -38.3, width, height);
    ctx.strokeStyle = 'rgba(226, 222, 214, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rupes.x - 42, rupes.y - 12);
    ctx.quadraticCurveTo(rupes.x, rupes.y + 14, rupes.x + 48, rupes.y - 6);
    ctx.stroke();
  } else if (planetId === 'venus' && venusRadar) {
    // Maxwell Montes (65.2 N, 3.3 E)
    const maxwell = latLonToCanvasXY(65.2, 3.3, width, height);
    const maxGrad = ctx.createRadialGradient(maxwell.x, maxwell.y, 4, maxwell.x, maxwell.y, 52);
    maxGrad.addColorStop(0, 'rgba(254, 240, 188, 0.92)');
    maxGrad.addColorStop(0.6, 'rgba(229, 176, 92, 0.55)');
    maxGrad.addColorStop(1, 'rgba(180, 120, 48, 0)');
    ctx.fillStyle = maxGrad;
    ctx.beginPath();
    ctx.ellipse(maxwell.x, maxwell.y, 70, 38, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Aphrodite Terra (-5.8 S, 104.8 E)
    const aphrodite = latLonToCanvasXY(-5.8, 104.8, width, height);
    const aphGrad = ctx.createRadialGradient(aphrodite.x, aphrodite.y, 10, aphrodite.x, aphrodite.y, 90);
    aphGrad.addColorStop(0, 'rgba(246, 206, 126, 0.78)');
    aphGrad.addColorStop(1, 'rgba(180, 120, 48, 0)');
    ctx.fillStyle = aphGrad;
    ctx.beginPath();
    ctx.ellipse(aphrodite.x, aphrodite.y, 130, 42, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Maat Mons (0.5 N, -165.4 W)
    const maat = latLonToCanvasXY(0.5, -165.4, width, height);
    const maatGrad = ctx.createRadialGradient(maat.x, maat.y, 2, maat.x, maat.y, 34);
    maatGrad.addColorStop(0, 'rgba(255, 244, 214, 0.95)');
    maatGrad.addColorStop(1, 'rgba(217, 150, 70, 0)');
    ctx.fillStyle = maatGrad;
    ctx.beginPath();
    ctx.arc(maat.x, maat.y, 34, 0, Math.PI * 2);
    ctx.fill();
  } else if (planetId === 'mars') {
    // Olympus Mons (18.65 N, 133.8 W)
    const olympus = latLonToCanvasXY(18.65, -133.8, width, height);
    const olGrad = ctx.createRadialGradient(olympus.x, olympus.y, 3, olympus.x, olympus.y, 44);
    olGrad.addColorStop(0, 'rgba(232, 138, 92, 0.95)');
    olGrad.addColorStop(0.5, 'rgba(196, 98, 60, 0.75)');
    olGrad.addColorStop(1, 'rgba(160, 72, 42, 0)');
    ctx.fillStyle = olGrad;
    ctx.beginPath();
    ctx.arc(olympus.x, olympus.y, 44, 0, Math.PI * 2);
    ctx.fill();

    // Caldera dark pit
    ctx.fillStyle = 'rgba(84, 34, 20, 0.7)';
    ctx.beginPath();
    ctx.arc(olympus.x, olympus.y, 5, 0, Math.PI * 2);
    ctx.fill();

    if (bumpCtx) {
      const bGrad = bumpCtx.createRadialGradient(olympus.x, olympus.y, 3, olympus.x, olympus.y, 42);
      bGrad.addColorStop(0, 'rgba(255,255,255,0.95)');
      bGrad.addColorStop(1, 'rgba(128,128,128,0)');
      bumpCtx.fillStyle = bGrad;
      bumpCtx.beginPath();
      bumpCtx.arc(olympus.x, olympus.y, 42, 0, Math.PI * 2);
      bumpCtx.fill();
    }

    // Valles Marineris (-13.9 S, 59.2 W)
    const valles = latLonToCanvasXY(-13.9, -59.2, width, height);
    ctx.save();
    ctx.strokeStyle = 'rgba(68, 25, 16, 0.85)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(valles.x - 68, valles.y - 8);
    ctx.bezierCurveTo(
      valles.x - 20,
      valles.y + 8,
      valles.x + 25,
      valles.y - 6,
      valles.x + 76,
      valles.y + 12
    );
    ctx.stroke();
    ctx.strokeStyle = 'rgba(218, 128, 86, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    if (bumpCtx) {
      bumpCtx.strokeStyle = 'rgba(20,20,20,0.9)';
      bumpCtx.lineWidth = 9;
      bumpCtx.lineCap = 'round';
      bumpCtx.beginPath();
      bumpCtx.moveTo(valles.x - 68, valles.y - 8);
      bumpCtx.bezierCurveTo(
        valles.x - 20,
        valles.y + 8,
        valles.x + 25,
        valles.y - 6,
        valles.x + 76,
        valles.y + 12
      );
      bumpCtx.stroke();
    }

    // Gale Crater (-5.4 S, 137.8 E) & Jezero Crater (18.38 N, 77.58 E)
    for (const [lat, lon, r] of [
      [-5.4, 137.8, 12],
      [18.38, 77.58, 9],
    ] as const) {
      const pt = latLonToCanvasXY(lat, lon, width, height);
      ctx.strokeStyle = 'rgba(235, 152, 108, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(128, 56, 32, 0.65)';
      ctx.fill();
    }
  } else if (planetId === 'jupiter') {
    // Great Red Spot (-22 S, -120 W)
    const grs = latLonToCanvasXY(-22.0, -120.0, width, height);
    const grsGrad = ctx.createRadialGradient(grs.x, grs.y, 4, grs.x, grs.y, 46);
    grsGrad.addColorStop(0, '#C84B2A');
    grsGrad.addColorStop(0.55, '#D96B43');
    grsGrad.addColorStop(0.85, '#E7AD84');
    grsGrad.addColorStop(1, 'rgba(220, 170, 130, 0)');
    ctx.fillStyle = grsGrad;
    ctx.beginPath();
    ctx.ellipse(grs.x, grs.y, 48, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle inner spiral ring
    ctx.strokeStyle = 'rgba(138, 38, 22, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(grs.x, grs.y, 32, 17, 0.08, 0, Math.PI * 2);
    ctx.stroke();
  } else if (planetId === 'saturn') {
    // North Polar Hexagon hint near 78 N
    const hexY = ((90 - 78) / 180) * height;
    ctx.strokeStyle = 'rgba(124, 148, 146, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const x = (i / 48) * width;
      const wave = Math.sin((i / 48) * Math.PI * 12) * 5;
      if (i === 0) ctx.moveTo(x, hexY + wave);
      else ctx.lineTo(x, hexY + wave);
    }
    ctx.stroke();
  } else if (planetId === 'neptune') {
    // Dark Vortex (-20 S, -110 W)
    const vortex = latLonToCanvasXY(-20.0, -110.0, width, height);
    const vGrad = ctx.createRadialGradient(vortex.x, vortex.y, 4, vortex.x, vortex.y, 36);
    vGrad.addColorStop(0, '#0F1F5C');
    vGrad.addColorStop(0.65, '#1D378C');
    vGrad.addColorStop(1, 'rgba(40, 82, 201, 0)');
    ctx.fillStyle = vGrad;
    ctx.beginPath();
    ctx.ellipse(vortex.x, vortex.y, 40, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bright methane cirrus streaks near (-42 S, -30 W)
    const cirrus = latLonToCanvasXY(-42.0, -30.0, width, height);
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.86)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cirrus.x - 28, cirrus.y - 4);
    ctx.lineTo(cirrus.x + 26, cirrus.y + 3);
    ctx.moveTo(cirrus.x - 16, cirrus.y + 10);
    ctx.lineTo(cirrus.x + 34, cirrus.y + 13);
    ctx.stroke();
  }
}

function buildRingCanvas(planetId: PlanetId): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 0);

  if (planetId === 'saturn') {
    // Inner C ring -> bright B ring -> Cassini Division -> A ring -> Encke gap
    grad.addColorStop(0.0, 'rgba(155, 138, 108, 0.0)');
    grad.addColorStop(0.08, 'rgba(155, 138, 108, 0.25)');
    grad.addColorStop(0.22, 'rgba(175, 158, 124, 0.36)');
    grad.addColorStop(0.25, 'rgba(228, 210, 168, 0.92)');
    grad.addColorStop(0.45, 'rgba(238, 222, 184, 0.96)');
    grad.addColorStop(0.58, 'rgba(208, 188, 146, 0.88)');
    // Cassini Division dark gap
    grad.addColorStop(0.60, 'rgba(30, 26, 20, 0.08)');
    grad.addColorStop(0.655, 'rgba(30, 26, 20, 0.08)');
    // A ring
    grad.addColorStop(0.67, 'rgba(212, 196, 158, 0.78)');
    grad.addColorStop(0.86, 'rgba(204, 188, 152, 0.72)');
    grad.addColorStop(0.875, 'rgba(40, 35, 28, 0.15)');
    grad.addColorStop(0.895, 'rgba(200, 184, 148, 0.68)');
    grad.addColorStop(0.95, 'rgba(190, 174, 140, 0.18)');
    grad.addColorStop(1.0, 'rgba(190, 174, 140, 0.0)');
  } else {
    // Uranus narrow charcoal/ice rings
    grad.addColorStop(0.0, 'rgba(148, 163, 184, 0.0)');
    grad.addColorStop(0.18, 'rgba(148, 163, 184, 0.28)');
    grad.addColorStop(0.22, 'rgba(148, 163, 184, 0.0)');
    grad.addColorStop(0.45, 'rgba(165, 216, 232, 0.35)');
    grad.addColorStop(0.49, 'rgba(148, 163, 184, 0.0)');
    grad.addColorStop(0.82, 'rgba(186, 230, 253, 0.55)');
    grad.addColorStop(0.88, 'rgba(186, 230, 253, 0.58)');
    grad.addColorStop(0.92, 'rgba(148, 163, 184, 0.0)');
    grad.addColorStop(1.0, 'rgba(148, 163, 184, 0.0)');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 32);
  return canvas;
}

function buildEarthCloudCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(width, height);
  const data = img.data;

  for (let py = 0; py < height; py++) {
    const theta = (py / height) * Math.PI;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    for (let px = 0; px < width; px++) {
      const phi = (px / width) * Math.PI * 2;
      const nx = -Math.cos(phi) * sinT;
      const ny = cosT;
      const nz = Math.sin(phi) * sinT;

      const swirl = fbm3D(nx * 2.8 + 1.2, ny * 3.6, nz * 2.8, 709, 4);
      const density = Math.max(0, (swirl - 0.52) * 2.6);
      const idx = (py * width + px) * 4;
      data[idx] = 248;
      data[idx + 1] = 250;
      data[idx + 2] = 252;
      data[idx + 3] = clampByte(density * 210);
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function generatePlanetTextures(
  planetId: PlanetId,
  options: { venusRadar?: boolean } = {}
): GeneratedPlanetAssets {
  const venusRadar = options.venusRadar ?? true;
  const cacheKey = `${planetId}-${planetId === 'venus' ? (venusRadar ? 'radar' : 'cloud') : 'std'}`;
  const cached = assetCache.get(cacheKey);
  if (cached) return cached;

  const width = 1024;
  const height = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const ctx = albedoCanvas.getContext('2d')!;
  const albedoImg = ctx.createImageData(width, height);
  const data = albedoImg.data;

  const hasBump =
    planetId === 'mercury' ||
    planetId === 'earth' ||
    planetId === 'mars' ||
    (planetId === 'venus' && venusRadar);

  const bumpCanvas = hasBump ? document.createElement('canvas') : null;
  let bumpCtx: CanvasRenderingContext2D | null = null;
  let bumpImg: ImageData | null = null;
  if (bumpCanvas) {
    bumpCanvas.width = width;
    bumpCanvas.height = height;
    bumpCtx = bumpCanvas.getContext('2d')!;
    bumpImg = bumpCtx.createImageData(width, height);
  }

  for (let py = 0; py < height; py++) {
    const theta = (py / height) * Math.PI;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    const latDeg = 90 - (py / height) * 180;
    const absLat = Math.abs(latDeg);

    for (let px = 0; px < width; px++) {
      const phi = (px / width) * Math.PI * 2;
      const nx = -Math.cos(phi) * sinT;
      const ny = cosT;
      const nz = Math.sin(phi) * sinT;

      const idx = (py * width + px) * 4;
      let r = 128;
      let g = 128;
      let b = 128;
      let hVal = 128;

      if (planetId === 'mercury') {
        const n = fbm3D(nx * 4.5, ny * 4.5, nz * 4.5, 11, 4);
        const detail = fbm3D(nx * 14, ny * 14, nz * 14, 29, 3);
        const shade = 0.42 + n * 0.36 + detail * 0.18;
        r = shade * 204;
        g = shade * 198;
        b = shade * 188;
        if (absLat > 82 && detail > 0.56) {
          r += 42;
          g += 46;
          b += 52;
        }
        hVal = (n * 0.6 + detail * 0.4) * 255;
      } else if (planetId === 'venus') {
        if (venusRadar) {
          const n = fbm3D(nx * 3.4, ny * 3.4, nz * 3.4, 53, 4);
          const ridge = fbm3D(nx * 9.5, ny * 9.5, nz * 9.5, 89, 3);
          const elev = n * 0.65 + ridge * 0.35;
          r = 125 + elev * 115;
          g = 76 + elev * 95;
          b = 28 + elev * 52;
          hVal = elev * 255;
        } else {
          // Super-rotating sulfuric cloud bands
          const bandOffset = fbm3D(nx * 2.5, ny * 5.0, nz * 2.5, 97, 4) * 0.35;
          const vShape = Math.sin((ny + bandOffset + Math.cos(phi) * 0.08) * Math.PI * 6);
          const tone = 0.5 + 0.5 * vShape;
          r = lerp(196, 238, tone);
          g = lerp(164, 214, tone);
          b = lerp(112, 162, tone);
        }
      } else if (planetId === 'earth') {
        const cont = fbm3D(nx * 2.2 + 0.4, ny * 2.2 - 0.3, nz * 2.2 + 0.7, 101, 5);
        const detail = fbm3D(nx * 8.0, ny * 8.0, nz * 8.0, 149, 3);

        // Bias real continent positions lightly so landmarks land on recognizable landmasses!
        const lonDeg = (px / width) * 360 - 180;
        const himalayaMask =
          Math.exp(-((latDeg - 28) ** 2 / 140 + (lonDeg - 86) ** 2 / 420)) * 0.24;
        const africaMask =
          Math.exp(-((latDeg + 2) ** 2 / 420 + (lonDeg - 28) ** 2 / 360)) * 0.2;
        const pacificMask =
          Math.exp(-((latDeg - 11) ** 2 / 550 + (lonDeg - 145) ** 2 / 900)) * -0.22;

        const landHeight = cont + himalayaMask + africaMask + pacificMask;

        if (absLat > 78 - cont * 10) {
          // Polar ice caps
          r = 236;
          g = 244;
          b = 250;
          hVal = 185;
        } else if (landHeight > 0.515) {
          const elev = Math.min(1, (landHeight - 0.515) / 0.28);
          const arid = Math.exp(-((absLat - 24) ** 2) / 140) * (1 - detail * 0.4);
          if (elev > 0.68) {
            // High mountain snow/rock
            r = lerp(130, 232, (elev - 0.68) / 0.32);
            g = lerp(126, 236, (elev - 0.68) / 0.32);
            b = lerp(120, 240, (elev - 0.68) / 0.32);
          } else {
            r = lerp(42, 178, arid) + elev * 30;
            g = lerp(112, 152, arid) + elev * 20;
            b = lerp(54, 96, arid) + elev * 15;
          }
          hVal = 140 + elev * 115;
        } else {
          // Bathymetry ocean
          const depth = Math.max(0, (0.515 - landHeight) / 0.3);
          r = lerp(28, 10, depth);
          g = lerp(104, 42, depth);
          b = lerp(176, 102, depth);
          hVal = 85 - depth * 40;
        }
      } else if (planetId === 'mars') {
        const terrain = fbm3D(nx * 3.1, ny * 3.1, nz * 3.1, 211, 4);
        const fine = fbm3D(nx * 11, ny * 11, nz * 11, 257, 3);
        const polarFrost = absLat > 81 + (terrain - 0.5) * 6;
        if (polarFrost) {
          r = 238;
          g = 228;
          b = 222;
          hVal = 195;
        } else {
          const darkBasalt = terrain < 0.43 ? (0.43 - terrain) * 1.4 : 0;
          r = 204 - darkBasalt * 86 + (fine - 0.5) * 32;
          g = 102 - darkBasalt * 50 + (fine - 0.5) * 24;
          b = 62 - darkBasalt * 32 + (fine - 0.5) * 16;
          hVal = (terrain * 0.65 + fine * 0.35) * 255;
        }
      } else if (planetId === 'jupiter') {
        const turb = fbm3D(nx * 5.2, ny * 8.5, nz * 5.2, 313, 4);
        const bandCoord = ny * 11.5 + (turb - 0.5) * 0.95;
        const zoneWave = Math.sin(bandCoord * Math.PI);
        const subBand = Math.cos(bandCoord * Math.PI * 2.1 + turb * 2.2);

        if (absLat > 72) {
          // Polar twilight tones
          r = lerp(130, 165, turb);
          g = lerp(112, 142, turb);
          b = lerp(102, 128, turb);
        } else if (zoneWave > 0.15) {
          // Bright ammonia zone
          r = 232 + subBand * 12;
          g = 212 + subBand * 12;
          b = 182 + subBand * 10;
        } else if (zoneWave < -0.2) {
          // Deep rust/ochre belt
          r = 166 + subBand * 18;
          g = 102 + subBand * 16;
          b = 68 + subBand * 12;
        } else {
          // Transitional band
          r = 206 + subBand * 14;
          g = 166 + subBand * 14;
          b = 128 + subBand * 12;
        }
      } else if (planetId === 'saturn') {
        const turb = fbm3D(nx * 3.4, ny * 7.2, nz * 3.4, 409, 3);
        const band = Math.sin((ny * 9.5 + (turb - 0.5) * 0.4) * Math.PI);
        if (absLat > 74) {
          // Pale blue-olive polar tint
          r = 148 + band * 10;
          g = 158 + band * 10;
          b = 142 + band * 12;
        } else {
          r = 220 + band * 18;
          g = 196 + band * 16;
          b = 146 + band * 14;
        }
      } else if (planetId === 'uranus') {
        const haze = fbm3D(nx * 2.8, ny * 5.5, nz * 2.8, 503, 3);
        const band = Math.sin(ny * Math.PI * 5 + haze * 0.4) * 0.5 + 0.5;
        const northHood = latDeg > 52 ? Math.min(1, (latDeg - 52) / 34) * 0.52 : 0;
        r = lerp(96 + band * 26, 212, northHood);
        g = lerp(206 + band * 22, 240, northHood);
        b = lerp(224 + band * 20, 246, northHood);
      } else if (planetId === 'neptune') {
        const turb = fbm3D(nx * 4.2, ny * 7.5, nz * 4.2, 607, 4);
        const band = Math.sin((ny * 8.2 + (turb - 0.5) * 0.45) * Math.PI);
        const southHot = latDeg < -70 ? Math.min(1, (-70 - latDeg) / 20) * 0.24 : 0;
        r = 38 + band * 14 + southHot * 80;
        g = 82 + band * 24 + southHot * 75;
        b = 196 + band * 34 + southHot * 45;
      }

      data[idx] = clampByte(r);
      data[idx + 1] = clampByte(g);
      data[idx + 2] = clampByte(b);
      data[idx + 3] = 255;

      if (bumpImg) {
        const hb = clampByte(hVal);
        bumpImg.data[idx] = hb;
        bumpImg.data[idx + 1] = hb;
        bumpImg.data[idx + 2] = hb;
        bumpImg.data[idx + 3] = 255;
      }
    }
  }

  ctx.putImageData(albedoImg, 0, 0);
  if (bumpCtx && bumpImg) {
    bumpCtx.putImageData(bumpImg, 0, 0);
  }

  if (planetId === 'mercury') {
    paintCraters(ctx, bumpCtx, width, height, 150, 881, '#D6D0C6', '#46433E');
  } else if (planetId === 'mars') {
    paintCraters(ctx, bumpCtx, width, height, 75, 991, '#E5976E', '#622716');
  }

  paintLandmarks(planetId, ctx, bumpCtx, width, height, venusRadar);

  const cloudCanvas = planetId === 'earth' ? buildEarthCloudCanvas(width, height) : null;
  const ringCanvas =
    planetId === 'saturn' || planetId === 'uranus' ? buildRingCanvas(planetId) : null;

  const result: GeneratedPlanetAssets = {
    albedoCanvas,
    bumpCanvas,
    cloudCanvas,
    ringCanvas,
    previewDataUrl: albedoCanvas.toDataURL('image/png'),
  };

  assetCache.set(cacheKey, result);
  return result;
}

export function createAtmosphereGlowMaterial(hexColor: string, intensity: number): THREE.ShaderMaterial {
  const color = new THREE.Color(hexColor);
  return new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: color },
      intensity: { value: intensity },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      uniform float intensity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float rim = clamp(0.68 - dot(vNormal, vViewDir), 0.0, 1.0);
        float alpha = pow(rim, 2.6) * intensity * 1.65;
        gl_FragColor = vec4(glowColor, alpha);
      }
    `,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}

import * as THREE from 'three';
import { VinylAlbum } from './types';

export function getContrastTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#111111';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55 ? '#111111' : '#FAFAFA';
}

export function extractDominantColor(img: HTMLImageElement, fallback: string): string {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    if (!ctx) return fallback;
    ctx.drawImage(img, 0, 0, 16, 16);
    const data = ctx.getImageData(0, 0, 16, 16).data;
    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      count++;
    }
    if (count === 0) return fallback;
    const toHex = (n: number) => Math.round(n / count).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  } catch {
    return fallback;
  }
}

let cachedSleeveCardboardMaps: {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} | null = null;

export function getSharedSleeveCardboardMaps(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  if (!cachedSleeveCardboardMaps) {
    cachedSleeveCardboardMaps = createSleeveCardboardMaps();
  }
  return cachedSleeveCardboardMaps;
}

let cachedSleeveOpenEdgeTex: THREE.CanvasTexture | null = null;

export function getSharedSleeveOpeningEdgeTexture(): THREE.CanvasTexture {
  if (!cachedSleeveOpenEdgeTex) {
    cachedSleeveOpenEdgeTex = createSleeveOpeningEdgeTexture();
  }
  return cachedSleeveOpenEdgeTex;
}

let cachedVinylSurfaceMaps: {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} | null = null;

export function getSharedVinylSurfaceMaps(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  if (!cachedVinylSurfaceMaps) {
    cachedVinylSurfaceMaps = createVinylSurfaceMaps();
  }
  return cachedVinylSurfaceMaps;
}

/**
 * Generates shared cardboard paper grain bump & roughness maps for vinyl sleeves.
 */
export function createSleeveCardboardMaps(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#a8a8a8';
  rCtx.fillRect(0, 0, size, size);

  // Subtle cardboard fiber grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 1 + Math.random() * 2.5;
    const h = 1 + Math.random() * 1.5;
    const v = Math.random() > 0.5 ? 142 : 114;
    bCtx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    bCtx.fillRect(x, y, w, h);

    const rv = Math.random() > 0.5 ? 185 : 152;
    rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.25)`;
    rCtx.fillRect(x, y, w, h);
  }

  // Faint circular ring-wear impression on cardboard
  bCtx.strokeStyle = 'rgba(95,95,95,0.28)';
  bCtx.lineWidth = 10;
  bCtx.beginPath();
  bCtx.arc(size / 2, size / 2, size * 0.43, 0, Math.PI * 2);
  bCtx.stroke();

  rCtx.strokeStyle = 'rgba(130,130,130,0.3)';
  rCtx.lineWidth = 12;
  rCtx.beginPath();
  rCtx.arc(size / 2, size / 2, size * 0.43, 0, Math.PI * 2);
  rCtx.stroke();

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.needsUpdate = true;

  return { bumpMap, roughnessMap };
}

/**
 * Renders the front sleeve cover (vinyl cardboard or cassette jewel-case J-card).
 */
export function createRealisticFrontTexture(
  album: VinylAlbum,
  coverImg?: HTMLImageElement | null
): THREE.CanvasTexture {
  const isCassette = album.format === 'cassette';
  const w = isCassette ? 680 : 1024;
  const h = 1024;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = album.accentColor || '#FAF6EE';
  ctx.fillRect(0, 0, w, h);

  if (coverImg) {
    if (isCassette) {
      // J-card layout: show the full square cover artwork cleanly without cropping edges
      const pad = 28;
      const artSize = w - pad * 2; // 624x624
      ctx.fillStyle = album.accentColor || '#18181b';
      ctx.fillRect(0, 0, w, h);

      ctx.drawImage(coverImg, pad, 56, artSize, artSize);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 6;
      ctx.strokeRect(pad, 56, artSize, artSize);

      // J-card top & bottom typography bands matching the cassette
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, 44);
      ctx.fillStyle = '#FFDE00';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(`REMEDY TAPE SERIES · ${album.catalogNumber}`, pad, 29);

      ctx.fillStyle = '#111111';
      ctx.fillRect(pad, 710, artSize, h - 744);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 4;
      ctx.strokeRect(pad, 710, artSize, h - 744);

      ctx.fillStyle = '#FFDE00';
      ctx.font = 'bold 40px sans-serif';
      ctx.fillText(album.title.toUpperCase().slice(0, 22), pad + 24, 772);
      ctx.fillStyle = '#00F0FF';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(album.artist.toUpperCase().slice(0, 28), pad + 24, 814);

      ctx.fillStyle = '#a1a1aa';
      ctx.font = '18px monospace';
      album.tracks.slice(0, 4).forEach((t, i) => {
        ctx.fillText(`${i + 1}. ${t.slice(0, 32)}`, pad + 24, 864 + i * 28);
      });
    } else {
      // Vinyl 1:1 full-bleed cover
      const imgRatio = coverImg.width / coverImg.height;
      const targetRatio = w / h;
      let drawW = w;
      let drawH = h;
      let ox = 0;
      let oy = 0;

      if (imgRatio > targetRatio) {
        drawW = h * imgRatio;
        ox = (w - drawW) / 2;
      } else {
        drawH = w / imgRatio;
        oy = (h - drawH) / 2;
      }
      ctx.drawImage(coverImg, ox, oy, drawW, drawH);
    }
  } else {
    // Procedural fallback artwork
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 18;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    ctx.fillStyle = '#000000';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText(album.title.toUpperCase().slice(0, 18), 48, 120);
    ctx.font = 'bold 30px monospace';
    ctx.fillText(album.artist.toUpperCase().slice(0, 24), 48, 168);
    ctx.fillText(`${album.catalogNumber} · ${album.formatLabel}`, 48, h - 64);
  }

  if (isCassette) {
    // Clear acrylic jewel case edge framing & subtle vertical light reflection
    const sheen = ctx.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0.0, 'rgba(255,255,255,0.18)');
    sheen.addColorStop(0.18, 'rgba(255,255,255,0.03)');
    sheen.addColorStop(0.55, 'rgba(255,255,255,0.0)');
    sheen.addColorStop(0.75, 'rgba(255,255,255,0.10)');
    sheen.addColorStop(1.0, 'rgba(255,255,255,0.02)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    // Molded jewel-case inner hinge & border lines
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
  } else {
    // Crisp 2px edge border preserving 100% of the exact cover artwork
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Right-edge (+X) pocket slit texture for vinyl sleeves so records emerge from an opening.
 */
export function createSleeveOpeningEdgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Cardboard outer lips
  ctx.fillStyle = '#262626';
  ctx.fillRect(0, 0, 64, 512);

  // Dark recessed inner pocket opening
  ctx.fillStyle = '#040405';
  ctx.fillRect(16, 12, 32, 488);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-resolution 1024x1024 realistic vinyl bump & roughness maps
 * with lead-in rim, track bands, silent dividers, and run-out dead wax.
 */
export function createVinylSurfaceMaps(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#282828';
  rCtx.fillRect(0, 0, size, size);

  const dividers = new Set([482, 412, 340, 265]);
  for (let r = 195; r <= 496; r += 2) {
    const isDivider = dividers.has(r) || dividers.has(r - 1) || dividers.has(r + 1);
    const isDeadWax = r < 225;

    if (isDivider || isDeadWax) {
      bCtx.strokeStyle = '#929292';
      bCtx.lineWidth = 2;
      rCtx.strokeStyle = '#141414';
      rCtx.lineWidth = 2;
    } else {
      const wave = Math.sin(r * 0.9) * 34 + 128;
      const shade = Math.round(wave);
      bCtx.strokeStyle = `rgb(${shade},${shade},${shade})`;
      bCtx.lineWidth = 1.2;

      const rVal = r % 4 === 0 ? 54 : 38;
      rCtx.strokeStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.lineWidth = 1.3;
    }

    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.stroke();

    rCtx.beginPath();
    rCtx.arc(cx, cy, r, 0, Math.PI * 2);
    rCtx.stroke();
  }

  // Paper center label area (matte roughness ~0.78)
  rCtx.fillStyle = '#c8c8c8';
  rCtx.beginPath();
  rCtx.arc(cx, cy, 178, 0, Math.PI * 2);
  rCtx.fill();

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.needsUpdate = true;

  return { bumpMap, roughnessMap };
}

export function createRealisticVinylColorTexture(
  album: VinylAlbum,
  labelImg?: HTMLImageElement | null
): THREE.CanvasTexture {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070709';
  ctx.fillRect(0, 0, size, size);

  const outerGrad = ctx.createRadialGradient(cx, cy, 480, cx, cy, 510);
  outerGrad.addColorStop(0, '#09090b');
  outerGrad.addColorStop(0.5, '#1d1d23');
  outerGrad.addColorStop(1, '#040405');
  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 510, 0, Math.PI * 2);
  ctx.fill();

  const dividers = new Set([482, 412, 340, 265]);
  for (let r = 195; r <= 496; r += 3) {
    const isDivider = dividers.has(r) || dividers.has(r - 1) || dividers.has(r + 1);
    const isDeadWax = r < 225;
    ctx.strokeStyle = isDivider
      ? '#27272f'
      : isDeadWax
      ? '#111115'
      : r % 6 === 0
      ? '#141419'
      : '#0b0b0e';
    ctx.lineWidth = isDivider ? 2 : 1.1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Conic groove sheen wedges
  const sheen = ctx.createConicGradient(0.4, cx, cy);
  sheen.addColorStop(0.0, 'rgba(255,255,255,0.00)');
  sheen.addColorStop(0.11, 'rgba(255,255,255,0.10)');
  sheen.addColorStop(0.18, 'rgba(255,255,255,0.00)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.00)');
  sheen.addColorStop(0.61, 'rgba(255,255,255,0.09)');
  sheen.addColorStop(0.68, 'rgba(255,255,255,0.00)');
  sheen.addColorStop(1.0, 'rgba(255,255,255,0.00)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(cx, cy, 496, 0, Math.PI * 2);
  ctx.fill();

  // Center label (galleta)
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 178, 0, Math.PI * 2);
  ctx.clip();

  if (labelImg) {
    const minSide = Math.min(labelImg.width, labelImg.height);
    const sx = (labelImg.width - minSide) / 2;
    const sy = (labelImg.height - minSide) / 2;
    ctx.drawImage(labelImg, sx, sy, minSide, minSide, cx - 178, cy - 178, 356, 356);
  } else {
    ctx.fillStyle = album.accentColor || '#FFDE00';
    ctx.fillRect(cx - 180, cy - 180, 360, 360);

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 162, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FF0055';
    ctx.fillRect(cx - 178, cy - 178, 356, 78);

    ctx.fillStyle = '#FFDE00';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('REMEDY MUSIC VLC', cx, cy - 124);

    ctx.fillStyle = '#000000';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(album.title.toUpperCase().slice(0, 20), cx, cy + 72);

    ctx.font = 'bold 20px monospace';
    ctx.fillText(album.artist.toUpperCase().slice(0, 24), cx, cy + 104);

    ctx.font = 'bold 16px monospace';
    const rpm = album.shippingFormat === 'lp' ? '33⅓ RPM · STEREO' : '45 RPM · STEREO';
    ctx.fillText(`${album.catalogNumber} · ${rpm}`, cx, cy + 138);
  }
  ctx.restore();

  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 178, 0, Math.PI * 2);
  ctx.stroke();

  // Center spindle hole
  ctx.fillStyle = '#1f1f23';
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#030303';
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a realistic Cassette Shell texture (from real tape photo or procedural C-60 chrome shell).
 */
export function createCassetteShellTexture(
  album: VinylAlbum,
  tapeImg?: HTMLImageElement | null
): THREE.CanvasTexture {
  const w = 640;
  const h = 400;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#141416';
  ctx.fillRect(0, 0, w, h);

  if (tapeImg) {
    const imgRatio = tapeImg.width / tapeImg.height;
    const targetRatio = w / h;
    let drawW = w;
    let drawH = h;
    let ox = 0;
    let oy = 0;
    if (imgRatio > targetRatio) {
      drawW = h * imgRatio;
      ox = (w - drawW) / 2;
    } else {
      drawH = w / imgRatio;
      oy = (h - drawH) / 2;
    }
    ctx.drawImage(tapeImg, ox, oy, drawW, drawH);
  } else {
    // Procedural C-60 Cassette Shell
    ctx.strokeStyle = '#2e2e34';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    // Label sticker
    ctx.fillStyle = album.accentColor || '#FFDE00';
    ctx.fillRect(42, 38, w - 84, 210);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 38, w - 84, 210);

    // Header stripe
    ctx.fillStyle = '#000000';
    ctx.fillRect(42, 38, w - 84, 54);
    ctx.fillStyle = '#FFDE00';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(`REMEDY TAPE SERIES · ${album.catalogNumber}`, 60, 72);

    ctx.fillStyle = '#000000';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(album.title.toUpperCase().slice(0, 26), 60, 134);
    ctx.font = 'bold 20px monospace';
    ctx.fillText(album.artist.toUpperCase().slice(0, 32), 60, 168);

    // Tape window
    ctx.fillStyle = '#09090b';
    ctx.fillRect(140, 186, w - 280, 72);
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 4;
    ctx.strokeRect(140, 186, w - 280, 72);

    // Bottom trapezoidal bridge
    ctx.fillStyle = '#1d1d21';
    ctx.fillRect(110, 290, w - 220, 96);
    ctx.strokeStyle = '#000000';
    ctx.strokeRect(110, 290, w - 220, 96);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function createSpineTexture(
  album: VinylAlbum,
  bgColor: string,
  isCassette: boolean
): THREE.CanvasTexture {
  const w = isCassette ? 128 : 64;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#000000';
  ctx.lineWidth = isCassette ? 6 : 4;
  ctx.strokeRect(0, 0, w, h);

  const textColor = getContrastTextColor(bgColor);

  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-Math.PI / 2);

  ctx.fillStyle = textColor;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `bold ${isCassette ? 20 : 17}px monospace`;
  ctx.fillText(album.catalogNumber, -234, isCassette ? -14 : 0);

  if (isCassette) {
    ctx.font = 'bold 14px monospace';
    ctx.fillText('TAPE C-60', -234, 18);
  }

  ctx.textAlign = 'center';
  ctx.font = `bold ${isCassette ? 24 : 20}px sans-serif`;
  const label = `${album.artist} — ${album.title}`.toUpperCase().slice(0, 32);
  ctx.fillText(label, 24, isCassette ? -2 : 0);

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createBackCoverTexture(album: VinylAlbum, isCassette: boolean): THREE.CanvasTexture {
  const w = isCassette ? 256 : 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#101012';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#2a2a2e';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  ctx.fillStyle = '#FFDE00';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('REMEDY MUSIC VLC', 28, 52);

  ctx.fillStyle = '#00F0FF';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`${album.catalogNumber} · ${album.formatLabel}`, 28, 82);

  ctx.fillStyle = '#e4e4e7';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(album.title.toUpperCase().slice(0, 22), 28, 128);

  ctx.fillStyle = '#a1a1aa';
  ctx.font = '14px monospace';
  album.tracks.slice(0, 8).forEach((t, i) => {
    ctx.fillText(`${i + 1}. ${t.slice(0, isCassette ? 20 : 38)}`, 28, 174 + i * 28);
  });

  ctx.fillStyle = '#71717a';
  ctx.font = '12px monospace';
  ctx.fillText('VALENCIA · INDEPENDENT LABEL', 28, h - 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

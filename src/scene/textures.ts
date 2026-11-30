import * as THREE from 'three';

let starSpriteCache: THREE.CanvasTexture | null = null;
let softGlowCache: THREE.CanvasTexture | null = null;

/** Crisp star sprite with luminous core and smooth radial falloff */
export function getStarSpriteTexture(): THREE.CanvasTexture {
  if (starSpriteCache) return starSpriteCache;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.18, 'rgba(255,255,255,0.92)');
  grad.addColorStop(0.42, 'rgba(200,230,255,0.35)');
  grad.addColorStop(0.75, 'rgba(130,180,255,0.06)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  starSpriteCache = new THREE.CanvasTexture(canvas);
  starSpriteCache.needsUpdate = true;
  return starSpriteCache;
}

/** Soft volumetric nebula / core glow texture */
export function getSoftGlowTexture(): THREE.CanvasTexture {
  if (softGlowCache) return softGlowCache;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.25, 'rgba(255,240,210,0.45)');
  grad.addColorStop(0.6, 'rgba(140,180,255,0.12)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  softGlowCache = new THREE.CanvasTexture(canvas);
  softGlowCache.needsUpdate = true;
  return softGlowCache;
}

/** Deterministic PRNG for reproducible cosmic structures */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

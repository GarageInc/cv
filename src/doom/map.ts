import { MAP } from './constants';

export interface RayHit {
  dist: number;
  side: number;
  mapX: number;
  mapY: number;
}

export function cell(x: number, y: number): string {
  const row = MAP[y | 0];
  if (!row) return '#';
  return row[x | 0] ?? '#';
}

export function walkable(x: number, y: number): boolean {
  return cell(x, y) !== '#';
}

export function blocked(x: number, y: number, radius = 0.22): boolean {
  return (
    !walkable(x - radius, y - radius) ||
    !walkable(x + radius, y - radius) ||
    !walkable(x - radius, y + radius) ||
    !walkable(x + radius, y + radius)
  );
}

export function lineClear(ax: number, ay: number, bx: number, by: number): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const steps = Math.max(8, Math.ceil(Math.hypot(dx, dy) * 8));
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    if (!walkable(ax + dx * t, ay + dy * t)) return false;
  }
  return true;
}

export function castRay(originX: number, originY: number, angle: number, hit: RayHit): RayHit {
  const dirX = Math.cos(angle);
  const dirY = Math.sin(angle);
  let mapX = originX | 0;
  let mapY = originY | 0;
  const deltaX = Math.abs(1 / (dirX || 1e-6));
  const deltaY = Math.abs(1 / (dirY || 1e-6));
  const stepX = dirX < 0 ? -1 : 1;
  const stepY = dirY < 0 ? -1 : 1;
  let sideX = dirX < 0 ? (originX - mapX) * deltaX : (mapX + 1 - originX) * deltaX;
  let sideY = dirY < 0 ? (originY - mapY) * deltaY : (mapY + 1 - originY) * deltaY;
  let side = 0;
  for (let i = 0; i < 48; i += 1) {
    if (sideX < sideY) {
      sideX += deltaX;
      mapX += stepX;
      side = 0;
    } else {
      sideY += deltaY;
      mapY += stepY;
      side = 1;
    }
    if (cell(mapX, mapY) === '#') break;
  }
  const dist = side === 0 ? sideX - deltaX : sideY - deltaY;
  hit.dist = Math.max(dist, 0.05);
  hit.side = side;
  hit.mapX = mapX;
  hit.mapY = mapY;
  return hit;
}

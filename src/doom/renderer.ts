import { imageReady, monsterFrame, monsterStandHeight, wallArt, weaponArt } from './assets';
import { FOV, HEIGHT, WIDTH } from './constants';
import type { CorridorGame } from './game';
import { castRay, type RayHit } from './map';

function makeBackdrop() {
  const image = new ImageData(WIDTH, HEIGHT);
  const data = image.data;
  for (let y = 0; y < HEIGHT; y += 1) {
    const ceiling = y < HEIGHT / 2;
    const shade = ceiling ? 28 + y * 0.15 : 46 + (HEIGHT - y) * 0.22;
    const r = ceiling ? shade * 0.45 : shade * 0.7;
    const g = ceiling ? shade * 0.28 : shade * 0.42;
    const b = ceiling ? shade * 0.22 : shade * 0.28;
    for (let x = 0; x < WIDTH; x += 1) {
      const i = (y * WIDTH + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  return image;
}

function makeFallbackSprites() {
  const crawler = Array.from({ length: 256 }, () => '');
  const sentry = Array.from({ length: 256 }, () => '');
  const paint = (target: string[], x: number, y: number, w: number, h: number, color: string) => {
    for (let yy = y; yy < y + h; yy += 1) {
      for (let xx = x; xx < x + w; xx += 1) target[yy * 16 + xx] = color;
    }
  };
  paint(crawler, 6, 1, 4, 2, '#c4513a');
  paint(crawler, 4, 3, 8, 4, '#8d2d22');
  paint(crawler, 5, 4, 2, 2, '#f0d27a');
  paint(crawler, 9, 4, 2, 2, '#f0d27a');
  paint(crawler, 7, 6, 2, 1, '#2a0c0a');
  paint(crawler, 3, 7, 10, 5, '#5c1c16');
  paint(crawler, 1, 8, 2, 4, '#3a120e');
  paint(crawler, 13, 8, 2, 4, '#3a120e');
  paint(crawler, 4, 12, 3, 3, '#3a120e');
  paint(crawler, 9, 12, 3, 3, '#3a120e');
  paint(sentry, 5, 1, 6, 5, '#8aa04a');
  paint(sentry, 6, 3, 4, 2, '#1b1b14');
  paint(sentry, 7, 3, 2, 2, '#e7f0a4');
  paint(sentry, 4, 6, 8, 6, '#3f4a22');
  paint(sentry, 2, 8, 2, 5, '#2a3218');
  paint(sentry, 12, 8, 2, 5, '#2a3218');
  paint(sentry, 5, 12, 2, 3, '#2a3218');
  paint(sentry, 9, 12, 2, 3, '#2a3218');
  return [crawler, sentry];
}

export class CorridorRenderer {
  private readonly backdrop = makeBackdrop();
  private readonly zbuffer = new Float32Array(WIDTH);
  private readonly hit: RayHit = { dist: 0, side: 0, mapX: 0, mapY: 0 };
  private readonly fallback = makeFallbackSprites();
  private readonly visible: { monster: CorridorGame['monsters'][number]; dist: number }[] = [];

  render(game: CorridorGame, ctx: CanvasRenderingContext2D) {
    ctx.putImageData(this.backdrop, 0, 0);
    this.drawWalls(game, ctx);
    this.drawSprites(game, ctx);
    this.drawShots(game, ctx);
    this.drawWeapon(game, ctx);
    if (game.hurtFlash > 0) {
      ctx.fillStyle = `rgba(140, 12, 8, ${Math.min(0.45, game.hurtFlash * 1.6)})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
    ctx.strokeStyle = '#f3e2b8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(WIDTH / 2 - 6, HEIGHT / 2);
    ctx.lineTo(WIDTH / 2 - 2, HEIGHT / 2);
    ctx.moveTo(WIDTH / 2 + 2, HEIGHT / 2);
    ctx.lineTo(WIDTH / 2 + 6, HEIGHT / 2);
    ctx.moveTo(WIDTH / 2, HEIGHT / 2 - 6);
    ctx.lineTo(WIDTH / 2, HEIGHT / 2 - 2);
    ctx.moveTo(WIDTH / 2, HEIGHT / 2 + 2);
    ctx.lineTo(WIDTH / 2, HEIGHT / 2 + 6);
    ctx.stroke();
  }

  private drawWalls(game: CorridorGame, ctx: CanvasRenderingContext2D) {
    const wallReady = imageReady(wallArt);
    const wallWidth = wallArt.naturalWidth;
    const wallHeight = wallArt.naturalHeight;
    for (let col = 0; col < WIDTH; col += 1) {
      const rayAngle = game.angle - FOV / 2 + (col / WIDTH) * FOV;
      const hit = castRay(game.x, game.y, rayAngle, this.hit);
      const dist = Math.max(hit.dist * Math.cos(rayAngle - game.angle), 0.05);
      this.zbuffer[col] = dist;
      const wallH = Math.min(HEIGHT * 1.8, HEIGHT / dist);
      const start = Math.max(0, Math.floor(HEIGHT / 2 - wallH / 2));
      const end = Math.min(HEIGHT - 1, Math.floor(HEIGHT / 2 + wallH / 2));
      const fog = Math.max(0.18, 1 - dist / 14);
      const base = hit.side === 1 ? 0.72 : 1;
      if (wallReady) {
        const rayDirX = Math.cos(rayAngle);
        const rayDirY = Math.sin(rayAngle);
        const hitX = game.x + rayDirX * hit.dist;
        const hitY = game.y + rayDirY * hit.dist;
        const wallCoord = hit.side === 0 ? hitY : hitX;
        let texX = Math.floor((wallCoord - Math.floor(wallCoord)) * wallWidth);
        if ((hit.side === 0 && rayDirX > 0) || (hit.side === 1 && rayDirY < 0)) {
          texX = wallWidth - texX - 1;
        }
        texX = Math.max(0, Math.min(wallWidth - 1, texX));
        ctx.drawImage(wallArt, texX, 0, 1, wallHeight, col, start, 1, end - start + 1);
        ctx.fillStyle = `rgba(6, 3, 2, ${(1 - fog * base) * 0.85})`;
        ctx.fillRect(col, start, 1, end - start + 1);
      } else {
        const tint = ((hit.mapX * 13 + hit.mapY * 7) % 5) * 8;
        ctx.fillStyle = `rgb(${(118 + tint) * fog * base}, ${(62 + tint * 0.4) * fog * base}, ${38 * fog * base})`;
        ctx.fillRect(col, start, 1, end - start + 1);
      }
    }
  }

  private drawSprites(game: CorridorGame, ctx: CanvasRenderingContext2D) {
    const visible = this.visible;
    visible.length = 0;
    for (const monster of game.monsters) {
      visible.push({ monster, dist: Math.hypot(monster.x - game.x, monster.y - game.y) });
    }
    visible.sort((a, b) => b.dist - a.dist);

    for (const { monster, dist } of visible) {
      const dx = monster.x - game.x;
      const dy = monster.y - game.y;
      const rel = Math.atan2(Math.sin(Math.atan2(dy, dx) - game.angle), Math.cos(Math.atan2(dy, dx) - game.angle));
      if (Math.abs(rel) > FOV) continue;
      const size = Math.min(HEIGHT * 0.86, (HEIGHT * 0.92) / Math.max(dist, 0.35));
      const art = monsterFrame(monster);
      const scale = imageReady(art) ? size / monsterStandHeight(monster.kind) : 1;
      const drawH = imageReady(art) ? art.naturalHeight * scale : size;
      const drawW = imageReady(art) ? art.naturalWidth * scale : size;
      const screenX = WIDTH / 2 + Math.tan(rel) * (WIDTH / 2) / Math.tan(FOV / 2);
      const left = Math.floor(screenX - drawW / 2);
      const floor = Math.floor(HEIGHT / 2 + size / 2 + size * 0.08);
      const top = Math.floor(floor - drawH);
      const fog = Math.max(0.28, 1 - dist / 12);
      if (imageReady(art)) {
        for (let sx = 0; sx < drawW; sx += 1) {
          const col = Math.floor(left + sx);
          if (col < 0 || col >= WIDTH || dist >= this.zbuffer[col]) continue;
          const texX = Math.floor((sx / drawW) * art.naturalWidth);
          ctx.globalAlpha = monster.alive ? fog : Math.max(0.55, fog);
          ctx.drawImage(art, texX, 0, 1, art.naturalHeight, col, top, 1, drawH);
        }
      } else {
        const sprite = this.fallback[monster.kind];
        for (let sx = 0; sx < size; sx += 1) {
          const col = Math.floor(left + sx);
          if (col < 0 || col >= WIDTH || dist >= this.zbuffer[col]) continue;
          const texX = Math.floor((sx / size) * 16);
          for (let sy = 0; sy < size; sy += 1) {
            const row = top + sy;
            if (row < 0 || row >= HEIGHT) continue;
            const texY = Math.floor((sy / size) * 16);
            const color = sprite[texY * 16 + texX];
            if (!color) continue;
            ctx.fillStyle = monster.hurt > 0 ? '#f2d2a2' : color;
            ctx.globalAlpha = monster.alive ? fog : Math.max(0.55, fog);
            ctx.fillRect(col, row, 1, 1);
          }
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawShots(game: CorridorGame, ctx: CanvasRenderingContext2D) {
    if (game.muzzle <= 0) return;
    ctx.strokeStyle = 'rgba(255, 220, 130, 0.9)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const traces = game.weapon === 1 ? [-7, 0, 7] : [0];
    for (const offset of traces) {
      ctx.moveTo(WIDTH / 2 + 10, HEIGHT - 22);
      ctx.lineTo(WIDTH / 2 + offset, HEIGHT / 2 + 6);
    }
    ctx.stroke();
  }

  private drawWeapon(game: CorridorGame, ctx: CanvasRenderingContext2D) {
    const frames = weaponArt[game.weapon];
    const art = game.muzzle > 0 && imageReady(frames[1]) ? frames[1] : frames[0];
    if (imageReady(art)) {
      const height = game.weapon === 2 ? 64 : 78;
      const width = height * (art.naturalWidth / art.naturalHeight);
      ctx.drawImage(art, WIDTH / 2 - width / 2 + 18, HEIGHT - height + 4, width, height);
      return;
    }
    ctx.fillStyle = '#2a211c';
    ctx.fillRect(214, 148, 54, 52);
    ctx.fillStyle = '#6d6258';
    ctx.fillRect(228, 132, 18, 28);
    ctx.fillStyle = '#c4b39a';
    ctx.fillRect(232, 124, 10, 12);
    ctx.fillStyle = '#1a1410';
    ctx.fillRect(236, 118, 4, 10);
  }
}

import trooUrl from './assets/trooa1.png';
import sargUrl from './assets/sarga1.png';
import gunUrl from './assets/shtga0.png';
import gunFlashUrl from './assets/shtgb0.png';
import pistolUrl from './assets/pisga0.png';
import pistolFlashUrl from './assets/pisgb0.png';
import chaingunUrl from './assets/chgga0.png';
import chaingunFlashUrl from './assets/chgfa0.png';
import wallUrl from './assets/brown1.png';

const WEAPONS = [
  { name: 'Pistol', art: 0, cooldown: 0.34, damage: 1, spread: 0.18, sound: 'pistol' },
  { name: 'Shotgun', art: 1, cooldown: 0.72, damage: 3, spread: 0.34, sound: 'shotgun' },
  { name: 'Chaingun', art: 2, cooldown: 0.11, damage: 1, spread: 0.14, sound: 'pistol' },
] as const;

const MAP = [
  '########################',
  '#..........#...........#',
  '#..####....#....####...#',
  '#..#...........#.......#',
  '#..#....##.....#..##...#',
  '#.......##........##...#',
  '#####........####......#',
  '#......................#',
  '#...##....####....##...#',
  '#...##............##...#',
  '#..........##..........#',
  '#....####..##..####....#',
  '#......................#',
  '#..##......##......##..#',
  '#......................#',
  '########################',
];

const WIDTH = 320;
const HEIGHT = 200;
const FOV = Math.PI / 3;
const MOVE_SPEED = 2.4;
const TURN_SPEED = 2.2;

export interface HudState {
  health: number;
  ammo: number;
  weapon: string;
  kills: number;
  hurt: boolean;
  dead: boolean;
  facing: number;
}

interface Monster {
  x: number;
  y: number;
  hp: number;
  cooldown: number;
  alive: boolean;
  hurt: number;
  kind: number;
}

interface Shot {
  x: number;
  y: number;
  life: number;
}

function cell(x: number, y: number): string {
  const row = MAP[y | 0];
  if (!row) return '#';
  return row[x | 0] ?? '#';
}

function walkable(x: number, y: number): boolean {
  return cell(x, y) !== '#';
}

function blocked(x: number, y: number, radius = 0.22): boolean {
  return (
    !walkable(x - radius, y - radius) ||
    !walkable(x + radius, y - radius) ||
    !walkable(x - radius, y + radius) ||
    !walkable(x + radius, y + radius)
  );
}

function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  return image;
}

function ready(image: HTMLImageElement) {
  return image.complete && image.naturalWidth > 0;
}

function lineClear(ax: number, ay: number, bx: number, by: number): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const steps = Math.max(8, Math.ceil(Math.hypot(dx, dy) * 8));
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    if (!walkable(ax + dx * t, ay + dy * t)) return false;
  }
  return true;
}

export class CorridorGame {
  readonly width = WIDTH;
  readonly height = HEIGHT;
  x = 2.5;
  y = 2.5;
  angle = 0;
  health = 100;
  ammo = 12;
  weapon = 0;
  ammoPool = [50, 16, 80];
  kills = 0;
  sounds: string[] = [];
  fireCooldown = 0;
  hurtFlash = 0;
  muzzle = 0;
  dead = false;
  keys = new Set<string>();
  monsters: Monster[] = [];
  shots: Shot[] = [];
  private zbuffer = new Float32Array(WIDTH);
  private sprite = this.makeSprite();
  private wall = loadImage(wallUrl);
  private monsterArt = [loadImage(trooUrl), loadImage(sargUrl)];
  private guns = [
    [loadImage(pistolUrl), loadImage(pistolFlashUrl)],
    [loadImage(gunUrl), loadImage(gunFlashUrl)],
    [loadImage(chaingunUrl), loadImage(chaingunFlashUrl)],
  ];

  constructor() {
    this.reset();
  }

  reset() {
    this.x = 2.5;
    this.y = 1.5;
    this.angle = 0;
    this.health = 100;
    this.weapon = 0;
    this.ammoPool = [50, 16, 80];
    this.ammo = this.ammoPool[0];
    this.kills = 0;
    this.sounds = [];
    this.fireCooldown = 0;
    this.hurtFlash = 0;
    this.muzzle = 0;
    this.dead = false;
    this.shots = [];
    this.monsters = [
      { x: 8.5, y: 1.5, hp: 3, cooldown: 0, alive: true, hurt: 0, kind: 0 },
      { x: 14.5, y: 3.5, hp: 3, cooldown: 0.4, alive: true, hurt: 0, kind: 1 },
      { x: 20.5, y: 1.5, hp: 4, cooldown: 0.2, alive: true, hurt: 0, kind: 0 },
      { x: 4.5, y: 7.5, hp: 3, cooldown: 0.8, alive: true, hurt: 0, kind: 1 },
      { x: 12.5, y: 7.5, hp: 4, cooldown: 0.1, alive: true, hurt: 0, kind: 0 },
      { x: 20.5, y: 8.5, hp: 3, cooldown: 0.6, alive: true, hurt: 0, kind: 1 },
      { x: 3.5, y: 12.5, hp: 3, cooldown: 0.3, alive: true, hurt: 0, kind: 0 },
      { x: 10.5, y: 12.5, hp: 4, cooldown: 0.5, alive: true, hurt: 0, kind: 1 },
      { x: 18.5, y: 14.5, hp: 3, cooldown: 0.7, alive: true, hurt: 0, kind: 0 },
      { x: 7.5, y: 14.2, hp: 3, cooldown: 0.2, alive: true, hurt: 0, kind: 1 },
    ];
  }

  hud(): HudState {
    return {
      health: Math.round(this.health),
      ammo: this.ammo,
      weapon: WEAPONS[this.weapon].name,
      kills: this.kills,
      hurt: this.hurtFlash > 0,
      dead: this.dead,
      facing: this.angle,
    };
  }

  look(deltaX: number) {
    if (this.dead) return;
    this.angle += deltaX * 0.0032;
  }

  switchWeapon(direction: number) {
    if (this.dead) return;
    this.weapon = (this.weapon + direction + WEAPONS.length) % WEAPONS.length;
    this.ammo = this.ammoPool[this.weapon];
    this.sounds.push('switch');
  }

  drainSounds() {
    const sounds = this.sounds;
    this.sounds = [];
    return sounds;
  }

  fire() {
    if (this.dead || this.fireCooldown > 0) return;
    const weapon = WEAPONS[this.weapon];
    if (this.ammoPool[this.weapon] <= 0) {
      this.fireCooldown = 0.28;
      this.sounds.push('empty');
      return;
    }
    this.ammoPool[this.weapon] -= 1;
    this.ammo = this.ammoPool[this.weapon];
    this.fireCooldown = weapon.cooldown;
    this.muzzle = 0.09;
    this.sounds.push(weapon.sound);
    const dirX = Math.cos(this.angle);
    const dirY = Math.sin(this.angle);
    let best: Monster | null = null;
    let bestDist = 99;
    for (const monster of this.monsters) {
      if (!monster.alive) continue;
      const dx = monster.x - this.x;
      const dy = monster.y - this.y;
      const dist = Math.hypot(dx, dy);
      const facing = Math.atan2(dy, dx) - this.angle;
      const wrapped = Math.atan2(Math.sin(facing), Math.cos(facing));
      if (Math.abs(wrapped) > weapon.spread + 0.28 / Math.max(dist, 0.4)) continue;
      if (!lineClear(this.x, this.y, monster.x, monster.y)) continue;
      if (dist < bestDist) {
        best = monster;
        bestDist = dist;
      }
    }
    if (best) {
      best.hp -= weapon.damage;
      best.hurt = 0.12;
      this.shots.push({ x: best.x, y: best.y, life: 0.12 });
      this.sounds.push(best.hp <= 0 ? 'hit' : 'pain');
      if (best.hp <= 0) {
        best.alive = false;
        this.kills += 1;
      }
    } else {
      this.shots.push({
        x: this.x + dirX * 1.4,
        y: this.y + dirY * 1.4,
        life: 0.06,
      });
    }
  }

  update(dt: number) {
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt);
    this.muzzle = Math.max(0, this.muzzle - dt);
    this.shots = this.shots.filter((shot) => {
      shot.life -= dt;
      return shot.life > 0;
    });
    if (this.dead) return;

    let forward = 0;
    let strafe = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) forward += 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) forward -= 1;
    if (this.keys.has('d')) strafe += 1;
    if (this.keys.has('a')) strafe -= 1;
    if (this.keys.has('arrowleft')) this.angle -= TURN_SPEED * dt;
    if (this.keys.has('arrowright')) this.angle += TURN_SPEED * dt;
    if (this.keys.has(' ') && WEAPONS[this.weapon].name === 'Chaingun') this.fire();

    const dirX = Math.cos(this.angle);
    const dirY = Math.sin(this.angle);
    const nextX = this.x + (dirX * forward + Math.cos(this.angle + Math.PI / 2) * strafe) * MOVE_SPEED * dt;
    const nextY = this.y + (dirY * forward + Math.sin(this.angle + Math.PI / 2) * strafe) * MOVE_SPEED * dt;
    if (!blocked(nextX, this.y)) this.x = nextX;
    if (!blocked(this.x, nextY)) this.y = nextY;

    for (const monster of this.monsters) {
      monster.cooldown = Math.max(0, monster.cooldown - dt);
      monster.hurt = Math.max(0, monster.hurt - dt);
      if (!monster.alive) continue;
      const dx = this.x - monster.x;
      const dy = this.y - monster.y;
      const dist = Math.hypot(dx, dy);
      const seesPlayer = dist < 7.5 && lineClear(monster.x, monster.y, this.x, this.y);
      if (seesPlayer && dist > 0.95) {
        const speed = monster.kind === 0 ? 0.62 : 0.46;
        const stepX = monster.x + (dx / dist) * speed * dt;
        const stepY = monster.y + (dy / dist) * speed * dt;
        if (!blocked(stepX, monster.y, 0.18)) monster.x = stepX;
        if (!blocked(monster.x, stepY, 0.18)) monster.y = stepY;
      }
      if (seesPlayer && dist < 1.05 && monster.cooldown === 0) {
        this.health = Math.max(0, this.health - (monster.kind === 0 ? 5 : 3));
        this.hurtFlash = 0.22;
        this.sounds.push('hurt');
        monster.cooldown = 1.7;
        if (this.health === 0) this.dead = true;
      }
    }

    if (!this.dead && this.hurtFlash === 0 && this.health < 100) {
      this.health = Math.min(100, this.health + dt * 4);
    }

    if (this.monsters.every((monster) => !monster.alive)) {
      this.reset();
      this.kills = 10;
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    const image = ctx.createImageData(WIDTH, HEIGHT);
    const data = image.data;
    for (let y = 0; y < HEIGHT; y += 1) {
      const ceiling = y < HEIGHT / 2;
      const shade = ceiling ? 28 + y * 0.15 : 46 + (HEIGHT - y) * 0.22;
      for (let x = 0; x < WIDTH; x += 1) {
        const i = (y * WIDTH + x) * 4;
        data[i] = ceiling ? shade * 0.45 : shade * 0.7;
        data[i + 1] = ceiling ? shade * 0.28 : shade * 0.42;
        data[i + 2] = ceiling ? shade * 0.22 : shade * 0.28;
        data[i + 3] = 255;
      }
    }

    ctx.putImageData(image, 0, 0);

    for (let col = 0; col < WIDTH; col += 1) {
      const rayAngle = this.angle - FOV / 2 + (col / WIDTH) * FOV;
      const hit = this.cast(rayAngle);
      const dist = Math.max(hit.dist * Math.cos(rayAngle - this.angle), 0.05);
      this.zbuffer[col] = dist;
      const wallH = Math.min(HEIGHT * 1.8, HEIGHT / dist);
      const start = Math.max(0, Math.floor(HEIGHT / 2 - wallH / 2));
      const end = Math.min(HEIGHT - 1, Math.floor(HEIGHT / 2 + wallH / 2));
      const fog = Math.max(0.18, 1 - dist / 14);
      const base = hit.side === 1 ? 0.72 : 1;
      if (ready(this.wall)) {
        const rayDirX = Math.cos(rayAngle);
        const rayDirY = Math.sin(rayAngle);
        const hitX = this.x + rayDirX * hit.dist;
        const hitY = this.y + rayDirY * hit.dist;
        const wallCoord = hit.side === 0 ? hitY : hitX;
        let texX = Math.floor((wallCoord - Math.floor(wallCoord)) * this.wall.naturalWidth);
        if ((hit.side === 0 && rayDirX > 0) || (hit.side === 1 && rayDirY < 0)) {
          texX = this.wall.naturalWidth - texX - 1;
        }
        texX = Math.max(0, Math.min(this.wall.naturalWidth - 1, texX));
        ctx.drawImage(this.wall, texX, 0, 1, this.wall.naturalHeight, col, start, 1, end - start + 1);
        ctx.fillStyle = `rgba(6, 3, 2, ${(1 - fog * base) * 0.85})`;
        ctx.fillRect(col, start, 1, end - start + 1);
      } else {
        const tint = ((hit.mapX * 13 + hit.mapY * 7) % 5) * 8;
        ctx.fillStyle = `rgb(${(118 + tint) * fog * base}, ${(62 + tint * 0.4) * fog * base}, ${38 * fog * base})`;
        ctx.fillRect(col, start, 1, end - start + 1);
      }
    }

    this.drawSprites(ctx);
    this.drawShots(ctx);
    this.drawWeapon(ctx);
    if (this.hurtFlash > 0) {
      ctx.fillStyle = `rgba(140, 12, 8, ${Math.min(0.45, this.hurtFlash * 1.6)})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
    if (this.muzzle > 0) {
      ctx.fillStyle = 'rgba(255, 214, 120, 0.42)';
      ctx.fillRect(WIDTH / 2 - 8, HEIGHT / 2 + 22, 16, 12);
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

  private cast(angle: number) {
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    let mapX = this.x | 0;
    let mapY = this.y | 0;
    const deltaX = Math.abs(1 / (dirX || 1e-6));
    const deltaY = Math.abs(1 / (dirY || 1e-6));
    const stepX = dirX < 0 ? -1 : 1;
    const stepY = dirY < 0 ? -1 : 1;
    let sideX = dirX < 0 ? (this.x - mapX) * deltaX : (mapX + 1 - this.x) * deltaX;
    let sideY = dirY < 0 ? (this.y - mapY) * deltaY : (mapY + 1 - this.y) * deltaY;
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
    return { dist: Math.max(dist, 0.05), side, mapX, mapY };
  }

  private drawSprites(ctx: CanvasRenderingContext2D) {
    const ordered = this.monsters
      .filter((monster) => monster.alive || monster.hurt > 0)
      .map((monster) => ({ monster, dist: Math.hypot(monster.x - this.x, monster.y - this.y) }))
      .sort((a, b) => b.dist - a.dist);

    for (const { monster, dist } of ordered) {
      if (!monster.alive && monster.hurt <= 0) continue;
      const dx = monster.x - this.x;
      const dy = monster.y - this.y;
      const rel = Math.atan2(Math.sin(Math.atan2(dy, dx) - this.angle), Math.cos(Math.atan2(dy, dx) - this.angle));
      if (Math.abs(rel) > FOV) continue;
      const size = Math.min(HEIGHT * 0.86, (HEIGHT * 0.92) / Math.max(dist, 0.35));
      const art = this.monsterArt[monster.kind];
      const aspect = ready(art) ? art.naturalWidth / art.naturalHeight : 1;
      const drawW = size * aspect;
      const screenX = WIDTH / 2 + Math.tan(rel) * (WIDTH / 2) / Math.tan(FOV / 2);
      const left = Math.floor(screenX - drawW / 2);
      const top = Math.floor(HEIGHT / 2 - size / 2 + size * 0.08);
      const fog = Math.max(0.28, 1 - dist / 12);
      if (ready(art)) {
        for (let sx = 0; sx < drawW; sx += 1) {
          const col = Math.floor(left + sx);
          if (col < 0 || col >= WIDTH || dist >= this.zbuffer[col]) continue;
          const texX = Math.floor((sx / drawW) * art.naturalWidth);
          ctx.globalAlpha = monster.alive ? fog : 0.35;
          ctx.drawImage(art, texX, 0, 1, art.naturalHeight, col, top, 1, size);
        }
        if (monster.hurt > 0) {
          ctx.globalAlpha = 0.45;
          ctx.fillStyle = '#f2d2a2';
          ctx.fillRect(left, top, drawW, size);
        }
      } else {
        for (let sx = 0; sx < size; sx += 1) {
          const col = Math.floor(left + sx);
          if (col < 0 || col >= WIDTH || dist >= this.zbuffer[col]) continue;
          const texX = Math.floor((sx / size) * 16);
          for (let sy = 0; sy < size; sy += 1) {
            const row = top + sy;
            if (row < 0 || row >= HEIGHT) continue;
            const texY = Math.floor((sy / size) * 16);
            const color = this.sprite[monster.kind][texY * 16 + texX];
            if (!color) continue;
            ctx.fillStyle = monster.hurt > 0 ? '#f2d2a2' : color;
            ctx.globalAlpha = monster.alive ? fog : 0.35;
            ctx.fillRect(col, row, 1, 1);
          }
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawShots(ctx: CanvasRenderingContext2D) {
    for (const shot of this.shots) {
      const dx = shot.x - this.x;
      const dy = shot.y - this.y;
      const dist = Math.max(Math.hypot(dx, dy), 0.35);
      const rel = Math.atan2(Math.sin(Math.atan2(dy, dx) - this.angle), Math.cos(Math.atan2(dy, dx) - this.angle));
      if (Math.abs(rel) > FOV) continue;
      const size = Math.max(2, 8 / dist);
      const screenX = WIDTH / 2 + Math.tan(rel) * (WIDTH / 2) / Math.tan(FOV / 2);
      const col = Math.round(screenX);
      if (col < 0 || col >= WIDTH || dist >= this.zbuffer[col]) continue;
      ctx.fillStyle = '#ffe08a';
      ctx.fillRect(screenX - size / 2, HEIGHT / 2 - size / 2, size, size);
    }
    if (this.muzzle <= 0) return;
    ctx.strokeStyle = 'rgba(255, 220, 130, 0.9)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const traces = this.weapon === 1 ? [-7, 0, 7] : [0];
    for (const offset of traces) {
      ctx.moveTo(WIDTH / 2 + 10, HEIGHT - 22);
      ctx.lineTo(WIDTH / 2 + offset, HEIGHT / 2 + 6);
    }
    ctx.stroke();
  }

  private drawWeapon(ctx: CanvasRenderingContext2D) {
    const frames = this.guns[this.weapon];
    const art = this.muzzle > 0 && ready(frames[1]) ? frames[1] : frames[0];
    if (ready(art)) {
      const height = this.weapon === 2 ? 64 : 78;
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

  private makeSprite(): string[][] {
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
}

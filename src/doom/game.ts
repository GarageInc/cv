import {
  LOOK_SENSITIVITY,
  MONSTER_SPAWNS,
  MOVE_SPEED,
  START_AMMO,
  TURN_SPEED,
  WEAPONS,
} from './constants';
import { blocked, lineClear } from './map';

export interface HudState {
  health: number;
  ammo: number;
  weapon: string;
  kills: number;
  hurt: boolean;
  dead: boolean;
  shotsFired: number;
}

export interface Monster {
  x: number;
  y: number;
  hp: number;
  cooldown: number;
  alive: boolean;
  hurt: number;
  kind: number;
  anim: number;
  attack: number;
  attackSpan: number;
  dying: number;
  heading: number;
  wander: number;
}

export interface Shot {
  x: number;
  y: number;
  life: number;
}

export function sameHud(left: HudState, right: HudState) {
  return (
    left.health === right.health &&
    left.ammo === right.ammo &&
    left.weapon === right.weapon &&
    left.kills === right.kills &&
    left.hurt === right.hurt &&
    left.dead === right.dead &&
    left.shotsFired === right.shotsFired
  );
}

export class CorridorGame {
  x = 2.5;
  y = 1.5;
  angle = 0;
  health = 100;
  ammo = START_AMMO[0];
  weapon = 0;
  ammoPool = [...START_AMMO];
  kills = 0;
  shotsFired = 0;
  sounds: string[] = [];
  fireCooldown = 0;
  hurtFlash = 0;
  muzzle = 0;
  dead = false;
  keys = new Set<string>();
  monsters: Monster[] = [];
  shots: Shot[] = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.x = 2.5;
    this.y = 1.5;
    this.angle = 0;
    this.health = 100;
    this.weapon = 0;
    this.ammoPool = [...START_AMMO];
    this.ammo = this.ammoPool[0];
    this.kills = 0;
    this.shotsFired = 0;
    this.sounds = [];
    this.fireCooldown = 0;
    this.hurtFlash = 0;
    this.muzzle = 0;
    this.dead = false;
    this.keys.clear();
    this.shots = [];
    this.monsters = MONSTER_SPAWNS.map((spawn, index) => ({
      x: spawn.x,
      y: spawn.y,
      hp: spawn.hp,
      cooldown: spawn.cooldown,
      alive: true,
      hurt: 0,
      kind: spawn.kind,
      anim: index * 0.07,
      attack: 0,
      attackSpan: 0.42,
      dying: 0,
      heading: index * 0.7,
      wander: 0.4 + (index % 3) * 0.25,
    }));
  }

  hud(): HudState {
    return {
      health: Math.round(this.health),
      ammo: this.ammo,
      weapon: WEAPONS[this.weapon].name,
      kills: this.kills,
      hurt: this.hurtFlash > 0,
      dead: this.dead,
      shotsFired: this.shotsFired,
    };
  }

  look(deltaX: number) {
    if (this.dead) return;
    this.angle += deltaX * LOOK_SENSITIVITY;
  }

  switchWeapon(direction: number) {
    if (this.dead || direction === 0) return;
    this.weapon = (this.weapon + direction + WEAPONS.length) % WEAPONS.length;
    this.ammo = this.ammoPool[this.weapon];
    this.sounds.push('switch');
  }

  selectWeapon(index: number) {
    if (index === this.weapon) return;
    this.switchWeapon(index - this.weapon);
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
    this.shotsFired += 1;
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
      best.hurt = 0.28;
      best.attack = 0;
      this.shots.push({ x: best.x, y: best.y, life: 0.12 });
      this.sounds.push(best.hp <= 0 ? 'hit' : 'pain');
      if (best.hp <= 0) {
        best.alive = false;
        best.dying = 0;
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
    let write = 0;
    for (let i = 0; i < this.shots.length; i += 1) {
      const shot = this.shots[i];
      shot.life -= dt;
      if (shot.life > 0) {
        this.shots[write] = shot;
        write += 1;
      }
    }
    this.shots.length = write;
    if (this.dead) return;

    let forward = 0;
    let strafe = 0;
    const keys = this.keys;
    if (keys.has('w') || keys.has('arrowup')) forward += 1;
    if (keys.has('s') || keys.has('arrowdown')) forward -= 1;
    if (keys.has('d')) strafe += 1;
    if (keys.has('a')) strafe -= 1;
    if (keys.has('arrowleft')) this.angle -= TURN_SPEED * dt;
    if (keys.has('arrowright')) this.angle += TURN_SPEED * dt;
    if (keys.has(' ') && WEAPONS[this.weapon].name === 'Chaingun') this.fire();

    const dirX = Math.cos(this.angle);
    const dirY = Math.sin(this.angle);
    const strafeX = Math.cos(this.angle + Math.PI / 2);
    const strafeY = Math.sin(this.angle + Math.PI / 2);
    const nextX = this.x + (dirX * forward + strafeX * strafe) * MOVE_SPEED * dt;
    const nextY = this.y + (dirY * forward + strafeY * strafe) * MOVE_SPEED * dt;
    if (!blocked(nextX, this.y)) this.x = nextX;
    if (!blocked(this.x, nextY)) this.y = nextY;

    for (const monster of this.monsters) {
      monster.cooldown = Math.max(0, monster.cooldown - dt);
      monster.hurt = Math.max(0, monster.hurt - dt);
      monster.anim += dt;
      monster.attack = Math.max(0, monster.attack - dt);
      if (!monster.alive) {
        monster.dying += dt;
        continue;
      }
      const dx = this.x - monster.x;
      const dy = this.y - monster.y;
      const dist = Math.hypot(dx, dy);
      const seesPlayer = dist < 12 && lineClear(monster.x, monster.y, this.x, this.y);
      if (seesPlayer) {
        monster.heading = Math.atan2(dy, dx);
      } else {
        monster.wander -= dt;
        if (monster.wander <= 0) {
          monster.heading += (monster.kind === 0 ? 0.9 : -1.1) + (monster.anim % 1) - 0.5;
          monster.wander = 0.7 + (monster.kind === 0 ? 0.4 : 0.8);
        }
      }
      if (dist > 0.95 || !seesPlayer) {
        const speed = monster.kind === 0 ? 0.9 : 0.68;
        const stepX = monster.x + Math.cos(monster.heading) * speed * dt;
        const stepY = monster.y + Math.sin(monster.heading) * speed * dt;
        const movedX = !blocked(stepX, monster.y, 0.18);
        const movedY = !blocked(monster.x, stepY, 0.18);
        if (movedX) monster.x = stepX;
        if (movedY) monster.y = stepY;
        if (!movedX && !movedY) {
          monster.heading += Math.PI / 2;
          monster.wander = 0.35;
        }
      }
      if (seesPlayer && dist < 1.05 && monster.cooldown === 0) {
        this.health = Math.max(0, this.health - (monster.kind === 0 ? 5 : 3));
        this.hurtFlash = 0.22;
        this.sounds.push('hurt');
        monster.cooldown = 1.7;
        monster.attack = monster.attackSpan;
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
}

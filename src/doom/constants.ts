export const WIDTH = 320;
export const HEIGHT = 200;
export const FOV = Math.PI / 3;
export const MOVE_SPEED = 2.4;
export const TURN_SPEED = 2.2;
export const LOOK_SENSITIVITY = 0.0032;
export const HUD_INTERVAL_MS = 80;
export const MAX_FRAME_DT = 0.05;

export const MAP = [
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
] as const;

export const WEAPONS = [
  { name: 'Pistol', cooldown: 0.34, damage: 1, spread: 0.18, sound: 'pistol', startAmmo: 50 },
  { name: 'Shotgun', cooldown: 0.72, damage: 3, spread: 0.34, sound: 'shotgun', startAmmo: 16 },
  { name: 'Chaingun', cooldown: 0.11, damage: 1, spread: 0.14, sound: 'pistol', startAmmo: 80 },
] as const;

export const START_AMMO = WEAPONS.map((weapon) => weapon.startAmmo);

export const MONSTER_SPAWNS = [
  { x: 8.5, y: 1.5, hp: 3, cooldown: 0, kind: 0 },
  { x: 14.5, y: 3.5, hp: 3, cooldown: 0.4, kind: 1 },
  { x: 20.5, y: 1.5, hp: 4, cooldown: 0.2, kind: 0 },
  { x: 4.5, y: 7.5, hp: 3, cooldown: 0.8, kind: 1 },
  { x: 12.5, y: 7.5, hp: 4, cooldown: 0.1, kind: 0 },
  { x: 20.5, y: 8.5, hp: 3, cooldown: 0.6, kind: 1 },
  { x: 3.5, y: 12.5, hp: 3, cooldown: 0.3, kind: 0 },
  { x: 10.5, y: 12.5, hp: 4, cooldown: 0.5, kind: 1 },
  { x: 18.5, y: 14.5, hp: 3, cooldown: 0.7, kind: 0 },
  { x: 7.5, y: 14.2, hp: 3, cooldown: 0.2, kind: 1 },
] as const;

export const MOVE_KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ']);
export const WEAPON_KEYS = new Set(['1', '2', '3']);

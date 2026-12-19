import trooUrl from './assets/trooa1.png';
import trooWalkB from './assets/troob1.png';
import trooWalkC from './assets/trooc1.png';
import trooWalkD from './assets/trood1.png';
import trooAttackA from './assets/trooe1.png';
import trooAttackB from './assets/troof1.png';
import trooAttackC from './assets/troog1.png';
import trooPain from './assets/trooh1.png';
import trooDeathA from './assets/trooi0.png';
import trooDeathB from './assets/trooj0.png';
import trooDeathC from './assets/trook0.png';
import trooDeathD from './assets/trool0.png';
import trooDeathE from './assets/troom0.png';
import sargUrl from './assets/sarga1.png';
import sargWalkB from './assets/sargb1.png';
import sargWalkC from './assets/sargc1.png';
import sargWalkD from './assets/sargd1.png';
import sargAttackA from './assets/sarge1.png';
import sargAttackB from './assets/sargf1.png';
import sargAttackC from './assets/sargg1.png';
import sargAttackD from './assets/sargh1.png';
import sargPain from './assets/sargi0.png';
import sargDeathA from './assets/sargj0.png';
import sargDeathB from './assets/sargk0.png';
import sargDeathC from './assets/sargl0.png';
import sargDeathD from './assets/sargm0.png';
import sargDeathE from './assets/sargn0.png';
import gunUrl from './assets/shtga0.png';
import gunFlashUrl from './assets/shtgb0.png';
import pistolUrl from './assets/pisga0.png';
import pistolFlashUrl from './assets/pisgb0.png';
import chaingunUrl from './assets/chgga0.png';
import chaingunFlashUrl from './assets/chgfa0.png';
import wallUrl from './assets/brown1.png';
import emptySound from './assets/dsnoway.wav';
import hitSound from './assets/dsoof.wav';
import hurtSound from './assets/dsplpain.wav';
import painSound from './assets/dspopain.wav';
import pistolSound from './assets/dspistol.wav';
import shotgunSound from './assets/dsshotgn.wav';
import switchSound from './assets/dswpnup.wav';
import type { Monster } from './game';

function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  return image;
}

function loadFrames(urls: string[]) {
  return urls.map(loadImage);
}

export function imageReady(image: HTMLImageElement) {
  return image.complete && image.naturalWidth > 0;
}

const WALK_FRAME = 0.14;
const ATTACK_FRAME = 0.12;
const DEATH_FRAME = 0.1;

const monsterSets = [
  {
    walk: loadFrames([trooUrl, trooWalkB, trooWalkC, trooWalkD]),
    attack: loadFrames([trooAttackA, trooAttackB, trooAttackC]),
    pain: loadImage(trooPain),
    death: loadFrames([trooDeathA, trooDeathB, trooDeathC, trooDeathD, trooDeathE]),
  },
  {
    walk: loadFrames([sargUrl, sargWalkB, sargWalkC, sargWalkD]),
    attack: loadFrames([sargAttackA, sargAttackB, sargAttackC, sargAttackD]),
    pain: loadImage(sargPain),
    death: loadFrames([sargDeathA, sargDeathB, sargDeathC, sargDeathD, sargDeathE]),
  },
];

export function monsterStandHeight(kind: number) {
  const walk = monsterSets[kind].walk[0];
  return imageReady(walk) ? walk.naturalHeight : 60;
}

export function monsterFrame(monster: Monster) {
  const set = monsterSets[monster.kind];
  if (!monster.alive) {
    const index = Math.min(set.death.length - 1, Math.floor(monster.dying / DEATH_FRAME));
    return set.death[index];
  }
  if (monster.hurt > 0) return set.pain;
  if (monster.attack > 0) {
    const index = Math.min(set.attack.length - 1, Math.floor((monster.attackSpan - monster.attack) / ATTACK_FRAME));
    return set.attack[index];
  }
  return set.walk[Math.floor(monster.anim / WALK_FRAME) % set.walk.length];
}

export const wallArt = loadImage(wallUrl);
export const weaponArt = [
  [loadImage(pistolUrl), loadImage(pistolFlashUrl)],
  [loadImage(gunUrl), loadImage(gunFlashUrl)],
  [loadImage(chaingunUrl), loadImage(chaingunFlashUrl)],
];

export const SOUND_URLS: Record<string, string> = {
  empty: emptySound,
  hit: hitSound,
  hurt: hurtSound,
  pain: painSound,
  pistol: pistolSound,
  shotgun: shotgunSound,
  switch: switchSound,
};

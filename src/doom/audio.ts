import { SOUND_URLS } from './assets';

const pools = new Map<string, HTMLAudioElement[]>();

function poolFor(name: string, src: string) {
  const existing = pools.get(name);
  if (existing) return existing;
  const created = [new Audio(src), new Audio(src)];
  for (const audio of created) audio.preload = 'auto';
  pools.set(name, created);
  return created;
}

export function playSound(name: string) {
  const src = SOUND_URLS[name];
  if (!src) return;
  const pool = poolFor(name, src);
  const audio = pool.find((item) => item.paused || item.ended) ?? pool[0];
  audio.currentTime = 0;
  audio.volume = name === 'switch' || name === 'empty' ? 0.38 : 0.55;
  void audio.play().catch(() => undefined);
}

export function playSounds(names: string[]) {
  for (const name of names) playSound(name);
}

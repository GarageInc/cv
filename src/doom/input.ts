import { MOVE_KEYS, WEAPON_KEYS } from './constants';
import type { CorridorGame } from './game';

interface Gesture {
  x: number;
  y: number;
  moved: number;
  switched: boolean;
  touch: boolean;
}

export function bindGameInput(
  canvas: HTMLCanvasElement,
  game: CorridorGame,
  publishHud: () => void,
) {
  let lastPointer: { x: number; y: number } | null = null;
  let gesture: Gesture | null = null;

  const onKey = (event: KeyboardEvent, down: boolean) => {
    const key = event.key.toLowerCase();
    if (MOVE_KEYS.has(key) || WEAPON_KEYS.has(key)) event.preventDefault();
    if (down && WEAPON_KEYS.has(key)) {
      game.selectWeapon(Number(key) - 1);
      publishHud();
      return;
    }
    if (key === ' ') {
      if (down) {
        game.keys.add(' ');
        game.fire();
      } else {
        game.keys.delete(' ');
      }
      return;
    }
    if (!MOVE_KEYS.has(key)) return;
    if (down) game.keys.add(key);
    else game.keys.delete(key);
  };

  const onKeyDown = (event: KeyboardEvent) => onKey(event, true);
  const onKeyUp = (event: KeyboardEvent) => onKey(event, false);
  const clearKeys = () => game.keys.clear();

  const onWheel = (event: WheelEvent) => {
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (Math.abs(delta) < 4) return;
    event.preventDefault();
    game.switchWeapon(delta > 0 ? 1 : -1);
    publishHud();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') {
      if (document.pointerLockElement === canvas) game.look(event.movementX);
      return;
    }
    if (gesture) {
      gesture.moved = Math.max(gesture.moved, Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y));
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      if (!gesture.switched && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        gesture.switched = true;
        game.switchWeapon(dx > 0 ? -1 : 1);
        publishHud();
        return;
      }
      if (gesture.switched) return;
    }
    const previous = lastPointer;
    lastPointer = { x: event.clientX, y: event.clientY };
    if (!previous) return;
    game.look(event.clientX - previous.x);
  };

  const onPointerDown = (event: PointerEvent) => {
    lastPointer = { x: event.clientX, y: event.clientY };
    gesture = {
      x: event.clientX,
      y: event.clientY,
      moved: 0,
      switched: false,
      touch: event.pointerType !== 'mouse',
    };
    canvas.setPointerCapture(event.pointerId);
    if (game.dead) {
      game.reset();
      publishHud();
      gesture.switched = true;
      return;
    }
    if (event.pointerType === 'mouse' && document.pointerLockElement !== canvas) {
      const lock = canvas.requestPointerLock();
      if (lock && typeof lock.catch === 'function') {
        void lock.catch(() => game.fire());
      }
      return;
    }
    if (event.pointerType === 'mouse' && event.button === 0) game.fire();
  };

  const onPointerUp = () => {
    const current = gesture;
    gesture = null;
    lastPointer = null;
    if (!current || current.switched || current.moved > 16) return;
    if (current.touch && !game.dead) game.fire();
  };

  const onPointerLeave = () => {
    if (gesture?.touch) return;
    lastPointer = null;
  };

  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearKeys);

  return () => {
    canvas.removeEventListener('wheel', onWheel);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
    canvas.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', clearKeys);
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    game.keys.clear();
  };
}

export function holdKey(game: CorridorGame, key: string, down: boolean) {
  if (down) game.keys.add(key);
  else game.keys.delete(key);
}
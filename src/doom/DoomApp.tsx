import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { resumeData } from '../data/resumeData';
import type { ResumeProfile } from '../data/profileData';
import { CorridorGame, type HudState } from './engine';
import licenseUrl from './assets/COPYING.txt?url';
import emptySound from './assets/dsnoway.wav';
import hitSound from './assets/dsoof.wav';
import hurtSound from './assets/dsplpain.wav';
import painSound from './assets/dspopain.wav';
import pistolSound from './assets/dspistol.wav';
import shotgunSound from './assets/dsshotgn.wav';
import switchSound from './assets/dswpnup.wav';

const SOUND: Record<string, string> = {
  empty: emptySound,
  hit: hitSound,
  hurt: hurtSound,
  pain: painSound,
  pistol: pistolSound,
  shotgun: shotgunSound,
  switch: switchSound,
};

function playSound(name: string) {
  const src = SOUND[name];
  if (!src) return;
  const audio = new Audio(src);
  audio.volume = name === 'switch' || name === 'empty' ? 0.38 : 0.55;
  void audio.play().catch(() => undefined);
}

export default function DoomApp({
  profile,
  embedded = false,
  onExit,
}: {
  profile: ResumeProfile;
  embedded?: boolean;
  onExit?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef(new CorridorGame());
  const hudTimer = useRef(0);
  const [hud, setHud] = useState<HudState>(() => gameRef.current.hud());
  const lastPointer = useRef<{ x: number; y: number } | null>(null);
  const gesture = useRef<{ x: number; y: number; moved: number; switched: boolean; touch: boolean } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.imageSmoothingEnabled = false;
    let frame = 0;
    let previous = performance.now();
    const game = gameRef.current;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      game.update(dt);
      for (const sound of game.drainSounds()) playSound(sound);
      game.render(context);
      if (now - hudTimer.current > 80) {
        hudTimer.current = now;
        setHud(game.hud());
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);

    const onKey = (event: KeyboardEvent, down: boolean) => {
      const key = event.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', '1', '2', '3'].includes(key)) {
        event.preventDefault();
      }
      if (down && (key === '1' || key === '2' || key === '3')) {
        const next = Number(key) - 1;
        if (next !== game.weapon) {
          game.switchWeapon(next - game.weapon);
          setHud(game.hud());
        }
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
      if (down) game.keys.add(key);
      else game.keys.delete(key);
    };
    const onKeyDown = (event: KeyboardEvent) => onKey(event, true);
    const onKeyUp = (event: KeyboardEvent) => onKey(event, false);
    const onWheel = (event: WheelEvent) => {
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (Math.abs(delta) < 4) return;
      event.preventDefault();
      game.switchWeapon(delta > 0 ? 1 : -1);
      setHud(game.hud());
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.cancelAnimationFrame(frame);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    };
  }, []);

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.pointerType === 'mouse') {
      if (document.pointerLockElement === event.currentTarget) gameRef.current.look(event.movementX);
      return;
    }
    const current = gesture.current;
    if (current) {
      current.moved = Math.max(current.moved, Math.hypot(event.clientX - current.x, event.clientY - current.y));
      const dx = event.clientX - current.x;
      const dy = event.clientY - current.y;
      if (!current.switched && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        current.switched = true;
        gameRef.current.switchWeapon(dx > 0 ? -1 : 1);
        setHud(gameRef.current.hud());
        return;
      }
      if (current.switched) return;
    }
    const previous = lastPointer.current;
    lastPointer.current = { x: event.clientX, y: event.clientY };
    if (!previous) return;
    gameRef.current.look(event.clientX - previous.x);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    lastPointer.current = { x: event.clientX, y: event.clientY };
    gesture.current = {
      x: event.clientX,
      y: event.clientY,
      moved: 0,
      switched: false,
      touch: event.pointerType !== 'mouse',
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (gameRef.current.dead) {
      gameRef.current.reset();
      setHud(gameRef.current.hud());
      if (gesture.current) gesture.current.switched = true;
      return;
    }
    if (event.pointerType === 'mouse' && document.pointerLockElement !== event.currentTarget) {
      const lock = event.currentTarget.requestPointerLock();
      if (lock && typeof lock.catch === 'function') {
        void lock.catch(() => gameRef.current.fire());
      }
      return;
    }
    if (event.pointerType === 'mouse' && event.button === 0) gameRef.current.fire();
  };

  const onPointerUp = () => {
    const current = gesture.current;
    gesture.current = null;
    lastPointer.current = null;
    if (!current || current.switched || current.moved > 16) return;
    if (current.touch && !gameRef.current.dead) gameRef.current.fire();
  };

  const hold = (key: string, down: boolean) => {
    if (down) gameRef.current.keys.add(key);
    else gameRef.current.keys.delete(key);
  };

  return (
    <div className={`arena${embedded ? ' is-embedded' : ''}${hud.hurt ? ' is-hurt' : ''}`}>
      <canvas
        ref={canvasRef}
        className="arena-view"
        width={320}
        height={200}
        aria-label="Corridor shooter. Swipe to change weapon, tap to fire."
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => {
          if (gesture.current?.touch) return;
          lastPointer.current = null;
        }}
      />

      <header className="arena-hud">
        <div className="arena-id">
          <p className="arena-kicker">Corridor</p>
          <h1>{profile.name}</h1>
          <p>{resumeData.title}</p>
        </div>
        <dl>
          <div>
            <dt>Health</dt>
            <dd>{hud.health}</dd>
          </div>
          <div>
            <dt>{hud.weapon}</dt>
            <dd>{hud.ammo}</dd>
          </div>
          <div>
            <dt>Down</dt>
            <dd>{hud.kills}</dd>
          </div>
        </dl>
        {onExit && (
          <button type="button" onClick={onExit}>
            Desktop
          </button>
        )}
        <div className="arena-meta">
          <p className="arena-help">
            Click to capture the mouse. Swipe sideways or scroll to change weapon. Click or tap to fire. WASD walks.
            {embedded ? ' Esc returns to the desktop.' : ' Esc releases the mouse.'}
          </p>
          <p className="arena-credit">
            Weapons, monsters, sounds and walls from <a href={licenseUrl}>Freedoom</a>, BSD license.
          </p>
        </div>
      </header>

      {hud.dead && (
        <div className="arena-dead" role="status">
          <p>The corridor got you.</p>
          <button
            type="button"
            onClick={() => {
              gameRef.current.reset();
              setHud(gameRef.current.hud());
            }}
          >
            Stand up
          </button>
        </div>
      )}

      <div className="arena-pad" aria-label="Move">
        <button type="button" onPointerDown={() => hold('w', true)} onPointerUp={() => hold('w', false)} onPointerLeave={() => hold('w', false)}>
          W
        </button>
        <button type="button" onPointerDown={() => hold('a', true)} onPointerUp={() => hold('a', false)} onPointerLeave={() => hold('a', false)}>
          A
        </button>
        <button type="button" onPointerDown={() => hold('s', true)} onPointerUp={() => hold('s', false)} onPointerLeave={() => hold('s', false)}>
          S
        </button>
        <button type="button" onPointerDown={() => hold('d', true)} onPointerUp={() => hold('d', false)} onPointerLeave={() => hold('d', false)}>
          D
        </button>
      </div>
    </div>
  );
}

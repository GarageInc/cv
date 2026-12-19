import { memo, useEffect, useRef } from 'react';
import { playSounds } from './audio';
import { HEIGHT, HUD_INTERVAL_MS, MAX_FRAME_DT, WIDTH } from './constants';
import type { CorridorGame, HudState } from './game';
import { sameHud } from './game';
import { bindGameInput } from './input';
import { CorridorRenderer } from './renderer';

export const GameView = memo(function GameView({
  game,
  onHud,
  onShot,
}: {
  game: CorridorGame;
  onHud: (hud: HudState) => void;
  onShot: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onHudRef = useRef(onHud);
  const onShotRef = useRef(onShot);
  onHudRef.current = onHud;
  onShotRef.current = onShot;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.imageSmoothingEnabled = false;

    const renderer = new CorridorRenderer();
    let frame = 0;
    let previous = performance.now();
    let hudAt = 0;
    let lastHud = game.hud();
    let lastShots = game.shotsFired;
    let running = true;

    const publish = () => {
      const next = game.hud();
      if (sameHud(lastHud, next)) return;
      lastHud = next;
      onHudRef.current(next);
    };

    const tick = (now: number) => {
      if (!running) return;
      const dt = Math.min(MAX_FRAME_DT, (now - previous) / 1000);
      previous = now;
      game.update(dt);
      playSounds(game.drainSounds());
      if (game.shotsFired < lastShots) lastShots = game.shotsFired;
      while (lastShots < game.shotsFired) {
        lastShots += 1;
        onShotRef.current();
      }
      renderer.render(game, context);
      if (now - hudAt > HUD_INTERVAL_MS) {
        hudAt = now;
        publish();
      }
      frame = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        window.cancelAnimationFrame(frame);
        game.keys.clear();
        return;
      }
      if (running) return;
      running = true;
      previous = performance.now();
      frame = window.requestAnimationFrame(tick);
    };

    const unbind = bindGameInput(canvas, game, publish);
    document.addEventListener('visibilitychange', onVisibility);
    frame = window.requestAnimationFrame(tick);

    return () => {
      running = false;
      window.cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', onVisibility);
      unbind();
    };
  }, [game]);

  return (
    <canvas
      ref={canvasRef}
      className="arena-view"
      width={WIDTH}
      height={HEIGHT}
      aria-label="Corridor shooter. Swipe to change weapon, tap to fire."
    />
  );
});

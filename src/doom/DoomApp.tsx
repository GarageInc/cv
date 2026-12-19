import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { resumeData } from '../data/resumeData';
import type { ResumeProfile } from '../data/profileData';
import { CorridorGame, type HudState } from './engine';

export default function DoomApp({ profile }: { profile: ResumeProfile }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef(new CorridorGame());
  const hudTimer = useRef(0);
  const [hud, setHud] = useState<HudState>(() => gameRef.current.hud());
  const [dossierOpen, setDossierOpen] = useState(true);
  const lastPointer = useRef<{ x: number; y: number } | null>(null);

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
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        event.preventDefault();
      }
      if (key === ' ') {
        if (down) game.fire();
        return;
      }
      if (down) game.keys.add(key);
      else game.keys.delete(key);
    };
    const onKeyDown = (event: KeyboardEvent) => onKey(event, true);
    const onKeyUp = (event: KeyboardEvent) => onKey(event, false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.pointerType === 'mouse') {
      if (document.pointerLockElement === event.currentTarget) gameRef.current.look(event.movementX);
      return;
    }
    const previous = lastPointer.current;
    lastPointer.current = { x: event.clientX, y: event.clientY };
    if (!previous) return;
    gameRef.current.look(event.clientX - previous.x);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    lastPointer.current = { x: event.clientX, y: event.clientY };
    if (gameRef.current.dead) {
      gameRef.current.reset();
      setHud(gameRef.current.hud());
      return;
    }
    if (event.pointerType === 'mouse' && document.pointerLockElement !== event.currentTarget) {
      const lock = event.currentTarget.requestPointerLock();
      if (lock && typeof lock.catch === 'function') {
        void lock.catch(() => gameRef.current.fire());
      }
      return;
    }
    if (event.button === 0) gameRef.current.fire();
  };

  const hold = (key: string, down: boolean) => {
    if (down) gameRef.current.keys.add(key);
    else gameRef.current.keys.delete(key);
  };

  return (
    <div className={`arena${hud.hurt ? ' is-hurt' : ''}${dossierOpen ? '' : ' is-wide'}`}>
      <canvas
        ref={canvasRef}
        className="arena-view"
        width={320}
        height={200}
        aria-label="Corridor shooter. Move the mouse to look, click to fire."
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onPointerUp={() => {
          lastPointer.current = null;
        }}
        onPointerLeave={() => {
          lastPointer.current = null;
        }}
      />

      <header className="arena-hud">
        <p className="arena-kicker">Corridor</p>
        <h1>{profile.name}</h1>
        <p>{resumeData.title}</p>
        <dl>
          <div>
            <dt>Health</dt>
            <dd>{hud.health}</dd>
          </div>
          <div>
            <dt>Shells</dt>
            <dd>{hud.ammo}</dd>
          </div>
          <div>
            <dt>Down</dt>
            <dd>{hud.kills}</dd>
          </div>
        </dl>
        <p className="arena-help">Click the corridor to capture the mouse. Move to look, click to fire, Esc to release. WASD walks.</p>
        <button type="button" onClick={() => setDossierOpen((open) => !open)}>
          {dossierOpen ? 'Hide dossier' : 'Show dossier'}
        </button>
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

      {dossierOpen && (
        <aside className="dossier">
          <p className="dossier-kicker">Dossier</p>
          <h2>{profile.name}</h2>
          <p className="dossier-title">{resumeData.title}</p>
          <p>{resumeData.summary[0]}</p>
          <nav>
            <a href={`${import.meta.env.BASE_URL}`}>Classic CV</a>
            <a href={`${import.meta.env.BASE_URL}windows/`}>Windows CV</a>
            <a href={`${import.meta.env.BASE_URL}man/`}>Man-page CV</a>
            <a href={`mailto:${profile.contact.email}`}>{profile.contact.email}</a>
            <a href={profile.contact.github} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </nav>
          <h3>Experience</h3>
          {resumeData.experience.slice(0, 4).map((entry) => (
            <article key={entry.company}>
              <strong>{entry.company}</strong>
              <span>{entry.roles[0]?.title}</span>
              <p>{entry.roles[0]?.highlights[0]}</p>
            </article>
          ))}
          <h3>Skills</h3>
          <p>{resumeData.skills.flatMap((group) => group.skills).join(' · ')}</p>
          <h3>Education</h3>
          <p>
            {resumeData.education.degree}, {resumeData.education.institution}, {resumeData.education.period}
          </p>
          <p>{resumeData.languages.map((lang) => `${lang.name} — ${lang.level}`).join(' · ')}</p>
        </aside>
      )}
    </div>
  );
}

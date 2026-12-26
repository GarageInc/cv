import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { resumeData } from '../data/resumeData';
import type { ResumeProfile } from '../data/profileData';
import { deskPackages, deskRepos } from './deskData';

export type ThemeId = 'blue' | 'olive' | 'silver';
export type SaverId = 'pipes' | 'stars' | 'none';

export function notepadText(profile: ResumeProfile) {
  const lines = [
    profile.name,
    resumeData.title,
    `${profile.contact.email} · ${profile.location}`,
    profile.contact.github,
    '',
    resumeData.summary[0],
    '',
    'Experience',
  ];
  for (const entry of resumeData.experience) {
    lines.push('', entry.company);
    for (const role of entry.roles) {
      lines.push(`${role.title} · ${role.period}`);
      for (const line of role.highlights) lines.push(`- ${line}`);
    }
  }
  lines.push('', 'Skills');
  for (const group of resumeData.skills) lines.push(`${group.category}: ${group.skills.join(', ')}`);
  lines.push('', 'Education', `${resumeData.education.degree}, ${resumeData.education.period}`);
  return lines.join('\n');
}

export function DisplayPanel({
  theme,
  saver,
  onTheme,
  onSaver,
  onPreview,
}: {
  theme: ThemeId;
  saver: SaverId;
  onTheme: (theme: ThemeId) => void;
  onSaver: (saver: SaverId) => void;
  onPreview: () => void;
}) {
  return (
    <div className="display-panel">
      <h2>Display Properties</h2>
      <fieldset>
        <legend>Appearance</legend>
        <div className="theme-row">
          {(['blue', 'olive', 'silver'] as ThemeId[]).map((id) => (
            <button key={id} type="button" className={theme === id ? 'is-active' : ''} onClick={() => onTheme(id)}>
              <i className={`theme-swatch is-${id}`} />
              {id === 'blue' ? 'Blue' : id === 'olive' ? 'Olive Green' : 'Silver'}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Screen Saver</legend>
        <label>
          <input type="radio" name="saver" checked={saver === 'pipes'} onChange={() => onSaver('pipes')} />
          Pipes
        </label>
        <label>
          <input type="radio" name="saver" checked={saver === 'stars'} onChange={() => onSaver('stars')} />
          Starfield
        </label>
        <label>
          <input type="radio" name="saver" checked={saver === 'none'} onChange={() => onSaver('none')} />
          None
        </label>
        <button type="button" onClick={onPreview} disabled={saver === 'none'}>
          Preview
        </button>
      </fieldset>
      <p className="wallpaper-credit">
        Desktop photo: Marco Rosanova, Xp Reloaded, CC BY 3.0.{' '}
        <a href="https://commons.wikimedia.org/wiki/File:Xp_Reloaded_(67866923).jpeg" target="_blank" rel="noopener noreferrer">
          Photo source
        </a>
      </p>
    </div>
  );
}

type Place = 'desktop' | 'repos' | 'npm';

export function ExplorerPanel() {
  const [place, setPlace] = useState<Place>('desktop');
  const address = place === 'desktop' ? 'My Computer' : place === 'repos' ? 'My Computer\\GitHub' : 'My Computer\\npm';
  const rows =
    place === 'repos'
      ? deskRepos.map((repo) => ({
          name: repo.name,
          detail: repo.personal ? `${repo.language} · personal` : repo.language,
          url: repo.url,
        }))
      : place === 'npm'
        ? deskPackages.map((pkg) => ({ name: pkg.name, detail: pkg.version, url: pkg.url }))
        : [];

  return (
    <div className="explorer">
      <div className="explorer-bar">
        <button type="button" onClick={() => setPlace('desktop')} disabled={place === 'desktop'}>
          Back
        </button>
        <span>{address}</span>
      </div>
      <div className="explorer-split">
        <aside>
          <button type="button" className={place === 'desktop' ? 'is-active' : ''} onClick={() => setPlace('desktop')}>
            My Computer
          </button>
          <button type="button" className={place === 'repos' ? 'is-active' : ''} onClick={() => setPlace('repos')}>
            GitHub
          </button>
          <button type="button" className={place === 'npm' ? 'is-active' : ''} onClick={() => setPlace('npm')}>
            npm
          </button>
        </aside>
        <ul>
          {place === 'desktop' ? (
            <>
              <li>
                <button type="button" onDoubleClick={() => setPlace('repos')} onClick={() => setPlace('repos')}>
                  GitHub
                </button>
                <span>{deskRepos.length} items</span>
              </li>
              <li>
                <button type="button" onDoubleClick={() => setPlace('npm')} onClick={() => setPlace('npm')}>
                  npm
                </button>
                <span>{deskPackages.length} items</span>
              </li>
            </>
          ) : (
            rows.map((row) => (
              <li key={row.name}>
                <a href={row.url} target="_blank" rel="noopener noreferrer">
                  {row.name}
                </a>
                <span>{row.detail}</span>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}

const SIZE = 9;
const MINES = 10;

function neighbors(index: number) {
  const x = index % SIZE;
  const y = Math.floor(index / SIZE);
  const cells: number[] = [];
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if (!dx && !dy) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE) cells.push(ny * SIZE + nx);
    }
  }
  return cells;
}

function plant(safe: number) {
  const mines = new Set<number>();
  while (mines.size < MINES) {
    const next = Math.floor(Math.random() * SIZE * SIZE);
    if (next !== safe) mines.add(next);
  }
  return mines;
}

export function Minesweeper() {
  const [mines, setMines] = useState<Set<number> | null>(null);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [flags, setFlags] = useState<Set<number>>(new Set());
  const [dead, setDead] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [flagMode, setFlagMode] = useState(false);
  const press = useRef<{ index: number; timer: number } | null>(null);
  const flaggedByPress = useRef(false);
  const started = mines !== null && !dead;

  useEffect(() => {
    if (!started) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [started]);

  const reset = () => {
    setMines(null);
    setOpen(new Set());
    setFlags(new Set());
    setDead(false);
    setSeconds(0);
    setFlagMode(false);
  };

  const reveal = (index: number) => {
    if (dead || flags.has(index) || open.has(index)) return;
    const field = mines ?? plant(index);
    if (!mines) setMines(field);
    if (field.has(index)) {
      setDead(true);
      setOpen(new Set(field));
      return;
    }
    const next = new Set(open);
    const stack = [index];
    while (stack.length) {
      const cell = stack.pop() as number;
      if (next.has(cell) || field.has(cell)) continue;
      next.add(cell);
      const count = neighbors(cell).filter((item) => field.has(item)).length;
      if (count === 0) stack.push(...neighbors(cell));
    }
    setOpen(next);
  };

  const toggleFlag = (index: number) => {
    if (dead || open.has(index)) return;
    setFlags((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const flag = (index: number, event: MouseEvent) => {
    event.preventDefault();
    toggleFlag(index);
  };

  const clearPress = () => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  };

  const onCellPointerDown = (index: number, event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse') return;
    flaggedByPress.current = false;
    clearPress();
    press.current = {
      index,
      timer: window.setTimeout(() => {
        flaggedByPress.current = true;
        toggleFlag(index);
        press.current = null;
      }, 420),
    };
  };

  const onCellClick = (index: number) => {
    if (flaggedByPress.current) {
      flaggedByPress.current = false;
      return;
    }
    if (flagMode) toggleFlag(index);
    else reveal(index);
  };

  const won = mines !== null && open.size === SIZE * SIZE - MINES && !dead;
  const face = dead ? ':(' : won ? 'B)' : ':)';

  return (
    <div className="mines">
      <div className="mines-head">
        <span>{String(MINES - flags.size).padStart(3, '0')}</span>
        <button type="button" onClick={reset} aria-label="New game">
          {face}
        </button>
        <button
          type="button"
          className={flagMode ? 'is-flagging' : ''}
          aria-pressed={flagMode}
          onClick={() => setFlagMode((value) => !value)}
        >
          Flag
        </button>
        <span>{String(seconds).padStart(3, '0')}</span>
      </div>
      <div className="mines-grid">
        {Array.from({ length: SIZE * SIZE }, (_, index) => {
          const shown = open.has(index) || (dead && mines?.has(index));
          const count = mines ? neighbors(index).filter((item) => mines.has(item)).length : 0;
          return (
            <button
              key={index}
              type="button"
              className={shown ? 'is-open' : ''}
              onClick={() => onCellClick(index)}
              onContextMenu={(event) => flag(index, event)}
              onPointerDown={(event) => onCellPointerDown(index, event)}
              onPointerUp={clearPress}
              onPointerCancel={clearPress}
            >
              {shown && mines?.has(index) ? '*' : shown && count ? count : flags.has(index) && !shown ? '⚑' : ''}
            </button>
          );
        })}
      </div>
      <p>{won ? 'Cleared.' : flagMode ? 'Flag mode. Tap a cell to mark a mine.' : 'Tap opens a cell. Flag mode or a long press marks a mine.'}</p>
    </div>
  );
}

export function Screensaver({ kind, onExit }: { kind: Exclude<SaverId, 'none'>; onExit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let running = true;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    const stars = Array.from({ length: 180 }, () => ({
      x: Math.random() * 2 - 1,
      y: Math.random() * 2 - 1,
      z: Math.random(),
    }));

    const colors = ['#e24b4b', '#3d8bfd', '#f0c14a', '#49b36a', '#c56ad6'];
    const pipes = [
      { x: canvas.width * 0.2, y: canvas.height * 0.3, dx: 5, dy: 0, color: 0 },
      { x: canvas.width * 0.7, y: canvas.height * 0.25, dx: 0, dy: 5, color: 1 },
      { x: canvas.width * 0.4, y: canvas.height * 0.7, dx: -5, dy: 0, color: 2 },
    ];
    context.fillStyle = '#000';
    context.fillRect(0, 0, canvas.width, canvas.height);

    const draw = () => {
      if (!running) return;
      if (kind === 'stars') {
        context.fillStyle = '#000';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = '#fff';
        for (const star of stars) {
          star.z -= reduce ? 0 : 0.012;
          if (star.z <= 0.02) {
            star.x = Math.random() * 2 - 1;
            star.y = Math.random() * 2 - 1;
            star.z = 1;
          }
          const sx = (star.x / star.z) * canvas.width * 0.5 + canvas.width / 2;
          const sy = (star.y / star.z) * canvas.height * 0.5 + canvas.height / 2;
          const size = Math.max(1, (1 - star.z) * 3);
          context.fillRect(sx, sy, size, size);
        }
      } else {
        context.fillStyle = 'rgba(0, 0, 0, 0.015)';
        context.fillRect(0, 0, canvas.width, canvas.height);
        for (const pipe of pipes) {
          context.strokeStyle = colors[pipe.color];
          context.lineWidth = 12;
          context.lineCap = 'round';
          context.beginPath();
          context.moveTo(pipe.x, pipe.y);
          pipe.x += reduce ? 0 : pipe.dx;
          pipe.y += reduce ? 0 : pipe.dy;
          if (pipe.x < 24 || pipe.x > canvas.width - 24) {
            pipe.dx *= -1;
            pipe.color = (pipe.color + 1) % colors.length;
          }
          if (pipe.y < 24 || pipe.y > canvas.height - 24) {
            pipe.dy *= -1;
            pipe.color = (pipe.color + 1) % colors.length;
          }
          if (!reduce && Math.random() < 0.03) {
            const turn = pipe.dx;
            pipe.dx = pipe.dy;
            pipe.dy = -turn;
          }
          context.lineTo(pipe.x, pipe.y);
          context.stroke();
        }
      }
      frame = window.requestAnimationFrame(draw);
    };
    frame = window.requestAnimationFrame(draw);
    window.addEventListener('resize', resize);
    return () => {
      running = false;
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, [kind]);

  useEffect(() => {
    let armed = false;
    const arm = window.setTimeout(() => {
      armed = true;
    }, 500);
    const exit = () => {
      if (armed) onExit();
    };
    window.addEventListener('pointerdown', exit);
    window.addEventListener('keydown', exit);
    window.addEventListener('pointermove', exit);
    window.addEventListener('wheel', exit, { passive: true });
    return () => {
      window.clearTimeout(arm);
      window.removeEventListener('pointerdown', exit);
      window.removeEventListener('keydown', exit);
      window.removeEventListener('pointermove', exit);
      window.removeEventListener('wheel', exit);
    };
  }, [onExit]);

  return <canvas ref={canvasRef} className="screensaver no-print" aria-label="Screensaver" />;
}

import { memo } from 'react';
import { resumeData } from '../data/resumeData';
import type { ResumeProfile } from '../data/profileData';
import licenseUrl from './assets/COPYING.txt?url';
import type { HudState } from './game';

export const ArenaHud = memo(function ArenaHud({
  profile,
  hud,
  embedded,
  onExit,
}: {
  profile: ResumeProfile;
  hud: HudState;
  embedded: boolean;
  onExit?: () => void;
}) {
  return (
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
      {onExit ? (
        <button type="button" onClick={onExit}>
          Desktop
        </button>
      ) : null}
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
  );
});

export const DeathOverlay = memo(function DeathOverlay({ onRestart }: { onRestart: () => void }) {
  return (
    <div className="arena-dead" role="status">
      <p>The corridor got you.</p>
      <button type="button" onClick={onRestart}>
        Stand up
      </button>
    </div>
  );
});

const PAD_KEYS = ['w', 'a', 's', 'd'] as const;

export const MovePad = memo(function MovePad({ onHold }: { onHold: (key: string, down: boolean) => void }) {
  return (
    <div className="arena-pad" aria-label="Move">
      {PAD_KEYS.map((key) => (
        <button
          key={key}
          type="button"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            onHold(key, true);
          }}
          onPointerUp={() => onHold(key, false)}
          onPointerCancel={() => onHold(key, false)}
        >
          {key.toUpperCase()}
        </button>
      ))}
    </div>
  );
});

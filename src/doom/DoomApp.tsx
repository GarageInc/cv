import { useCallback, useRef, useState } from 'react';
import type { ResumeProfile } from '../data/profileData';
import { GameView } from './GameView';
import { ArenaHud, DeathOverlay, MovePad } from './Hud';
import { CorridorGame, sameHud, type HudState } from './game';
import { holdKey } from './input';
import { SignalFeed, type CryptoSignal } from './Signals';
import './DoomApp.css';

const SIGNALS = [
  'SOL bid lifted',
  'BTC funding flip',
  'wallet ping',
  'meme launch indexed',
  'PnL tick',
  'spread 12 bps',
  'TP filled',
  'HyperLiquid fill',
];

export default function DoomApp({
  profile,
  embedded = false,
  onExit,
}: {
  profile: ResumeProfile;
  embedded?: boolean;
  onExit?: () => void;
}) {
  const gameRef = useRef<CorridorGame | null>(null);
  if (!gameRef.current) gameRef.current = new CorridorGame();
  const game = gameRef.current;
  const [hud, setHud] = useState<HudState>(() => game.hud());
  const [signals, setSignals] = useState<CryptoSignal[]>([]);
  const signalId = useRef(0);

  const publishHud = useCallback((next: HudState) => {
    setHud((current) => (sameHud(current, next) ? current : next));
  }, []);

  const restart = useCallback(() => {
    game.reset();
    setSignals([]);
    publishHud(game.hud());
  }, [game, publishHud]);

  const onShot = useCallback(() => {
    const id = signalId.current;
    signalId.current += 1;
    const text = SIGNALS[id % SIGNALS.length];
    setSignals((current) => [...current.slice(-4), { id, text }]);
    window.setTimeout(() => {
      setSignals((current) => current.filter((signal) => signal.id !== id));
    }, 1700);
  }, []);

  const onHold = useCallback(
    (key: string, down: boolean) => {
      holdKey(game, key, down);
    },
    [game],
  );

  return (
    <div className={`arena${embedded ? ' is-embedded' : ''}${hud.hurt ? ' is-hurt' : ''}`}>
      <GameView game={game} onHud={publishHud} onShot={onShot} />
      <SignalFeed signals={signals} />
      <ArenaHud profile={profile} hud={hud} embedded={embedded} onExit={onExit} />
      {hud.dead ? <DeathOverlay onRestart={restart} /> : null}
      <MovePad onHold={onHold} />
    </div>
  );
}

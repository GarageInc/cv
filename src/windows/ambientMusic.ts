const CHORDS = [
  [196.0, 246.94, 293.66, 392.0],
  [174.61, 220.0, 261.63, 349.23],
  [164.81, 196.0, 246.94, 329.63],
  [146.83, 185.0, 220.0, 293.66],
];

let context: AudioContext | null = null;
let master: GainNode | null = null;
let timer = 0;
let chordIndex = 0;
let playing = false;

function voice(ctx: AudioContext, output: AudioNode, frequency: number, start: number, duration: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  osc.type = 'sine';
  osc.frequency.value = frequency;
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.035, start + 2.4);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(output);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

function scheduleChord() {
  if (!context || !master || !playing) return;
  const now = context.currentTime;
  const chord = CHORDS[chordIndex % CHORDS.length];
  chordIndex += 1;
  for (const frequency of chord) voice(context, master, frequency, now, 9);
  voice(context, master, chord[0] / 2, now, 9);
}

export async function startAmbientMusic() {
  if (!context) {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.7;
    master.connect(context.destination);
  }
  if (context.state === 'suspended') await context.resume();
  if (master) {
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(0.7, now);
  }
  if (playing) return;
  playing = true;
  scheduleChord();
  timer = window.setInterval(scheduleChord, 7000);
}

export function stopAmbientMusic() {
  playing = false;
  window.clearInterval(timer);
  if (master && context) {
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(0.0001, now, 0.2);
  }
}

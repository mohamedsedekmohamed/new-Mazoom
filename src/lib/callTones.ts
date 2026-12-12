/**
 * Call tones generated with Web Audio (no audio assets).
 * - ringback: what the caller hears while the other side rings (425 Hz, 1s on / 4s off)
 * - ringtone: incoming call alert (two short beeps every 2s)
 * Browsers may block audio before the first user click; failures are ignored.
 */
type Stop = () => void;

function loop(pattern: (ctx: AudioContext, at: number) => void, everyMs: number): Stop {
  if (typeof window === "undefined" || !window.AudioContext) return () => undefined;
  let ctx: AudioContext | null = null;
  try {
    ctx = new AudioContext();
  } catch {
    return () => undefined;
  }
  const c = ctx;
  const play = () => {
    if (c.state === "suspended") void c.resume().catch(() => undefined);
    pattern(c, c.currentTime);
  };
  play();
  const id = window.setInterval(play, everyMs);
  return () => {
    window.clearInterval(id);
    void c.close().catch(() => undefined);
  };
}

function beep(ctx: AudioContext, at: number, freq: number, duration: number, volume = 0.12) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.02);
  gain.gain.setValueAtTime(volume, at + duration - 0.03);
  gain.gain.linearRampToValueAtTime(0, at + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + duration);
}

export const playRingback = (): Stop => loop((ctx, at) => beep(ctx, at, 425, 1), 4000);

export const playRingtone = (): Stop =>
  loop((ctx, at) => {
    beep(ctx, at, 880, 0.25, 0.15);
    beep(ctx, at + 0.35, 880, 0.25, 0.15);
  }, 2000);

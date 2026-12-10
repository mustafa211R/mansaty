let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) {
      audioCtx = new Ctor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainVal = 0.08,
  delaySec = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Ignore audio context restrictions
  }
}

export function playCorrectSound(): void {
  playTone(523.25, 0.14, 'triangle', 0.08, 0);
  playTone(659.25, 0.22, 'triangle', 0.09, 0.1);
}

export function playWrongSound(): void {
  playTone(260, 0.18, 'sawtooth', 0.05, 0);
  playTone(190, 0.28, 'sawtooth', 0.05, 0.14);
}

export function playLifelineSound(): void {
  playTone(587.33, 0.1, 'sine', 0.07, 0);
  playTone(880, 0.18, 'sine', 0.07, 0.08);
}

export function playVictorySound(): void {
  playTone(523.25, 0.15, 'triangle', 0.08, 0);
  playTone(659.25, 0.15, 'triangle', 0.08, 0.12);
  playTone(783.99, 0.18, 'triangle', 0.09, 0.24);
  playTone(1046.5, 0.35, 'triangle', 0.1, 0.38);
}

// Synthesized loud gym-ready studio audio cues & Android haptic feedback (zero external assets)

let audioCtx: AudioContext | null = null;
let masterBus: GainNode | null = null;

function getAudioBus(): { ctx: AudioContext; out: AudioNode } | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  if (!audioCtx) {
    audioCtx = new Ctor();
    // Dynamics compressor + hot master gain so cues cut loudly through gym noise without clipping
    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, audioCtx.currentTime);
    compressor.knee.setValueAtTime(12, audioCtx.currentTime);
    compressor.ratio.setValueAtTime(6, audioCtx.currentTime);
    compressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
    compressor.release.setValueAtTime(0.15, audioCtx.currentTime);

    masterBus = audioCtx.createGain();
    masterBus.gain.setValueAtTime(1.65, audioCtx.currentTime);
    masterBus.connect(compressor);
    compressor.connect(audioCtx.destination);
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }

  return masterBus ? { ctx: audioCtx, out: masterBus } : null;
}

/** Call inside a tap/click handler so mobile browsers keep WebAudio unlocked across long rests. */
export function unlockAudio() {
  const bus = getAudioBus();
  if (!bus) return;
  if (bus.ctx.state === 'suspended') {
    bus.ctx.resume().catch(() => {});
  }
}

function playTone(
  freq: number,
  durationMs: number,
  type: OscillatorType = 'triangle',
  volume = 0.55,
  delayMs = 0
) {
  const bus = getAudioBus();
  if (!bus) return;
  const { ctx, out } = bus;

  const startTime = ctx.currentTime + delayMs / 1000;
  const durSec = durationMs / 1000;
  const sustainEnd = startTime + Math.max(0.02, durSec * 0.72);
  const endTime = startTime + durSec;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  // Fast punchy attack -> strong sustain plateau -> clean release (way louder & clearer than instant decay!)
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
  gain.gain.setValueAtTime(volume, sustainEnd);
  gain.gain.exponentialRampToValueAtTime(0.0001, endTime);

  osc.connect(gain);
  gain.connect(out);
  osc.start(startTime);
  osc.stop(endTime + 0.02);
}

export function triggerHaptic(enabled: boolean, pattern: number | number[] = 50) {
  if (!enabled) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore unsupported browsers
    }
  }
}

export function playSetLockSound(soundEnabled: boolean, hapticsEnabled: boolean) {
  triggerHaptic(hapticsEnabled, 55);
  if (!soundEnabled) return;
  playTone(587.33, 85, 'triangle', 0.5, 0);
  playTone(880, 130, 'triangle', 0.62, 70);
}

export function playCountdownTick(soundEnabled: boolean, hapticsEnabled: boolean) {
  triggerHaptic(hapticsEnabled, 45);
  if (!soundEnabled) return;
  playTone(880, 105, 'square', 0.42, 0);
  playTone(1760, 75, 'triangle', 0.25, 0);
}

export function playGoHorn(soundEnabled: boolean, hapticsEnabled: boolean) {
  triggerHaptic(hapticsEnabled, [160, 65, 220, 65, 280]);
  if (!soundEnabled) return;
  // Unmistakable loud gym-bell / interval horn double blast
  playTone(880, 175, 'sawtooth', 0.65, 0);
  playTone(1318.51, 175, 'square', 0.48, 0);
  playTone(1174.66, 360, 'sawtooth', 0.78, 185);
  playTone(1760, 360, 'triangle', 0.55, 185);
}

export function playRestCue(soundEnabled: boolean, hapticsEnabled: boolean) {
  triggerHaptic(hapticsEnabled, [75, 45, 75]);
  if (!soundEnabled) return;
  playTone(659.25, 130, 'triangle', 0.52, 0);
  playTone(493.88, 220, 'triangle', 0.52, 120);
}

export function playPRFanfare(soundEnabled: boolean, hapticsEnabled: boolean) {
  triggerHaptic(hapticsEnabled, [80, 45, 80, 45, 200]);
  if (!soundEnabled) return;
  playTone(523.25, 120, 'triangle', 0.55, 0);
  playTone(659.25, 120, 'triangle', 0.55, 105);
  playTone(783.99, 135, 'triangle', 0.62, 210);
  playTone(1046.5, 320, 'sawtooth', 0.68, 320);
  playTone(1567.98, 320, 'triangle', 0.45, 320);
}

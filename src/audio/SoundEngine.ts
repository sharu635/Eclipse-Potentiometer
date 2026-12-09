import { saveManager } from '../systems/SaveManager';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicRunning = false;
  private stepIdx = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.syncVolumes();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
  }

  syncVolumes(): void {
    if (!this.ctx || !this.musicGain || !this.sfxGain) return;
    const s = saveManager.getSettings();
    const now = this.ctx.currentTime;
    const mVol = s.muted ? 0 : s.musicVolume * 0.25;
    const sVol = s.muted ? 0 : s.sfxVolume * 0.45;
    this.musicGain.gain.setTargetAtTime(mVol, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(sVol, now, 0.04);
  }

  startMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.musicRunning) return;
    this.musicRunning = true;

    // Atmospheric futuristic D-minor space observatory pulse
    const bassNotes = [73.42, 73.42, 87.31, 65.41, 73.42, 98.0, 82.41, 65.41];
    const padNotes = [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63];

    const playStep = () => {
      if (!this.musicRunning || !this.ctx || !this.musicGain) return;
      const now = this.ctx.currentTime;
      const idx = this.stepIdx % bassNotes.length;
      this.stepIdx++;

      // Warm sub bass pulse
      const bassOsc = this.ctx.createOscillator();
      const bassFilter = this.ctx.createBiquadFilter();
      const bassEnv = this.ctx.createGain();
      bassOsc.type = 'sawtooth';
      bassOsc.frequency.setValueAtTime(bassNotes[idx], now);
      bassFilter.type = 'lowpass';
      bassFilter.frequency.setValueAtTime(240, now);
      bassEnv.gain.setValueAtTime(0.001, now);
      bassEnv.gain.linearRampToValueAtTime(0.32, now + 0.08);
      bassEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      bassOsc.connect(bassFilter);
      bassFilter.connect(bassEnv);
      bassEnv.connect(this.musicGain);
      bassOsc.start(now);
      bassOsc.stop(now + 0.9);

      // Shimmering observatory arpeggio note
      const arpOsc = this.ctx.createOscillator();
      const arpEnv = this.ctx.createGain();
      arpOsc.type = 'triangle';
      arpOsc.frequency.setValueAtTime(padNotes[idx], now);
      arpEnv.gain.setValueAtTime(0.001, now);
      arpEnv.gain.linearRampToValueAtTime(0.14, now + 0.05);
      arpEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      arpOsc.connect(arpEnv);
      arpEnv.connect(this.musicGain);
      arpOsc.start(now);
      arpOsc.stop(now + 0.75);
    };

    playStep();
    this.musicTimer = window.setInterval(playStep, 780);
  }

  stopMusic(): void {
    this.musicRunning = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playSwitch(): void {
    this.tone(720, 960, 0.08, 'square', 0.16);
  }

  playDialTick(): void {
    this.tone(480, 520, 0.035, 'triangle', 0.09);
  }

  playRepair(): void {
    this.tone(440, 880, 0.18, 'triangle', 0.22);
    window.setTimeout(() => this.tone(660, 1100, 0.18, 'sine', 0.18), 90);
  }

  playResetOverload(): void {
    this.tone(540, 260, 0.22, 'sawtooth', 0.18);
  }

  playSurge(): void {
    this.tone(220, 880, 0.35, 'sawtooth', 0.22);
  }

  playWarning(critical: boolean): void {
    const f1 = critical ? 880 : 620;
    const f2 = critical ? 660 : 480;
    this.tone(f1, f1, 0.12, 'square', 0.16);
    window.setTimeout(() => this.tone(f2, f2, 0.15, 'square', 0.14), 140);
  }

  playError(): void {
    this.tone(190, 140, 0.15, 'sawtooth', 0.18);
  }

  playMotorRestart(): void {
    this.tone(140, 520, 0.42, 'triangle', 0.24);
  }

  playVictory(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, i) => {
      window.setTimeout(() => this.tone(freq, freq * 1.01, 0.32, 'triangle', 0.22), i * 95);
    });
  }

  playGameOver(): void {
    const notes = [330, 261.6, 196, 130.8];
    notes.forEach((freq, i) => {
      window.setTimeout(() => this.tone(freq, freq * 0.9, 0.28, 'sawtooth', 0.2), i * 130);
    });
  }

  private tone(
    startFreq: number,
    endFreq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }
}

export const soundEngine = new SoundEngine();

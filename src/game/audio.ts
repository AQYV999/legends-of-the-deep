import type { AudioSettings, WeatherKind } from './types';

export class PirateAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private oceanFilter: BiquadFilterNode | null = null;
  private oceanNode: AudioBufferSourceNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private settings: AudioSettings = {
    masterMuted: false,
    sfxVolume: 0.72,
    ambienceVolume: 0.42,
  };
  private started = false;
  private lastCreakAt = 0;

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public unlock(): void {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.ambienceGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Generate 3-second pink-ish noise buffer for surf, cannon blasts, rain, and slashes
      const length = this.ctx.sampleRate * 3;
      const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.05) * 0.85;
      }
      this.noiseBuffer = buf;

      // Continuous ocean surf + wind bed
      const surf = this.ctx.createBufferSource();
      surf.buffer = buf;
      surf.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      filter.Q.value = 0.7;

      const surfGain = this.ctx.createGain();
      surfGain.gain.value = 0.28;

      surf.connect(filter);
      filter.connect(surfGain);
      surfGain.connect(this.ambienceGain);
      surf.start();

      this.oceanNode = surf;
      this.oceanFilter = filter;
      this.started = true;
      this.applyVolumes();
    } catch {
      // Headless or restricted audio contexts safely no-op
    }
  }

  public updateSettings(partial: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...partial };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.settings.masterMuted ? 0 : 1, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.03);
    this.ambienceGain.gain.setTargetAtTime(this.settings.ambienceVolume, now, 0.05);
  }

  public updateAtmosphere(weather: WeatherKind, time: number, onShip: boolean): void {
    if (!this.ctx || !this.oceanFilter) return;
    const storm = weather === 'storm' ? 1 : weather === 'rain' ? 0.55 : weather === 'cloudy' ? 0.25 : 0;
    const wavePulse = Math.sin(time * 0.45) * 90;
    const freq = 280 + storm * 480 + wavePulse;
    this.oceanFilter.frequency.setTargetAtTime(Math.max(150, freq), this.ctx.currentTime, 0.2);

    if (onShip && time - this.lastCreakAt > 7.5 + Math.random() * 4) {
      this.lastCreakAt = time;
      this.playWoodCreak();
    }
  }

  public playUiClick(): void {
    this.playTone(460, 320, 0.06, 'triangle', 0.16);
  }

  public playFootstep(inWater: boolean): void {
    if (inWater) {
      this.playNoise(0.08, 600, 0.12);
    } else {
      const pitch = 110 + Math.random() * 35;
      this.playTone(pitch, pitch * 0.65, 0.05, 'sine', 0.11);
    }
  }

  public playWoodCreak(): void {
    if (!this.ctx || !this.sfxGain || this.settings.masterMuted) return;
    this.playTone(135, 92, 0.34, 'sawtooth', 0.045, 220);
  }

  public playSwordSwing(comboStep: number): void {
    const base = 340 + comboStep * 55 + (Math.random() * 30 - 15);
    this.playNoise(0.11, 1400 + comboStep * 200, 0.22);
    this.playTone(base, base * 0.48, 0.12, 'triangle', 0.14);
  }

  public playSwordHit(): void {
    this.playTone(860, 260, 0.12, 'square', 0.18, 1800);
    this.playNoise(0.08, 1900, 0.24);
  }

  public playPistolShot(): void {
    this.playNoise(0.18, 1600, 0.45);
    this.playTone(210, 55, 0.16, 'sawtooth', 0.35);
  }

  public playCannonFire(): void {
    this.playNoise(0.45, 420, 0.65);
    this.playTone(115, 32, 0.42, 'sine', 0.55);
  }

  public playExplosion(): void {
    this.playNoise(0.55, 300, 0.6);
    this.playTone(85, 24, 0.48, 'triangle', 0.5);
  }

  public playWaterSplash(): void {
    this.playNoise(0.28, 720, 0.3);
  }

  public playDig(): void {
    this.playNoise(0.16, 480, 0.26);
    this.playTone(165, 95, 0.14, 'triangle', 0.18);
  }

  public playRepair(): void {
    this.playTone(240, 180, 0.07, 'square', 0.2);
    window.setTimeout(() => this.playTone(280, 200, 0.08, 'square', 0.22), 110);
  }

  public playThunder(): void {
    this.playNoise(1.4, 180, 0.5);
    this.playTone(62, 28, 1.1, 'sine', 0.35);
  }

  public playTreasureFanfare(): void {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.playTone(freq, freq * 1.01, 0.28, 'triangle', 0.22);
      }, idx * 85);
    });
  }

  public playCoinClink(): void {
    this.playTone(1480, 1760, 0.09, 'sine', 0.18);
    window.setTimeout(() => this.playTone(1975, 2240, 0.11, 'sine', 0.16), 65);
  }

  public playEnemyRattle(): void {
    this.playTone(420, 190, 0.14, 'sawtooth', 0.12, 900);
  }

  public playSerpentRoar(): void {
    this.playTone(120, 48, 0.72, 'sawtooth', 0.36, 380);
    this.playNoise(0.5, 260, 0.3);
  }

  private playTone(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    lowpassFreq?: number,
  ): void {
    if (!this.ctx || !this.sfxGain || this.settings.masterMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    if (lowpassFreq) {
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = lowpassFreq;
      osc.connect(filt);
      filt.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, cutoff: number, volume: number): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.settings.masterMuted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;
    filter.Q.value = 0.85;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, Math.random() * 1.5, duration + 0.02);
  }

  public dispose(): void {
    try {
      this.oceanNode?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.ctx = null;
    this.started = false;
  }
}

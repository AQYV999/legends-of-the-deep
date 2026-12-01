import type { AudioSettings, WeatherKind } from './types';

export class PirateAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private underwaterFilter: BiquadFilterNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private oceanFilter: BiquadFilterNode | null = null;
  private oceanNode: AudioBufferSourceNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private settings: AudioSettings = {
    masterMuted: false,
    sfxVolume: 0.72,
    ambienceVolume: 0.44,
    musicVolume: 0.34,
  };
  private started = false;
  private gamePaused = false;
  private lastCreakAt = 0;
  private lastSeagullAt = 0;
  private nextMusicNoteAt = 0;
  private musicStep = 0;
  private cooldowns = new Map<string, number>();

  private canPlay(key: string, minIntervalMs: number): boolean {
    const now = performance.now();
    const prev = this.cooldowns.get(key) ?? 0;
    if (now - prev < minIntervalMs) return false;
    this.cooldowns.set(key, now);
    return true;
  }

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
      this.underwaterFilter = this.ctx.createBiquadFilter();
      this.underwaterFilter.type = 'lowpass';
      this.underwaterFilter.frequency.value = 16000;
      this.underwaterFilter.Q.value = 0.65;

      this.sfxGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.sfxGain.connect(this.underwaterFilter);
      this.ambienceGain.connect(this.underwaterFilter);
      this.musicGain.connect(this.underwaterFilter);
      this.underwaterFilter.connect(this.masterGain);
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

  public setGamePaused(paused: boolean): void {
    this.gamePaused = paused;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const pauseAttenuation = this.gamePaused ? 0.25 : 1;
    this.masterGain.gain.setTargetAtTime(this.settings.masterMuted ? 0 : 1, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.03);
    this.ambienceGain.gain.setTargetAtTime(this.settings.ambienceVolume * pauseAttenuation, now, 0.05);
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime((this.settings.musicVolume ?? 0.34) * pauseAttenuation, now, 0.06);
    }
  }

  public updateAtmosphere(
    weather: WeatherKind,
    time: number,
    onShip: boolean,
    nearIsland = false,
    isDay = true,
    isDiving = false,
  ): void {
    if (!this.ctx || !this.oceanFilter || this.gamePaused) return;
    const storm =
      weather === 'storm'
        ? 1
        : weather === 'rain'
          ? 0.58
          : weather === 'cloudy'
            ? 0.25
            : weather === 'foggy'
              ? 0.14
              : 0;
    const wavePulse = Math.sin(time * 0.45) * 90;
    const freq = isDiving ? 170 + Math.sin(time * 0.8) * 35 : 260 + storm * 500 + wavePulse;
    this.oceanFilter.frequency.setTargetAtTime(Math.max(120, freq), this.ctx.currentTime, 0.2);

    // Smoothly muffle high frequencies when diving beneath the surface
    if (this.underwaterFilter) {
      const targetCutoff = isDiving ? 420 : 16000;
      this.underwaterFilter.frequency.setTargetAtTime(targetCutoff, this.ctx.currentTime, 0.14);
    }

    if (onShip && !isDiving && time - this.lastCreakAt > 7.5 + Math.random() * 4) {
      this.lastCreakAt = time;
      this.playWoodCreak();
    }

    // Occasional distant coastal gull call near islands during fair daytime weather
    if (nearIsland && isDay && !isDiving && weather !== 'storm' && time - this.lastSeagullAt > 14 + Math.random() * 10) {
      this.lastSeagullAt = time;
      this.playSeagull();
    }

    // Gentle procedural Dorian sea-shanty lute motif (soft, atmospheric, non-fatiguing)
    if (
      this.musicGain &&
      !this.settings.masterMuted &&
      (this.settings.musicVolume ?? 0) > 0.01 &&
      time >= this.nextMusicNoteAt
    ) {
      this.playNauticalMusicNote(onShip, storm > 0.5 || !isDay);
      const beatInterval = onShip ? 0.62 : 0.78;
      // Add a restful phrase breath at the end of every 16-note bar
      const phrasePause = this.musicStep % 16 === 0 ? 3.2 : 0;
      this.nextMusicNoteAt = time + beatInterval + phrasePause;
    }
  }

  private playNauticalMusicNote(sailing: boolean, dramatic: boolean): void {
    if (!this.ctx || !this.musicGain || this.settings.masterMuted) return;
    // D Dorian nautical sea-shanty scale (Hz): D3, E3, F3, G3, A3, B3, C4, D4, E4, F4
    const shantyCalm = [293.66, 329.63, 349.23, 440.0, 392.0, 349.23, 329.63, 293.66, 261.63, 293.66, 349.23, 392.0, 440.0, 392.0, 329.63, 293.66];
    const shantySail = [293.66, 440.0, 392.0, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63, 392.0, 440.0, 587.33, 523.25, 440.0, 392.0, 293.66];
    const pattern = sailing ? shantySail : shantyCalm;
    const idx = this.musicStep % pattern.length;
    const baseFreq = pattern[idx] * (dramatic ? 0.89 : 1.0);
    this.musicStep += 1;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    filt.type = 'lowpass';
    filt.frequency.value = dramatic ? 760 : 1250;

    const dur = idx % 4 === 0 ? 1.15 : 0.65;
    const peak = idx % 4 === 0 ? 0.085 : 0.055;
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + dur + 0.04);

    // Subtle fifth bass drone pluck on downbeats
    if (idx % 4 === 0) {
      const bass = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(baseFreq * 0.5, now);
      bGain.gain.setValueAtTime(0.0005, now);
      bGain.gain.linearRampToValueAtTime(0.06, now + 0.04);
      bGain.gain.exponentialRampToValueAtTime(0.0005, now + 1.3);
      bass.connect(bGain);
      bGain.connect(this.musicGain);
      bass.start(now);
      bass.stop(now + 1.35);
    }
  }

  public playUiClick(): void {
    if (!this.canPlay('ui', 45)) return;
    this.playTone(460, 320, 0.06, 'triangle', 0.15);
  }

  public playFootstep(inWater: boolean): void {
    if (!this.canPlay('footstep', 160)) return;
    if (inWater) {
      this.playNoise(0.08, 600, 0.12);
    } else {
      const pitch = 110 + Math.random() * 35;
      this.playTone(pitch, pitch * 0.65, 0.05, 'sine', 0.11);
    }
  }

  public playWoodCreak(): void {
    if (!this.canPlay('creak', 500)) return;
    if (!this.ctx || !this.sfxGain || this.settings.masterMuted) return;
    this.playTone(135, 92, 0.34, 'sawtooth', 0.045, 220);
  }

  public playSailBillow(): void {
    if (!this.canPlay('sail', 380)) return;
    this.playNoise(0.32, 310, 0.22);
    this.playTone(145, 95, 0.22, 'sine', 0.09);
  }

  public playShipBell(): void {
    if (!this.canPlay('bell', 350)) return;
    // Resonant metallic brass ship bell harmonics
    this.playTone(880, 872, 1.05, 'sine', 0.22);
    this.playTone(1760, 1745, 0.72, 'triangle', 0.11);
    this.playTone(2637, 2610, 0.45, 'sine', 0.06);
  }

  public playSeagull(): void {
    if (!this.canPlay('gull', 4000)) return;
    if (!this.ctx || !this.sfxGain || this.settings.masterMuted) return;
    this.playTone(1680, 1280, 0.22, 'sine', 0.04, 2400);
    window.setTimeout(() => this.playTone(1520, 1140, 0.18, 'sine', 0.032, 2200), 250);
  }

  public playSwordSwing(comboStep: number): void {
    if (!this.canPlay('swing', 140)) return;
    const base = 340 + comboStep * 55 + (Math.random() * 30 - 15);
    this.playNoise(0.11, 1400 + comboStep * 200, 0.22);
    this.playTone(base, base * 0.48, 0.12, 'triangle', 0.14);
  }

  public playSwordHit(): void {
    if (!this.canPlay('hit', 90)) return;
    this.playTone(860, 260, 0.12, 'square', 0.18, 1800);
    this.playNoise(0.08, 1900, 0.24);
  }

  public playPistolShot(): void {
    if (!this.canPlay('pistol', 160)) return;
    this.playNoise(0.18, 1600, 0.45);
    this.playTone(210, 55, 0.16, 'sawtooth', 0.35);
  }

  public playCannonFire(): void {
    if (!this.canPlay('cannon', 180)) return;
    this.playNoise(0.45, 420, 0.65);
    this.playTone(115, 32, 0.42, 'sine', 0.55);
  }

  public playExplosion(): void {
    if (!this.canPlay('explosion', 160)) return;
    this.playNoise(0.55, 300, 0.6);
    this.playTone(85, 24, 0.48, 'triangle', 0.5);
  }

  public playWoodSplinter(): void {
    if (!this.canPlay('splinter', 180)) return;
    this.playNoise(0.24, 980, 0.35);
    this.playTone(190, 75, 0.18, 'sawtooth', 0.18, 800);
  }

  public playWaterSplash(): void {
    if (!this.canPlay('splash', 140)) return;
    this.playNoise(0.28, 720, 0.3);
  }

  public playDig(): void {
    if (!this.canPlay('dig', 240)) return;
    this.playNoise(0.16, 480, 0.26);
    this.playTone(165, 95, 0.14, 'triangle', 0.18);
  }

  public playChestOpen(): void {
    if (!this.canPlay('chest', 350)) return;
    this.playTone(220, 310, 0.24, 'triangle', 0.15);
    window.setTimeout(() => this.playCoinClink(), 120);
  }

  public playRepair(): void {
    if (!this.canPlay('repair', 250)) return;
    this.playTone(240, 180, 0.07, 'square', 0.2);
    window.setTimeout(() => this.playTone(280, 200, 0.08, 'square', 0.22), 110);
  }

  public playThunder(): void {
    if (!this.canPlay('thunder', 2200)) return;
    this.playNoise(1.4, 180, 0.5);
    this.playTone(62, 28, 1.1, 'sine', 0.35);
  }

  public playTreasureFanfare(): void {
    if (!this.canPlay('fanfare', 700)) return;
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.playTone(freq, freq * 1.01, 0.28, 'triangle', 0.22);
      }, idx * 85);
    });
  }

  public playCoinClink(): void {
    if (!this.canPlay('coin', 140)) return;
    this.playTone(1480, 1760, 0.09, 'sine', 0.18);
    window.setTimeout(() => this.playTone(1975, 2240, 0.11, 'sine', 0.16), 65);
  }

  public playEnemyRattle(): void {
    if (!this.canPlay('rattle', 320)) return;
    this.playTone(420, 190, 0.14, 'sawtooth', 0.12, 900);
  }

  public playSerpentRoar(): void {
    if (!this.canPlay('roar', 1200)) return;
    this.playTone(120, 48, 0.72, 'sawtooth', 0.36, 380);
    this.playNoise(0.5, 260, 0.3);
  }

  public playHeal(): void {
    if (!this.canPlay('heal', 500)) return;
    this.playTone(330, 440, 0.14, 'triangle', 0.18);
    window.setTimeout(() => this.playTone(523.25, 659.25, 0.24, 'sine', 0.16), 90);
  }

  public playSpyglass(): void {
    if (!this.canPlay('spyglass', 180)) return;
    this.playTone(520, 740, 0.08, 'triangle', 0.11);
  }

  public playGhostHorn(): void {
    if (!this.canPlay('ghostHorn', 2200)) return;
    this.playTone(146, 98, 1.35, 'sawtooth', 0.24, 340);
    this.playTone(219, 147, 1.2, 'triangle', 0.14, 480);
    this.playNoise(0.85, 320, 0.18);
  }

  public playLogbookPage(): void {
    if (!this.canPlay('logbook', 140)) return;
    this.playNoise(0.11, 2100, 0.14);
    this.playTone(390, 480, 0.08, 'sine', 0.07);
  }

  public playDiscoveryChime(): void {
    if (!this.canPlay('discovery', 600)) return;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.playTone(freq, freq * 1.008, 0.32, 'triangle', 0.18);
      }, idx * 75);
    });
  }

  public playSeagullCry(): void {
    if (!this.canPlay('seagull', 5000)) return;
    this.playTone(1680, 1220, 0.22, 'sine', 0.055, 2400);
    window.setTimeout(() => {
      this.playTone(1540, 1080, 0.18, 'sine', 0.045, 2200);
    }, 240);
  }

  public playHeavyCannon(): void {
    if (!this.canPlay('heavy_cannon', 120)) return;
    this.playNoise(0.55, 190, 0.48);
    this.playTone(115, 28, 0.45, 'sawtooth', 0.34, 240);
  }

  public playChainShot(): void {
    if (!this.canPlay('chain_shot', 120)) return;
    this.playNoise(0.32, 820, 0.26);
    this.playTone(540, 290, 0.28, 'triangle', 0.22, 1600);
    window.setTimeout(() => {
      this.playTone(720, 410, 0.16, 'sine', 0.14, 1900);
    }, 70);
  }

  public playFireIgnite(): void {
    if (!this.canPlay('fire_ignite', 240)) return;
    this.playNoise(0.42, 1300, 0.28);
    this.playTone(220, 480, 0.26, 'sawtooth', 0.12, 950);
  }

  public playFireExtinguish(): void {
    if (!this.canPlay('fire_extinguish', 220)) return;
    this.playNoise(0.45, 2400, 0.26);
    this.playTone(680, 220, 0.3, 'sine', 0.12, 1500);
  }

  public playGrappleHook(): void {
    if (!this.canPlay('grapple', 280)) return;
    this.playTone(920, 460, 0.14, 'square', 0.16, 2200);
    window.setTimeout(() => {
      this.playNoise(0.18, 620, 0.24);
      this.playTone(280, 120, 0.18, 'triangle', 0.2, 700);
    }, 110);
  }

  public playDreadAdmiralHorn(): void {
    if (!this.canPlay('admiral_horn', 4000)) return;
    this.playTone(118, 92, 1.45, 'sawtooth', 0.26, 460);
    this.playTone(176, 138, 1.35, 'triangle', 0.18, 520);
  }

  public playDialogueOpen(): void {
    if (!this.canPlay('dialogue_open', 160)) return;
    this.playNoise(0.08, 2200, 0.09);
    this.playTone(330, 440, 0.12, 'triangle', 0.1);
  }

  public playChoiceConfirm(): void {
    if (!this.canPlay('choice_confirm', 160)) return;
    this.playTone(440, 587.33, 0.14, 'triangle', 0.14);
    window.setTimeout(() => {
      this.playTone(587.33, 659.25, 0.18, 'sine', 0.12);
    }, 80);
  }

  public playChapterComplete(): void {
    if (!this.canPlay('chapter_complete', 900)) return;
    const fanfare = [329.63, 392.0, 493.88, 659.25, 783.99];
    fanfare.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.playTone(freq, freq * 1.005, 0.48, 'triangle', 0.18, 2600);
      }, idx * 105);
    });
  }

  public playStoryCue(mood: 'mystery' | 'discovery' | 'imperial' | 'abyssal'): void {
    if (!this.canPlay(`story_cue_${mood}`, 1200)) return;
    if (mood === 'mystery') {
      this.playTone(220, 246.94, 0.9, 'sine', 0.14, 1200);
      window.setTimeout(() => this.playTone(293.66, 277.18, 1.1, 'triangle', 0.12, 1100), 260);
    } else if (mood === 'discovery') {
      const notes = [392.0, 493.88, 587.33, 783.99];
      notes.forEach((f, idx) => {
        window.setTimeout(() => this.playTone(f, f * 1.01, 0.45, 'triangle', 0.15), idx * 120);
      });
    } else if (mood === 'imperial') {
      this.playTone(196, 196, 0.55, 'sawtooth', 0.14, 650);
      window.setTimeout(() => this.playTone(261.63, 293.66, 0.75, 'triangle', 0.16, 900), 220);
    } else {
      this.playTone(110, 82.41, 1.4, 'sawtooth', 0.18, 420);
      window.setTimeout(() => this.playTone(164.81, 146.83, 1.2, 'sine', 0.14, 680), 300);
    }
  }

  public playLeviathanRoar(): void {
    if (!this.canPlay('leviathan_roar', 1800)) return;
    this.playTone(92, 44, 1.5, 'sawtooth', 0.24, 340);
    window.setTimeout(() => this.playTone(76, 38, 1.1, 'triangle', 0.2, 260), 180);
    this.playNoise(1.0, 280, 0.2);
  }

  public playFestivalFanfare(): void {
    if (!this.canPlay('festival_fanfare', 1200)) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      window.setTimeout(() => this.playTone(freq, freq * 1.005, 0.34, 'triangle', 0.14), i * 95);
    });
  }

  public playWorldEventHorn(): void {
    if (!this.canPlay('world_event_horn', 1800)) return;
    this.playTone(174.61, 185.0, 0.95, 'sawtooth', 0.15, 620);
    window.setTimeout(() => this.playTone(233.08, 220.0, 0.85, 'triangle', 0.14, 780), 220);
  }

  public playSonarPing(): void {
    if (!this.canPlay('sonar_ping', 420)) return;
    this.playTone(1240, 1220, 0.72, 'sine', 0.22);
    window.setTimeout(() => this.playTone(1860, 1820, 0.48, 'sine', 0.1), 95);
    window.setTimeout(() => this.playTone(1240, 1210, 0.42, 'sine', 0.08), 310);
  }

  public playBubbleBurst(): void {
    if (!this.canPlay('bubble_burst', 240)) return;
    const base = 280 + Math.random() * 140;
    this.playTone(base, base * 1.9, 0.11, 'sine', 0.11);
    window.setTimeout(() => this.playTone(base * 1.25, base * 2.1, 0.09, 'sine', 0.09), 65);
  }

  public playAncientMechanism(): void {
    if (!this.canPlay('ancient_mech', 320)) return;
    this.playTone(196, 293.66, 0.55, 'triangle', 0.18, 950);
    window.setTimeout(() => this.playTone(392, 587.33, 0.65, 'sine', 0.14, 1400), 140);
  }

  public playAbyssBossRoar(): void {
    if (!this.canPlay('abyss_boss_roar', 1600)) return;
    this.playTone(84, 38, 1.35, 'sawtooth', 0.26, 320);
    this.playNoise(0.9, 240, 0.22);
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

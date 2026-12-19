export type MusicTrack = 'none' | 'sanctuary' | 'dungeon' | 'boss';

interface TrackPattern {
  tempo: number; // BPM
  melody: number[]; // MIDI note numbers, 0 = rest
  bass: number[];
  arp: number[];
  drums: number[]; // 0 = rest, 1 = kick, 2 = snare, 3 = hihat
}

// Crisp 16-step chiptune patterns
const TRACKS: Record<Exclude<MusicTrack, 'none'>, TrackPattern> = {
  sanctuary: {
    tempo: 108,
    // Warm medieval A-minor / C-major hearth melody
    melody: [69, 0, 72, 76, 74, 0, 72, 71, 69, 0, 64, 67, 69, 72, 71, 0],
    bass: [45, 0, 45, 0, 48, 0, 48, 0, 43, 0, 43, 0, 40, 0, 45, 0],
    arp: [57, 60, 64, 60, 60, 64, 67, 64, 55, 59, 62, 59, 52, 57, 60, 57],
    drums: [1, 0, 3, 0, 0, 0, 3, 0, 1, 0, 3, 0, 0, 0, 3, 0],
  },
  dungeon: {
    tempo: 136,
    // Driving 16-bit E-minor dungeon crawler groove
    melody: [64, 0, 67, 64, 71, 0, 70, 67, 64, 67, 71, 74, 76, 0, 71, 67],
    bass: [40, 40, 0, 40, 43, 0, 45, 0, 40, 40, 0, 43, 47, 0, 45, 43],
    arp: [52, 55, 59, 55, 52, 55, 59, 55, 55, 59, 62, 59, 57, 60, 64, 60],
    drums: [1, 3, 2, 3, 1, 3, 2, 3, 1, 3, 2, 3, 1, 1, 2, 3],
  },
  boss: {
    tempo: 162,
    // High-intensity D-minor boss battle theme
    melody: [62, 65, 69, 74, 73, 69, 65, 69, 62, 67, 70, 76, 74, 70, 69, 67],
    bass: [38, 38, 50, 38, 41, 41, 53, 41, 43, 43, 55, 43, 45, 45, 57, 45],
    arp: [50, 53, 57, 62, 50, 53, 57, 62, 55, 58, 62, 67, 57, 61, 64, 69],
    drums: [1, 3, 2, 1, 1, 3, 2, 3, 1, 3, 2, 1, 2, 1, 2, 2],
  },
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/* M5-B: independent BGM / SFX volume channels (0–100, persisted per
   channel). Mute toggles stay the hard 0-gain override on top; sliders are
   the fine-grained live gain under them (Steam 商业级独立音量). */
export const VOLUME_MIN = 0;
export const VOLUME_MAX = 100;
export const BGM_VOLUME_KEY = 'ironcrypt_bgm_volume';
export const SFX_VOLUME_KEY = 'ironcrypt_sfx_volume';

/** Clamp an arbitrary input to an integer percentage 0..100 (NaN → fallback). */
export function clampVolumePct(raw: unknown, fallback: number = VOLUME_MAX): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(VOLUME_MAX, Math.max(VOLUME_MIN, Math.round(n)));
}

/** Effective 0..1 linear gain for a channel: mute wins, then slider. */
export function channelGain(muted: boolean, volumePct: number): number {
  return muted ? 0 : clampVolumePct(volumePct) / VOLUME_MAX;
}

function readStoredVolume(key: string): number {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    if (raw === null) return VOLUME_MAX;
    return clampVolumePct(raw);
  } catch {
    return VOLUME_MAX;
  }
}

function writeStoredVolume(key: string, value: number): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, String(value));
  } catch {
    // ignore
  }
}

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private sfxMuted: boolean = false;
  private musicMuted: boolean = false;
  private bgmVolume: number = VOLUME_MAX;
  private sfxVolume: number = VOLUME_MAX;
  private currentTrack: MusicTrack = 'none';
  private stepIndex: number = 0;
  private musicTimer: number | null = null;
  private userUnlocked: boolean = false;

  constructor() {
    try {
      const legacyMute = localStorage.getItem('ironcrypt_muted');
      const savedSfx = localStorage.getItem('ironcrypt_sfx_muted');
      const savedMusic = localStorage.getItem('ironcrypt_music_muted');
      this.sfxMuted = savedSfx !== null ? savedSfx === '1' : legacyMute === '1';
      this.musicMuted = savedMusic !== null ? savedMusic === '1' : legacyMute === '1';
      // M5-B: per-channel volume sliders (absent → 100, garbage → clamped).
      this.bgmVolume = readStoredVolume(BGM_VOLUME_KEY);
      this.sfxVolume = readStoredVolume(SFX_VOLUME_KEY);
    } catch {
      // ignore
    }
  }

  public getBgmVolume(): number {
    return this.bgmVolume;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  /** Set BGM slider 0–100 (clamped + persisted); returns the clamped value. */
  public setBgmVolume(pct: unknown): number {
    this.bgmVolume = clampVolumePct(pct);
    writeStoredVolume(BGM_VOLUME_KEY, this.bgmVolume);
    return this.bgmVolume;
  }

  /** Set SFX slider 0–100 (clamped + persisted); returns the clamped value. */
  public setSfxVolume(pct: unknown): number {
    this.sfxVolume = clampVolumePct(pct);
    writeStoredVolume(SFX_VOLUME_KEY, this.sfxVolume);
    return this.sfxVolume;
  }

  /** Live effective music gain (mute hard-wins over the slider). */
  private musicGain(): number {
    return channelGain(this.musicMuted, this.bgmVolume);
  }

  /** Live effective sfx gain (mute hard-wins over the slider). */
  private sfxGain(): number {
    return channelGain(this.sfxMuted, this.sfxVolume);
  }

  public unlock() {
    this.userUnlocked = true;
    this.ensureContext(true);
    if (!this.musicMuted && this.currentTrack !== 'none' && this.musicTimer === null) {
      this.startSequencer();
    }
  }

  private ensureContext(forMusic: boolean = false): AudioContext | null {
    if (!forMusic && this.sfxMuted) return null;
    if (forMusic && this.musicMuted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isSfxMuted(): boolean {
    return this.sfxMuted;
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public toggleSfxMute(): boolean {
    this.sfxMuted = !this.sfxMuted;
    try {
      localStorage.setItem('ironcrypt_sfx_muted', this.sfxMuted ? '1' : '0');
    } catch {
      // ignore
    }
    return this.sfxMuted;
  }

  public toggleMusicMute(): boolean {
    this.musicMuted = !this.musicMuted;
    try {
      localStorage.setItem('ironcrypt_music_muted', this.musicMuted ? '1' : '0');
    } catch {
      // ignore
    }
    if (this.musicMuted) {
      this.stopSequencer();
    } else if (this.currentTrack !== 'none') {
      this.userUnlocked = true;
      this.startSequencer();
    }
    return this.musicMuted;
  }

  public setMusicTrack(track: MusicTrack) {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
    this.stepIndex = 0;
    this.stopSequencer();
    if (track !== 'none' && !this.musicMuted && this.userUnlocked) {
      this.startSequencer();
    }
  }

  public setPaused(paused: boolean) {
    if (paused) {
      this.stopSequencer();
    } else if (this.currentTrack !== 'none' && !this.musicMuted && this.userUnlocked) {
      this.startSequencer();
    }
  }

  private stopSequencer() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private startSequencer() {
    this.stopSequencer();
    if (this.currentTrack === 'none' || this.musicMuted) return;
    const pattern = TRACKS[this.currentTrack];
    const stepMs = (60 / pattern.tempo / 2) * 1000; // eighth notes
    this.tickMusicStep();
    this.musicTimer = window.setInterval(() => {
      this.tickMusicStep();
    }, stepMs);
  }

  private tickMusicStep() {
    if (this.currentTrack === 'none' || this.musicMuted) return;
    const ctx = this.ensureContext(true);
    if (!ctx || ctx.state !== 'running') return;

    const pattern = TRACKS[this.currentTrack];
    const step = this.stepIndex % pattern.melody.length;
    this.stepIndex++;

    const stepSec = 60 / pattern.tempo / 2;
    const now = ctx.currentTime;

    const musicGain = this.musicGain();
    if (musicGain <= 0) return;

    const mel = pattern.melody[step];
    if (mel > 0) {
      this.playMusicNote(ctx, midiToFreq(mel), stepSec * 0.82, 'square', 0.03 * musicGain, now);
    }

    const bass = pattern.bass[step];
    if (bass > 0) {
      this.playMusicNote(ctx, midiToFreq(bass), stepSec * 0.9, 'triangle', 0.055 * musicGain, now);
    }

    const arp = pattern.arp[step];
    if (arp > 0) {
      this.playMusicNote(ctx, midiToFreq(arp), stepSec * 0.45, 'square', 0.014 * musicGain, now);
    }

    const drum = pattern.drums[step];
    if (drum === 1) {
      this.playMusicKick(ctx, now, musicGain);
    } else if (drum === 2) {
      this.playMusicSnare(ctx, now, 0.032 * musicGain);
    } else if (drum === 3) {
      this.playMusicSnare(ctx, now, 0.012 * musicGain, 4200, 0.035);
    }
  }

  private playMusicNote(
    ctx: AudioContext,
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    startTime: number
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private playMusicKick(ctx: AudioContext, startTime: number, gainMult: number = 1) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.09);
    gain.gain.setValueAtTime(0.075 * gainMult, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + 0.1);
  }

  private playMusicSnare(
    ctx: AudioContext,
    startTime: number,
    volume: number,
    bandFreq: number = 1600,
    duration: number = 0.065
  ) {
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(bandFreq, startTime);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(startTime);
    src.stop(startTime + duration + 0.01);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay: number = 0
  ) {
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);

    gain.gain.setValueAtTime(this.sfxVol(volume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  private playNoise(duration: number, volume: number, highpass: number = 400, delay: number = 0) {
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(highpass, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(this.sfxVol(volume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.01);
  }

  /** M5-B: SFX paths funnel through the live channel gain (mute hard-wins). */
  private sfxVol(volume: number): number {
    return volume * this.sfxGain();
  }

  public shoot(kind: string) {
    switch (kind) {
      case 'spread':
        this.playNoise(0.11, 0.16, 650);
        this.playTone(190, 55, 0.11, 'sawtooth', 0.1);
        break;
      case 'laser':
        this.playTone(980, 190, 0.18, 'sawtooth', 0.11);
        this.playTone(1420, 320, 0.14, 'square', 0.06);
        break;
      case 'rocket':
        this.playNoise(0.14, 0.14, 300);
        this.playTone(220, 75, 0.16, 'triangle', 0.12);
        break;
      case 'melee':
        this.playNoise(0.08, 0.1, 1800);
        this.playTone(420, 140, 0.08, 'triangle', 0.09);
        break;
      case 'cryo':
      case 'homing':
        this.playTone(760, 420, 0.1, 'triangle', 0.09);
        this.playTone(1120, 620, 0.07, 'sine', 0.05);
        break;
      case 'poison':
        this.playTone(500, 260, 0.08, 'square', 0.07);
        break;
      default:
        this.playNoise(0.05, 0.09, 1200);
        this.playTone(360, 110, 0.06, 'square', 0.07);
        break;
    }
  }

  public hitEnemy(crit: boolean) {
    if (crit) {
      this.playTone(620, 1020, 0.07, 'square', 0.08);
      this.playNoise(0.04, 0.06, 2200);
    } else {
      this.playTone(210, 90, 0.05, 'triangle', 0.07);
    }
  }

  public dummyHit() {
    this.playTone(185, 110, 0.06, 'triangle', 0.08);
    this.playNoise(0.04, 0.07, 1100);
  }

  public enemyDie() {
    this.playTone(280, 70, 0.13, 'square', 0.08);
    this.playNoise(0.09, 0.08, 700);
  }

  public explosion() {
    this.playNoise(0.28, 0.22, 260);
    this.playTone(130, 35, 0.28, 'sawtooth', 0.14);
  }

  public crateBreak() {
    this.playNoise(0.08, 0.11, 900);
    this.playTone(170, 80, 0.07, 'square', 0.06);
  }

  public potBreak() {
    this.playNoise(0.09, 0.1, 2400);
    this.playTone(640, 220, 0.08, 'triangle', 0.08);
  }

  public playerHit(shielded: boolean) {
    if (shielded) {
      this.playTone(540, 210, 0.12, 'sawtooth', 0.1);
    } else {
      this.playTone(180, 65, 0.18, 'sawtooth', 0.14);
      this.playNoise(0.12, 0.12, 420);
    }
  }

  public dash() {
    this.playNoise(0.09, 0.09, 1500);
    this.playTone(260, 520, 0.08, 'triangle', 0.06);
  }

  public pickupCoin() {
    this.playTone(880, 1320, 0.06, 'square', 0.06);
  }

  public pickupGem() {
    this.playTone(660, 880, 0.07, 'triangle', 0.08, 0);
    this.playTone(990, 1320, 0.09, 'triangle', 0.08, 0.06);
  }

  public pickupWeapon() {
    this.playTone(440, 554, 0.07, 'square', 0.07, 0);
    this.playTone(554, 659, 0.07, 'square', 0.07, 0.06);
    this.playTone(659, 880, 0.12, 'square', 0.07, 0.12);
  }

  public doorLock() {
    this.playTone(140, 80, 0.14, 'square', 0.1);
    this.playNoise(0.08, 0.09, 500);
  }

  public roomClear() {
    this.playTone(523, 523, 0.08, 'square', 0.07, 0);
    this.playTone(659, 659, 0.08, 'square', 0.07, 0.08);
    this.playTone(784, 1046, 0.16, 'square', 0.07, 0.16);
  }

  public bossIntro() {
    this.playTone(110, 55, 0.48, 'sawtooth', 0.15, 0);
    this.playTone(165, 72, 0.44, 'square', 0.1, 0.06);
    this.playNoise(0.35, 0.14, 300, 0.05);
  }

  public upgradeBuy() {
    this.playTone(523, 659, 0.07, 'square', 0.08, 0);
    this.playTone(659, 784, 0.07, 'square', 0.08, 0.07);
    this.playTone(784, 1046, 0.14, 'square', 0.08, 0.14);
  }

  public deflect() {
    this.playTone(1150, 1680, 0.07, 'triangle', 0.08);
  }

  public uiClick() {
    this.playTone(640, 780, 0.04, 'square', 0.05);
  }
}

export const audio = new RetroAudioEngine();

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      const saved = localStorage.getItem('ironcrypt_muted');
      if (saved === '1') this.muted = true;
    } catch {
      // ignore
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem('ironcrypt_muted', this.muted ? '1' : '0');
    } catch {
      // ignore
    }
    return this.muted;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay: number = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  private playNoise(duration: number, volume: number, highpass: number = 400, delay: number = 0) {
    const ctx = this.ensureContext();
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
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.01);
  }

  public shoot(kind: string) {
    switch (kind) {
      case 'spread':
        this.playNoise(0.11, 0.16, 650);
        this.playTone(180, 55, 0.11, 'sawtooth', 0.1);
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
        this.playTone(740, 420, 0.1, 'triangle', 0.09);
        this.playTone(1100, 620, 0.07, 'sine', 0.05);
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
      this.playTone(620, 980, 0.07, 'square', 0.08);
      this.playNoise(0.04, 0.06, 2200);
    } else {
      this.playTone(210, 90, 0.05, 'triangle', 0.07);
    }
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
    this.playTone(110, 55, 0.45, 'sawtooth', 0.15, 0);
    this.playTone(165, 72, 0.42, 'square', 0.1, 0.06);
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
}

export const audio = new RetroAudioEngine();

import { Howler } from 'howler';

export type SoundEffectKind = 'key' | 'success' | 'error' | 'scan' | 'alarm' | 'notify';

class SoundManager {
  private ctx: AudioContext | null = null;
  private ambientOsc: OscillatorNode | null = null;
  private ambientGain: GainNode | null = null;
  private masterVol = 0.7;
  private sfxVol = 0.8;
  private ambientVol = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (Howler.ctx) {
      this.ctx = Howler.ctx;
    }
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  setVolumes(master: number, sfx: number, ambient: number): void {
    this.masterVol = master;
    this.sfxVol = sfx;
    this.ambientVol = ambient;
    Howler.volume(master);
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(
        master * ambient * 0.04,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  startAmbient(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.ambientOsc) return;
    try {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.value = 54;
      filter.type = 'lowpass';
      filter.frequency.value = 140;

      gain.gain.value = this.masterVol * this.ambientVol * 0.04;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();

      this.ambientOsc = osc;
      this.ambientGain = gain;
    } catch {
      // Ignore WebAudio restrictions before user gesture
    }
  }

  play(kind: SoundEffectKind): void {
    const vol = this.masterVol * this.sfxVol;
    if (vol <= 0.01) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      switch (kind) {
        case 'key': {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(620 + Math.random() * 140, now);
          gain.gain.setValueAtTime(vol * 0.04, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
          osc.start(now);
          osc.stop(now + 0.04);
          break;
        }
        case 'scan': {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(420, now);
          osc.frequency.exponentialRampToValueAtTime(980, now + 0.18);
          gain.gain.setValueAtTime(vol * 0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.start(now);
          osc.stop(now + 0.21);
          break;
        }
        case 'success': {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.setValueAtTime(659.25, now + 0.07);
          osc.frequency.setValueAtTime(783.99, now + 0.14);
          gain.gain.setValueAtTime(vol * 0.1, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          osc.start(now);
          osc.stop(now + 0.3);
          break;
        }
        case 'error': {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(190, now);
          osc.frequency.linearRampToValueAtTime(115, now + 0.16);
          gain.gain.setValueAtTime(vol * 0.09, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.start(now);
          osc.stop(now + 0.19);
          break;
        }
        case 'alarm': {
          osc.type = 'square';
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.setValueAtTime(660, now + 0.12);
          gain.gain.setValueAtTime(vol * 0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
          osc.start(now);
          osc.stop(now + 0.27);
          break;
        }
        case 'notify': {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(740, now);
          osc.frequency.setValueAtTime(920, now + 0.06);
          gain.gain.setValueAtTime(vol * 0.06, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          osc.start(now);
          osc.stop(now + 0.17);
          break;
        }
      }
    } catch {
      // Safe fallback when WebAudio is blocked
    }
  }
}

export const soundManager = new SoundManager();

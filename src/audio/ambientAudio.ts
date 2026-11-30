/**
 * Lightweight Web Audio API procedural deep-space soundscape.
 * Generates an evolving warm cosmic pad & subtle harmonic shimmer.
 * Zero external files; muted by default until toggled by the user.
 */

class AmbientSpaceAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscs: OscillatorNode[] = [];
  private isPlaying = false;
  private isDucked = false;

  toggle(): boolean {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  /** Gently lower cosmic drone while voice narrator speaks */
  setDucking(ducked: boolean): void {
    this.isDucked = ducked;
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = ducked ? 0.028 : 0.09;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, 0.25);
  }

  start(): void {
    if (this.isPlaying) return;
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      this.masterGain.gain.exponentialRampToValueAtTime(
        this.isDucked ? 0.028 : 0.09,
        this.ctx.currentTime + 2.2
      );

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, this.ctx.currentTime);
      filter.Q.setValueAtTime(1.2, this.ctx.currentTime);

      filter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Slow LFO modulating filter cutoff for breathing nebula texture
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.setValueAtTime(0.07, this.ctx.currentTime);
      lfoGain.gain.setValueAtTime(130, this.ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.oscs.push(lfo);

      // Ethereal suspended D-minor9 cosmic chord (D1, A1, E2, F2, C3)
      const freqs = [36.71, 55.0, 82.41, 87.31, 130.81];
      freqs.forEach((f, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, this.ctx.currentTime);
        osc.detune.setValueAtTime((idx - 2) * 5.5, this.ctx.currentTime);
        g.gain.setValueAtTime(idx === 0 ? 0.32 : 0.14 / (idx * 0.6 + 1), this.ctx.currentTime);
        osc.connect(g);
        g.connect(filter);
        osc.start();
        this.oscs.push(osc);
      });

      this.isPlaying = true;
    } catch {
      this.isPlaying = false;
    }
  }

  stop(): void {
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

    const oldOscs = this.oscs;
    const oldCtx = this.ctx;
    this.oscs = [];
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;

    setTimeout(() => {
      oldOscs.forEach((o) => {
        try {
          o.stop();
        } catch {
          // ignore
        }
      });
      oldCtx.close().catch(() => {});
    }, 650);
  }
}

export const ambientAudio = new AmbientSpaceAudio();

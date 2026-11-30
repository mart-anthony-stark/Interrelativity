/**
 * Studio Neural Voice Narrator for the Guided Cosmic Tour.
 * Plays pre-rendered high-fidelity Neural TTS audio tracks (Andrew & Ava)
 * via HTML5 Audio for warm, human-sounding documentary narration in every browser,
 * with Web Speech API as a graceful fallback.
 */

import { ambientAudio } from './ambientAudio';

export type NeuralNarratorId = 'andrew' | 'ava';

export interface VoiceOption {
  id: NeuralNarratorId;
  name: string;
  style: string;
}

export const NEURAL_VOICES: VoiceOption[] = [
  {
    id: 'andrew',
    name: 'Andrew (Warm Documentary)',
    style: 'Deep, calm human narrator',
  },
  {
    id: 'ava',
    name: 'Ava (Science Communicator)',
    style: 'Warm, expressive studio host',
  },
];

export interface SpeakTrackOptions {
  stopId: string;
  fallbackText: string;
  voiceId?: NeuralNarratorId;
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

class TourNarrator {
  private audioEl: HTMLAudioElement | null = null;
  private playToken = 0;

  public isSupported(): boolean {
    return typeof window !== 'undefined' && typeof Audio !== 'undefined';
  }

  public speakTrack(options: SpeakTrackOptions): void {
    if (!this.isSupported()) return;

    this.stop();
    const token = ++this.playToken;
    const voiceId: NeuralNarratorId = options.voiceId ?? 'andrew';
    const rate = options.rate ?? 1.0;

    const audio = new Audio(`/audio/tour/${voiceId}/${options.stopId}.mp3`);
    audio.preload = 'auto';
    audio.playbackRate = rate;
    // Preserve natural human timbre when changing playback speed
    (audio as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;

    audio.onplay = () => {
      if (token !== this.playToken) return;
      ambientAudio.setDucking(true);
      options.onStart?.();
    };

    audio.onended = () => {
      if (token !== this.playToken) return;
      ambientAudio.setDucking(false);
      options.onEnd?.();
    };

    audio.onerror = () => {
      if (token !== this.playToken) return;
      ambientAudio.setDucking(false);
      // Graceful fallback to browser speech synthesis if audio file is unavailable
      this.fallbackSpeak(options.fallbackText, rate, token, options);
    };

    this.audioEl = audio;
    audio.play().catch(() => {
      if (token !== this.playToken) return;
      ambientAudio.setDucking(false);
      options.onError?.();
    });
  }

  private fallbackSpeak(
    text: string,
    rate: number,
    token: number,
    options: SpeakTrackOptions
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      options.onError?.();
      return;
    }
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = rate;
    utt.onstart = () => {
      if (token !== this.playToken) return;
      ambientAudio.setDucking(true);
      options.onStart?.();
    };
    utt.onend = () => {
      if (token !== this.playToken) return;
      ambientAudio.setDucking(false);
      options.onEnd?.();
    };
    utt.onerror = () => {
      if (token !== this.playToken) return;
      ambientAudio.setDucking(false);
      options.onError?.();
    };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utt);
  }

  public setRate(rate: number): void {
    if (this.audioEl) {
      this.audioEl.playbackRate = rate;
    }
  }

  public pause(): void {
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
      ambientAudio.setDucking(false);
    }
  }

  public resume(): void {
    if (this.audioEl && this.audioEl.paused) {
      this.audioEl
        .play()
        .then(() => ambientAudio.setDucking(true))
        .catch(() => {});
    }
  }

  public stop(): void {
    this.playToken++;
    ambientAudio.setDucking(false);
    if (this.audioEl) {
      this.audioEl.onplay = null;
      this.audioEl.onended = null;
      this.audioEl.onerror = null;
      try {
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {
        // ignore
      }
      this.audioEl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }
}

export const tourNarrator = new TourNarrator();

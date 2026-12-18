import { VinylAlbum } from './types';

export interface AudioPreviewState {
  albumId: string | null;
  trackIndex: number;
  trackTitle: string;
  isPlaying: boolean;
  progress: number; // 0 to 1
  currentTime: number; // seconds
  duration: number; // seconds
  isProcedural: boolean;
}

type Listener = (state: AudioPreviewState) => void;

const INITIAL_STATE: AudioPreviewState = {
  albumId: null,
  trackIndex: 0,
  trackTitle: '',
  isPlaying: false,
  progress: 0,
  currentTime: 0,
  duration: 30,
  isProcedural: false,
};

class AudioPreviewManager {
  private state: AudioPreviewState = { ...INITIAL_STATE };
  private listeners = new Set<Listener>();
  private htmlAudio: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private procTimer: number | null = null;
  private procStartTime = 0;
  private procElapsedBeforePause = 0;
  private readonly procDuration = 24;
  private fadeTimer: number | null = null;

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener({ ...this.state });
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getState(): AudioPreviewState {
    return { ...this.state };
  }

  private emit() {
    const snapshot = { ...this.state };
    this.listeners.forEach((l) => l(snapshot));
  }

  private clearFade() {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private stopHtmlAudioImmediate() {
    if (this.htmlAudio) {
      this.htmlAudio.pause();
      this.htmlAudio.src = '';
      this.htmlAudio = null;
    }
  }

  private stopProceduralImmediate() {
    if (this.procTimer !== null) {
      window.clearInterval(this.procTimer);
      this.procTimer = null;
    }
    if (this.masterGain && this.audioCtx) {
      try {
        this.masterGain.gain.cancelScheduledValues(this.audioCtx.currentTime);
        this.masterGain.gain.setValueAtTime(0, this.audioCtx.currentTime);
      } catch {
        // ignore
      }
    }
    this.procElapsedBeforePause = 0;
  }

  private fadeOutCurrent(): Promise<void> {
    return new Promise((resolve) => {
      this.clearFade();
      if (!this.state.isPlaying && !this.htmlAudio && this.procTimer === null) {
        resolve();
        return;
      }

      if (this.htmlAudio && !this.htmlAudio.paused) {
        const audio = this.htmlAudio;
        let vol = audio.volume;
        this.fadeTimer = window.setInterval(() => {
          vol = Math.max(0, vol - 0.15);
          audio.volume = vol;
          if (vol <= 0.01) {
            this.clearFade();
            this.stopHtmlAudioImmediate();
            resolve();
          }
        }, 25);
      } else if (this.masterGain && this.audioCtx && this.procTimer !== null) {
        try {
          const now = this.audioCtx.currentTime;
          this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
          this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.18);
        } catch {
          // ignore
        }
        window.setTimeout(() => {
          this.stopProceduralImmediate();
          resolve();
        }, 190);
      } else {
        this.stopHtmlAudioImmediate();
        this.stopProceduralImmediate();
        resolve();
      }
    });
  }

  public async play(album: VinylAlbum, trackIndex = 0) {
    const trackTitle = album.tracks[trackIndex] || album.title;

    // Toggle if same album & track is already active
    if (this.state.albumId === album.id && this.state.trackIndex === trackIndex) {
      if (this.state.isPlaying) {
        this.pause();
      } else {
        this.resume();
      }
      return;
    }

    await this.fadeOutCurrent();

    this.state = {
      albumId: album.id,
      trackIndex,
      trackTitle,
      isPlaying: true,
      progress: 0,
      currentTime: 0,
      duration: 30,
      isProcedural: !album.audioUrl,
    };
    this.emit();

    if (album.audioUrl) {
      this.startHtmlAudio(album, trackIndex, trackTitle);
    } else {
      this.startProceduralAudio(album, trackIndex);
    }
  }

  private startHtmlAudio(album: VinylAlbum, trackIndex: number, trackTitle: string) {
    const audio = new Audio(album.audioUrl);
    audio.volume = 0.9;
    this.htmlAudio = audio;

    audio.addEventListener('loadedmetadata', () => {
      if (this.htmlAudio !== audio) return;
      this.state.duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 30;
      this.emit();
    });

    audio.addEventListener('timeupdate', () => {
      if (this.htmlAudio !== audio) return;
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : this.state.duration;
      this.state.currentTime = audio.currentTime;
      this.state.duration = dur;
      this.state.progress = dur > 0 ? Math.min(1, audio.currentTime / dur) : 0;
      this.emit();
    });

    audio.addEventListener('ended', () => {
      if (this.htmlAudio !== audio) return;
      this.state.isPlaying = false;
      this.state.progress = 0;
      this.state.currentTime = 0;
      this.emit();
    });

    audio.addEventListener('error', () => {
      if (this.htmlAudio !== audio) return;
      this.stopHtmlAudioImmediate();
      this.state.isProcedural = true;
      this.state.trackTitle = trackTitle;
      this.startProceduralAudio(album, trackIndex);
    });

    audio.play().catch(() => {
      if (this.htmlAudio !== audio) return;
      this.stopHtmlAudioImmediate();
      this.state.isProcedural = true;
      this.startProceduralAudio(album, trackIndex);
    });
  }

  private startProceduralAudio(album: VinylAlbum, trackIndex: number) {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx) {
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }

      const ctx = this.audioCtx;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.25);
      master.connect(ctx.destination);
      this.masterGain = master;

      // Seed frequencies based on album id + track index
      const seed = album.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) + trackIndex * 17;
      const roots = [110, 123.47, 130.81, 146.83, 164.81];
      const root = roots[seed % roots.length];
      const chordRatios = [1, 1.189, 1.498, 1.782]; // minor 7th warm pad

      this.procStartTime = performance.now();
      this.procElapsedBeforePause = 0;
      this.state.duration = this.procDuration;

      const triggerPulse = () => {
        if (!this.audioCtx || !this.masterGain || !this.state.isPlaying) return;
        const now = this.audioCtx.currentTime;
        chordRatios.forEach((ratio, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = idx === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(root * ratio * (idx === 0 ? 1 : 2), now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.28 : 0.12, now + 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
          osc.connect(gain);
          gain.connect(master);
          osc.start(now);
          osc.stop(now + 1.5);
        });
      };

      triggerPulse();
      let lastBeat = -1;

      this.procTimer = window.setInterval(() => {
        const elapsed = this.procElapsedBeforePause + (performance.now() - this.procStartTime) / 1000;
        const beat = Math.floor(elapsed / 1.5);
        if (beat !== lastBeat) {
          lastBeat = beat;
          if (beat > 0 && elapsed < this.procDuration) {
            triggerPulse();
          }
        }

        if (elapsed >= this.procDuration) {
          this.stopProceduralImmediate();
          this.state.isPlaying = false;
          this.state.currentTime = 0;
          this.state.progress = 0;
          this.emit();
          return;
        }

        this.state.currentTime = elapsed;
        this.state.progress = Math.min(1, elapsed / this.procDuration);
        this.emit();
      }, 120);
    } catch {
      // If Web Audio API is unavailable, still keep visual playback state clean
    }
  }

  public pause() {
    if (!this.state.isPlaying) return;
    if (this.htmlAudio) {
      this.htmlAudio.pause();
    }
    if (this.procTimer !== null) {
      this.procElapsedBeforePause += (performance.now() - this.procStartTime) / 1000;
      window.clearInterval(this.procTimer);
      this.procTimer = null;
    }
    this.state.isPlaying = false;
    this.emit();
  }

  public resume() {
    if (this.state.isPlaying || !this.state.albumId) return;
    if (this.htmlAudio) {
      this.htmlAudio.play().catch(() => {});
      this.state.isPlaying = true;
      this.emit();
    } else if (this.state.isProcedural && this.audioCtx) {
      this.state.isPlaying = true;
      this.procStartTime = performance.now();
      const elapsedSaved = this.procElapsedBeforePause;
      this.procTimer = window.setInterval(() => {
        const elapsed = elapsedSaved + (performance.now() - this.procStartTime) / 1000;
        if (elapsed >= this.procDuration) {
          this.stopProceduralImmediate();
          this.state.isPlaying = false;
          this.state.currentTime = 0;
          this.state.progress = 0;
          this.emit();
          return;
        }
        this.state.currentTime = elapsed;
        this.state.progress = Math.min(1, elapsed / this.procDuration);
        this.emit();
      }, 120);
      this.emit();
    }
  }

  public seek(progress01: number) {
    const clamped = Math.max(0, Math.min(1, progress01));
    if (this.htmlAudio && Number.isFinite(this.htmlAudio.duration) && this.htmlAudio.duration > 0) {
      this.htmlAudio.currentTime = clamped * this.htmlAudio.duration;
      this.state.currentTime = this.htmlAudio.currentTime;
      this.state.progress = clamped;
      this.emit();
    } else if (this.state.isProcedural) {
      this.procElapsedBeforePause = clamped * this.procDuration;
      this.procStartTime = performance.now();
      this.state.currentTime = this.procElapsedBeforePause;
      this.state.progress = clamped;
      this.emit();
    }
  }

  public async stop() {
    await this.fadeOutCurrent();
    this.state = { ...INITIAL_STATE };
    this.emit();
  }
}

export const audioPreview = new AudioPreviewManager();

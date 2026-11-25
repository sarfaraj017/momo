/**
 * DiaryAudio — Editable offline background music & subtle paper-turn sound effects.
 * Priority order:
 *   1. Uploaded offline audio file (saved in IndexedDB)
 *   2. Local folder audio path (e.g., "music/our-song.mp3" set in Personalize or below)
 *   3. Built-in synthesized music-box waltz fallback
 */
(function (global) {
  "use strict";

  // Optional: If you place an offline song in the "music" folder (e.g. "music/our-song.mp3"),
  // you can set its path here OR inside the Personalize -> Background Music panel.
  const DEFAULT_OFFLINE_TRACK_PATH = "";

  const MELODY_NOTES = [
    349.23, 440.0, 523.25, 659.25, 587.33, 523.25,
    293.66, 349.23, 440.0, 587.33, 523.25, 440.0,
    392.0, 493.88, 587.33, 659.25, 587.33, 493.88,
    349.23, 440.0, 523.25, 440.0, 392.0, 349.23
  ];

  class DiaryAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.isPlaying = false;
      this.timerId = null;
      this.stepIndex = 0;
      this.customAudioUrl = null;
      this.offlineTrackPath = DEFAULT_OFFLINE_TRACK_PATH;
      this.customAudioEl = null;
      this.volume = 0.55;
      this.loop = true;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume * 0.42;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      return this.ctx;
    }

    setVolume(vol) {
      const clamped = Math.max(0, Math.min(1, Number(vol)));
      this.volume = Number.isFinite(clamped) ? clamped : 0.55;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.volume * 0.42, this.ctx.currentTime, 0.04);
      }
      if (this.customAudioEl) {
        this.customAudioEl.volume = this.volume;
      }
    }

    setLoop(shouldLoop) {
      this.loop = Boolean(shouldLoop);
      if (this.customAudioEl) {
        this.customAudioEl.loop = this.loop;
      }
    }

    setCustomAudio(objectUrl) {
      this.stopCustomElement();
      this.customAudioUrl = objectUrl || null;
      if (this.isPlaying) {
        this.stop();
        this.start();
      }
    }

    setOfflineTrackPath(path) {
      this.stopCustomElement();
      this.offlineTrackPath = (path || "").trim();
      if (this.isPlaying) {
        this.stop();
        this.start();
      }
    }

    getActiveSource() {
      return this.customAudioUrl || this.offlineTrackPath || null;
    }

    stopCustomElement() {
      if (this.customAudioEl) {
        this.customAudioEl.pause();
        this.customAudioEl.currentTime = 0;
        this.customAudioEl = null;
      }
    }

    playMusicBoxNote(freq) {
      const ctx = this.ensureContext();
      if (!ctx || !this.isPlaying) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const noteGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, now);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.08, now);
      overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1750, now);

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(0.24, now + 0.03);
      noteGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.8);

      osc.connect(filter);
      overtone.connect(overtoneGain);
      overtoneGain.connect(filter);
      filter.connect(noteGain);
      noteGain.connect(this.masterGain);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 1.85);
      overtone.stop(now + 1.85);
    }

    start() {
      if (this.isPlaying) return true;
      this.isPlaying = true;

      const sourceUrl = this.getActiveSource();
      if (sourceUrl) {
        this.customAudioEl = new Audio(sourceUrl);
        this.customAudioEl.loop = this.loop;
        this.customAudioEl.volume = this.volume;
        this.customAudioEl.play().catch(() => {
          // Fallback to synthesized melody if custom track cannot play
          this.stopCustomElement();
          if (this.isPlaying) this.startSynthLoop();
        });
        return true;
      }

      this.startSynthLoop();
      return true;
    }

    startSynthLoop() {
      this.ensureContext();
      this.playMusicBoxNote(MELODY_NOTES[this.stepIndex % MELODY_NOTES.length]);
      this.stepIndex += 1;

      this.timerId = global.setInterval(() => {
        if (!this.isPlaying) return;
        const note = MELODY_NOTES[this.stepIndex % MELODY_NOTES.length];
        this.playMusicBoxNote(note);
        this.stepIndex += 1;
      }, 620);
    }

    stop() {
      this.isPlaying = false;
      if (this.timerId) {
        global.clearInterval(this.timerId);
        this.timerId = null;
      }
      this.stopCustomElement();
    }

    toggle() {
      if (this.isPlaying) {
        this.stop();
      } else {
        this.start();
      }
      return this.isPlaying;
    }

    /** Delicate paper-turn sound effect */
    playPageTurn() {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const duration = 0.22;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < bufferSize; i += 1) {
        const env = Math.sin((i / bufferSize) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.14;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1150;
      filter.Q.value = 0.9;

      const gain = ctx.createGain();
      gain.gain.value = 0.28;

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    }
  }

  global.DiaryAudio = DiaryAudio;
})(window);

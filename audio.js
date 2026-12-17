(function (global) {
  "use strict";

  const AudioCtx = global.AudioContext || global.webkitAudioContext;

  const AudioManager = {
    ctx: null,
    masterGain: null,
    musicGain: null,
    sfxGain: null,
    noiseBuffer: null,
    muted: false,
    musicVol: 0.7,
    sfxVol: 0.85,
    musicTimer: null,
    musicStep: 0,
    musicLevel: 1,
    musicPlaying: false,
    lastOverheatBeep: 0,
    lastBatteryBeep: 0,
    lastEddyWhoosh: 0,

    init: function (settings) {
      if (settings) {
        this.muted = Boolean(settings.muted);
        this.musicVol = typeof settings.musicVol === "number" ? settings.musicVol : 0.7;
        this.sfxVol = typeof settings.sfxVol === "number" ? settings.sfxVol : 0.85;
      }
      this.syncGains();
    },

    unlock: function () {
      if (!AudioCtx) return false;
      if (!this.ctx) {
        try {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.musicGain = this.ctx.createGain();
          this.sfxGain = this.ctx.createGain();
          this.musicGain.connect(this.masterGain);
          this.sfxGain.connect(this.masterGain);
          this.masterGain.connect(this.ctx.destination);
          this.createNoiseBuffer();
          this.syncGains();
        } catch (err) {
          this.ctx = null;
          return false;
        }
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(function () {});
      }
      if (!this.musicPlaying) {
        this.startMusic(this.musicLevel);
      }
      return true;
    },

    createNoiseBuffer: function () {
      if (!this.ctx) return;
      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * 0.6);
      const buffer = this.ctx.createBuffer(1, len, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    },

    syncGains: function () {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.03);
      this.musicGain.gain.setTargetAtTime(this.musicVol * 0.42, now, 0.04);
      this.sfxGain.gain.setTargetAtTime(this.sfxVol * 0.65, now, 0.04);
    },

    setMuted: function (muted) {
      this.muted = Boolean(muted);
      this.syncGains();
      return this.muted;
    },

    setMusicVolume: function (vol) {
      this.musicVol = Math.max(0, Math.min(1, vol));
      this.syncGains();
    },

    setSfxVolume: function (vol) {
      this.sfxVol = Math.max(0, Math.min(1, vol));
      this.syncGains();
    },

    startMusic: function (levelNum) {
      this.musicLevel = levelNum || 1;
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      this.musicPlaying = true;
      const tempos = { 1: 480, 2: 430, 3: 370, 4: 340, 5: 330 };
      const stepMs = tempos[this.musicLevel] || 440;
      this.musicTimer = setInterval(() => {
        if (this.ctx && this.ctx.state === "running" && !this.muted && this.musicVol > 0.01) {
          this.scheduleMusicStep();
        }
      }, stepMs);
    },

    setMusicIntensity: function (levelNum) {
      if (this.musicLevel !== levelNum) {
        this.musicLevel = levelNum;
        if (this.musicPlaying) {
          this.startMusic(levelNum);
        }
      }
    },

    scheduleMusicStep: function () {
      if (!this.ctx || !this.musicGain) return;
      const now = this.ctx.currentTime;
      const step = this.musicStep++;
      const scales = {
        1: [220, 261.63, 329.63, 392, 440, 523.25], // Calm A minor pentatonic
        2: [220, 246.94, 293.66, 329.63, 392, 493.88],
        3: [196, 233.08, 293.66, 349.23, 440, 523.25],
        4: [174.61, 207.65, 261.63, 311.13, 392, 466.16],
        5: [261.63, 329.63, 392, 493.88, 523.25, 659.25] // Uplifting cosmic Cmaj7/9
      };
      const notes = scales[this.musicLevel] || scales[1];

      // Ambient atmospheric pad every 8 steps
      if (step % 8 === 0) {
        const root = notes[0] * 0.5;
        this.playMusicOsc(root, 3.4, "sine", 0.18, now);
        this.playMusicOsc(root * 1.5, 3.1, "triangle", 0.08, now);
        if (this.musicLevel === 5) {
          this.playMusicOsc(root * 2.25, 2.8, "sine", 0.06, now);
        }
      }

      // Level-specific bass & rhythmic pulse
      if (step % 2 === 0 || (this.musicLevel === 4 && step % 2 === 1)) {
        const bassFreq = notes[(Math.floor(step / 4)) % 3] * 0.5;
        const bassVol = this.musicLevel >= 3 ? 0.14 : 0.09;
        this.playMusicOsc(bassFreq, 0.28, this.musicLevel === 4 ? "sawtooth" : "triangle", bassVol, now, 620);
      }

      // Level 3 rhythmic nebula hi-hat pulse
      if (this.musicLevel >= 3 && step % 2 === 1 && this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.setValueAtTime(3400, now);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.025, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
        src.connect(hp);
        hp.connect(g);
        g.connect(this.musicGain);
        src.start(now);
        src.stop(now + 0.07);
      }

      // Sparkling electronic arpeggios
      if (step % 2 === 1 || this.musicLevel >= 4) {
        const sparkle = notes[(step * 3 + this.musicLevel) % notes.length];
        this.playMusicOsc(sparkle * (step % 4 === 3 ? 2 : 1), 0.34, "sine", 0.065, now);
      }

      // Finale uplift chime on Level 5
      if (this.musicLevel === 5 && step % 4 === 0) {
        const fifth = notes[(step + 2) % notes.length] * 1.5;
        this.playMusicOsc(fifth, 0.55, "sine", 0.065, now);
      }
    },

    playMusicOsc: function (freq, dur, type, vol, startTime, cutoff) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(vol, startTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      if (cutoff) {
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(cutoff, startTime);
        osc.connect(filter);
        filter.connect(gain);
      } else {
        osc.connect(gain);
      }
      gain.connect(this.musicGain);
      osc.start(startTime);
      osc.stop(startTime + dur + 0.02);
    },

    playTone: function (freq, dur, type, vol, slideTo, delay) {
      if (!this.ctx || !this.sfxGain || this.muted) return;
      const t = this.ctx.currentTime + (delay || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
      }
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol || 0.14, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    },

    playNoise: function (dur, filterFreq, vol) {
      if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.muted) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(filterFreq || 650, now);
      filter.Q.setValueAtTime(1.8, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + dur + 0.02);
    },

    sfxHover: function () {
      if (!this.ctx) return;
      this.playTone(720, 0.05, "sine", 0.04, 820);
    },

    sfxClick: function () {
      this.unlock();
      this.playTone(540, 0.08, "triangle", 0.11, 760);
    },

    sfxLevelStart: function () {
      this.unlock();
      this.playTone(330, 0.16, "sine", 0.12, 440, 0);
      this.playTone(440, 0.22, "triangle", 0.12, 660, 0.08);
    },

    sfxNodeSwitch: function (colorIdx) {
      const notes = [440, 554.37, 659.25];
      this.playTone(notes[colorIdx % 3], 0.11, "triangle", 0.14);
    },

    sfxTargetSelect: function () {
      this.playTone(620, 0.07, "sine", 0.08, 780);
    },

    sfxCorrectMatch: function () {
      this.playTone(587.33, 0.14, "sine", 0.13, null, 0);
      this.playTone(880, 0.18, "sine", 0.12, null, 0.06);
    },

    sfxIncorrectMatch: function () {
      this.playTone(185, 0.22, "sawtooth", 0.13, 120, 0);
      this.playTone(150, 0.25, "square", 0.08, 95, 0.04);
    },

    sfxEnergyTransfer: function () {
      this.playTone(392, 0.24, "sine", 0.14, 784, 0);
      this.playNoise(0.22, 1100, 0.08);
    },

    sfxKilnStabilized: function () {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.playTone(f, 0.24, "triangle", 0.12, null, i * 0.065);
      });
    },

    sfxDash: function () {
      this.playTone(320, 0.16, "sawtooth", 0.08, 130);
      this.playNoise(0.18, 950, 0.12);
    },

    sfxBatteryWarning: function () {
      const now = performance.now();
      if (now - this.lastBatteryBeep < 1800) return;
      this.lastBatteryBeep = now;
      this.playTone(420, 0.1, "square", 0.06, 320);
    },

    sfxEddyNearby: function () {
      const now = performance.now();
      if (now - this.lastEddyWhoosh < 900) return;
      this.lastEddyWhoosh = now;
      this.playNoise(0.28, 360, 0.09);
    },

    sfxOverheatWarning: function () {
      const now = performance.now();
      if (now - this.lastOverheatBeep < 1100) return;
      this.lastOverheatBeep = now;
      this.playTone(760, 0.11, "sawtooth", 0.08, 620);
    },

    sfxFailure: function () {
      this.playTone(260, 0.35, "sawtooth", 0.14, 90, 0);
      this.playTone(190, 0.45, "triangle", 0.14, 65, 0.12);
    },

    sfxLevelComplete: function () {
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        this.playTone(f, 0.28, "triangle", 0.13, null, i * 0.09);
      });
    },

    sfxFinalVictory: function () {
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
        this.playTone(f, 0.45, "sine", 0.14, null, i * 0.11);
      });
    }
  };

  global.HalcyonAudio = AudioManager;
})(window);

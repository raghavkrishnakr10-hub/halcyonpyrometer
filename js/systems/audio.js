(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});

  const AudioCtx = global.AudioContext || global.webkitAudioContext;

  HalcyonGame.AudioSystem = {
    ctx: null,
    muted: false,

    ensureContext: function () {
      if (this.muted || !AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    toggleMute: function () {
      this.muted = !this.muted;
      return this.muted;
    },

    playTone: function (freq, duration, type, gainVal, slideTo) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }

      gain.gain.setValueAtTime(gainVal || 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    },

    playFilamentTune: function (colorIndex) {
      const freqs = [440, 523.25, 659.25, 783.99];
      this.playTone(freqs[colorIndex % freqs.length], 0.12, "triangle", 0.09);
    },

    playStabilized: function () {
      this.playTone(523.25, 0.18, "sine", 0.1);
      setTimeout(() => this.playTone(659.25, 0.18, "sine", 0.1), 70);
      setTimeout(() => this.playTone(783.99, 0.28, "sine", 0.11), 140);
    },

    playDash: function () {
      this.playTone(210, 0.14, "sawtooth", 0.04, 110);
    },

    playWin: function () {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 0.22, "triangle", 0.09), idx * 90);
      });
    },

    playLose: function () {
      this.playTone(280, 0.35, "sawtooth", 0.1, 95);
    }
  };
})(window);

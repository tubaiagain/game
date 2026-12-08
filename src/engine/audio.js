(function (global) {
  const PK = (global.PetKingdom = global.PetKingdom || {});

  class RetroAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensureCtx() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, dur = 0.09, type = "square", vol = 0.07, delay = 0) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    }

    click() {
      this.tone(660, 0.05, "square", 0.05);
    }

    step() {
      this.tone(180, 0.03, "triangle", 0.03);
    }

    encounter() {
      const notes = [330, 440, 554, 659, 554, 784];
      notes.forEach((n, i) => this.tone(n, 0.07, "square", 0.07, i * 0.055));
    }

    hit(superEff = false) {
      if (superEff) {
        this.tone(240, 0.07, "sawtooth", 0.09, 0);
        this.tone(480, 0.12, "square", 0.09, 0.05);
        this.tone(720, 0.14, "square", 0.07, 0.11);
      } else {
        this.tone(210, 0.08, "sawtooth", 0.08, 0);
        this.tone(130, 0.1, "triangle", 0.08, 0.05);
      }
    }

    ballThrow() {
      this.tone(420, 0.08, "sine", 0.07, 0);
      this.tone(640, 0.1, "sine", 0.07, 0.07);
    }

    ballShake() {
      this.tone(300, 0.06, "triangle", 0.07, 0);
      this.tone(360, 0.06, "triangle", 0.05, 0.07);
    }

    catchSuccess() {
      [523, 659, 784, 1046].forEach((n, i) => this.tone(n, 0.14, "square", 0.07, i * 0.11));
    }

    heal() {
      [523, 659, 784, 659, 1046].forEach((n, i) => this.tone(n, 0.11, "sine", 0.08, i * 0.08));
    }

    evolve() {
      [440, 554, 659, 880, 1108, 1318].forEach((n, i) => this.tone(n, 0.15, "square", 0.07, i * 0.1));
    }

    error() {
      this.tone(180, 0.09, "sawtooth", 0.06, 0);
      this.tone(140, 0.12, "sawtooth", 0.06, 0.08);
    }
  }

  PK.audio = new RetroAudio();
})(window);

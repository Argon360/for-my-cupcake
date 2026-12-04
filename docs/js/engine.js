/* Vectorized ASCII Canvas Renderer + Web Audio Music-Box Synthesizer */

(function (global) {
  "use strict";

  const SOFT_RAMP = " .:-=+*#%@";
  const HEART_RAMP = " .,:;+*#%@";
  const WAVE_RAMP = " .~-=+*#";

  function paletteMap(t, stops) {
    const clamped = t < 0 ? 0 : t > 1 ? 1 : t;
    const n = stops.length;
    if (n === 1) return stops[0];
    const scaled = clamped * (n - 1);
    const i0 = Math.min(n - 2, Math.floor(scaled));
    const f = scaled - i0;
    const c0 = stops[i0];
    const c1 = stops[i0 + 1];
    return [
      Math.round(c0[0] + (c1[0] - c0[0]) * f),
      Math.round(c0[1] + (c1[1] - c0[1]) * f),
      Math.round(c0[2] + (c1[2] - c0[2]) * f),
    ];
  }

  class WebAsciiCanvas {
    constructor(canvasEl) {
      this.el = canvasEl;
      this.ctx = canvasEl.getContext("2d", { alpha: false });
      this.bloomCanvas = document.createElement("canvas");
      this.bloomCtx = this.bloomCanvas.getContext("2d");

      this.cols = 100;
      this.rows = 48;
      this.cellW = 10;
      this.cellH = 16;
      this.fontSize = 14;
      this.width = 1000;
      this.height = 768;
      this.aspect = 1.3;

      this.chars = [];
      this.colors = [];
      this.aspectX = new Float32Array(0);
      this.aspectY = new Float32Array(0);
      this.bgColor = "#07060f";

      this.starCacheKey = "";
      this.stars = [];

      this.resize();
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      this.el.width = Math.floor(vw * dpr);
      this.el.height = Math.floor(vh * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      this.width = vw;
      this.height = vh;
      this.aspect = vw / Math.max(1, vh);

      // Pick crisp responsive monospace cell size so mobile & desktop both feel lush.
      const isNarrow = vw < 640;
      this.fontSize = isNarrow ? 12 : vw < 1100 ? 14 : 15;
      this.cellW = Math.round(this.fontSize * 0.62);
      this.cellH = Math.round(this.fontSize * 1.18);

      this.cols = Math.max(38, Math.floor(vw / this.cellW));
      this.rows = Math.max(32, Math.floor(vh / this.cellH));

      // Offscreen quarter-res canvas for fast soft additive bloom.
      this.bloomCanvas.width = Math.max(64, Math.floor(vw / 4));
      this.bloomCanvas.height = Math.max(64, Math.floor(vh / 4));

      const total = this.rows * this.cols;
      this.chars = new Array(total).fill(" ");
      this.colors = new Array(total).fill("");
      this.aspectX = new Float32Array(total);
      this.aspectY = new Float32Array(total);

      for (let r = 0; r < this.rows; r++) {
        const ny = ((r + 0.5) / this.rows) * 2.0 - 1.0;
        for (let c = 0; c < this.cols; c++) {
          const nx = (((c + 0.5) / this.cols) * 2.0 - 1.0) * this.aspect;
          const idx = r * this.cols + c;
          this.aspectX[idx] = nx;
          this.aspectY[idx] = ny;
        }
      }
      this.starCacheKey = "";
    }

    clear(bgHex = "#07060f") {
      this.bgColor = bgHex;
      this.chars.fill(" ");
      this.colors.fill("");
    }

    setCell(row, col, ch, rgbStr) {
      if (row >= 0 && row < this.rows && col >= 0 && col < this.cols) {
        const idx = row * this.cols + col;
        this.chars[idx] = ch;
        this.colors[idx] = rgbStr;
      }
    }

    drawText(row, col, text, rgbStr, align = "left") {
      if (row < 0 || row >= this.rows) return;
      let startCol = col;
      if (align === "center") startCol = col - Math.floor(text.length / 2);
      else if (align === "right") startCol = col - text.length;

      for (let i = 0; i < text.length; i++) {
        const c = startCol + i;
        const ch = text[i];
        if (c >= 0 && c < this.cols && ch !== " ") {
          const idx = row * this.cols + c;
          this.chars[idx] = ch;
          this.colors[idx] = rgbStr;
        }
      }
    }

    addStarfield(t, seed = 42, density = 0.018, tint = [190, 185, 235]) {
      const key = `${seed}:${this.rows}x${this.cols}:${density}`;
      if (this.starCacheKey !== key) {
        this.starCacheKey = key;
        this.stars = [];
        let s = seed >>> 0;
        const rand = () => {
          s = (s * 1664525 + 1013904223) >>> 0;
          return s / 4294967296;
        };
        const count = Math.max(14, Math.floor(this.rows * this.cols * density));
        for (let i = 0; i < count; i++) {
          this.stars.push({
            r: Math.floor(rand() * this.rows),
            c: Math.floor(rand() * this.cols),
            phase: rand() * Math.PI * 2,
            speed: 0.8 + rand() * 1.6,
          });
        }
      }

      const glyphs = [".", ",", "+", "*"];
      for (let i = 0; i < this.stars.length; i++) {
        const st = this.stars[i];
        const idx = st.r * this.cols + st.c;
        if (this.chars[idx] !== " ") continue;
        const tw = 0.5 + 0.5 * Math.sin(t * st.speed + st.phase);
        if (tw < 0.22) continue;
        const g = glyphs[Math.min(3, Math.floor(tw * 3.8))];
        const b = 0.25 + 0.75 * tw;
        const rgb = `rgb(${Math.round(tint[0] * b)},${Math.round(tint[1] * b)},${Math.round(tint[2] * b)})`;
        this.chars[idx] = g;
        this.colors[idx] = rgb;
      }
    }

    addRipples(ripples) {
      for (let k = 0; k < ripples.length; k++) {
        const rp = ripples[k];
        if (rp.age >= rp.life) continue;
        const progress = rp.age / rp.life;
        const fade = Math.pow(1.0 - progress, 1.5);
        const radius = 0.04 + progress * 0.48;
        const ringWidth = 0.05;
        const ch = progress < 0.35 ? "*" : progress > 0.7 ? "." : "+";
        const base = rp.color;

        for (let r = 0; r < this.rows; r++) {
          for (let c = 0; c < this.cols; c++) {
            const idx = r * this.cols + c;
            const dx = this.aspectX[idx] - rp.x;
            const dy = this.aspectY[idx] - rp.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const band = Math.abs(dist - radius);
            if (band >= ringWidth) continue;
            const spark = (1.0 - band / ringWidth) * fade;
            if (spark < 0.16) continue;
            const rr = Math.min(255, Math.round(base[0] * spark));
            const gg = Math.min(255, Math.round(base[1] * spark));
            const bb = Math.min(255, Math.round(base[2] * spark));
            this.chars[idx] = ch;
            this.colors[idx] = `rgb(${rr},${gg},${bb})`;
          }
        }
      }
    }

    render() {
      const ctx = this.ctx;
      ctx.fillStyle = this.bgColor;
      ctx.fillRect(0, 0, this.width, this.height);

      ctx.font = `${this.fontSize}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";

      const xOffset = (this.width - this.cols * this.cellW) * 0.5 + this.cellW * 0.5;
      const yOffset = (this.height - this.rows * this.cellH) * 0.5 + this.cellH * 0.5;

      let lastColor = "";
      for (let r = 0; r < this.rows; r++) {
        const py = yOffset + r * this.cellH;
        const rowOffset = r * this.cols;
        for (let c = 0; c < this.cols; c++) {
          const idx = rowOffset + c;
          const ch = this.chars[idx];
          if (ch === " ") continue;
          const col = this.colors[idx];
          if (col !== lastColor) {
            ctx.fillStyle = col;
            lastColor = col;
          }
          ctx.fillText(ch, xOffset + c * this.cellW, py);
        }
      }

      // Soft additive bloom pass via quarter-resolution downscale & blur.
      const bctx = this.bloomCtx;
      const bw = this.bloomCanvas.width;
      const bh = this.bloomCanvas.height;
      bctx.clearRect(0, 0, bw, bh);
      bctx.drawImage(this.el, 0, 0, bw, bh);

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.34;
      ctx.filter = "blur(4px)";
      ctx.drawImage(this.bloomCanvas, 0, 0, this.width, this.height);
      ctx.restore();
    }
  }

  class WebAmbientAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.started = false;
      this.timerId = null;
      this.step = 0;
    }

    start() {
      if (this.started) {
        if (this.ctx && this.ctx.state === "suspended" && !this.muted) {
          this.ctx.resume();
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0.0 : 0.16;
      this.master.connect(this.ctx.destination);
      this.started = true;

      this._scheduleBar();
      this.timerId = window.setInterval(() => this._scheduleBar(), 4000);
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(
          this.muted ? 0.0 : 0.16,
          this.ctx.currentTime,
          0.08
        );
      }
      return this.muted;
    }

    playChime(step = 0, bright = false) {
      if (!this.ctx || !this.master || this.muted) return;
      if (this.ctx.state === "suspended") this.ctx.resume();

      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      const baseFreq = scale[Math.abs(step) % scale.length];
      const freqs = bright ? [baseFreq, baseFreq * 1.25, baseFreq * 1.5] : [baseFreq];
      const now = this.ctx.currentTime;

      freqs.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = freq;
        const t0 = now + idx * 0.06;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(bright ? 0.16 : 0.12, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (bright ? 1.4 : 0.75));
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t0);
        osc.stop(t0 + 1.5);
      });
    }

    _scheduleBar() {
      if (!this.ctx || !this.master || this.muted) return;
      if (this.ctx.state === "suspended") this.ctx.resume();

      const chords = [
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [146.83, 220.0, 261.63, 329.63], // Dm9
        [116.54, 174.61, 220.0, 293.66], // Bbmaj7
        [130.81, 196.0, 220.0, 261.63],  // C6
      ];
      const melodies = [
        [523.25, 659.25, 698.46, 880.0],
        [587.33, 659.25, 880.0, 783.99],
        [466.16, 587.33, 698.46, 659.25],
        [523.25, 587.33, 659.25, 783.99],
      ];

      const bar = this.step % chords.length;
      this.step++;
      const now = this.ctx.currentTime + 0.04;

      // Warm pad voices
      chords[bar].forEach((freq) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.08, now + 0.9);
        gain.gain.linearRampToValueAtTime(0.0001, now + 3.95);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(now);
        osc.stop(now + 4.0);
      });

      // Gentle music-box plucks
      const offsets = [0.0, 0.7, 1.4, 2.4];
      melodies[bar].forEach((freq, idx) => {
        const t0 = now + offsets[idx];
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(0.11, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.65);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t0);
        osc.stop(t0 + 1.7);
      });
    }
  }

  global.AsciiEngine = {
    SOFT_RAMP,
    HEART_RAMP,
    WAVE_RAMP,
    paletteMap,
    WebAsciiCanvas,
    WebAmbientAudio,
  };
})(window);

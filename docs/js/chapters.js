/* Five Personal Animated ASCII Art Chapters for Shruti (Cupcake / Shanti) */

(function (global) {
  "use strict";

  const { SOFT_RAMP, HEART_RAMP, WAVE_RAMP, paletteMap } = global.AsciiEngine;

  function rgbStr(rgb) {
    return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
  }

  function worldToCell(canvas, wx, wy) {
    const col = Math.round(((wx / canvas.aspect + 1.0) * 0.5) * canvas.cols);
    const row = Math.round(((wy + 1.0) * 0.5) * canvas.rows);
    return [row, col];
  }

  /* -------------------- CHAPTER I: 3D BEATING HEART -------------------- */
  const HEART_PALETTE = [
    [65, 10, 32],
    [165, 24, 68],
    [235, 62, 105],
    [255, 130, 160],
    [255, 212, 224],
  ];

  const ChapterHeart = {
    duration: 16,
    meta: {
      number: "CHAPTER I",
      title: "The Girl Who Felt Like Home",
      couplet: '"Ek ajnabee haseena se, yun mulaqat ho gayi..."',
      accent: "#ff7698",
      accentRgb: [255, 118, 152],
      quotes: [
        "You quietly became a habit — a beautiful one. You became a part of my everyday life.",
        "With you, I don't feel the need to measure every word. I can simply be... me.",
        "Random calls, singing songs, your 'Dhirajjj', and 'Good night' texts that never felt enough.",
      ],
      letterTitle: "The Girl Who Felt Like Home",
      letterParagraphs: [
        "Dear Shruti,",
        "There are some people we prepare ourselves to meet. And then there are people who quietly walk into our lives when we aren't even looking. You belong to the second category.",
        "Somewhere between random calls, worrying about whether I'd eaten, your endless questions, singing songs, Siddhivinayak, Dadar beach, your random \"Dhirajjj\", and countless \"Good morning\" and \"Good night\" messages... you quietly became a habit — a beautiful one. You became a part of my everyday life.",
        "With you, I don't feel the need to measure every word before speaking. I don't feel judged for being emotional. I don't feel weak for caring. I can simply be... me. And that is far rarer than people realise.",
      ],
      letterSign: "— Yours, Dhiraj",
    },
    _flies: Array.from({ length: 22 }, (_, i) => ({
      angle: i * 1.97,
      rad: 0.55 + ((i * 37) % 100) / 210,
      speed: 0.35 + ((i * 19) % 100) / 180,
      height: -0.52 + ((i * 53) % 100) / 95,
    })),
    _echoes: ["Dhirajjj ♥", "good morning", "did you eat?", "good night", "pal pal"],

    render(canvas, t, state = {}) {
      canvas.clear("#08050e");
      canvas.addStarfield(t, 11, 0.016, [180, 165, 215]);

      const boost = state.heartBoost || 0;
      const lub = Math.pow(Math.sin(Math.max(0, Math.sin(t * 2.7)) * Math.PI), 2);
      const dub = Math.pow(Math.sin(Math.max(0, Math.sin(t * 2.7 - 0.52)) * Math.PI), 4);
      const pulse = 1.0 + 0.065 * lub + 0.035 * dub + 0.14 * boost;

      const aspectFit = Math.min(1.0, canvas.aspect * 1.12);
      const scale = 1.62 / (pulse * Math.max(0.54, aspectFit));

      const rot = t * 0.68;
      const cosA = Math.cos(rot);
      const sinA = Math.sin(rot);
      const tilt = 0.14 * Math.sin(t * 0.9);
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);

      const evalHeart = (sx, sy, sz) => {
        const wx = sx * cosA + sz * sinA;
        const wz0 = -sx * sinA + sz * cosA;
        const wy = sy * cosT - wz0 * sinT;
        const wz = sy * sinT + wz0 * cosT;
        const x2 = wx * wx;
        const y2 = wy * wy;
        const z2 = wz * wz;
        const core = x2 + 2.25 * z2 + y2 - 1.0;
        const y3 = y2 * wy;
        return core * core * core - x2 * y3 - 0.1125 * z2 * y3;
      };

      const total = canvas.rows * canvas.cols;
      for (let idx = 0; idx < total; idx++) {
        const rx = canvas.aspectX[idx] * scale;
        const ry = (-canvas.aspectY[idx] + 0.03) * scale;
        if (rx * rx + ry * ry > 1.92) continue;

        let hit = false;
        let prevZ = 1.22;
        let zFront = 1.22;
        let zBack = 1.22;
        for (let s = 0; s < 30; s++) {
          const zVal = 1.15 - (s / 29) * 2.3;
          if (evalHeart(rx, ry, zVal) <= 0) {
            hit = true;
            zFront = prevZ;
            zBack = zVal;
            break;
          }
          prevZ = zVal;
        }
        if (!hit) continue;

        let lo = zFront;
        let hi = zBack;
        for (let b = 0; b < 4; b++) {
          const mid = 0.5 * (lo + hi);
          if (evalHeart(rx, ry, mid) <= 0) hi = mid;
          else lo = mid;
        }
        const hz = 0.5 * (lo + hi);
        const eps = 0.015;
        const gx = evalHeart(rx + eps, ry, hz) - evalHeart(rx - eps, ry, hz);
        const gy = evalHeart(rx, ry + eps, hz) - evalHeart(rx, ry - eps, hz);
        const gz = evalHeart(rx, ry, hz + eps) - evalHeart(rx, ry, hz - eps);
        const norm = Math.sqrt(gx * gx + gy * gy + gz * gz) + 1e-6;
        const nx = gx / norm;
        const ny = gy / norm;
        const nz = gz / norm;

        const diff = Math.max(0, (nx * 0.52 + ny * 0.58 + nz * 0.78) / 1.106);
        const rim = Math.pow(Math.max(0, 1 - Math.abs(nz)), 2.2) * 0.42;
        const spec = Math.pow(Math.max(0, nz * 0.7 + ny * 0.5 + nx * 0.45), 14) * 0.45;
        const lum = Math.min(1, Math.max(0.08, 0.16 + diff * 0.74 + rim + spec + 0.08 * lub + 0.22 * boost));

        const ch = HEART_RAMP[Math.min(HEART_RAMP.length - 1, Math.floor(lum * HEART_RAMP.length))];
        canvas.chars[idx] = ch;
        canvas.colors[idx] = rgbStr(paletteMap(lum, HEART_PALETTE));
      }

      // Orbiting fireflies
      for (let i = 0; i < this._flies.length; i++) {
        const f = this._flies[i];
        const ang = f.angle + t * f.speed;
        const rad = f.rad * (0.92 + 0.08 * Math.sin(t + i));
        if (Math.sin(ang) < -0.15) continue;
        const fx = Math.cos(ang) * rad * Math.min(1, canvas.aspect);
        const fy = f.height + 0.07 * Math.sin(t * 1.4 + i);
        const [r, c] = worldToCell(canvas, fx, fy);
        if (r >= 3 && r < canvas.rows - 5 && canvas.chars[r * canvas.cols + c] === " ") {
          const glow = 0.65 + 0.35 * Math.sin(t * 3.1 + i);
          canvas.setCell(r, c, i % 3 === 0 ? "*" : ".", `rgb(${Math.round(255 * glow)},${Math.round(205 * glow)},${Math.round(150 * glow)})`);
        }
      }

      // Floating quiet whispers
      if (canvas.cols >= 54) {
        this._echoes.forEach((word, idx) => {
          const phase = t * 0.42 + idx * 1.35;
          const ex = 0.78 * Math.min(1, canvas.aspect) * Math.cos(phase + idx * 0.7);
          const ey = -0.52 + 0.25 * idx + 0.05 * Math.sin(t + idx);
          const [r, c] = worldToCell(canvas, ex, ey);
          if (r >= 4 && r < canvas.rows - 6 && c >= 2 && c < canvas.cols - word.length - 2) {
            let empty = true;
            for (let k = 0; k < word.length; k++) {
              if (canvas.chars[r * canvas.cols + c + k] !== " ") {
                empty = false;
                break;
              }
            }
            if (empty) {
              const a = 0.35 + 0.35 * Math.sin(t * 1.2 + idx * 1.7);
              canvas.drawText(r, c, word, `rgb(${Math.round(180 * a)},${Math.round(140 * a)},${Math.round(175 * a)})`);
            }
          }
        });
      }
    },
  };

  /* -------------------- CHAPTER II: DADAR BEACH & SIDDHIVINAYAK -------------------- */
  const OCEAN_PALETTE = [
    [10, 18, 42],
    [24, 52, 95],
    [52, 108, 158],
    [145, 198, 228],
    [255, 232, 188],
  ];
  const MOON_PALETTE = [
    [80, 74, 105],
    [190, 185, 215],
    [245, 240, 235],
    [255, 250, 238],
  ];
  const DIYA_PALETTE = [
    [48, 20, 6],
    [165, 82, 18],
    [255, 178, 64],
    [255, 240, 180],
  ];

  const ChapterBeach = {
    duration: 16,
    meta: {
      number: "CHAPTER II",
      title: "Stability. Peace. Home.",
      couplet: '"Humne dekhi hai un aankhon ki mehakti khushboo..."',
      accent: "#8ecef5",
      accentRgb: [142, 206, 245],
      quotes: [
        "Siddhivinayak, Dadar beach... Stability. Peace. Home.",
        "I found someone with whom imperfection doesn't feel scary anymore.",
        "Your thoughts matter. Your fears, your dreams, your silence... You matter. More than you know.",
      ],
      letterTitle: "Stability. Peace. Home.",
      letterParagraphs: [
        "Everything life has taught me has made me realise one thing... stability is worth far more than constantly chasing excitement. When I think about you, that's the word that comes to my mind. Stability. Peace. Home.",
        "Not because life suddenly became perfect... but because I found someone with whom imperfection doesn't feel scary anymore.",
        "When I look at you, I don't see someone who's difficult to love. I see someone who loved deeply once, trusted completely once, got hurt badly, and still somehow found the courage to believe again. That makes you brave.",
        "You once said you weren't heard enough, and I don't think you realise how much that sentence stayed with me. Your thoughts matter. Your fears, your dreams, your silence... You matter. More than you know.",
      ],
      letterSign: "— Always listening, Dhiraj",
    },

    render(canvas, t, state = {}) {
      canvas.clear("#060914");
      canvas.addStarfield(t, 29, 0.02, [185, 200, 240]);

      const horizonY = -0.06;
      const spreadX = Math.min(1.0, canvas.aspect);
      const moonX = 0.42 * spreadX;
      const moonY = -0.45;
      const diyaX = -0.62 * spreadX;
      const diyaY = horizonY - 0.03;
      const flicker = 0.92 + 0.08 * Math.sin(t * 6.5) + 0.05 * Math.cos(t * 11.2);
      const diyaBoost = 1.0 + Math.min(0.45, (state.progress?.[1] || 0) * 0.12);
      const diyaRad = 0.22 * flicker * diyaBoost;

      for (let r = 0; r < canvas.rows; r++) {
        for (let c = 0; c < canvas.cols; c++) {
          const idx = r * canvas.cols + c;
          const ax = canvas.aspectX[idx];
          const ay = canvas.aspectY[idx];

          if (ay < horizonY) {
            const md = Math.hypot(ax - moonX, ay - moonY);
            if (md < 0.18) {
              const craters = 0.08 * Math.sin((ax - moonX) * 28) * Math.cos((ay - moonY) * 24);
              const mi = Math.min(1, Math.max(0.25, 1.0 - Math.pow(md / 0.18, 2) * 0.35 + craters));
              canvas.chars[idx] = SOFT_RAMP[Math.min(SOFT_RAMP.length - 1, Math.floor(mi * SOFT_RAMP.length))];
              canvas.colors[idx] = rgbStr(paletteMap(mi, MOON_PALETTE));
              continue;
            }
            if (md < 0.34 && (r + c) % 2 === 0) {
              const hi = Math.max(0, ((0.34 - md) / 0.16) * 0.4);
              const ramp = " .,:;";
              canvas.chars[idx] = ramp[Math.min(ramp.length - 1, Math.floor(hi * ramp.length))];
              canvas.colors[idx] = rgbStr(paletteMap(hi, MOON_PALETTE));
              continue;
            }

            const dd = Math.hypot(ax - diyaX, ay - diyaY);
            if (dd < diyaRad) {
              const di = Math.min(1, Math.max(0, (diyaRad - dd) / diyaRad));
              const ramp = " .,:+*#@";
              canvas.chars[idx] = ramp[Math.min(ramp.length - 1, Math.floor(di * ramp.length))];
              canvas.colors[idx] = rgbStr(paletteMap(di, DIYA_PALETTE));
            }
          } else {
            const depth = Math.min(1, Math.max(0.001, (ay - horizonY) / (1.0 - horizonY)));
            const px = ax / (depth * 1.4 + 0.25);
            const w1 = Math.sin(px * 3.2 - t * 1.55 + depth * 12);
            const w2 = Math.sin(px * 6.4 + t * 1.1 - depth * 18) * 0.5;
            const w3 = Math.cos(depth * 24 - t * 2.3) * 0.45;
            const waveH = 0.5 + 0.26 * (w1 + w2 + w3);

            const spread = 0.12 + 0.24 * depth;
            const moonRefl = Math.exp(-Math.pow(ax - moonX * (0.75 + 0.25 * depth), 2) / (spread * spread));
            const sparkle = Math.max(0, Math.sin(px * 11 + t * 3.8)) * moonRefl * 0.55;
            const diyaRefl = Math.exp(-Math.pow(ax - diyaX, 2) / 0.04) * (1 - depth * 0.6) * 0.35;
            const foam = Math.exp(-Math.pow(depth - (0.86 + 0.04 * Math.sin(ax * 5 + t * 1.6)), 2) / 0.004) * 0.45;

            const intensity = Math.min(1, Math.max(0.06, waveH * 0.55 + sparkle + diyaRefl + foam));
            const baseCol = paletteMap(intensity, OCEAN_PALETTE);
            const warm = Math.min(1, diyaRefl * 1.8);
            const finalCol = [
              Math.round(baseCol[0] * (1 - warm) + 255 * warm),
              Math.round(baseCol[1] * (1 - warm) + 188 * warm),
              Math.round(baseCol[2] * (1 - warm) + 95 * warm),
            ];
            canvas.chars[idx] = WAVE_RAMP[Math.min(WAVE_RAMP.length - 1, Math.floor(intensity * WAVE_RAMP.length))];
            canvas.colors[idx] = rgbStr(finalCol);
          }
        }
      }

      // Temple spire silhouette over diya
      const [horRow, diyaCol] = worldToCell(canvas, diyaX, horizonY);
      ["^", "/\\", "/||\\", "/||||\\"].forEach((seg, i) => {
        canvas.drawText(horRow - 4 + i, diyaCol, seg, "rgb(185,132,68)", "center");
      });
      canvas.drawText(horRow - 1, diyaCol, "*", "rgb(255,218,115)", "center");

      // Floating wish diyas spawned by tapping the waves
      if (state.lanterns) {
        state.lanterns.forEach((ln) => {
          const fade = Math.sin((ln.age / ln.life) * Math.PI);
          const lx = ln.x + 0.03 * Math.sin(t * 1.8 + ln.seed);
          const ly = Math.max(horizonY + 0.04, ln.y - ln.age * 0.025);
          const [lr, lc] = worldToCell(canvas, lx, ly);
          const gold = `rgb(${Math.round(255 * fade)},${Math.round(205 * fade)},${Math.round(115 * fade)})`;
          canvas.drawText(lr - 1, lc, "*", gold, "center");
          canvas.drawText(lr, lc, "\\_/", `rgb(${Math.round(215 * fade)},${Math.round(130 * fade)},${Math.round(62 * fade)})`, "center");
        });
      }
    },
  };

  /* -------------------- CHAPTER III: WATERING THE PLANT -------------------- */
  const PETAL_PALETTE = [
    [72, 12, 34],
    [168, 28, 72],
    [232, 74, 118],
    [255, 156, 184],
    [255, 224, 232],
  ];
  const LEAF_PALETTE = [
    [18, 56, 36],
    [36, 118, 72],
    [92, 186, 120],
    [170, 230, 175],
  ];

  const ChapterGarden = {
    duration: 16,
    meta: {
      number: "CHAPTER III",
      title: "Watering The Plant",
      couplet: '"Tum jo mil gaye ho, to ye lagta hai..."',
      accent: "#f486a8",
      accentRgb: [244, 134, 168],
      quotes: [
        "I'm not looking for flowers tomorrow morning; I'm happy to water the plant every day.",
        "Protect it, and patiently wait for it to bloom. Not rushed — just growing together.",
        "I want the real Shruti — the one who laughs, overthinks, cries, and trusts me to be herself.",
      ],
      letterTitle: "Not Rushed, Just Growing Together",
      letterParagraphs: [
        "I don't know whether destiny exists, but if life has given us this chance, I want to do justice to it. I'm not looking for flowers tomorrow morning; I'm happy to water the plant every day, protect it, and patiently wait for it to bloom. That's how I see us — not rushed, just growing together.",
        "Love isn't just saying words, sending paragraphs, or grand promises. Love is choosing someone every single day. Even on the days when choosing isn't easy. It's consistency, not intensity; it's peace, not confusion.",
        "You once said, \"You don't have to be perfect. I need your honesty and consistency.\" I smiled because I don't want perfection from you either. I want the real Shruti — the one who laughs uncontrollably, overthinks, cries, and trusts me enough to be herself. That's the person I want, always.",
      ],
      letterSign: "— Growing with you, Dhiraj",
    },
    _drops: Array.from({ length: 14 }, (_, i) => ({
      x: -0.28 + ((i * 41) % 100) / 175,
      phase: ((i * 29) % 100) / 100,
      speed: 0.55 + ((i * 17) % 100) / 280,
    })),
    _petals: Array.from({ length: 16 }, (_, i) => ({
      x0: -0.7 + ((i * 59) % 100) / 70,
      phase: ((i * 37) % 100) / 100,
      speed: 0.18 + ((i * 13) % 100) / 700,
      sway: 0.06 + ((i * 11) % 100) / 1200,
    })),

    render(canvas, t, state = {}) {
      canvas.clear("#07090d");
      canvas.addStarfield(t, 37, 0.013, [190, 210, 195]);

      const localT = t % this.duration;
      const hydrationBoost = (state.progress?.[2] || 0) * 0.28;
      const bloom = Math.min(1, Math.max(0.14, localT / 6.5 + hydrationBoost));
      const easeBloom = 1 - Math.pow(1 - bloom, 3);
      const fitScale = Math.min(1, canvas.aspect * 1.25);

      const stemTop = 0.72 - 0.88 * Math.min(1, localT / 3.2);
      const leafGrowth = Math.min(1, Math.max(0, (localT - 1.5) / 2.5));
      const roseRadius = 0.43 * easeBloom * fitScale;
      const cx = 0.015 * Math.sin(t * 1.2);
      const cy = -0.17;

      const total = canvas.rows * canvas.cols;
      for (let idx = 0; idx < total; idx++) {
        const ax = canvas.aspectX[idx];
        const ay = canvas.aspectY[idx];

        // Stem
        const sway = 0.03 * Math.sin(ay * 4.5 - t * 1.4) * (0.72 - ay);
        if (ay <= 0.72 && ay >= stemTop && Math.abs(ax - sway) < 0.022) {
          const si = 0.45 + 0.35 * (1 - Math.abs(ax - sway) / 0.022);
          const ramp = " .|i|I#";
          canvas.chars[idx] = ramp[Math.min(ramp.length - 1, Math.floor(si * ramp.length))];
          canvas.colors[idx] = rgbStr(paletteMap(si, LEAF_PALETTE));
        }

        // Leaves
        if (leafGrowth > 0.05) {
          for (const [side, ly] of [[-1, 0.34], [1, 0.22]]) {
            const lx = side * 0.21 * leafGrowth * fitScale + 0.02 * Math.sin(t * 1.4);
            const dx = (ax - lx) * Math.cos(side * 0.45) + (ay - ly) * Math.sin(side * 0.45);
            const dy = -(ax - lx) * Math.sin(side * 0.45) + (ay - ly) * Math.cos(side * 0.45);
            const ell = Math.pow(dx / (0.19 * leafGrowth * fitScale), 2) + Math.pow(dy / (0.075 * leafGrowth * fitScale), 2);
            if (ell < 1.0) {
              const li = Math.min(1, Math.max(0.15, 0.85 - ell * 0.55));
              const ramp = " .:~=*#";
              canvas.chars[idx] = ramp[Math.min(ramp.length - 1, Math.floor(li * ramp.length))];
              canvas.colors[idx] = rgbStr(paletteMap(li, LEAF_PALETTE));
            }
          }
        }

        // Rose blossom
        if (roseRadius > 0.05) {
          const rx = ax - cx;
          const ry = ay - cy;
          const r = Math.hypot(rx, ry);
          const theta = Math.atan2(ry, rx);
          const angTwist = theta + r * 2.4 - t * 0.22;
          const pOut = 0.80 + 0.20 * Math.cos(5 * angTwist);
          const pIn = 0.78 + 0.22 * Math.cos(3 * (theta - r * 3.6 + t * 0.3));
          const boundary = roseRadius * (0.62 * pOut + 0.38 * pIn);
          if (r < boundary) {
            const nr = Math.min(1, r / Math.max(boundary, 1e-4));
            const ridges = 0.5 + 0.5 * Math.cos(nr * 22 + Math.cos(5 * angTwist) * 1.6 - t * 0.5);
            const light = 0.55 + 0.35 * (-rx * 0.5 - ry * 0.8) / (r + 0.18);
            const lum = Math.min(1, Math.max(0.1, 0.18 + 0.44 * ridges + 0.28 * (1 - nr) + 0.18 * light));
            canvas.chars[idx] = SOFT_RAMP[Math.min(SOFT_RAMP.length - 1, Math.floor(lum * SOFT_RAMP.length))];
            canvas.colors[idx] = rgbStr(paletteMap(lum, PETAL_PALETTE));
          }
        }
      }

      if (localT < 9.0) {
        const df = Math.min(1, (9.0 - localT) / 2.0);
        this._drops.forEach((d) => {
          const prog = (d.phase + t * d.speed) % 1;
          const [r, c] = worldToCell(canvas, d.x * fitScale, -0.82 + prog * 1.45);
          if (r >= 3 && r < canvas.rows - 5 && canvas.chars[r * canvas.cols + c] === " ") {
            canvas.setCell(r, c, "|", `rgb(${Math.round(120 * df)},${Math.round(205 * df)},${Math.round(235 * df)})`);
          }
        });
      }

      if (easeBloom > 0.45) {
        this._petals.forEach((p, idx) => {
          const prog = (p.phase + t * p.speed) % 1;
          const px = (p.x0 * fitScale) + p.sway * Math.sin(t * 1.8 + idx);
          const [r, c] = worldToCell(canvas, px, -0.35 + prog * 1.15);
          if (r >= 3 && r < canvas.rows - 5 && canvas.chars[r * canvas.cols + c] === " ") {
            const ch = idx % 4 === 0 ? "♥" : idx % 2 === 0 ? "*" : "~";
            canvas.setCell(r, c, ch, "rgb(245,135,168)");
          }
        });
      }

      // Interactive water bursts poured by tapping
      if (state.waterDrops) {
        state.waterDrops.forEach((wd) => {
          const fade = 1 - wd.age / wd.life;
          const [r, c] = worldToCell(canvas, wd.x, wd.y + wd.age * wd.vy);
          if (r >= 2 && r < canvas.rows - 4) {
            canvas.setCell(r, c, wd.age > 0.35 ? ":" : "|", `rgb(${Math.round(125 * fade)},${Math.round(215 * fade)},${Math.round(255 * fade)})`);
          }
        });
      }
    },
  };

  /* -------------------- CHAPTER IV: MY SWEET LITTLE CUPCAKE -------------------- */
  const WRAPPER_PALETTE = [
    [95, 52, 26],
    [168, 98, 48],
    [222, 148, 84],
    [248, 200, 132],
  ];
  const FROSTING_PALETTE = [
    [175, 62, 108],
    [235, 118, 158],
    [255, 182, 206],
    [255, 240, 246],
  ];
  const CHERRY_PALETTE = [
    [135, 12, 38],
    [225, 28, 68],
    [255, 115, 140],
    [255, 235, 240],
  ];

  const ChapterCupcake = {
    duration: 16,
    meta: {
      number: "CHAPTER IV",
      title: "My Sweet Little Cupcake",
      couplet: '"Main zindagi ka saath nibhata chala gaya..."',
      accent: "#ffa8ca",
      accentRgb: [255, 168, 202],
      quotes: [
        "Loving you is understanding you, respecting you, and giving you space whenever you need it.",
        "Responsible adults when life asks for it, and two absolute idiots when it doesn't.",
        "Eat well, drink your water, sleep on time — Your Bub, ready to irritate you again tomorrow.",
      ],
      letterTitle: "For My Sweet Little Cupcake & Shanti",
      letterParagraphs: [
        "Because I love you, My sweet little Cupcake. And for me loving you is not always staying with you. Tujhe samajhna bhi hai, tujhe respect karna bhi hai aur jab tujhe space chahiye ho tab woh space dena bhi hai.",
        "I don't want my love to ever feel like pressure to you. You never have to make things sound okay when they aren't. You have been strong for long enough. You deserve days where you can simply be tired, cry, or just exist without explaining yourself to anyone.",
        "I want a relationship where we can have serious heart-to-hearts one night and argue over something completely pointless the next morning. Responsible adults when life asks for it, and two absolute idiots when it doesn't. And yes, we will definitely irritate each other past the permitted 15%.",
        "Take care of yourself, my little Shanti. Eat well, drink your water, sleep on time, and please get back to yoga — aur jab start karegi, mujhe bhi sikhana.",
      ],
      letterSign: "— Your Bub, who is definitely going to irritate you again tomorrow ♥",
    },
    _notes: [
      "drink water ♥",
      "sleep on time",
      "yoga (teach me!)",
      "15% irritation limit",
      "your space matters",
      "two idiots ♥",
    ],
    _sprinkles: Array.from({ length: 18 }, (_, i) => ({
      x: -0.27 + ((i * 37) % 100) / 185,
      y: -0.21 + ((i * 53) % 100) / 400,
    })),

    render(canvas, t, state = {}) {
      canvas.clear("#0b0710");
      canvas.addStarfield(t, 44, 0.014, [230, 185, 210]);

      const bounce = state.cupcakeBounce || 0;
      const bob = 0.025 * Math.sin(t * 2.0) - bounce * 0.09;
      const fitScale = Math.min(1, canvas.aspect * 1.25);
      const tiers = [
        [0, 0.02 + bob, 0.41 * fitScale, 0.14],
        [0, -0.10 + bob, 0.32 * fitScale, 0.12],
        [0, -0.21 + bob, 0.20 * fitScale, 0.11],
      ];

      const total = canvas.rows * canvas.cols;
      for (let idx = 0; idx < total; idx++) {
        const ax = canvas.aspectX[idx];
        const ay = canvas.aspectY[idx];
        const wy = ay - bob;

        // Wrapper
        if (wy >= 0.06 && wy <= 0.44) {
          const halfW = (0.36 - ((wy - 0.06) / 0.38) * 0.11) * fitScale;
          if (Math.abs(ax) <= halfW) {
            const pleats = 0.5 + 0.5 * Math.cos((ax / Math.max(halfW, 0.1)) * Math.PI * 9);
            const cyl = Math.sqrt(Math.max(0, 1 - Math.pow(ax / Math.max(halfW, 0.1), 2)));
            const wi = Math.min(1, Math.max(0.1, 0.22 + 0.45 * cyl + 0.3 * pleats));
            const ramp = " .:|I#*@";
            canvas.chars[idx] = ramp[Math.min(ramp.length - 1, Math.floor(wi * ramp.length))];
            canvas.colors[idx] = rgbStr(paletteMap(wi, WRAPPER_PALETTE));
          }
        }

        // Frosting tiers
        for (const [tx, ty, rxR, ryR] of tiers) {
          const swirlX = tx + 0.015 * Math.sin(t * 1.8 + ty * 8);
          const nx = (ax - swirlX) / rxR;
          const ny = (ay - ty) / ryR;
          const d2 = nx * nx + ny * ny;
          if (d2 <= 1.0) {
            const nz = Math.sqrt(Math.max(0, 1 - d2));
            const light = Math.min(1, Math.max(0.12, 0.32 + 0.55 * (nz * 0.7 - nx * 0.35 - ny * 0.45)));
            canvas.chars[idx] = SOFT_RAMP[Math.min(SOFT_RAMP.length - 1, Math.floor(light * SOFT_RAMP.length))];
            canvas.colors[idx] = rgbStr(paletteMap(light, FROSTING_PALETTE));
          }
        }

        // Cherry on top
        const cd = Math.hypot(ax, ay - (-0.34 + bob));
        if (cd < 0.075 * fitScale) {
          const ci = Math.min(1, Math.max(0.25, 1 - Math.pow(cd / (0.075 * fitScale), 1.5) * 0.45));
          const ramp = " .:+*#@";
          canvas.chars[idx] = ramp[Math.min(ramp.length - 1, Math.floor(ci * ramp.length))];
          canvas.colors[idx] = rgbStr(paletteMap(ci, CHERRY_PALETTE));
        }
      }

      // Sprinkles
      const sprCols = [
        [255, 224, 110],
        [130, 235, 200],
        [255, 130, 165],
        [170, 205, 255],
      ];
      this._sprinkles.forEach((sp, i) => {
        const [r, c] = worldToCell(canvas, sp.x * fitScale, sp.y + bob);
        if (r >= 2 && r < canvas.rows - 4) {
          const tw = 0.75 + 0.25 * Math.sin(t * 3.5 + i);
          const sc = sprCols[i % sprCols.length];
          canvas.setCell(r, c, i % 2 === 0 ? "*" : ".", `rgb(${Math.round(sc[0] * tw)},${Math.round(sc[1] * tw)},${Math.round(sc[2] * tw)})`);
        }
      });

      // Rising steam hearts
      for (let i = 0; i < 7; i++) {
        const prog = (t * 0.28 + i / 7) % 1;
        const sx = (0.08 * Math.sin(prog * 8 + i * 1.4) + (i - 3) * 0.055) * fitScale;
        const sy = -0.4 + bob - prog * 0.32;
        const fade = Math.sin(prog * Math.PI);
        const [r, c] = worldToCell(canvas, sx, sy);
        if (r >= 3 && r < canvas.rows - 5) {
          canvas.setCell(r, c, i % 2 === 0 ? "♥" : "~", `rgb(${Math.round(255 * fade)},${Math.round(180 * fade)},${Math.round(210 * fade)})`);
        }
      }

      // Floating routine notes (side on desktop, neatly above/below on narrow mobile)
      this._notes.forEach((note, idx) => {
        const pulse = 0.55 + 0.45 * Math.sin(t * 1.4 + idx * 1.1);
        const colRgb = `rgb(${Math.round(235 * pulse)},${Math.round(195 * pulse)},${Math.round(225 * pulse)})`;
        if (canvas.aspect >= 0.9) {
          const side = idx % 2 === 0 ? -1 : 1;
          const lane = Math.floor(idx / 2);
          const nx = side * (0.76 + 0.05 * Math.sin(t * 0.9 + idx));
          const ny = -0.3 + lane * 0.26 + 0.03 * Math.cos(t * 1.3 + idx);
          const [r, c] = worldToCell(canvas, nx, ny);
          canvas.drawText(r, c, note, colRgb, "center");
        } else if (idx < 3) {
          const ny = 0.54 + idx * 0.06;
          const [r, c] = worldToCell(canvas, 0, ny);
          canvas.drawText(r, c, note, colRgb, "center");
        }
      });

      // Playful 15% Permitted Irritation Meter right under the cupcake
      const taps = Math.min(3, state.progress?.[3] || 0);
      const pct = taps * 5;
      const filled = "#".repeat(taps * 4);
      const empty = "-".repeat(12 - taps * 4);
      const meterRow = Math.min(canvas.rows - 8, Math.round(((0.48 + 1.0) * 0.5) * canvas.rows));
      const meterColor = taps >= 3 ? "rgb(255,155,190)" : "rgb(235,205,220)";
      const meterLabel = taps >= 3 ? `Bub Meter: [${filled}] 15% MAX ♥` : `Bub Meter: [${filled}${empty}] ${pct}%/15%`;
      canvas.drawText(meterRow, Math.floor(canvas.cols / 2), meterLabel, meterColor, "center");
    },
  };

  /* -------------------- CHAPTER V: CONSTELLATION FINALE -------------------- */
  const NEBULA_PALETTE = [
    [12, 10, 28],
    [52, 26, 86],
    [145, 58, 128],
    [242, 138, 178],
    [255, 224, 198],
  ];

  const ChapterFinale = {
    duration: 18,
    meta: {
      number: "CHAPTER V",
      title: "Every Single Day",
      couplet: '"Abhi na jao chhod kar, ke dil abhi bhara nahi"',
      accent: "#ffd0a2",
      accentRgb: [255, 208, 162],
      quotes: [
        "You were never 'too much.' You were simply... You.",
        "Meeting every version of you all over again — I'd still choose you. Every single day.",
        "Yours always, Dhiraj (Bub) ♥ For my sweet little Shanti.",
      ],
      letterTitle: "I'd Still Choose You. Every Single Day.",
      letterParagraphs: [
        "Whether you read this after a week, after a year, or many years from now, I hope one thing never changes. I hope you never again feel unheard. I hope you never again think you're \"too much.\" I hope you never again believe your past decides what your future deserves.",
        "And if life ever becomes unbearably heavy... read these letters again. Remember that there was once someone who looked at every version of you — the happy one, the emotional one, the scared one, the overthinking one, the healing one — and loved every single one of them.",
        "Because to me... you were never \"too much.\" You were simply... You. And if life ever asked me to choose again — knowing everything I know today, meeting every version of you all over again, I'd still choose you. Every single day.",
      ],
      letterSign: "— Jo khatm ho kisi jagah, yeh aisa silsila nahi... Always yours, Dhiraj",
    },

    render(canvas, t, state = {}) {
      canvas.clear("#06050e");
      canvas.addStarfield(t, 99, 0.025, [210, 195, 245]);

      const spread = Math.min(1, canvas.aspect * 1.15);
      const pull = Math.max(0.32, 1.0 - (state.harmonyBoost || 0) * 0.55 - Math.min(3, state.progress?.[4] || 0) * 0.08);
      const orbitRx = 0.60 * spread * pull * (0.78 + 0.22 * (0.5 + 0.5 * Math.cos(t * 0.45)));
      const orbitRy = 0.42 * pull;
      const ang = t * 1.05;
      const stars = [
        { x: Math.cos(ang) * orbitRx, y: Math.sin(ang) * orbitRy, rgb: [255, 145, 185], label: "Shruti" },
        { x: -Math.cos(ang) * orbitRx, y: -Math.sin(ang) * orbitRy, rgb: [255, 212, 138], label: "Dhiraj" },
      ];

      const total = canvas.rows * canvas.cols;
      for (let idx = 0; idx < total; idx++) {
        const ax = canvas.aspectX[idx];
        const ay = canvas.aspectY[idx];
        const r = Math.hypot(ax, ay) + 1e-5;
        const theta = Math.atan2(ay, ax);
        const spiral = Math.sin(theta * 2 - r * 5.2 + t * 0.75) * 0.5 + 0.5;
        const neb = Math.exp(-(r * r) / 0.85) * (0.35 + 0.65 * spiral);

        if (neb > 0.14) {
          const ramp = " .:-=+*";
          canvas.chars[idx] = ramp[Math.min(ramp.length - 1, Math.floor(Math.min(1, neb) * ramp.length))];
          canvas.colors[idx] = rgbStr(paletteMap(Math.min(1, neb), NEBULA_PALETTE));
        }

        for (const st of stars) {
          const d = Math.hypot(ax - st.x, ay - st.y);
          const glow = Math.exp(-(d * d) / 0.012);
          if (glow > 0.18) {
            const ramp = " .+*#@";
            canvas.chars[idx] = ramp[Math.min(ramp.length - 1, Math.floor(Math.min(1, glow) * ramp.length))];
            canvas.colors[idx] = `rgb(${Math.min(255, Math.round(glow * st.rgb[0] * 1.2))},${Math.min(255, Math.round(glow * st.rgb[1] * 1.2))},${Math.min(255, Math.round(glow * st.rgb[2] * 1.2))})`;
          }
        }
      }

      const centerR = Math.floor(canvas.rows / 2);
      const centerC = Math.floor(canvas.cols / 2);

      for (const st of stars) {
        const [sr, sc] = worldToCell(canvas, st.x, st.y);
        let labelRow = st.y < 0 ? sr - 2 : sr + 2;
        if (Math.abs(labelRow - centerR) <= 2 && Math.abs(sc - centerC) <= 22) {
          labelRow = st.y < 0 ? centerR - 3 : centerR + 3;
        }
        canvas.drawText(labelRow, sc, st.label, rgbStr(st.rgb), "center");
      }

      const halfBox = Math.min(20, Math.floor(canvas.cols / 2) - 2);
      for (let rr = centerR - 2; rr <= centerR + 2; rr++) {
        for (let cc = centerC - halfBox; cc <= centerC + halfBox; cc++) {
          if (rr >= 0 && rr < canvas.rows && cc >= 0 && cc < canvas.cols) {
            canvas.chars[rr * canvas.cols + cc] = " ";
          }
        }
      }

      const shimmer = 0.85 + 0.15 * Math.sin(t * 2.5);
      const gold = `rgb(${Math.round(255 * shimmer)},${Math.round(218 * shimmer)},${Math.round(165 * shimmer)})`;
      const rose = `rgb(${Math.round(255 * shimmer)},${Math.round(152 * shimmer)},${Math.round(186 * shimmer)})`;
      const banner = canvas.cols < 46 ? "SHRUTI ♥ DHIRAJ" : "*  S H R U T I   ♥   D H I R A J  *";
      canvas.drawText(centerR - 1, centerC, banner, gold, "center");
      canvas.drawText(centerR + 1, centerC, "~  Cupcake  &  Bub  ~", rose, "center");
    },
  };

  global.AsciiChapters = [
    ChapterHeart,
    ChapterBeach,
    ChapterGarden,
    ChapterCupcake,
    ChapterFinale,
  ];
})(window);
